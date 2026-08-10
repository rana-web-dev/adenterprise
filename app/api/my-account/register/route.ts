import { NextRequest, NextResponse } from 'next/server';
import { connectDB, mongoose } from '@/lib/mongo';
import { User } from '@/lib/models/user';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body?.password === 'string' ? body.password.trim() : '';

        if (!name || !email || !password) {
            return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
        }

        await connectDB();
        const db = mongoose.connection.db;
        if (!db) {
            throw new Error('Database connection is not available.');
        }

        const existingCollection = await db.listCollections({ name: 'users' }).toArray();
        if (existingCollection.length === 0) {
            await db.createCollection('users');
        }

        const existingUser = await User.findOne({ email }).lean();
        if (existingUser) {
            return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 400 });
        }

        const newUser = await User.create({ name, email, password });

        return NextResponse.json({
            success: true,
            user: {
                name: newUser.name,
                email: newUser.email,
            },
            message: 'Registration successful. You are now logged in.',
        });
    } catch (error: unknown) {
        console.error('My-account registration error:', error);
        const message = error instanceof Error ? error.message : 'Unable to register user.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
