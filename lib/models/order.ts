import mongoose, { Schema, type Document } from 'mongoose';

export interface IOrderItem {
  _id: string;
  name: string;
  quantity: number;
  salePrice: number;
  regularPrice?: number;
}

export interface ILocationInfo {
  id: string;
  name: string;
  bn_name: string;
}

export interface IOrder extends Document {
  orderNumber?: string;
  customer: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    division?: ILocationInfo;
    district?: ILocationInfo;
    upazila?: ILocationInfo;
  };
  paymentMethod?: string;
  paymentDetails?: {
    number?: string;
    transactionId?: string;
  };
  items: IOrderItem[];
  totals: {
    subtotal: number;
    shipping: number;
    paymentCharge?: number;
    total: number;
  };
  status: string;
  deleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    salePrice: { type: Number, required: true },
    regularPrice: { type: Number },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, unique: true, sparse: true },
    customer: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: {type: String, required: false, trim: true },
      address: { type: String, required: true },
      division: {
        id: { type: String, trim: true },
        name: { type: String, trim: true },
        bn_name: { type: String, trim: true },
      },
      district: {
        id: { type: String, trim: true },
        name: { type: String, trim: true },
        bn_name: { type: String, trim: true },
      },
      upazila: {
        id: { type: String, trim: true },
        name: { type: String, trim: true },
        bn_name: { type: String, trim: true },
      },
    },
    paymentMethod: { type: String, trim: true },
    paymentDetails: {
      number: { type: String, trim: true },
      transactionId: { type: String, trim: true },
    },
    items: { type: [orderItemSchema], default: [], required: true },
    totals: {
      subtotal: { type: Number, required: true },
      shipping: { type: Number, required: true },
      paymentCharge: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
    status: { type: String, default: 'Pending' },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true, collection: 'orders' }
);

orderSchema.index(
  { deletedAt: 1 },
  { 
    expireAfterSeconds: 30 * 24 * 60 * 60,
    partialFilterExpression: { deleted: true } 
  }
);

export const Order = mongoose.models.Order || mongoose.model<IOrder>('Order', orderSchema, 'orders');

interface IOrderSequence extends Document {
  key: string;
  value: number;
}

const orderSequenceSchema = new Schema<IOrderSequence>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Number, required: true, default: 0 },
  },
  { collection: 'orderSequences' }
);

export const OrderSequence = mongoose.models.OrderSequence || mongoose.model<IOrderSequence>('OrderSequence', orderSequenceSchema, 'orderSequences');
