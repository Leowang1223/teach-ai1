'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ContentRegistry } from '@/lib/content-registry';
import { AudioUnlocker } from '@/components';
import { getStepRoute } from '@/lib/conductor';
import { useTranslation, useLocale } from '@/lib/i18n';

export default function PracticePage() {
  const router = useRouter();
  const { level, preferences, wrongBank, startSession, startSessionRunner } = useSessionStore();
  const { t } = useTranslation();
  const { locale, toggleLocale } = useLocale();
  const [isRestocking, setIsRestocking] = useState<{[key: string]: boolean}>({});
  
  // 開始導引練習會話
  const handleStartSession = () => {
    const minutes = preferences.dailyMinutes || preferences.dailyTargetMinutes || 10;
    startSession(minutes, level);
    
    // 導航到第一個步驟
    const firstStepRoute = getStepRoute('match-pic', `${Date.now()}`);
    router.push(firstStepRoute);
  };

  // Session Runner 組件
  const TimedSessionCard = ({ minutes }: { minutes: 5|10|20 }) => {
    const handleStartTimed = () => {
      startSessionRunner(minutes);
      router.push('/practice/session');
    };

    return (
      <div 
        onClick={handleStartTimed}
        className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow cursor-pointer group border-l-4 border-orange-400"
      >
        <div className="text-center">
          <div className="text-3xl mb-2">⏱️</div>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">{minutes} 分鐘</h4>
          <p className="text-sm text-gray-600 mb-3">自動切換練習模式</p>
          <div className="text-xs text-gray-500">
            {minutes === 5 ? '快速練習' : minutes === 10 ? '標準練習' : '深度練習'}
          </div>
        </div>
      </div>
    );
  };

  // 補貨功能
  const restockType = async (type: string, e: React.MouseEvent) => {
    e.preventDefault(); // 阻止 Link 導航
    e.stopPropagation();
    
    setIsRestocking(prev => ({ ...prev, [type]: true }));
    
    try {
      console.log(`🔄 正在為 ${type} 補貨...`);
      await ContentRegistry.ensureStock({
        level: level as any,
        type: type as any,
        minCount: 10 // 補貨到 10 題
      });
      
      console.log(`✅ ${type} 補貨完成`);
      alert(`${type} 補貨完成！`);
    } catch (error) {
      console.error(`❌ ${type} 補貨失敗:`, error);
      alert(`${type} 補貨失敗，請稍後再試`);
    } finally {
      setIsRestocking(prev => ({ ...prev, [type]: false }));
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <AudioUnlocker />
      {/* 頂部資訊列 */}
      <div className="max-w-4xl mx-auto mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('practice.title')}</h1>
              <div className="flex items-center space-x-4 text-sm">
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
                  {t('level.selectLevel')}: {t(`level.${level}`)}
                </span>
                <span className="text-gray-600">
                  Daily Goal: {preferences.dailyMinutes || preferences.dailyTargetMinutes} minutes
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Language Toggle */}
              <button
                onClick={toggleLocale}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                title={locale === 'en' ? 'Switch to Chinese' : 'Switch to English'}
              >
                <span className="text-sm">{locale === 'en' ? '🇺🇸' : '🇨🇳'}</span>
                <span className="text-sm">{locale === 'en' ? 'EN' : '中文'}</span>
              </button>
              
              <Link
                href="/review"
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                  wrongBank.length > 0 
                    ? 'bg-red-100 text-red-800 hover:bg-red-200' 
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm">{t('nav.wrong')} ({wrongBank.length})</span>
              </Link>
              
              <Link
                href="/settings"
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{t('nav.settings')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 練習選項卡片 */}
      <div className="max-w-4xl mx-auto">
        {/* Guided Practice Session - Main Entry Point */}
        <div className="mb-8">
          <div 
            onClick={handleStartSession}
            className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-lg p-6 text-white hover:shadow-xl transition-shadow cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">🎯 {t('session.practiceSession')}</h2>
                <p className="text-blue-100 mb-3">
                  {t('practice.description')} {preferences.dailyMinutes || preferences.dailyTargetMinutes || 10} {t('common.minutes')}
                </p>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="bg-white/20 px-3 py-1 rounded-full">
                    ⏰ {preferences.dailyMinutes || preferences.dailyTargetMinutes || 10} min session
                  </span>
                  <span className="bg-white/20 px-3 py-1 rounded-full">
                    🔄 Auto-sequenced
                  </span>
                  <span className="bg-white/20 px-3 py-1 rounded-full">
                    📊 Progress-tracked
                  </span>
                </div>
              </div>
              <div className="text-6xl opacity-80 group-hover:opacity-100 transition-opacity">
                🚀
              </div>
            </div>
          </div>
        </div>

        {/* Session Runner - Timed Practice */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">⏱️ Timed Practice Sessions</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {/* 5分鐘練習 */}
            <TimedSessionCard minutes={5} />
            {/* 10分鐘練習 */}
            <TimedSessionCard minutes={10} />
            {/* 20分鐘練習 */}
            <TimedSessionCard minutes={20} />
          </div>
        </div>

        {/* Individual Practice Types (Development) */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Individual Practice Types (Development Mode)</h3>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* 圖配練習 */}
          <div className="relative">
            <Link href="/practice/match-pic">
              <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                    <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('practice.matchPic')}</h3>
                  <p className="text-gray-600 text-sm mb-4">{t('practice.matchPicDesc')}</p>
                  <div className="text-xs text-gray-500">
                    Suitable for level: {level === 'A0' ? 'A0' : level === 'A1' ? 'A0-A1' : 'A0-A2'}
                  </div>
                </div>
              </div>
            </Link>
            {/* 補貨按鈕 */}
            <button
              onClick={(e) => restockType('match-pic', e)}
              disabled={isRestocking['match-pic']}
              className="absolute top-2 right-2 w-8 h-8 bg-orange-500 text-white rounded-full hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-xs transition-colors"
              title="補貨題目"
            >
              {isRestocking['match-pic'] ? '⏳' : '📦'}
            </button>
          </div>

          {/* 語序練習 */}
          <div className="relative">
            <Link href="/practice/word-order">
              <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('practice.wordOrder')}</h3>
                  <p className="text-gray-600 text-sm mb-4">{t('practice.wordOrderDesc')}</p>
                  <div className="text-xs text-gray-500">
                    Suitable for level: {level === 'A0' ? 'A0' : level === 'A1' ? 'A0-A1' : 'A0-A2'}
                  </div>
                </div>
              </div>
            </Link>
            {/* 補貨按鈕 */}
            <button
              onClick={(e) => restockType('word-order', e)}
              disabled={isRestocking['word-order']}
              className="absolute top-2 right-2 w-8 h-8 bg-orange-500 text-white rounded-full hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-xs transition-colors"
              title="補貨題目"
            >
              {isRestocking['word-order'] ? '⏳' : '📦'}
            </button>
          </div>

          {/* 聽辨練習 */}
          <div className="relative">
            <Link href="/practice/listen-choice">
              <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                    <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M5 7h4l3-3v16l-3-3H5a2 2 0 01-2-2V9a2 2 0 012-2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Listening Practice</h3>
                  <p className="text-gray-600 text-sm mb-4">Listen to audio and choose the correct answer</p>
                  <div className="text-xs text-gray-500">
                    Suitable for level: {level === 'A0' ? 'A0' : level === 'A1' ? 'A0-A1' : 'A0-A2'}
                  </div>
                </div>
              </div>
            </Link>
            {/* 補貨按鈕 */}
            <button
              onClick={(e) => restockType('listen-choice', e)}
              disabled={isRestocking['listen-choice']}
              className="absolute top-2 right-2 w-8 h-8 bg-orange-500 text-white rounded-full hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-xs transition-colors"
              title="補貨題目"
            >
              {isRestocking['listen-choice'] ? '⏳' : '📦'}
            </button>
          </div>
        </div>

        {/* 新聞話題區域 */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Taiwan Local News</h2>
          <div className="grid gap-6 md:grid-cols-1">
            {/* 新聞 Small Talk */}
            <Link href="/practice/news-smalltalk">
              <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center group-hover:bg-red-200 transition-colors">
                      <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">Local News Topics</h3>
                      <p className="text-gray-600 text-sm mb-2">Taiwan current events as Small Talk material</p>
                      <div className="text-xs text-gray-500">
                        Can be converted to listening or shadowing practice
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium mb-2">
                      Topic Material
                    </div>
                    <div className="text-xs text-gray-500">
                      Level: {level}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* 跟讀練習區域 */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Shadow Reading Practice</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {/* 日常詞語跟讀 */}
            <div className="relative">
              <Link href="/shadow">
                <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-4 bg-orange-100 rounded-full flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                      <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a2 2 0 012-2h2a2 2 0 012 2v6a3 3 0 01-3 3z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Daily Vocabulary</h3>
                    <p className="text-gray-600 text-sm mb-4">Shadow read common words, AI pronunciation scoring</p>
                    <div className="text-xs text-gray-500">
                      With AI scoring and pronunciation feedback
                    </div>
                  </div>
                </div>
              </Link>
              {/* 補貨按鈕 */}
              <button
                onClick={(e) => restockType('shadow-daily', e)}
                disabled={isRestocking['shadow-daily']}
                className="absolute top-2 right-2 w-8 h-8 bg-orange-500 text-white rounded-full hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-xs transition-colors"
                title="補貨題目"
              >
                {isRestocking['shadow-daily'] ? '⏳' : '📦'}
              </button>
            </div>

            {/* 情境對話跟讀 */}
            <div className="relative">
              <Link href="/shadow-talk">
                <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer group">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-4 bg-teal-100 rounded-full flex items-center justify-center group-hover:bg-teal-200 transition-colors">
                      <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Situational Dialogues</h3>
                    <p className="text-gray-600 text-sm mb-4">Shadow read practical conversations, improve fluency</p>
                    <div className="text-xs text-gray-500">
                      With AI scoring and pronunciation feedback
                    </div>
                  </div>
                </div>
              </Link>
              {/* 補貨按鈕 */}
              <button
                onClick={(e) => restockType('shadow-situational', e)}
                disabled={isRestocking['shadow-situational']}
                className="absolute top-2 right-2 w-8 h-8 bg-orange-500 text-white rounded-full hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-xs transition-colors"
                title="補貨題目"
              >
                {isRestocking['shadow-situational'] ? '⏳' : '📦'}
              </button>
            </div>
          </div>
        </div>

        {/* 學習提示 */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h4 className="text-sm font-medium text-blue-900 mb-1">Learning Tips</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Recommended sequence: Picture Matching → Word Order → Listening → Shadowing</li>
                <li>• All mistakes are automatically collected for review in "Mistake Review"</li>
                <li>• Shadowing practice includes AI pronunciation scoring and feedback</li>
                <li>• You can adjust daily learning goals in Settings</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
