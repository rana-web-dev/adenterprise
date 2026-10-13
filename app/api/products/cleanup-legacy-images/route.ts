import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { getS3ObjectKey, isImgBBFileKey } from '@/lib/media';
import { Product } from '@/lib/models/product';

export async function POST(request: NextRequest) {
    if (request.cookies.get('admin_session')?.value !== 'authenticated') {
        return NextResponse.json({ error: 'Admin login is required to clear product images' }, { status: 401 });
    }

    const bucket = process.env.AWS_S3_BUCKET_NAME || '';
    const region = process.env.AWS_REGION || '';

    try {
        await connectDB();
        const products = await Product.find({}).select('_id images imageKeys').lean();
        let removedImageCount = 0;

        const updates = products.flatMap((product) => {
            const images: string[] = Array.isArray(product.images)
                ? product.images.filter((image: unknown): image is string => typeof image === 'string')
                : [];
            const imageKeys: string[] = Array.isArray(product.imageKeys)
                ? product.imageKeys.filter((key: unknown): key is string => typeof key === 'string')
                : [];
            const removedImageIndexes = new Set<number>();
            const removedKeyIndexes = new Set<number>();

            for (let index = 0; index < images.length; index += 1) {
                const imageKey = imageKeys[index] || '';
                if (imageKey && isImgBBFileKey(imageKey)) {
                    continue;
                }

                const storageKey = imageKey
                    ? getS3ObjectKey(imageKey, bucket, region)
                    : getS3ObjectKey(images[index], bucket, region);
                if (storageKey) {
                    removedImageIndexes.add(index);
                    if (imageKey) {
                        removedKeyIndexes.add(index);
                    }
                }
            }

            for (let index = images.length; index < imageKeys.length; index += 1) {
                const imageKey = imageKeys[index];
                if (!imageKey || isImgBBFileKey(imageKey)) {
                    continue;
                }

                if (getS3ObjectKey(imageKey, bucket, region)) {
                    removedKeyIndexes.add(index);
                }
            }

            if (removedImageIndexes.size === 0 && removedKeyIndexes.size === 0) {
                return [];
            }

            removedImageCount += removedImageIndexes.size;
            return [{
                updateOne: {
                    filter: { _id: product._id },
                    update: {
                        $set: {
                            images: images.filter((_, index) => !removedImageIndexes.has(index)),
                            imageKeys: imageKeys.filter((_, index) => !removedKeyIndexes.has(index)),
                        },
                    },
                },
            }];
        });

        if (updates.length > 0) {
            await Product.bulkWrite(updates);
        }

        return NextResponse.json({
            success: true,
            affectedProductCount: updates.length,
            removedImageCount,
            storageFilesDeleted: false,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to clear legacy product images';
        console.error('Legacy product image cleanup error:', error instanceof Error ? error.name : 'Unknown error', message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
