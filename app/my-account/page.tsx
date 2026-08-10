'use client';

import { useEffect, useState } from 'react';

type AccountMode = 'login' | 'register' | 'dashboard';

type UserProfile = {
    name: string;
    email: string;
};

export default function MyAccountPage() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [mode, setMode] = useState<AccountMode>('login');

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const stored = sessionStorage.getItem('my-account-user');
        if (!stored) {
            return;
        }

        try {
            const parsed = JSON.parse(stored) as UserProfile;
            if (!parsed?.name || !parsed?.email) {
                sessionStorage.removeItem('my-account-user');
                return;
            }

            window.requestAnimationFrame(() => {
                setUser(parsed);
                setMode('dashboard');
            });
        } catch {
            sessionStorage.removeItem('my-account-user');
        }
    }, []);
    const [loginForm, setLoginForm] = useState({ email: '', password: '' });
    const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const resetFeedback = () => {
        setError('');
        setMessage('');
    };

    const handleLoginSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        resetFeedback();

        if (!loginForm.email.trim() || !loginForm.password.trim()) {
            setError('Please enter an email and password to continue.');
            return;
        }

        setBusy(true);

        try {
            const response = await fetch('/api/my-account/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: loginForm.email.trim().toLowerCase(),
                    password: loginForm.password,
                }),
            });

            const result = await response.json();
            if (!response.ok || result?.error) {
                setError(result?.error || 'Unable to login. Please check your credentials.');
                return;
            }

            setUser(result.user);
            setMode('dashboard');
            setMessage(result.message || 'Welcome back!');
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('my-account-user', JSON.stringify(result.user));
            }
        } catch (err) {
            setError('Unable to login. Please try again.');
            console.error('Login error:', err);
        } finally {
            setBusy(false);
        }
    };

    const handleRegisterSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        resetFeedback();

        if (!registerForm.name.trim() || !registerForm.email.trim() || !registerForm.password || !registerForm.confirmPassword) {
            setError('Please complete all fields before registering.');
            return;
        }

        if (registerForm.password !== registerForm.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setBusy(true);

        try {
            const response = await fetch('/api/my-account/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: registerForm.name.trim(),
                    email: registerForm.email.trim().toLowerCase(),
                    password: registerForm.password,
                }),
            });

            const result = await response.json();
            if (!response.ok || result?.error) {
                setError(result?.error || 'Unable to register user.');
                return;
            }

            setUser(result.user);
            setMode('dashboard');
            setMessage(result.message || 'Registration successful.');
            setRegisterForm({ name: '', email: '', password: '', confirmPassword: '' });
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('my-account-user', JSON.stringify(result.user));
            }
        } catch (err) {
            setError('Unable to register. Please try again.');
            console.error('Registration error:', err);
        } finally {
            setBusy(false);
        }
    };

    const handleLogout = () => {
        setUser(null);
        setMode('login');
        setLoginForm({ email: '', password: '' });
        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('my-account-user');
        }
        setMessage('You have been signed out.');
        resetFeedback();
    };

    return (
        <div className="min-h-screen bg-slate-50 py-12">
            <div className={mode === 'dashboard' ? 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8' : 'mx-auto max-w-3xl px-4 sm:px-6 lg:px-8'}>
                <div className="rounded-[28px] border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="mb-8">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">My Account</p>
                        <h1 className="mt-3 text-3xl font-semibold text-slate-900">Welcome back</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                            Sign in to access your dashboard or register a new account without changing the page.
                        </p>
                    </div>

                    {error ? (
                        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    ) : null}

                    {message ? (
                        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                            {message}
                        </div>
                    ) : null}

                    <div className={mode !== 'login' ? 'hidden' : 'block'}>
                        <form onSubmit={handleLoginSubmit} className="space-y-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                                <input
                                    type="email"
                                    value={loginForm.email}
                                    onChange={(event) => setLoginForm((prev) => ({ ...prev, email: event.target.value }))}
                                    placeholder="you@example.com"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
                                <input
                                    type="password"
                                    value={loginForm.password}
                                    onChange={(event) => setLoginForm((prev) => ({ ...prev, password: event.target.value }))}
                                    placeholder="Enter your password"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={busy}
                                className="inline-flex w-full justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {busy ? 'Signing in...' : 'Sign In'}
                            </button>
                        </form>

                        <div className="mt-6 border-t border-slate-200 pt-6 text-center text-sm text-slate-600">
                            Not registered yet?{' '}
                            <button
                                type="button"
                                onClick={() => {
                                    resetFeedback();
                                    setMode('register');
                                }}
                                className="font-semibold text-slate-900 underline underline-offset-4 transition hover:text-slate-700"
                            >
                                Register Now
                            </button>
                        </div>
                    </div>

                    <div className={mode !== 'register' ? 'hidden' : 'block'}>
                        <form onSubmit={handleRegisterSubmit} className="space-y-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Full name</label>
                                <input
                                    type="text"
                                    value={registerForm.name}
                                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, name: event.target.value }))}
                                    placeholder="Your full name"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                                <input
                                    type="email"
                                    value={registerForm.email}
                                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, email: event.target.value }))}
                                    placeholder="you@example.com"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
                                    <input
                                        type="password"
                                        value={registerForm.password}
                                        onChange={(event) => setRegisterForm((prev) => ({ ...prev, password: event.target.value }))}
                                        placeholder="Choose a password"
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">Confirm password</label>
                                    <input
                                        type="password"
                                        value={registerForm.confirmPassword}
                                        onChange={(event) => setRegisterForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                                        placeholder="Retype your password"
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={busy}
                                className="inline-flex w-full justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {busy ? 'Creating account...' : 'Register Account'}
                            </button>
                        </form>

                        <div className="mt-6 border-t border-slate-200 pt-6 text-center text-sm text-slate-600">
                            Already registered?{' '}
                            <button
                                type="button"
                                onClick={() => {
                                    resetFeedback();
                                    setMode('login');
                                }}
                                className="font-semibold text-slate-900 underline underline-offset-4 transition hover:text-slate-700"
                            >
                                Login instead
                            </button>
                        </div>
                    </div>

                    <div className={mode !== 'dashboard' ? 'hidden' : 'block'}>
                        <div className="grid gap-6 xl:grid-cols-[240px_1fr]">
                            <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Menu</p>
                                <nav className="space-y-1">
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-left text-sm font-semibold text-white shadow-sm"
                                    >
                                        <span>Dashboard</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Orders</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Downloads</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Address</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Account Details</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Logout</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                    >
                                        <span>Edit</span>
                                    </button>
                                </nav>
                            </aside>

                            <section className="rounded-3xl border border-slate-200 bg-slate-50 p-8">
                                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <p className="text-sm text-slate-500">Account dashboard</p>
                                        <h2 className="mt-2 text-2xl font-semibold text-slate-900">Hello, {user?.name || 'user'}!</h2>
                                        <p className="mt-2 text-sm text-slate-600">
                                            You are logged in with {user?.email}. Manage your profile and preferences from here.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                                    >
                                        Logout
                                    </button>
                                </div>

                                <div className="grid gap-6 sm:grid-cols-2">
                                    <div className="rounded-3xl border border-slate-200 bg-white p-5">
                                        <p className="text-sm font-semibold text-slate-500">Account email</p>
                                        <p className="mt-3 text-lg font-medium text-slate-900">{user?.email}</p>
                                    </div>

                                    <div className="rounded-3xl border border-slate-200 bg-white p-5">
                                        <p className="text-sm font-semibold text-slate-500">Profile name</p>
                                        <p className="mt-3 text-lg font-medium text-slate-900">{user?.name}</p>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
