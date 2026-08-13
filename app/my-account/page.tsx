'use client';

import { useEffect, useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

type AccountMode = 'login' | 'register' | 'dashboard';
type AccountPanel = 'dashboard' | 'orders' | 'account';

type UserProfile = {
    name: string;
    email: string;
};

type OrderItem = {
    _id: string;
    name: string;
    quantity: number;
    salePrice: number;
    regularPrice?: number;
};

type UserOrder = {
    _id: string;
    orderNumber?: string;
    status?: string;
    createdAt?: string;
    totals?: {
        subtotal?: number;
        shipping?: number;
        total?: number;
        paymentCharge?: number;
    };
    customer?: {
        fullName?: string;
        email?: string;
        phone?: string;
        address?: string;
        division?: { id: string; name: string; bn_name: string };
        district?: { id: string; name: string; bn_name: string };
        upazila?: { id: string; name: string; bn_name: string };
    };
    items?: OrderItem[];
    paymentMethod?: string;
    paymentDetails?: {
        number: string;
        transactionId: string;
    };
};

export default function MyAccountPage() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [mode, setMode] = useState<AccountMode>('login');
    const [activePanel, setActivePanel] = useState<AccountPanel>('dashboard');
    const [orders, setOrders] = useState<UserOrder[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<UserOrder | null>(null);
    const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' });
    
    // New states for invoice download
    const invoiceRef = useRef<HTMLDivElement>(null);
    const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
    const [downloadError, setDownloadError] = useState('');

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

    useEffect(() => {
        if (!message) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setMessage('');
        }, 2000);

        return () => window.clearTimeout(timeoutId);
    }, [message]);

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

    const fetchUserOrders = async () => {
        if (!user?.email && !user?.name) {
            setOrders([]);
            return;
        }

        setOrdersLoading(true);
        try {
            const emailRequest = user?.email
                ? fetch(`/api/orders?email=${encodeURIComponent(user.email)}`)
                : Promise.resolve(null);

            const nameRequest = user?.name
                ? fetch(`/api/orders?name=${encodeURIComponent(user.name)}`)
                : Promise.resolve(null);

            const [emailResponse, nameResponse] = await Promise.all([emailRequest, nameRequest]);

            const emailOrders = emailResponse ? await emailResponse.json() : { orders: [] };
            const nameOrders = nameResponse ? await nameResponse.json() : { orders: [] };

            const combined = [...(Array.isArray(emailOrders.orders) ? emailOrders.orders : []), ...(Array.isArray(nameOrders.orders) ? nameOrders.orders : [])];
            const uniqueById = new Map<string, UserOrder>();
            combined.forEach((order) => {
                if (order?._id) {
                    uniqueById.set(order._id, order);
                }
            });

            setOrders(Array.from(uniqueById.values()));
        } catch (error) {
            console.error('Fetch user orders failed:', error);
            setOrders([]);
        } finally {
            setOrdersLoading(false);
        }
    };

    // New handleDownloadInvoice function for all orders
    const handleDownloadInvoice = async (ordersData: UserOrder[]) => {
    // Check if orders data exists
    if (!ordersData || ordersData.length === 0) {
        return;
    }

    // Reset error states
    setDownloadError('');
    setIsDownloadingInvoice(true);
    setDownloadingInvoiceId('all');

    try {
        // Combine all products from all orders
        let allItems: (OrderItem & { orderNumber?: string })[] = [];
        let totalSubtotal = 0;

        // Loop through each order and collect items
        ordersData.forEach((order) => {
            const items = order.items ?? [];
            items.forEach((item) => {
                allItems.push({
                    ...item,
                    orderNumber: order.orderNumber || order._id // Add order ID to each item
                });
            });
            totalSubtotal += order.totals?.subtotal || 0;
        });

        // Calculate delivery cost only once (from first order)
        const deliveryCost = ordersData[0]?.totals?.shipping || 0;
        
        // Calculate payment charge (if any)
        const paymentCharge = ordersData[0]?.totals?.paymentCharge || 0;
        
        // Calculate grand total
        const grandTotal = totalSubtotal + deliveryCost + paymentCharge;

        // Get customer info from first order
        const customer = ordersData[0]?.customer;
        const totalOrders = ordersData.length;

        // Create a temporary container for the invoice
        const container = document.createElement('div');
        container.style.cssText = `
            position: fixed;
            left: -9999px;
            top: 0;
            width: 760px;
            background: white;
            padding: 40px;
            z-index: -1;
        `;
        document.body.appendChild(container);

        // Build the invoice HTML
        container.innerHTML = `
            <div class="invoice-inner" style="font-family: Arial, Helvetica, sans-serif;">
                <!-- Invoice Header -->
                <div class="invoice-head" style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:16px; align-items:flex-start; border-bottom:2px solid #e2e8f0; padding-bottom:16px; margin-bottom:20px;">
                    <div>
                        <p style="font-size:12px; color:#64748b; text-transform:uppercase; letter-spacing:0.3em; margin:0;">Invoice</p>
                        <h2 style="font-size:28px; font-weight:600; color:#0f172a; margin:4px 0 0 0;">All Orders Combined</h2>
                    </div>
                </div>

                <!-- Customer and Order Details -->
                <div style="display:flex; flex-wrap:wrap; gap:24px; padding:16px 0; border-bottom:1px solid #e2e8f0;">
                    <!-- Left side - Customer Information -->
                    <div style="flex:1; min-width:280px;">
                        <p style="font-weight:700; font-size:14px; color:#334155; margin:0 0 4px 0;">Customer</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Name: ${customer?.fullName || 'N/A'}</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Phone: ${customer?.phone || 'N/A'}</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Email: ${customer?.email || 'N/A'}</p>
                        <p style="font-weight:700; margin-top:10px; font-size:14px; color:#334155; margin:8px 0 4px 0;">Location</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Division: ${customer?.division?.bn_name || customer?.division?.name || 'N/A'}</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">District: ${customer?.district?.bn_name || customer?.district?.name || 'N/A'}</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Upazila: ${customer?.upazila?.bn_name || customer?.upazila?.name || 'N/A'}</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">Address: ${customer?.address || 'N/A'}</p>
                        <p style="font-weight:700; margin-top:10px; font-size:14px; color:#334155; margin:8px 0 4px 0;">Payment Method</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">${ordersData[0]?.paymentMethod || 'Cash on Delivery'}</p>
                        <p style="font-weight:700; margin-top:10px; font-size:14px; color:#334155; margin:8px 0 4px 0;">Total Orders</p>
                        <p style="font-size:14px; color:#64748b; margin:2px 0;">${totalOrders} Orders</p>
                    </div>
                    
                    <!-- Right side - Order Summary -->
                    <div style="min-width:200px; background:#f8fafc; padding:16px; border-radius:8px;">
                        <p style="font-size:14px; color:#0f172a; margin:0 0 4px 0;"><span style="font-weight:700; color:#334155;">Status:</span> All Orders</p>
                        <p style="margin-top:8px; font-size:14px; color:#0f172a; margin:4px 0;"><span style="font-weight:700; color:#334155;">Total Items:</span> ${allItems.length}</p>
                        <p style="margin-top:8px; font-size:14px; color:#0f172a; margin:4px 0;"><span style="font-weight:700; color:#334155;">Delivery Cost:</span> BDT ${deliveryCost.toFixed(2)}</p>
                        ${paymentCharge > 0 ? `
                        <p style="margin-top:8px; font-size:14px; color:#0f172a; margin:4px 0;"><span style="font-weight:700; color:#334155;">Payment Charge:</span> BDT ${paymentCharge.toFixed(2)}</p>
                        ` : ''}
                        <div style="display:flex; gap:8px; align-items:baseline; margin-top:8px; border-top:2px solid #020617; padding-top:8px;">
                            <span style="font-weight:700; color:#334155; font-size:14px;">Grand Total:</span>
                            <span style="font-size:22px; font-weight:700; color:#020617;">BDT ${grandTotal.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <!-- Products Table -->
                <div style="margin-top:16px; overflow-x:auto; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px;">
                        <thead style="background:#f1f5f9;">
                            <tr>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">#</th>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">Order ID</th>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">Product Name</th>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">Qty</th>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">Unit Price</th>
                                <th style="padding:8px 12px; text-align:left; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; font-size:12px;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${allItems.map((item, idx) => `
                                <tr style="border-top:1px solid #e2e8f0;">
                                    <td style="padding:8px 12px; color:#64748b; font-size:12px;">${idx + 1}</td>
                                    <td style="padding:8px 12px; color:#64748b; font-size:12px; font-weight:500;">${item.orderNumber || 'N/A'}</td>
                                    <td style="padding:8px 12px; font-weight:500; color:#0f172a; font-size:12px;">${item.name}</td>
                                    <td style="padding:8px 12px; color:#64748b; font-size:12px;">${item.quantity}</td>
                                    <td style="padding:8px 12px; color:#64748b; font-size:12px;">BDT ${item.salePrice?.toFixed(2) || '0.00'}</td>
                                    <td style="padding:8px 12px; font-weight:600; color:#0f172a; font-size:12px;">BDT ${((item.salePrice || 0) * (item.quantity || 0)).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                            
                            <!-- Subtotal Row -->
                            <tr style="border-top:2px solid #cbd5e1;">
                                <td colspan="5" style="padding:8px 12px; text-align:right; font-weight:600; color:#334155; font-size:12px;">Subtotal (All Items):</td>
                                <td style="padding:8px 12px; font-weight:600; color:#0f172a; font-size:12px;">BDT ${totalSubtotal.toFixed(2)}</td>
                            </tr>
                            
                            <!-- Delivery Cost Row -->
                            <tr>
                                <td colspan="5" style="padding:8px 12px; text-align:right; font-weight:600; color:#334155; font-size:12px;">Delivery Cost:</td>
                                <td style="padding:8px 12px; font-weight:600; color:#0f172a; font-size:12px;">BDT ${deliveryCost.toFixed(2)}</td>
                            </tr>
                            
                            <!-- Payment Charge Row (if applicable) -->
                            ${paymentCharge > 0 ? `
                            <tr>
                                <td colspan="5" style="padding:8px 12px; text-align:right; font-weight:600; color:#334155; font-size:12px;">Payment Charge:</td>
                                <td style="padding:8px 12px; font-weight:600; color:#0f172a; font-size:12px;">BDT ${paymentCharge.toFixed(2)}</td>
                            </tr>
                            ` : ''}
                            
                            <!-- Grand Total Row -->
                            <tr style="border-top:2px solid #94a3b8; background:#f8fafc;">
                                <td colspan="5" style="padding:8px 12px; text-align:right; font-size:16px; font-weight:700; color:#0f172a;">Grand Total:</td>
                                <td style="padding:8px 12px; font-size:16px; font-weight:700; color:#0f172a;">BDT ${grandTotal.toFixed(2)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Footer -->
                <div style="margin-top:16px; border-top:2px solid #e2e8f0; padding-top:16px;">
                    <p style="font-size:14px; font-weight:500; color:#0f172a; margin:0;">Thank you for your orders from AS Enterprise.</p>
                </div>
            </div>
        `;

        // Wait for DOM to update
        await new Promise(resolve => setTimeout(resolve, 300));

        // Capture the invoice using html2canvas
        const canvas = await html2canvas(container, {
            backgroundColor: '#ffffff',
            scale: 3.25,
            useCORS: true,
            width: 760,
            height: container.scrollHeight,
            windowWidth: 760,
        });

        // Convert to image
        const imgData = canvas.toDataURL('image/jpeg');
        
        // Create PDF
        const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pdfWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Add image to PDF
        let position = 0;
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);

        // Handle multi-page if content exceeds one page
        let heightLeft = imgHeight - pdfHeight;
        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pdfHeight;
        }

        // Download the PDF
        pdf.save('all-orders-invoice.pdf');
        
        // Clean up temporary container
        document.body.removeChild(container);
    } catch (error) {
        // Handle errors
        console.error('Invoice download failed:', error);
        setDownloadError(error instanceof Error ? error.message : 'Could not download invoice');
        setMessage('Failed to download invoice. Please try again.');
    } finally {
        // Reset loading states
        setIsDownloadingInvoice(false);
        setDownloadingInvoiceId(null);
    }
};

    const handleLogout = () => {
        setUser(null);
        setMode('login');
        setActivePanel('dashboard');
        setSelectedOrderForInvoice(null);
        setLoginForm({ email: '', password: '' });
        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('my-account-user');
        }
        setMessage('You have been signed out.');
        resetFeedback();
    };

    const openProfileEditor = () => {
        setProfileForm({
            name: user?.name ?? '',
            email: user?.email ?? '',
            password: '',
        });
        setIsEditProfileOpen(true);
    };

    const handleProfileUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user?.email) {
            setError('Please login again to update your profile.');
            return;
        }

        const trimmedName = profileForm.name.trim();
        const trimmedEmail = profileForm.email.trim().toLowerCase();
        const trimmedPassword = profileForm.password.trim();

        if (!trimmedName || !trimmedEmail) {
            setError('Name and email are required.');
            return;
        }

        try {
            const response = await fetch('/api/my-account/update', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    currentEmail: user.email,
                    name: trimmedName,
                    email: trimmedEmail,
                    password: trimmedPassword || undefined,
                }),
            });

            const result = await response.json();
            if (!response.ok || result?.error) {
                throw new Error(result?.error || 'Unable to update profile.');
            }

            const updatedUser = {
                name: result.user?.name ?? trimmedName,
                email: result.user?.email ?? trimmedEmail,
            };

            setUser(updatedUser);
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('my-account-user', JSON.stringify(updatedUser));
            }
            setProfileForm({ name: '', email: '', password: '' });
            setIsEditProfileOpen(false);
            setMessage('Profile updated successfully.');
        } catch (err) {
            console.error('Profile update error:', err);
            setError(err instanceof Error ? err.message : 'Unable to update profile.');
        }
    };

    useEffect(() => {
        if (mode === 'dashboard' && activePanel === 'orders' && user?.email) {
            void fetchUserOrders();
        }
    }, [mode, activePanel, user?.email]);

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
                                <nav className="space-y-3">
                                    <button
                                        type="button"
                                        onClick={() => setActivePanel('dashboard')}
                                        className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${activePanel === 'dashboard' ? 'bg-slate-900 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                                    >
                                        <span>Dashboard</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActivePanel('orders');
                                            void fetchUserOrders();
                                        }}
                                        className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${activePanel === 'orders' ? 'bg-slate-900 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                                    >
                                        <span>Orders</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActivePanel('account')}
                                        className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${activePanel === 'account' ? 'bg-slate-900 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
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
                                </nav>
                            </aside>

                            <section className="rounded-3xl border border-slate-200 bg-slate-50 p-8">
                                {activePanel === 'orders' ? (
                                    <div>
                                        <div className="mb-6 flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm text-slate-500">My orders</p>
                                                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Order history</h2>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setActivePanel('dashboard')}
                                                className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                                            >
                                                Back to dashboard
                                            </button>
                                        </div>

                                        {ordersLoading ? (
                                            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
                                                Loading your orders...
                                            </div>
                                        ) : orders.length === 0 ? (
                                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
                                                You have not placed any orders yet.
                                            </div>
                                        ) : (
                                            <>
                                                <div className="mb-4 flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (orders.length > 0) {
                                                                void handleDownloadInvoice(orders);
                                                            }
                                                        }}
                                                        disabled={orders.length === 0 || downloadingInvoiceId !== null}
                                                        className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                                                    >
                                                        {downloadingInvoiceId ? 'Downloading...' : 'Download All Invoices'}
                                                    </button>
                                                </div>

                                                <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
                                                    <table className="min-w-full text-left text-sm text-slate-700">
                                                        <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-500">
                                                            <tr>
                                                                <th className="px-4 py-3 font-semibold">Order</th>
                                                                <th className="px-4 py-3 font-semibold">Items</th>
                                                                <th className="px-4 py-3 font-semibold">Billing Phone</th>
                                                                <th className="px-4 py-3 font-semibold">Qty</th>
                                                                <th className="px-4 py-3 font-semibold">Delivery Cost</th>
                                                                <th className="px-4 py-3 font-semibold">Total</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {orders.map((order) => {
                                                                const allItems = order.items ?? [];
                                                                const totalQty = allItems.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
                                                                const itemNames = allItems.map((item) => item.name).join(', ');

                                                                return (
                                                                    <tr key={order._id} className="border-t border-slate-200 align-top">
                                                                        <td className="px-4 py-4">
                                                                            <div className="flex flex-col gap-1">
                                                                                <span className="font-semibold text-slate-900">{order.orderNumber || 'Order'}</span>
                                                                                <span className="text-xs text-slate-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</span>
                                                                                <span className="mt-1 inline-flex w-fit rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-medium text-emerald-700">
                                                                                    {order.status || 'Pending'}
                                                                                </span>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-4 py-4 text-slate-600">
                                                                            {itemNames || 'No items'}
                                                                        </td>
                                                                        <td className="px-4 py-4 text-slate-600">
                                                                            {order.customer?.phone || 'N/A'}
                                                                        </td>
                                                                        <td className="px-4 py-4 text-slate-600">
                                                                            {totalQty}
                                                                        </td>
                                                                        <td className="px-4 py-4 text-slate-600">
                                                                            BDT {order.totals?.shipping ?? 0}
                                                                        </td>
                                                                        <td className="px-4 py-4 font-semibold text-slate-900">
                                                                            BDT {order.totals?.total ?? 0}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </>
                                        )}

                                    </div>
                                ) : activePanel === 'account' ? (
                                    <div>
                                        <div className="mb-6 flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm text-slate-500">Account details</p>
                                                <h2 className="mt-2 text-2xl font-semibold text-slate-900">User information</h2>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={openProfileEditor}
                                                className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                                            >
                                                Edit
                                            </button>
                                        </div>

                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div className="rounded-3xl border border-slate-200 bg-white p-5">
                                                <p className="text-sm font-semibold text-slate-500">Full name</p>
                                                <p className="mt-3 text-lg font-medium text-slate-900">{user?.name || 'Not provided'}</p>
                                            </div>

                                            <div className="rounded-3xl border border-slate-200 bg-white p-5">
                                                <p className="text-sm font-semibold text-slate-500">Email address</p>
                                                <p className="mt-3 text-lg font-medium text-slate-900">{user?.email || 'Not provided'}</p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <>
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
                                    </>
                                )}
                            </section>
                        </div>
                    </div>
                </div>
            </div>

            {isEditProfileOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
                    <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">Edit profile</p>
                                <h3 className="mt-1 text-2xl font-semibold text-slate-900">Update account details</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsEditProfileOpen(false)}
                                className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50"
                            >
                                Close
                            </button>
                        </div>

                        <form onSubmit={handleProfileUpdate} className="space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Full name</label>
                                <input
                                    type="text"
                                    value={profileForm.name}
                                    onChange={(event) => setProfileForm((prev) => ({ ...prev, name: event.target.value }))}
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                                <input
                                    type="email"
                                    value={profileForm.email}
                                    onChange={(event) => setProfileForm((prev) => ({ ...prev, email: event.target.value }))}
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">New password (optional)</label>
                                <input
                                    type="password"
                                    value={profileForm.password}
                                    onChange={(event) => setProfileForm((prev) => ({ ...prev, password: event.target.value }))}
                                    placeholder="Leave blank to keep current password"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsEditProfileOpen(false)}
                                    className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                                >
                                    Save changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}