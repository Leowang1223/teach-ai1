'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ttsPlayZh } from '@/lib/audio';
import type { Hint } from '@/lib/hint-service';

interface TranslationHintProps {
  textZh: string;
  hint: Hint;
  onClose: () => void;
  speak?: () => void;
}

export default function TranslationHint({ 
  textZh, 
  hint, 
  onClose, 
  speak 
}: TranslationHintProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    // 保存當前焦點
    previousFocusRef.current = document.activeElement;
    
    // 將焦點移至內容區
    if (contentRef.current) {
      contentRef.current.focus();
    }

    // 監聽 ESC 鍵
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      
      // 恢復焦點
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) {
      onClose();
    }
  };

  const handleSpeak = async () => {
    try {
      if (speak) {
        speak();
      } else {
        await ttsPlayZh(textZh);
      }
    } catch (error) {
      console.error('TTS playback failed:', error);
    }
  };

  const hintContent = (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hint-title"
      aria-describedby="hint-content"
    >
      <div
        ref={contentRef}
        className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 標題列 */}
        <div className="flex items-center justify-between mb-4">
          <h3 id="hint-title" className="text-lg font-semibold text-gray-900">
            翻譯與拼音
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            aria-label="關閉提示"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 內容區 */}
        <div id="hint-content" className="space-y-4">
          {/* 原文 */}
          <div className="text-center">
            <div className="text-xl font-medium text-gray-900 mb-2">
              {textZh}
            </div>
            <div className="text-xs text-gray-500">
              原文 · {hint.source === 'item' ? '內建翻譯' : '自動生成'}
            </div>
          </div>

          <div className="border-t border-gray-200 my-4"></div>

          {/* 英文翻譯 */}
          <div>
            <div className="text-sm font-medium text-gray-700 mb-1">英文翻譯</div>
            <div className="text-lg text-blue-900 font-medium">
              {hint.en}
            </div>
          </div>

          {/* 拼音 */}
          <div>
            <div className="text-sm font-medium text-gray-700 mb-1">漢語拼音</div>
            <div className="text-base text-green-700 leading-relaxed break-words">
              {hint.pinyin}
            </div>
          </div>
        </div>

        {/* 操作按鈕 */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={handleSpeak}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            aria-label="播放中文發音"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M5 7h4l3-3v16l-3-3H5a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
            <span>聽一次</span>
          </button>

          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-800 transition-colors px-4 py-2"
          >
            關閉
          </button>
        </div>
      </div>
    </div>
  );

  // 使用 Portal 渲染到 body
  return typeof window !== 'undefined' 
    ? createPortal(hintContent, document.body)
    : null;
}
