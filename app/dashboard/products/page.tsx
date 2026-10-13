'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const quillThemeStyles = {
    '--ql-editor-min-height': '260px',
} as React.CSSProperties;

const ReactQuill = dynamic(() => import('react-quill-new').then((mod) => mod.default), {
    ssr: false,
    loading: () => <div className="min-h-[240px] rounded-lg border border-dashed border-gray-300 bg-slate-50" />,
});

const quillModules = {
    toolbar: [
        ['bold', 'italic', 'underline'],
        ['link'],
        [{ list: 'ordered' }, { list: 'bullet' }],
    ],
};

const quillFormats = ['bold', 'italic', 'underline', 'link', 'list'];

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
    createdAt?: string;
    updatedAt?: string;
}

interface ProductFormData {
    name: string;
    description: string;
    features: string;
    problemTitle: string;
    problem: string;
    solution: string;
    salePrice: string;
    regularPrice: string;
    category: string;
    stock: string;
    offerTime: string;
    featured: boolean;
}

const emptyFormData: ProductFormData = {
    name: '',
    description: '',
    features: '',
    problemTitle: '',
    problem: '',
    solution: '',
    salePrice: '',
    regularPrice: '',
    category: '',
    stock: '',
    offerTime: '',
    featured: false,
};

const emptyMediaState = {
    images: [] as string[],
    imageKeys: [] as string[],
    videos: [] as string[],
    videoKeys: [] as string[],
};

