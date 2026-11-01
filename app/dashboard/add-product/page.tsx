// app/dashboard/add-product/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { isImgBBFileKey } from '@/lib/media';
import 'react-quill-new/dist/quill.snow.css';

const PENDING_MEDIA_STORAGE_KEY = 'pending-product-media-keys';

const readPendingMediaKeys = (): { imageKeys: string[]; videoKeys: string[] } => {
    if (typeof window === 'undefined') {
        return { imageKeys: [], videoKeys: [] };
    }

    try {
        const storedMedia = window.sessionStorage.getItem(PENDING_MEDIA_STORAGE_KEY);
        if (!storedMedia) {
            return { imageKeys: [], videoKeys: [] };
        }

        const parsedMedia = JSON.parse(storedMedia) as Partial<{ imageKeys: string[]; videoKeys: string[] }>;
        return {
            imageKeys: Array.isArray(parsedMedia.imageKeys) ? parsedMedia.imageKeys : [],
            videoKeys: Array.isArray(parsedMedia.videoKeys) ? parsedMedia.videoKeys : []
        };
    } catch (error) {
        console.error('Failed to parse pending media keys:', error);
        return { imageKeys: [], videoKeys: [] };
    }
};

const persistPendingMediaKeys = (imageKeys: string[], videoKeys: string[]) => {
    if (typeof window === 'undefined') {
        return;
    }

    const pendingMedia = { imageKeys, videoKeys };
    if (pendingMedia.imageKeys.length === 0 && pendingMedia.videoKeys.length === 0) {
        window.sessionStorage.removeItem(PENDING_MEDIA_STORAGE_KEY);
        return;
    }

    window.sessionStorage.setItem(PENDING_MEDIA_STORAGE_KEY, JSON.stringify(pendingMedia));
};

const clearPendingMediaKeys = () => {
    if (typeof window === 'undefined') {
        return;
    }

    window.sessionStorage.removeItem(PENDING_MEDIA_STORAGE_KEY);
};

const deleteMediaKeysFromStorage = async (fileNames: string[]) => {
    const deletableFileNames = fileNames.filter((fileName) => !isImgBBFileKey(fileName));
    if (deletableFileNames.length === 0) {
        return;
    }

    await Promise.all(
        deletableFileNames.map(async (fileName) => {
            const response = await fetch('/api/upload', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ fileName }),
                keepalive: true,
            });

            if (!response.ok) {
                throw new Error('Failed to delete uploaded media');
            }
        })
    );
};

const quillThemeStyles = {
    '--ql-editor-min-height': '140px',
} as React.CSSProperties;

const ReactQuill = dynamic(() => import('react-quill-new').then((mod) => mod.default), {
    ssr: false,
    loading: () => <div className="min-h-[240px] rounded-lg border border-dashed border-gray-300 bg-slate-50" />,
});

interface ProductFormData {
    name: string;
    description: string;
    features: string;
    problemTitle: string;
    problem: string;
    solution: string;
    salePrice: string;
    regularPrice: string;
    discountPercentage: string;
    category: string;
    stock: string;
    offerTime: string;
    images: string[];
    imageKeys: string[];
    videos: string[];
    videoKeys: string[];
    featured: boolean;
}

type FormField = 'name' | 'category' | 'images' | 'salePrice' | 'regularPrice' | 'stock';
type ValidationErrors = Partial<Record<FormField, string>>;

