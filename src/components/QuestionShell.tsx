'use client';

import { useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import TranslationHint from './TranslationHint';
import { getHintForItem, type Hint } from '@/lib/hint-service';
import { ttsPlayZh, healthCheckOnce } from '@/lib/audio';

interface QuestionShellProps {
  // 進度資訊
  currentIndex: number;
  totalCount: number;
  showProgress?: boolean;
  
  // 題幹資訊
  questionItem: any; // 題目物件，包含中文文本
  questionText?: string; // 額外的題幹文字（可選）
  showHintButton?: boolean; // 是否顯示提示按鈕
  
  // 作答區
  children: ReactNode; // 作答區內容
  
  // 主要操作
  primaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: 'primary' | 'success' | 'danger';
  };
  
  // 次要操作
  secondaryActions?: Array<{
    label: string;
    onClick: () => void;
    variant?: 'outline' | 'ghost';
  }>;
  
  // 選單操作（kebab menu）
  menuActions?: Array<{
    label: string;
    onClick: () => void;
    icon?: ReactNode;
  }>;
  
  // 其他選項
  showTimer?: boolean;
  timeRemaining?: number;
  className?: string;
}

export default function QuestionShell({
  currentIndex,
  totalCount,
  showProgress = true,
  questionItem,
  questionText,
  showHintButton = true,
  children,
  primaryAction,
  secondaryActions = [],
  menuActions = [],
  showTimer = false,
  timeRemaining,
  className = ''
}: QuestionShellProps) {
  const router = useRouter();
  const [showHint, setShowHint] = useState<Hint | null>(null);
  const [isLoadingHint, setIsLoadingHint] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // 預設次要操作
  const defaultSecondaryActions = [
    {
      label: '返回',
      onClick: () => router.back(),
      variant: 'ghost' as const
    },
    ...secondaryActions
  ];

  // 處理提示按鈕點擊：播放 TTS + 顯示翻譯拼音
  const handleHintClick = async () => {
    if (isLoadingHint || isPlayingAudio) return;

    const displayText = getQuestionDisplayText();
    if (!displayText) return;

    try {
      setIsLoadingHint(true);
      setIsPlayingAudio(true);

      // 0. 先進行健康檢查
      await healthCheckOnce();

      // 1. 首先播放 TTS
      try {
        await ttsPlayZh(displayText);
        console.log('🔊 TTS playback completed');
      } catch (ttsError) {
        console.warn('TTS playback failed:', ttsError);
        // TTS 失敗不阻塞提示功能
      }

      // 2. 然後獲取並顯示翻譯拼音
      const hint = await getHintForItem(questionItem || { textZh: displayText });
      setShowHint(hint);

    } catch (error) {
      console.error('Hint loading failed:', error);
    } finally {
      setIsLoadingHint(false);
      setIsPlayingAudio(false);
    }
  };

  // 獲取題幹文字
  const getQuestionDisplayText = () => {
    if (questionText) return questionText;
    
    // 從 questionItem 中提取文字
    if (questionItem?.textZh) return questionItem.textZh;
    if (questionItem?.sentence) return questionItem.sentence;
    if (questionItem?.prompt) return questionItem.prompt;
    if (questionItem?.question) return questionItem.question;
    if (typeof questionItem === 'string') return questionItem;
    
    return '';
  };

  const displayText = getQuestionDisplayText();

  return (
    <div className={`min-h-screen bg-gray-50 flex flex-col ${className}`}>
      {/* 頂部欄：進度條 + 選單 */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          {/* 進度資訊 */}
          <div className="flex items-center space-x-4">
            {showProgress && (
              <>
                <div className="text-sm font-medium text-gray-700">
                  {currentIndex + 1} / {totalCount}
                </div>
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / totalCount) * 100}%` }}
                  />
                </div>
              </>
            )}
          </div>

          {/* 計時器 + 選單 */}
          <div className="flex items-center space-x-3">
            {showTimer && timeRemaining !== undefined && (
              <div className="text-sm font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded">
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
              </div>
            )}
            
            {menuActions.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  aria-label="更多選項"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                </button>
                
                {showMenu && (
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                    {menuActions.map((action, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          action.onClick();
                          setShowMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                      >
                        {action.icon && <span>{action.icon}</span>}
                        <span>{action.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 主要內容區 */}
      <div className="flex-1 flex flex-col">
        {/* 題幹區 */}
        {displayText && (
          <div className="bg-white border-b border-gray-200 px-6 py-8">
            <div className="max-w-2xl mx-auto text-center">
              <div className="flex items-center justify-center space-x-3">
                <div className="text-xl font-medium text-gray-900 leading-relaxed">
                  {displayText}
                </div>
                
                {showHintButton && (
                  <button
                    onClick={handleHintClick}
                    disabled={isLoadingHint}
                    className="flex-shrink-0 p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                    aria-label="顯示翻譯與拼音"
                    title="點擊查看翻譯與拼音"
                  >
                    {isLoadingHint ? (
                      <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M5 7h4l3-3v16l-3-3H5a2 2 0 01-2-2V9a2 2 0 012-2z" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 作答區 */}
        <div className="flex-1 px-6 py-8">
          <div className="max-w-4xl mx-auto">
            {children}
          </div>
        </div>

        {/* 底部操作欄 */}
        <div className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            {/* 次要操作 */}
            <div className="flex items-center space-x-3">
              {defaultSecondaryActions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.onClick}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    action.variant === 'outline'
                      ? 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>

            {/* 主要操作 */}
            {primaryAction && (
              <button
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled}
                className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  primaryAction.variant === 'success'
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : primaryAction.variant === 'danger'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 翻譯提示浮層 */}
      {showHint && (
        <TranslationHint
          textZh={displayText}
          hint={showHint}
          onClose={() => setShowHint(null)}
        />
      )}

      {/* 點擊外部關閉選單 */}
      {showMenu && (
        <div 
          className="fixed inset-0 z-0" 
          onClick={() => setShowMenu(false)}
        />
      )}
    </div>
  );
}
