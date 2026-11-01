import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Admin } from '@/lib/models/admin';

export async function PUT(request: NextRequest) {
    try {
        const body = await request.json();
        const username = typeof body?.username === 'string' ? body.username.trim() : '';
        const password = typeof body?.password === 'string' ? body.password : '';

        if (!username || !password.trim()) {
            return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
        }

        await connectDB();
        const adminUser = await Admin.findOneAndUpdate(
            {},
            { username, password },
            { new: true, runValidators: true, upsert: true }
        ).lean();

        if (!adminUser) {
            return NextResponse.json({ error: 'Unable to update admin credentials.' }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: 'Admin credentials updated.' });
    } catch (error: unknown) {
        console.error('Admin update error:', error);
        const message = error instanceof Error ? error.message : 'Unable to update admin credentials.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
