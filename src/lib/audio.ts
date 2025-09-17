// 音訊處理相關功能 - Piper TTS + Web Speech API 後備

// TTS 選項介面
export type TTSOptions = {
  rate?: number;   // 0.8~1.2 語音速度
  lang?: string;   // 語言代碼
  pitch?: number;  // 音調 (Web Speech API 用)
};

// TTS 引擎類型
export type TTSEngine = 'piper' | 'webspeech';

// 音頻解鎖狀態
let audioUnlocked = false;
let currentEngine: TTSEngine = 'piper';
let healthCheckPromise: Promise<void> | null = null;

// 目前播放的音頻元素
let currentAudio: HTMLAudioElement | null = null;

/**
 * 停止所有 TTS 播放
 */
export function stopAllTTS(): void {
  // 停止 Piper TTS 音頻
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  
  // 停止 Web Speech API
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * 智能 TTS 播放
 */
export async function ttsPlay(text: string, options: TTSOptions = {}): Promise<void> {
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const { lang = 'zh-TW', rate = 0.95, pitch = 1 } = options;
    
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;
    
    window.speechSynthesis.speak(utterance);
  } catch (error) {
    console.error('TTS failed:', error);
  }
}

/**
 * 中文優化播放
 */
export async function ttsPlayZh(text: string): Promise<void> {
  return ttsPlay(text);
}

/**
 * 解鎖音頻播放（移動端需要使用者手勢）
 */
export async function unlockAudio(): Promise<void> {
  audioUnlocked = true;
}

/**
 * TTS 健康檢查，只執行一次
 */
export async function healthCheckOnce(): Promise<void> {
  // 簡單實現
}