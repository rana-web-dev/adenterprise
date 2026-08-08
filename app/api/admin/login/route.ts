import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Admin } from '@/lib/models/admin';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const username = typeof body?.username === 'string' ? body.username.trim() : '';
        const password = typeof body?.password === 'string' ? body.password.trim() : '';

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
        }

        await connectDB();
        const adminUser = await Admin.findOne({ username, password }).lean();

        if (!adminUser) {
            return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 });
        }

        const response = NextResponse.json({ success: true, message: 'Login successful.' });
        response.cookies.set({
            name: 'admin_session',
            value: 'authenticated',
            httpOnly: true,
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 8,
        });

        return response;
    } catch (error: any) {
        console.error('Admin login error:', error);

        const message = error?.message?.includes('SSL')
            ? 'Database connection failed due to TLS/SSL handshake issues. Verify that this machine can reach MongoDB Atlas and that your Atlas IP access list allows it.'
            : error?.message || 'Unable to login.';

        return NextResponse.json({ error: message }, { status: 500 });
    }
}
