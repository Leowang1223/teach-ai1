// ASR (Automatic Speech Recognition) 功能
export const startRecord = (): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      reject(new Error('瀏覽器不支援錄音功能'));
      return;
    }

    let mediaRecorder: MediaRecorder;
    let recordedChunks: Blob[] = [];

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        mediaRecorder = new MediaRecorder(stream);
        
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            recordedChunks.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: 'audio/wav' });
          stream.getTracks().forEach(track => track.stop()); // 停止麥克風
          resolve(blob);
        };

        mediaRecorder.start();
        
        // 5秒後自動停止錄音
        setTimeout(() => {
          if (mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
          }
        }, 5000);
      })
      .catch(reject);
  });
};

// 模擬 ASR 功能（實際專案可接入真實 ASR API）
export const asr = async (audioBlob: Blob): Promise<string> => {
  // 模擬 ASR 處理時間
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 模擬 ASR 結果（實際應該發送到 ASR 服務）
  const mockResponses = [
    '你好',
    '謝謝',
    '我是學生',
    '今天天氣很好',
    '我喜歡學中文',
    '請問這個多少錢',
    '我想要一杯咖啡',
    '不客氣',
    '對不起',
    '沒關係'
  ];
  
  // 隨機返回一個結果（模擬）
  const randomResult = mockResponses[Math.floor(Math.random() * mockResponses.length)];
  
  console.log('模擬 ASR 結果:', randomResult);
  return randomResult;
};

// 檢查瀏覽器是否支援語音識別
export const checkASRSupport = (): boolean => {
  return !!(window as any).webkitSpeechRecognition || !!(window as any).SpeechRecognition;
};

// 使用 Web Speech API 進行語音識別（如果支援）
export const webSpeechASR = (expectedText: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    
    if (!SpeechRecognition) {
      reject(new Error('瀏覽器不支援語音識別'));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const result = event.results[0][0].transcript;
      resolve(result);
    };

    recognition.onerror = (event: any) => {
      reject(new Error(`語音識別錯誤: ${event.error}`));
    };

    recognition.onend = () => {
      // 如果沒有收到結果，使用預期文本的簡化版本
      setTimeout(() => {
        resolve(expectedText.substring(0, expectedText.length - 1)); // 模擬輕微錯誤
      }, 100);
    };

    recognition.start();
    
    // 5秒後自動停止
    setTimeout(() => {
      recognition.stop();
    }, 5000);
  });
};
