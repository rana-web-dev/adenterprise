// lib/models/product.ts
import mongoose, { Schema, type Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  description: string;
  features: string;
  problemTitle: string;
  problem: string;
  solution: string;
  salePrice: number;
  regularPrice: number;
  category: string;
  stock: number;
  images: string[];
  imageKeys: string[];
  videos: string[];
  videoKeys: string[];
  featured: boolean;
  offerTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    description: { type: String },
    features: { type: String },
    problemTitle: { type: String },
    problem: { type: String },
    solution: { type: String },
    salePrice: { type: Number, required: true },
    regularPrice: { type: Number, required: true },
    category: { type: String, required: true },
    stock: { type: Number, required: true, default: 0 },
    images: { type: [String], default: [] },
    imageKeys: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    videoKeys: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    offerTime: { type: Date },
  },
  { 
    timestamps: true, 
    collection: 'products' 
  }
);

export const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);