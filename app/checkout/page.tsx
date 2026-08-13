'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CartItem, clearCart, getCartTotals, readCart } from '@/lib/cart';
import {
    getDivisions,
    getDistrictsByDivision,
    getUpazilasByDistrict,
    type Division,
    type District,
    type Upazila,
} from '@/lib/locations-data';

export default function CheckoutPage() {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isHydrated, setIsHydrated] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [placedOrder, setPlacedOrder] = useState<any | null>(null);

    const [divisions, setDivisions] = useState<Division[]>([]);
    const [districts, setDistricts] = useState<District[]>([]);
    const [upazilas, setUpazilas] = useState<Upazila[]>([]);
    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [selectedUpazila, setSelectedUpazila] = useState('');

    // Checkout form state
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
    const [paymentNumber, setPaymentNumber] = useState('');
    const [transactionId, setTransactionId] = useState('');

    const bdMobileNumberRegex = /^01\d{9}$/;
    const getTransactionIdPattern = (method: string) => (method === 'bKash' ? /^[A-Z0-9]{10}$/ : /^[A-Z0-9]{8}$/);

    // Inline error messages
    const [fullNameError, setFullNameError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [addressError, setAddressError] = useState('');
    const [paymentMethodError, setPaymentMethodError] = useState('');
    const [paymentNumberError, setPaymentNumberError] = useState('');
    const [transactionIdError, setTransactionIdError] = useState('');
    const [orderError, setOrderError] = useState('');
    const [deliveryCostInsideDhaka, setDeliveryCostInsideDhaka] = useState(0);
    const [deliveryCostOutsideDhaka, setDeliveryCostOutsideDhaka] = useState(0);
    const [deliveryCostLoading, setDeliveryCostLoading] = useState(false);
    const [deliveryCostError, setDeliveryCostError] = useState('');
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState('');
 
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const savedUser = sessionStorage.getItem('my-account-user');
            if (savedUser) {
                try {
                    const parsedUser = JSON.parse(savedUser) as { name?: string; email?: string };
                    if (parsedUser.name) {
                        setFullName(parsedUser.name);
                    }
                    if (parsedUser.email) {
                        setEmail(parsedUser.email);
                    }
                } catch {
                    // ignore corrupted session storage data
                }
            }
        }

        setItems(readCart());
        setIsHydrated(true);

        const loadedDivisions = getDivisions();
        setDivisions(loadedDivisions);

        const fetchDeliveryCost = async () => {
            try {
                setDeliveryCostLoading(true);
                const res = await fetch('/api/delivery-cost');
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data?.error || 'Unable to fetch delivery cost');
                }

                setDeliveryCostInsideDhaka(Number(data.deliveryCost?.inside_dhaka ?? 0));
                setDeliveryCostOutsideDhaka(Number(data.deliveryCost?.outside_dhaka ?? 0));
            } catch (err: any) {
                console.error('Delivery cost fetch failed:', err);
                setDeliveryCostError(err?.message || 'Failed to load delivery cost');
            } finally {
                setDeliveryCostLoading(false);
            }
        };

        void fetchDeliveryCost();
    }, []);

    const cartSubtotal = useMemo(() => items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0), [items]);

    const selectedDivisionInfo = useMemo(
        () => divisions.find((division) => division.id === selectedDivision),
        [divisions, selectedDivision]
    );

    const selectedDistrictInfo = useMemo(
        () => districts.find((district) => district.id === selectedDistrict),
        [districts, selectedDistrict]
    );

    const selectedUpazilaInfo = useMemo(
        () => upazilas.find((upazila) => upazila.id === selectedUpazila),
        [upazilas, selectedUpazila]
    );

    const outsideDhakaUpazilaNames = useMemo(
        () => new Set([
            'আশুলিয়া',
            'ধামরাই',
            'দোহার',
            'হেমায়েতপুর',
            'কেরানীগঞ্জ মডেল',
            'নবাবগঞ্জ',
            'সাভার',
            'সাভার মডেল',
            'দক্ষিণ কেরানীগঞ্জ',
        ].map((name) => name.toLowerCase())),
        []
    );

    const isOutsideDhakaUpazila = useMemo(() => {
        const upazilaName = selectedUpazilaInfo?.bn_name || selectedUpazilaInfo?.name || '';
        if (!upazilaName) {
            return false;
        }

        const normalizedName = upazilaName.trim().toLowerCase();
        return Array.from(outsideDhakaUpazilaNames).some((name) =>
            normalizedName === name || normalizedName.includes(name) || name.includes(normalizedName)
        );
    }, [outsideDhakaUpazilaNames, selectedUpazilaInfo]);

    const selectedDeliveryCost = useMemo(() => {
        if (isOutsideDhakaUpazila) {
            return deliveryCostOutsideDhaka;
        }

        if (selectedDistrictInfo) {
            const isDhakaDistrict = selectedDistrictInfo.name === 'Dhaka' || selectedDistrictInfo.bn_name === 'ঢাকা';
            return isDhakaDistrict ? deliveryCostInsideDhaka : deliveryCostOutsideDhaka;
        }

        if (selectedDivisionInfo) {
            const isDhakaDivision = selectedDivisionInfo.name === 'Dhaka' || selectedDivisionInfo.bn_name === 'ঢাকা';
            return isDhakaDivision ? deliveryCostInsideDhaka : deliveryCostOutsideDhaka;
        }

        return deliveryCostInsideDhaka;
    }, [isOutsideDhakaUpazila, selectedDistrictInfo, selectedDivisionInfo, deliveryCostInsideDhaka, deliveryCostOutsideDhaka]);

    const paymentChargeLabel = paymentMethod === 'bKash' ? 'bKash Charge' : paymentMethod === 'Nagad' ? 'Nagad Charge' : '';

    const totals = useMemo(() => {
        const paymentCharge = paymentMethod === 'bKash' || paymentMethod === 'Nagad'
            ? Number((cartSubtotal * 0.015).toFixed(2))
            : 0;

        return {
            subtotal: cartSubtotal,
            shipping: selectedDeliveryCost,
            paymentCharge,
            total: cartSubtotal + selectedDeliveryCost + paymentCharge,
        };
    }, [cartSubtotal, paymentMethod, selectedDeliveryCost]);

    if (!isHydrated) {
        return <div className="min-h-screen bg-slate-50 p-6 text-sm text-slate-500">Loading checkout...</div>;
    }

    const handlePlaceOrder = async () => {
        // Clear previous errors
        setFullNameError('');
        setPhoneError('');
        setAddressError('');
        setPaymentMethodError('');
        setPaymentNumberError('');
        setTransactionIdError('');
        setOrderError('');

        let hasError = false;

        if (!fullName.trim()) {
            setFullNameError('Full Name is required');
            hasError = true;
        }

        if (!phone.trim()) {
            setPhoneError('Phone is required');
            hasError = true;
        } else {
            // Validate Bangladesh mobile number: 11 digits starting with 01 (e.g. 01XXXXXXXXX)
            const bdPhoneRegex = /^01\d{9}/;
            if (!bdPhoneRegex.test(phone)) {
                setPhoneError('Enter valid number!');
                hasError = true;
            }
        }

        if (!address.trim()) {
            setAddressError('Address is required');
            hasError = true;
        }

        if (!paymentMethod.trim()) {
            setPaymentMethodError('Please select a payment method');
            hasError = true;
        } else if (paymentMethod !== 'Cash on Delivery') {
            if (!paymentNumber.trim()) {
                setPaymentNumberError('Please enter your payment number');
                hasError = true;
            } else if (!bdMobileNumberRegex.test(paymentNumber.trim())) {
                setPaymentNumberError('Enter a valid Bangladesh mobile number');
                hasError = true;
            }

            if (!transactionId.trim()) {
                setTransactionIdError('Please enter the transaction ID');
                hasError = true;
            } else if (!getTransactionIdPattern(paymentMethod).test(transactionId.trim().toUpperCase())) {
                setTransactionIdError(paymentMethod === 'bKash'
                    ? 'Transaction ID must be 10 uppercase letters/numbers'
                    : 'Transaction ID must be 8 uppercase letters/numbers');
                hasError = true;
            }
        }

        if (!selectedDivision) {
            setOrderError('Please select a division');
            hasError = true;
        } else if (!selectedDistrict) {
            setOrderError('Please select a district');
            hasError = true;
        } else if (!selectedUpazila) {
            setOrderError('Please select an upazila');
            hasError = true;
        }

        if (deliveryCostLoading) {
            setOrderError('Delivery cost is still loading. Please wait.');
            hasError = true;
        }

        if (deliveryCostError) {
            setOrderError('Unable to determine delivery cost. Please refresh the page.');
            hasError = true;
        }

        if (hasError) return;

        // Build payload
        const division = divisions.find((d) => d.id === selectedDivision);
        const district = districts.find((d) => d.id === selectedDistrict);
        const upazila = upazilas.find((u) => u.id === selectedUpazila);

        const payload: any = {
            customer: {
                fullName: fullName.trim(),
                phone: phone.trim(),
                email: email.trim(),
                address: address.trim(),
                ...(division && { division: { id: division.id, name: division.name, bn_name: division.bn_name } }),
                ...(district && { district: { id: district.id, name: district.name, bn_name: district.bn_name } }),
                ...(upazila && { upazila: { id: upazila.id, name: upazila.name, bn_name: upazila.bn_name } }),
            },
            paymentMethod: paymentMethod.trim(),
            paymentDetails: paymentMethod === 'Cash on Delivery'
                ? undefined
                : {
                      number: paymentNumber.trim(),
                      transactionId: transactionId.trim(),
                  },
            items: items.map((it) => ({ _id: it._id, name: it.name, quantity: it.quantity, salePrice: it.salePrice, regularPrice: it.regularPrice })),
            totals,
        };

        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (!res.ok) {
                const message = data?.error || 'Failed to place order';
                setOrderError(message);
                return;
            }

            // success
            setOrderPlaced(true);
            setPlacedOrder(data.order ?? null);
            clearCart();
            setItems([]);

            // Reset form
            setFullName('');
            setPhone('');
            setEmail('');
            setAddress('');
            setPaymentMethod('Cash on Delivery');
            setPaymentNumber('');
            setTransactionId('');
            setSelectedDivision('');
            setSelectedDistrict('');
            setSelectedUpazila('');
            setDistricts([]);
            setUpazilas([]);
        } catch (err) {
            console.error('Order submission failed:', err);
            setOrderError('Network error while placing order');
        }
    };
 
    const handleDownloadInvoice = async () => {
        if (!placedOrder) return;
        setDownloadError('');
        setIsDownloading(true);
 
        try {
            const invoiceElement = document.querySelector('.printable-invoice') as HTMLElement | null;
            if (!invoiceElement) throw new Error('Invoice content not found');
 
            invoiceElement.classList.add('capture-invoice');
            const html2canvas = (await import('html2canvas')).default;
            const { jsPDF } = await import('jspdf');
 
            const canvas = await html2canvas(invoiceElement, {
                backgroundColor: '#ffffff',
                scale: 3.25,
                useCORS: true,
                scrollY: -window.scrollY,
                onclone: (doc) => {
                    Array.from(doc.querySelectorAll('link[rel="stylesheet"], style')).forEach((el) => el.remove());
                    const safeStyle = doc.createElement('style');
                    safeStyle.textContent = `
                        .printable-invoice {
                            background: #ffffff;
                            color: #0f172a;
                            padding: 36px;   
                            box-sizing: border-box;
                            width: 100%;
                            max-width: 760px;
                            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                            font-size: 16px;
                            line-height: 1.6;
                        }
                        .printable-invoice .invoice-inner {
                            display: flex;
                            flex-direction: column;
                            gap: 28px;
                        }
                        .printable-invoice .invoice-head {
                            display: flex;
                            flex-wrap: wrap;
                            justify-content: space-between;
                            gap: 16px;
                            align-items: flex-start;
                        }
                        .printable-invoice .invoice-head h2 {
                            font-size: 32px;
                            line-height: 1.1;
                            margin: 0;
                        }
                        .printable-invoice .invoice-number {
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            border-radius: 9999px;
                            background: #020617;
                            color: #ffffff;
                            padding: 0 12px 15px 12px;
                            font-size: 0.95rem;
                            font-weight: 700;
                            line-height: 1;
                        }
                        .printable-invoice .invoice-details {
                            display: flex;
                            flex-wrap: wrap;
                            justify-content: space-between;
                            gap: 24px;
                        }
                        .printable-invoice .customer, .printable-invoice .payment-method, .printable-invoice .payment-details, .printable-invoice .b-n-charge, .printable-invoice .order-date {
                            font-weight: 600;
                        }
                        .printable-invoice .total-paid-container {
                            display: flex;
                            gap: 5px;
                            align-items: end;
                        }
                        .printable-invoice .total-paid-ammount {
                            font-size: 24px;
                            font-weight: 700;
                        }
                        .printable-invoice .customer-details {
                            max-width: 60%;
                            min-width: 0;
                            display: flex;
                            flex-direction: column;
                            gap: 14px;
                        }
                        .printable-invoice .customer-details p,
                        .printable-invoice .status-card p {
                            margin: 0;
                            font-size: 16px;
                        }
                        .printable-invoice .customer-details .text-sm,
                        .printable-invoice .status-card .text-sm {
                            font-size: 14px;
                        }
                        .printable-invoice .location {
                            padding-top: 10px;
                            font-weight: 600;
                        }
                        .printable-invoice .status-card {
                            min-width: 240px;
                            background: #f8fafc;
                            padding: 22px;
                            border-radius: 10px;
                        }
                        .printable-invoice .status-card span {
                            font-weight: 600;
                        }
                        .printable-invoice .table-wrapper {
                            width: 100%;
                            overflow-x: auto;
                            border-radius: 10px;
                            background: #f8fafc;
                            border: 1px solid #e2e8f0;
                        }
                        .printable-invoice .invoice-table {
                            width: 100%;
                            border-collapse: collapse;
                            font-size: 15px;
                        }
                        .printable-invoice .invoice-table th,
                        .printable-invoice .invoice-table td {
                            padding: 5px 18px 20px 18px;
                            text-align: left;
                            border-bottom: 1px solid #e2e8f0;
                            color: #0f172a;
                        }
                        .printable-invoice .invoice-table thead {
                            background: #f1f5f9;
                            color: #475569;
                        }
                        .capture-invoice .invoice-actions {
                            display: none !important;
                        }
                    `;
                    doc.head.appendChild(safeStyle);
                },
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.88);
            const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgProps = pdf.getImageProperties(imgData);
            const imgWidth = pdfWidth;
            const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);

            let heightLeft = imgHeight - pdfHeight;
            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pdfHeight;
            }

            const fileName = `invoice-${placedOrder.orderNumber ?? placedOrder._id}.pdf`;
            pdf.save(fileName);
        } catch (err: any) {
            console.error('Invoice download failed:', err);
            setDownloadError(err?.message || 'Could not download invoice');
        } finally {
            const invoiceElement = document.querySelector('.printable-invoice') as HTMLElement | null;
            if (invoiceElement) {
                invoiceElement.classList.remove('capture-invoice');
            }
            setIsDownloading(false);
        }
    };
 
    return (
        <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
                    <span className="font-semibold text-slate-700">ASENTERPRISE</span>
                    <span>›</span>
                    <span>Checkout</span>
                </div>

                <div className="mb-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-8 text-white shadow-sm">
                    <h1 className="text-3xl font-semibold">Checkout</h1>
                    <p className="mt-2 text-sm text-slate-200">Confirm your order and complete the payment details.</p>
                </div>

                {orderPlaced && placedOrder ? (
                    <>
                        <div className="printable-invoice rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                            <div className="invoice-inner">
                                <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between invoice-head">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Invoice</p>
                                        <h2 className="text-3xl font-semibold text-slate-900">Order Confirmed</h2>
                                    </div>
                                    <div className="inline-flex rounded-3xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white invoice-number">
                                        {placedOrder.orderNumber || 'Invoice Number Pending'}
                                    </div>
                                </div>
 
                                <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between invoice-details">
                                    <div className="space-y-4 lg:max-w-[60%] customer-details">
                                        <div>
                                            <p className="customer text-sm font-semibold text-slate-700">Customer</p>
                                            <p className="text-base text-slate-500">Name: {placedOrder.customer?.fullName}</p>
                                            <p className="text-sm text-slate-500">Phone: {placedOrder.customer?.phone}</p>
                                            <p className="text-sm text-slate-500">Email: {placedOrder.customer?.email}</p>
                                            <p className="text-sm text-slate-500">Address: {placedOrder.customer?.address}</p>
                                            <p className="location mt-2 text-sm font-semibold text-slate-700">Location</p>
                                            <p className="text-sm text-slate-500">Division: {placedOrder.customer?.division?.name ?? placedOrder.customer?.division?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">District: {placedOrder.customer?.district?.name ?? placedOrder.customer?.district?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">Upazila: {placedOrder.customer?.upazila?.name ?? placedOrder.customer?.upazila?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">Address: {placedOrder.customer?.address}</p>
                                        </div>
                                        <div>
                                            <p className="payment-method text-sm font-semibold text-slate-700">Payment Method</p>
                                            <p className="text-base text-slate-900">{placedOrder.paymentMethod || paymentMethod || 'Cash on Delivery'}</p>
                                        </div>
                                        {placedOrder.paymentMethod && placedOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <div>
                                                <p className="payment-details text-sm font-semibold text-slate-700">Payment Details</p>
                                                <p className="text-sm text-slate-500">Number: {placedOrder.paymentDetails?.number || 'N/A'}</p>
                                                <p className="text-sm text-slate-500">Transaction ID: {placedOrder.paymentDetails?.transactionId || 'N/A'}</p>
                                            </div>
                                        ) : null}
                                        {placedOrder.paymentMethod && placedOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <p className="text-base text-slate-900"><span className="b-n-charge font-semibold text-slate-700">{placedOrder.paymentMethod === 'bKash' ? 'bKash Charge' : 'Nagad Charge'}:</span> BDT {((placedOrder.totals?.paymentCharge != null ? placedOrder.totals.paymentCharge : ((placedOrder.paymentMethod === 'bKash' || placedOrder.paymentMethod === 'Nagad') ? Number(((placedOrder.totals?.subtotal ?? 0) * 0.015).toFixed(2)) : 0))).toFixed(2)}</p>
                                        ) : null}
                                        <div>
                                            <p className="order-date text-sm font-semibold text-slate-700">Order Date</p>
                                            <p className="text-base text-slate-900">{new Date(placedOrder.createdAt).toLocaleString()}</p>
                                        </div>
                                    </div>
 
                                    <div className="min-w-[240px] rounded-3xl bg-slate-50 p-5 status-card">
                                        <p className="text-base text-slate-900"><span className="font-semibold text-slate-700">Status:</span> {placedOrder.status}</p>
                                        <p className="mt-3 text-base text-slate-900"><span className="font-semibold text-slate-700">Delivery Cost:</span> BDT {placedOrder.totals?.shipping?.toFixed?.(2) ?? '0.00'}</p>
                                        {placedOrder.paymentMethod && placedOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <p className="mt-2 text-base text-slate-900"><span className="font-semibold text-slate-700">{placedOrder.paymentMethod === 'bKash' ? 'bKash Charge:' : 'Nagad Charge:'}</span> BDT {((placedOrder.totals?.paymentCharge != null ? placedOrder.totals.paymentCharge : ((placedOrder.paymentMethod === 'bKash' || placedOrder.paymentMethod === 'Nagad') ? Number(((placedOrder.totals?.subtotal ?? 0) * 0.015).toFixed(2)) : 0))).toFixed(2)}</p>
                                        ) : null}
                                        <p className="total-paid-container mt-4 text-2xl font-semibold text-slate-900"><span className="total-paid text-base font-semibold text-slate-700">Total Paid:</span> <span className="total-paid-ammount">BDT {placedOrder.totals?.total?.toFixed?.(2) ?? '0.00'}</span></p>
                                    </div>
                                </div>

                                <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200 bg-slate-50 table-wrapper">
                                    <table className="min-w-full text-left text-sm invoice-table">
                                        <thead className="bg-slate-100 text-slate-600">
                                            <tr>
                                                <th className="px-4 py-3">Product</th>
                                                <th className="px-4 py-3">Qty</th>
                                                <th className="px-4 py-3">Price</th>
                                                <th className="px-4 py-3">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {Array.isArray(placedOrder.items) && placedOrder.items.map((item: any) => (
                                                <tr key={item._id} className="border-t border-slate-200">
                                                    <td className="px-4 py-4 text-slate-900">{item.name}</td>
                                                    <td className="px-4 py-4 text-slate-600">{item.quantity}</td>
                                                    <td className="px-4 py-4 text-slate-600">BDT {item.salePrice.toFixed(2)}</td>
                                                    <td className="px-4 py-4 text-slate-900">BDT {(item.salePrice * item.quantity).toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between invoice-actions-wrap">
                                    <p className="text-sm font-medium text-black">
                                        Thank you for your order from AS Enterprise.
                                    </p>
                                    <div className="invoice-actions flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                                        <button
                                            type="button"
                                            onClick={handleDownloadInvoice}
                                            disabled={isDownloading}
                                            className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                        >
                                            {isDownloading ? 'Downloading...' : 'Download Invoice'}
                                        </button>
                                        {downloadError ? <p className="text-sm text-rose-600">{downloadError}</p> : null}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                ) : items.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <p className="text-lg font-semibold text-slate-900">No products in checkout.</p>
                        <Link href="/products" className="mt-4 inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white">
                            Browse Products
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-semibold text-slate-900">Delivery Information</h2>
                            <form className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); handlePlaceOrder(); }}>
                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block">Full Name <span className="text-rose-600">*</span></span>
                                    <input
                                        type="text"
                                        required
                                        value={fullName}
                                        onChange={(e) => { setFullName(e.target.value); if (fullNameError) setFullNameError(''); }}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                    />
                                    {fullNameError ? <p className="mt-1 text-rose-600 text-sm">{fullNameError}</p> : null}
                                </label>

                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block">Phone <span className="text-rose-600">*</span></span>
                                    <input
                                        type="number"
                                        required
                                        value={phone}
                                        onChange={(e) => {
                                            // allow only digits, limit to 11 characters
                                            const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
                                            setPhone(digits);
                                            if (phoneError) setPhoneError('');
                                        }}
                                        inputMode="numeric"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                    />
                                    {phoneError ? <p className="mt-1 text-rose-600 text-sm">{phoneError}</p> : null}
                                </label>
                                {/* Hide number input spin buttons */}
                                <style>{`input[type=number]::-webkit-outer-spin-button, input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; } input[type=number] { -moz-appearance: textfield; }`}</style>

                                <div className="md:col-span-3">
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        placeholder="your@email.com"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div className="grid gap-4 md:grid-cols-3 md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <select
                                            value={selectedDivision}
                                            onChange={(e) => {
                                                const divisionId = e.target.value;
                                                setSelectedDivision(divisionId);
                                                setSelectedDistrict('');
                                                setSelectedUpazila('');
                                                setDistricts(divisionId ? getDistrictsByDivision(divisionId) : []);
                                                setUpazilas([]);
                                                if (orderError) setOrderError('');
                                            }}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                            required
                                        >
                                            <option value="">Select Division</option>
                                            {divisions.map((division) => (
                                                <option key={division.id} value={division.id}>
                                                    {division.name} ({division.bn_name})
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="text-sm text-slate-700">
                                        <select
                                            value={selectedDistrict}
                                            onChange={(e) => {
                                                const districtId = e.target.value;
                                                setSelectedDistrict(districtId);
                                                setSelectedUpazila('');
                                                setUpazilas(districtId ? getUpazilasByDistrict(districtId) : []);
                                                if (orderError) setOrderError('');
                                            }}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                            disabled={!selectedDivision}
                                            required
                                        >
                                            <option value="">Select District</option>
                                            {districts.map((district) => (
                                                <option key={district.id} value={district.id}>
                                                    {district.name} ({district.bn_name})
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="text-sm text-slate-700">
                                        <select
                                            value={selectedUpazila}
                                            onChange={(e) => {
                                                setSelectedUpazila(e.target.value);
                                                if (orderError) setOrderError('');
                                            }}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                            disabled={!selectedDistrict}
                                            required
                                        >
                                            <option value="">Select Upazila</option>
                                            {upazilas.map((upazila) => (
                                                <option key={upazila.id} value={upazila.id}>
                                                    {upazila.name} ({upazila.bn_name})
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {orderError ? <p className="text-sm text-rose-600">{orderError}</p> : null}
                                </div>

                                <label className="text-sm text-slate-700 md:col-span-2">
                                    <span className="mb-1 block">Address <span className="text-rose-600">*</span></span>
                                    <textarea
                                        required
                                        rows={4}
                                        value={address}
                                        onChange={(e) => { setAddress(e.target.value); if (addressError) setAddressError(''); }}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                    />
                                    {addressError ? <p className="mt-1 text-rose-600 text-sm">{addressError}</p> : null}
                                </label>

                                <div className="md:col-span-2">
                                    <p className="mb-3 text-sm font-medium text-slate-700">Payment Method</p>
                                    <div className="grid gap-3">
                                        {['Cash on Delivery', 'bKash', 'Nagad'].map((method) => (
                                            <label key={method} className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm transition hover:border-slate-400">
                                                <input
                                                    type="radio"
                                                    name="payment-method"
                                                    value={method}
                                                    checked={paymentMethod === method}
                                                    onChange={() => {
                                                        setPaymentMethod(method);
                                                        setPaymentNumber('');
                                                        setTransactionId('');
                                                        if (paymentMethodError) setPaymentMethodError('');
                                                        if (paymentNumberError) setPaymentNumberError('');
                                                        if (transactionIdError) setTransactionIdError('');
                                                    }}
                                                    className="h-4 w-4 accent-slate-900"
                                                />
                                                <span>{method}</span>
                                            </label>
                                        ))}
                                    </div>
                                    {paymentMethodError ? <p className="mt-2 text-rose-600 text-sm">{paymentMethodError}</p> : null}

                                    {paymentMethod === 'bKash' ? (
                                        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                            <p className="text-md font-semibold text-slate-900">Send Money to: 01909261518</p>
                                            <div className="mt-3 grid gap-3">
                                                <label className="text-sm text-slate-700">
                                                    <span className="mb-1 block">1. Your bKash Number</span>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={paymentNumber}
                                                        onChange={(e) => {
                                                            const nextValue = e.target.value.replace(/\D/g, '').slice(0, 11);
                                                            setPaymentNumber(nextValue);
                                                            if (paymentNumberError) setPaymentNumberError('');
                                                        }}
                                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                                    />
                                                    {paymentNumberError ? <p className="mt-1 text-rose-600 text-sm">{paymentNumberError}</p> : null}
                                                </label>
                                                <label className="text-sm text-slate-700">
                                                    <span className="mb-1 block">2. Transaction ID</span>
                                                    <input
                                                        type="text"
                                                        value={transactionId}
                                                        onChange={(e) => {
                                                            const nextValue = e.target.value.replace(/[^A-Z0-9]/gi, '').slice(0, 10).toUpperCase();
                                                            setTransactionId(nextValue);
                                                            if (transactionIdError) setTransactionIdError('');
                                                        }}
                                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                                    />
                                                    {transactionIdError ? <p className="mt-1 text-rose-600 text-sm">{transactionIdError}</p> : null}
                                                </label>
                                            </div>
                                        </div>
                                    ) : null}

                                    {paymentMethod === 'Nagad' ? (
                                        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                            <p className="text-md font-semibold text-slate-900">Send Money to: 01922503689</p>
                                            <div className="mt-3 grid gap-3">
                                                <label className="text-sm text-slate-700">
                                                    <span className="mb-1 block">1. Your Nagad Number</span>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={paymentNumber}
                                                        onChange={(e) => {
                                                            const nextValue = e.target.value.replace(/\D/g, '').slice(0, 11);
                                                            setPaymentNumber(nextValue);
                                                            if (paymentNumberError) setPaymentNumberError('');
                                                        }}
                                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                                    />
                                                    {paymentNumberError ? <p className="mt-1 text-rose-600 text-sm">{paymentNumberError}</p> : null}
                                                </label>
                                                <label className="text-sm text-slate-700">
                                                    <span className="mb-1 block">2. Transaction ID</span>
                                                    <input
                                                        type="text"
                                                        value={transactionId}
                                                        onChange={(e) => {
                                                            const nextValue = e.target.value.replace(/[^A-Z0-9]/gi, '').slice(0, 8).toUpperCase();
                                                            setTransactionId(nextValue);
                                                            if (transactionIdError) setTransactionIdError('');
                                                        }}
                                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                                                    />
                                                    {transactionIdError ? <p className="mt-1 text-rose-600 text-sm">{transactionIdError}</p> : null}
                                                </label>
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            </form>
                        </div>

                        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
                            <div className="mt-4 space-y-3">
                                {items.map((item) => (
                                    <div key={item._id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2">
                                        <div>
                                            <p className="text-sm font-medium text-slate-900">{item.name}</p>
                                            <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                                        </div>
                                        <p className="text-sm font-semibold text-slate-900 whitespace-nowrap">BDT {(item.salePrice * item.quantity).toFixed(2)}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-5 space-y-3 text-sm text-slate-700">
                                <div className="flex items-center justify-between">
                                    <span>Subtotal</span>
                                    <span>BDT {totals.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span>Delivery Cost</span>
                                    <span>BDT {totals.shipping.toFixed(2)}</span>
                                </div>
                                {paymentChargeLabel ? (
                                    <div className="flex items-center justify-between">
                                        <span>{paymentChargeLabel}</span>
                                        <span>BDT {totals.paymentCharge.toFixed(2)}</span>
                                    </div>
                                ) : null}
                                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
                                    <span>Total</span>
                                    <span>BDT {totals.total.toFixed(2)}</span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handlePlaceOrder}
                                className="mt-6 block w-full rounded-full bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
                            >
                                Place Order
                            </button>
                        </aside>
                    </div>
               )}
           </div>
        </div>
    );
}
