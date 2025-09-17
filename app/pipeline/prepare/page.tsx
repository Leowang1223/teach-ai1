'use client';

import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { getT } from '@/lib/i18n';

export default function PipelinePrepare() {
  const router = useRouter();
  const { startPipeline } = useSessionStore();
  const t = getT('en');

  const handleStart = (minutes: 5|10|15) => {
    startPipeline(minutes);
    router.push('/pipeline/run');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t('pipeline.title')}
          </h1>
          
          <p className="text-gray-600 mb-8">
            {t('pipeline.subtitle')}
          </p>
          
          <h2 className="text-lg font-medium text-gray-800 mb-6">
            {t('pipeline.choose.time')}
          </h2>
          
          <div className="space-y-4">
            <button
              onClick={() => handleStart(5)}
              className="w-full py-4 px-6 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
            >
              {t('pipeline.minutes.5')}
            </button>
            
            <button
              onClick={() => handleStart(10)}
              className="w-full py-4 px-6 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
            >
              {t('pipeline.minutes.10')}
            </button>
            
            <button
              onClick={() => handleStart(15)}
              className="w-full py-4 px-6 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
            >
              {t('pipeline.minutes.15')}
            </button>
          </div>
          
          <div className="mt-8 text-sm text-gray-500">
            You'll practice from easy to hard. Time guides how many items you'll get.
          </div>
        </div>
      </div>
    </div>
  );
}
