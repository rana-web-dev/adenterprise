import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Order, OrderSequence } from '@/lib/models/order';

const buildOrderDateKey = (date: Date) => `${date.getDate()}${date.getMonth() + 1}${date.getFullYear()}`;
const normalizeStatus = (status: string) => {
  const trimmed = status.trim();
  if (!trimmed) return trimmed;
  const lowered = trimmed.toLowerCase();
  if (lowered === 'cancellted') return 'Cancelled';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildOrderNumber = (dateKey: string, sequence: number) => `ASE-${dateKey}-${String(sequence).padStart(4, '0')}`;

// Auto-migration: Ensure all orders have deleted and deletedAt fields
const migrateOrderFields = async () => {
  try {
    await Order.updateMany(
      { $or: [{ deleted: { $exists: false } }, { deletedAt: { $exists: false } }] },
      { $set: { deleted: false, deletedAt: null } }
    );
  } catch (error) {
    console.error('Migration error:', error);
  }
};

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    // Auto-migration: Ensure all orders have deleted and deletedAt fields
    await migrateOrderFields();

    const body = await request.json();

    const customer = body?.customer;
    const paymentMethod = typeof body?.paymentMethod === 'string' ? body.paymentMethod.trim() : '';
    const paymentDetails = body?.paymentDetails;
    const items = Array.isArray(body?.items) ? body.items : [];
    const totals = body?.totals;
 
    if (!customer || typeof customer.fullName !== 'string' || typeof customer.phone !== 'string' || typeof customer.address !== 'string') {
      return NextResponse.json({ error: 'Invalid customer information' }, { status: 400 });
    }
 
    const allowedPaymentMethods = ['Cash on Delivery', 'bKash', 'Nagad'];
    if (!paymentMethod || !allowedPaymentMethods.includes(paymentMethod)) {
      return NextResponse.json({ error: 'Invalid payment method' }, { status: 400 });
    }

    const normalizedPaymentDetails = paymentMethod === 'Cash on Delivery'
      ? undefined
      : {
          number: typeof paymentDetails?.number === 'string' ? paymentDetails.number.trim() : '',
          transactionId: typeof paymentDetails?.transactionId === 'string' ? paymentDetails.transactionId.trim() : '',
        };

    if (paymentMethod !== 'Cash on Delivery') {
      const bdMobileNumberRegex = /^01\d{9}$/;
      const expectedTransactionLength = paymentMethod === 'bKash' ? 10 : 8;
      const transactionIdPattern = new RegExp(`^[A-Z0-9]{${expectedTransactionLength}}$`);

      if (!normalizedPaymentDetails?.number || !bdMobileNumberRegex.test(normalizedPaymentDetails.number)) {
        return NextResponse.json({ error: 'Please provide a valid Bangladesh mobile number' }, { status: 400 });
      }

      if (!normalizedPaymentDetails.transactionId || !transactionIdPattern.test(normalizedPaymentDetails.transactionId.toUpperCase())) {
        return NextResponse.json({ error: `Transaction ID must be ${expectedTransactionLength} uppercase letters/numbers` }, { status: 400 });
      }
    }
 
    const hasDivision = customer.division && typeof customer.division === 'object' && typeof customer.division.id === 'string';
    const hasDistrict = customer.district && typeof customer.district === 'object' && typeof customer.district.id === 'string';
    const hasUpazila = customer.upazila && typeof customer.upazila === 'object' && typeof customer.upazila.id === 'string';
 
    if (!hasDivision || !hasDistrict || !hasUpazila) {
      return NextResponse.json({ error: 'Please provide division, district, and upazila information' }, { status: 400 });
    }

    if (!items.length) {
      return NextResponse.json({ error: 'Order must include at least one item' }, { status: 400 });
    }

    if (!totals || typeof totals.subtotal !== 'number' || typeof totals.shipping !== 'number' || typeof totals.total !== 'number') {
      return NextResponse.json({ error: 'Invalid totals' }, { status: 400 });
    }

    const paymentCharge = typeof totals.paymentCharge === 'number' ? totals.paymentCharge : 0;

    const now = new Date();
    const dateKey = buildOrderDateKey(now);

    // Ensure stable, incrementing order numbers for a given day.
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const countSameDay = await Order.countDocuments({ createdAt: { $gte: dayStart, $lt: dayEnd } });

    const sequence = await OrderSequence.findOneAndUpdate(
      { key: dateKey },
      { $inc: { value: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (!sequence) {
      return NextResponse.json({ error: 'Failed to allocate order number' }, { status: 500 });
    }

    if (sequence.value === 1 && countSameDay > 0) {
      sequence.value = countSameDay + 1;
      await sequence.save();
    }

    const orderNumber = buildOrderNumber(dateKey, sequence.value);
    const order = await Order.create({
      customer,
      items,
      totals: {
        subtotal: totals.subtotal,
        shipping: totals.shipping,
        paymentCharge,
        total: totals.total,
      },
      orderNumber,
      paymentMethod,
      paymentDetails: normalizedPaymentDetails,
      status: 'Pending',
      deleted: false,
      deletedAt: null,
    });

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: error.message || 'Failed to create order' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Auto-migration: Ensure all orders have deleted and deletedAt fields
    await migrateOrderFields();

    const emailQuery = request.nextUrl.searchParams.get('email');
    const nameQuery = request.nextUrl.searchParams.get('name');
    const statusQuery = request.nextUrl.searchParams.get('status');
    const showDeleted = request.nextUrl.searchParams.get('deleted') === 'true';
    const statusFilter = typeof statusQuery === 'string' ? statusQuery.trim() : '';
    const conditions: any[] = [];

    // Filter by deleted status
    if (showDeleted) {
      conditions.push({ deleted: true });
    } else {
      conditions.push({ deleted: { $ne: true } });
      if (!statusFilter) {
        conditions.push({ status: { $not: /^(completed|cancelled|cancellted)$/i } });
      }
    }

    if (statusFilter) {
      const normalizedStatusFilter = statusFilter.toLowerCase() === 'cancellted' ? 'cancelled' : statusFilter;
      conditions.push({
        status: {
          $regex: new RegExp(`^${escapeRegex(normalizedStatusFilter)}$`, 'i'),
        },
      });
    }

    if (typeof emailQuery === 'string' && emailQuery.trim()) {
      conditions.push({
        'customer.email': {
          $regex: new RegExp(`^${escapeRegex(emailQuery.trim())}$`, 'i'),
        },
      });
    }

    if (typeof nameQuery === 'string' && nameQuery.trim()) {
      conditions.push({
        'customer.fullName': {
          $regex: new RegExp(`^${escapeRegex(nameQuery.trim())}$`, 'i'),
        },
      });
    }

    const filter = conditions.length ? { $and: conditions } : {};

    const existingOrders = await Order.find(filter).sort({ createdAt: 1 }).lean();
    const ordersToUpdate = existingOrders.filter((order) => !order.orderNumber);

    if (ordersToUpdate.length > 0) {
      const currentSequenceByDate = new Map<string, number>();

      for (const order of existingOrders) {
        const dateKey = buildOrderDateKey(order.createdAt);
        if (order.orderNumber?.startsWith(`ASE-${dateKey}-`)) {
          const sequenceNumber = Number(order.orderNumber.split('-').pop() ?? 0);
          if (Number.isFinite(sequenceNumber)) {
            currentSequenceByDate.set(dateKey, Math.max(currentSequenceByDate.get(dateKey) ?? 0, sequenceNumber));
          }
        }
      }

      for (const order of ordersToUpdate) {
        const dateKey = buildOrderDateKey(order.createdAt);
        const nextSequence = (currentSequenceByDate.get(dateKey) ?? 0) + 1;
        currentSequenceByDate.set(dateKey, nextSequence);
        const orderNumber = buildOrderNumber(dateKey, nextSequence);
        await Order.updateOne({ _id: order._id }, { orderNumber });
      }
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, orders });
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    
    // Auto-migration: Ensure all orders have deleted and deletedAt fields
    await migrateOrderFields();
    
    const orderId = request.nextUrl.searchParams.get('id');
    if (!orderId) return NextResponse.json({ error: 'Order id is required' }, { status: 400 });

    // ✅ Check if permanent delete
    const permanent = request.nextUrl.searchParams.get('permanent') === 'true';
    
    if (permanent) {
      // ✅ Permanently delete from database
      const order = await Order.findByIdAndDelete(orderId);
      if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      return NextResponse.json({ 
        success: true, 
        message: 'Order permanently deleted.' 
      });
    }

    // ✅ Soft delete - move to recycle
    const order = await Order.findById(orderId);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    order.deleted = true;
    order.deletedAt = new Date();
    await order.save();

    return NextResponse.json({ 
      success: true, 
      message: 'Order moved to Recycle. It will be permanently deleted after 30 days.',
      order 
    });
  } catch (error: any) {
    console.error('Error deleting order:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete order' }, { status: 500 });
  }
}

