// app/api/fb-conversions/route.ts
import { NextRequest, NextResponse } from 'next/server';

interface FacebookEventPayload {
  eventName: string;
  eventData: Record<string, any>;
  eventId: string;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
  };
  fbc?: string;
  fbp?: string;
}

// ✅ ADD THIS HELPER FUNCTION
function getFacebookCookies(request: NextRequest): { fbc: string; fbp: string } {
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

export async function POST(request: NextRequest) {
  try {
    // Parse the request body
    const body: FacebookEventPayload = await request.json();
    const { eventName, eventData, eventId, userData, fbc: bodyFbc, fbp: bodyFbp } = body;

    // ✅ Get Facebook cookies from request
    const { fbc: cookieFbc, fbp: cookieFbp } = getFacebookCookies(request);

    // ✅ Use fbc/fbp from body or cookies
    const fbc = bodyFbc || cookieFbc;
    const fbp = bodyFbp || cookieFbp;
    

    // Validate required fields
    if (!eventName || !eventData || !eventId) {
      return NextResponse.json(
        { 
          error: 'Missing required fields', 
          required: ['eventName', 'eventData', 'eventId'] 
        },
        { status: 400 }
      );
    }

    // Get Facebook configuration from environment variables
    const accessToken = process.env.FB_ACCESS_TOKEN;
    const pixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;

    if (!accessToken || !pixelId) {
      console.error('Facebook Pixel configuration missing');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Get client information for deduplication
    const clientIp = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     '0.0.0.0';
    
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    const referer = request.headers.get('referer') || request.headers.get('referrer') || '';

    // Prepare user data for Facebook
    const facebookUserData: Record<string, any> = {
      client_ip_address: clientIp,
      client_user_agent: userAgent,
    };

    if (fbc) {
      facebookUserData.fbc = fbc;
    }
    if (fbp) {
      facebookUserData.fbp = fbp;
    }

    // Add customer data if available (for better deduplication)
    if (userData) {
      if (userData.email) {
        // Facebook requires hashed email
        const crypto = await import('crypto');
        facebookUserData.em = [crypto.createHash('sha256').update(userData.email.toLowerCase().trim()).digest('hex')];
      }
      if (userData.phone) {
        const crypto = await import('crypto');
        facebookUserData.ph = [crypto.createHash('sha256').update(userData.phone.replace(/\D/g, '')).digest('hex')];
      }
      if (userData.firstName || userData.lastName) {
        const crypto = await import('crypto');
        const fullName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
        if (fullName) {
          facebookUserData.ct = [crypto.createHash('sha256').update(fullName).digest('hex')];
        }
      }
    }

    // Build the event payload for Facebook Conversions API
    const payload = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_source_url: referer || request.url,
          action_source: 'website',
          event_id: eventId, // CRITICAL: Same ID for deduplication!
          user_data: facebookUserData,
          custom_data: {
            ...eventData,
            // Add the event ID to custom data for debugging
            deduplication_id: eventId,
          },
        },
      ],
    };

     console.log('[Conversions API] Sending event:', {
      eventName,
      eventId,
      pixelId,
      actionSource: 'website',
      hasFbc: !!fbc,   // ✅ Shows if fbc was sent
      hasFbp: !!fbp,   // ✅ Shows if fbp was sent
    });

    // Log the payload for debugging (remove in production)
    console.log('[Conversions API] Sending event:', {
      eventName,
      eventId,
      pixelId,
      actionSource: 'website',
    });

    // Send to Facebook Conversions API
    const response = await fetch(
      `https://graph.facebook.com/v20.0/${pixelId}/events?access_token=${accessToken}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    // Check if the request was successful
    if (!response.ok) {
      console.error('Facebook API error:', {
        status: response.status,
        statusText: response.statusText,
        result: result,
      });
      
      return NextResponse.json(
        { 
          error: 'Facebook API error', 
          details: result,
          status: response.status 
        },
        { status: response.status }
      );
    }

    // Success response
    return NextResponse.json({
      success: true,
      eventId: eventId,
      eventName: eventName,
      deduplicated: true,
      facebookResponse: result,
    });

  } catch (error) {
    console.error('[Conversions API] Error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to send event', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}