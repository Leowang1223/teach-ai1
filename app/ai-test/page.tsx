'use client';

import { useState } from 'react';
import { ContentRegistry } from '@/lib/content-registry';
import type { UserLevel, QuestionType } from '@/lib/content-registry';

export default function AITestPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testQuestionGeneration = async (level: UserLevel, type: QuestionType) => {
    setIsGenerating(true);
    addLog(`開始測試 ${level}/${type} 題目生成`);

    try {
      // 1. 清空現有快取
      ContentRegistry.clearCache();
      addLog('快取已清空');

      // 2. 確保庫存
      await ContentRegistry.ensureStock({
        level,
        type,
        minCount: 3
      });
      addLog(`庫存確保完成: ${level}/${type}`);

      // 3. 獲取題目批次
      const batch = await ContentRegistry.getBatch({
        level,
        type,
        batchSize: 2
      });
      addLog(`獲取題目批次: ${batch.length} 題`);

      // 4. 更新結果
      setResults(prev => [...prev, {
        id: Date.now(),
        level,
        type,
        count: batch.length,
        items: batch,
        timestamp: new Date().toLocaleString()
      }]);

      addLog(`✅ ${level}/${type} 測試完成`);
    } catch (error) {
      addLog(`❌ ${level}/${type} 測試失敗: ${error}`);
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const testImageGeneration = async () => {
    setIsGenerating(true);
    addLog('開始測試圖片生成');

    try {
      const response = await fetch('/api/gen/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompts: [
            'a red apple on white background, simple illustration style',
            'a cute cat sitting, cartoon style',
            'a blue book on desk, realistic style'
          ]
        }),
      });

      const result = await response.json();
      addLog(`圖片生成結果: 成功 ${result.generated}, 失敗 ${result.failed}`);
      
      setResults(prev => [...prev, {
        id: Date.now(),
        level: 'N/A',
        type: 'image-generation',
        count: result.generated,
        items: result.results,
        timestamp: new Date().toLocaleString()
      }]);

      addLog('✅ 圖片生成測試完成');
    } catch (error) {
      addLog(`❌ 圖片生成測試失敗: ${error}`);
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const runFullTest = async () => {
    setResults([]);
    setLogs([]);
    addLog('🚀 開始完整 AI 生成系統測試');

    const testCases: Array<{level: UserLevel, type: QuestionType}> = [
      { level: 'A0', type: 'match-pic' },
      { level: 'A1', type: 'word-order' },
      { level: 'A0', type: 'listen-choice' },
      { level: 'A1', type: 'shadow-daily' },
      { level: 'A0', type: 'shadow-situational' },
    ];

    for (const testCase of testCases) {
      await testQuestionGeneration(testCase.level, testCase.type);
      await new Promise(resolve => setTimeout(resolve, 1000)); // 避免過度調用
    }

    await testImageGeneration();
    addLog('🎉 完整測試流程完成');
  };

  const clearResults = () => {
    setResults([]);
    setLogs([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-8 text-center">
            🤖 AI 生成系統測試面板
          </h1>

          {/* 控制按鈕 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <button
              onClick={() => testQuestionGeneration('A0', 'match-pic')}
              disabled={isGenerating}
              className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              A0 圖配題
            </button>
            <button
              onClick={() => testQuestionGeneration('A1', 'word-order')}
              disabled={isGenerating}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              A1 語序題
            </button>
            <button
              onClick={() => testQuestionGeneration('A0', 'listen-choice')}
              disabled={isGenerating}
              className="bg-purple-500 hover:bg-purple-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              A0 聽選題
            </button>
            <button
              onClick={testImageGeneration}
              disabled={isGenerating}
              className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              圖片生成
            </button>
            <button
              onClick={runFullTest}
              disabled={isGenerating}
              className="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors col-span-2"
            >
              🚀 完整測試
            </button>
            <button
              onClick={clearResults}
              disabled={isGenerating}
              className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors col-span-2"
            >
              清空結果
            </button>
          </div>

          {/* 即時日誌 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-gray-700 mb-4">📋 即時日誌</h2>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg h-96 overflow-y-auto font-mono text-sm">
                {logs.length === 0 ? (
                  <div className="text-gray-500">等待測試開始...</div>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 測試結果 */}
            <div>
              <h2 className="text-xl font-semibold text-gray-700 mb-4">
                📊 測試結果 ({results.length})
              </h2>
              <div className="space-y-4 h-96 overflow-y-auto">
                {results.length === 0 ? (
                  <div className="text-gray-500 text-center py-8">尚無測試結果</div>
                ) : (
                  results.map((result) => (
                    <div key={result.id} className="bg-gray-50 p-4 rounded-lg border">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-medium text-gray-800">
                            {result.level}/{result.type}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            {result.count} 項目
                          </span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {result.timestamp}
                        </span>
                      </div>
                      <details className="text-sm">
                        <summary className="text-blue-600 cursor-pointer hover:text-blue-800">
                          查看詳細內容
                        </summary>
                        <pre className="mt-2 p-2 bg-white rounded border text-xs overflow-x-auto">
                          {JSON.stringify(result.items, null, 2)}
                        </pre>
                      </details>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 系統狀態 */}
          <div className="mt-8 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-800 mb-2">🔧 系統狀態</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-600">生成中</div>
                <div className={`font-medium ${isGenerating ? 'text-red-600' : 'text-green-600'}`}>
                  {isGenerating ? '是' : '否'}
                </div>
              </div>
              <div>
                <div className="text-gray-600">OpenAI API</div>
                <div className="font-medium text-green-600">已配置 ✅</div>
              </div>
              <div>
                <div className="text-gray-600">題庫類型</div>
                <div className="font-medium text-purple-600">5 種類型</div>
              </div>
              <div>
                <div className="text-gray-600">支援等級</div>
                <div className="font-medium text-orange-600">A0, A1, A2</div>
              </div>
            </div>
          </div>

          {/* 使用說明 */}
          <div className="mt-8 p-4 bg-yellow-50 rounded-lg">
            <h3 className="font-semibold text-yellow-800 mb-2">💡 使用說明</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• 單個測試：點擊對應按鈕測試特定類型題目生成</li>
              <li>• 完整測試：運行所有類型的題目和圖片生成測試</li>
              <li>• 生產模式：已配置 OpenAI API，將使用真實的 GPT 和 DALL-E</li>
              <li>• 智能回退：API 失敗時自動回退到模擬模式確保系統穩定</li>
              <li>• 圖片生成：支援 DALL-E 3 高品質圖片生成</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
