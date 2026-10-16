'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import Image from 'next/image';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

type Product = {
  _id: string;
  name: string;
  category: string;
  images?: string[];
  salePrice: number;
  regularPrice: number;
};

type SelectedProduct = {
  product: Product;
  quantity: number;
};

type SavedReceipt = {
  _id: string;
  receiptNo: string;
  customerName: string;
  customerPhone: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  delivery: number;
  paymentCharge?: number;
  grandTotal: number;
  paid: number;
  due: number;
  paymentMethod: string;
  paymentId: string;
  signatureData?: string;
  createdAt: string;
};

const formatMoney = (value: number | null | undefined) =>
  (typeof value === 'number' && Number.isFinite(value) ? value : 0).toLocaleString('en-US');
const formatReceiptDate = (value: string) => {
  const date = new Date(value);
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  const weekday = new Intl.DateTimeFormat('bn-BD', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(date);
  return `${dateLabel} (${weekday})`;
};
const modernColorFunction = /\b(?:lab|lch|oklab|oklch|color)\(/i;

function convertModernColors(value: string, context: CanvasRenderingContext2D): string {
  let result = '';
  let cursor = 0;

  while (cursor < value.length) {
    const remaining = value.slice(cursor);
    const match = modernColorFunction.exec(remaining);
    if (!match || match.index === undefined) {
      result += remaining;
      break;
    }

    const start = cursor + match.index;
    const openParen = start + match[0].length - 1;
    let depth = 1;
    let end = openParen + 1;
    while (end < value.length && depth > 0) {
      if (value[end] === '(') depth += 1;
      if (value[end] === ')') depth -= 1;
      end += 1;
    }
    if (depth !== 0) {
      result += value.slice(cursor);
      break;
    }

    const color = value.slice(start, end);
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    result += value.slice(cursor, start);
    result += `rgba(${red}, ${green}, ${blue}, ${Number((alpha / 255).toFixed(3))})`;
    cursor = end;
  }

  return result;
}

export default function PaymentReceiptForm() {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bKash');
  const [paymentId, setPaymentId] = useState('');
  const [discount, setDiscount] = useState('0');
  const [delivery, setDelivery] = useState('0');
  const [paid, setPaid] = useState('');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [retryingPdf, setRetryingPdf] = useState(false);
  const [error, setError] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [receipt, setReceipt] = useState<SavedReceipt | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const isDrawingSignature = useRef(false);

  const subtotal = useMemo(
    () => selectedProducts.reduce((sum, item) => sum + item.product.salePrice * item.quantity, 0),
    [selectedProducts]
  );
  const discountAmount = Number(discount) || 0;
  const deliveryAmount = Number(delivery) || 0;
  const amountBeforePaymentCharge = subtotal - discountAmount + deliveryAmount;
  const paymentCharge = Math.floor(amountBeforePaymentCharge / 1000) * 15;
  const grandTotal = amountBeforePaymentCharge + paymentCharge;
  const paidAmount = paid.trim() === '' ? grandTotal : Number(paid);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const response = await fetch(`/api/products?search=${encodeURIComponent(query)}&limit=10`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Could not search products');
        }
        setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (fetchError) {
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          return;
        }
        setProducts([]);
        setSearchError(fetchError instanceof Error ? fetchError.message : 'Could not search products');
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  function addProduct(product: Product) {
    setSelectedProducts((current) => {
      const existing = current.find((item) => item.product._id === product._id);
      if (existing) {
        return current.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...current, { product, quantity: 1 }];
    });
    setSearch('');
  }

  function getSignaturePoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
      y: (event.clientY - bounds.top) * (canvas.height / bounds.height),
    };
  }

  function startSignature(event: PointerEvent<HTMLCanvasElement>) {
    event.preventDefault();
    const canvas = event.currentTarget;
    const context = canvas.getContext('2d');
    if (!context) {
      setError('স্বাক্ষর বোর্ড চালু করা যায়নি। পৃষ্ঠাটি রিফ্রেশ করে আবার চেষ্টা করুন।');
      return;
    }
    const point = getSignaturePoint(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.1, point.y + 0.1);
    context.strokeStyle = '#172554';
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke();
    isDrawingSignature.current = true;
    canvas.setPointerCapture(event.pointerId);
    setHasSignature(true);
  }

  function drawSignature(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingSignature.current) {
      return;
    }
    event.preventDefault();
    const context = event.currentTarget.getContext('2d');
    if (!context) {
      return;
    }
    const point = getSignaturePoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  }

  function stopSignature(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingSignature.current) {
      return;
    }
    isDrawingSignature.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function clearSignature() {
    const canvas = signatureCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasSignature(false);
    isDrawingSignature.current = false;
  }

  async function downloadReceiptPdf(savedReceipt: SavedReceipt, signatureData = savedReceipt.signatureData) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
    const element = receiptRef.current;
    if (!element) {
      throw new Error('Receipt preview is not ready');
    }
    await document.fonts.ready;
    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2.5,
      useCORS: true,
      width: 760,
      windowWidth: 760,
      onclone: (clonedDocument) => {
        const receiptClone = clonedDocument.getElementById('payment-receipt-pdf');
        const context = clonedDocument.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (!receiptClone || !context) {
          throw new Error('Could not prepare the receipt for PDF export');
        }

        const elements = [receiptClone, ...receiptClone.querySelectorAll<HTMLElement>('*')];
        for (const clonedElement of elements) {
          const computedStyle = clonedDocument.defaultView?.getComputedStyle(clonedElement);
          if (!computedStyle) {
            continue;
          }
          for (const property of Array.from(computedStyle)) {
            const value = computedStyle.getPropertyValue(property);
            if (modernColorFunction.test(value)) {
              clonedElement.style.setProperty(property, convertModernColors(value, context), 'important');
            }
          }
        }
      },
    });
    if (signatureData) {
      const signatureElement = element.querySelector<HTMLImageElement>('img[alt="বিক্রেতার স্বাক্ষর"]');
      const receiptBounds = element.getBoundingClientRect();
      const signatureBounds = signatureElement?.getBoundingClientRect();
      if (!signatureElement || !signatureBounds || receiptBounds.width === 0 || receiptBounds.height === 0) {
        throw new Error('Could not find the saved signature on the receipt');
      }

      const signatureImage = new window.Image();
      signatureImage.src = signatureData;
      await signatureImage.decode();
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Could not prepare the receipt image for PDF export');
      }
      context.drawImage(
        signatureImage,
        (signatureBounds.left - receiptBounds.left) * (canvas.width / receiptBounds.width),
        (signatureBounds.top - receiptBounds.top) * (canvas.height / receiptBounds.height),
        signatureBounds.width * (canvas.width / receiptBounds.width),
        signatureBounds.height * (canvas.height / receiptBounds.height)
      );
    }

    const pdfWidth = 595.28;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [pdfWidth, pdfHeight] });
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdfWidth, pdfHeight);

    pdf.save(`${savedReceipt.receiptNo}.pdf`);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPdfError('');
    setReceipt(null);

    if (selectedProducts.length === 0) {
      setError('রসিদে অন্তত একটি পণ্য যোগ করুন।');
      return;
    }
    if (discountAmount > subtotal + deliveryAmount) {
      setError('ডিসকাউন্ট পণ্যের মোট মূল্য ও ডেলিভারি চার্জের চেয়ে বেশি হতে পারবে না।');
      return;
    }
    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      setError('পরিশোধিত টাকার পরিমাণ সঠিকভাবে লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const signatureData = hasSignature
        ? signatureCanvasRef.current?.toDataURL('image/png')
        : undefined;
      const response = await fetch('/api/payment-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          paymentMethod,
          paymentId,
          discount: discountAmount,
          delivery: deliveryAmount,
          paid: paid.trim() === '' ? undefined : paidAmount,
          signatureData,
          items: selectedProducts.map(({ product, quantity }) => ({
            productId: product._id,
            quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'রসিদ সংরক্ষণ করা যায়নি।');
      }

      const savedReceipt = data.receipt as SavedReceipt;
      const receiptWithSignature = {
        ...savedReceipt,
        signatureData: savedReceipt.signatureData || signatureData,
      };
      setReceipt(receiptWithSignature);
      try {
        await downloadReceiptPdf(receiptWithSignature, signatureData);
      } catch (pdfFailure) {
        setPdfError(pdfFailure instanceof Error ? pdfFailure.message : 'PDF ডাউনলোড করা যায়নি।');
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'রসিদ সংরক্ষণ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  }

  async function retryPdfDownload() {
    if (!receipt) {
      return;
    }
    setRetryingPdf(true);
    setPdfError('');
    try {
      await downloadReceiptPdf(receipt);
    } catch (pdfFailure) {
      setPdfError(pdfFailure instanceof Error ? pdfFailure.message : 'PDF ডাউনলোড করা যায়নি।');
    } finally {
      setRetryingPdf(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="mb-6 text-center text-3xl font-bold text-blue-950">পেমেন্ট রসিদ তৈরি করুন</h1>

        <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-5 shadow-lg sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">গ্রাহকের নামঃ</span>
              <input
                required
                maxLength={120}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                placeholder="গ্রাহকের নাম লিখুন"
              />
            </label>
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">মোবাইল নংঃ</span>
              <input
                required
                maxLength={11}
                pattern="01[3-9][0-9]{8}"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value.replace(/\D/g, '').slice(0, 11))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                placeholder="01XXXXXXXXX (১১ সংখ্যা)"
                inputMode="numeric"
                title="বাংলাদেশি মোবাইল নম্বর দিন: ১১ সংখ্যা, 013–019 দিয়ে শুরু"
              />
            </label>
          </div>

          <div className="mt-6">
            <label htmlFor="product-search" className="mb-2 block font-semibold text-slate-700">
              পণ্য খুঁজুন ও যোগ করুনঃ
            </label>
            <input
              id="product-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              placeholder="পণ্যের নাম বা ক্যাটাগরি লিখে খুঁজুন"
              autoComplete="off"
            />
            <p className="mt-1 text-sm text-slate-500">সার্চ করতে কমপক্ষে ২টি অক্ষর লিখুন।</p>
            {searching && search.trim().length >= 2 && <p className="mt-2 text-sm text-blue-800">পণ্য খোঁজা হচ্ছে...</p>}
            {searchError && search.trim().length >= 2 && <p role="alert" className="mt-2 text-sm text-red-700">{searchError}</p>}
            {search.trim().length >= 2 && products.length > 0 && (
              <ul className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-slate-200">
                {products.map((product) => (
                  <li key={product._id}>
                    <button
                      type="button"
                      onClick={() => addProduct(product)}
                      className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-blue-50"
                    >
                      <Image
                        src={product.images?.[0] || '/placeholder-product.png'}
                        alt=""
                        width={56}
                        height={56}
                        unoptimized
                        className="h-14 w-14 shrink-0 rounded-md border border-slate-200 bg-white object-contain"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{product.name}</span>
                        <span className="text-sm text-slate-500">{product.category}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-blue-900">৳{formatMoney(product.salePrice)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!searching && search.trim().length >= 2 && products.length === 0 && !searchError && (
              <p className="mt-2 text-sm text-slate-500">কোনো পণ্য পাওয়া যায়নি।</p>
            )}
          </div>

          <section className="mt-6">
            <h2 className="mb-2 font-semibold text-slate-700">রসিদের পণ্যঃ</h2>
            {selectedProducts.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                সার্চ থেকে পণ্য যোগ করুন।
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-3 py-2">পণ্য</th>
                      <th className="px-3 py-2">একক মূল্য</th>
                      <th className="px-3 py-2">পরিমাণ</th>
                      <th className="px-3 py-2">মোট</th>
                      <th className="px-3 py-2"><span className="sr-only">সরান</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProducts.map(({ product, quantity }) => (
                      <tr key={product._id} className="border-t border-slate-100">
                        <td className="px-3 py-3 font-medium">{product.name}</td>
                        <td className="px-3 py-3">৳{formatMoney(product.salePrice)}</td>
                        <td className="px-3 py-3">
                          <input
                            aria-label={`${product.name} পরিমাণ`}
                            type="number"
                            min="1"
                            max="9999"
                            required
                            value={quantity}
                            onChange={(event) => {
                              const nextQuantity = Number(event.target.value);
                              setSelectedProducts((current) => current.map((item) =>
                                item.product._id === product._id
                                  ? { ...item, quantity: nextQuantity }
                                  : item
                              ));
                            }}
                            className="w-20 rounded border border-slate-300 px-2 py-1"
                          />
                        </td>
                        <td className="px-3 py-3 font-semibold">৳{formatMoney(product.salePrice * quantity)}</td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedProducts((current) => current.filter((item) => item.product._id !== product._id))}
                            className="font-medium text-red-700 hover:underline"
                          >
                            সরান
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">পেমেন্ট মাধ্যমঃ</span>
              <select
                required
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              >
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Rocket">Rocket</option>
                <option value="mCash">mCash</option>
                <option value="Upay">Upay</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">ট্রানজ্যাকশন আইডিঃ</span>
              <input value={paymentId} onChange={(event) => setPaymentId(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            </label>
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">ডিসকাউন্টঃ</span>
              <input type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            </label>
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">ডেলিভারি চার্জঃ</span>
              <input type="number" min="0" step="0.01" value={delivery} onChange={(event) => setDelivery(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            </label>
            <label className="block">
              <span className="mb-2 block font-semibold text-slate-700">পরিশোধিত টাকাঃ</span>
              <input type="number" min="0" step="0.01" value={paid} onChange={(event) => setPaid(event.target.value)} placeholder={`ডিফল্ট: ৳${formatMoney(grandTotal)}`} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            </label>
          </div>

          <section className="mt-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-700">বিক্রেতার স্বাক্ষরঃ</h2>
                <p className="text-sm text-slate-500">মাউস, টাচস্ক্রিন বা ফোনে আঙুল দিয়ে স্বাক্ষর করুন।</p>
              </div>
              <button
                type="button"
                onClick={clearSignature}
                disabled={!hasSignature}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                মুছুন
              </button>
            </div>
            <canvas
              ref={signatureCanvasRef}
              width={900}
              height={220}
              aria-label="স্বাক্ষর আঁকার বোর্ড"
              onPointerDown={startSignature}
              onPointerMove={drawSignature}
              onPointerUp={stopSignature}
              onPointerCancel={stopSignature}
              className="block h-36 w-full touch-none rounded-lg border-2 border-dashed border-slate-300 bg-white"
            />
          </section>

          <div className="mt-5 flex flex-wrap justify-end gap-x-8 gap-y-2 border-t border-slate-200 pt-4 text-right">
            <p>মোট পণ্য মূল্য: <strong>৳{formatMoney(subtotal)}</strong></p>
            <p>পেমেন্ট মাধ্যম চার্জ: <strong>৳{formatMoney(paymentCharge)}</strong></p>
            <p>সর্বমোট: <strong className="text-lg text-blue-950">৳{formatMoney(grandTotal)}</strong></p>
            <p>বাকি: <strong>৳{formatMoney(grandTotal - paidAmount)}</strong></p>
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {pdfError && (
            <div role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <p>রসিদ সংরক্ষণ হয়েছে, কিন্তু PDF ডাউনলোড হয়নি: {pdfError}</p>
              <button type="button" disabled={retryingPdf} onClick={retryPdfDownload} className="mt-2 font-semibold underline disabled:opacity-60">
                {retryingPdf ? 'PDF তৈরি হচ্ছে...' : 'PDF আবার ডাউনলোড করুন'}
              </button>
            </div>
          )}
          {receipt && !pdfError && (
            <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              <p>রসিদ সংরক্ষিত হয়েছে এবং PDF ডাউনলোড শুরু হয়েছে। ডাউনলোড না হলে নিচের বাটনে ক্লিক করুন।</p>
              <button type="button" disabled={retryingPdf} onClick={retryPdfDownload} className="rounded-md bg-green-800 px-3 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-60">
                {retryingPdf ? 'PDF তৈরি হচ্ছে...' : 'PDF আবার ডাউনলোড করুন'}
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={submitting || selectedProducts.length === 0}
            className="mt-5 w-full rounded-lg bg-blue-900 px-5 py-3 font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? 'সংরক্ষণ ও PDF তৈরি হচ্ছে...' : 'রসিদ সংরক্ষণ ও PDF ডাউনলোড'}
          </button>
        </form>

        {receipt && (
          <div
            aria-hidden="true"
            style={{ position: 'fixed', left: '-10000px', top: 0, pointerEvents: 'none' }}
          >
            <div id="payment-receipt-pdf" ref={receiptRef} className="w-[760px] bg-white p-8 text-slate-900">
              <div className="relative overflow-hidden border border-blue-100 p-6">
                <div className="absolute left-0 top-0 h-2 w-3/5 bg-blue-900" />
                <div className="flex justify-center gap-6 items-center border-b-2 border-blue-900 pb-4 pt-2 text-center">
                  <Image src="/asenterprise.png" alt="A S Electronic logo" width={144} height={80} className="h-20 w-auto max-w-36 object-contain" />
                  <div>
                    <h2 className="text-3xl font-bold leading-tight text-blue-950">A S Electronic &amp;<br />Security Solution</h2>
                    <p className="mt-2 text-xs font-semibold tracking-widest text-blue-900">YOUR SECURITY — OUR PRIORITY</p>
                  </div>
                </div>
                <div className="my-3 grid grid-cols-4 items-center rounded-lg bg-blue-50 pb-4 text-center text-sm font-semibold leading-5 text-blue-950">
                  <span>📹 CCTV</span><span>📶 Networking</span><span>🎧 New Gadget</span><span>🛠 Hardware</span>
                </div>
                <div className="flex justify-between border-b border-blue-200 pb-3 text-xs">
                  <span>📍 Ashulia, Savar, Dhaka</span><span>📞 01909-261518</span><span>A S Electronic &amp; Security Solution</span>
                </div>
                <div className="mx-auto mt-4 w-2/3 rounded-lg bg-blue-900 pb-6 text-center text-2xl font-bold leading-7 tracking-wide text-white">PAYMENT RECEIPT</div>
                <div className="mt-1 text-center text-2xl font-bold leading-8 text-blue-900">— পেমেন্ট রসিদ —</div>

                <div className="my-5 grid grid-cols-2 gap-5">
                  <div className="space-y-2 text-sm">
                    <p><strong>রসিদ নং:</strong> {receipt.receiptNo}</p>
                    <p><strong>তারিখ:</strong> {formatReceiptDate(receipt.createdAt)}</p>
                    <p><strong>গ্রাহকের নাম:</strong> {receipt.customerName}</p>
                    <p><strong>মোবাইল নং:</strong> {receipt.customerPhone}</p>
                  </div>
                  <div className="border-l-2 border-blue-900 pl-5">
                    <p className="inline-block rounded-lg bg-green-100 px-4 pb-4 font-bold text-green-700">✓ পেমেন্ট সফল</p>
                    <p className="mt-2 text-sm">ধন্যবাদ, আপনার কেনাকাটার জন্য<br />A S Electronic &amp; Security Solution<br />সবসময় পাশে আছে।</p>
                  </div>
                </div>

                <table className="w-full border-collapse text-sm">
                  <thead className="bg-blue-900 text-white">
                    <tr>
                      <th className="px-4 pb-4">ক্রম</th><th className="px-4 pb-4 text-left">পণ্যের নাম</th><th className="px-4 pb-4">পরিমাণ</th><th className="px-4 pb-4">একক মূল্য</th><th className="px-4 pb-4">মোট মূল্য</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.items.map((item, index) => (
                      <tr key={`${item.productId}-${index}`} className={index % 2 === 0 ? 'bg-blue-50' : 'bg-white'}>
                        <td className="border-t border-blue-100 pb-4 text-center">{index + 1}</td>
                        <td className="border-t border-blue-100 pb-4">{item.name}</td>
                        <td className="border-t border-blue-100 pb-4 text-center">{item.quantity}</td>
                        <td className="border-t border-blue-100 pb-4 text-center">{formatMoney(item.unitPrice)}</td>
                        <td className="border-t border-blue-100 pb-4 text-center">{formatMoney(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="ml-auto mt-3 w-1/2 text-sm">
                  <div className="flex justify-between border-t border-blue-100 px-3 pb-4"><span>মোট পণ্য মূল্য</span><span>{formatMoney(receipt.subtotal)}</span></div>
                  <div className="flex justify-between border-t border-blue-100 px-3 pb-4"><span>ডিসকাউন্ট</span><span>- {formatMoney(receipt.discount)}</span></div>
                  <div className="flex justify-between border-t border-blue-100 px-3 pb-4"><span>ডেলিভারি চার্জ</span><span>{formatMoney(receipt.delivery)}</span></div>
                  <div className="flex justify-between border-t border-blue-100 px-3 pb-4"><span>পেমেন্ট মাধ্যম চার্জ (প্রতি পূর্ণ ৳১,০০০-এ ৳১৫)</span><span>{formatMoney(receipt.paymentCharge)}</span></div>
                  <div className="flex items-center justify-between bg-blue-900 px-3 pb-4 text-base font-bold leading-6 text-white"><span>সর্বমোট</span><span>{formatMoney(receipt.grandTotal)}</span></div>
                </div>

                <div className="mt-5 flex justify-between rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <div className="text-sm leading-7">
                    <h3 className="mb-1 text-lg font-bold text-blue-900">🧾 পেমেন্টের বিবরণ</h3>
                    <p><strong>পেমেন্ট মাধ্যম:</strong> {receipt.paymentMethod || '—'}</p>
                    <p><strong>পেমেন্ট আইডি:</strong> {receipt.paymentId || '—'}</p>
                    <p><strong>পরিশোধিত টাকা:</strong> {formatMoney(receipt.paid)}</p>
                    <p><strong>বাকি টাকা:</strong> {formatMoney(receipt.due)}</p>
                  </div>
                  <div className="w-44 self-center rounded-xl border border-blue-900 bg-white p-3 text-center">
                    <div className="mx-auto flex h-28 w-28 items-center justify-center border border-dashed border-slate-400 text-xs text-slate-400">QR Code</div>
                    <p className="mt-1 text-lg font-semibold text-pink-600">bKash</p>
                    <p className="text-xs font-medium text-blue-900">Scan for Payment</p>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between">
                  <div>
                    <p className="mb-3 border-b-4 border-yellow-400 pb-2 text-2xl font-bold italic text-blue-900">আবার আসবেন...</p>
                    <p className="text-xs font-medium text-blue-900">✔ 100% Original Product　 ✔ Best Price　 ✔ After Sales Support</p>
                  </div>
                  <div className="w-48 text-center">
                    {receipt.signatureData ? (
                      <Image src={receipt.signatureData} alt="বিক্রেতার স্বাক্ষর" width={180} height={40} unoptimized className="mx-auto h-10 w-auto max-w-full object-contain" />
                    ) : (
                      <p className="h-10 font-serif text-3xl italic text-slate-600">Signature</p>
                    )}
                    <p className="border-t-2 border-dotted border-blue-900 pt-1 text-sm text-blue-900">বিক্রেতার স্বাক্ষর</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
