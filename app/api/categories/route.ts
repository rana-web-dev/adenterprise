import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Category } from '@/lib/models/category';
import { Product } from '@/lib/models/product';
import { isImgBBFileKey } from '@/lib/media';
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';

const s3Client = new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
});

async function deleteCategoryImage(imageKey?: string) {
    if (!imageKey || isImgBBFileKey(imageKey)) return;

    try {
        await s3Client.send(new DeleteObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME!,
            Key: imageKey,
        }));
    } catch (error) {
        console.error('Failed to delete category image from storage:', error);
    }
}

function getCategoryImageUrl(category: { image?: { url?: string; key?: string }; imageUrl?: string; imageKey?: string }) {
    if (category.image?.url?.trim()) {
        return category.image.url.trim();
    }

    if (category.image?.key?.trim() && process.env.AWS_S3_BUCKET_NAME && process.env.AWS_REGION) {
        return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${category.image.key.trim()}`;
    }

    if (category.imageUrl?.trim()) {
        return category.imageUrl.trim();
    }

    if (category.imageKey?.trim() && process.env.AWS_S3_BUCKET_NAME && process.env.AWS_REGION) {
        return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${category.imageKey.trim()}`;
    }

    return '';
}

function buildCategoryImage(category: any) {
    const parsedImageUrl = getCategoryImageUrl(category);
    const parsedImageKey = category.image?.key?.trim() || category.imageKey?.trim() || '';
    return {
        url: parsedImageUrl || category.image?.url || '',
        key: parsedImageKey || category.image?.key || '',
    };
}

async function migrateCategoryImageObjects() {
    const categories = await Category.find({}).lean();
    const bulkOperations = categories
        .map((category) => {
            const image = buildCategoryImage(category);
            const hasImageObject = category.image && typeof category.image === 'object';
            const needsMigration =
                !hasImageObject ||
                category.image?.url !== image.url ||
                category.image?.key !== image.key;

            if (!needsMigration || !category._id) return null;

            return {
                updateOne: {
                    filter: { _id: category._id },
                    update: { $set: { image } },
                },
            };
        })
        .filter((op): op is { updateOne: { filter: { _id: any }; update: { $set: { image: any } } } } => op !== null);

    if (bulkOperations.length > 0) {
        await Category.bulkWrite(bulkOperations);
    }
}

async function ensureCategoryImageField(category: any) {
    const image = buildCategoryImage(category);
    const hasImageObject = category.image && typeof category.image === 'object';
    const shouldUpdate =
        !hasImageObject ||
        category.image?.url !== image.url ||
        category.image?.key !== image.key;

    if (shouldUpdate && category._id) {
        await Category.updateOne({ _id: category._id }, { image });
    }

    return {
        ...category,
        image,
    };
}

export async function GET() {
    try {
        await connectDB();
        await migrateCategoryImageObjects();
        const categories = await Category.find({}).sort({ name: 1 }).lean();
        const serialized = await Promise.all(categories.map(async (category) => await ensureCategoryImageField(category)));
        return NextResponse.json({ success: true, categories: serialized });
    } catch (error: any) {
        console.error('Fetch categories error:', error);
        return NextResponse.json({ error: error.message || 'Failed to fetch categories' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        const imageUrl = typeof body?.image?.url === 'string' ? body.image.url.trim() : '';
        const imageKey = typeof body?.image?.key === 'string' ? body.image.key.trim() : '';
        const legacyImageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';
        const legacyImageKey = typeof body?.imageKey === 'string' ? body.imageKey.trim() : '';

        if (!name) {
            return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
        }

        await connectDB();
        const existing = await Category.findOne({ name }).lean();
        if (existing) {
            return NextResponse.json({ error: 'Category already exists' }, { status: 409 });
        }

        const categoryData: Record<string, unknown> = {
            name,
            image: {
                url: imageUrl || legacyImageUrl || '',
                key: imageKey || legacyImageKey || '',
            },
        };

        const category = await Category.create(categoryData);
        const normalizedCategory = await ensureCategoryImageField(category.toObject ? category.toObject() : category);
        return NextResponse.json({ success: true, category: normalizedCategory });
    } catch (error: any) {
        console.error('Create category error:', error);
        return NextResponse.json({ error: error.message || 'Failed to create category' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest) {
    try {
        const body = await request.json();
        const from = typeof body?.from === 'string' ? body.from.trim() : '';
        const to = typeof body?.to === 'string' ? body.to.trim() : from;
        const imageUrl = typeof body?.image?.url === 'string' ? body.image.url.trim() : undefined;
        const imageKey = typeof body?.image?.key === 'string' ? body.image.key.trim() : undefined;
        const legacyImageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : undefined;
        const legacyImageKey = typeof body?.imageKey === 'string' ? body.imageKey.trim() : undefined;
        const removeImage = Boolean(body?.removeImage);

        if (!from) {
            return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
        }

        await connectDB();

        const existingCategory = await Category.findOne({ name: from }).lean();
        if (!existingCategory) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        if (from !== to) {
            await Category.findOneAndUpdate({ name: to }, { name: to }, { upsert: true });
            await Product.updateMany({ category: from }, { $set: { category: to } });
            await Category.deleteOne({ name: from });
        }

        const updateFields: Record<string, unknown> = {};

        const currentImageKey = existingCategory.image?.key || existingCategory.imageKey || '';

        if (removeImage) {
            await deleteCategoryImage(currentImageKey);
            updateFields.image = { url: '', key: '' };
        }

        const resolvedImageUrl = imageUrl ?? legacyImageUrl;
        const resolvedImageKey = imageKey ?? legacyImageKey;

        if (resolvedImageUrl !== undefined || resolvedImageKey !== undefined) {
            if (currentImageKey && resolvedImageKey && currentImageKey !== resolvedImageKey) {
                await deleteCategoryImage(currentImageKey);
            }
            updateFields.image = {
                url: resolvedImageUrl ?? existingCategory.image?.url ?? legacyImageUrl ?? '',
                key: resolvedImageKey ?? existingCategory.image?.key ?? legacyImageKey ?? '',
            };
        }

        if (Object.keys(updateFields).length > 0) {
            await Category.findOneAndUpdate({ name: to }, updateFields, { new: true });
        }

        return NextResponse.json({ success: true, message: 'Category updated' });
    } catch (error: any) {
        console.error('Rename category error:', error);
        return NextResponse.json({ error: error.message || 'Failed to rename category' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';

        if (!name) {
            return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
        }

        await connectDB();
        const category = await Category.findOne({ name }).lean();
        const categoryImageKey = category?.image?.key || category?.imageKey;
        if (categoryImageKey) {
            await deleteCategoryImage(categoryImageKey);
        }
        await Category.deleteOne({ name });
        await Product.updateMany({ category: name }, { $set: { category: '' } });

        return NextResponse.json({ success: true, message: 'Category removed' });
    } catch (error: any) {
        console.error('Delete category error:', error);
        return NextResponse.json({ error: error.message || 'Failed to delete category' }, { status: 500 });
    }
}
