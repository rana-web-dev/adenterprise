// app/products/page.tsx (Server Component)
import { Suspense } from 'react';
import { connectDB } from '@/lib/mongo';
import { Product } from '@/lib/models/product';
import { Category } from '@/lib/models/category';
import { ProductsClient } from './products-client';

interface ProductRecord {
    _id: string;
    name: string;
    description: string;
    features: string;
    problemTitle: string;
    problem: string;
    solution: string;
    salePrice: number;
    regularPrice: number;
    category: string;
    stock: number;
    images: string[];
    imageKeys: string[];
    videos: string[];
    videoKeys: string[];
    featured: boolean;
    offerTime?: string;
}

async function getProducts() {
    try {
        await connectDB();
        console.log('✅ Connected to MongoDB');
        
        const products = await Product.find({ isShopProduct: { $ne: true } })
            .sort({ createdAt: -1 })
            .lean();
        
        console.log('✅ Products found:', products.length);
        
        return products.map((product) => ({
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
        }));
    } catch (error) {
        console.error('❌ Failed to fetch products:', error);
        return [];
    }
}

async function getCategories() {
    try {
        await connectDB();
        const categories = await Category.find({}).lean();
        return categories.map((cat) => cat.name);
    } catch (error) {
        console.error('❌ Failed to fetch categories:', error);
        return [];
    }
}

function ProductsLoading() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 lg:px-8">
                <div className="mb-8 h-28 animate-pulse rounded-3xl bg-slate-200" />
                <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <div key={index} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default async function ProductsPage() {
    console.log('🔍 ProductsPage: Starting...');
    
    const [products, categories] = await Promise.all([
        getProducts(),
        getCategories(),
    ]);

    console.log('✅ ProductsPage: Products:', products.length, 'Categories:', categories.length);

    return (
        <Suspense fallback={<ProductsLoading />}>
            <ProductsClient 
                initialProducts={products} 
                initialCategories={categories} 
            />
        </Suspense>
    );
}