// 测试 Piper TTS API
async function testPiperAPI() {
  try {
    console.log('🎵 测试 Piper TTS API...');
    
    const response = await fetch('/api/tts/piper', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: '你好，这是 Piper TTS 测试',
        voice: 'zh_CN-huayan-medium'
      }),
    });
    
    if (response.ok) {
      console.log('✅ Piper API 响应成功');
      console.log('Content-Type:', response.headers.get('content-type'));
      console.log('Content-Length:', response.headers.get('content-length'));
      
      // 获取音频数据并播放
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      
      console.log('🔊 播放 Piper TTS 音频...');
      await audio.play();
      
      audio.addEventListener('ended', () => {
        console.log('✅ Piper TTS 播放完成');
        URL.revokeObjectURL(audioUrl);
      });
      
    } else {
      console.error('❌ Piper API 错误:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('错误详情:', errorText);
    }
  } catch (error) {
    console.error('❌ Piper API 测试失败:', error);
  }
}

// 测试音频库的引擎切换
async function testAudioEngines() {
  try {
    console.log('🔄 测试音频引擎切换...');
    
    // 引入音频库
    const { ttsPlayZh } = await import('/src/lib/audio.js');
    
    console.log('🎵 测试 TTS 播放...');
    await ttsPlayZh('这是音频引擎测试，你好');
    
    console.log('✅ 音频引擎测试完成');
  } catch (error) {
    console.error('❌ 音频引擎测试失败:', error);
  }
}

// 在页面加载后执行测试
document.addEventListener('DOMContentLoaded', () => {
  // 添加测试按钮到页面
  const testContainer = document.createElement('div');
  testContainer.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 2px solid #007acc;
    border-radius: 8px;
    padding: 15px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    z-index: 9999;
    font-family: monospace;
  `;
  
  testContainer.innerHTML = `
    <h3 style="margin: 0 0 10px 0; color: #007acc;">🎵 Piper TTS 测试</h3>
    <button id="test-piper-api" style="display: block; width: 100%; margin-bottom: 8px; padding: 8px; background: #007acc; color: white; border: none; border-radius: 4px; cursor: pointer;">
      测试 Piper API
    </button>
    <button id="test-audio-engines" style="display: block; width: 100%; padding: 8px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer;">
      测试音频引擎
    </button>
    <div id="test-log" style="margin-top: 10px; font-size: 12px; max-height: 200px; overflow-y: auto;"></div>
  `;
  
  document.body.appendChild(testContainer);
  
  // 绑定按钮事件
  document.getElementById('test-piper-api').addEventListener('click', testPiperAPI);
  document.getElementById('test-audio-engines').addEventListener('click', testAudioEngines);
  
  // 重定向 console.log 到测试日志
  const logDiv = document.getElementById('test-log');
  const originalLog = console.log;
  const originalError = console.error;
  
  console.log = (...args) => {
    originalLog(...args);
    logDiv.innerHTML += '<div style="color: #333;">' + args.join(' ') + '</div>';
    logDiv.scrollTop = logDiv.scrollHeight;
  };
  
  console.error = (...args) => {
    originalError(...args);
    logDiv.innerHTML += '<div style="color: #dc3545;">' + args.join(' ') + '</div>';
    logDiv.scrollTop = logDiv.scrollHeight;
  };
});

console.log('🚀 Piper TTS 测试脚本已加载');
