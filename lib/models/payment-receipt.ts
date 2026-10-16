import mongoose, { Schema, type Document } from 'mongoose';

export interface IPaymentReceiptItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface IPaymentReceipt extends Document {
  receiptNo: string;
  customerName: string;
  customerPhone: string;
  items: IPaymentReceiptItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  paymentCharge: number;
  grandTotal: number;
  paid: number;
  due: number;
  paymentMethod: string;
  paymentId: string;
  signatureData?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface IPaymentReceiptSequence extends Document {
  key: string;
  value: number;
}

const paymentReceiptItemSchema = new Schema<IPaymentReceiptItem>(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const paymentReceiptSchema = new Schema<IPaymentReceipt>(
  {
    receiptNo: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    items: { type: [paymentReceiptItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0 },
    delivery: { type: Number, required: true, min: 0 },
    paymentCharge: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    paid: { type: Number, required: true, min: 0 },
    due: { type: Number, required: true },
    paymentMethod: { type: String, trim: true },
    paymentId: { type: String, trim: true },
    signatureData: { type: String },
  },
  { timestamps: true, collection: 'paymentReceipt' }
);

const paymentReceiptSequenceSchema = new Schema<IPaymentReceiptSequence>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Number, required: true, default: 0 },
  },
  { collection: 'paymentReceiptSequences' }
);

export const PaymentReceipt =
  mongoose.models.PaymentReceipt ||
  mongoose.model<IPaymentReceipt>('PaymentReceipt', paymentReceiptSchema);

export const PaymentReceiptSequence =
  mongoose.models.PaymentReceiptSequence ||
  mongoose.model<IPaymentReceiptSequence>('PaymentReceiptSequence', paymentReceiptSequenceSchema);
