'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { getT } from '@/lib/i18n';
import { currentStep, shouldSoftStop, stepQuotaReached } from '@/lib/flow-runner';
import { MatchBoard, ChoiceList, AudioBar } from '@/components';

export default function PipelineRun() {
  const router = useRouter();
  const { flow, markServed, gotoNext, resetPipeline } = useSessionStore();
  const t = getT('en');
  
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!flow) {
      router.push('/pipeline/prepare');
      return;
    }
    
    loadNextItem();
  }, [flow]);

  const loadNextItem = async () => {
    if (!flow) return;
    
    const step = currentStep(flow);
    if (!step) {
      router.push('/pipeline/end');
      return;
    }

    setIsLoading(true);
    try {
      // 這裡應該根據 step.type 載入對應的題目
      // 暫時使用模擬數據
      const mockItem = await generateMockItem(step.type);
      setCurrentItem(mockItem);
    } catch (error) {
      console.error('Failed to load item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockItem = async (type: string) => {
    // 模擬數據 - 實際應該從 ContentRegistry 獲取
    switch (type) {
      case 'match-pic':
        return {
          type,
          pairs: [{
            imageId: 'img1',
            correctText: '你好',
            options: ['你好', '再見', '謝謝']
          }]
        };
      case 'listen-choice':
        return {
          type,
          question: '選擇正確的答案',
          options: ['你好', '再見', '謝謝'],
          correctAnswer: '你好'
        };
      case 'word-order':
        return {
          type,
          words: ['我', '是', '學生'],
          correctOrder: ['我', '是', '學生']
        };
      case 'shadow':
        return {
          type,
          text: '你好',
          audioUrl: '/audio/hello.mp3'
        };
      default:
        return null;
    }
  };

  const handleAnswer = async (answer: any) => {
    if (!flow) return;
    
    const step = currentStep(flow);
    if (!step) return;

    // 記錄已供題
    markServed(step.type);
    
    // 檢查是否該停止
    const shouldStop = shouldSoftStop(flow);
    const quotaReached = stepQuotaReached(flow);
    
    if (quotaReached) {
      const result = gotoNext();
      if (result === 'END') {
        router.push('/pipeline/end');
        return;
      }
    }
    
    if (shouldStop) {
      router.push('/pipeline/end');
      return;
    }
    
    // 載入下一題
    await loadNextItem();
  };

  if (!flow) {
    return <div>Loading...</div>;
  }

  const step = currentStep(flow);
  if (!step) {
    router.push('/pipeline/end');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 頂部進度 */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {t('pipeline.step')} {flow.stepIndex + 1} {t('pipeline.of')} {flow.plan.steps.length}
            </div>
            <div className="text-sm text-gray-600">
              {step.type.replace('-', ' ')}
            </div>
          </div>
          
          {/* 進度條 */}
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((flow.stepIndex + 1) / flow.plan.steps.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 練習內容 */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">Loading next item...</div>
          </div>
        ) : currentItem ? (
          <div className="bg-white rounded-lg shadow-lg p-8">
            {renderPracticeComponent(currentItem, handleAnswer)}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-500">No items available</div>
            <button
              onClick={() => router.push('/pipeline/end')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function renderPracticeComponent(item: any, onAnswer: (answer: any) => void) {
  switch (item.type) {
    case 'match-pic':
      return (
        <MatchBoard
          pairs={item.pairs}
          userAnswers={{}}
          onAnswer={(imageId, answer) => onAnswer({ imageId, answer })}
          showFeedback={{}}
        />
      );
    
    case 'listen-choice':
      return (
        <div>
          <h2 className="text-xl mb-4">{item.question}</h2>
          <ChoiceList
            options={item.options}
            selectedValue=""
            onSelect={(value) => onAnswer({ selectedOption: value })}
            disabled={false}
          />
        </div>
      );
    
    case 'word-order':
      return (
        <div>
          <h2 className="text-xl mb-4">Arrange the words in correct order:</h2>
          <div className="space-y-4">
            {item.words.map((word: string, idx: number) => (
              <button
                key={idx}
                onClick={() => onAnswer({ wordOrder: item.words })}
                className="px-4 py-2 border rounded hover:bg-gray-50"
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      );
    
    case 'shadow':
      return (
        <div>
          <AudioBar
            text={item.text}
            audioUrl={item.audioUrl}
            onPlayEnd={() => onAnswer({ completed: true })}
          />
          <button
            onClick={() => onAnswer({ completed: true })}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Complete
          </button>
        </div>
      );
    
    default:
      return <div>Unknown item type: {item.type}</div>;
  }
}
