import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Product } from '@/lib/models/product';
import { isImgBBFileKey } from '@/lib/media';
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
            return parsed;
        }
    }

    return undefined;
}

function toStringArray(value: unknown) {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
}

function buildProductPayload(body: Record<string, unknown>) {
    const salePrice = toNumber(body?.salePrice);
    const regularPrice = toNumber(body?.regularPrice);
    const stock = toNumber(body?.stock);
    const offerTimeValue = typeof body?.offerTime === 'string' ? body.offerTime.trim() : '';
    const offerTime = offerTimeValue ? new Date(offerTimeValue) : undefined;

    return {
        name: typeof body?.name === 'string' ? body.name.trim() : '',
        description: typeof body?.description === 'string' ? body.description : '',
        features: typeof body?.features === 'string' ? body.features : '',
        problemTitle: typeof body?.problemTitle === 'string' ? body.problemTitle : '',
        problem: typeof body?.problem === 'string' ? body.problem : '',
        solution: typeof body?.solution === 'string' ? body.solution : '',
        salePrice,
        regularPrice,
        category: typeof body?.category === 'string' ? body.category.trim() : '',
        stock,
        offerTime,
        images: toStringArray(body?.images),
        imageKeys: toStringArray(body?.imageKeys),
        videos: toStringArray(body?.videos),
        videoKeys: toStringArray(body?.videoKeys),
        featured: Boolean(body?.featured),
    };
}

function validateProductPayload(productData: ReturnType<typeof buildProductPayload>) {
    if (!productData.name || !productData.category) {
        return 'Product name and category are required';
    }

    if (productData.salePrice === undefined || productData.regularPrice === undefined || productData.stock === undefined) {
        return 'Sale Price, Regular Price, and Stock Quantity are required';
    }

    if (productData.images.length === 0) {
        return 'At least one product image is required';
    }

    return null;
}

export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const productId = request.nextUrl.searchParams.get('id');
        if (productId) {
            const product = await Product.findById(productId).lean();
            if (!product) {
                return NextResponse.json({ error: 'Product not found' }, { status: 404 });
            }
            return NextResponse.json({ success: true, product });
        }

        const search = request.nextUrl.searchParams.get('search')?.trim();
        const limit = toNumber(request.nextUrl.searchParams.get('limit'));
        const filter: Record<string, unknown> = {};

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } },
            ];
        }

        const query = Product.find(filter).sort({ createdAt: -1 });
        if (typeof limit === 'number') {
            query.limit(limit);
        }

        const products = await query.lean();

        return NextResponse.json({ success: true, products });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to fetch products';
        console.error('Error fetching products:', error);
        return NextResponse.json(
            { error: message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectDB();

        const body = await request.json();
        const productData = buildProductPayload(body);
        const validationError = validateProductPayload(productData);

        if (validationError) {
            return NextResponse.json({ error: validationError }, { status: 400 });
        }

        const product = await Product.create(productData);

        return NextResponse.json({ success: true, product });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create product';
        console.error('Error creating product:', error);
        return NextResponse.json(
            { error: message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        await connectDB();

        const body = await request.json();
        const productId = request.nextUrl.searchParams.get('id');

        if (!productId) {
            return NextResponse.json({ error: 'Product id is required' }, { status: 400 });
        }

        const productData = buildProductPayload(body);
        const validationError = validateProductPayload(productData);

        if (validationError) {
            return NextResponse.json({ error: validationError }, { status: 400 });
        }

        const product = await Product.findByIdAndUpdate(productId, productData, {
            new: true,
            runValidators: true,
        });

        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, product });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update product';
        console.error('Error updating product:', error);
        return NextResponse.json(
            { error: message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await connectDB();

        const productId = request.nextUrl.searchParams.get('id');
        if (!productId) {
            return NextResponse.json({ error: 'Product id is required' }, { status: 400 });
        }

        const product = await Product.findById(productId).lean();
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        const keysToDelete: string[] = [];
        if (Array.isArray(product.imageKeys)) {
            keysToDelete.push(...product.imageKeys.filter((key: string) => !isImgBBFileKey(key)));
        }
        if (Array.isArray(product.videoKeys)) keysToDelete.push(...product.videoKeys);

        if (keysToDelete.length > 0) {
            try {
                const s3 = new S3Client({
                    region: process.env.AWS_REGION!,
                    credentials: {
                        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
                    },
                });

                await Promise.allSettled(
                    keysToDelete.map((key) => s3.send(new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET_NAME!, Key: key })))
                );
            } catch (s3Error) {
                console.error('Error deleting product media from S3:', s3Error);
                // continue to delete product record even if media deletion fails
            }
        }

        await Product.findByIdAndDelete(productId);

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete product';
        console.error('Error deleting product:', error);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