// app/api/orders/route.ts

export async function PUT(request: NextRequest) {
  try {
    await connectDB();
    
    // Auto-migration: Ensure all orders have deleted and deletedAt fields
    await migrateOrderFields();
    
    const orderId = request.nextUrl.searchParams.get('id');
    if (!orderId) return NextResponse.json({ error: 'Order id is required' }, { status: 400 });

    const body = await request.json();
    
    // ✅ Check if this is a restore action
    if (body.action === 'restore') {
      const order = await Order.findById(orderId);
      if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

      // ✅ Restore the order (remove from recycle)
      order.deleted = false;
      order.deletedAt = null;
      await order.save();

      return NextResponse.json({ 
        success: true, 
        message: 'Order restored successfully.',
        order 
      });
    }

    // ✅ Regular update (status or customer info)
    const update: any = {};

    if (body.customer && typeof body.customer === 'object') {
      update.customer = {};
      if (typeof body.customer.fullName === 'string') update.customer.fullName = body.customer.fullName.trim();
      if (typeof body.customer.phone === 'string') update.customer.phone = body.customer.phone.trim();
      if (typeof body.customer.address === 'string') update.customer.address = body.customer.address.trim();
    }

    if (typeof body.status === 'string') {
      update.status = normalizeStatus(body.status);
    }

    const order = await Order.findByIdAndUpdate(orderId, update, { new: true });
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: error.message || 'Failed to update order' }, { status: 500 });
  }
}
