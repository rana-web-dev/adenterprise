// app/components/just-for-you-client.tsx (Client Component)
'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/lib/cart';

interface JustForYouProduct {
  _id: string;
  name: string;
  category: string;
  images: string[];
  salePrice: number;
  regularPrice: number;
  createdAt?: string | Date;
}

interface JustForYouClientProps {
  products: JustForYouProduct[];
  title?: string;
}

export function JustForYouClient({ products, title = 'Just for You' }: JustForYouClientProps) {
  const router = useRouter();

  const handleAddToCart = (product: JustForYouProduct) => {
    addToCart({
      _id: product._id,
      name: product.name,
      category: product.category,
      salePrice: product.salePrice,
      regularPrice: product.regularPrice,
      stock: 1,
      images: product.images,
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cart:open'));
    }
  };

  const handleBuyNow = (product: JustForYouProduct) => {
    addToCart({
      _id: product._id,
      name: product.name,
      category: product.category,
      salePrice: product.salePrice,
      regularPrice: product.regularPrice,
      stock: 1,
      images: product.images,
    });

    router.push('/checkout');
  };

  return (
    <div className="my-10">
      <h2 className="mb-4 text-xl sm:text-2xl font-medium">{title}</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((product) => {
          const imageSrc = product.images[0] || '/placeholder-product.png';

          return (
            <div key={product._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <Link href={`/products/${product._id}`} className="block">
                <img src={imageSrc} alt={product.name} className="h-52 w-full object-cover" />
              </Link>

              <div className="p-3">
                <span className="mb-2 inline-block rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-600">
                  {product.category}
                </span>
                <Link href={`/products/${product._id}`} className="block">
                  <h3 className="mb-2 line-clamp-2 min-h-[1.3rem] text-md font-medium text-slate-900">
                    {product.name}
                  </h3>
                </Link>
                <div className="flex flex-col sm:flex-row sm:gap-2">
                  <p className="sm:mb-4 text-base font-semibold text-slate-600 line-through">
                    {product.regularPrice > 0 ? `BDT ${product.regularPrice}` : ''}
                  </p>
                  <p className="mb-4 text-base font-semibold text-red-700">
                    {product.salePrice > 0 ? `BDT ${product.salePrice}` : ''}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddToCart(product)}
                    className="flex-1 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuyNow(product)}
                    className="flex-1 rounded-full bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-700"
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}