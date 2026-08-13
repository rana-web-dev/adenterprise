'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
    getDivisions,
    getDistrictsByDivision,
    getUpazilasByDistrict,
} from '@/lib/locations-data';
import { FiMapPin, FiPhone, FiShoppingBag, FiShoppingCart } from 'react-icons/fi';
import { FaFacebookF } from 'react-icons/fa6';
import { useFacebookPixel } from '@/app/hooks/useFacebookPixel';
import { generateEventId } from '@/lib/eventId';
import Image from 'next/image';
import { LiaTelegram } from 'react-icons/lia';

interface ProductPageProps {
  params: { id: string };
}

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
    offerTime?: string;
    images: string[];
    imageKeys: string[];
    videos: string[];
    videoKeys: string[];
    featured: boolean;
}

interface OrderAddress {
    id: string;
    name: string;
    bn_name: string;
}

interface OrderItem {
    _id: string;
    name: string;
    quantity: number;
    salePrice: number;
    regularPrice: number;
}

interface PlacedOrder {
    _id: string;
    orderNumber: string;
    customer: {
        fullName: string;
        phone: string;
        email: string,
        address: string;
        division?: OrderAddress;
        district?: OrderAddress;
        upazila?: OrderAddress;
    };
    paymentMethod: 'Cash on Delivery' | 'bKash' | 'Nagad';
    paymentDetails?: {
        number: string;
        transactionId: string;
    };
    items: OrderItem[];
    totals: {
        subtotal: number;
        shipping: number;
        paymentCharge: number;
        total: number;
    };
    status: string;
    createdAt: string;
}

const fallbackProductImage = '/placeholder-product.png';

