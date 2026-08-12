"use client"

import { ImageCarousel } from './components/carousel';

const slides = [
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

export default function Home() {
  return (
    <div className="container p-2">
      {/* Pass the slides prop */}
      <ImageCarousel slides={slides} autoplay={true} />
    </div>
  );
}