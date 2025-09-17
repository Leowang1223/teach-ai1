console.log('🚀 开始 TTS API 测试...');

// 测试 Piper API 可用性
async function testPiperAPI() {
  try {
    console.log('📡 调用 Piper API...');
    
    const response = await fetch('/api/tts/piper', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: '测试中文语音合成',
        speed: 1.0
      }),
    });
    
    console.log('📥 API 响应状态:', response.status, response.statusText);
    console.log('📋 响应头:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      console.log('✅ Piper API 连接成功!');
      const audioBlob = await response.blob();
      console.log('🎵 音频文件大小:', audioBlob.size, 'bytes');
      console.log('🎵 音频类型:', audioBlob.type);
      
      // 尝试播放
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      
      audio.onloadeddata = () => {
        console.log('🎧 音频已加载，开始播放...');
        audio.play().then(() => {
          console.log('🔊 Piper TTS 播放成功!');
        }).catch(error => {
          console.error('❌ 播放失败:', error);
        });
      };
      
      audio.onended = () => {
        console.log('✅ 音频播放完成');
        URL.revokeObjectURL(audioUrl);
      };
      
    } else {
      const errorText = await response.text();
      console.error('❌ Piper API 失败:', response.status, errorText);
    }
    
  } catch (error) {
    console.error('❌ 网络错误:', error);
  }
}

// 测试 Web Speech API
function testWebSpeechAPI() {
  console.log('🎤 测试 Web Speech API...');
  
  if (!('speechSynthesis' in window)) {
    console.error('❌ 浏览器不支持 Web Speech API');
    return;
  }
  
  const utterance = new SpeechSynthesisUtterance('这是 Web Speech API 测试');
  utterance.lang = 'zh-CN';
  utterance.rate = 0.9;
  
  utterance.onstart = () => {
    console.log('🔊 Web Speech 开始播放');
  };
  
  utterance.onend = () => {
    console.log('✅ Web Speech 播放完成');
  };
  
  utterance.onerror = (error) => {
    console.error('❌ Web Speech 错误:', error);
  };
  
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// 测试音频库引擎切换
async function testAudioLibrary() {
  try {
    console.log('📚 测试音频库...');
    
    // 动态导入
    const audioModule = await import('/src/lib/audio.js');
    const { ttsPlayZh, getTTSEngine, setTTSEngine } = audioModule;
    
    console.log('🔧 当前引擎:', getTTSEngine());
    
    // 测试引擎切换
    setTTSEngine('piper');
    console.log('🔄 切换到 Piper 引擎');
    
    await ttsPlayZh('音频库测试，引擎自动切换');
    
    console.log('✅ 音频库测试完成，最终引擎:', getTTSEngine());
    
  } catch (error) {
    console.error('❌ 音频库测试失败:', error);
  }
}

// 创建测试按钮
function createTestButtons() {
  const container = document.createElement('div');
  container.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 2px solid #333;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    z-index: 9999;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    min-width: 250px;
  `;
  
  container.innerHTML = `
    <h3 style="margin: 0 0 15px 0; color: #333;">🎵 TTS 测试面板</h3>
    <button id="test-piper" style="display: block; width: 100%; margin-bottom: 10px; padding: 10px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">
      测试 Piper API
    </button>
    <button id="test-webspeech" style="display: block; width: 100%; margin-bottom: 10px; padding: 10px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">
      测试 Web Speech
    </button>
    <button id="test-library" style="display: block; width: 100%; margin-bottom: 10px; padding: 10px; background: #9C27B0; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">
      测试音频库
    </button>
    <button id="clear-console" style="display: block; width: 100%; padding: 10px; background: #FF5722; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">
      清空控制台
    </button>
  `;
  
  document.body.appendChild(container);
  
  // 绑定事件
  document.getElementById('test-piper').addEventListener('click', testPiperAPI);
  document.getElementById('test-webspeech').addEventListener('click', testWebSpeechAPI);
  document.getElementById('test-library').addEventListener('click', testAudioLibrary);
  document.getElementById('clear-console').addEventListener('click', () => console.clear());
}

// 页面加载完成后执行
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createTestButtons);
} else {
  createTestButtons();
}

console.log('✅ TTS 测试工具已加载，请使用右上角测试面板');
console.log('💡 可以打开浏览器开发者工具查看详细日志');
