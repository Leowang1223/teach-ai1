'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { getT } from '@/lib/i18n';

export default function PipelineEnd() {
  const router = useRouter();
  const { resetPipeline } = useSessionStore();
  const t = getT('en');

  useEffect(() => {
    // 清理 pipeline 狀態但保留錯題記錄
    return () => {
      resetPipeline();
    };
  }, [resetPipeline]);

  const handleLocalNews = () => {
    resetPipeline();
    router.push('/practice/news-smalltalk');
  };

  const handleExit = () => {
    resetPipeline();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          {/* 成功圖標 */}
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t('pipeline.end.title')}
          </h1>
          
          <p className="text-gray-600 mb-8">
            You've completed your guided practice session!
          </p>
          
          <div className="space-y-4">
            <button
              onClick={handleLocalNews}
              className="w-full py-4 px-6 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
            >
              {t('pipeline.end.localnews')}
            </button>
            
            <button
              onClick={handleExit}
              className="w-full py-4 px-6 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition-colors"
            >
              {t('pipeline.end.exit')}
            </button>
          </div>
          
          <div className="mt-8 text-sm text-gray-500">
            Great work! Your progress has been saved.
          </div>
        </div>
      </div>
    </div>
  );
}
