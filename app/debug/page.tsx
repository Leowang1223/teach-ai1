'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { getHintForText } from '@/lib/hint-service';

export default function DebugPage() {
  const t = useTranslations();
  const [ttsText, setTtsText] = useState('你好');
  const [ttsResult, setTtsResult] = useState('');
  const [hintText, setHintText] = useState('你好');
  const [hintResult, setHintResult] = useState('');
  const [imagePrompt, setImagePrompt] = useState('Clean flat icon for apple');
  const [imageResult, setImageResult] = useState('');

  // TTS 測試
  const testTTS = async () => {
    try {
      setTtsResult('Testing...');
      const response = await fetch('/api/tts/piper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ttsText })
      });
      
      if (response.ok) {
        const contentType = response.headers.get('Content-Type');
        setTtsResult(`✅ Success! Content-Type: ${contentType}`);
        
        // 播放音頻
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.play().catch(err => {
          setTtsResult(prev => prev + `\n⚠️ Playback failed: ${err.message}`);
        });
      } else {
        setTtsResult(`❌ HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      setTtsResult(`❌ Error: ${error.message}`);
    }
  };

  // 提示測試
  const testHint = async () => {
    try {
      setHintResult('Testing...');
      const result = await getHintForText(hintText);
      setHintResult(`✅ Success!\nEN: ${result.en}\nPinyin: ${result.pinyin}\nSource: ${result.source}`);
    } catch (error) {
      setHintResult(`❌ Error: ${error.message}`);
    }
  };

  // 圖片生成測試
  const testImage = async () => {
    try {
      setImageResult('Testing...');
      const response = await fetch('/api/gen/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: imagePrompt,
          fileNameHint: 'debug-test'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setImageResult(`✅ Success!\nImage URL: ${data.imageUrl}`);
      } else {
        setImageResult(`❌ HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      setImageResult(`❌ Error: ${error.message}`);
    }
  };

  // 強制 WebSpeech 測試
  const testWebSpeech = () => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(ttsText);
      utterance.lang = 'zh-CN';
      speechSynthesis.speak(utterance);
      setTtsResult('🔊 WebSpeech test played');
    } else {
      setTtsResult('❌ WebSpeech not supported');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Debug Dashboard</h1>
        
        {/* TTS 測試 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">🔊 TTS Test</h2>
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              value={ttsText}
              onChange={(e) => setTtsText(e.target.value)}
              className="flex-1 px-3 py-2 border rounded"
              placeholder="Enter Chinese text"
            />
            <button
              onClick={testTTS}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Test TTS
            </button>
            <button
              onClick={testWebSpeech}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Force WebSpeech
            </button>
          </div>
          <pre className="bg-gray-100 p-3 rounded text-sm whitespace-pre-wrap">
            {ttsResult || 'No test results yet'}
          </pre>
        </div>

        {/* 提示測試 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">💡 Hint Test</h2>
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              value={hintText}
              onChange={(e) => setHintText(e.target.value)}
              className="flex-1 px-3 py-2 border rounded"
              placeholder="Enter Chinese text"
            />
            <button
              onClick={testHint}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              Test Hint
            </button>
          </div>
          <pre className="bg-gray-100 p-3 rounded text-sm whitespace-pre-wrap">
            {hintResult || 'No test results yet'}
          </pre>
        </div>

        {/* 圖片生成測試 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">🖼️ Image Generation Test</h2>
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              className="flex-1 px-3 py-2 border rounded"
              placeholder="Enter image prompt"
            />
            <button
              onClick={testImage}
              className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
            >
              Test Image
            </button>
          </div>
          <pre className="bg-gray-100 p-3 rounded text-sm whitespace-pre-wrap">
            {imageResult || 'No test results yet'}
          </pre>
        </div>

        {/* 系統資訊 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">📊 System Info</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>User Agent:</strong>
              <div className="mt-1 p-2 bg-gray-100 rounded text-xs">
                {typeof window !== 'undefined' ? navigator.userAgent : 'N/A'}
              </div>
            </div>
            <div>
              <strong>Locale:</strong>
              <div className="mt-1 p-2 bg-gray-100 rounded">
                {typeof window !== 'undefined' ? navigator.language : 'N/A'}
              </div>
            </div>
            <div>
              <strong>Speech Synthesis:</strong>
              <div className="mt-1 p-2 bg-gray-100 rounded">
                {typeof window !== 'undefined' && 'speechSynthesis' in window ? '✅ Supported' : '❌ Not supported'}
              </div>
            </div>
            <div>
              <strong>Current Time:</strong>
              <div className="mt-1 p-2 bg-gray-100 rounded">
                {new Date().toISOString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
