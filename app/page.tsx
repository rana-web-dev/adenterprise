"use client"

import { ImageCarousel } from './components/carousel';

const slides = [
  {
    id: 1,
    imageUrl: '/images/slide1.svg',
    alt: 'Slide 1',
    title: 'Welcome to our store',
  },
  {
    id: 2,
    imageUrl: '/images/slide2.svg',
    alt: 'Slide 2',
    title: 'Summer Sale',
  },
  {
    id: 3,
    imageUrl: '/images/slide3.svg',
    alt: 'Slide 3',
    title: 'New Arrivals',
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