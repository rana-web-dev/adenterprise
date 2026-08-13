'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { addToCart, CartItem, readCart } from '@/lib/cart';
import { useFacebookPixel } from '@/app/hooks/useFacebookPixel';
import { generateEventId } from '@/lib/eventId';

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
}

const truncateWords = (text: string, maxWords = 10) => {
    const words = text?.trim().split(/\s+/).filter(Boolean) ?? [];
    if (words.length <= maxWords) {
        return text;
    }

    return `${words.slice(0, maxWords).join(' ')}...`;
};

export default function ProductsPage() {
    return (
        <Suspense fallback={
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
        }>
            <ProductsPageContent />
        </Suspense>
    );
}

function ProductsPageContent() {
    const hasTracked = useRef(false);
    const viewCategoryTracked = useRef(false);
    const { trackEvent } = useFacebookPixel();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [products, setProducts] = useState<ProductRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(searchParams?.get('category') || 'all');
    const [sortBy, setSortBy] = useState('featured');
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [categories, setCategories] = useState<string[]>([]);

    useEffect(() => {
        const categoryParam = searchParams?.get('category') || 'all';
        setSelectedCategory(categoryParam);
    }, [searchParams]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/products');
            const data = await response.json();

            if (!response.ok) {
                console.warn('Failed to fetch products:', data?.error || response.statusText);
                setProducts([]);
                return;
            }

            setProducts(Array.isArray(data.products) ? data.products : []);
        } catch (error) {
            console.error('Fetch products error:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            if (!res.ok) {
                console.warn('Failed to load categories:', data?.error || res.statusText);
                setCategories([]);
                return;
            }
            setCategories(Array.isArray(data.categories) ? data.categories.map((c: any) => c.name) : []);
        } catch (err) {
            console.error('Fetch categories error:', err);
            setCategories([]);
        }
    };

    useEffect(() => {
        void fetchProducts();
        void fetchCategories();
        setCartItems(readCart());
    }, []);

    // ✅ Track ViewCategory - No sessionStorage check
    useEffect(() => {
        if (products.length === 0 || hasTracked.current) return;

        const eventId = generateEventId();

        try {
            trackEvent('ViewCategory', {
                category_name: 'All Products',
                content_ids: products.map(p => p._id),
                contents: products.slice(0, 10).map(p => ({
                    id: p._id,
                    quantity: 1,
                    item_price: p.regularPrice,
                })),
                currency: 'BDT',
                num_items: products.length,
            }, eventId);

            hasTracked.current = true;
            console.log('[Facebook Pixel] ViewCategory tracked:', eventId);

        } catch (error) {
            console.error('[Facebook Pixel] Failed to track ViewCategory:', error);
        }
    }, [products, trackEvent]);

    const refreshCart = () => {
        setCartItems(readCart());
    };

    const handleAddToCart = (product: ProductRecord) => {
        const price = product.salePrice > 0 ? product.salePrice : product.regularPrice;
        const eventId = generateEventId();

        // ✅ Browser event
        try {
            trackEvent('AddToCart', {
                content_ids: [product._id],
                content_name: product.name,
                content_type: 'product',
                value: price,
                currency: 'BDT',
                quantity: 1,
                category: product.category,
            }, eventId);
            console.log('[Facebook Pixel] AddToCart tracked:', eventId);
        } catch (error) {
            console.error('Failed to track AddToCart on browser:', error);
        }

        // ✅ Server event (for deduplication)
        try {
            fetch('/api/fb-conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventName: 'AddToCart',
                    eventData: {
                        content_ids: [product._id],
                        content_name: product.name,
                        content_type: 'product',
                        value: price,
                        currency: 'BDT',
                        quantity: 1,
                        category: product.category,
                    },
                    eventId: eventId,
                }),
            }).catch(err => console.error('Failed to track AddToCart on server:', err));
        } catch (error) {
            console.error('Failed to track AddToCart on server:', error);
        }

        const updatedCart = addToCart({
            _id: product._id,
            name: product.name,
            category: product.category,
            salePrice: product.salePrice,
            regularPrice: product.regularPrice,
            stock: product.stock,
            images: product.images,
        });

        setCartItems(updatedCart);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cart:open'));
        }
    };

    const handleBuyNow = (product: ProductRecord) => {
        const price = product.salePrice > 0 ? product.salePrice : product.regularPrice;
        const eventId = generateEventId();

         // ✅ Browser event - InitiateCheckout
        try {
            trackEvent('InitiateCheckout', {
                value: price,
                currency: 'BDT',
                content_ids: [product._id],
                content_name: product.name,
                content_type: 'product',
                num_items: 1,
                category: product.category,
            }, eventId);
            console.log('[Facebook Pixel] InitiateCheckout tracked:', eventId);
        } catch (error) {
            console.error('Failed to track InitiateCheckout on browser:', error);
        }

        // ✅ Server event (for deduplication)
        try {
            fetch('/api/fb-conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventName: 'InitiateCheckout',
                    eventData: {
                        value: price,
                        currency: 'BDT',
                        content_ids: [product._id],
                        content_name: product.name,
                        content_type: 'product',
                        num_items: 1,
                        category: product.category,
                    },
                    eventId: eventId,
                }),
            }).catch(err => console.error('Failed to track InitiateCheckout on server:', err));
        } catch (error) {
            console.error('Failed to track InitiateCheckout on server:', error);
        }

        const updatedCart = addToCart({
            _id: product._id,
            name: product.name,
            category: product.category,
            salePrice: product.salePrice,
            regularPrice: product.regularPrice,
            stock: product.stock,
            images: product.images,
        });

        setCartItems(updatedCart);
        router.push('/checkout');
    };


    const filteredProducts = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLowerCase();

        const matched = products.filter((product) => {
            const matchesSearch = !normalizedSearch || product.name.toLowerCase().includes(normalizedSearch);
            const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
            return matchesSearch && matchesCategory;
        });

        const sorted = [...matched].sort((a, b) => {
            if (sortBy === 'price-asc') {
                return a.salePrice - b.salePrice;
            }

            if (sortBy === 'price-desc') {
                return b.salePrice - a.salePrice;
            }

            if (sortBy === 'name-asc') {
                return a.name.localeCompare(b.name);
            }

            if (sortBy === 'name-desc') {
                return b.name.localeCompare(a.name);
            }

            return Number(b.featured) - Number(a.featured);
        });

        return sorted;
    }, [products, searchTerm, selectedCategory, sortBy]);

    return (
        <>
            <div className="min-h-screen bg-slate-50 text-slate-900">
                <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 lg:px-8">
                    <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
                        <span className="font-semibold text-slate-700">ASENTERPRISE</span>
                        <span>›</span>
                        <span>Shop</span>
                    </div>

                    <div className="mb-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-8 text-white shadow-sm">
                        <h1 className="text-3xl font-semibold md:text-4xl">Shop All Products</h1>
                        <p className="mt-2 max-w-2xl text-sm text-slate-200">
                            Explore the latest product collection with curated search and fresh category filtering.
                        </p>
                    </div>

                    <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder="Search products..."
                                    className="w-full rounded-full border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <select
                                value={selectedCategory}
                                onChange={(event) => setSelectedCategory(event.target.value)}
                                className="rounded-full border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                            >
                                <option value="all">All Categories</option>
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="text-sm text-slate-600">{filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}</span>
                            <select
                                value={sortBy}
                                onChange={(event) => setSortBy(event.target.value)}
                                className="rounded-full border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                            >
                                <option value="featured">Sort: Default</option>
                                <option value="price-asc">Price: Low to High</option>
                                <option value="price-desc">Price: High to Low</option>
                                <option value="name-asc">Name: A to Z</option>
                                <option value="name-desc">Name: Z to A</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 shadow-sm">
                            Loading products...
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 shadow-sm">
                            No products found for the current search and filters.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                            {filteredProducts.map((product) => {
                                const displayImage = product.images?.[0] ?? '/placeholder-product.png';
                                const title = truncateWords(product.name, 10);

                                return (
                                    <article key={product._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                                        <Link href={`/products/${product._id}`} className="block">
                                            <div className="relative">
                                                <img
                                                    src={displayImage}
                                                    alt={product.name}
                                                    className="h-36 sm:h-64 w-full object-cover"
                                                />
                                            </div>
                                        </Link>

                                        <div className="p-4">
                                            <div className="mb-3 flex items-center justify-between">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-600">
                                                    {product.category}
                                                </span>
                                                {product.featured && (
                                                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                                                        Featured
                                                    </span>
                                                )}
                                            </div>

                                            <Link href={`/products/${product._id}`} className="block">
                                                <h2 className="mb-2 text-base md:text-lg font-medium text-slate-900 hover:text-slate-700 break-words">{title}</h2>
                                            </Link>
                                            <div className="flex flex-col sm:flex-row sm:gap-2">
                                                <p className="sm:mb-4 text-base font-semibold text-slate-600 line-through">
                                                    {product.regularPrice > 0 ? `BDT ${product.regularPrice}` : ''}
                                                </p>

                                                <p className="mb-4 text-base font-semibold text-red-700">
                                                    {product.salePrice > 0 ? `BDT ${product.salePrice}` : ''}
                                                </p>
                                            </div>
                                            <div className="flex flex-col sm:flex-row justify-between gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddToCart(product)}
                                                    className="w-full flex-1 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                                                >
                                                    Add to Cart
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleBuyNow(product)}
                                                    className="w-full flex-1 rounded-full bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700 cursor-pointer"
                                                >
                                                    Buy Now
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
