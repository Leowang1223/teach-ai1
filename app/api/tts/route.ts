import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { text, rate = 0.95 } = await request.json();
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid text parameter' },
        { status: 400 }
      );
    }

    // For now, return a simple success response 
    // The client will use Web Speech API as fallback
    return NextResponse.json(
      { 
        message: 'Use client-side TTS fallback',
        text,
        rate
      },
      { status: 200 }
    );
    
  } catch (error) {
    console.error('TTS API error:', error);
    return NextResponse.json(
      { error: 'TTS API failed' },
      { status: 500 }
    );
  }
}