export default function AddProductPage({
    onCreated,
    isShopProduct = false,
}: {
    onCreated?: () => void;
    isShopProduct?: boolean;
}) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [submitError, setSubmitError] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [categories, setCategories] = useState<string[]>([]);

    useEffect(() => {
        const pendingMedia = readPendingMediaKeys();
        const pendingKeys = [...pendingMedia.imageKeys, ...pendingMedia.videoKeys];

        if (pendingKeys.length > 0) {
            void deleteMediaKeysFromStorage(pendingKeys).finally(() => {
                clearPendingMediaKeys();
            });
        }

        const handleBeforeUnload = () => {
            const activeMedia = readPendingMediaKeys();
            const activeKeys = [...activeMedia.imageKeys, ...activeMedia.videoKeys];

            if (activeKeys.length === 0) {
                return;
            }

            void Promise.allSettled(
                activeKeys.filter((fileName) => !isImgBBFileKey(fileName)).map((fileName) =>
                    fetch('/api/upload', {
                        method: 'DELETE',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ fileName }),
                        keepalive: true,
                    })
                )
            );
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            if (!res.ok) {
                console.warn('Failed to load categories:', data?.error || res.statusText);
                setCategories([]);
                return;
            }
            setCategories(Array.isArray(data.categories) ? data.categories.map((c: any) => c.name) : []);
        } catch (err) {
            console.error('Fetch categories error:', err);
            setCategories([]);
        }
    };

    useEffect(() => {
        void fetchCategories();
    }, []);

    const [formData, setFormData] = useState<ProductFormData>({
        name: '',
        description: '',
        features: '',
        problemTitle: '',
        problem: '',
        solution: '',
        salePrice: '',
        regularPrice: '',
        discountPercentage: '',
        category: '',
        stock: '',
        offerTime: '',
        images: [],
        imageKeys: [],
        videos: [],
        videoKeys: [],
        featured: false,
    });
    const discountPercentage = Number(formData.discountPercentage);
    const regularPrice = Number(formData.regularPrice);
    const discountPrice =
        formData.discountPercentage.trim() &&
        formData.regularPrice.trim() &&
        Number.isFinite(discountPercentage) &&
        discountPercentage >= 0 &&
        discountPercentage <= 100 &&
        Number.isFinite(regularPrice) &&
        regularPrice >= 0
            ? regularPrice * (1 - discountPercentage / 100)
            : null;
    const quillModules = {
        toolbar: [
            ['bold', 'italic', 'underline'],
            ['link'],
            [{ list: 'ordered' }, { list: 'bullet' }],
        ],
    };
    const quillFormats = ['bold', 'italic', 'underline', 'link', 'list'];

    const clearFieldError = (field: FormField) => {
        setErrors(prev => {
            if (!prev[field]) {
                return prev;
            }

            const nextErrors = { ...prev };
            delete nextErrors[field];
            return nextErrors;
        });
    };

    const validateForm = () => {
        const nextErrors: ValidationErrors = {};

        if (!formData.name.trim()) {
            nextErrors.name = 'Product Name Required';
        }

        if (!formData.category.trim()) {
            nextErrors.category = 'Category Required';
        }

        if (!formData.salePrice.trim()) {
            nextErrors.salePrice = 'Sale Price Required';
        }

        if (!formData.regularPrice.trim()) {
            nextErrors.regularPrice = 'Regular Price Required';
        }

        if (!formData.stock.trim()) {
            nextErrors.stock = 'Stock Quantity Required';
        }

        if (formData.images.length === 0) {
            nextErrors.images = 'Please upload at least one product image';
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    // Handle text input changes
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const nextValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

        setFormData(prev => ({
            ...prev,
            [name]: nextValue
        }));

        if (name === 'name' && value.trim()) {
            clearFieldError('name');
        }

        if (name === 'category' && value) {
            clearFieldError('category');
        }

        if (name === 'salePrice' && value.trim()) {
            clearFieldError('salePrice');
        }

        if (name === 'regularPrice' && value.trim()) {
            clearFieldError('regularPrice');
        }

        if (name === 'stock' && value.trim()) {
            clearFieldError('stock');
        }
    };

    // Handle file upload
    const uploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length === 0) return;

        setUploading(true);

        const successfulUploads: Array<{ type: 'image' | 'video'; url: string; fileName: string }> = [];
        const failedUploads: string[] = [];

        try {
            for (const file of files) {
                const formData = new FormData();
                const folder = file.type.startsWith('video/') ? 'videos/products' : 'images/products';
                formData.append('file', file);
                formData.append('folder', folder);

                const response = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    failedUploads.push(`${file.name}: ${errorData.error || 'Upload failed'}`);
                    continue;
                }

                const data = await response.json();
                successfulUploads.push({
                    type: file.type.startsWith('video/') ? 'video' : 'image',
                    url: data.url,
                    fileName: data.fileName,
                });
            }

            if (successfulUploads.length > 0) {
                setFormData(prev => {
                    const nextImageKeys = [...prev.imageKeys, ...successfulUploads.filter(upload => upload.type === 'image').map(upload => upload.fileName)];
                    const nextVideoKeys = [...prev.videoKeys, ...successfulUploads.filter(upload => upload.type === 'video').map(upload => upload.fileName)];

                    persistPendingMediaKeys(nextImageKeys, nextVideoKeys);

                    return {
                        ...prev,
                        images: [...prev.images, ...successfulUploads.filter(upload => upload.type === 'image').map(upload => upload.url)],
                        imageKeys: nextImageKeys,
                        videos: [...prev.videos, ...successfulUploads.filter(upload => upload.type === 'video').map(upload => upload.url)],
                        videoKeys: nextVideoKeys,
                    };
                });
                clearFieldError('images');
            }

            if (failedUploads.length > 0 && successfulUploads.length === 0) {
                alert(`Failed to upload ${failedUploads.length} file${failedUploads.length > 1 ? 's' : ''}.`);
            } else if (failedUploads.length > 0) {
                console.warn('Some files failed to upload:', failedUploads);
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('Failed to upload one or more files');
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    // Remove image
    const removeImage = async (index: number) => {
        const fileName = formData.imageKeys[index];

        if (!fileName) {
            alert('Unable to remove this image because its storage key was not found.');
            return;
        }

        try {
            const response = await fetch('/api/upload', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ fileName }),
            });

            if (!response.ok) {
                throw new Error('Failed to delete image from storage');
            }

            setFormData(prev => {
                const nextImageKeys = prev.imageKeys.filter((_, i) => i !== index);
                const nextVideoKeys = prev.videoKeys;

                persistPendingMediaKeys(nextImageKeys, nextVideoKeys);

                return {
                    ...prev,
                    images: prev.images.filter((_, i) => i !== index),
                    imageKeys: nextImageKeys,
                };
            });
        } catch (error) {
            console.error('Delete image error:', error);
            alert('Failed to delete image from storage');
        }
    };

    // Remove video
    const removeVideo = async (index: number) => {
        const fileName = formData.videoKeys[index];

        if (!fileName) {
            alert('Unable to remove this video because its storage key was not found.');
            return;
        }

        try {
            const response = await fetch('/api/upload', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ fileName }),
            });

            if (!response.ok) {
                throw new Error('Failed to delete video from storage');
            }

            setFormData(prev => {
                const nextImageKeys = prev.imageKeys;
                const nextVideoKeys = prev.videoKeys.filter((_, i) => i !== index);

                persistPendingMediaKeys(nextImageKeys, nextVideoKeys);

                return {
                    ...prev,
                    videos: prev.videos.filter((_, i) => i !== index),
                    videoKeys: nextVideoKeys,
                };
            });
        } catch (error) {
            console.error('Delete video error:', error);
            alert('Failed to delete video from storage');
        }
    };

    const cleanupUploadedMedia = async () => {
        const allMediaKeys = [...formData.imageKeys, ...formData.videoKeys];

        if (allMediaKeys.length === 0) {
            router.back();
            return;
        }

        try {
            await deleteMediaKeysFromStorage(allMediaKeys);
            persistPendingMediaKeys([], []);
            router.back();
        } catch (error) {
            console.error('Cleanup media error:', error);
            alert('Some uploaded media could not be removed from storage.');
        }
    };

    // Submit form
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSubmitError('');

        try {
            if (!validateForm()) {
                setLoading(false);
                return;
            }

            const response = await fetch('/api/products', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    salePrice: parseFloat(formData.salePrice) || 0,
                    regularPrice: parseFloat(formData.regularPrice) || 0,
                    discountPercentage: formData.discountPercentage.trim()
                        ? parseFloat(formData.discountPercentage)
                        : undefined,
                    stock: parseInt(formData.stock) || 0,
                    isShopProduct,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || 'Failed to create product');
            }

            await response.json();
            clearPendingMediaKeys();
            if (typeof onCreated === 'function') {
                onCreated();
            } else {
                router.push('/admin/dashboard');
            }

        } catch (error) {
            console.error('Error creating product:', error);
            setSubmitError(error instanceof Error ? error.message : 'Failed to create product');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
        <style jsx global>{`
            .ql-toolbar.ql-snow {
                border: none !important;
                border-bottom: 1px solid #e5e7eb !important;
                padding: 8px 10px 6px;
            }
            .ql-container.ql-snow {
                border: none !important;
            }
            .ql-editor {
                min-height: 140px;
                max-height: 180px;
                overflow-y: auto;
                padding: 10px 12px;
                font-size: 0.95rem;
                line-height: 1.5;
            }
            .ql-editor p {
                margin: 0;
            }
        `}</style>
        <div className="p-2">
            <form onSubmit={handleSubmit} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
                    <h2 className="text-lg font-semibold text-slate-900">Product information</h2>
                    <p className="mt-1 text-sm text-slate-500">Organize the core product details and storytelling sections.</p>
                </div>

                {submitError && (
                    <div className="mx-6 mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {submitError}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-1">
                    <div className="flex flex-col">
                       <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                           <div className="mb-4">
                               <h3 className="text-base font-semibold text-slate-900">Basic details</h3>
                               <p className="mt-1 text-sm text-slate-500">Capture the essentials that define the product.</p>
                           </div>
                           <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                               <div className="md:col-span-2">
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Product Name *
                                   </label>
                                   <input
                                       type="text"
                                       name="name"
                                       value={formData.name}
                                       onChange={handleChange}
                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                       placeholder="Enter product name"
                                   />
                                   {errors.name && (
                                       <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                                   )}
                               </div>

                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Category *
                                   </label>
                                   <select
                                       name="category"
                                       value={formData.category}
                                       onChange={handleChange}
                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                   >
                                       <option value="">Select category</option>
                                       {categories.map((c) => (
                                           <option key={c} value={c}>{c}</option>
                                       ))}
                                   </select>
                                   {errors.category && (
                                       <p className="mt-1 text-sm text-red-600">{errors.category}</p>
                                   )}
                               </div>

                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Stock Quantity *
                                   </label>
                                   <input
                                       type="number"
                                       name="stock"
                                       value={formData.stock}
                                       onChange={handleChange}
                                       min="0"
                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                       placeholder="0"
                                   />
                                   {errors.stock && (
                                       <p className="mt-1 text-sm text-red-600">{errors.stock}</p>
                                   )}
                               </div>

                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Regular Price *
                                   </label>
                                   <input
                                       type="number"
                                       name="regularPrice"
                                       value={formData.regularPrice}
                                       onChange={handleChange}
                                       min="0"
                                       step="0.01"
                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                       placeholder="0.00"
                                   />
                                   {errors.regularPrice && (
                                       <p className="mt-1 text-sm text-red-600">{errors.regularPrice}</p>
                                   )}
                               </div>

                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Sale Price *
                                   </label>
                                   <input
                                       type="number"
                                       name="salePrice"
                                       value={formData.salePrice}
                                       onChange={handleChange}
                                       min="0"
                                       step="0.01"
                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                       placeholder="0.00"
                                   />
                                   {errors.salePrice && (
                                       <p className="mt-1 text-sm text-red-600">{errors.salePrice}</p>
                                   )}
                               </div>

                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                   {isShopProduct ? 'Discount Percentage' : 'Offer Time'}
                                   </label>
                                   {isShopProduct ? (
                                       <>
                                           <input
                                               type="number"
                                               name="discountPercentage"
                                               value={formData.discountPercentage}
                                               onChange={handleChange}
                                               min="0"
                                               max="100"
                                               step="1"
                                               className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                               placeholder="0"
                                           />
                                           {formData.discountPercentage.trim() ? (
                                               <p className="mt-1 text-sm font-medium text-slate-700" aria-live="polite">
                                                   {discountPrice === null
                                                       ? 'Enter a regular price and a discount from 0 to 100%.'
                                                       : `Discount price: BDT ${discountPrice.toFixed(2)}`}
                                               </p>
                                           ) : null}
                                       </>
                                   ) : (
                                       <input
                                           type="datetime-local"
                                           name="offerTime"
                                           value={formData.offerTime}
                                           onChange={handleChange}
                                           className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                       />
                                   )}
                               </div>

                               <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-3 md:col-span-2">
                                   <input
                                       type="checkbox"
                                       name="featured"
                                       checked={formData.featured}
                                       onChange={handleChange}
                                       className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                                   />
                                   <label className="ml-2 block text-sm text-slate-700">
                                       Featured Product
                                   </label>
                               </div>
                           </div>
                       </div>
                    </div>

                    <div className="flex flex-col">
                       <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                           <div className="mb-4">
                               <h3 className="text-base font-semibold text-slate-900">Product storytelling</h3>
                               <p className="mt-1 text-sm text-slate-500">Add rich content that helps shoppers understand the value of the product.</p>
                           </div>
                           <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                               <div>
                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                       Description
                                   </label>
                                   <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                       <ReactQuill
                                           theme="snow"
                                           value={formData.description}
                                           onChange={(value) => setFormData(prev => ({ ...prev, description: value }))}
                                           modules={quillModules}
                                           formats={quillFormats}
                                           placeholder="Write product description..."
                                           className="min-h-[140px]"
                                           style={quillThemeStyles}
                                       />
                                   </div>
                               </div>

                               {!isShopProduct && (
                                   <>
                                       <div>
                                           <label className="mb-1 block text-sm font-medium text-slate-700">
                                               Product Features
                                           </label>
                                           <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                               <ReactQuill
                                                   theme="snow"
                                                   value={formData.features}
                                                   onChange={(value) => setFormData(prev => ({ ...prev, features: value }))}
                                                   modules={quillModules}
                                                   formats={quillFormats}
                                                   placeholder="Add product features..."
                                                   className="min-h-[140px]"
                                                   style={quillThemeStyles}
                                               />
                                           </div>
                                       </div>
                                       <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                                           <h4 className="mb-3 text-sm font-semibold text-slate-700">Problem vs Solution</h4>
                                           <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                               <div className="md:col-span-2">
                                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                                       Problem vs Solution Title
                                                   </label>
                                                   <input
                                                       type="text"
                                                       name="problemTitle"
                                                       value={formData.problemTitle}
                                                       onChange={handleChange}
                                                       className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                                       placeholder="Enter title"
                                                   />
                                               </div>
                                               <div>
                                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                                       Problem
                                                   </label>
                                                   <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                                       <ReactQuill
                                                           theme="snow"
                                                           value={formData.problem}
                                                           onChange={(value) => setFormData(prev => ({ ...prev, problem: value }))}
                                                           modules={quillModules}
                                                           formats={quillFormats}
                                                           placeholder="Describe the problem..."
                                                           className="min-h-[140px]"
                                                           style={quillThemeStyles}
                                                       />
                                                   </div>
                                               </div>
                                               <div>
                                                   <label className="mb-1 block text-sm font-medium text-slate-700">
                                                       Solution
                                                   </label>
                                                   <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                                       <ReactQuill
                                                           theme="snow"
                                                           value={formData.solution}
                                                           onChange={(value) => setFormData(prev => ({ ...prev, solution: value }))}
                                                           modules={quillModules}
                                                           formats={quillFormats}
                                                           placeholder="Describe the solution..."
                                                           className="min-h-[140px]"
                                                           style={quillThemeStyles}
                                                       />
                                                   </div>
                                               </div>
                                           </div>
                                       </div>
                                   </>
                               )}
                           </div>
                       </div>
                    </div>
                </div>

                {/* Image Upload Section */}
                <div className="border-t border-slate-200 bg-slate-50 px-6 py-6">
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*,video/*"
                            multiple
                            onChange={uploadFile}
                            disabled={uploading}
                            className="hidden"
                            id="file-upload"
                        />
                        <label
                            htmlFor="file-upload"
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-slate-700 ${
                                uploading ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                        >
                            {uploading ? (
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
                        <p className="mt-3 text-sm text-slate-500">
                            PNG, JPG, WebP, GIF (max 5MB) | MP4 (max 50MB)
                        </p>
                        {errors.images && (
                            <p className="mt-2 text-sm text-red-600">{errors.images}</p>
                        )}
                    </div>

                    {/* Uploaded Images Preview */}
                    {formData.images.length > 0 && (
                        <div className="mt-5">
                            <h4 className="mb-2 text-sm font-semibold text-slate-700">Images ({formData.images.length})</h4>
                            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
                                {formData.images.map((url, index) => (
                                    <div key={index} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                        <Image
                                            src={url}
                                            alt={`Product image ${index + 1}`}
                                            width={200}
                                            height={200}
                                            className="h-40 w-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(index)}
                                            className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Uploaded Videos Preview */}
                    {formData.videos.length > 0 && (
                        <div className="mt-5">
                            <h4 className="mb-2 text-sm font-semibold text-slate-700">Videos ({formData.videos.length})</h4>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {formData.videos.map((url, index) => (
                                    <div key={index} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                        <video
                                            src={url}
                                            controls
                                            className="h-40 w-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeVideo(index)}
                                            className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Submit Buttons */}
                <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:items-center sm:justify-end">
                    <button
                        type="button"
                        onClick={cleanupUploadedMedia}
                        className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className={`rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 cursor-pointer ${
                            loading ? 'cursor-not-allowed opacity-50' : ''
                        }`}
                    >
                        {loading ? 'Creating Product...' : 'Create Product'}
                    </button>
                </div>
            </form>
        </div>
        </>
    );
}