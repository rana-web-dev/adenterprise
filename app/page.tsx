"use client"

import { useEffect, useState } from 'react';
import { ImageCarousel } from './components/carousel';
import { FeaturedCategoriesCarousel } from './components/category-carousel';
import { NewArrivalProductsCarousel } from './components/new-arrivals-carousel';
import { JustForYou } from './components/just-for-you';

const defaultDesktopSlides = [
  {
    id: 1,
    imageUrl: 'https://as-enterprise-images-videos.s3.us-east-1.amazonaws.com/static-images/turbo-portable-fan-desktop.webp',
    alt: 'Turbo Portable Fan',
  },
  {
    id: 2,
    imageUrl: 'https://as-enterprise-images-videos.s3.us-east-1.amazonaws.com/static-images/solar+light.webp',
    alt: 'Solar Light',
  },
];

const defaultMobileSlides = [
  {
    id: 1,
    imageUrl: 'https://as-enterprise-images-videos.s3.us-east-1.amazonaws.com/static-images/mini-fan.webp',
    alt: 'Mini Fan',
  },
  {
    id: 2,
    imageUrl: 'https://as-enterprise-images-videos.s3.us-east-1.amazonaws.com/static-images/solar_light.webp',
    alt: 'Solar Light',
  },
];

function normalizeSlides(slides: Array<{ url?: string; imageUrl?: string }> = [], fallback: typeof defaultDesktopSlides) {
  const normalized = slides
    .filter((slide) => typeof slide?.url === 'string' || typeof slide?.imageUrl === 'string')
    .map((slide, index) => ({
      id: index + 1,
      imageUrl: slide.url || slide.imageUrl || '',
      alt: `Slide ${index + 1}`,
    }))
    .filter((slide) => slide.imageUrl.trim().length > 0);

  return normalized.length > 0 ? normalized : fallback;
}

export default function Home() {
  const [isPhoneOnly, setIsPhoneOnly] = useState(false);
  const [desktopSlides, setDesktopSlides] = useState(defaultDesktopSlides);
  const [mobileSlides, setMobileSlides] = useState(defaultMobileSlides);
  const [isSliderLoading, setIsSliderLoading] = useState(true);
  const bannerSkeletonStyle = {
    background: 'linear-gradient(90deg, #e2e8f0 25%, #f8fafc 50%, #e2e8f0 75%)',
    backgroundSize: '200% 100%',
    animation: 'bannerSkeletonShimmer 1.35s ease-in-out infinite',
  } as const;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');

    const updateView = () => setIsPhoneOnly(mediaQuery.matches);
    updateView();

    mediaQuery.addEventListener('change', updateView);
    return () => mediaQuery.removeEventListener('change', updateView);
  }, []);

  useEffect(() => {
    const fetchSliderImages = async () => {
      try {
        setIsSliderLoading(true);
        const response = await fetch('/api/slider');
        if (!response.ok) return;

        const data = await response.json().catch(() => ({}));
        setDesktopSlides(normalizeSlides(data?.desktopSlides, defaultDesktopSlides));
        setMobileSlides(normalizeSlides(data?.phoneSlides, defaultMobileSlides));
      } catch (error) {
        console.error('Failed to fetch slider images:', error);
      } finally {
        setIsSliderLoading(false);
      }
    };

    void fetchSliderImages();
  }, []);

  const slides = isPhoneOnly ? mobileSlides : desktopSlides;

  return (
    <>
      <style>{`
        @keyframes bannerSkeletonShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div className="container p-2 md:px-10">
        {isSliderLoading ? (
          <div className="relative h-50 overflow-hidden rounded-lg bg-slate-200 sm:h-70 md:h-86 lg:h-110">
            <div className="absolute inset-0" style={bannerSkeletonStyle} />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
          </div>
        ) : (
          <ImageCarousel slides={slides} autoplay={true} />
        )}
        <div className="mt-10">
        <FeaturedCategoriesCarousel />
      </div>
      <div className="mt-10">
        <NewArrivalProductsCarousel />
      </div>
        <div className="mt-10">
          <JustForYou />
        </div>
      </div>
    </>
  );
}