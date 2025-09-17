'use client';

import { useState } from 'react';
import Script from 'next/script';
import { ttsPlay, ttsPlayZh, stopAllTTS, type TTSOptions } from '@/lib/audio';

export default function TTSTestPage() {
  const [testText, setTestText] = useState('你好，歡迎來到中文學習平台！這是 Piper TTS 語音合成測試。');
  const [isPlaying, setIsPlaying] = useState(false);
  const [ttsOptions, setTtsOptions] = useState<TTSOptions>({
    rate: 0.95
  });

  const handlePlay = async () => {
    setIsPlaying(true);
    try {
      await ttsPlay(testText, ttsOptions);
    } catch (error) {
      console.error('播放失敗:', error);
      alert('播放失敗: ' + error);
    } finally {
      setIsPlaying(false);
    }
  };

  const handlePlayZh = async () => {
    setIsPlaying(true);
    try {
      await ttsPlayZh(testText);
    } catch (error) {
      console.error('播放失敗:', error);
      alert('播放失敗: ' + error);
    } finally {
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    stopAllTTS();
    setIsPlaying(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">🎵 Piper TTS 語音合成測試</h1>
        
        {/* Piper TTS 状态 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 3a1 1 0 00-1.447-.894L8.763 6H5a3 3 0 000 6h.28l1.771 5.316A1 1 0 008 18h1a1 1 0 001-1v-4.382l6.553 3.276A1 1 0 0018 15V3z" clipRule="evenodd" />
            </svg>
            <span className="text-blue-800 font-medium">使用 Piper TTS 高質量語音合成（已完全替代 Web Speech API）</span>
          </div>
        </div>

        {/* 測試文本輸入 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">測試文本</h2>
          <textarea
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg resize-none"
            rows={4}
            placeholder="輸入要測試的中文文本..."
          />
        </div>

        {/* TTS 選項設定 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">TTS 選項</h2>
          
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                語音速度: {ttsOptions.rate}x
              </label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.05"
                value={ttsOptions.rate}
                onChange={(e) => setTtsOptions({...ttsOptions, rate: parseFloat(e.target.value)})}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>慢 (0.5x)</span>
                <span>正常 (1.0x)</span>
                <span>快 (2.0x)</span>
              </div>
            </div>
          </div>
        </div>
        {/* 控制按鈕 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">播放控制</h2>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handlePlay}
              disabled={isPlaying}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <span>自定義播放</span>
            </button>
            
            <button
              onClick={handlePlayZh}
              disabled={isPlaying}
              className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <span>中文優化播放</span>
            </button>
            
            <button
              onClick={handleStop}
              disabled={!isPlaying}
              className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              <span>停止播放</span>
            </button>
          </div>
          
          {isPlaying && (
            <div className="mt-4 flex items-center space-x-2 text-blue-600">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <span>Piper TTS 播放中...</span>
            </div>
          )}
        </div>

        {/* 使用說明 */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-green-800 mb-2">✅ Piper TTS 功能說明</h3>
          <ul className="text-sm text-green-700 space-y-1">
            <li>• <strong>純 Piper TTS</strong>：已完全移除 Web Speech API，僅使用高質量 Piper 語音合成</li>
            <li>• <strong>中文優化</strong>：專為中文語音合成優化，支援繁體和簡體中文</li>
            <li>• <strong>可調速度</strong>：支援 0.5x 到 2.0x 語音播放速度</li>
            <li>• <strong>無瀏覽器依賴</strong>：不依賴瀏覽器的 TTS 功能，統一體驗</li>
            <li>• <strong>高音質</strong>：使用神經網絡語音合成，音質遠超瀏覽器 TTS</li>
          </ul>
        </div>
      </div>
      
      {/* 测试工具脚本 */}
      <Script src="/tts-test-tool.js" strategy="afterInteractive" />
    </div>
  );
}
