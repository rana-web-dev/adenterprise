// app/components/category-carousel-client.tsx (Client Component)
'use client';

import React, { useCallback, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { EmblaOptionsType } from 'embla-carousel';
import Link from 'next/link';
import "./css/categories-carousel.css";

interface CategoryRecord {
  _id: string;
  name: string;
  imageUrl?: string;
}

interface CategoryCarouselClientProps {
  categories: CategoryRecord[];
  title?: string;
}

// ✅ Button hooks (your existing code)
const usePrevNextButtons = (emblaApi: any) => {
  const [prevBtnDisabled, setPrevBtnDisabled] = React.useState(true);
  const [nextBtnDisabled, setNextBtnDisabled] = React.useState(true);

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

// ✅ Button Components (your existing code)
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

export function CategoryCarouselClient({ categories, title = 'Featured Categories' }: CategoryCarouselClientProps) {
  const options: EmblaOptionsType = {
    align: 'start',
    loop: true,
    slidesToScroll: 1,
  };

  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const { prevBtnDisabled, nextBtnDisabled, onPrevButtonClick, onNextButtonClick } = usePrevNextButtons(emblaApi);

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
}