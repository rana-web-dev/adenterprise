// app/lib/pixel.ts
'use client';

import { generateEventId } from './eventId';

declare global {
  interface Window {
    fbq: any;
  }
}

export function trackEvent(
  eventName: string, 
  data?: Record<string, any>, 
  customEventId?: string
): string | undefined {
  if (typeof window === 'undefined' || !window.fbq) {
    console.warn('Facebook Pixel not initialized');
    return undefined;
  }

  const eventId = customEventId || generateEventId();

  try {
    window.fbq('track', eventName, data || {}, { eventID: eventId });
    console.log('[Facebook Pixel] Tracked:', eventName, { eventId, data });
    return eventId;
  } catch (error) {
    console.error('[Facebook Pixel] Error tracking event:', error);
    return undefined;
  }
}

// ✅ Updated to BDT currency
export function trackViewContent(
  product: {
    id: string;
    name: string;
    price: number;
    category?: string;
  },
  customEventId?: string
): string | undefined {
  return trackEvent('ViewContent', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value: product.price,
    currency: 'BDT', // ✅ Changed to BDT
  }, customEventId);
}

// ✅ Add to Cart with BDT
export function trackAddToCart(
  product: {
    id: string;
    name: string;
    price: number;
    quantity?: number;
    category?: string;
  },
  customEventId?: string
): string | undefined {
  return trackEvent('AddToCart', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value: product.price * (product.quantity || 1),
    currency: 'BDT', // ✅ Changed to BDT
    quantity: product.quantity || 1,
  }, customEventId);
}

// ✅ Purchase with BDT
export function trackPurchase(
  orderData: {
    orderId: string;
    value: number;
    currency?: string;
    content_ids?: string[];
    content_name?: string;
    [key: string]: any;
  },
  customEventId?: string
): string | undefined {
  const { orderId, value, currency = 'BDT', ...rest } = orderData; // ✅ Default to BDT
  
  const eventId = customEventId || `order_${orderId}`;
  
  return trackEvent('Purchase', {
    value,
    currency,
    ...rest,
  }, eventId);
}

// ✅ Initiate Checkout with BDT
export function trackInitiateCheckout(
  cartData: {
    value: number;
    currency?: string;
    content_ids?: string[];
    num_items?: number;
  },
  customEventId?: string
): string | undefined {
  return trackEvent('InitiateCheckout', {
    ...cartData,
    currency: cartData.currency || 'BDT', // ✅ Changed to BDT
  }, customEventId);
}

// ✅ Search with BDT
export function trackSearch(
  searchQuery: string,
  resultsCount?: number,
  customEventId?: string
): string | undefined {
  return trackEvent('Search', {
    search_string: searchQuery,
    results_count: resultsCount,
  }, customEventId);
}