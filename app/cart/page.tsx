'use client';

import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';
import { CartItem, clearCart, readCart, removeCartItem, updateCartQuantity } from '@/lib/cart';

export default function CartPage() {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isHydrated, setIsHydrated] = useState(false);

    const refreshCart = () => {
        setItems(readCart());
    };

    const [deliveryCostInsideDhaka, setDeliveryCostInsideDhaka] = useState<number>(0);
    const [deliveryCostLoading, setDeliveryCostLoading] = useState(false);
    const [deliveryCostError, setDeliveryCostError] = useState('');

    useEffect(() => {
        setItems(readCart());
        setIsHydrated(true);

        const fetchDeliveryCost = async () => {
            try {
                setDeliveryCostLoading(true);
                const res = await fetch('/api/delivery-cost');
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data?.error || 'Unable to fetch delivery cost');
                }
                setDeliveryCostInsideDhaka(Number(data.deliveryCost?.inside_dhaka ?? 0));
            } catch (err: any) {
                console.error('Fetch delivery cost failed:', err);
                setDeliveryCostError(err?.message || 'Failed to load delivery cost');
            } finally {
                setDeliveryCostLoading(false);
            }
        };

        void fetchDeliveryCost();
    }, []);

    const totals = useMemo(() => {
        const subtotal = items.reduce((total, item) => total + item.salePrice * item.quantity, 0);
        const shipping = items.length > 0 ? deliveryCostInsideDhaka : 0;
        const total = subtotal + shipping;
        return { subtotal, shipping, total };
    }, [items, deliveryCostInsideDhaka]);

    if (!isHydrated) {
        return <div className="min-h-screen bg-slate-50 p-6 text-sm text-slate-500">Loading cart...</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
                    <span className="font-semibold text-slate-700">ASENTERPRISE</span>
                    <span>›</span>
                    <span>Cart</span>
                </div>

                <div className="mb-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-8 text-white shadow-sm">
                    <h1 className="text-3xl font-semibold">Your Cart</h1>
                    <p className="mt-2 text-sm text-slate-200">Review the selected products before checkout.</p>
                </div>

                {items.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <p className="text-lg font-semibold text-slate-900">Your cart is empty.</p>
                        <Link href="/products" className="mt-4 inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white">
                            Continue Shopping
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[1.5fr_0.8fr]">
                        <div className="space-y-4">
                            {items.map((item) => (
                                <div key={item._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <div className="flex gap-4">
                                        <img
                                            src={item.images?.[0] ?? '/placeholder-product.png'}
                                            alt={item.name}
                                            className="h-28 w-28 rounded-xl object-cover"
                                        />
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <h2 className="text-lg font-semibold text-slate-900">{item.name}</h2>
                                                    <p className="mt-1 text-sm text-slate-600">{item.category}</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        removeCartItem(item._id);
                                                        refreshCart();
                                                    }}
                                                    className="text-sm font-medium text-red-600"
                                                >
                                                    Remove
                                                </button>
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                                <div className="flex items-center gap-2 rounded-full border border-slate-200 px-2 py-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const nextQuantity = item.quantity - 1;
                                                            if (nextQuantity <= 0) {
                                                                removeCartItem(item._id);
                                                            } else {
                                                                updateCartQuantity(item._id, nextQuantity);
                                                            }
                                                            refreshCart();
                                                        }}
                                                        className="h-7 w-7 rounded-full bg-slate-100 text-slate-700"
                                                    >
                                                        −
                                                    </button>
                                                    <span className="min-w-8 text-center text-sm text-slate-700">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            updateCartQuantity(item._id, item.quantity + 1);
                                                            refreshCart();
                                                        }}
                                                        className="h-7 w-7 rounded-full bg-slate-100 text-slate-700"
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                <div className="text-right">
                                                    <p className="text-sm text-slate-500">Price</p>
                                                    <p className="text-base font-semibold text-slate-900">BDT {item.salePrice}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
                            <div className="mt-4 space-y-3 text-sm text-slate-700">
                                <div className="flex items-center justify-between">
                                    <span>Subtotal</span>
                                    <span>BDT {totals.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span>Delivery Cost</span>
                                    <span>BDT {totals.shipping.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
                                    <span>Total</span>
                                    <span>BDT {totals.total.toFixed(2)}</span>
                                </div>
                            </div>

                            <Link href="/checkout" className="mt-6 block rounded-full bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-slate-700">
                                Proceed to Checkout
                            </Link>
                            <button
                                type="button"
                                onClick={() => {
                                    clearCart();
                                    refreshCart();
                                }}
                                className="mt-3 block w-full rounded-full border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                            >
                                Clear Cart
                            </button>
                        </aside>
                    </div>
                )}
            </div>
        </div>
    );
}
