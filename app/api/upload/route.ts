// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getS3ObjectKey, isImgBBFileKey } from '@/lib/media';

const s3Client = new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
});

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const folder = formData.get('folder') as string || 'images/products';

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4'];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
        }

        // Validate file size
        const maxSize = file.type.startsWith('video/') ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size > maxSize) {
            return NextResponse.json({ error: 'File too large' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        if (file.type.startsWith('image/')) {
            const apiKey = process.env.IMGBB_API_KEY;
            if (!apiKey) {
                console.error('ImgBB upload configuration is missing IMGBB_API_KEY');
                return NextResponse.json({ error: 'Image upload is not configured' }, { status: 500 });
            }

            const uploadUrl = new URL('https://api.imgbb.com/1/upload');
            uploadUrl.searchParams.set('key', apiKey);
            const imageResponse = await fetch(uploadUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ image: buffer.toString('base64') }),
            });
            const result = await imageResponse.json() as {
                success?: boolean;
                data?: { id?: string; url?: string };
                error?: { message?: string };
            };

            if (!imageResponse.ok || !result.success || !result.data?.id || !result.data.url) {
                console.error('ImgBB upload failed:', result.error?.message || imageResponse.statusText);
                return NextResponse.json(
                    { error: result.error?.message || 'Image upload failed' },
                    { status: 502 }
                );
            }

            return NextResponse.json({
                success: true,
                url: result.data.url,
                fileName: `imgbb:${result.data.id}`,
                folder,
            });
        }

        const fileExtension = file.name.split('.').pop();
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(7);
        const fileName = `${folder}/${timestamp}-${randomString}.${fileExtension}`;

        const command = new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME!,
            Key: fileName,
            Body: buffer,
            ContentType: file.type
        });

        await s3Client.send(command);

        const imageUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;

        return NextResponse.json({ 
            success: true, 
            url: imageUrl,
            fileName: fileName,
            folder: folder
        });

    } catch (error) {
        const message = error instanceof Error ? error.message : 'Upload failed';
        console.error('Upload error:', error instanceof Error ? error.name : 'Unknown error', message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const fileName = body?.fileName as string | undefined;

        if (!fileName) {
            return NextResponse.json({ error: 'No file name provided' }, { status: 400 });
        }

        if (isImgBBFileKey(fileName)) {
            return NextResponse.json(
                { error: 'Deleting ImgBB images is not supported by this integration' },
                { status: 501 }
            );
        }

        const bucket = process.env.AWS_S3_BUCKET_NAME;
        const region = process.env.AWS_REGION;
        if (!bucket || !region) {
            console.error('S3 deletion configuration is missing AWS_S3_BUCKET_NAME or AWS_REGION');
            return NextResponse.json({ error: 'S3 deletion is not configured' }, { status: 500 });
        }

        const objectKey = getS3ObjectKey(fileName, bucket, region);
        if (!objectKey) {
            return NextResponse.json({ error: 'Invalid S3 image key or URL' }, { status: 400 });
        }

        const command = new DeleteObjectCommand({
            Bucket: bucket,
            Key: objectKey,
        });

        await s3Client.send(command);

        return NextResponse.json({ success: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Delete failed';
        console.error('Delete error:', error instanceof Error ? error.name : 'Unknown error', message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}