'use client';

import { useState } from 'react';
import { runValidation } from '@/lib/e2e-validator';

export default function TestPage() {
  const [testReport, setTestReport] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);

  const handleRunTests = async () => {
    setIsRunning(true);
    try {
      const report = await runValidation();
      setTestReport(report);
    } catch (error) {
      setTestReport(`測試執行失敗: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">系統驗收測試</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">測試項目</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            <li>• 分班測驗流程：完成測驗 → 設定等級 → 導向練習頁面</li>
            <li>• 練習錯題收集：答錯題目 → 加入錯題庫 → 顯示反饋</li>
            <li>• 錯題回顧系統：分類顯示錯題 → 支持重作 → 清除功能</li>
            <li>• 跟讀評分功能：錄音評分 → 低於85分加入錯題庫</li>
            <li>• 設定頁面功能：調整每日時長 → 保存到本地存儲</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">測試執行</h2>
            <button
              onClick={handleRunTests}
              disabled={isRunning}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                isRunning
                  ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isRunning ? '執行中...' : '開始測試'}
            </button>
          </div>

          {testReport && (
            <div className="bg-gray-100 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-2">測試報告</h3>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                {testReport}
              </pre>
            </div>
          )}
        </div>

        {/* 手動測試指南 */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mt-6">
          <h3 className="text-lg font-semibold text-yellow-800 mb-4">手動測試指南</h3>
          <div className="space-y-4 text-sm text-yellow-700">
            <div>
              <h4 className="font-medium">1. 分班測驗流程</h4>
              <p>訪問 /placement → 完成所有題目 → 檢查是否正確設定等級並跳轉到 /practice</p>
            </div>
            
            <div>
              <h4 className="font-medium">2. 圖配練習錯題</h4>
              <p>進入 /practice/match-pic → 故意答錯至少1題 → 確認顯示「答錯了」且不自動跳轉</p>
            </div>
            
            <div>
              <h4 className="font-medium">3. 錯題回顧</h4>
              <p>完成練習後 → 訪問 /review → 檢查錯題是否正確分類顯示 → 嘗試重作功能</p>
            </div>
            
            <div>
              <h4 className="font-medium">4. 跟讀評分</h4>
              <p>進入 /shadow → 錄音跟讀 → 檢查評分結果 → 低分是否加入錯題庫</p>
            </div>
            
            <div>
              <h4 className="font-medium">5. 設定頁面</h4>
              <p>訪問 /settings → 調整每日時長(5/10/20分鐘) → 返回 /practice 檢查顯示是否更新</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
