import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { PaymentReceipt, PaymentReceiptSequence } from '@/lib/models/payment-receipt';
import { LocalShopProduct } from '@/lib/models/product';
import { mongoose } from '@/lib/mongo';

export const runtime = 'nodejs';

const paymentMethods = ['bKash', 'Nagad', 'Rocket', 'mCash', 'Upay'] as const;

type SubmittedItem = {
  productId: string;
  quantity: number;
};

function parseAmount(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

function getText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid receipt data' }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const customerName = getText(data.customerName);
    const customerPhone = getText(data.customerPhone);
    const paymentMethod = getText(data.paymentMethod);
    const paymentId = getText(data.paymentId);
    if (data.signatureData !== undefined && typeof data.signatureData !== 'string') {
      return NextResponse.json({ error: 'Signature must be a PNG image' }, { status: 400 });
    }
    const signatureData = typeof data.signatureData === 'string' ? data.signatureData : '';
    const discount = parseAmount(data.discount);
    const delivery = data.delivery === undefined || data.delivery === null || data.delivery === ''
      ? 0
      : parseAmount(data.delivery);
    const submittedPaid = parseAmount(data.paid);

    if (!customerName || !customerPhone) {
      return NextResponse.json({ error: 'Customer name and phone are required' }, { status: 400 });
    }
    if (!/^01[3-9]\d{8}$/.test(customerPhone)) {
      return NextResponse.json({ error: 'Enter a valid 11-digit Bangladesh mobile number starting with 013–019' }, { status: 400 });
    }
    if (!(paymentMethods as readonly string[]).includes(paymentMethod)) {
      return NextResponse.json({ error: 'Select a valid payment method' }, { status: 400 });
    }
    if (customerName.length > 120 || paymentMethod.length > 80 || paymentId.length > 120) {
      return NextResponse.json({ error: 'One or more fields are too long' }, { status: 400 });
    }
    if (signatureData && (signatureData.length > 400_000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(signatureData))) {
      return NextResponse.json({ error: 'Signature must be a valid PNG image smaller than 300 KB' }, { status: 400 });
    }
    if (
      discount === undefined ||
      delivery === undefined ||
      (data.paid !== undefined && data.paid !== null && data.paid !== '' && submittedPaid === undefined)
    ) {
      return NextResponse.json({ error: 'Discount and paid amounts must be valid non-negative numbers' }, { status: 400 });
    }
    if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 100) {
      return NextResponse.json({ error: 'Add at least one product to the receipt' }, { status: 400 });
    }

    const submittedItems: SubmittedItem[] = [];
    for (const item of data.items) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return NextResponse.json({ error: 'Invalid product in receipt' }, { status: 400 });
      }

      const entry = item as Record<string, unknown>;
      const productId = getText(entry.productId);
      const quantity = Number(entry.quantity);
      if (!mongoose.Types.ObjectId.isValid(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 9999) {
        return NextResponse.json({ error: 'Each product needs a valid ID and quantity' }, { status: 400 });
      }
      submittedItems.push({ productId, quantity });
    }

    await connectDB();
    const products = await LocalShopProduct.find({
      _id: { $in: submittedItems.map((item) => item.productId) },
    }).select('_id name salePrice regularPrice').lean();
    const productsById = new Map(products.map((product) => [String(product._id), product]));

    if (submittedItems.some((item) => !productsById.has(item.productId))) {
      return NextResponse.json({ error: 'One or more selected products are no longer available' }, { status: 400 });
    }

    const items = submittedItems.map(({ productId, quantity }) => {
      const product = productsById.get(productId)!;
      const unitPrice = product.salePrice ?? product.regularPrice;
      return {
        productId,
        name: product.name,
        quantity,
        unitPrice,
        total: unitPrice * quantity,
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const amountBeforePaymentCharge = subtotal - discount;
    const paymentCharge = Math.floor(amountBeforePaymentCharge / 1000) * 15;
    const grandTotal = amountBeforePaymentCharge + paymentCharge;
    if (!Number.isFinite(grandTotal) || grandTotal < 0) {
      return NextResponse.json({ error: 'Discount cannot exceed the total product price' }, { status: 400 });
    }

    const paid = submittedPaid ?? grandTotal;
    const dateKey = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    let sequence;
    try {
      sequence = await PaymentReceiptSequence.findOneAndUpdate(
        { key: dateKey },
        { $inc: { value: 1 } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } catch (error: unknown) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 11000)) {
        throw error;
      }
      sequence = await PaymentReceiptSequence.findOneAndUpdate(
        { key: dateKey },
        { $inc: { value: 1 } },
        { new: true }
      );
    }
    if (!sequence) {
      throw new Error('Failed to allocate payment receipt number');
    }

    const receiptNo = `AS-${dateKey}-${String(sequence.value).padStart(3, '0')}`;
    const receipt = await PaymentReceipt.create({
      receiptNo,
      customerName,
      customerPhone,
      items,
      subtotal,
      discount,
      delivery,
      paymentCharge,
      grandTotal,
      paid,
      due: grandTotal - paid,
      paymentMethod,
      paymentId,
      ...(signatureData ? { signatureData } : {}),
    });

    return NextResponse.json({ success: true, receipt: receipt.toObject() }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save payment receipt';
    console.error('Error creating payment receipt:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
