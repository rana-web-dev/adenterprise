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
    offerTime?: Date;
    images: string[];
    imageKeys: string[];
    videos: string[];
    videoKeys: string[];
    featured: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: '' },
        features: { type: String, default: '' },
        problemTitle: { type: String, default: '' },
        problem: { type: String, default: '' },
        solution: { type: String, default: '' },
        salePrice: { type: Number, required: true },
        regularPrice: { type: Number, required: true },
        category: { type: String, required: true, trim: true },
        stock: { type: Number, required: true },
        offerTime: { type: Date },
        images: { type: [String], default: [] },
        imageKeys: { type: [String], default: [] },
        videos: { type: [String], default: [] },
        videoKeys: { type: [String], default: [] },
        featured: { type: Boolean, default: false },
    },
    { timestamps: true }
);

export const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);
