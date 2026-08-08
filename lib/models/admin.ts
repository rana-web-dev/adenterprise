import mongoose, { Schema, type Document } from 'mongoose';

export interface IAdmin extends Document {
    username: string;
    password: string;
    createdAt: Date;
    updatedAt: Date;
}

const adminSchema = new Schema<IAdmin>(
    {
        username: { type: String, required: true, trim: true, unique: true },
        password: { type: String, required: true, trim: true },
    },
    { timestamps: true, collection: 'admin' }
);

export const Admin = mongoose.models.Admin || mongoose.model<IAdmin>('Admin', adminSchema, 'admin');