export default function ProductDetailsPage() {
    const hasTracked = useRef(false);
    const { trackEvent } = useFacebookPixel();
    const params = useParams<{ id: string }>();
    const [product, setProduct] = useState<ProductRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState('');
    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [selectedUpazila, setSelectedUpazila] = useState('');
    const districts = useMemo(() => (selectedDivision ? getDistrictsByDivision(selectedDivision) : []), [selectedDivision]);
    const upazilas = useMemo(() => (selectedDistrict ? getUpazilasByDistrict(selectedDistrict) : []), [selectedDistrict]);
    const divisions = useMemo(() => getDivisions(), []);
    const [deliveryCostInsideDhaka, setDeliveryCostInsideDhaka] = useState(0);
    const [deliveryCostOutsideDhaka, setDeliveryCostOutsideDhaka] = useState(0);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
    const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
    const [downloadError, setDownloadError] = useState('');
    const [orderQty, setOrderQty] = useState(1);
    const [advanceDiscount, setAdvanceDiscount] = useState(false);
    const [deliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bKash' | 'nagad'>('cash');
    const [customerName, setCustomerName] = useState('');
    const [now, setNow] = useState(() => Date.now());
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [paymentNumber, setPaymentNumber] = useState('');
    const [transactionId, setTransactionId] = useState('');

    const bdMobileNumberRegex = /^01\d{9}$/;
    const transactionIdPattern = paymentMethod === 'bKash' ? /^[A-Z0-9]{1,10}$/ : /^[A-Z0-9]{1,8}$/;
    const sanitizeBangladeshPhone = (value: string) => value.replace(/\D/g, '').slice(0, 11);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/products');
                if (!response.ok) {
                    throw new Error('Failed to load product');
                }

                const data = await response.json();
                const productList = Array.isArray(data.products) ? data.products : [];
                const targetProduct = productList.find((item: ProductRecord) => item._id === params.id) ?? null;

                setProduct(targetProduct);
                setSelectedImage(targetProduct?.images?.[0] ?? fallbackProductImage);
            } catch (error) {
                console.error('Fetch product error:', error);
                setProduct(null);
            } finally {
                setLoading(false);
            }
        };

        void fetchProduct();

        const loadDeliveryCost = async () => {
            try {
                const response = await fetch('/api/delivery-cost');
                if (!response.ok) {
                    throw new Error('Failed to load delivery cost');
                }

                const data = await response.json();
                setDeliveryCostInsideDhaka(Number(data.deliveryCost?.inside_dhaka ?? 0));
                setDeliveryCostOutsideDhaka(Number(data.deliveryCost?.outside_dhaka ?? 0));
            } catch (error) {
                console.error('Failed to fetch delivery cost:', error);
                setDeliveryCostInsideDhaka(0);
                setDeliveryCostOutsideDhaka(0);
            }
        };

        void loadDeliveryCost();
    }, [params.id]);

    // ✅ Track ViewContent - No sessionStorage check
    useEffect(() => {
        if (!product || hasTracked.current) return;

        const trackProductView = async () => {
            try {
                const eventId = generateEventId();

                // Track on browser
                trackEvent('ViewContent', {
                    content_ids: [product._id],
                    content_name: product.name,
                    content_type: 'product',
                    value: product.regularPrice,
                    currency: 'BDT',
                    category: product.category,
                }, eventId);

                // ✅ Get Facebook cookies from browser
            const fbc = document.cookie.split('; ').find(row => row.startsWith('_fbc='))?.split('=')[1] || '';
            const fbp = document.cookie.split('; ').find(row => row.startsWith('_fbp='))?.split('=')[1] || '';

                // Track on server
                await fetch('/api/fb-conversions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        eventName: 'ViewContent',
                        eventData: {
                            content_ids: [product._id],
                            content_name: product.name,
                            content_type: 'product',
                            value: product.regularPrice,
                            currency: 'BDT',
                            category: product.category,
                        },
                        eventId: eventId,
                        fbc: fbc,
                        fbp: fbp,
                    }),
                });

                hasTracked.current = true;
                console.log('[Facebook Pixel] ViewContent tracked:', eventId);

            } catch (error) {
                console.error('[Facebook Pixel] Failed to track ViewContent:', error);
            }
        };

        trackProductView();
    }, [product, trackEvent]);


    const galleryImages = useMemo(() => {
        if (!product?.images?.length) {
            return [fallbackProductImage];
        }

        return product.images;
    }, [product]);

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

    const regularPrice = product?.regularPrice ?? 0;
    const unitPrice = product?.salePrice ?? 0;
    const subtotal = unitPrice * orderQty;

    const deliveryCharge = useMemo(() => {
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

        return deliveryZone === 'inside_dhaka' ? deliveryCostInsideDhaka : deliveryCostOutsideDhaka;
    }, [deliveryCostInsideDhaka, deliveryCostOutsideDhaka, deliveryZone, isOutsideDhakaUpazila, selectedDivisionInfo, selectedDistrictInfo]);
    const paymentCharge = paymentMethod === 'cash' ? 0 : Number((subtotal * 0.015).toFixed(2));
    const advanceDiscountAmount = advanceDiscount && subtotal >= 100 ? 50 : 0;
    const total = subtotal + deliveryCharge + paymentCharge - advanceDiscountAmount;
 
    const offerCountdown = (() => {
        const offerEndDate = product?.offerTime ? new Date(product.offerTime) : null;
        if (!offerEndDate || Number.isNaN(offerEndDate.getTime())) {
            return '';
        }

        const diff = offerEndDate.getTime() - now;
        if (diff <= 0) {
            return 'Offer has ended';
        }

        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const minutes = Math.floor((diff % 3600000) / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);

        return `আর মাত্র ${days > 0 ? `${days}d ` : ''}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} বাকি।`;
    })();
 
    const handleAdvanceDiscountToggle = (checked: boolean) => {
        setAdvanceDiscount(checked);
        setPaymentMethod(checked ? 'bKash' : 'cash');
    };

    useEffect(() => {
        if (!product?.offerTime) {
            return undefined;
        }
 
        const intervalId = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);
        return () => window.clearInterval(intervalId);
    }, [product?.offerTime]);

    const handleOrderSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!bdMobileNumberRegex.test(customerPhone.trim())) {
            return;
        }

        if (paymentMethod !== 'cash') {
            const normalizedPaymentNumber = paymentNumber.trim();
            const normalizedTransactionId = transactionId.trim().toUpperCase();

            if (!bdMobileNumberRegex.test(normalizedPaymentNumber)) {
                return;
            }

            if (!transactionIdPattern.test(normalizedTransactionId)) {
                return;
            }
        }

        if (!product) {
            return;
        }

        // Track Add to Cart/Initiate Checkout before order placement
        const addToCartEventId = generateEventId();
        
        // ✅ Browser event - This makes it appear in Meta Pixel Helper
        try {
            trackEvent('AddToCart', {
                content_ids: [product._id],
                content_name: product.name,
                content_type: 'product',
                value: unitPrice * orderQty,
                currency: 'BDT',
                quantity: orderQty,
                category: product.category,
            }, addToCartEventId);
            console.log('[Facebook Pixel] AddToCart browser event sent');
        } catch (error) {
            console.error('Failed to track AddToCart on browser:', error);
        }

        // ✅ Server event (for deduplication)
        try {
            await fetch('/api/fb-conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventName: 'AddToCart',
                    eventData: {
                        content_ids: [product._id],
                        content_name: product.name,
                        content_type: 'product',
                        value: unitPrice * orderQty,
                        currency: 'BDT',
                        quantity: orderQty,
                        category: product.category,
                    },
                    eventId: addToCartEventId,
                }),
            });
            console.log('[Facebook Pixel] AddToCart server event sent');
        } catch (error) {
            console.error('Failed to track AddToCart on server:', error);
        }

        const division = divisions.find((item) => item.id === selectedDivision);
        const district = districts.find((item) => item.id === selectedDistrict);
        const upazila = upazilas.find((item) => item.id === selectedUpazila);

        const orderPayload = {
            customer: {
                fullName: customerName.trim(),
                phone: customerPhone.trim(),
                email: customerEmail.trim(),
                address: customerAddress.trim(),
                division: division ? { id: division.id, name: division.name, bn_name: division.bn_name } : undefined,
                district: district ? { id: district.id, name: district.name, bn_name: district.bn_name } : undefined,
                upazila: upazila ? { id: upazila.id, name: upazila.name, bn_name: upazila.bn_name } : undefined,
            },
            paymentMethod: paymentMethod === 'cash' ? 'Cash on Delivery' : paymentMethod === 'bKash' ? 'bKash' : 'Nagad',
            paymentDetails: paymentMethod === 'cash'
                ? undefined
                : {
                    number: paymentNumber.trim(),
                    transactionId: transactionId.trim().toUpperCase(),
                },
            items: [{
                _id: product._id,
                name: product.name,
                quantity: orderQty,
                salePrice: product.salePrice,
                regularPrice: product.regularPrice,
            }],
            totals: {
                subtotal,
                shipping: deliveryCharge,
                paymentCharge,
                total,
            },
        };

        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data?.error || 'Failed to place order');
            }

            // ✅ 2. Track Purchase after successful order (Browser + Server)
        const purchaseEventId = generateEventId();
        const orderId = data.order?.orderNumber || data.order?._id || 'unknown';
        
        console.log('[Debug] Tracking Purchase with ID:', purchaseEventId);
            
            // ✅ Browser event - This makes it appear in Meta Pixel Helper
        try {
            trackEvent('Purchase', {
                value: total,
                currency: 'BDT',
                content_ids: [product._id],
                content_name: product.name,
                content_type: 'product',
                order_id: orderId,
                quantity: orderQty,
                subtotal: subtotal,
                delivery_charge: deliveryCharge,
                payment_charge: paymentCharge,
                discount: advanceDiscountAmount,
                payment_method: paymentMethod,
            }, purchaseEventId);
            console.log('[Facebook Pixel] Purchase browser event sent');
        } catch (error) {
            console.error('Failed to track Purchase on browser:', error);
        }

        // ✅ Get Facebook cookies from browser
        const fbc = document.cookie.split('; ').find(row => row.startsWith('_fbc='))?.split('=')[1] || '';
        const fbp = document.cookie.split('; ').find(row => row.startsWith('_fbp='))?.split('=')[1] || '';

        // ✅ Server event (for deduplication)
        try {
            await fetch('/api/fb-conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventName: 'Purchase',
                    eventData: {
                        value: total,
                        currency: 'BDT',
                        content_ids: [product._id],
                        content_name: product.name,
                        content_type: 'product',
                        order_id: orderId,
                        quantity: orderQty,
                        subtotal: subtotal,
                        delivery_charge: deliveryCharge,
                        payment_charge: paymentCharge,
                        discount: advanceDiscountAmount,
                        payment_method: paymentMethod,
                    },
                    eventId: purchaseEventId,
                    fbc: fbc,
                    fbp: fbp, 
                    userData: {
                        email: customerEmail,
                        phone: customerPhone,
                        firstName: customerName.split(' ')[0],
                        lastName: customerName.split(' ').slice(1).join(' '),
                    },
                }),
            });
            console.log('[Facebook Pixel] Purchase server event sent');
        } catch (error) {
            console.error('Failed to track Purchase on server:', error);
        }

            setPlacedOrder(data.order ?? null);
            setOrderPlaced(true);
        } catch (error) {
            console.error('Order submission failed:', error);
            window.alert(error instanceof Error ? error.message : 'Failed to place order');
        }
    };

    const handleDownloadInvoice = async () => {
        if (!placedOrder) {
            return;
        }

        setDownloadError('');
        setIsDownloadingInvoice(true);

        const invoiceElement = document.querySelector('.printable-invoice') as HTMLElement | null;
        if (!invoiceElement) {
            setDownloadError('Invoice content not found');
            setIsDownloadingInvoice(false);
            return;
        }

        const originalWidth = invoiceElement.style.width;
        const originalMaxWidth = invoiceElement.style.maxWidth;
        invoiceElement.classList.add('capture-invoice');

        try {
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
                            width: 100%;
                            max-width: 760px;
                            color: #0f172a;
                            padding: 36px;
                            box-sizing: border-box;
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

            const imgData = canvas.toDataURL('image/jpeg');
            const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgWidth = pdfWidth;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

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
        } catch (error) {
            console.error('Invoice download failed:', error);
            setDownloadError(error instanceof Error ? error.message : 'Could not download invoice');
        } finally {
            invoiceElement.classList.remove('capture-invoice');
            invoiceElement.style.width = originalWidth;
            invoiceElement.style.maxWidth = originalMaxWidth;
            setIsDownloadingInvoice(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 p-6 text-xl text-slate-500 flex items-center justify-center">
                Loading...
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen bg-slate-50 p-6">
                <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <h1 className="text-2xl font-semibold text-slate-900">Product not found</h1>
                    <Link href="/products" className="mt-4 inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
                        Back to Shop
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <>
            {offerCountdown ? (
                <div className="sp-offer text-center text-base sm:text-xl font-semibold text-white bg-green-700 py-3 px-4">
                    <span>{offerCountdown}</span>
                </div>
            ) : null}
            <div className="min-h-screen bg-slate-50 text-slate-900">
                <div className="bg-[#ededed] w-full flex flex-col items-center justify-center text-lg font-semibold p-4">
                    <Link href="/" className="flex items-center justify-center">
                    <Image src="/logo.webp" alt="Logo" className=" inline-block mr-2 object-cover" width={50} height={50} />
                    <h2 className="uppercase text-4xl font-black">Enterprise</h2>
                    </Link>
                </div>
                <div className="mx-auto max-w-7xl px-2 py-4 sm:px-6 md:py-8 lg:px-8">
                    <div className="flex flex-col gap-6 items-start">
                        <div className="w-full rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 lg:p-10 shadow-sm">
                            <div className="max-w-md mx-auto">
                            <img
                                src={selectedImage || fallbackProductImage}
                                alt={product.name}
                                loading="lazy"
                                className="w-full rounded-2xl object-cover h-80 sm:h-72 md:h-[420px]"
                            />
                            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                                {galleryImages.map((image, idx) => (
                                    <button
                                        key={image}
                                        type="button"
                                        onClick={() => setSelectedImage(image)}
                                        aria-label={`Show image ${idx + 1}`}
                                        className={`min-w-[84px] sm:min-w-[72px] flex-shrink-0 overflow-hidden rounded-xl border ${selectedImage === image ? 'border-slate-900' : 'border-slate-200'}`}
                                    >
                                        <img src={image} loading="lazy" alt={`${product.name} ${idx + 1}`} className="h-20 w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                            {product.videos?.length ? (
                                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="mb-3 text-sm font-semibold text-slate-900">Product video</h3>
                                    <video controls src={product.videos[0]} className="h-auto w-full rounded-xl" />
                                </div>
                            ) : null}
                            </div>
                            <h1 className="mt-4 text-xl lg:text-center pt-10 sm:text-2xl md:text-3xl font-semibold text-slate-900 break-word">{product.name}</h1>
                            {product.description ? (
                                <section>
                                    <div className="mt-6 prose prose-slate max-w-none text-md md:text-lg [&>*]:max-w-full flex justify-center [&>*]:break-words" dangerouslySetInnerHTML={{ __html: product.description
                                    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with normal space
                                    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width characters
                                    .replace(/<span\s+class="ql-cursor">[^<]*<\/span>/g, '') // Remove Quill cursor span
                                    .replace(/\s{2,}/g, ' ') // Remove extra spaces
                                    .trim() }} />
                                </section>
                            ) : null}
                            <div className="flex justify-center mt-8">
                                <Link href="#sp-orderform" className="bg-blue-800 rounded-4xl px-6 py-3 text-xl hover:bg-gray-500 hover:scale-110 transition text-white flex items-center gap-2">
                                    <FiShoppingCart /> এখনি অর্ডার করুন
                                </Link>
                            </div>
                            <h2 className="mt-10 text-black text-xl text-center font-semibold sm:text-lg md:text-xl lg:text-2xl">
                                {product.problemTitle}
                            </h2>
                            <div className="flex flex-col md:flex-row gap-6 mt-4">
                                <div className="flex-1 rounded-3xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:p-6 shadow-sm">
                                    {product?.problem && (
                                        <section className="sp-problem-section">
                                            <div 
                                                className="mt-2 prose prose-slate max-w-none text-red-700" 
                                                dangerouslySetInnerHTML={{ 
                                                    __html: product.problem
                                                        .replace(/&nbsp;/g, ' ')
                                                        .replace(/[\u200B-\u200D\uFEFF]/g, '')
                                                        .replace(/<span\s+class="ql-cursor">[^<]*<\/span>/g, '')
                                                        .replace(/\s{2,}/g, ' ')
                                                        .trim() 
                                                }} 
                                            />
                                        </section>
                                    )}
                                </div>
                                <div className="flex-1 rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:p-6 shadow-sm">
                                    {product?.solution && (
                                        <section className="sp-solution-section">
                                            <div 
                                                className="mt-2 prose prose-slate max-w-none text-green-700" 
                                                dangerouslySetInnerHTML={{ 
                                                    __html: product.solution
                                                        .replace(/&nbsp;/g, ' ')
                                                        .replace(/[\u200B-\u200D\uFEFF]/g, '')
                                                        .replace(/<span\s+class="ql-cursor">[^<]*<\/span>/g, '')
                                                        .replace(/\s{2,}/g, ' ')
                                                        .trim() 
                                                }} 
                                            />
                                        </section>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="w-full rounded-3xl border border-slate-200 bg-white p-6 sm:p-6 shadow-sm">
                            <h2 className="text-black text-xl text-center font-semibold sm:text-lg md:text-xl lg:text-2xl">
                                ✨ প্রধান বৈশিষ্ট্য সমূহ
                            </h2>
                            <div className="sp-features-section mt-4 space-y-5 text-md md:text-base text-slate-700">
                                {product.features ? (
                                    <section>
                                        <div className="mt-2 prose max-w-none" dangerouslySetInnerHTML={{ __html: product.features
                                    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with normal space
                                    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width characters
                                    .replace(/<span\s+class="ql-cursor">[^<]*<\/span>/g, '') // Remove Quill cursor span
                                    .replace(/\s{2,}/g, ' ') // Remove extra spaces
                                    .trim() }} />
                                    </section>
                                ) : null}
                            </div>
                        </div>
                        <div id="sp-orderform" className="sp-form-bg w-full rounded-3xl border border-slate-200 bg-[#4180a3] p-4 py-8 sm:py-10 sm:p-6 shadow-sm">
                            <h2 className="text-center text-2xl font-semibold text-white sm:text-2xl">
                                {orderPlaced && placedOrder ? 'Invoice' : '🛒 দ্রুত অর্ডার ফর্ম'}
                            </h2>

                            {orderPlaced && placedOrder ? (
                                <div className="printable-invoice rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                                    <div className="invoice-inner">
                                        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between invoice-head">
                                            <div>
                                                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Invoice</p>
                                                <h2 className="text-2xl font-semibold text-slate-900">Order Confirmed</h2>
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
                                                    <p className="location mt-2 text-sm font-semibold text-slate-700">Location</p>
                                                    <p className="text-sm text-slate-500">Division: {placedOrder.customer?.division?.bn_name ?? placedOrder.customer?.division?.name ?? 'N/A'}</p>
                                                    <p className="text-sm text-slate-500">District: {placedOrder.customer?.district?.bn_name ?? placedOrder.customer?.district?.name ?? 'N/A'}</p>
                                                    <p className="text-sm text-slate-500">Upazila: {placedOrder.customer?.upazila?.bn_name ?? placedOrder.customer?.upazila?.name ?? 'N/A'}</p>
                                                    <p className="text-sm text-slate-500">Address: {placedOrder.customer?.address}</p>
                                                </div>
                                                <div>
                                                    <p className="payment-method text-sm font-semibold text-slate-700">Payment Method</p>
                                                    <p className="text-base text-slate-900">{placedOrder.paymentMethod || 'Cash on Delivery'}</p>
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
                                                        <th className="px-4 py-3">Order</th>
                                                        <th className="px-4 py-3">Items</th>
                                                        <th className="px-4 py-3">Billing Phone</th>
                                                        <th className="px-4 py-3">Qty</th>
                                                        <th className="px-4 py-3">Delivery Cost</th>
                                                        <th className="px-4 py-3">Total</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr className="border-t border-slate-200">
                                                        <td className="px-4 py-4 text-slate-900">{placedOrder.orderNumber || placedOrder._id}</td>
                                                        <td className="px-4 py-4 text-slate-600">
                                                            {Array.isArray(placedOrder.items) && placedOrder.items.length > 0
                                                                ? placedOrder.items.map((item) => item.name).join(', ')
                                                                : 'No items'}
                                                        </td>
                                                        <td className="px-4 py-4 text-slate-600">{placedOrder.customer?.phone || 'N/A'}</td>
                                                        <td className="px-4 py-4 text-slate-600">
                                                            {Array.isArray(placedOrder.items)
                                                                ? placedOrder.items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0)
                                                                : 0}
                                                        </td>
                                                        <td className="px-4 py-4 text-slate-600">BDT {Number(placedOrder.totals?.shipping ?? 0).toFixed(2)}</td>
                                                        <td className="px-4 py-4 text-slate-900">BDT {Number(placedOrder.totals?.total ?? 0).toFixed(2)}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between invoice-actions-wrap">
                                            <p className="text-sm font-medium text-black">Thank you for your order from AS Enterprise.</p>
                                            <div className="invoice-actions flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadInvoice}
                                                    disabled={isDownloadingInvoice}
                                                    className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                                >
                                                    {isDownloadingInvoice ? 'Downloading...' : 'Download Invoice'}
                                                </button>
                                                {downloadError ? <p className="text-sm text-rose-600">{downloadError}</p> : null}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleOrderSubmit} className="mt-5 space-y-4">
                                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
                                        <p className="text-xs uppercase tracking-[0.2em] text-amber-700">প্রতি পিস</p>
                                        <p className="mt-2 text-4xl font-bold text-amber-700">{unitPrice === 0 ? `৳ ${regularPrice}` : `৳ ${unitPrice}`} <del className="text-lg">{unitPrice === 0 ? "" : `৳ ${regularPrice}`}</del></p>
                                    </div>
                                    <label className="advance-discount-card flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-left text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={advanceDiscount}
                                            onChange={(event) => handleAdvanceDiscountToggle(event.target.checked)}
                                            className="mt-1 h-5 w-5 accent-amber-600 absolute"
                                        />
                                        <span>
                                            <span className="block text-amber-800"><span className="sp-gift text-2xl ml-8">🎁</span> <span className="text-xl font-extrabold text-red-700">১০০ টাকা অগ্রিম জমা দিন, পাবেন ৫০ টাকা ছাড়!</span></span>
                                            <span className="mt-1 block text-base text-amber-700">
                                                ⚡ অফার: অগ্রিম ১০০ টাকা জমা দিলে মোট বিল থেকে ৫০ টাকা ডিসকাউন্ট পাবেন।
                                                <br />
                                                <span className="text-base">(বাকি টাকা ডেলিভারির সময় পরিশোধ করতে পারবেন)</span>
                                            </span>
                                        </span>
                                    </label>
                                    <div>
                                        <label className="mb-2 block text-base font-medium text-white">পরিমাণ</label>
                                        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                                            <button
                                                type="button"
                                                onClick={() => setOrderQty((currentQty) => Math.max(1, currentQty - 1))}
                                                className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-xl font-bold text-red-600"
                                            >
                                                −
                                            </button>
                                            <span className="font-semibold text-slate-900"><span className="text-2xl">{orderQty}</span> <span className="text-lg">পিস</span></span>
                                            <button
                                                type="button"
                                                onClick={() => setOrderQty((currentQty) => currentQty + 1)}
                                                className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-600"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-base font-medium text-white">আপনার নাম</label>
                                            <input
                                                type="text"
                                                value={customerName}
                                                onChange={(event) => setCustomerName(event.target.value)}
                                                required
                                                placeholder="আপনার পূর্ণ নাম"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-white">মোবাইল</label>
                                            <input
                                                type="tel"
                                                inputMode="numeric"
                                                maxLength={11}
                                                pattern="01[0-9]{9}"
                                                value={customerPhone}
                                                onChange={(event) => setCustomerPhone(sanitizeBangladeshPhone(event.target.value))}
                                                required
                                                placeholder="01XXXXXXXXX"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                            />
                                        </div>
                                    </div>

                                    <div className="hidden">
                                        <label className="mb-2 block text-base font-medium text-white">
                                            ইমেইল (ঐচ্ছিক)
                                        </label>
                                        <input
                                            type="email"
                                            value={customerEmail}
                                            onChange={(event) => setCustomerEmail(event.target.value)}
                                            placeholder="your@email.com"
                                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-base font-medium text-white">ডেলিভারি ঠিকানা</label>
                                        <div className="grid gap-3 sm:grid-cols-3">
                                            <select
                                                value={selectedDivision}
                                                onChange={(event) => {
                                                    setSelectedDivision(event.target.value);
                                                    setSelectedDistrict('');
                                                    setSelectedUpazila('');
                                                }}
                                                required
                                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                            >
                                                <option value="">বিভাগ নির্বাচন</option>
                                                {divisions.map((division) => (
                                                    <option key={division.id} value={division.id}>
                                                        {division.bn_name || division.name}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={selectedDistrict}
                                                onChange={(event) => {
                                                    setSelectedDistrict(event.target.value);
                                                    setSelectedUpazila('');
                                                }}
                                                    required
                                                    disabled={!selectedDivision}
                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                                            >
                                                <option value="">জেলা নির্বাচন</option>
                                                {districts.map((district) => (
                                                    <option key={district.id} value={district.id}>
                                                        {district.bn_name || district.name}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={selectedUpazila}
                                                onChange={(event) => setSelectedUpazila(event.target.value)}
                                                required
                                                disabled={!selectedDistrict}
                                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                                            >
                                                <option value="">থানা নির্বাচন</option>
                                                {upazilas.map((upazila) => (
                                                    <option key={upazila.id} value={upazila.id}>
                                                        {upazila.bn_name || upazila.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <textarea
                                            value={customerAddress}
                                            onChange={(event) => setCustomerAddress(event.target.value)}
                                            required
                                            placeholder="বাড়ির ঠিকানা / রাস্তার নাম / বিস্তারিত"
                                            rows={3}
                                            className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-base font-medium text-white">পেমেন্ট পদ্ধতি</label>
                                        <div className="grid gap-3 sm:grid-cols-3">
                                            {[
                                                { key: 'cash', label: 'ক্যাশ অন ডেলিভারি' },
                                                { key: 'bKash', label: 'বিকাশ' },
                                                { key: 'nagad', label: 'নগদ' },
                                            ].map((method) => {
                                                const isDisabled = advanceDiscount && method.key === 'cash';
                                                return (
                                                    <button
                                                        key={method.key}
                                                        type="button"
                                                        disabled={isDisabled}
                                                        onClick={() => {
                                                            if (isDisabled) {
                                                                return;
                                                            }
                                                            setPaymentMethod(method.key as 'cash' | 'bKash' | 'nagad');
                                                        }}
                                                        className={`rounded-xl border px-3 py-3 text-base font-medium transition ${paymentMethod === method.key ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-700'} ${isDisabled ? 'cursor-not-allowed opacity-45' : ''}`}
                                                    >
                                                        {method.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    {paymentMethod !== 'cash' && (
                                        <>
                                            <div>
                                                <div className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-base text-amber-800">
                                                    {paymentMethod === 'bKash'
                                                        ? 'এই বিকাশ নাম্বারে সেন্ড মানি করুন: 01909261518'
                                                        : 'এই নগদ নাম্বারে সেন্ড মানি করুন: 01922503689'}
                                                </div>
                                                <label className="mb-2 block text-base font-medium text-white">
                                                    {paymentMethod === 'bKash' ? 'আপনার বিকাশ নাম্বার দিন' : 'আপনার নগদ নাম্বার দিন'}
                                                </label>
                                                <input
                                                    type="tel"
                                                    inputMode="numeric"
                                                    maxLength={11}
                                                    pattern="01[0-9]{9}"
                                                    value={paymentNumber}
                                                    onChange={(event) => setPaymentNumber(sanitizeBangladeshPhone(event.target.value))}
                                                    required
                                                    placeholder={paymentMethod === 'bKash' ? '01XXXXXXXXX' : '01XXXXXXXXX'}
                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-2 block text-base font-medium text-white">ট্রানজেকশন আইডি</label>
                                                <input
                                                    type="text"
                                                    value={transactionId}
                                                    onChange={(event) => setTransactionId(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, paymentMethod === 'bKash' ? 10 : 8))}
                                                    required
                                                    placeholder={paymentMethod === 'bKash' ? 'bKash Txn ID' : 'Nagad Txn ID'}
                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                                />
                                            </div>
                                        </>
                                    )}

                                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <h3 className="text-base font-semibold text-slate-900">অর্ডার সামারি</h3>
                                        <div className="mt-3 space-y-2 text-base text-slate-700">
                                            <div className="flex items-center justify-between">
                                                <span>পণ্যের মূল্য</span>
                                                <span>৳ {subtotal}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span>ডেলিভারি চার্জ</span>
                                                <span>৳ {deliveryCharge}</span>
                                            </div>
                                            {paymentCharge > 0 && (
                                                <div className="flex items-center justify-between">
                                                    <span>{paymentMethod === 'bKash' ? 'বিকাশ চার্জ' : paymentMethod === 'nagad' ? 'নগদ চার্জ' : 'পেমেন্ট চার্জ'}</span>
                                                    <span>৳ {paymentCharge}</span>
                                                </div>
                                            )}
                                            {advanceDiscountAmount > 0 && (
                                                <div className="flex items-center justify-between text-emerald-700">
                                                    <span>অগ্রিম ছাড়</span>
                                                    <span>-৳ {advanceDiscountAmount}</span>
                                                </div>
                                            )}
                                            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                                                <span>মোট</span>
                                                <span>৳ {total}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="sp-order-btn w-full flex justify-center items-center gap-2 rounded-2xl bg-blue-800 px-4 py-4 text-base font-semibold text-white transition hover:bg-blue-700"
                                    >
                                        <span className="sp-gift text-2xl"><LiaTelegram /></span> কনফার্ম অর্ডার
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <div className="w-full bg-[#fffdf7] px-6 pt-10">
      {/* Contact Section */}
      <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-slate-50 px-6 py-10">
        <div className="flex flex-col items-center text-center">

          {/* Store Icon */}
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-200">
            <FiShoppingBag
              className="h-7 w-7 text-blue-600"
              strokeWidth={2.5}
            />
          </div>

          {/* Title */}
          <h2 className="mb-3 text-2xl font-bold text-slate-900">
            🏢 আমাদের ঠিকানা
          </h2>

          {/* Address */}
          <div className="mb-2 flex justify-center gap-2 text-lg text-slate-600">
            <FiMapPin
              className="h-5 w-5 shrink-0 text-pink-600"
              strokeWidth={2.5}
            />
            <span>আশুলিয়া, সাভার, ঢাকা, বাংলাদেশ</span>
          </div>

          {/* Phone */}
          <div className="mb-3 flex justify-center gap-2 text-lg text-slate-600">
            <FiPhone
              className="h-5 w-5 shrink-0 text-pink-600"
              strokeWidth={2.5}
            />
            <span>01922503689, 01909261518</span>
          </div>

          {/* Facebook */}
          <Link
            href="https://www.facebook.com/asenterprise12"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900"
          >
            <FaFacebookF className="h-4 w-4" />
            <span>Facebook Page</span>
          </Link>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-auto mt-10 max-w-7xl border-t border-slate-200" />

      {/* Copyright */}
      <div className="py-7 text-center text-sm text-slate-500">
        © ২০২৬ AS Enterprise – বিশ্বস্ত পণ্য ও দ্রুত ডেলিভারি
      </div>
    </div>
        </>
    );
}