export default function ProductsPage() {
    const [products, setProducts] = useState<ProductRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingMedia, setUploadingMedia] = useState(false);
    const [clearingLegacyImages, setClearingLegacyImages] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
    const [formData, setFormData] = useState<ProductFormData>(emptyFormData);
    const [mediaState, setMediaState] = useState(emptyMediaState);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/products');

            if (!response.ok) {
                throw new Error('Failed to fetch products');
            }

            const data = await response.json();
            setProducts(Array.isArray(data.products) ? data.products : []);
        } catch (fetchError) {
            console.error('Fetch products error:', fetchError);
            setError('Unable to load products. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchProducts();
    }, []);

    const openEditModal = (product: ProductRecord) => {
        setSelectedProduct(product);
        setMediaState({
            images: product.images ?? [],
            imageKeys: product.imageKeys ?? [],
            videos: product.videos ?? [],
            videoKeys: product.videoKeys ?? [],
        });
        setFormData({
            name: product.name,
            description: product.description,
            features: product.features,
            problemTitle: product.problemTitle,
            problem: product.problem,
            solution: product.solution,
            salePrice: String(product.salePrice ?? ''),
            regularPrice: String(product.regularPrice ?? ''),
            category: product.category,
            stock: String(product.stock ?? ''),
            offerTime: product.offerTime ? new Date(product.offerTime).toISOString().slice(0, 16) : '',
            featured: Boolean(product.featured),
        });
        setError('');
    };

    const closeEditModal = () => {
        setSelectedProduct(null);
        setFormData(emptyFormData);
        setMediaState(emptyMediaState);
        setError('');
    };

    const uploadMedia = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length === 0) {
            return;
        }

        setUploadingMedia(true);

        const successfulUploads: Array<{ type: 'image' | 'video'; url: string; fileName: string }> = [];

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
                    throw new Error(errorData.error || 'Upload failed');
                }

                const data = await response.json();
                successfulUploads.push({
                    type: file.type.startsWith('video/') ? 'video' : 'image',
                    url: data.url,
                    fileName: data.fileName,
                });
            }

            setMediaState((prev) => ({
                images: [...prev.images, ...successfulUploads.filter((upload) => upload.type === 'image').map((upload) => upload.url)],
                imageKeys: [...prev.imageKeys, ...successfulUploads.filter((upload) => upload.type === 'image').map((upload) => upload.fileName)],
                videos: [...prev.videos, ...successfulUploads.filter((upload) => upload.type === 'video').map((upload) => upload.url)],
                videoKeys: [...prev.videoKeys, ...successfulUploads.filter((upload) => upload.type === 'video').map((upload) => upload.fileName)],
            }));
        } catch (uploadError) {
            console.error('Upload media error:', uploadError);
            setError(uploadError instanceof Error ? uploadError.message : 'Failed to upload one or more files.');
        } finally {
            setUploadingMedia(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const removeMedia = async (kind: 'image' | 'video', index: number) => {
        const storedKey = kind === 'image' ? mediaState.imageKeys[index] : mediaState.videoKeys[index];
        const key = storedKey || (kind === 'image' ? mediaState.images[index] : '');

        if (!key && kind === 'video') {
            setError('Unable to remove this media because its storage key was not found.');
            return;
        }

        try {
            if (kind === 'video') {
                const response = await fetch('/api/upload', {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ fileName: key }),
                });

                if (!response.ok) {
                    const responseData = await response.json().catch(() => ({}));
                    throw new Error(responseData.error || 'Failed to delete media from storage');
                }
            }

            setMediaState((prev) => ({
                ...prev,
                images: kind === 'image' ? prev.images.filter((_, itemIndex) => itemIndex !== index) : prev.images,
                imageKeys: kind === 'image' ? prev.imageKeys.filter((_, itemIndex) => itemIndex !== index) : prev.imageKeys,
                videos: kind === 'video' ? prev.videos.filter((_, itemIndex) => itemIndex !== index) : prev.videos,
                videoKeys: kind === 'video' ? prev.videoKeys.filter((_, itemIndex) => itemIndex !== index) : prev.videoKeys,
            }));
        } catch (removeError) {
            console.error('Remove media error:', removeError);
            setError(removeError instanceof Error ? removeError.message : 'Failed to remove media.');
        }
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = event.target;
        const checked = type === 'checkbox' ? (event.target as HTMLInputElement).checked : false;

        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedProduct) {
            return;
        }

        // Allow partial edits: if a field is left empty, keep the original product value
        const salePrice = formData.salePrice !== '' ? Number(formData.salePrice) : selectedProduct.salePrice;
        const regularPrice = formData.regularPrice !== '' ? Number(formData.regularPrice) : selectedProduct.regularPrice;
        const stock = formData.stock !== '' ? Number(formData.stock) : selectedProduct.stock;

        try {
            setSaving(true);
            setError('');

            const payload = {
                name: formData.name.trim() !== '' ? formData.name : selectedProduct.name,
                description: formData.description !== '' ? formData.description : selectedProduct.description,
                features: formData.features !== '' ? formData.features : selectedProduct.features,
                problemTitle: formData.problemTitle !== '' ? formData.problemTitle : selectedProduct.problemTitle,
                problem: formData.problem !== '' ? formData.problem : selectedProduct.problem,
                solution: formData.solution !== '' ? formData.solution : selectedProduct.solution,
                category: formData.category.trim() !== '' ? formData.category : selectedProduct.category,
                salePrice,
                regularPrice,
                stock,
                offerTime: formData.offerTime ? new Date(formData.offerTime).toISOString() : selectedProduct.offerTime,
                featured: Boolean(formData.featured),
                images: mediaState.images,
                imageKeys: mediaState.imageKeys,
                videos: mediaState.videos,
                videoKeys: mediaState.videoKeys,
            };

            const response = await fetch(`/api/products?id=${selectedProduct._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const responseData = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(responseData.error || 'Failed to update product');
            }

            const updatedProduct = responseData.product as ProductRecord;
            setProducts((prev) => prev.map((product) => (product._id === updatedProduct._id ? updatedProduct : product)));
            closeEditModal();
        } catch (updateError) {
            console.error('Update product error:', updateError);
            setError(updateError instanceof Error ? updateError.message : 'Unable to update product.');
        } finally {
            setSaving(false);
        }
    };

    const clearLegacyProductImages = async () => {
        const confirmed = window.confirm(
            'Remove all legacy S3 product images from product records? New ImgBB images will be kept, and the old S3 files will remain untouched. This cannot be undone.'
        );
        if (!confirmed) {
            return;
        }

        try {
            setClearingLegacyImages(true);
            setError('');
            setNotice('');

            const response = await fetch('/api/products/cleanup-legacy-images', { method: 'POST' });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.error || 'Failed to clear legacy product images');
            }

            setNotice(
                `Removed ${result.removedImageCount} legacy image(s) from ${result.affectedProductCount} product(s). The files remain in inactive S3 storage.`
            );
            await fetchProducts();
        } catch (cleanupError) {
            console.error('Clear legacy product images error:', cleanupError);
            setError(cleanupError instanceof Error ? cleanupError.message : 'Failed to clear legacy product images.');
        } finally {
            setClearingLegacyImages(false);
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
                min-height: 260px !important;
            }
            .ql-editor {
                min-height: 260px;
                max-height: none;
                overflow-y: auto;
                padding: 10px 12px;
                font-size: 0.95rem;
                line-height: 1.5;
            }
            .ql-editor p {
                margin: 0;
            }
        `}</style>
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="mx-auto max-w-7xl">
                <div className="mb-6 flex items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Inventory</p>
                        <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
                    </div>
                    <button
                        type="button"
                        onClick={clearLegacyProductImages}
                        disabled={clearingLegacyImages || loading}
                        className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {clearingLegacyImages ? 'Clearing old images...' : 'Clear old S3 images'}
                    </button>
                </div>

                {notice && (
                    <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {notice}
                    </div>
                )}
                {error && (
                    <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-100">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Image</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Name</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Category</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Sale Price</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Regular Price</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Stock</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Featured</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {loading ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                                            Loading products...
                                        </td>
                                    </tr>
                                ) : products.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                                            No products found.
                                        </td>
                                    </tr>
                                ) : (
                                    products.map((product) => {
                                        const firstImage = product.images?.[0];

                                        return (
                                            <tr key={product._id} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 text-sm">
                                                    {firstImage ? (
                                                        <img
                                                            src={firstImage}
                                                            alt={product.name}
                                                            className="h-14 w-14 rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-100 text-[10px] text-slate-400">
                                                            No Image
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-sm font-medium text-slate-900">{product.name}</td>
                                                <td className="px-4 py-3 text-sm text-slate-700">{product.category}</td>
                                                <td className="px-4 py-3 text-sm text-slate-700">BDT {product.salePrice}</td>
                                                <td className="px-4 py-3 text-sm text-slate-700">BDT {product.regularPrice}</td>
                                                <td className="px-4 py-3 text-sm text-slate-700">{product.stock}</td>
                                                <td className="px-4 py-3 text-sm text-slate-700">{product.featured ? 'Yes' : 'No'}</td>
                                                <td className="px-4 py-3 text-sm">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(product)}
                                                        className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {selectedProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
                    <div className="w-full max-w-3xl max-h-[800px] overflow-y-auto rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">Edit Product</h2>
                                <p className="text-sm text-slate-500">Update product information for {selectedProduct.name}.</p>
                            </div>
                            <button
                                type="button"
                                onClick={closeEditModal}
                                className="rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5 p-6">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Product Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
                                    <select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    >
                                        <option value="">Select category</option>
                                        <option value="electronics">Electronics</option>
                                        <option value="clothing">Clothing</option>
                                        <option value="books">Books</option>
                                        <option value="home">Home & Living</option>
                                        <option value="beauty">Beauty</option>
                                        <option value="sports">Sports</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Stock Quantity</label>
                                    <input
                                        type="number"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleChange}
                                        min="0"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Regular Price</label>
                                    <input
                                        type="number"
                                        name="regularPrice"
                                        value={formData.regularPrice}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Sale Price</label>
                                    <input
                                        type="number"
                                        name="salePrice"
                                        value={formData.salePrice}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Offer Time</label>
                                    <input
                                        type="datetime-local"
                                        name="offerTime"
                                        value={formData.offerTime}
                                        onChange={handleChange}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 md:col-span-2">
                                    <input
                                        type="checkbox"
                                        name="featured"
                                        checked={formData.featured}
                                        onChange={handleChange}
                                        className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                                    />
                                    <label className="ml-2 block text-sm text-slate-700">Featured Product</label>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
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

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Features</label>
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

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Problem Title</label>
                                    <input
                                        type="text"
                                        name="problemTitle"
                                        value={formData.problemTitle}
                                        onChange={handleChange}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Problem</label>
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

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Solution</label>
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

                            <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-semibold text-slate-700">Media</h3>
                                        <p className="text-xs text-slate-500">Upload or remove images and videos for this product.</p>
                                    </div>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*,video/*"
                                        multiple
                                        onChange={uploadMedia}
                                        disabled={uploadingMedia}
                                        className="hidden"
                                        id="product-edit-media-upload"
                                    />
                                    <label
                                        htmlFor="product-edit-media-upload"
                                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 ${uploadingMedia ? 'cursor-not-allowed opacity-50' : ''}`}
                                    >
                                        {uploadingMedia ? 'Uploading...' : 'Upload Media'}
                                    </label>
                                </div>

                                {mediaState.images.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Images</h4>
                                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                            {mediaState.images.map((url, index) => (
                                                <div key={`${url}-${index}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                                    <img src={url} alt={`Product image ${index + 1}`} className="h-32 w-full object-cover" />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeMedia('image', index)}
                                                        className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {mediaState.videos.length > 0 && (
                                    <div>
                                        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Videos</h4>
                                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                            {mediaState.videos.map((url, index) => (
                                                <div key={`${url}-${index}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                                                    <video src={url} controls className="h-32 w-full object-cover" />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeMedia('video', index)}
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

                            <div className="flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeEditModal}
                                    className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
        </>
    );
}
