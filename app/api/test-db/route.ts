// app/api/test-db/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';

export async function GET() {
  try {
    console.log('🔍 Testing MongoDB...');
    
    // ✅ Set a timeout so it doesn't hang forever
    const timeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout after 5 seconds')), 5000);
    });
    
    await Promise.race([connectDB(), timeout]);
    
    return NextResponse.json({
      success: true,
      message: '✅ MongoDB connected successfully!',
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    return NextResponse.json({
      success: false,
      error: error.message || 'Connection failed'
    }, { status: 500 });
  }
}