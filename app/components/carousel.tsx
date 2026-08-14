// app/components/carousel.tsx
'use client';

import React, { useState, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Image from 'next/image';
import Autoplay from 'embla-carousel-autoplay';

interface Slide {
  id: number;
  imageUrl: string;
  alt: string;
}

interface ImageCarouselProps {
  desktopSlides?: Slide[];
  mobileSlides?: Slide[];
  autoplay?: boolean;
}

const defaultSlides: Slide[] = [
  {
    id: 1,
    imageUrl: 'https://as-enterprise-images-videos.s3.us-east-1.amazonaws.com/static-images/turbo-portable-fan-desktop.webp',
    alt: 'Turbo Portable Fan',
  },
];

export const ImageCarousel: React.FC<ImageCarouselProps> = ({ 
  desktopSlides = defaultSlides, 
  mobileSlides = defaultSlides, 
  autoplay = false 
}) => {
  const [isPhoneOnly, setIsPhoneOnly] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
      slidesToScroll: 1,
    },
    autoplay ? [Autoplay({ delay: 4000, stopOnInteraction: true })] : []
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const updateView = () => setIsPhoneOnly(mediaQuery.matches);
    updateView();
    mediaQuery.addEventListener('change', updateView);
    return () => mediaQuery.removeEventListener('change', updateView);
  }, []);

  const slides = isPhoneOnly ? (mobileSlides || desktopSlides || defaultSlides) : (desktopSlides || defaultSlides);

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  if (!slides || slides.length === 0) {
    return (
      <div className="relative h-50 sm:h-70 md:h-86 lg:h-110 bg-slate-200 rounded-lg flex items-center justify-center">
        <p className="text-slate-500">No slides available</p>
      </div>
    );
  }

  return (
    <div className="embla relative group">
      <div className="embla__viewport overflow-hidden rounded-lg" ref={emblaRef}>
        <div className="embla__container flex">
          {slides.map((slide) => (
            <div key={slide.id} className="embla__slide flex-[0_0_100%] min-w-0 w-full">
              <div className="relative h-50 sm:h-70 md:h-86 lg:h-110">
                <Image 
                  src={slide.imageUrl} 
                  alt={slide.alt}
                  fill
                  sizes="100vw"
                  className="object-cover rounded-lg"
                  priority={slide.id === slides[0]?.id}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ✅ Small Left Arrow */}
      <button 
        onClick={scrollPrev} 
        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-7 h-7 rounded-full shadow-md flex items-center justify-center transition-opacity opacity-60 hover:opacity-100 z-10"
        aria-label="Previous slide"
      >
        <svg className="w-4 h-4" viewBox="0 0 532 532" fill="currentColor">
          <path d="M355.66 11.354c13.793-13.805 36.208-13.805 50.001 0 13.785 13.804 13.785 36.238 0 50.034L201.22 266l204.442 204.61c13.785 13.805 13.785 36.239 0 50.044-13.793 13.796-36.208 13.796-50.002 0a5994246.277 5994246.277 0 0 0-229.332-229.454 35.065 35.065 0 0 1-10.326-25.126c0-9.2 3.393-18.26 10.326-25.2C172.192 194.973 332.731 34.31 355.66 11.354Z"/>
        </svg>
      </button>

      {/* ✅ Small Right Arrow */}
      <button 
        onClick={scrollNext} 
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-7 h-7 rounded-full shadow-md flex items-center justify-center transition-opacity opacity-60 hover:opacity-100 z-10"
        aria-label="Next slide"
      >
        <svg className="w-4 h-4" viewBox="0 0 532 532" fill="currentColor">
          <path d="M176.34 520.646c-13.793 13.805-36.208 13.805-50.001 0-13.785-13.804-13.785-36.238 0-50.034L330.78 266 126.34 61.391c-13.785-13.805-13.785-36.239 0-50.044 13.793-13.796 36.208-13.796 50.002 0 22.928 22.947 206.395 206.507 229.332 229.454a35.065 35.065 0 0 1 10.326 25.126c0 9.2-3.393 18.26-10.326 25.2-45.865 45.901-206.404 206.564-229.332 229.52Z"/>
        </svg>
      </button>
    </div>
  );
};