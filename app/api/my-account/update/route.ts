import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { User } from '@/lib/models/user';

export async function PUT(request: NextRequest) {
    try {
        const body = await request.json();
        const currentEmail = typeof body?.currentEmail === 'string' ? body.currentEmail.trim().toLowerCase() : '';
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body?.password === 'string' ? body.password.trim() : '';

        if (!currentEmail || !name || !email) {
            return NextResponse.json({ error: 'Current email, name, and email are required.' }, { status: 400 });
        }

        await connectDB();

        const existingUser = await User.findOne({ email: currentEmail }).lean();
        if (!existingUser) {
            return NextResponse.json({ error: 'User not found.' }, { status: 404 });
        }

        const duplicateUser = email !== currentEmail ? await User.findOne({ email }).lean() : null;
        if (duplicateUser) {
            return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 400 });
        }

        const updateData: { name: string; email: string; password?: string } = {
            name,
            email,
        };

        if (password) {
            updateData.password = password;
        }

        const updatedUser = await User.findOneAndUpdate(
            { email: currentEmail },
            updateData,
            { new: true }
        );

        if (!updatedUser) {
            return NextResponse.json({ error: 'Unable to update user profile.' }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            user: {
                name: updatedUser.name,
                email: updatedUser.email,
            },
            message: 'Profile updated successfully.',
        });
    } catch (error: unknown) {
        console.error('My-account update error:', error);
        const message = error instanceof Error ? error.message : 'Unable to update user profile.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
