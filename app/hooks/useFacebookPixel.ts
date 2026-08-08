// app/hooks/useFacebookPixel.ts
'use client';

import { trackEvent, trackPurchase, trackAddToCart, trackViewContent, trackInitiateCheckout, trackSearch } from '@/lib/pixel';

interface UseFacebookPixelReturn {
  trackEvent: (eventName: string, data?: Record<string, any>, customEventId?: string) => string | undefined;
  trackPurchase: (orderData: {
    orderId: string;
    value: number;
    currency?: string;
    content_ids?: string[];
    content_name?: string;
    [key: string]: any;
  }) => string | undefined;
  trackAddToCart: (product: {
    id: string;
    name: string;
    price: number;
    quantity?: number;
    category?: string;
  }) => string | undefined;
  trackViewContent: (product: {
    id: string;
    name: string;
    price: number;
    category?: string;
  }) => string | undefined;
  trackInitiateCheckout: (cartData: {
    value: number;
    currency?: string;
    content_ids?: string[];
    num_items?: number;
  }) => string | undefined;
  trackSearch: (searchQuery: string, resultsCount?: number) => string | undefined;
}

/**
 * Custom hook for using Facebook Pixel in your components
 * Provides easy access to all tracking functions
 */
export function useFacebookPixel(): UseFacebookPixelReturn {
  return {
    trackEvent,
    trackPurchase,
    trackAddToCart,
    trackViewContent,
    trackInitiateCheckout,
    trackSearch,
  };
}