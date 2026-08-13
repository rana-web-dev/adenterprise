import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Slider } from '@/lib/models/slider';

function sanitizeSlides(input: unknown): Array<{ url: string; key: string }> {
    if (!Array.isArray(input)) {
        return [];
    }

    return input
        .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object')
        .map((entry) => {
            const url = typeof entry.url === 'string' ? entry.url.trim() : typeof entry.imageUrl === 'string' ? entry.imageUrl.trim() : '';
            const key = typeof entry.key === 'string' ? entry.key.trim() : typeof entry.fileName === 'string' ? entry.fileName.trim() : '';
            return { url, key };
        })
        .filter((entry) => entry.url && entry.key);
}

export async function GET() {
    try {
        await connectDB();
        const slider = await Slider.findOne({}).sort({ createdAt: -1 }).lean();

        return NextResponse.json({
            success: true,
            desktopSlides: Array.isArray(slider?.desktopSlides) ? slider.desktopSlides : [],
            phoneSlides: Array.isArray(slider?.phoneSlides) ? slider.phoneSlides : [],
        });
    } catch (error: any) {
        console.error('Fetch slider error:', error);
        return NextResponse.json({ error: error.message || 'Failed to fetch slider images' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const desktopSlides = sanitizeSlides(body?.desktopSlides);
        const phoneSlides = sanitizeSlides(body?.phoneSlides);

        await connectDB();

        const slider = await Slider.findOneAndUpdate(
            {},
            { desktopSlides, phoneSlides },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        return NextResponse.json({
            success: true,
            slider: {
                desktopSlides: slider?.desktopSlides ?? desktopSlides,
                phoneSlides: slider?.phoneSlides ?? phoneSlides,
            },
        });
    } catch (error: any) {
        console.error('Save slider error:', error);
        return NextResponse.json({ error: error.message || 'Failed to save slider images' }, { status: 500 });
    }
}
