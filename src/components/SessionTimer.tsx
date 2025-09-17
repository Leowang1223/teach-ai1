'use client';

import { useEffect, useState } from 'react';
import { useSessionStore } from '@/store/session';
import { formatTimeLeft } from '@/lib/conductor';

export default function SessionTimer() {
  const { plan, getCurrentProgress, tick } = useSessionStore();
  const [timeLeft, setTimeLeft] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!plan) return;

    const updateTimer = () => {
      const currentProgress = getCurrentProgress();
      if (!currentProgress) return;

      setTimeLeft(formatTimeLeft(currentProgress.timeLeftMs));
      setProgress(currentProgress.totalProgress * 100);

      // 調用 tick 來檢查是否時間用完
      tick();
    };

    // 立即更新一次
    updateTimer();

    // 每秒更新
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [plan, getCurrentProgress, tick]);

  if (!plan) return null;

  const currentProgress = getCurrentProgress();
  if (!currentProgress) return null;

  const { currentStep, stepProgress } = currentProgress;

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          {/* 當前步驟信息 */}
          <div className="flex items-center space-x-4">
            <div className="text-sm font-medium text-gray-900">
              Session Progress
            </div>
            {currentStep && (
              <div className="text-sm text-gray-600">
                Current: {currentStep.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </div>
            )}
          </div>

          {/* 時間顯示 */}
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600">
              Time remaining: <span className="font-mono font-medium">{timeLeft}</span>
            </div>
          </div>
        </div>

        {/* 進度條 */}
        <div className="mt-2">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Overall Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {/* 步驟進度 */}
          {currentStep && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Step Progress</span>
                <span>{Math.round(stepProgress * 100)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1">
                <div 
                  className="bg-green-500 h-1 rounded-full transition-all duration-300"
                  style={{ width: `${stepProgress * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
