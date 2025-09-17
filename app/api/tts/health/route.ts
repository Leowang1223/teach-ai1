import { NextRequest, NextResponse } from 'next/server';
import { existsSync } from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(request: NextRequest) {
  try {
    // Check if Piper TTS is available
    const piperBin = process.env.PIPER_BIN || 'piper';
    const modelPath = process.env.PIPER_MODEL_PATH;
    
    // Quick health check for Piper
    let piperAvailable = false;
    
    if (modelPath && existsSync(modelPath)) {
      try {
        // Try to run piper with --help to see if it's working
        const { stdout, stderr } = await execAsync(`${piperBin} --help`, { timeout: 3000 });
        piperAvailable = !stderr.includes('command not found') && !stderr.includes('not found');
      } catch (error) {
        console.warn('Piper health check failed:', error);
        piperAvailable = false;
      }
    }

    // Check Web Speech API availability (browser-side feature)
    const webSpeechAvailable = true; // Always available as fallback

    return NextResponse.json({
      ok: piperAvailable || webSpeechAvailable,
      engine: piperAvailable ? 'piper' : 'webspeech',
      piper: {
        available: piperAvailable,
        binPath: piperBin,
        modelPath: modelPath || null
      },
      webspeech: {
        available: webSpeechAvailable
      },
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('TTS health check error:', error);
    return NextResponse.json({
      ok: false,
      engine: 'webspeech',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: Date.now()
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // Same as GET for convenience
  return GET(request);
}
