// app/page.tsx
import { ImageCarousel } from './components/carousel';
import { CategoryCarousel } from './components/category-carousel-server';
import { NewArrivalsCarousel } from './components/new-arrivals-server';
import { JustForYou } from './components/just-for-you-server';
import { connectDB } from '@/lib/mongo';
import { Slider } from '@/lib/models/slider';

export const revalidate = 60;

async function getSliderData() {
  try {
    await connectDB();
    const data = await Slider.findOne({}).sort({ createdAt: -1 }).lean();
    return {
      desktopSlides: Array.isArray(data?.desktopSlides) ? data.desktopSlides : [],
      phoneSlides: Array.isArray(data?.phoneSlides) ? data.phoneSlides : [],
    };
  } catch (error) {
    console.error('Failed to load slider data:', error);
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
  const sliderData = await getSliderData();

  const desktopSlides = normalizeSlides(sliderData.desktopSlides, defaultDesktopSlides);
  const mobileSlides = normalizeSlides(sliderData.phoneSlides, defaultMobileSlides);

  return (
    <>
      <style>{`
        @keyframes bannerSkeletonShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div className="container p-2 md:px-10">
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