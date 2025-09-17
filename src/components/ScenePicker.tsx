'use client';

import { useState } from 'react';

export interface SceneOption {
  id: string;
  name: string;
  description: string;
  emoji: string;
  keywords: string[]; // 用於生成子情境的關鍵詞
}

const SCENE_OPTIONS: SceneOption[] = [
  {
    id: 'daily',
    name: '日常生活',
    description: '家庭、工作、朋友聊天',
    emoji: '🏠',
    keywords: ['家庭', '工作', '朋友', '日常', '聊天', '生活']
  },
  {
    id: 'restaurant',
    name: '餐廳用餐',
    description: '點餐、結帳、評價美食',
    emoji: '🍽️',
    keywords: ['餐廳', '點餐', '結帳', '美食', '服務', '菜單']
  },
  {
    id: 'shopping',
    name: '購物消費',
    description: '商店、市場、討價還價',
    emoji: '🛍️',
    keywords: ['購物', '商店', '市場', '價格', '討價還價', '商品']
  },
  {
    id: 'transport',
    name: '交通出行',
    description: '搭車、問路、交通工具',
    emoji: '🚌',
    keywords: ['交通', '搭車', '問路', '捷運', '公車', '計程車']
  },
  {
    id: 'school',
    name: '學校教育',
    description: '上課、同學、考試準備',
    emoji: '📚',
    keywords: ['學校', '上課', '同學', '老師', '考試', '學習']
  },
  {
    id: 'travel',
    name: '旅遊觀光',
    description: '景點、住宿、旅遊規劃',
    emoji: '✈️',
    keywords: ['旅遊', '景點', '住宿', '飯店', '觀光', '旅行']
  }
];

interface ScenePickerProps {
  onSelect: (scene: SceneOption) => void;
  selectedScene?: string;
  title?: string;
  subtitle?: string;
}

export default function ScenePicker({ 
  onSelect, 
  selectedScene, 
  title = "選擇情境",
  subtitle = "選擇你想練習的生活情境"
}: ScenePickerProps) {
  const [hoveredScene, setHoveredScene] = useState<string | null>(null);

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* 標題區 */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
        <p className="text-gray-600">{subtitle}</p>
      </div>

      {/* 情境選項網格 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SCENE_OPTIONS.map((scene) => {
          const isSelected = selectedScene === scene.id;
          const isHovered = hoveredScene === scene.id;
          
          return (
            <button
              key={scene.id}
              onClick={() => onSelect(scene)}
              onMouseEnter={() => setHoveredScene(scene.id)}
              onMouseLeave={() => setHoveredScene(null)}
              className={`
                relative p-6 rounded-lg border-2 transition-all duration-200 text-left
                ${isSelected 
                  ? 'border-blue-500 bg-blue-50 shadow-md' 
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }
                ${isHovered ? 'transform scale-105' : ''}
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              `}
              aria-pressed={isSelected}
              role="option"
            >
              {/* 選中指示器 */}
              {isSelected && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}

              {/* 表情符號 */}
              <div className="text-3xl mb-3">
                {scene.emoji}
              </div>

              {/* 情境名稱 */}
              <h3 className={`text-lg font-semibold mb-2 ${
                isSelected ? 'text-blue-900' : 'text-gray-900'
              }`}>
                {scene.name}
              </h3>

              {/* 描述 */}
              <p className={`text-sm ${
                isSelected ? 'text-blue-700' : 'text-gray-600'
              }`}>
                {scene.description}
              </p>

              {/* 關鍵詞預覽（懸停時顯示） */}
              {isHovered && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="flex flex-wrap gap-1">
                    {scene.keywords.slice(0, 3).map((keyword, index) => (
                      <span
                        key={index}
                        className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                      >
                        {keyword}
                      </span>
                    ))}
                    {scene.keywords.length > 3 && (
                      <span className="inline-block px-2 py-1 text-xs text-gray-500">
                        +{scene.keywords.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 說明文字 */}
      <div className="mt-8 text-center text-sm text-gray-500">
        <p>💡 系統會根據你選擇的情境自動生成相關的練習內容</p>
      </div>
    </div>
  );
}

// 導出情境選項供其他組件使用
export { SCENE_OPTIONS };

// 根據情境 ID 獲取隨機子情境關鍵詞的輔助函數
export function getRandomSceneKeyword(sceneId: string, seed?: number): string {
  const scene = SCENE_OPTIONS.find(s => s.id === sceneId);
  if (!scene) return '';
  
  // 簡單的偽隨機（可基於 seed）
  const index = seed 
    ? seed % scene.keywords.length 
    : Math.floor(Math.random() * scene.keywords.length);
    
  return scene.keywords[index];
}
