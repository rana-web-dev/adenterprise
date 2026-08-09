// app/lib/eventId.ts

/**
 * Generates a unique event ID for Facebook Pixel deduplication
 * This ensures browser and server events are counted only once
 */
export function generateEventId(): string {
  // Using timestamp + random string for uniqueness
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `evt_${timestamp}_${random}`;
}

/**
 * Generates a deterministic event ID based on order/transaction ID
 * Use this for purchase events to ensure perfect deduplication
 */
export function generateEventIdFromOrder(orderId: string): string {
  return `order_${orderId}`;
}

/**
 * Checks if an event ID is valid
 */
export function isValidEventId(eventId: string): boolean {
  if (!eventId) return false;
  return eventId.length > 0;
}