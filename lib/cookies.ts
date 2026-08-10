// app/lib/cookies.ts

/**
 * Get Facebook cookies from request headers
 * Works in server components and API routes
 */
export function getFacebookCookies(request: Request): { fbc: string; fbp: string } {
  const cookieHeader = request.headers.get('cookie') || '';
  
  const getCookie = (name: string): string => {
    const match = cookieHeader.match(new RegExp(name + '=([^;]+)'));
    return match ? decodeURIComponent(match[1]) : '';
  };
  
  return {
    fbc: getCookie('_fbc'),
    fbp: getCookie('_fbp'),
  };
}

/**
 * Get Facebook cookies from browser (client-side)
 * Use this in client components
 */
export function getFacebookCookiesClient(): { fbc: string; fbp: string } {
  if (typeof document === 'undefined') {
    return { fbc: '', fbp: '' };
  }
  
  const getCookie = (name: string): string => {
    const match = document.cookie.match(new RegExp(name + '=([^;]+)'));
    return match ? decodeURIComponent(match[1]) : '';
  };
  
  return {
    fbc: getCookie('_fbc'),
    fbp: getCookie('_fbp'),
  };
}