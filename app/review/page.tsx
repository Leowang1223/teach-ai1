'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ttsPlayZh, stopAllTTS } from '@/lib/audio';
import { webSpeechASR, checkASRSupport } from '@/lib/asr';
import { scoreText } from '@/lib/shadow';
import type { WrongItem } from '@/types/content';

export default function ReviewPage() {
  const router = useRouter();
  const { wrongBank, clearWrong } = useSessionStore();
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryResult, setRetryResult] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  // 按類型分組錯題
  const groupedWrongs = wrongBank.reduce((groups, item) => {
    const type = item.questionType || item.type;
    if (!groups[type]) {
      groups[type] = [];
    }
    groups[type].push(item);
    return groups;
  }, {} as Record<string, WrongItem[]>);

  const allWrongItems = Object.values(groupedWrongs).flat();
  const currentItem = allWrongItems[currentReviewIndex];

  // 處理跟讀重試
  const handleShadowRetry = async (item: WrongItem) => {
    if (!item.correctAnswer || typeof item.correctAnswer !== 'string') return;

    setIsRecording(true);
    setRetryResult(null);

    try {
      const asrSupported = checkASRSupport();
      let asrResult: string;

      if (asrSupported) {
        asrResult = await webSpeechASR(item.correctAnswer);
      } else {
        // 模擬結果
        asrResult = item.correctAnswer;
      }

      const scoreResult = scoreText(item.correctAnswer, asrResult);
      setRetryResult(`新得分: ${scoreResult.score}分 - ${scoreResult.feedback}`);

    } catch (error) {
      console.error('重錄失敗:', error);
      setRetryResult('重錄失敗，請重試');
    } finally {
      setIsRecording(false);
    }
  };

  // 播放音頻
  const handlePlayAudio = async (text: string) => {
    try {
      // 停止之前的播放，避免重疊
      stopAllTTS();
      await ttsPlayZh(text);
    } catch (error) {
      console.error('播放失敗:', error);
    }
  };

  // 下一個錯題
  const handleNext = () => {
    if (currentReviewIndex < allWrongItems.length - 1) {
      setCurrentReviewIndex(prev => prev + 1);
      setRetryResult(null);
      setIsRetrying(false);
    }
  };

  // 上一個錯題
  const handlePrevious = () => {
    if (currentReviewIndex > 0) {
      setCurrentReviewIndex(prev => prev - 1);
      setRetryResult(null);
      setIsRetrying(false);
    }
  };

  // 完成回顧
  const handleCompleteReview = () => {
    clearWrong();
    router.push('/practice');
  };

  if (wrongBank.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">太棒了！</h1>
          <p className="text-gray-600 mb-6">目前沒有錯題需要回顧</p>
          <button
            onClick={() => router.push('/practice')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            繼續練習
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 頂部導航 */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/practice')}
                className="text-gray-600 hover:text-gray-900"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h1 className="text-xl font-semibold">錯題回顧</h1>
              <span className="text-sm text-gray-600">
                {currentReviewIndex + 1} / {allWrongItems.length}
              </span>
            </div>
            
            <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
              錯題: {wrongBank.length} 題
            </div>
          </div>
        </div>
      </div>

      {/* 進度條 */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-2">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-red-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentReviewIndex + 1) / allWrongItems.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* 錯題內容 */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {currentItem && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            {/* 錯題類型標識 */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  currentItem.type === 'shadow' ? 'bg-purple-100 text-purple-800' :
                  currentItem.questionType === 'match-pic' ? 'bg-blue-100 text-blue-800' :
                  currentItem.questionType === 'word-order' ? 'bg-green-100 text-green-800' :
                  currentItem.questionType === 'listen-choice' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {currentItem.type === 'shadow' ? '跟讀練習' :
                   currentItem.questionType === 'match-pic' ? '圖配練習' :
                   currentItem.questionType === 'word-order' ? '語序練習' :
                   currentItem.questionType === 'listen-choice' ? '聽選練習' :
                   '其他練習'}
                </span>
                <span className="text-sm text-gray-500">
                  等級: {currentItem.level}
                </span>
              </div>
              
              <div className="text-sm text-gray-500">
                {new Date(currentItem.timestamp).toLocaleString()}
              </div>
            </div>

            {/* 題目內容 */}
            <div className="mb-6">
              <h2 className="text-xl font-medium text-gray-900 mb-4">
                {currentItem.prompt}
              </h2>

              {/* 您的答案 */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="text-sm font-medium text-red-800 mb-2">您的答案:</div>
                <div className="text-red-700">
                  {Array.isArray(currentItem.userAnswer) 
                    ? currentItem.userAnswer.join(' ') 
                    : currentItem.userAnswer}
                  {currentItem.score && (
                    <span className="ml-2 text-sm">
                      (得分: {currentItem.score})
                    </span>
                  )}
                </div>
              </div>

              {/* 正確答案 */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="text-sm font-medium text-green-800 mb-2">正確答案:</div>
                <div className="text-green-700 flex items-center justify-between">
                  <span>
                    {Array.isArray(currentItem.correctAnswer) 
                      ? currentItem.correctAnswer.join(' ') 
                      : currentItem.correctAnswer}
                  </span>
                  {currentItem.type === 'shadow' && (
                    <button
                      onClick={() => handlePlayAudio(currentItem.correctAnswer as string)}
                      className="ml-2 text-green-600 hover:text-green-800"
                    >
                      🔊
                    </button>
                  )}
                </div>
              </div>

              {/* ASR 識別結果 (僅跟讀練習) */}
              {currentItem.asrText && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="text-sm font-medium text-gray-800 mb-2">語音識別結果:</div>
                  <div className="text-gray-700">{currentItem.asrText}</div>
                </div>
              )}
            </div>

            {/* 重試功能 */}
            {currentItem.type === 'shadow' && (
              <div className="mb-6">
                <div className="flex items-center space-x-4 mb-4">
                  <button
                    onClick={() => handleShadowRetry(currentItem)}
                    disabled={isRecording}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      isRecording 
                        ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}
                  >
                    {isRecording ? '錄音中...' : '🎤 重新跟讀'}
                  </button>
                  
                  <button
                    onClick={() => handlePlayAudio(currentItem.correctAnswer as string)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    🔊 播放範讀
                  </button>
                </div>

                {retryResult && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="text-blue-800">{retryResult}</div>
                  </div>
                )}
              </div>
            )}

            {/* 導航按鈕 */}
            <div className="flex items-center justify-between">
              <button
                onClick={handlePrevious}
                disabled={currentReviewIndex === 0}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                上一題
              </button>

              <div className="flex space-x-3">
                {currentReviewIndex < allWrongItems.length - 1 ? (
                  <button
                    onClick={handleNext}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    下一題
                  </button>
                ) : (
                  <button
                    onClick={handleCompleteReview}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    完成回顧
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 統計信息 */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(groupedWrongs).map(([type, items]) => (
            <div key={type} className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-2">
                {type === 'shadow' ? '跟讀練習' :
                 type === 'match-pic' ? '圖配練習' :
                 type === 'word-order' ? '語序練習' :
                 type === 'listen-choice' ? '聽選練習' : '其他'}
              </h3>
              <div className="text-2xl font-bold text-red-600">{items.length}</div>
              <div className="text-sm text-gray-500">錯題數量</div>
            </div>
          ))}
        </div>

        {/* 操作提示 */}
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-yellow-800 mb-2">💡 回顧建議</h3>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• 仔細對比您的答案與正確答案</li>
            <li>• 跟讀練習可重新錄音，爭取更高分數</li>
            <li>• 理解錯誤原因，避免重複犯錯</li>
            <li>• 完成回顧後錯題庫將被清空</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
