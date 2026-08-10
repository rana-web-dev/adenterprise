import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { User } from '@/lib/models/user';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body?.password === 'string' ? body.password.trim() : '';

        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
        }

        await connectDB();
        const existingUser = await User.findOne({ email, password }).lean();

        if (!existingUser) {
            return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
        }

        return NextResponse.json({
            success: true,
            user: {
                name: existingUser.name,
                email: existingUser.email,
            },
            message: 'Login successful.',
        });
    } catch (error: unknown) {
        console.error('My-account login error:', error);
        const message = error instanceof Error ? error.message : 'Unable to login.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
