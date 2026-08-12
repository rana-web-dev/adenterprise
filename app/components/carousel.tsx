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
              <div className="relative h-34 sm:h-120">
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
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-8 h-8 rounded-full shadow-lg"
      >
        ←
      </button>
      <button 
        onClick={scrollNext} 
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white w-8 h-8 rounded-full shadow-lg"
      >
        →
      </button>
    </div>
  );
};