import React, { useEffect, useState, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { EmblaOptionsType } from 'embla-carousel';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/lib/cart';
import "./css/categories-carousel.css";

interface CategoryRecord {
  _id: string;
  name: string;
  imageUrl?: string;
  image?: { url?: string; key?: string };
}

interface FeaturedCategoriesCarouselProps {
  title?: string;
}

// Fixed usePrevNextButtons hook with proper null checks
const usePrevNextButtons = (emblaApi: any) => {
  const [prevBtnDisabled, setPrevBtnDisabled] = useState(true);
  const [nextBtnDisabled, setNextBtnDisabled] = useState(true);

  const onPrevButtonClick = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollPrev();
  }, [emblaApi]);

  const onNextButtonClick = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback((emblaApi: any) => {
    if (!emblaApi) return;
    setPrevBtnDisabled(!emblaApi.canScrollPrev());
    setNextBtnDisabled(!emblaApi.canScrollNext());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;

    onSelect(emblaApi);
    emblaApi.on('reinit', onSelect).on('select', onSelect);
    
    return () => {
      emblaApi.off('reinit', onSelect).off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  return {
    prevBtnDisabled,
    nextBtnDisabled,
    onPrevButtonClick,
    onNextButtonClick
  };
};

// Button Components
const PrevButton = (props: any) => {
  const { disabled, onClick, ...restProps } = props;
  return (
    <button
      className={`categories-embla__button categories-embla__button--prev ${
        disabled ? 'categories-embla__button--disabled' : ''
      }`}
      type="button"
      disabled={disabled}
      onClick={onClick}
      {...restProps}
    >
      <svg className="categories-embla__button__svg" viewBox="0 0 532 532">
        <path
          fill="currentColor"
          d="M355.66 11.354c13.793-13.805 36.208-13.805 50.001 0 13.785 13.804 13.785 36.238 0 50.034L201.22 266l204.442 204.61c13.785 13.805 13.785 36.239 0 50.044-13.793 13.796-36.208 13.796-50.002 0a5994246.277 5994246.277 0 0 0-229.332-229.454 35.065 35.065 0 0 1-10.326-25.126c0-9.2 3.393-18.26 10.326-25.2C172.192 194.973 332.731 34.31 355.66 11.354Z"
        />
      </svg>
    </button>
  );
};

const NextButton = (props: any) => {
  const { disabled, onClick, ...restProps } = props;
  return (
    <button
      className={`categories-embla__button categories-embla__button--next ${
        disabled ? 'categories-embla__button--disabled' : ''
      }`}
      type="button"
      disabled={disabled}
      onClick={onClick}
      {...restProps}
    >
      <svg className="categories-embla__button__svg" viewBox="0 0 532 532">
        <path
          fill="currentColor"
          d="M176.34 520.646c-13.793 13.805-36.208 13.805-50.001 0-13.785-13.804-13.785-36.238 0-50.034L330.78 266 126.34 61.391c-13.785-13.805-13.785-36.239 0-50.044 13.793-13.796 36.208-13.796 50.002 0 22.928 22.947 206.395 206.507 229.332 229.454a35.065 35.065 0 0 1 10.326 25.126c0 9.2-3.393 18.26-10.326 25.2-45.865 45.901-206.404 206.564-229.332 229.52Z"
        />
      </svg>
    </button>
  );
};

export const FeaturedCategoriesCarousel: React.FC<FeaturedCategoriesCarouselProps> = ({
  title = 'Featured Categories',
}) => {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Configure options - slidesToScroll: 1 ensures one item scrolls at a time
  const options: EmblaOptionsType = {
  align: 'start',
  loop: true,
  slidesToScroll: 1, // Default for mobile/phone
  breakpoints: {
    '(min-width: 640px)': { 
      slidesToScroll: 1, // Phone (if you want different phone size)
    },
    '(min-width: 768px)': { 
      slidesToScroll: 1, // Tablet
    },
    '(min-width: 1024px)': { 
      slidesToScroll: 1, // Laptop
    },
    '(min-width: 1280px)': { 
      slidesToScroll: 1, // Desktop
    }
  }
};

  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const { prevBtnDisabled, nextBtnDisabled, onPrevButtonClick, onNextButtonClick } = usePrevNextButtons(emblaApi);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        const data = await res.json();
        if (!res.ok) {
          console.error('Failed to load categories:', data?.error || res.statusText);
          setCategories([]);
          return;
        }

        const normalized = Array.isArray(data.categories)
          ? data.categories.map((category: any) => ({
              _id: category._id,
              name: category.name,
              imageUrl: category.image?.url?.trim() || category.imageUrl?.trim() || '',
            }))
          : [];

        setCategories(normalized);
      } catch (error) {
        console.error('Error loading categories:', error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    void loadCategories();
  }, []);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">{title}</h2>
        </div>
        <div className="animate-pulse">
          <div className="h-48 rounded-3xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">{title}</h2>
        </div>
        <p className="text-sm text-slate-500">No featured categories available right now.</p>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-medium">{title}</h2>
        <div className="flex gap-2">
          <PrevButton onClick={onPrevButtonClick} disabled={prevBtnDisabled} />
          <NextButton onClick={onNextButtonClick} disabled={nextBtnDisabled} />
        </div>
      </div>

      <div className="categories-embla">
        <div className="categories-embla__viewport" ref={emblaRef}>
          <div className="categories-embla__container">
            {categories.map((category) => {
              const imageSrc = category.imageUrl || '/placeholder-product.png';
              return (
                <div key={category._id} className="categories-embla__slide">
                  <Link 
                    href={`/products?category=${encodeURIComponent(category.name)}`}
                    className="block h-full border border-slate-200 rounded-md shadow-sm hover:shadow-md transition-shadow duration-300"
                  >
                    <div className="flex justify-center items-center flex-col h-full p-4">
                      <img
                        src={imageSrc}
                        alt={category.name}
                        className=""
                      />
                      <p className="categories-embla__name">{category.name}</p>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface NewArrivalProduct {
  _id: string;
  name: string;
  category: string;
  images: string[];
  salePrice: number;
  regularPrice: number;
  createdAt?: string | Date;
}

export const NewArrivalProductsCarousel: React.FC<{ title?: string; limit?: number }> = ({
  title = 'New Arrivals',
  limit = 8,
}) => {
  const router = useRouter();
  const [items, setItems] = useState<NewArrivalProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const options: EmblaOptionsType = {
    align: 'start',
    loop: true,
    slidesToScroll: 1,
  };

  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const { prevBtnDisabled, nextBtnDisabled, onPrevButtonClick, onNextButtonClick } = usePrevNextButtons(emblaApi);

  const handleAddToCart = (product: NewArrivalProduct) => {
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

  const handleBuyNow = (product: NewArrivalProduct) => {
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

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await fetch(`/api/products?limit=${limit}`);
        const data = await res.json();

        if (!res.ok) {
          console.error('Failed to load new arrivals:', data?.error || res.statusText);
          setItems([]);
          return;
        }

        const normalized: NewArrivalProduct[] = Array.isArray(data.products)
          ? data.products
              .map((product: any) => ({
                _id: product._id,
                name: product.name,
                category: product.category,
                images: Array.isArray(product.images) ? product.images.filter(Boolean) : [],
                salePrice: typeof product.salePrice === 'number' ? product.salePrice : 0,
                regularPrice: typeof product.regularPrice === 'number' ? product.regularPrice : 0,
                createdAt: product.createdAt,
              }))
              .sort((a: NewArrivalProduct, b: NewArrivalProduct) => {
                const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return bTime - aTime;
              })
          : [];

        setItems(normalized);
      } catch (error) {
        console.error('Error loading new arrivals:', error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    void loadProducts();
  }, [limit]);

  if (loading) {
    return (
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-medium">{title}</h2>
        </div>
        <div className="animate-pulse space-y-3">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-64 rounded-2xl bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-medium">{title}</h2>
        </div>
        <p className="text-sm text-slate-500">No new arrivals available right now.</p>
      </div>
    );
  }

  return (
    <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-medium">{title}</h2>
        <div className="flex gap-2">
          <PrevButton onClick={onPrevButtonClick} disabled={prevBtnDisabled} />
          <NextButton onClick={onNextButtonClick} disabled={nextBtnDisabled} />
        </div>
      </div>

      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4">
          {items.map((product) => {
            const imageSrc = product.images[0] || '/placeholder-product.png';
            const displayPrice = product.salePrice > 0 ? product.salePrice : product.regularPrice;

            return (
              <div key={product._id} className="min-w-[220px] max-w-[220px] flex-none sm:min-w-[240px] sm:max-w-[240px]">
                <Link href={`/products/${product._id}`} className="block overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
                  <img
                    src={imageSrc}
                    alt={product.name}
                    className="h-56 w-full object-cover"
                  />
                  <div className="p-3">
                    <span className="mb-2 inline-block rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-600">
                      {product.category}
                    </span>
                    <h3 className="mb-2 line-clamp-2 min-h-[2.8rem] text-sm font-medium text-slate-900">
                      {product.name}
                    </h3>
                    <p className="text-sm font-semibold text-slate-900">BDT {displayPrice}</p>
                  </div>
                </Link>

                <div className="flex gap-2 px-3 pb-3">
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
            );
          })}
        </div>
      </div>
    </div>
  );
};