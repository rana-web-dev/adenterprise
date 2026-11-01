// app/products/[id]/page.tsx (Server Component)
import { Suspense } from 'react';
import { connectDB } from '@/lib/mongo';
import { Product } from '@/lib/models/product';
import { ProductDetailsClient } from './product-details-client';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

// ✅ Generate metadata for SEO
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
    // ✅ Await params
    const { id } = await params;
    
    try {
        await connectDB();
        const product = await Product.findOne({ _id: id, isShopProduct: { $ne: true } }).lean();
        
        if (!product) {
            return {
                title: 'Product Not Found',
                description: 'The requested product could not be found.',
            };
        }

        const cleanDescription = product.description?.replace(/<[^>]*>/g, '').substring(0, 160) || `Buy ${product.name} at AS Enterprise`;

        return {
            title: `${product.name} - AS Enterprise`,
            description: cleanDescription,
            keywords: `${product.name}, ${product.category}, buy online, AS Enterprise`,
            openGraph: {
                title: product.name,
                description: cleanDescription,
                images: product.images?.[0] ? [product.images[0]] : ['/logo.webp'],
                url: `https://asenterprise.store/products/${id}`,
            },
        };
    } catch (error) {
        return {
            title: 'Product - AS Enterprise',
            description: 'View product details at AS Enterprise',
        };
    }
}

// ✅ Fetch product on the server
async function getProduct(id: string) {
    try {
        await connectDB();
        const product = await Product.findOne({ _id: id, isShopProduct: { $ne: true } }).lean();
        
        if (!product) {
            return null;
        }

        return {
            _id: product._id.toString(),
            name: product.name || '',
            description: product.description || '',
            features: product.features || '',
            problemTitle: product.problemTitle || '',
            problem: product.problem || '',
            solution: product.solution || '',
            salePrice: product.salePrice || 0,
            regularPrice: product.regularPrice || 0,
            category: product.category || '',
            stock: product.stock || 0,
            images: Array.isArray(product.images) ? product.images.filter(Boolean) : [],
            imageKeys: Array.isArray(product.imageKeys) ? product.imageKeys.filter(Boolean) : [],
            videos: Array.isArray(product.videos) ? product.videos.filter(Boolean) : [],
            videoKeys: Array.isArray(product.videoKeys) ? product.videoKeys.filter(Boolean) : [],
            featured: product.featured || false,
            offerTime: product.offerTime ? new Date(product.offerTime).toISOString() : undefined,
        };
    } catch (error) {
        console.error('Failed to fetch product:', error);
        return null;
    }
}

// ✅ Loading fallback
function ProductLoading() {
    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="mx-auto max-w-7xl">
                <div className="animate-pulse">
                    <div className="h-96 rounded-3xl bg-slate-200" />
                    <div className="mt-6 h-12 w-3/4 rounded-xl bg-slate-200" />
                    <div className="mt-4 h-32 rounded-xl bg-slate-200" />
                </div>
            </div>
        </div>
    );
}

// ✅ Main page component - params is a Promise
export default async function ProductDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    // ✅ Await params
    const { id } = await params;
    
    // ✅ Fetch product on the server
    const product = await getProduct(id);

    if (!product) {
        notFound();
    }

    return (
        <Suspense fallback={<ProductLoading />}>
            <ProductDetailsClient initialProduct={product} />
        </Suspense>
    );
}