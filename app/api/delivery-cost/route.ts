import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { DeliveryCost } from '@/lib/models/delivery-cost';

export async function GET() {
  try {
    await connectDB();
    let deliveryCost = await DeliveryCost.findOne({}).lean();

    if (!deliveryCost) {
      deliveryCost = await DeliveryCost.create({ inside_dhaka: 0, outside_dhaka: 0 });
    } else {
      const updates: Record<string, number> = {};
      if (typeof deliveryCost.inside_dhaka !== 'number') {
        updates.inside_dhaka = 0;
      }
      if (typeof deliveryCost.outside_dhaka !== 'number') {
        updates.outside_dhaka = 0;
      }
      if (Object.keys(updates).length > 0) {
        await DeliveryCost.updateOne({ _id: deliveryCost._id }, { $set: updates });
        deliveryCost = await DeliveryCost.findById(deliveryCost._id).lean();
      }
    }

    return NextResponse.json({ success: true, deliveryCost });
  } catch (error: any) {
    console.error('Delivery cost fetch error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch delivery cost' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const insideDhaka = Number(body?.inside_dhaka);
    const outsideDhaka = Number(body?.outside_dhaka);

    if (!Number.isFinite(insideDhaka) || insideDhaka < 0) {
      return NextResponse.json({ error: 'Valid inside Dhaka cost is required' }, { status: 400 });
    }
    if (!Number.isFinite(outsideDhaka) || outsideDhaka < 0) {
      return NextResponse.json({ error: 'Valid outside Dhaka cost is required' }, { status: 400 });
    }

    await connectDB();
    let deliveryCost = await DeliveryCost.findOne({});

    if (!deliveryCost) {
      deliveryCost = await DeliveryCost.create({ inside_dhaka: insideDhaka, outside_dhaka: outsideDhaka });
    } else {
      deliveryCost.inside_dhaka = insideDhaka;
      deliveryCost.outside_dhaka = outsideDhaka;
      await deliveryCost.save();
    }

    return NextResponse.json({ success: true, deliveryCost });
  } catch (error: any) {
    console.error('Delivery cost save error:', error);
    return NextResponse.json({ error: error.message || 'Failed to save delivery cost' }, { status: 500 });
  }
}
