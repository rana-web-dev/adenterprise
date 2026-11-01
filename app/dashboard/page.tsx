'use client';

import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import AddProductForm from './add-product/page';
import PaymentReceiptForm from '../payment-receipt/payment-receipt-form';

const ReactQuill = dynamic(() => import('react-quill-new').then((mod) => mod.default), {
    ssr: false,
    loading: () => <div className="min-h-[200px] rounded-lg border border-dashed border-gray-300 bg-slate-50" />,
});

const quillModules = {
    toolbar: [
        ['bold', 'italic', 'underline'],
        ['link'],
        [{ list: 'ordered' }, { list: 'bullet' }],
    ],
};
const quillFormats = ['bold', 'italic', 'underline', 'link', 'list'];
const quillThemeStyles = { '--ql-editor-min-height': '220px' } as React.CSSProperties;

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
    discountPercentage?: number;
    stock: number;
    category: string;
    offerTime?: string;
    featuresFlag?: boolean;
    featured: boolean;
    images: string[];
    imageKeys: string[];
    videos: string[];
    videoKeys: string[];
    isShopProduct: boolean;
    createdAt?: string;
}

interface CategoryRecord {
    _id?: string;
    name: string;
    image?: {
        url?: string;
        key?: string;
    };
}

type DashboardView = 'dashboard' | 'all-products' | 'add-product' | 'shop-products' | 'add-shop-product' | 'payment-receipt' | 'categories' | 'slider' | 'delivery-cost' | 'admin-update' | 'orders' | 'cancelled' | 'completed' | 'recycle';

const formatPrice = (value: number) => `BDT ${value.toFixed(2)}`;

