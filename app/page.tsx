// app/page.tsx
import { ImageCarousel } from './components/carousel';
import { CategoryCarousel } from './components/category-carousel-server';
import { NewArrivalsCarousel } from './components/new-arrivals-server';
import { JustForYou } from './components/just-for-you-server';

// ✅ Directly use the API to fetch data
async function getSliderData() {
  try {
    const response = await fetch('http://localhost:3000/api/slider', {
      next: { revalidate: 60 } // ISR: Revalidate every 60 seconds
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch slider');
    }
    
    const data = await response.json();
    return {
      desktopSlides: data.desktopSlides || [],
      phoneSlides: data.phoneSlides || [],
    };
  } catch (error) {
    console.error('Failed to fetch slider:', error);
    return { desktopSlides: [], phoneSlides: [] };
  }
}

// ✅ Fallback slides (if API fails)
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

function normalizeSlides(slides: Array<{ url?: string }> = [], fallback: typeof defaultDesktopSlides) {
  const normalized = slides
    .filter((slide) => typeof slide?.url === 'string' && slide.url.trim().length > 0)
    .map((slide, index) => ({
      id: index + 1,
      imageUrl: slide.url || '',
      alt: `Slide ${index + 1}`,
    }));

  return normalized.length > 0 ? normalized : fallback;
}

export default async function HomePage() {
  // ✅ Fetch slider data from API
  const sliderData = await getSliderData();

  // ✅ Normalize slides
  const desktopSlides = normalizeSlides(sliderData.desktopSlides, defaultDesktopSlides);
  const mobileSlides = normalizeSlides(sliderData.phoneSlides, defaultMobileSlides);

  console.log('Desktop Slides:', desktopSlides); // ✅ Debug: Check terminal

  return (
    <>
      <style>{`
        @keyframes bannerSkeletonShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div className="container p-2 md:px-10">
        {/* ✅ Carousel with dynamic slides */}
        <ImageCarousel 
          desktopSlides={desktopSlides} 
          mobileSlides={mobileSlides} 
          autoplay={true} 
        />
        <div className="mt-10">
          <CategoryCarousel title="Featured Categories" />
        </div>
        <div className="mt-10">
          <NewArrivalsCarousel title="New Arrivals" limit={8} />
        </div>
        <div className="mt-10">
          <JustForYou title="Just for You" limit={8} />
        </div>
      </div>
    </>
  );
}