import mongoose, { Schema, type Document } from 'mongoose';

export interface ICategory extends Document {
    name: string;
    image?: {
        url?: string;
        key?: string;
    };
    createdAt: Date;
    updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
    {
        name: { type: String, required: true, trim: true, unique: true },
        image: {
            type: {
                url: { type: String, default: '' },
                key: { type: String, default: '' },
            },
            default: () => ({ url: '', key: '' }),
        },
    },
    { timestamps: true, collection: 'categories' }
);

export const Category = mongoose.models.Category || mongoose.model<ICategory>('Category', categorySchema, 'categories');
