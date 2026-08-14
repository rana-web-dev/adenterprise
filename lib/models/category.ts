// lib/models/category.ts
import mongoose, { Schema, type Document } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  image?: {
    url: string;
    key: string;
    _id?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true },
    image: {
      url: { type: String },
      key: { type: String },
      _id: { type: String },
    },
  },
  { 
    timestamps: true, 
    collection: 'categories' 
  }
);

export const Category = mongoose.models.Category || mongoose.model<ICategory>('Category', categorySchema);