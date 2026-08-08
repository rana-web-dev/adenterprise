'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { CartItem, getCartTotals, removeCartItem, updateCartQuantity } from '@/lib/cart';

interface CartDrawerProps {
    isOpen: boolean;
    items: CartItem[];
    onClose: () => void;
    onRefresh: () => void;
}

export default function CartDrawer({ isOpen, items, onClose, onRefresh }: CartDrawerProps) {
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const totals = getCartTotals(items);

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 bg-slate-950/40" onClick={onClose} />

            <div className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">Cart</h2>
                        <p className="text-sm text-slate-500">{items.length} item{items.length === 1 ? '' : 's'}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                        Close
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    {items.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
                            Your cart is empty.
                        </div>
                    ) : (
                        items.map((item) => (
                            <div key={item._id} className="rounded-2xl border border-slate-200 p-3">
                                <div className="flex gap-3">
                                    <img
                                        src={item.images?.[0] ?? '/placeholder-product.png'}
                                        alt={item.name}
                                        className="h-20 w-20 rounded-xl object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-sm font-semibold text-slate-900">{item.name}</h3>
                                        <p className="mt-1 text-sm text-slate-600">BDT {item.salePrice}</p>
                                        <div className="mt-3 flex items-center justify-between gap-2">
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
                                                        onRefresh();
                                                    }}
                                                    className="h-6 w-6 rounded-full bg-slate-100 text-sm text-slate-700 cursor-pointer"
                                                >
                                                    −
                                                </button>
                                                <span className="text-sm text-slate-700">{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateCartQuantity(item._id, item.quantity + 1);
                                                        onRefresh();
                                                    }}
                                                    className="h-6 w-6 rounded-full bg-slate-100 text-sm text-slate-700 cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    removeCartItem(item._id);
                                                    onRefresh();
                                                }}
                                                className="text-xs font-medium text-red-600 cursor-pointer"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="border-t border-slate-200 bg-slate-50 p-5">
                    <div className="mb-3 flex items-center justify-between text-sm text-slate-600">
                        <span>Subtotal</span>
                        <span>BDT {totals.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="mb-4 flex items-center justify-between text-sm text-slate-600">
                        <span>Shipping</span>
                        <span>BDT {totals.shipping.toFixed(2)}</span>
                    </div>
                    <div className="mb-5 flex items-center justify-between text-base font-semibold text-slate-900">
                        <span>Total</span>
                        <span>BDT {totals.total.toFixed(2)}</span>
                    </div>

                    <Link
                        href="/checkout"
                        onClick={onClose}
                        className="block border border-slate-900 rounded-full bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white hover:text-slate-900 transition hover:bg-transparent cursor-pointer"
                    >
                        Go to Checkout
                    </Link>
                    <Link
                        href="/cart"
                        onClick={onClose}
                        className="block mt-4 rounded-full border border-slate-900 hover:border border-slate-900 text-black px-4 py-3 text-center text-sm font-semibold transition hover:bg-slate-900 hover:text-white cursor-pointer"
                    >
                        Go to Cart
                    </Link>
                </div>
            </div>
        </div>
    );
}
