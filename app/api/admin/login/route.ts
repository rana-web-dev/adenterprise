import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Admin } from '@/lib/models/admin';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const username = typeof body?.username === 'string' ? body.username.trim() : '';
        const password = typeof body?.password === 'string' ? body.password : '';

        if (!username || !password.trim()) {
            return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
        }

        await connectDB();
        let adminUser = await Admin.findOne({ username }).lean();

        if (!adminUser) {
            const hasAdmin = await Admin.exists({});
            const bootstrapUsername = process.env.ADMIN_USERNAME?.trim();
            const bootstrapPassword = process.env.ADMIN_PASSWORD;
            const bootstrapCredentialsMatch =
                Boolean(bootstrapUsername) &&
                Boolean(bootstrapPassword) &&
                username === bootstrapUsername &&
                password === bootstrapPassword;

            if (!hasAdmin) {
                if (!bootstrapCredentialsMatch) {
                    return NextResponse.json(
                        { error: 'Admin account is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD to create the first admin account.' },
                        { status: 503 }
                    );
                }

                try {
                    await Admin.create({ username, password });
                } catch (error) {
                    const isDuplicateUsername =
                        error instanceof Error && 'code' in error && error.code === 11000;
                    if (!isDuplicateUsername) {
                        throw error;
                    }
                }

                adminUser = await Admin.findOne({ username }).lean();
            }
        }

        if (!adminUser || adminUser.password !== password) {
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
    } catch (error: unknown) {
        console.error('Admin login error:', error);

        const errorMessage = error instanceof Error ? error.message : 'Unable to login.';
        const message = errorMessage.includes('SSL')
            ? 'Database connection failed due to TLS/SSL handshake issues. Verify that this machine can reach MongoDB Atlas and that your Atlas IP access list allows it.'
            : errorMessage;

        return NextResponse.json({ error: message }, { status: 500 });
    }
}
