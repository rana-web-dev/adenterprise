"use client"

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaRegUser } from "react-icons/fa6";
import { FiShoppingCart, FiSearch } from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import CartDrawer from '@/app/components/cart-drawer';
import { CartItem, readCart } from '@/lib/cart';

interface SearchSuggestion {
    _id: string;
    name: string;
    category: string;
    image: string;
    regularPrice: number;
    salePrice?: number; 
}

export default function Header() {
    const pathname = usePathname();
    const searchTimeoutRef = useRef<number | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchSuggestion[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

    useEffect(() => {
        const onCartUpdated = (e: Event) => {
            const customEvent = e as CustomEvent;
            const updated = Array.isArray(customEvent?.detail) ? customEvent.detail : readCart();
            setCartItems(updated);
        };


        window.addEventListener('cart:updated', onCartUpdated as EventListener);
        // open drawer when requested by addToCart
        const onCartOpen = () => setIsDrawerOpen(true);
        window.addEventListener('cart:open', onCartOpen as EventListener);

        // storage event for other tabs
        const onStorage = (e: StorageEvent) => {
            if (e.key === 'asenterprise-cart') setCartItems(readCart());
        };
        window.addEventListener('storage', onStorage);

        return () => {
            window.removeEventListener('cart:updated', onCartUpdated as EventListener);
            window.removeEventListener('cart:open', onCartOpen as EventListener);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            return;
        }

        if (searchTimeoutRef.current) {
            window.clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = window.setTimeout(async () => {
            try {
                const response = await fetch(`/api/products?search=${encodeURIComponent(searchQuery.trim())}&limit=5`);
                const data = await response.json();
                if (response.ok && Array.isArray(data.products)) {
                    setSearchResults(data.products.slice(0, 5).map((product: unknown) => {
                        const item = product as Record<string, unknown>;
                        const images = Array.isArray(item.images) ? item.images.filter((img): img is string => typeof img === 'string' && img.trim() !== '') : [];
                        return {
                            _id: typeof item._id === 'string' ? item._id : '',
                            name: typeof item.name === 'string' ? item.name : 'Untitled product',
                            category: typeof item.category === 'string' ? item.category : 'Uncategorized',
                            image: images[0] || '/placeholder-product.png',
                            regularPrice: typeof item.regularPrice === 'number' ? item.regularPrice : 0, 
                            salePrice: typeof item.salePrice === 'number' ? item.salePrice : undefined,
                        };
                    }));
                } else {
                    setSearchResults([]);
                }
            } catch (error) {
                console.error('Search products error:', error);
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 250);

        return () => {
            if (searchTimeoutRef.current) {
                window.clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchQuery]);

    const totalQuantity = cartItems.reduce((s, it) => s + (it.quantity || 0), 0);

    const pathItems = [
        { path: "/", label: "Home" },
        { path: "/products", label: "Products" },
        { path: "/about", label: "About Us" },
        { path: "/contact", label: "Contact" }
    ]

    return (
        <>
        <div className="bg-(--primary) flex items-center justify-between">
            <div className="container p-2 px-4 md:px-10 flex items-center justify-between">
                <Link href="/" className="inline-block w-12">
                    <Image 
                        src="/logo.webp" 
                        alt="AS Enterprise logo" 
                        width={48} 
                        height={48}
                    />
                </Link>
                <div className="relative hidden sm:block flex-1 max-w-xl">
                    <div className="relative">
                        <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(event) => {
                                const value = event.target.value;
                                setSearchQuery(value);
                                if (!value.trim()) {
                                    setSearchResults([]);
                                    setIsSearching(false);
                                } else {
                                    setIsSearching(true);
                                }
                            }}
                            onFocus={() => setShowSearchSuggestions(true)}
                            onBlur={() => window.setTimeout(() => setShowSearchSuggestions(false), 150)}
                            placeholder="Search products..."
                            className="w-full rounded-full border border-gray-300 bg-white px-11 py-3 text-sm outline-none transition focus:border-(--vivid-red) focus:ring-2 focus:ring-(--vivid-red)/20"
                        />
                    </div>
                    {showSearchSuggestions && (searchResults.length > 0 || (searchQuery.trim() && !isSearching)) && (
                        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
                            {searchResults.length > 0 ? (
                                searchResults.map((product) => (
                                    <Link
                                    key={product._id}
                                    href={`/products/${product._id}`}
                                    className="flex items-center gap-3 border-b border-slate-100 bg-white px-3 py-3 transition-colors hover:bg-slate-50"
                                    onClick={() => setShowSearchSuggestions(false)}
                                >
                                    {/* Product Image */}
                                    <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                                        <img
                                            src={product.image || "/placeholder-product.png"}
                                            alt={product.name}
                                            className="h-full w-full object-contain"
                                            loading="lazy"
                                        />
                                    </div>

                                    {/* Product Information */}
                                    <div className="min-w-0 flex-1">
                                        {/* Product Name */}
                                        <div className="truncate text-[14px] font-medium leading-5 text-slate-800">
                                            {product.name}
                                        </div>
                                        {/* Price */}
                                        <div className="mt-0.5 flex items-center gap-2 leading-4">
                                            {/* Sale Price */}
                                            <span className="text-[14px] font-medium text-orange-600">
                                                ৳{product.salePrice?.toLocaleString() || product.regularPrice?.toLocaleString()}
                                            </span>

                                            {/* Strikethrough Regular Price (only if on sale) */}
                                            {product.salePrice && product.salePrice < product.regularPrice && (
                                                <span className="text-[12px] text-slate-400 line-through">
                                                    ৳{product.regularPrice?.toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                        {/* Category */}
                                        <div className="mt-0.5 truncate text-[12px] leading-4 text-slate-500">
                                            {product.category}
                                        </div>
                                    </div>
                                </Link>
                                ))
                            ) : (
                                <div className="px-4 py-3 text-sm text-slate-500">
                                    {isSearching ? 'Searching products…' : 'No matching products found.'}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex items-center space-x-2">
                    <Link href="/my-account">
                        <FaRegUser size={20}/>
                    </Link>
                    <button onClick={() => setIsDrawerOpen(true)} aria-label="Open cart" className="relative">
                        <FiShoppingCart size={20}/>
                        {totalQuantity > 0 ? (
                            <span className="absolute -right-2 -top-2 inline-flex items-center justify-center rounded-full bg-black text-white text-[10px] w-4 h-4" suppressHydrationWarning>
                                {totalQuantity > 0 ? totalQuantity : null}
                            </span>
                        ) : null}
                    </button>
                </div>
            </div>
        </div>
        <div className="bg-(--black)">
            <nav className="container p-2 md:px-10">
                <ul className="flex space-x-4">
                    {pathItems.map(item => {
                        return (
                            <li key={item.path}>
                                <Link href={item.path} className={`${pathname === item.path ? "text-(--vivid-red)" : "text-white"} hover:text-(--vivid-red) transition-colors duration-300`}>
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>

<CartDrawer isOpen={isDrawerOpen} items={cartItems} onClose={() => setIsDrawerOpen(false)} onRefresh={() => setCartItems(readCart())} />
        </>
    );
}