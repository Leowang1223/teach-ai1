import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync } from 'fs';
import { readFile, unlink } from 'fs/promises';
import { join } from 'path';
import { createHash } from 'crypto';
import { tmpdir } from 'os';

// 環境變數 - 支援多種配置方式
const PIPER_BIN = process.env.PIPER_BIN || process.env.PIPER_EXECUTABLE || 'python';
const PIPER_MODEL_PATH = process.env.PIPER_MODEL_PATH || './tts-models/zh.onnx';
const PIPER_VOICE_JSON = process.env.PIPER_VOICE_JSON || '';
const USE_PYTHON_PIPER = process.env.USE_PYTHON_PIPER !== 'false'; // 預設使用 Python 版本

// 快取目錄
const CACHE_DIR = join(process.cwd(), '.next', 'cache', 'tts');

// 併發控制
const activeRequests = new Map<string, Promise<Buffer>>();
let activeProcesses = 0;
const MAX_CONCURRENT_PROCESSES = 2;
const processQueue: Array<() => void> = [];

// 初始化快取目錄
function ensureCacheDir() {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
}

// 生成快取檔案名
function getCacheKey(text: string, speed: number): string {
  const hash = createHash('sha1');
  hash.update(`${text}-${speed}`);
  return hash.digest('hex');
}

// 檢查 Piper 是否可用
async function checkPiperAvailable(): Promise<boolean> {
  try {
    let testCommand: string[];
    
    if (USE_PYTHON_PIPER) {
      // 使用 Python 版本：python -m piper --help
      testCommand = ['-m', 'piper', '--help'];
    } else {
      // 使用二進制版本：piper --help
      testCommand = ['--help'];
    }
    
    const child = spawn(PIPER_BIN, testCommand, { 
      stdio: 'pipe',
      timeout: 5000 
    });
    
    return new Promise((resolve) => {
      child.on('error', () => resolve(false));
      child.on('exit', (code) => resolve(code === 0));
      child.on('close', () => resolve(false));
    });
  } catch {
    return false;
  }
}

// 檢查模型檔案
function checkModelFiles(): boolean {
  return existsSync(PIPER_MODEL_PATH);
}

