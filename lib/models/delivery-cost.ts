import mongoose, { Schema, type Document } from 'mongoose';

export interface IDeliveryCost extends Document {
  inside_dhaka: number;
  outside_dhaka: number;
}

const deliveryCostSchema = new Schema<IDeliveryCost>(
  {
    inside_dhaka: { type: Number, required: true, default: 0 },
    outside_dhaka: { type: Number, required: true, default: 0 },
  },
  { timestamps: true, collection: 'deliveryCost' }
);

export const DeliveryCost =
  mongoose.models.DeliveryCost ||
  mongoose.model<IDeliveryCost>('DeliveryCost', deliveryCostSchema, 'deliveryCost');
