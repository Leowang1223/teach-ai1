'use client';

import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';

export default function SettingsPage() {
  const router = useRouter();
  const { level, preferences, setPreferences } = useSessionStore();

  const handleDailyMinutesChange = (minutes: 5 | 10 | 20) => {
    setPreferences({ 
      dailyTargetMinutes: minutes,
      dailyMinutes: minutes // 同時更新兩個值
    });
    
    // 持久化到 localStorage
    try {
      const newPrefs = { ...preferences, dailyTargetMinutes: minutes, dailyMinutes: minutes };
      localStorage.setItem('chinese-learning-preferences', JSON.stringify(newPrefs));
    } catch (error) {
      console.warn('無法保存設定到 localStorage:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* 頂部導航 */}
        <div className="mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              返回
            </button>
            <h1 className="text-2xl font-bold text-gray-900">設定</h1>
          </div>
        </div>

        <div className="space-y-6">
          {/* 個人資訊 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">個人資訊</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-700">目前等級</span>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-medium">
                  {level}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                <p>• A0: 基礎入門 - 掌握最基本的日常用語</p>
                <p>• A1: 初級程度 - 能處理簡單的日常交流</p>
                <p>• A2: 初中級 - 能理解常用語句和表達</p>
              </div>
            </div>
          </div>

          {/* 學習設定 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">學習設定</h2>
            
            <div className="space-y-6">
              {/* 每日目標時間 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  每日學習目標時間
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[5, 10, 20].map((minutes) => (
                    <button
                      key={minutes}
                      onClick={() => handleDailyMinutesChange(minutes as 5 | 10 | 20)}
                      className={`p-4 text-center rounded-lg border-2 transition-all ${
                        preferences.dailyTargetMinutes === minutes
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <div className="text-2xl font-bold">{minutes}</div>
                      <div className="text-sm">分鐘</div>
                      {minutes === 5 && (
                        <div className="text-xs text-gray-500 mt-1">輕鬆</div>
                      )}
                      {minutes === 10 && (
                        <div className="text-xs text-gray-500 mt-1">適中</div>
                      )}
                      {minutes === 20 && (
                        <div className="text-xs text-gray-500 mt-1">積極</div>
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  目前設定: 每日 {preferences.dailyTargetMinutes} 分鐘
                </p>
              </div>

              {/* 學習建議 */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-yellow-800 mb-2">💡 學習建議</h3>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• 5分鐘: 適合忙碌時期，保持學習習慣</li>
                  <li>• 10分鐘: 日常推薦，平衡效果與時間</li>
                  <li>• 20分鐘: 深度學習，快速提升水平</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 練習偏好 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">練習偏好</h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-700">即時反饋</label>
                  <p className="text-xs text-gray-500">答錯時立即顯示提示</p>
                </div>
                <div className="relative inline-block w-12 h-6">
                  <input
                    type="checkbox"
                    className="sr-only"
                    defaultChecked
                    disabled
                  />
                  <div className="block bg-blue-600 w-12 h-6 rounded-full"></div>
                  <div className="dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition transform translate-x-6"></div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-700">自動播放音頻</label>
                  <p className="text-xs text-gray-500">自動播放題目音頻</p>
                </div>
                <div className="relative inline-block w-12 h-6">
                  <input
                    type="checkbox"
                    className="sr-only"
                    defaultChecked
                    disabled
                  />
                  <div className="block bg-blue-600 w-12 h-6 rounded-full"></div>
                  <div className="dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition transform translate-x-6"></div>
                </div>
              </div>
            </div>
          </div>

          {/* 操作按鈕 */}
          <div className="flex space-x-4">
            <button
              onClick={() => router.push('/practice')}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              開始練習
            </button>
            <button
              onClick={() => router.push('/placement')}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              重新測驗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