export default function DashboardPage() {
    const router = useRouter();
    const [products, setProducts] = useState<ProductRecord[]>([]);
    const [shopProducts, setShopProducts] = useState<ProductRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [shopProductsLoading, setShopProductsLoading] = useState(false);
    const [shopProductsError, setShopProductsError] = useState('');
    const [activeView, setActiveView] = useState<DashboardView>('dashboard');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
    const [editForm, setEditForm] = useState({
        name: '',
        category: '',
        salePrice: '',
        regularPrice: '',
        discountPercentage: '',
        stock: '',
        offerTime: '',
        featured: false,
        description: '',
        features: '',
        problemTitle: '',
        problem: '',
        solution: '',
        images: [] as string[],
        imageKeys: [] as string[],
        videos: [] as string[],
        videoKeys: [] as string[],
    });

    const editFileInputRef = useRef<HTMLInputElement>(null);
    const [editUploading, setEditUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [newCategory, setNewCategory] = useState('');
    const [renameCategoryFrom, setRenameCategoryFrom] = useState('');
    const [renameCategoryTo, setRenameCategoryTo] = useState('');
    const [newCategoryImage, setNewCategoryImage] = useState<{ url: string; key: string } | null>(null);
    const [editCategoryImage, setEditCategoryImage] = useState<{ url: string; key: string } | null>(null);
    const [categoryImageLoading, setCategoryImageLoading] = useState(false);
    const [categoryImageError, setCategoryImageError] = useState('');
    const [adminUsername, setAdminUsername] = useState('admin');
    const [adminPassword, setAdminPassword] = useState('admin');
    const [adminSaving, setAdminSaving] = useState(false);
    const [adminNotice, setAdminNotice] = useState('');
    const [categories, setCategories] = useState<CategoryRecord[]>([]);
    const [desktopSliderImages, setDesktopSliderImages] = useState<Array<{ url: string; key: string }>>([]);
    const [phoneSliderImages, setPhoneSliderImages] = useState<Array<{ url: string; key: string }>>([]);
    const [sliderLoading, setSliderLoading] = useState(false);
    const [sliderSaving, setSliderSaving] = useState(false);
    const [sliderNotice, setSliderNotice] = useState('');
    const [sliderError, setSliderError] = useState('');
    const [deletedOrders, setDeletedOrders] = useState<any[]>([]);
    const [deletedOrdersLoading, setDeletedOrdersLoading] = useState(false);

    const getNavButtonClass = (view: DashboardView) =>
        `mb-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
            activeView === view ? 'bg-white/20 text-white shadow-sm' : 'text-slate-200 hover:bg-white/10'
        }`;

    // Orders
    const [orders, setOrders] = useState<any[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [cancelledOrders, setCancelledOrders] = useState<any[]>([]);
    const [cancelledOrdersLoading, setCancelledOrdersLoading] = useState(false);
    const [completedOrders, setCompletedOrders] = useState<any[]>([]);
    const [completedOrdersLoading, setCompletedOrdersLoading] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
    const [invoiceOrder, setInvoiceOrder] = useState<any | null>(null);
    const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
    const [downloadInvoiceError, setDownloadInvoiceError] = useState('');
    const [orderEditForm, setOrderEditForm] = useState({ fullName: '', phone: '', address: '', status: '' });
    const [orderSaving, setOrderSaving] = useState(false);
    const [orderNotice, setOrderNotice] = useState('');
    const [orderError, setOrderError] = useState('');
    const [deliveryCostInsideDhaka, setDeliveryCostInsideDhaka] = useState<string>('0');
    const [deliveryCostOutsideDhaka, setDeliveryCostOutsideDhaka] = useState<string>('0');
    const [deliveryCostLoading, setDeliveryCostLoading] = useState(false);
    const [deliveryCostSaving, setDeliveryCostSaving] = useState(false);
    const [deliveryCostNotice, setDeliveryCostNotice] = useState('');
    const [deliveryCostError, setDeliveryCostError] = useState('');

    useEffect(() => {
        if (!orderNotice) return;
        const timeoutId = window.setTimeout(() => setOrderNotice(''), 1500);
        return () => window.clearTimeout(timeoutId);
    }, [orderNotice]);

    useEffect(() => {
        if (!deliveryCostNotice) return;
        const timeoutId = window.setTimeout(() => setDeliveryCostNotice(''), 1500);
        return () => window.clearTimeout(timeoutId);
    }, [deliveryCostNotice]);

    useEffect(() => {
        if (!sliderNotice) return;
        const timeoutId = window.setTimeout(() => setSliderNotice(''), 3000);
        return () => window.clearTimeout(timeoutId);
    }, [sliderNotice]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/products');
            if (!response.ok) {
                throw new Error('Failed to load products');
            }

            const data = await response.json();
            setProducts(Array.isArray(data.products) ? data.products : []);
        } catch (fetchError) {
            console.error('Dashboard products fetch error:', fetchError);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchShopProducts = async () => {
        try {
            setShopProductsLoading(true);
            setShopProductsError('');
            const response = await fetch('/api/products?type=shop');
            if (!response.ok) {
                throw new Error('Failed to load shop products');
            }

            const data = await response.json();
            setShopProducts(Array.isArray(data.products) ? data.products : []);
        } catch (fetchError) {
            console.error('Dashboard shop products fetch error:', fetchError);
            setShopProducts([]);
            setShopProductsError('Unable to load shop products. Please try again.');
        } finally {
            setShopProductsLoading(false);
        }
    };

    const fetchDeletedOrders = async () => {
        try {
            setDeletedOrdersLoading(true);
            const res = await fetch('/api/orders?deleted=true');
            const data = await res.json();
            setDeletedOrders(Array.isArray(data.orders) ? data.orders : []);
        } catch (err) {
            console.error('Fetch deleted orders error:', err);
            setDeletedOrders([]);
        } finally {
            setDeletedOrdersLoading(false);
        }
    };

    useEffect(() => {
        void fetchProducts();
    }, []);

    const fetchOrders = async () => {
        try {
            setOrdersLoading(true);
            const res = await fetch('/api/orders');
            if (!res.ok) throw new Error('Failed to fetch orders');
            const data = await res.json();
            setOrders(Array.isArray(data.orders) ? data.orders : []);
        } catch (err) {
            console.error('Fetch orders error:', err);
            setOrders([]);
        } finally {
            setOrdersLoading(false);
        }
    };

    const fetchCancelledOrders = async () => {
        try {
            setCancelledOrdersLoading(true);
            const res = await fetch('/api/orders?status=cancelled');
            if (!res.ok) throw new Error('Failed to fetch cancelled orders');
            const data = await res.json();
            setCancelledOrders(Array.isArray(data.orders) ? data.orders : []);
        } catch (err) {
            console.error('Fetch cancelled orders error:', err);
            setCancelledOrders([]);
        } finally {
            setCancelledOrdersLoading(false);
        }
    };

    const fetchCompletedOrders = async () => {
        try {
            setCompletedOrdersLoading(true);
            const res = await fetch('/api/orders?status=completed');
            if (!res.ok) throw new Error('Failed to fetch completed orders');
            const data = await res.json();
            setCompletedOrders(Array.isArray(data.orders) ? data.orders : []);
        } catch (err) {
            console.error('Fetch completed orders error:', err);
            setCompletedOrders([]);
        } finally {
            setCompletedOrdersLoading(false);
        }
    };

    const fetchDeliveryCost = async () => {
        try {
            setDeliveryCostLoading(true);
            const res = await fetch('/api/delivery-cost');
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || 'Failed to fetch delivery cost');
            }
            setDeliveryCostInsideDhaka(String(data.deliveryCost?.inside_dhaka ?? 0));
            setDeliveryCostOutsideDhaka(String(data.deliveryCost?.outside_dhaka ?? 0));
        } catch (err: any) {
            console.error('Fetch delivery cost error:', err);
            setDeliveryCostError(err?.message || 'Failed to fetch delivery cost');
        } finally {
            setDeliveryCostLoading(false);
        }
    };

    useEffect(() => {
        if (activeView === 'delivery-cost') {
            void fetchDeliveryCost();
        }
    }, [activeView]);

    const handleDownloadInvoice = async () => {
        if (!invoiceOrder) return;
        setDownloadInvoiceError('');
        setIsDownloadingInvoice(true);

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
                        .printable-invoice .location {
                            padding-top: 10px;
                        }
                        .printable-invoice .customer, .printable-invoice .location, .printable-invoice .payment-method, .printable-invoice .payment-details, .printable-invoice .b-n-charge, .printable-invoice .order-date, .printable-invoice .status, .printable-invoice .delivery-cost, .printable-invoice .total-paid {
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
                        .printable-invoice .status-card {
                            min-width: 240px;
                            background: #f8fafc;
                            padding: 22px;
                            border-radius: 10px;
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

            const fileName = `invoice-${invoiceOrder.orderNumber ?? invoiceOrder._id}.pdf`;
            pdf.save(fileName);
        } catch (err: any) {
            console.error('Invoice download failed:', err);
            setDownloadInvoiceError(err?.message || 'Could not download invoice');
        } finally {
            const invoiceElement = document.querySelector('.printable-invoice') as HTMLElement | null;
            if (invoiceElement) invoiceElement.classList.remove('capture-invoice');
            setIsDownloadingInvoice(false);
        }
    };

    const saveDeliveryCost = async () => {
        try {
            setDeliveryCostSaving(true);
            setDeliveryCostError('');
            setDeliveryCostNotice('');

            const insideDhaka = Number(deliveryCostInsideDhaka);
            const outsideDhaka = Number(deliveryCostOutsideDhaka);
            if (!Number.isFinite(insideDhaka) || insideDhaka < 0) {
                throw new Error('Valid inside Dhaka cost is required');
            }
            if (!Number.isFinite(outsideDhaka) || outsideDhaka < 0) {
                throw new Error('Valid outside Dhaka cost is required');
            }

            const res = await fetch('/api/delivery-cost', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ inside_dhaka: insideDhaka, outside_dhaka: outsideDhaka }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || 'Failed to save delivery cost');
            }
            setDeliveryCostNotice('Delivery costs saved successfully.');
            setDeliveryCostInsideDhaka(String(data.deliveryCost?.inside_dhaka ?? insideDhaka));
            setDeliveryCostOutsideDhaka(String(data.deliveryCost?.outside_dhaka ?? outsideDhaka));
        } catch (err: any) {
            console.error('Save delivery cost error:', err);
            setDeliveryCostError(err?.message || 'Failed to save delivery cost');
        } finally {
            setDeliveryCostSaving(false);
        }
    };

    const stats = useMemo(() => {
        const totalProducts = products.length;
        const totalStock = products.reduce((sum, product) => sum + Number(product.stock ?? 0), 0);
        const categoriesCount = categories.length;
        const featured = products.filter((product) => product.featured).length;

        return { totalProducts, totalStock, categories: categoriesCount, featured };
    }, [products, categories]);

    const recentProducts = useMemo(() => {
        return [...products]
            .sort((a, b) => {
                const aTime = new Date(a.createdAt ?? 0).getTime();
                const bTime = new Date(b.createdAt ?? 0).getTime();
                return bTime - aTime;
            })
            .slice(0, 5);
    }, [products]);


    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            if (!res.ok) {
                console.warn('Failed to load categories:', data?.error || res.statusText);
                setCategories([]);
                return;
            }
            setCategories(Array.isArray(data.categories) ? data.categories : []);
        } catch (err) {
            console.error('Fetch categories error:', err);
            setCategories([]);
        }
    };

    const fetchSliderSettings = async () => {
        try {
            setSliderLoading(true);
            const res = await fetch('/api/slider');
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || 'Failed to load slider images');
            }
            setDesktopSliderImages(Array.isArray(data.desktopSlides) ? data.desktopSlides : []);
            setPhoneSliderImages(Array.isArray(data.phoneSlides) ? data.phoneSlides : []);
        } catch (err: any) {
            console.error('Fetch slider settings error:', err);
            setDesktopSliderImages([]);
            setPhoneSliderImages([]);
            setSliderError(err?.message || 'Failed to load slider images');
        } finally {
            setSliderLoading(false);
        }
    };

    const uploadSliderImages = async (event: React.ChangeEvent<HTMLInputElement>, type: 'desktop' | 'phone') => {
        const files = Array.from(event.target.files ?? []);
        if (!files.length) return;

        try {
            setSliderLoading(true);
            setSliderError('');

            const uploadedImages: Array<{ url: string; key: string }> = [];
            for (const file of files) {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('folder', type === 'desktop' ? 'images/home-slider/desktop' : 'images/home-slider/phone');

                const response = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData,
                });

                const result = await response.json();
                if (!response.ok || !result?.success) {
                    throw new Error(result?.error || 'Image upload failed');
                }

                uploadedImages.push({
                    url: result.url as string,
                    key: result.fileName as string,
                });
            }

            if (type === 'desktop') {
                setDesktopSliderImages((current) => [...current, ...uploadedImages]);
            } else {
                setPhoneSliderImages((current) => [...current, ...uploadedImages]);
            }

            setSliderNotice(`${type === 'desktop' ? 'Desktop' : 'Phone'} slider images uploaded successfully.`);
        } catch (err: any) {
            console.error('Slider upload error:', err);
            setSliderError(err?.message || 'Failed to upload slider image');
        } finally {
            setSliderLoading(false);
            event.target.value = '';
        }
    };

    const removeSliderImage = (type: 'desktop' | 'phone', index: number) => {
        if (type === 'desktop') {
            setDesktopSliderImages((current) => current.filter((_, currentIndex) => currentIndex !== index));
            return;
        }
        setPhoneSliderImages((current) => current.filter((_, currentIndex) => currentIndex !== index));
    };

    const saveSliderSettings = async () => {
        try {
            setSliderSaving(true);
            setSliderError('');
            setSliderNotice('');

            const res = await fetch('/api/slider', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    desktopSlides: desktopSliderImages,
                    phoneSlides: phoneSliderImages,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || 'Failed to save slider settings');
            }

            setSliderNotice('Homepage slider settings saved successfully.');
            setDesktopSliderImages(Array.isArray(data?.slider?.desktopSlides) ? data.slider.desktopSlides : desktopSliderImages);
            setPhoneSliderImages(Array.isArray(data?.slider?.phoneSlides) ? data.slider.phoneSlides : phoneSliderImages);
        } catch (err: any) {
            console.error('Save slider settings error:', err);
            setSliderError(err?.message || 'Failed to save slider settings');
        } finally {
            setSliderSaving(false);
        }
    };

    const uploadCategoryImage = async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', 'images/categories');

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            const result = await response.json();
            if (!response.ok || !result?.success) {
                throw new Error(result?.error || 'Failed to upload category image');
            }

            return { url: result.url as string, key: result.fileName as string };
        } catch (error: any) {
            console.error('Category image upload error:', error);
            setCategoryImageError(error?.message || 'Failed to upload category image');
            return null;
        }
    };

    useEffect(() => {
        void fetchCategories();
        void fetchSliderSettings();
    }, []);

    const handleProductCreated = async () => {
        setNotice('Product created successfully.');
        // refresh products and switch to all-products view
        await fetchProducts();
        setActiveView('all-products');
    };

    const handleShopProductCreated = async () => {
        setNotice('Shop product created successfully.');
        await fetchShopProducts();
        setActiveView('shop-products');
    };

    const openEditModal = (product: ProductRecord) => {
        setSelectedProduct(product);
        setEditForm({
            name: product.name,
            category: product.category,
            salePrice: String(product.salePrice ?? ''),
            regularPrice: String(product.regularPrice ?? ''),
            discountPercentage: String(product.discountPercentage ?? ''),
            stock: String(product.stock ?? ''),
            offerTime: product.offerTime ? new Date(product.offerTime).toISOString().slice(0, 16) : '',
            featured: Boolean(product.featured),
            description: product.description ?? '',
            features: product.features ?? '',
            problemTitle: product.problemTitle ?? '',
            problem: product.problem ?? '',
            solution: product.solution ?? '',
            images: Array.isArray(product.images) ? product.images : [],
            imageKeys: Array.isArray(product.imageKeys) ? product.imageKeys : [],
            videos: Array.isArray(product.videos) ? product.videos : [],
            videoKeys: Array.isArray(product.videoKeys) ? product.videoKeys : [],
        });
        setError('');
        setNotice('');
    };

    const closeEditModal = () => {
        setSelectedProduct(null);
        setError('');
        setNotice('');
    };

    const editUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length === 0) return;

        setEditUploading(true);

        const successfulUploads: Array<{ type: 'image' | 'video'; url: string; fileName: string }> = [];
        const failedUploads: string[] = [];

        try {
            for (const file of files) {
                const form = new FormData();
                const folder = file.type.startsWith('video/') ? 'videos/products' : 'images/products';
                form.append('file', file);
                form.append('folder', folder);

                const response = await fetch('/api/upload', {
                    method: 'POST',
                    body: form,
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    failedUploads.push(`${file.name}: ${errorData.error || 'Upload failed'}`);
                    continue;
                }

                const data = await response.json();
                successfulUploads.push({ type: file.type.startsWith('video/') ? 'video' : 'image', url: data.url, fileName: data.fileName });
            }

            if (successfulUploads.length > 0) {
                setEditForm(prev => ({
                    ...prev,
                    images: [...prev.images, ...successfulUploads.filter(u => u.type === 'image').map(u => u.url)],
                    imageKeys: [...prev.imageKeys, ...successfulUploads.filter(u => u.type === 'image').map(u => u.fileName)],
                    videos: [...prev.videos, ...successfulUploads.filter(u => u.type === 'video').map(u => u.url)],
                    videoKeys: [...prev.videoKeys, ...successfulUploads.filter(u => u.type === 'video').map(u => u.fileName)],
                }));
            }

            if (failedUploads.length > 0 && successfulUploads.length === 0) {
                alert(`Failed to upload ${failedUploads.length} file${failedUploads.length > 1 ? 's' : ''}.`);
            } else if (failedUploads.length > 0) {
                console.warn('Some files failed to upload:', failedUploads);
            }
        } catch (error) {
            console.error('Edit upload error:', error);
            alert('Failed to upload one or more files');
        } finally {
            setEditUploading(false);
            if (editFileInputRef.current) editFileInputRef.current.value = '';
        }
    };

    const editRemoveImage = async (index: number) => {
        setEditForm(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index),
            imageKeys: prev.imageKeys.filter((_, i) => i !== index),
        }));
    };

    const editRemoveVideo = async (index: number) => {
        const fileName = editForm.videoKeys[index];
        if (!fileName) {
            alert('Unable to remove this video because its storage key was not found.');
            return;
        }

        try {
            const res = await fetch('/api/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fileName }) });
            if (!res.ok) throw new Error('Failed to delete video from storage');

            setEditForm(prev => ({
                ...prev,
                videos: prev.videos.filter((_, i) => i !== index),
                videoKeys: prev.videoKeys.filter((_, i) => i !== index),
            }));
        } catch (err) {
            console.error('Edit delete video error:', err);
            alert('Failed to delete video from storage');
        }
    };

    const handleSaveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedProduct) {
            return;
        }

        const salePrice = Number(editForm.salePrice);
        const regularPrice = Number(editForm.regularPrice);
        const stock = Number(editForm.stock);
        const discountPercentage = Number(editForm.discountPercentage);

        if (!editForm.name.trim() || !editForm.category.trim() || !Number.isFinite(salePrice) || !Number.isFinite(regularPrice) || !Number.isFinite(stock)) {
            setError('Name, category, sale price, regular price, and stock are required.');
            return;
        }
        if (
            activeView === 'shop-products' &&
            editForm.discountPercentage.trim() &&
            (!Number.isFinite(discountPercentage) || discountPercentage < 0 || discountPercentage > 100)
        ) {
            setError('Discount percentage must be between 0 and 100.');
            return;
        }

        try {
            setSaving(true);
            setError('');

            const isLocalShopProduct = activeView === 'shop-products';
            const productType = isLocalShopProduct ? '&type=shop' : '';
            const response = await fetch(`/api/products?id=${selectedProduct._id}${productType}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                        body: JSON.stringify({
                    ...selectedProduct,
                    name: editForm.name,
                    category: editForm.category,
                    salePrice,
                    regularPrice,
                    discountPercentage: editForm.discountPercentage.trim()
                        ? Number(editForm.discountPercentage)
                        : 0,
                    stock,
                    featured: editForm.featured,
                    description: editForm.description,
                    features: editForm.features,
                    problemTitle: editForm.problemTitle,
                    problem: editForm.problem,
                    solution: editForm.solution,
                    offerTime: editForm.offerTime ? new Date(editForm.offerTime).toISOString() : selectedProduct.offerTime,
                    images: editForm.images,
                    imageKeys: editForm.imageKeys,
                    videos: editForm.videos,
                    videoKeys: editForm.videoKeys,
                }),
            });

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.error || 'Unable to update product.');
            }

            const result = await response.json();
            if (isLocalShopProduct) {
                setShopProducts((currentProducts) =>
                    currentProducts.map((product) => (product._id === selectedProduct._id ? result.product : product))
                );
            } else {
                setProducts((currentProducts) =>
                    currentProducts.map((product) => (product._id === selectedProduct._id ? result.product : product))
                );
            }
            setNotice('Product updated successfully.');
            closeEditModal();
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'Unable to update product.');
        } finally {
            setSaving(false);
        }
    };

    const handleAddCategory = async () => {
        const trimmed = newCategory.trim();
        if (!trimmed) return;

        try {
            setSaving(true);
            const body: Record<string, unknown> = { name: trimmed };
            if (newCategoryImage) {
                body.image = {
                    url: newCategoryImage.url,
                    key: newCategoryImage.key,
                };
            }
            const res = await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'Failed to add category');
            }

            setNewCategory('');
            setNewCategoryImage(null);
            setNotice(`Category “${trimmed}” added.`);
            await fetchCategories();
        } catch (err: any) {
            setError(err?.message || 'Unable to add category');
        } finally {
            setSaving(false);
        }
    };

    const getCategoryImageUrl = (category: CategoryRecord) => {
        return category.image?.url?.trim() || undefined;
    };

    const formatOrderId = (index: number) => `ASE-${String(index + 1).padStart(2, '0')}`;

    const selectedCategory = categories.find((category) => category.name === renameCategoryFrom);
    const selectedCategoryImageUrl = selectedCategory ? getCategoryImageUrl(selectedCategory) : undefined;

    const handleRenameCategory = async () => {
        const from = renameCategoryFrom.trim();
        const to = renameCategoryTo.trim() || from;

        if (!from) return;

        try {
            setSaving(true);
            const body: Record<string, unknown> = { from, to };
            if (editCategoryImage) {
                body.image = {
                    url: editCategoryImage.url,
                    key: editCategoryImage.key,
                };
            }
            const res = await fetch('/api/categories', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'Failed to update category');
            }

            setRenameCategoryFrom('');
            setRenameCategoryTo('');
            setEditCategoryImage(null);
            setNotice(`Category “${from}” updated to “${to}”.`);
            await Promise.all([fetchCategories(), (async () => {
                // refresh products list as categories changed
                const pRes = await fetch('/api/products');
                if (pRes.ok) {
                    const data = await pRes.json();
                    setProducts(Array.isArray(data.products) ? data.products : []);
                }
            })()]);
        } catch (renameError: any) {
            setError(renameError?.message || 'Unable to update category.');
        } finally {
            setSaving(false);
        }
    };

    const handleCategoryImageSelect = async (event: React.ChangeEvent<HTMLInputElement>, editMode = false) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setCategoryImageError('');
        setCategoryImageLoading(true);

        try {
            const upload = await uploadCategoryImage(file);
            if (!upload) return;

            if (editMode) {
                setEditCategoryImage(upload);
            } else {
                setNewCategoryImage(upload);
            }
        } finally {
            setCategoryImageLoading(false);
            event.target.value = '';
        }
    };

    const handleDeleteCategoryImage = async () => {
        if (!selectedCategory) return;

        try {
            setSaving(true);
            const res = await fetch('/api/categories', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ from: selectedCategory.name, to: selectedCategory.name, removeImage: true }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'Failed to delete category image');
            }

            setEditCategoryImage(null);
            setNotice(`Image removed from category “${selectedCategory.name}”.`);
            await fetchCategories();
        } catch (err: any) {
            setError(err?.message || 'Unable to delete category image');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteCategory = async (name: string) => {
        try {
            setSaving(true);
            const res = await fetch('/api/categories', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'Failed to delete category');
            }

            setNotice(`Category “${name}” deleted.`);
            if (renameCategoryFrom === name) {
                setRenameCategoryFrom('');
                setRenameCategoryTo('');
                setEditCategoryImage(null);
            }
            await fetchCategories();
        } catch (err: any) {
            setError(err?.message || 'Unable to delete category');
        } finally {
            setSaving(false);
        }
    };

    const handleAdminUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!adminUsername.trim() || !adminPassword.trim()) {
            setAdminNotice('Admin username and password are required.');
            return;
        }

        try {
            setAdminSaving(true);
            setAdminNotice('');

            const response = await fetch('/api/admin/update', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: adminUsername,
                    password: adminPassword,
                }),
            });

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.error || 'Unable to update admin credentials.');
            }

            setAdminNotice('Admin credentials updated successfully.');
        } catch (updateError) {
            setAdminNotice(updateError instanceof Error ? updateError.message : 'Unable to update admin credentials.');
        } finally {
            setAdminSaving(false);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/admin/logout', {
                method: 'POST',
            });
            router.push('/admin');
        } catch (logoutError) {
            console.error('Logout error:', logoutError);
        }
    };

    const handleDeleteProduct = async (productId: string, isLocalShopProduct = false) => {
        if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;

        try {
            setSaving(true);
            const productType = isLocalShopProduct ? '&type=shop' : '';
            const res = await fetch(`/api/products?id=${productId}${productType}`, { method: 'DELETE' });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'Failed to delete product');
            }

            if (isLocalShopProduct) {
                setShopProducts((current) => current.filter((product) => product._id !== productId));
                setNotice('Local shop product deleted successfully.');
            } else {
                setProducts((current) => current.filter((product) => product._id !== productId));
                setNotice('Product deleted successfully.');
            }
        } catch (err: any) {
            console.error('Delete product error:', err);
            const message = err?.message || 'Unable to delete product';
            setError(message);
        } finally {
            setSaving(false);
        }
    };

    const isLocalShopProductEdit = activeView === 'shop-products';
    const editRegularPrice = Number(editForm.regularPrice);
    const editDiscountPercentage = Number(editForm.discountPercentage);
    const editDiscountPrice =
        editForm.discountPercentage.trim() &&
        Number.isFinite(editRegularPrice) &&
        editRegularPrice >= 0 &&
        Number.isFinite(editDiscountPercentage) &&
        editDiscountPercentage >= 0 &&
        editDiscountPercentage <= 100
            ? editRegularPrice * (1 - editDiscountPercentage / 100)
            : null;

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900">
            <div className="flex min-h-screen">
                {mobileMenuOpen ? (
                    <button
                        type="button"
                        aria-label="Close admin menu"
                        onClick={() => setMobileMenuOpen(false)}
                        className="fixed inset-0 z-40 bg-slate-950/60 md:hidden"
                    />
                ) : null}

                <aside
                    onClickCapture={() => setMobileMenuOpen(false)}
                    className={`fixed inset-y-0 left-0 z-50 h-screen w-full overflow-y-auto bg-slate-950 text-white transition-transform duration-300 ease-in-out md:left-0 md:top-0 md:z-auto md:h-screen md:w-60 md:shrink-0 md:translate-x-0 ${
                        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                    <div className="flex items-center justify-between border-b border-white/10 px-6 py-6">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">ASENTERPRISE</p>
                            <h1 className="mt-2 text-2xl font-semibold">Admin Panel</h1>
                        </div>
                        <button
                            type="button"
                            aria-label="Close admin menu"
                            onClick={() => setMobileMenuOpen(false)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 md:hidden"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
                            </svg>
                        </button>
                    </div>

                    <div className="space-y-2 px-4 py-5">
                        <button
                            type="button"
                            onClick={() => setActiveView('dashboard')}
                            className={getNavButtonClass('dashboard')}
                        >
                            Dashboard
                        </button>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Banner Carousel</p>
                            <button
                                type="button"
                                onClick={() => setActiveView('slider')}
                                className={getNavButtonClass('slider')}
                            >
                                ↔️ Slider
                            </button>
                        </div>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Local Shop Products</p>
                            <button
                                type="button"
                                onClick={() => setActiveView('add-shop-product')}
                                className={getNavButtonClass('add-shop-product')}
                            >
                                ➕ Add Product
                            </button>
                            <button
                                type="button"
                                onClick={() => { setActiveView('shop-products'); void fetchShopProducts(); }}
                                className={getNavButtonClass('shop-products')}
                            >
                                📦 Total Products
                            </button>
                        </div>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Payment Receipt</p>
                            <button
                                type="button"
                                onClick={() => setActiveView('payment-receipt')}
                                className={getNavButtonClass('payment-receipt')}
                            >
                                🧾 Sell Products
                            </button>
                        </div>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Products for Global</p>
                            <button
                                type="button"
                                onClick={() => setActiveView('all-products')}
                                className={getNavButtonClass('all-products')}
                            >
                                📦 All Products
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveView('add-product')}
                                className={getNavButtonClass('add-product')}
                            >
                                ➕ Add Product
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveView('categories')}
                                className={getNavButtonClass('categories')}
                            >
                                🗂️ Categories
                            </button>
                            
                            <button
                                type="button"
                                onClick={() => { setActiveView('orders'); void fetchOrders(); }}
                                className={getNavButtonClass('orders')}
                            >
                               🚚 All Orders
                            </button>

                            <button
                                type="button"
                                onClick={() => { setActiveView('completed'); void fetchCompletedOrders(); }}
                                className={getNavButtonClass('completed')}
                            >
                                ✅ Completed
                            </button>

                            <button
                                type="button"
                                onClick={() => { setActiveView('cancelled'); void fetchCancelledOrders(); }}
                                className={getNavButtonClass('cancelled')}
                            >
                               ❌ Cancelled
                            </button>

                            <button
                                type="button"
                                onClick={() => { setActiveView('recycle'); void fetchDeletedOrders(); }}
                                className={getNavButtonClass('recycle')}
                            >
                                🗑️ Recycle
                            </button>
                        </div>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Delivery Cost</p>
                            <button
                                type="button"
                                onClick={() => setActiveView('delivery-cost')}
                                className={getNavButtonClass('delivery-cost')}
                            >
                                💰 Delivery Cost
                            </button>
                        </div>

                        <div className="rounded-xl bg-white/5 p-2">
                            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Admin</p>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="mb-1 block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/10"
                            >
                                🔓 Logout
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveView('admin-update')}
                                className={getNavButtonClass('admin-update')}
                            >
                                ✏️ Update Admin
                            </button>
                        </div>
                    </div>
                </aside>

                <main className="min-w-0 flex-1 p-4 sm:p-6 md:ml-60">
                    <div className="mb-4 flex items-center gap-3 md:hidden">
                        <button
                            type="button"
                            aria-label="Open admin menu"
                            aria-expanded={mobileMenuOpen}
                            onClick={() => setMobileMenuOpen(true)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 shadow-sm"
                        >
                            <span className="sr-only">Open menu</span>
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <span className="text-sm font-semibold text-slate-700">Admin Panel</span>
                    </div>

                    {activeView === 'dashboard' ? (
                        <div className="min-w-0 space-y-6">
                            <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-5 text-white shadow-sm sm:p-8">
                                <p className="text-sm uppercase tracking-[0.2em] text-slate-300">Store Overview</p>
                                <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Dashboard</h2>
                                <p className="mt-2 max-w-2xl text-sm text-slate-200">
                                    Track product performance, stock health, and admin-ready actions from one single control center.
                                </p>
                            </div>

                            <section className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <p className="text-sm text-slate-500">Total Products</p>
                                    <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalProducts}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <p className="text-sm text-slate-500">Categories</p>
                                    <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.categories}</p>
                                </div>
                                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
                                    <p className="text-sm text-amber-700">Featured Items</p>
                                    <p className="mt-2 text-3xl font-semibold text-amber-900">{stats.featured}</p>
                                </div>
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
                                    <p className="text-sm text-emerald-700">Stock Units</p>
                                    <p className="mt-2 text-3xl font-semibold text-emerald-900">{stats.totalStock}</p>
                                </div>
                            </section>

                            <section className="grid min-w-0 gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                                <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <h3 className="text-lg font-semibold text-slate-900">Recent Products</h3>
                                            <p className="text-sm text-slate-500">Latest catalog activity</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setActiveView('all-products')}
                                            className="text-sm font-semibold text-slate-700 hover:text-slate-900"
                                        >
                                            View All
                                        </button>
                                    </div>

                                    {loading ? (
                                        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                            Loading catalog...
                                        </div>
                                    ) : recentProducts.length === 0 ? (
                                        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                            No products have been added yet.
                                        </div>
                                    ) : (
                                        <div className="min-w-0 space-y-3">
                                            {recentProducts.map((product) => (
                                                <div key={product._id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:gap-4">
                                                    <img src={product.images?.[0] ?? '/placeholder-product.png'} alt={product.name} className="h-14 w-14 shrink-0 rounded-xl object-cover sm:h-16 sm:w-16" />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                            <p className="max-w-full truncate text-sm font-semibold text-slate-900">{product.name}</p>
                                                            <span className="max-w-full truncate rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                                                                {product.category}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                                            <span>{product.stock} in stock</span>
                                                            <span>{product.featured ? 'Featured' : 'Standard'}</span>
                                                            <span>{formatPrice(product.salePrice)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                    <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
                                    <div className="mt-4 grid gap-3">
                                        <button type="button" onClick={() => setActiveView('add-product')} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-slate-300 hover:bg-slate-100 sm:p-4">
                                            <p className="break-words text-sm font-semibold text-slate-900">Create a New Product</p>
                                            <p className="mt-1 break-words text-sm text-slate-500">Add product media, pricing, and editorial details.</p>
                                        </button>
                                        <button type="button" onClick={() => setActiveView('all-products')} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-slate-300 hover:bg-slate-100 sm:p-4">
                                            <p className="break-words text-sm font-semibold text-slate-900">Manage Existing Products</p>
                                            <p className="mt-1 break-words text-sm text-slate-500">Update detail fields and pricing from one table.</p>
                                        </button>
                                        <button type="button" onClick={() => setActiveView('categories')} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-slate-300 hover:bg-slate-100 sm:p-4">
                                            <p className="break-words text-sm font-semibold text-slate-900">Categories</p>
                                            <p className="mt-1 break-words text-sm text-slate-500">Add and rename product categories.</p>
                                        </button>
                                    </div>
                                </div>
                            </section>
                        </div>
                    ) : null}

                    {activeView === 'payment-receipt' ? <PaymentReceiptForm embedded /> : null}

                    {activeView === 'add-product' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">Products</p>
                            <h2 className="text-2xl font-semibold text-slate-900">Add Product</h2>
                        </div>
                    </div>

                    <div>
                        <AddProductForm onCreated={handleProductCreated} />
                    </div>
                        </section>
                    ) : null}

                    {activeView === 'add-shop-product' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4">
                                <p className="text-sm font-medium text-slate-500">Local Shop Products</p>
                                <h2 className="text-2xl font-semibold text-slate-900">Add Shop Product</h2>
                                <p className="mt-1 text-sm text-slate-500">Shop products are hidden from the public website.</p>
                            </div>
                            <AddProductForm isShopProduct onCreated={handleShopProductCreated} />
                        </section>
                    ) : null}

                    {activeView === 'shop-products' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Local Shop Products</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">Total Products</h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveView('add-shop-product')}
                                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                                >
                                    Add Product
                                </button>
                            </div>
                            {notice ? (
                                <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                                    {notice}
                                </div>
                            ) : null}
                            {error ? (
                                <div role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                    {error}
                                </div>
                            ) : null}
                            {shopProductsError ? (
                                <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                    {shopProductsError}
                                </div>
                            ) : null}
                            {shopProductsLoading ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                    Loading shop products...
                                </div>
                            ) : shopProductsError ? null : shopProducts.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                    No shop products have been added yet.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                                        <thead>
                                            <tr className="text-slate-500">
                                                <th className="px-3 py-2">Product</th>
                                                <th className="px-3 py-2">Category</th>
                                                <th className="px-3 py-2">Sale Price</th>
                                                <th className="px-3 py-2">Regular Price</th>
                                                <th className="px-3 py-2">Stock</th>
                                                <th className="px-3 py-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {shopProducts.map((product) => (
                                                <tr key={product._id} className="rounded-2xl bg-slate-50">
                                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">{product.name}</td>
                                                    <td className="px-3 py-3 text-slate-600">{product.category}</td>
                                                    <td className="px-3 py-3 text-slate-600">{formatPrice(product.salePrice)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{formatPrice(product.regularPrice)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{product.stock}</td>
                                                    <td className="rounded-r-2xl px-3 py-3">
                                                        <div className="flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(product)}
                                                                className="rounded-full bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => void handleDeleteProduct(product._id, true)}
                                                                disabled={saving}
                                                                className="rounded-full bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ) : null}

                    {activeView === 'all-products' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Products</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">All Products</h2>
                                </div>
                                <button type="button" onClick={() => setActiveView('add-product')} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                    Add Product
                                </button>
                            </div>

                            {notice ? <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div> : null}
                            {error ? <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

                            {loading ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                    Loading products...
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                                        <thead>
                                            <tr className="text-slate-500">
                                                <th className="px-3 py-2">Product</th>
                                                <th className="px-3 py-2">Category</th>
                                                <th className="px-3 py-2">Sale Price</th>
                                                <th className="px-3 py-2">Regular Price</th>
                                                <th className="px-3 py-2">Stock</th>
                                                <th className="px-3 py-2">Featured</th>
                                                <th className="px-3 py-2">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {products.map((product) => (
                                                <tr key={product._id} className="rounded-2xl bg-slate-50">
                                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">{product.name}</td>
                                                    <td className="px-3 py-3 text-slate-600">{product.category}</td>
                                                    <td className="px-3 py-3 text-slate-600">{formatPrice(product.salePrice)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{formatPrice(product.regularPrice)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{product.stock}</td>
                                                    <td className="px-3 py-3 text-slate-600">{product.featured ? 'Yes' : 'No'}</td>
                                                    <td className="rounded-r-2xl px-3 py-3 flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(product)}
                                                            className="rounded-full bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteProduct(product._id)}
                                                            className="rounded-full bg-rose-600 px-3 py-2 text-xs font-semibold text-white"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ) : null}

                    {activeView === 'slider' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Homepage Banner</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">Slider</h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={saveSliderSettings}
                                    disabled={sliderSaving || sliderLoading}
                                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {sliderSaving ? 'Saving...' : 'Save Slider'}
                                </button>
                            </div>

                            {sliderNotice ? <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sliderNotice}</div> : null}
                            {sliderError ? <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{sliderError}</div> : null}

                            <div className="grid gap-6 lg:grid-cols-2">
                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="text-lg font-semibold text-slate-900">Slide Images for Desktop (1200 x 440)</h3>
                                    <label className={`mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed px-4 py-3 text-sm font-medium transition ${sliderLoading ? 'cursor-not-allowed border-slate-300 bg-slate-100 text-slate-500' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>
                                        <span>{sliderLoading ? 'Uploading...' : 'Upload Desktop Images'}</span>
                                        <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => void uploadSliderImages(event, 'desktop')} disabled={sliderLoading} />
                                    </label>
                                    <div className="mt-4 space-y-3">
                                        {desktopSliderImages.length === 0 ? (
                                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">No desktop slider images yet.</p>
                                        ) : (
                                            desktopSliderImages.map((slide, index) => (
                                                <div key={`${slide.key}-${index}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                                                    <div className="relative h-16 w-24 overflow-hidden rounded-lg">
                                                        <img src={slide.url} alt={`Desktop slide ${index + 1}`} className="h-full w-full object-cover" />
                                                    </div>
                                                    <div className="min-w-0 flex-1 text-sm text-slate-600">
                                                        <p className="truncate font-medium text-slate-800">Desktop slide {index + 1}</p>
                                                        <p className="truncate text-xs text-slate-500">{slide.key}</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeSliderImage('desktop', index)}
                                                        className="hidden items-center justify-center rounded-full bg-rose-600 px-3 py-1.5 text-[10px] font-semibold text-white shadow-md transition group-hover:flex"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="text-lg font-semibold text-slate-900">Slide Images for Phone (360 x 200)</h3>
                                    <label className={`mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed px-4 py-3 text-sm font-medium transition ${sliderLoading ? 'cursor-not-allowed border-slate-300 bg-slate-100 text-slate-500' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>
                                        <span>{sliderLoading ? 'Uploading...' : 'Upload Phone Images'}</span>
                                        <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => void uploadSliderImages(event, 'phone')} disabled={sliderLoading} />
                                    </label>
                                    <div className="mt-4 space-y-3">
                                        {phoneSliderImages.length === 0 ? (
                                            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">No phone slider images yet.</p>
                                        ) : (
                                            phoneSliderImages.map((slide, index) => (
                                                <div key={`${slide.key}-${index}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                                                    <div className="relative h-16 w-24 overflow-hidden rounded-lg">
                                                        <img src={slide.url} alt={`Phone slide ${index + 1}`} className="h-full w-full object-cover" />
                                                    </div>
                                                    <div className="min-w-0 flex-1 text-sm text-slate-600">
                                                        <p className="truncate font-medium text-slate-800">Phone slide {index + 1}</p>
                                                        <p className="truncate text-xs text-slate-500">{slide.key}</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeSliderImage('phone', index)}
                                                        className="hidden items-center justify-center rounded-full bg-rose-600 px-3 py-1.5 text-[10px] font-semibold text-white shadow-md transition group-hover:flex"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>
                    ) : null}

                    {activeView === 'categories' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4">
                                <p className="text-sm font-medium text-slate-500">Products</p>
                                <h2 className="text-2xl font-semibold text-slate-900">Categories</h2>
                            </div>

                            <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="text-base font-semibold text-slate-900">Add Category</h3>
                                    <div className="mt-3 space-y-3">
                                        <input
                                            type="text"
                                            value={newCategory}
                                            onChange={(event) => setNewCategory(event.target.value)}
                                            placeholder="Enter a category"
                                            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm"
                                        />
                                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center shadow-sm">
                                            <input
                                                id="category-image-upload"
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(event) => handleCategoryImageSelect(event, false)}
                                                disabled={categoryImageLoading}
                                            />
                                            <label
                                                htmlFor="category-image-upload"
                                                className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 ${categoryImageLoading ? 'cursor-not-allowed opacity-50' : ''}`}
                                            >
                                                {categoryImageLoading ? (
                                                    <>
                                                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                        </svg>
                                                        Uploading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                        </svg>
                                                        {newCategoryImage ? 'Change category image' : 'Upload category image'}
                                                    </>
                                                )}
                                            </label>
                                            <p className="mt-3 text-sm text-slate-500">PNG, JPG, WebP, GIF (max 5MB).</p>
                                            {categoryImageError ? <p className="mt-2 text-sm text-rose-600">{categoryImageError}</p> : null}
                                        </div>
                                        {newCategoryImage ? (
                                            <div className="mt-5 relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 p-3 shadow-sm w-[150px]">
                                                <img src={newCategoryImage.url} alt="New category" className="h-24 w-full rounded-xl object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => setNewCategoryImage(null)}
                                                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white shadow transition hover:bg-red-600"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ) : null}
                                        <div className="mt-3 flex">
                                            <button type="button" onClick={handleAddCategory} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                                Add Category
                                            </button>
                                        </div>
                                        
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="text-base font-semibold text-slate-900">Edit Category</h3>
                                    <div className="mt-3 space-y-3">
                                        <select
                                            value={renameCategoryFrom}
                                            onChange={(event) => setRenameCategoryFrom(event.target.value)}
                                            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm"
                                        >
                                            <option value="">Select category</option>
                                            {categories.map((category) => (
                                                <option key={category._id ?? category.name} value={category.name}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            value={renameCategoryTo}
                                            onChange={(event) => setRenameCategoryTo(event.target.value)}
                                            placeholder="New category name (leave blank to keep current)"
                                            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm"
                                        />
                                        <div className="space-y-3">
                                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center shadow-sm">
                                                <input
                                                    id="edit-category-image-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(event) => handleCategoryImageSelect(event, true)}
                                                    disabled={categoryImageLoading}
                                                />
                                                <label
                                                    htmlFor="edit-category-image-upload"
                                                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 ${categoryImageLoading ? 'cursor-not-allowed opacity-50' : ''}`}
                                                >
                                                    {categoryImageLoading ? (
                                                        <>
                                                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                            </svg>
                                                            Uploading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                            </svg>
                                                            {editCategoryImage ? 'Change category image' : 'Upload new category image'}
                                                        </>
                                                    )}
                                                </label>
                                                <p className="mt-3 text-sm text-slate-500">PNG, JPG, WebP, GIF (max 5MB).</p>
                                            </div>
                                            {selectedCategoryImageUrl ? (
                                                <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-white p-3">
                                                    <img
                                                        src={selectedCategoryImageUrl}
                                                        alt={selectedCategory?.name ?? 'Category image'}
                                                        className="h-12 w-12 rounded-lg object-cover"
                                                    />
                                                    <div className="flex-1 text-sm text-slate-700">
                                                        <p>{selectedCategory?.name} image</p>
                                                        <button type="button" onClick={handleDeleteCategoryImage} className="mt-1 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
                                                            Remove image
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : null}
                                            {editCategoryImage ? (
                                                <div className="relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 p-3 shadow-sm">
                                                    <img src={editCategoryImage.url} alt="New category" className="h-24 w-full rounded-xl object-cover" />
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditCategoryImage(null)}
                                                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white shadow transition hover:bg-red-600"
                                                    >
                                                        ×
                                                    </button>
                                                    <div className="mt-3 text-sm text-slate-700">New image selected for update</div>
                                                </div>
                                            ) : null}
                                        </div>
                                        <button type="button" onClick={handleRenameCategory} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                            Update Category
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                                {categories.map((category) => (
                                    <div key={category._id?.toString() ?? category.name} className="group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 transition hover:border-slate-300 relative">
                                        <div className="flex items-center gap-3">
                                            {getCategoryImageUrl(category) ? (
                                                <img
                                                    src={getCategoryImageUrl(category)}
                                                    alt={category.name}
                                                    className="h-12 w-12 rounded-lg object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-200 text-slate-500">No image</div>
                                            )}
                                            <div className="flex-1">
                                                <p className="font-semibold text-slate-900">{category.name}</p>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCategory(category.name)}
                                                className="opacity-0 transition-opacity duration-200 hover:bg-rose-700 group-hover:opacity-100 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white absolute top-2 right-2"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {activeView === 'delivery-cost' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4">
                                <p className="text-sm font-medium text-slate-500">Shipping Settings</p>
                                <h2 className="text-2xl font-semibold text-slate-900">Delivery Cost</h2>
                            </div>

                            <div className="space-y-4">
                                {deliveryCostNotice ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{deliveryCostNotice}</div> : null}
                                {deliveryCostError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{deliveryCostError}</div> : null}
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <label className="mb-2 block text-sm font-medium text-slate-700">Inside Dhaka</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={deliveryCostInsideDhaka}
                                            onChange={(event) => setDeliveryCostInsideDhaka(event.target.value)}
                                            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <label className="mb-2 block text-sm font-medium text-slate-700">Outside Dhaka</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={deliveryCostOutsideDhaka}
                                            onChange={(event) => setDeliveryCostOutsideDhaka(event.target.value)}
                                            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={saveDeliveryCost}
                                        disabled={deliveryCostSaving}
                                        className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {deliveryCostSaving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                    {deliveryCostLoading ? <span className="text-sm text-slate-500">Loading current delivery costs…</span> : null}
                                </div>
                            </div>
                        </section>
                    ) : null}

                    {activeView === 'orders' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Orders</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">All Orders</h2>
                                </div>
                                <div>
                                    <button type="button" onClick={() => { void fetchOrders(); }} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                        Refresh
                                    </button>
                                </div>
                            </div>

                            {orderNotice ? <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{orderNotice}</div> : null}
                            {orderError ? <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{orderError}</div> : null}

                            {ordersLoading ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 flex justify-center items-center gap-2">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>Loading orders...</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                                        <thead>
                                            <tr className="text-slate-500">
                                                <th className="px-3 py-2">Order ID</th>
                                                <th className="px-3 py-2">Customer</th>
                                                <th className="px-3 py-2">Phone</th>
                                                <th className="px-3 py-2">Items</th>
                                                <th className="px-3 py-2">Qty</th>
                                                <th className="px-3 py-2">Total</th>
                                                <th className="px-3 py-2">Status</th>
                                                <th className="px-3 py-2">Created</th>
                                                <th className="px-3 py-2">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {orders.map((order, index) => (
                                                <tr key={order._id} className="rounded-2xl bg-slate-50">
                                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">{order.orderNumber ?? formatOrderId(index)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.fullName}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.phone}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.length : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.reduce((total: number, item: any) => total + (item.quantity || 0), 0) : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">BDT {order.totals?.total?.toFixed?.(2) ?? '0.00'}</td>
                                                    <td className="px-3 py-3 text-slate-600 capitalize">{order.status}</td>
                                                    <td className="px-3 py-3 text-slate-600">{new Date(order.createdAt).toLocaleString()}</td>
                                                    <td className="rounded-r-2xl px-3 py-3 flex gap-2">
                                                        <button type="button" onClick={() => {
                                                            setSelectedOrder(order);
                                                            setOrderEditForm({ fullName: order.customer?.fullName || '', phone: order.customer?.phone || '', address: order.customer?.address || '', status: order.status || 'Pending' });
                                                            setOrderError('');
                                                            setOrderNotice('');
                                                        }} className="rounded-full bg-slate-900 px-3 py-2 text-xs font-semibold text-white">Edit</button>
                                                        <button type="button" onClick={() => setInvoiceOrder(order)} className="rounded-full bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Invoice</button>
                                                        <button type="button" onClick={async () => {
                                                            if (!confirm('Delete this order?')) return;
                                                            try {
                                                                const res = await fetch(`/api/orders?id=${order._id}`, { method: 'DELETE' });
                                                                if (!res.ok) {
                                                                    const err = await res.json().catch(() => ({}));
                                                                    throw new Error(err.error || 'Failed to delete order');
                                                                }
                                                                setOrders((cur) => cur.filter(o => o._id !== order._id));
                                                                setOrderNotice('Order deleted');
                                                            } catch (e: any) {
                                                                console.error('Delete order error:', e);
                                                                setOrderError(e?.message || 'Unable to delete order');
                                                            }
                                                        }} className="rounded-full bg-rose-600 px-3 py-2 text-xs font-semibold text-white">Delete</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Edit modal */}
                            {selectedOrder ? (
                                <div className="fixed left-0 top-0 z-50 flex h-full w-full items-center justify-center overflow-auto bg-black/40 p-6">
                                    <div className="max-w-2xl rounded-2xl bg-white p-6 shadow-lg">
                                        <div className="grid gap-3">
                                            <label className="text-sm text-slate-700">
                                                <span className="mb-1 block">Status</span>
                                                <select value={orderEditForm.status} onChange={(e) => setOrderEditForm(prev => ({ ...prev, status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                                                    <option value="pending">Pending</option>
                                                    <option value="processing">Processing</option>
                                                    <option value="completed">Completed</option>
                                                    <option value="cancelled">Cancelled</option>
                                                </select>
                                            </label>

                                            <div className="flex items-center gap-3">
                                                <button type="button" onClick={async () => {
                                                    // save status only
                                                    try {
                                                        setOrderSaving(true);
                                                        const res = await fetch(`/api/orders?id=${selectedOrder._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: orderEditForm.status }) });
                                                        const data = await res.json();
                                                        if (!res.ok) throw new Error(data?.error || 'Failed to save order');
                                                        const nextStatus = String(data.order.status ?? '').toLowerCase();
                                                        setOrders((cur) => cur.filter((o) => {
                                                            if (o._id !== data.order._id) return true;
                                                            return !['completed', 'cancelled', 'cancellted'].includes(nextStatus);
                                                        }));
                                                        setCompletedOrders((cur) => {
                                                            const next = cur.some((o) => o._id === data.order._id)
                                                                ? cur.map((o) => o._id === data.order._id ? data.order : o)
                                                                : [...cur, data.order];
                                                            return nextStatus === 'completed' ? next : cur.filter((o) => o._id !== data.order._id);
                                                        });
                                                        setCancelledOrders((cur) => {
                                                            const next = cur.some((o) => o._id === data.order._id)
                                                                ? cur.map((o) => o._id === data.order._id ? data.order : o)
                                                                : [...cur, data.order];
                                                            return nextStatus === 'cancelled' || nextStatus === 'cancellted' ? next : cur.filter((o) => o._id !== data.order._id);
                                                        });
                                                        setOrderNotice('Order updated');
                                                        setSelectedOrder(null);
                                                    } catch (e: any) {
                                                        console.error('Save order error:', e);
                                                        setOrderError(e?.message || 'Unable to save order');
                                                    } finally { setOrderSaving(false); }
                                                }} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save</button>
                                                <button type="button" onClick={() => setSelectedOrder(null)} className="rounded-full border px-4 py-2 text-sm">Cancel</button>
                                            </div>

                                            {orderSaving ? <p className="text-sm text-slate-500">Saving...</p> : null}
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                        </section>
                    ) : null}

                    {activeView === 'cancelled' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Orders</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">Cancelled Orders</h2>
                                </div>
                                <button type="button" onClick={() => { void fetchCancelledOrders(); }} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                    Refresh
                                </button>
                            </div>

                            {cancelledOrdersLoading ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 flex justify-center items-center gap-2"><svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>Loading cancelled orders...</div>
                            ) : cancelledOrders.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No cancelled orders yet.</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                                        <thead>
                                            <tr className="text-slate-500">
                                                <th className="px-3 py-2">Order ID</th>
                                                <th className="px-3 py-2">Customer</th>
                                                <th className="px-3 py-2">Phone</th>
                                                <th className="px-3 py-2">Items</th>
                                                <th className="px-3 py-2">Qty</th>
                                                <th className="px-3 py-2">Total</th>
                                                <th className="px-3 py-2">Status</th>
                                                <th className="px-3 py-2">Created</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {cancelledOrders.map((order, index) => (
                                                <tr key={order._id} className="rounded-2xl bg-slate-50">
                                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">{order.orderNumber ?? formatOrderId(index)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.fullName}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.phone}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.length : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.reduce((total: number, item: any) => total + (item.quantity || 0), 0) : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">BDT {order.totals?.total?.toFixed?.(2) ?? '0.00'}</td>
                                                    <td className="px-3 py-3 text-slate-600 capitalize">{order.status}</td>
                                                    <td className="rounded-r-2xl px-3 py-3 text-slate-600">{new Date(order.createdAt).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ) : null}

                    {activeView === 'completed' ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Orders</p>
                                    <h2 className="text-2xl font-semibold text-slate-900">Completed Orders</h2>
                                </div>
                                <button type="button" onClick={() => { void fetchCompletedOrders(); }} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                    Refresh
                                </button>
                            </div>

                            {completedOrdersLoading ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 flex justify-center items-center gap-2"><svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>Loading completed orders...</div>
                            ) : completedOrders.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No completed orders yet.</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                                        <thead>
                                            <tr className="text-slate-500">
                                                <th className="px-3 py-2">Order ID</th>
                                                <th className="px-3 py-2">Customer</th>
                                                <th className="px-3 py-2">Phone</th>
                                                <th className="px-3 py-2">Items</th>
                                                <th className="px-3 py-2">Qty</th>
                                                <th className="px-3 py-2">Total</th>
                                                <th className="px-3 py-2">Status</th>
                                                <th className="px-3 py-2">Created</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {completedOrders.map((order, index) => (
                                                <tr key={order._id} className="rounded-2xl bg-slate-50">
                                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">{order.orderNumber ?? formatOrderId(index)}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.fullName}</td>
                                                    <td className="px-3 py-3 text-slate-600">{order.customer?.phone}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.length : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.reduce((total: number, item: any) => total + (item.quantity || 0), 0) : 0}</td>
                                                    <td className="px-3 py-3 text-slate-600">BDT {order.totals?.total?.toFixed?.(2) ?? '0.00'}</td>
                                                    <td className="px-3 py-3 text-slate-600 capitalize">{order.status}</td>
                                                    <td className="rounded-r-2xl px-3 py-3 text-slate-600">{new Date(order.createdAt).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ) : null}

                    {activeView === 'recycle' ? (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500">Recycle Bin</p>
                <h2 className="text-2xl font-semibold text-slate-900">Deleted Orders</h2>
                <p className="text-sm text-slate-500 mt-1">
                    Orders are automatically permanently deleted after 30 days
                </p>
            </div>
            <button 
                type="button" 
                onClick={() => { void fetchDeletedOrders(); }} 
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
                Refresh
            </button>
        </div>

        {deletedOrdersLoading ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                <div className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Loading deleted orders...
                </div>
            </div>
        ) : deletedOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-16 text-center">
                <p className="text-5xl mb-4">🗑️</p>
                <p className="text-lg font-medium text-slate-700">Not found deleted order</p>
                <p className="text-sm text-slate-500 mt-1">No orders have been deleted yet.</p>
                <p className="text-xs text-slate-400 mt-2">Deleted orders will appear here and be automatically removed after 30 days.</p>
            </div>
        ) : (
            <div className="overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                    <thead>
                        <tr className="text-slate-500">
                            <th className="px-3 py-2">Order ID</th>
                            <th className="px-3 py-2">Customer</th>
                            <th className="px-3 py-2">Phone</th>
                            <th className="px-3 py-2">Items</th>
                            <th className="px-3 py-2">Qty</th>
                            <th className="px-3 py-2">Total</th>
                            <th className="px-3 py-2">Deleted</th>
                            <th className="px-3 py-2">Days Left</th>
                            <th className="px-3 py-2">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {deletedOrders.map((order, index) => {
                            const deletedAt = new Date(order.deletedAt);
                            const now = new Date();
                            const daysSinceDeleted = Math.floor((now.getTime() - deletedAt.getTime()) / (1000 * 60 * 60 * 24));
                            const daysLeft = Math.max(0, 30 - daysSinceDeleted);
                            
                            let statusColor = 'bg-emerald-100 text-emerald-700';
                            if (daysLeft <= 5) statusColor = 'bg-red-100 text-red-700';
                            else if (daysLeft <= 10) statusColor = 'bg-amber-100 text-amber-700';

                            return (
                                <tr key={order._id} className="rounded-2xl bg-slate-50 hover:bg-slate-100 transition">
                                    <td className="rounded-l-2xl px-3 py-3 font-semibold text-slate-900">
                                        {order.orderNumber ?? `Order ${index + 1}`}
                                    </td>
                                    <td className="px-3 py-3 text-slate-600">{order.customer?.fullName}</td>
                                    <td className="px-3 py-3 text-slate-600">{order.customer?.phone}</td>
                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.length : 0}</td>
                                    <td className="px-3 py-3 text-slate-600">{Array.isArray(order.items) ? order.items.reduce((total: number, item: any) => total + (item.quantity || 0), 0) : 0}</td>
                                    <td className="px-3 py-3 text-slate-600 font-medium">BDT {order.totals?.total?.toFixed?.(2) ?? '0.00'}</td>
                                    <td className="px-3 py-3 text-slate-600 text-xs">{new Date(order.deletedAt).toLocaleString()}</td>
                                    <td className="px-3 py-3">
                                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}>
                                            {daysLeft} day{daysLeft !== 1 ? 's' : ''}
                                        </span>
                                    </td>
                                    <td className="rounded-r-2xl px-3 py-3 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                if (!confirm('Restore this order? It will return to active orders.')) return;
                                                try {
                                                    const res = await fetch(`/api/orders?id=${order._id}`, {
                                                        method: 'PUT',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({ action: 'restore' })
                                                    });
                                                    const data = await res.json();
                                                    if (!res.ok) throw new Error(data?.error || 'Failed to restore order');
                                                    
                                                    setDeletedOrders((cur) => cur.filter(o => o._id !== order._id));
                                                    await fetchOrders(); // Refresh active orders
                                                    setOrderNotice('Order restored successfully!');
                                                } catch (e: any) {
                                                    console.error('Restore error:', e);
                                                    setOrderError(e?.message || 'Unable to restore order');
                                                }
                                            }}
                                            className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                                        >
                                            🔄 Restore
                                        </button>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                if (!confirm('⚠️ Permanently delete this order? This action CANNOT be undone!')) return;
                                                try {
                                                    const res = await fetch(`/api/orders?id=${order._id}&permanent=true`, {
                                                        method: 'DELETE'
                                                    });
                                                    const data = await res.json();
                                                    if (!res.ok) throw new Error(data?.error || 'Failed to delete order');
                                                    
                                                    setDeletedOrders((cur) => cur.filter(o => o._id !== order._id));
                                                    setOrderNotice('Order permanently deleted.');
                                                } catch (e: any) {
                                                    console.error('Permanent delete error:', e);
                                                    setOrderError(e?.message || 'Unable to permanently delete order');
                                                }
                                            }}
                                            className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition"
                                        >
                                            🗑️ Permanently Delete
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        )}
    </section>
) : null}

                    {activeView === 'admin-update' ? (                        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4">
                                <p className="text-sm font-medium text-slate-500">Admin</p>
                                <h2 className="text-2xl font-semibold text-slate-900">Update Admin</h2>
                            </div>

                            <form onSubmit={handleAdminUpdate} className="max-w-md space-y-4">
                                <label className="block text-sm text-slate-700">
                                    <span className="mb-1.5 block font-medium">Username</span>
                                    <input
                                        type="text"
                                        value={adminUsername}
                                        onChange={(event) => setAdminUsername(event.target.value)}
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
                                    />
                                </label>

                                <label className="block text-sm text-slate-700">
                                    <span className="mb-1.5 block font-medium">Password</span>
                                    <input
                                        type="password"
                                        value={adminPassword}
                                        onChange={(event) => setAdminPassword(event.target.value)}
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
                                    />
                                </label>

                                {adminNotice ? <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{adminNotice}</div> : null}

                                <button type="submit" disabled={adminSaving} className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
                                    {adminSaving ? 'Saving...' : 'Update Admin'}
                                </button>
                            </form>
                        </section>
                    ) : null}
                </main>
            </div>

            {invoiceOrder ? (
                <div className="fixed left-0 top-0 z-50 flex h-full w-full items-center justify-center overflow-auto bg-black/40 p-6">
                    <div className="max-w-4xl w-full overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">Invoice</p>
                                <h3 className="text-2xl font-semibold text-slate-900">Order Invoice</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={handleDownloadInvoice} disabled={isDownloadingInvoice} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-50 disabled:opacity-60">
                                    {isDownloadingInvoice ? 'Downloading...' : 'Download Invoice'}
                                </button>
                                <button type="button" onClick={() => setInvoiceOrder(null)} className="rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700">Close</button>
                            </div>
                        </div>

                        <div className="printable-invoice rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                            <div className="invoice-inner">
                                <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between invoice-head">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Invoice</p>
                                        <h2 className="text-3xl font-semibold text-slate-900">Order Confirmed</h2>
                                    </div>
                                    <div className="inline-flex rounded-3xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white invoice-number">
                                        {invoiceOrder.orderNumber || 'Invoice Number Pending'}
                                    </div>
                                </div>

                                <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between invoice-details">
                                    <div className="space-y-4 lg:max-w-[60%] customer-details">
                                        <div>
                                            <p className="customer text-sm font-semibold text-slate-700">Customer</p>
                                            <p className="text-base text-slate-500">Name: {invoiceOrder.customer?.fullName}</p>
                                            <p className="text-sm text-slate-500">Phone: {invoiceOrder.customer?.phone}</p>
                                            <p className="text-sm text-slate-500">Email: {invoiceOrder.customer?.email}</p>
                                            <p className="text-sm text-slate-500">Address: {invoiceOrder.customer?.address}</p>
                                            <p className="location pt-2 text-sm font-semibold text-slate-700">Location</p>
                                            <p className="text-sm text-slate-500">Division: {invoiceOrder.customer?.division?.name ?? invoiceOrder.customer?.division?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">District: {invoiceOrder.customer?.district?.name ?? invoiceOrder.customer?.district?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">Upazila: {invoiceOrder.customer?.upazila?.name ?? invoiceOrder.customer?.upazila?.bn_name ?? 'N/A'}</p>
                                            <p className="text-sm text-slate-500">Address: {invoiceOrder.customer?.address ?? invoiceOrder.customer?.address ?? 'N/A'}</p>
                                        </div>
                                        <div>
                                            <p className="payment-method text-sm font-semibold text-slate-700">Payment Method</p>
                                            <p className="text-base text-slate-900">{invoiceOrder.paymentMethod || 'Cash on Delivery'}</p>
                                        </div>
                                        {invoiceOrder.paymentMethod && invoiceOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <div>
                                                <p className="payment-details text-sm font-semibold text-slate-700">Payment Details</p>
                                                <p className="text-sm text-slate-500">Number: {invoiceOrder.paymentDetails?.number || 'N/A'}</p>
                                                <p className="text-sm text-slate-500">Transaction ID: {invoiceOrder.paymentDetails?.transactionId || 'N/A'}</p>
                                            </div>
                                        ) : null}
                                        {invoiceOrder.paymentMethod && invoiceOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <p className="text-base text-slate-900"><span className="b-n-charge font-semibold text-slate-700">{invoiceOrder.paymentMethod === 'bKash' ? 'bKash Charge' : 'Nagad Charge'}:</span> BDT {((invoiceOrder.totals?.paymentCharge != null ? invoiceOrder.totals.paymentCharge : ((invoiceOrder.paymentMethod === 'bKash' || invoiceOrder.paymentMethod === 'Nagad') ? Number(((invoiceOrder.totals?.subtotal ?? 0) * 0.015).toFixed(2)) : 0))).toFixed(2)}</p>
                                        ) : null}
                                        <div>
                                            <p className="order-date text-sm font-semibold text-slate-700">Order Date</p>
                                            <p className="text-base text-slate-900">{new Date(invoiceOrder.createdAt).toLocaleString()}</p>
                                        </div>
                                    </div>

                                    <div className="min-w-[240px] rounded-3xl bg-slate-50 p-5 status-card">
                                        <p className="text-base text-slate-900"><span className="status font-semibold text-slate-700">Status:</span> {invoiceOrder.status}</p>
                                        <p className="mt-3 text-base text-slate-900"><span className="delivery-cost font-semibold text-slate-700">Delivery Cost:</span> BDT {invoiceOrder.totals?.shipping?.toFixed?.(2) ?? '0.00'}</p>
                                        {invoiceOrder.paymentMethod && invoiceOrder.paymentMethod !== 'Cash on Delivery' ? (
                                            <p className="mt-2 text-base text-slate-900"><span className="b-n-charge font-semibold text-slate-700">{invoiceOrder.paymentMethod === 'bKash' ? 'bKash Charge:' : 'Nagad Charge:'}</span> BDT {((invoiceOrder.totals?.paymentCharge != null ? invoiceOrder.totals.paymentCharge : ((invoiceOrder.paymentMethod === 'bKash' || invoiceOrder.paymentMethod === 'Nagad') ? Number(((invoiceOrder.totals?.subtotal ?? 0) * 0.015).toFixed(2)) : 0))).toFixed(2)}</p>
                                        ) : null}
                                        <p className="total-paid-container mt-4 text-2xl font-semibold text-slate-900"><span className="total-paid text-sm font-semibold text-slate-700">Total Paid:</span> <span className="total-paid-ammount"> BDT {invoiceOrder.totals?.total?.toFixed?.(2) ?? '0.00'}</span></p>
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
                                                <td className="px-4 py-4 text-slate-900">{invoiceOrder.orderNumber || invoiceOrder._id || 'N/A'}</td>
                                                <td className="px-4 py-4 text-slate-600">
                                                    {Array.isArray(invoiceOrder.items) && invoiceOrder.items.length > 0
                                                        ? invoiceOrder.items.map((item: any) => item?.name || 'Unnamed item').join(', ')
                                                        : 'No items'}
                                                </td>
                                                <td className="px-4 py-4 text-slate-600">{invoiceOrder.customer?.phone || 'N/A'}</td>
                                                <td className="px-4 py-4 text-slate-600">
                                                    {Array.isArray(invoiceOrder.items)
                                                        ? invoiceOrder.items.reduce((sum: number, item: any) => sum + Number(item?.quantity ?? 0), 0)
                                                        : 0}
                                                </td>
                                                <td className="px-4 py-4 text-slate-600">BDT {Number(invoiceOrder.totals?.shipping ?? 0).toFixed(2)}</td>
                                                <td className="px-4 py-4 text-slate-900">BDT {Number(invoiceOrder.totals?.total ?? 0).toFixed(2)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between invoice-actions-wrap">
                                    <p className="text-sm font-medium text-black">Thank you for your order from AS Enterprise.</p>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            ) : null}

            {selectedProduct ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    {isLocalShopProductEdit ? 'Edit Local Shop Product' : 'Edit Product'}
                                </p>
                                <h3 className="text-2xl font-semibold text-slate-900">{selectedProduct.name}</h3>
                            </div>
                            <button type="button" onClick={closeEditModal} className="rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700">
                                Close
                            </button>
                        </div>

                        <form onSubmit={handleSaveProduct} className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <label className="text-sm text-slate-700 md:col-span-2">
                                    <span className="mb-1 block font-medium">Name</span>
                                    <input type="text" value={editForm.name} onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                                </label>
                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block font-medium">Category</span>
                                    <select value={editForm.category} onChange={(event) => setEditForm((prev) => ({ ...prev, category: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3">
                                        <option value="">Select category</option>
                                        {categories.map((cat) => (
                                            <option key={cat._id ?? cat.name} value={cat.name}>{cat.name}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block font-medium">Stock</span>
                                    <input type="number" value={editForm.stock} onChange={(event) => setEditForm((prev) => ({ ...prev, stock: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                                </label>
                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block font-medium">Regular Price</span>
                                    <input type="number" value={editForm.regularPrice} onChange={(event) => setEditForm((prev) => ({ ...prev, regularPrice: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                                </label>
                                <label className="text-sm text-slate-700">
                                    <span className="mb-1 block font-medium">Sale Price</span>
                                    <input type="number" value={editForm.salePrice} onChange={(event) => setEditForm((prev) => ({ ...prev, salePrice: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                                </label>

                                {isLocalShopProductEdit ? (
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Discount Percentage</span>
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={editForm.discountPercentage}
                                            onChange={(event) => setEditForm((prev) => ({ ...prev, discountPercentage: event.target.value }))}
                                            className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3"
                                            placeholder="0"
                                        />
                                        {editForm.discountPercentage.trim() ? (
                                            <span className="mt-1 block font-medium text-slate-700" aria-live="polite">
                                                {editDiscountPrice === null
                                                    ? 'Enter a regular price and a discount from 0 to 100%.'
                                                    : `Discount price: BDT ${editDiscountPrice.toFixed(2)}`}
                                            </span>
                                        ) : null}
                                    </label>
                                ) : (
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Offer Time</span>
                                        <input
                                            type="datetime-local"
                                            value={editForm.offerTime}
                                            onChange={(event) => setEditForm((prev) => ({ ...prev, offerTime: event.target.value }))}
                                            className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3"
                                        />
                                    </label>
                                )}

                                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                    <input type="checkbox" checked={editForm.featured} onChange={(event) => setEditForm((prev) => ({ ...prev, featured: event.target.checked }))} />
                                    Featured Product
                                </label>
                                <div className="md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Description</span>
                                        <div style={quillThemeStyles} className="rounded-2xl border border-slate-300 bg-white">
                                            <ReactQuill value={editForm.description} onChange={(val) => setEditForm((prev) => ({ ...prev, description: val }))} modules={quillModules} formats={quillFormats} theme="snow" />
                                        </div>
                                    </label>
                                </div>

                                {!isLocalShopProductEdit ? (
                                    <>
                                <div className="md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Product Features</span>
                                        <div style={quillThemeStyles} className="rounded-2xl border border-slate-300 bg-white">
                                            <ReactQuill value={editForm.features} onChange={(val) => setEditForm((prev) => ({ ...prev, features: val }))} modules={quillModules} formats={quillFormats} theme="snow" />
                                        </div>
                                    </label>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Problem vs Solution Title</span>
                                        <input type="text" value={editForm.problemTitle} onChange={(e) => setEditForm((prev) => ({ ...prev, problemTitle: e.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3" />
                                    </label>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Problem</span>
                                        <div style={quillThemeStyles} className="rounded-2xl border border-slate-300 bg-white">
                                            <ReactQuill value={editForm.problem} onChange={(val) => setEditForm((prev) => ({ ...prev, problem: val }))} modules={quillModules} formats={quillFormats} theme="snow" />
                                        </div>
                                    </label>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-sm text-slate-700">
                                        <span className="mb-1 block font-medium">Solution</span>
                                        <div style={quillThemeStyles} className="rounded-2xl border border-slate-300 bg-white">
                                            <ReactQuill value={editForm.solution} onChange={(val) => setEditForm((prev) => ({ ...prev, solution: val }))} modules={quillModules} formats={quillFormats} theme="snow" />
                                        </div>
                                    </label>
                                </div>
                                    </>
                                ) : null}

                                {/* Images / Videos upload for edit modal */}
                                <div className="md:col-span-2">
                                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 flex flex-col items-center justify-center text-center">
                                        <input
                                            ref={editFileInputRef}
                                            type="file"
                                            accept="image/*,video/*"
                                            multiple
                                            onChange={async (e) => await editUploadFile(e)}
                                            disabled={editUploading}
                                            className="hidden"
                                            id="edit-file-upload"
                                        />
                                        <label
                                            htmlFor="edit-file-upload"
                                            className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-slate-700 ${
                                                editUploading ? 'cursor-not-allowed opacity-50' : ''
                                            }`}
                                        >
                                            {editUploading ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                    Uploading...
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                    </svg>
                                                    Upload Images & Videos
                                                </>
                                            )}
                                        </label>
                                        <p className="mt-3 text-sm text-slate-500">PNG, JPG, WebP, GIF (max 5MB) | MP4 (max 50MB)</p>
                                    </div>

                                    {/* Uploaded Images Preview */}
                                    {editForm.images.length > 0 && (
                                        <div className="mt-5">
                                            <h4 className="mb-2 text-sm font-semibold text-slate-700">Images ({editForm.images.length})</h4>
                                            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                                                {editForm.images.map((url, index) => (
                                                    <div key={index} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                                        <Image src={url} alt={`Product image ${index + 1}`} width={200} height={200} className="h-34 w-full object-cover" />
                                                        <button type="button" onClick={() => editRemoveImage(index)} className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100">×</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Uploaded Videos Preview */}
                                    {editForm.videos.length > 0 && (
                                        <div className="mt-5">
                                            <h4 className="mb-2 text-sm font-semibold text-slate-700">Videos ({editForm.videos.length})</h4>
                                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                                {editForm.videos.map((url, index) => (
                                                    <div key={index} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                                        <video src={url} controls className="h-40 w-full object-cover" />
                                                        <button type="button" onClick={() => editRemoveVideo(index)} className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100">×</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
                            {notice ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div> : null}

                            <div className="flex justify-end gap-3">
                                <button type="button" onClick={closeEditModal} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-slate-700">
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
