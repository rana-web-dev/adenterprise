'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminLoginPage() {
    const router = useRouter();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!username.trim() || !password.trim()) {
            setError('Username and password are required.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.error || 'Invalid admin credentials.');
            }

            router.push('/admin/dashboard');
        } catch (loginError) {
            setError(loginError instanceof Error ? loginError.message : 'Unable to log in at this time.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <div className="mx-auto flex min-h-screen max-w-6xl items-center px-4 py-10 md:px-6 lg:px-8">
                <div className="grid w-full overflow-hidden rounded-[32px] border border-white/10 bg-slate-900 shadow-2xl lg:grid-cols-[1fr_0.95fr]">
                    <div className="relative hidden min-h-[560px] overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-8 lg:flex lg:flex-col lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-slate-200">
                                ASENTERPRISE
                            </div>
                            <h1 className="mt-8 max-w-md text-4xl font-semibold leading-tight text-white">
                                Secure admin access for your storefront.
                            </h1>
                            <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
                                Manage the catalog, media, pricing, and product operations from a polished control center built for speed and clarity.
                            </p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Catalog</p>
                                <p className="mt-2 text-2xl font-semibold text-white">Live</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                                <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Operations</p>
                                <p className="mt-2 text-2xl font-semibold text-white">24/7</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-center bg-white px-6 py-10 text-slate-900 md:px-10">
                        <div className="w-full max-w-md">
                            <div className="mb-8">
                                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Admin Login</p>
                                <h2 className="mt-2 text-3xl font-semibold text-slate-900">Welcome back</h2>
                                <p className="mt-2 text-sm text-slate-500">Sign in to continue managing your store.</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <label className="block text-sm text-slate-700">
                                   <span className="mb-1.5 block font-medium">Username</span>
                                    <input
                                       type="text"
                                       value={username}
                                       onChange={(event) => setUsername(event.target.value)}
                                       placeholder="admin"
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </label>

                                <label className="block text-sm text-slate-700">
                                    <span className="mb-1.5 block font-medium">Password</span>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        placeholder="Enter your password"
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </label>

                                {error ? (
                                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                        {error}
                                    </div>
                                ) : null}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {loading ? 'Signing in...' : 'Sign In'}
                                </button>
                            </form>

                            <div className="mt-5 flex items-center justify-between gap-3 text-sm text-slate-500">
                                <Link href="/products" className="font-medium text-slate-700 hover:text-slate-900">
                                    View shop
                                </Link>
                                <span>Need help? Contact support</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
