'use client';

import { useEffect, useState } from 'react';

interface ResultBannerProps {
  isVisible: boolean;
  isCorrect: boolean;
  message?: string;
  score?: number;
  maxScore?: number;
  showScore?: boolean;
  autoHide?: boolean;
  hideDelay?: number;
  onHide?: () => void;
  children?: React.ReactNode;
  className?: string;
}

export default function ResultBanner({
  isVisible,
  isCorrect,
  message,
  score,
  maxScore,
  showScore = false,
  autoHide = true,
  hideDelay = 3000,
  onHide,
  children,
  className = ''
}: ResultBannerProps) {
  const [isShowing, setIsShowing] = useState(false);

  // 控制顯示/隱藏
  useEffect(() => {
    if (isVisible) {
      setIsShowing(true);
      
      if (autoHide) {
        const timer = setTimeout(() => {
          setIsShowing(false);
          setTimeout(() => onHide?.(), 300); // 等待動畫完成
        }, hideDelay);
        
        return () => clearTimeout(timer);
      }
    } else {
      setIsShowing(false);
    }
  }, [isVisible, autoHide, hideDelay, onHide]);

  // 默認消息
  const defaultMessage = isCorrect ? '回答正確！' : '再試試看！';
  const displayMessage = message || defaultMessage;

  if (!isVisible) return null;

  return (
    <div className={`
      fixed top-4 left-1/2 transform -translate-x-1/2 z-50 transition-all duration-300 ease-out
      ${isShowing 
        ? 'opacity-100 translate-y-0' 
        : 'opacity-0 -translate-y-2'
      }
      ${className}
    `}>
      <div className={`
        px-6 py-4 rounded-lg shadow-lg border-2 backdrop-blur-sm
        ${isCorrect 
          ? 'bg-green-50/90 border-green-200 text-green-800' 
          : 'bg-red-50/90 border-red-200 text-red-800'
        }
        max-w-sm mx-auto text-center
      `}>
        {/* 圖標 */}
        <div className="flex items-center justify-center mb-2">
          {isCorrect ? (
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>

        {/* 消息 */}
        <div className="text-lg font-semibold mb-2">
          {displayMessage}
        </div>

        {/* 分數顯示 */}
        {showScore && score !== undefined && maxScore !== undefined && (
          <div className="text-sm opacity-80 mb-2">
            得分：{score} / {maxScore}
          </div>
        )}

        {/* 自定義內容 */}
        {children && (
          <div className="mt-2">
            {children}
          </div>
        )}

        {/* 進度條（正確答案時） */}
        {isCorrect && showScore && score !== undefined && maxScore !== undefined && (
          <div className="mt-3">
            <div className="w-full bg-green-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${(score / maxScore) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* 關閉按鈕（如果不自動隱藏） */}
        {!autoHide && (
          <button
            onClick={() => {
              setIsShowing(false);
              setTimeout(() => onHide?.(), 300);
            }}
            className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
            aria-label="關閉"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

// 預設配置的快捷組件
export function SuccessBanner(props: Omit<ResultBannerProps, 'isCorrect'>) {
  return <ResultBanner {...props} isCorrect={true} />;
}

export function ErrorBanner(props: Omit<ResultBannerProps, 'isCorrect'>) {
  return <ResultBanner {...props} isCorrect={false} />;
}