// 執行 Piper TTS
async function runPiper(text: string, speed: number): Promise<Buffer> {
  const cacheKey = getCacheKey(text, speed);
  const cacheFile = join(CACHE_DIR, `${cacheKey}.wav`);
  
  // 檢查快取
  if (existsSync(cacheFile)) {
    try {
      return await readFile(cacheFile);
    } catch (error) {
      console.warn('Cache file corrupted, regenerating:', error);
    }
  }
  
  // 併發去重：如果相同請求正在處理，等待結果
  if (activeRequests.has(cacheKey)) {
    return await activeRequests.get(cacheKey)!;
  }
  
  // 建立新的處理 Promise
  const processPromise = new Promise<Buffer>(async (resolve, reject) => {
    // 等待處理槽位
    if (activeProcesses >= MAX_CONCURRENT_PROCESSES) {
      await new Promise<void>((resolveQueue) => {
        processQueue.push(resolveQueue);
      });
    }
    
    activeProcesses++;
    
    try {
      const tmpFile = join(tmpdir(), `piper-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.wav`);
      const lengthScale = 1 / speed; // 速度轉換為長度縮放
      
      let command: string;
      let args: string[];
      
      if (USE_PYTHON_PIPER) {
        // 使用 Python 版本：python -m piper
        command = PIPER_BIN; // 通常是 'python'
        args = [
          '-m', 'piper',
          '--output-file', tmpFile,
          '--length-scale', lengthScale.toString()
        ];
        
        // Python 版本需要模型文件
        if (PIPER_MODEL_PATH && existsSync(PIPER_MODEL_PATH)) {
          args.push('--model', PIPER_MODEL_PATH);
        } else {
          // 如果沒有模型文件，嘗試使用數據目錄
          args.push('--data-dir', '.');
        }
      } else {
        // 使用二進制版本：piper
        command = PIPER_BIN;
        args = [
          '--model', PIPER_MODEL_PATH,
          '--output_file', tmpFile,
          '--length_scale', lengthScale.toString()
        ];
        
        // 如果有 voice config，加入參數
        if (PIPER_VOICE_JSON && existsSync(PIPER_VOICE_JSON)) {
          args.push('--config', PIPER_VOICE_JSON);
        }
      }
      
      // Windows 路徑處理：用引號包覆含空格的路徑
      const needsQuotes = (path: string) => path.includes(' ') && !path.startsWith('"');
      if (process.platform === 'win32') {
        for (let i = 0; i < args.length; i++) {
          if (needsQuotes(args[i])) {
            args[i] = `"${args[i]}"`;
          }
        }
      }
      
      console.log(`🔊 Piper TTS (${USE_PYTHON_PIPER ? 'Python' : 'Binary'}): "${text.substring(0, 50)}..."`, { speed, lengthScale });
      console.log(`Command: ${command} ${args.join(' ')}`);
      
      const child = spawn(command, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 30000
      });
      
      // 輸入文字
      child.stdin.write(text);
      child.stdin.end();
      
      let stderr = '';
      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      child.on('error', (error) => {
        reject(new Error(`Piper process error: ${error.message}`));
      });
      
      child.on('exit', async (code) => {
        if (code !== 0) {
          reject(new Error(`Piper exited with code ${code}: ${stderr}`));
          return;
        }
        
        try {
          // 讀取生成的音訊檔案
          const audioBuffer = await readFile(tmpFile);
          
          // 儲存到快取
          ensureCacheDir();
          await readFile(tmpFile).then(data => 
            require('fs/promises').writeFile(cacheFile, data)
          );
          
          // 清理臨時檔案
          try {
            await unlink(tmpFile);
          } catch (cleanupError) {
            console.warn('Failed to cleanup temp file:', cleanupError);
          }
          
          resolve(audioBuffer);
        } catch (fileError) {
          reject(new Error(`Failed to read generated audio: ${fileError.message}`));
        }
      });
      
    } catch (error) {
      reject(error);
    } finally {
      activeProcesses--;
      
      // 處理佇列中的下一個請求
      if (processQueue.length > 0) {
        const nextResolve = processQueue.shift()!;
        nextResolve();
      }
    }
  });
  
  // 加入活動請求快取
  activeRequests.set(cacheKey, processPromise);
  
  try {
    const result = await processPromise;
    return result;
  } finally {
    // 清理活動請求快取
    activeRequests.delete(cacheKey);
  }
}

export async function POST(request: NextRequest) {
  try {
    // 解析請求
    const { text, speed = 0.95 } = await request.json();
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid text parameter' },
        { status: 400 }
      );
    }
    
    if (text.length > 1000) {
      return NextResponse.json(
        { error: 'Text too long (max 1000 characters)' },
        { status: 400 }
      );
    }
    
    if (speed < 0.5 || speed > 2.0) {
      return NextResponse.json(
        { error: 'Speed must be between 0.5 and 2.0' },
        { status: 400 }
      );
    }
    
    // 檢查 Piper 可用性
    const [piperAvailable, modelAvailable] = await Promise.all([
      checkPiperAvailable(),
      Promise.resolve(checkModelFiles())
    ]);
    
    if (!piperAvailable) {
      return NextResponse.json(
        { error: 'piper not available' },
        { status: 503 }
      );
    }
    
    if (!modelAvailable) {
      return NextResponse.json(
        { error: 'piper model not found' },
        { status: 503 }
      );
    }
    
    // 生成音訊
    const audioBuffer = await runPiper(text, speed);
    
    // 回傳音訊檔案
    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': audioBuffer.length.toString(),
        'Cache-Control': 'public, max-age=3600', // 1小時快取
      },
    });
    
  } catch (error) {
    console.error('Piper TTS error:', error);
    
    return NextResponse.json(
      { 
        error: 'TTS generation failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
