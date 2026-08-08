// app/lib/trackedEvents.ts

/**
 * Check if an event has been tracked in this session
 */
export function hasTrackedEvent(eventKey: string): boolean {
  if (typeof window === 'undefined') return false;
  
  try {
    const tracked = sessionStorage.getItem('fb_tracked_events');
    if (!tracked) return false;
    
    const trackedEvents = JSON.parse(tracked) as string[];
    const found = trackedEvents.includes(eventKey);
    
    // ✅ Debug log
    console.log('[Debug] hasTrackedEvent:', eventKey, '->', found);
    
    return found;
  } catch {
    return false;
  }
}

/**
 * Mark an event as tracked in this session
 */
export function markEventTracked(eventKey: string): void {
  if (typeof window === 'undefined') return;
  
  try {
    const tracked = sessionStorage.getItem('fb_tracked_events');
    const trackedEvents = tracked ? JSON.parse(tracked) as string[] : [];
    
    if (!trackedEvents.includes(eventKey)) {
      trackedEvents.push(eventKey);
      sessionStorage.setItem('fb_tracked_events', JSON.stringify(trackedEvents));
      console.log('[Debug] markEventTracked:', eventKey, '-> Added');
    } else {
      console.log('[Debug] markEventTracked:', eventKey, '-> Already exists');
    }
  } catch {
    // Ignore errors
  }
}

/**
 * Clear all tracked events (for testing)
 */
export function clearTrackedEvents(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('fb_tracked_events');
  console.log('[Debug] Cleared all tracked events');
}

/**
 * Clear tracking for a specific event
 */
export function clearTrackedEvent(eventKey: string): void {
  if (typeof window === 'undefined') return;
  
  try {
    const tracked = sessionStorage.getItem('fb_tracked_events');
    if (!tracked) return;
    
    const trackedEvents = JSON.parse(tracked) as string[];
    const filtered = trackedEvents.filter(key => key !== eventKey);
    sessionStorage.setItem('fb_tracked_events', JSON.stringify(filtered));
    console.log('[Debug] Cleared event:', eventKey);
  } catch {
    // Ignore errors
  }
}