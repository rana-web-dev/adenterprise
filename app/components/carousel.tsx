"use client"

import React from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Image from 'next/image';
import Autoplay from 'embla-carousel-autoplay';

interface Slide {
  id: number;
  imageUrl: string;
  alt: string;
  title?: string;
  description?: string;
}

interface ImageCarouselProps {
  slides: Slide[];
  autoplay?: boolean;
}

export const ImageCarousel: React.FC<ImageCarouselProps> = ({ 
  slides, 
  autoplay = false 
}) => {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
      slidesToScroll: 1,
    },
    autoplay ? [Autoplay({ delay: 4000, stopOnInteraction: true })] : []
  );

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  return (
    <div className="embla relative">
      <div className="embla__viewport overflow-hidden" ref={emblaRef}>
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
                />
                {(slide.title || slide.description) && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-4">
                    {slide.title && <h3 className="text-lg font-bold">{slide.title}</h3>}
                    {slide.description && <p className="text-sm">{slide.description}</p>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Navigation Buttons */}
      <button 
        onClick={scrollPrev} 
        className="flex justify-center items-center absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-8 h-8 rounded-full shadow-lg"
      >
       <svg className="categories-embla__button__svg" viewBox="0 0 532 532">
        <path
          fill="currentColor"
          d="M355.66 11.354c13.793-13.805 36.208-13.805 50.001 0 13.785 13.804 13.785 36.238 0 50.034L201.22 266l204.442 204.61c13.785 13.805 13.785 36.239 0 50.044-13.793 13.796-36.208 13.796-50.002 0a5994246.277 5994246.277 0 0 0-229.332-229.454 35.065 35.065 0 0 1-10.326-25.126c0-9.2 3.393-18.26 10.326-25.2C172.192 194.973 332.731 34.31 355.66 11.354Z"
        />
      </svg>
      </button>
      <button 
        onClick={scrollNext} 
        className="flex justify-center items-center absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-8 h-8 rounded-full shadow-lg"
      >
       <svg className="categories-embla__button__svg" viewBox="0 0 532 532">
        <path
          fill="currentColor"
          d="M176.34 520.646c-13.793 13.805-36.208 13.805-50.001 0-13.785-13.804-13.785-36.238 0-50.034L330.78 266 126.34 61.391c-13.785-13.805-13.785-36.239 0-50.044 13.793-13.796 36.208-13.796 50.002 0 22.928 22.947 206.395 206.507 229.332 229.454a35.065 35.065 0 0 1 10.326 25.126c0 9.2-3.393 18.26-10.326 25.2-45.865 45.901-206.404 206.564-229.332 229.52Z"
        />
      </svg>
      </button>
    </div>
  );
};