'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { NewsService, type NewsTopic } from '@/lib/news';

export default function NewsSmallTalkPage() {
  const router = useRouter();
  const { level } = useSessionStore();
  const [topics, setTopics] = useState<NewsTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTopics();
  }, [level]);

  const loadTopics = async () => {
    setLoading(true);
    try {
      const newsTopics = await NewsService.getLocalTopics(level);
      setTopics(newsTopics);
    } catch (error) {
      console.error('載入新聞話題失敗:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTopicSelection = (topicId: string) => {
    const newSelected = new Set(selectedTopics);
    if (newSelected.has(topicId)) {
      newSelected.delete(topicId);
    } else {
      newSelected.add(topicId);
    }
    setSelectedTopics(newSelected);
  };

  const handleAddToListenPractice = () => {
    const selectedTopicData = topics.filter(t => selectedTopics.has(t.id));
    // 這裡可以將選中的話題加入到聽選練習中
    // 暫時重定向到聽選練習頁面
    console.log('加入聽選練習:', selectedTopicData.map(t => NewsService.convertToListenChoice(t)));
    router.push('/practice/listen-choice');
  };

  const handleAddToShadowPractice = () => {
    const selectedTopicData = topics.filter(t => selectedTopics.has(t.id));
    // 這裡可以將選中的話題加入到跟讀練習中
    // 暫時重定向到跟讀練習頁面
    console.log('加入跟讀練習:', selectedTopicData.map(t => NewsService.convertToShadowPhrase(t)));
    router.push('/shadow');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">載入台灣在地新聞...</p>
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
              <h1 className="text-xl font-semibold">台灣在地新聞</h1>
              <span className="text-sm text-gray-600">Small Talk 素材</span>
            </div>
            
            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
              等級: {level}
            </div>
          </div>
        </div>
      </div>

      {/* 主要內容 */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        
        {/* 說明區域 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-blue-900 mb-1">關於新聞話題練習</h3>
              <p className="text-sm text-blue-800">
                精選台灣在地新聞作為 Small Talk 素材，可轉換為聽辨或跟讀練習。
                選擇感興趣的話題，加入今日練習清單。
              </p>
            </div>
          </div>
        </div>

        {/* 話題卡片 */}
        <div className="space-y-4 mb-8">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className={`bg-white rounded-lg shadow-md p-6 border-2 transition-all cursor-pointer ${
                selectedTopics.has(topic.id)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-transparent hover:border-gray-300'
              }`}
              onClick={() => toggleTopicSelection(topic.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">{topic.topic}</h3>
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs">
                      {topic.category}
                    </span>
                    <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs">
                      難度 {topic.difficulty}
                    </span>
                  </div>
                  
                  <p className="text-gray-800 mb-2 leading-relaxed">
                    {topic.shortZh}
                  </p>
                  
                  <p className="text-sm text-gray-500 italic">
                    {topic.enHint}
                  </p>
                </div>
                
                <div className="ml-4">
                  {selectedTopics.has(topic.id) && (
                    <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 操作按鈕 */}
        {selectedTopics.size > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              已選擇 {selectedTopics.size} 個話題
            </h3>
            
            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleAddToListenPractice}
                className="flex items-center space-x-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M5 7h4l3-3v16l-3-3H5a2 2 0 01-2-2V9a2 2 0 012-2z" />
                </svg>
                <span>加入聽辨練習</span>
              </button>
              
              <button
                onClick={handleAddToShadowPractice}
                className="flex items-center space-x-2 bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a2 2 0 012-2h2a2 2 0 012 2v6a3 3 0 01-3 3z" />
                </svg>
                <span>加入跟讀練習</span>
              </button>
              
              <button
                onClick={() => setSelectedTopics(new Set())}
                className="flex items-center space-x-2 bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>清除選擇</span>
              </button>
            </div>
          </div>
        )}

        {/* 刷新按鈕 */}
        <div className="text-center mt-8">
          <button
            onClick={loadTopics}
            className="text-blue-600 hover:text-blue-800 underline"
          >
            🔄 重新載入話題
          </button>
        </div>
      </div>
    </div>
  );
}
