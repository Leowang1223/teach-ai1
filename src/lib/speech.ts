// 語音識別相關類型聲明
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// 語音識別結果類型
export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
}

// 語音識別選項
export interface SpeechRecognitionOptions {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
}

// 檢查瀏覽器是否支援語音識別
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

// 語音識別功能
export function startSpeechRecognition(options: SpeechRecognitionOptions = {}): Promise<SpeechRecognitionResult> {
  return new Promise((resolve, reject) => {
    // 檢查瀏覽器支援
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      reject(new Error('瀏覽器不支援語音識別功能'));
      return;
    }

    const recognition = new SpeechRecognition();
    
    // 設定選項
    recognition.lang = options.language || 'zh-CN';
    recognition.continuous = options.continuous || false;
    recognition.interimResults = options.interimResults || false;

    recognition.onresult = (event: any) => {
      const result = event.results[0];
      if (result.isFinal) {
        resolve({
          transcript: result[0].transcript,
          confidence: result[0].confidence
        });
      }
    };

    recognition.onerror = (event: any) => {
      reject(new Error(`語音識別錯誤: ${event.error}`));
    };

    recognition.onend = () => {
      // 識別結束
    };

    // 開始識別
    recognition.start();
  });
}

// 停止語音識別
export function stopSpeechRecognition(): void {
  // 這裡可以添加停止邏輯，但目前簡化處理
}

// 基本語音合成功能
export function speak(text: string, options: { language?: string; rate?: number; pitch?: number } = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject(new Error('瀏覽器不支援語音合成功能'));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.language || 'zh-CN';
    utterance.rate = options.rate || 1;
    utterance.pitch = options.pitch || 1;

    utterance.onend = () => resolve();
    utterance.onerror = (event) => reject(new Error(`語音合成錯誤: ${event.error}`));

    window.speechSynthesis.speak(utterance);
  });
}
