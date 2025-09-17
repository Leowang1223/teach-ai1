'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
  label: string;
  href: string;
  icon: string;
  description?: string;
}

interface BottomNavProps {
  items?: NavItem[];
  className?: string;
}

const defaultNavItems: NavItem[] = [
  {
    label: '聽力',
    href: '/practice/listen-choice',
    icon: '🎧',
    description: '聽音選字'
  },
  {
    label: '圖片',
    href: '/practice/match-pic',
    icon: '🖼️',
    description: '圖文配對'
  },
  {
    label: '排序',
    href: '/practice/word-order',
    icon: '🔢',
    description: '詞語排序'
  },
  {
    label: '跟讀',
    href: '/practice/shadow',
    icon: '🗣️',
    description: '影子跟讀'
  }
];

export default function BottomNav({
  items = defaultNavItems,
  className = ''
}: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className={`
      fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 
      safe-area-pb z-40 shadow-lg
      ${className}
    `}>
      <div className="max-w-screen-xl mx-auto px-4">
        <div className="grid grid-cols-4 gap-1">
          {items.map((item) => {
            const isActive = pathname === item.href;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex flex-col items-center justify-center py-3 px-2 text-center transition-all duration-200
                  ${isActive 
                    ? 'text-blue-600 bg-blue-50' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }
                  rounded-lg mx-1 my-1
                `}
              >
                {/* 圖標 */}
                <div className={`
                  text-2xl mb-1 transition-transform duration-200
                  ${isActive ? 'scale-110' : 'hover:scale-105'}
                `}>
                  {item.icon}
                </div>
                
                {/* 標籤 */}
                <span className={`
                  text-xs font-medium leading-tight
                  ${isActive ? 'text-blue-600' : 'text-gray-600'}
                `}>
                  {item.label}
                </span>
                
                {/* 描述（可選） */}
                {item.description && (
                  <span className="text-xs text-gray-400 mt-0.5 leading-tight">
                    {item.description}
                  </span>
                )}
                
                {/* 活動指示器 */}
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-blue-600 rounded-full" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
      
      {/* 安全區域填充 */}
      <div className="h-safe-area-inset-bottom bg-white" />
    </nav>
  );
}

// 簡化版底部導航（只有圖標）
export function SimpleBottomNav({
  items = defaultNavItems,
  className = ''
}: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className={`
      fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 
      safe-area-pb z-40 shadow-lg
      ${className}
    `}>
      <div className="max-w-screen-xl mx-auto px-4">
        <div className="flex justify-around items-center py-2">
          {items.map((item) => {
            const isActive = pathname === item.href;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex flex-col items-center justify-center p-3 rounded-full transition-all duration-200
                  ${isActive 
                    ? 'text-blue-600 bg-blue-100' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }
                `}
                title={item.description || item.label}
              >
                <div className={`
                  text-2xl transition-transform duration-200
                  ${isActive ? 'scale-110' : 'hover:scale-105'}
                `}>
                  {item.icon}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

// 浮動操作按鈕版本
export function FloatingNav({
  items = defaultNavItems,
  className = ''
}: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className={`
      fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40
      ${className}
    `}>
      <div className="bg-white rounded-full shadow-lg border border-gray-200 px-2 py-2">
        <div className="flex items-center gap-1">
          {items.map((item) => {
            const isActive = pathname === item.href;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center justify-center w-12 h-12 rounded-full transition-all duration-200
                  ${isActive 
                    ? 'text-white bg-blue-500 shadow-md' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }
                `}
                title={item.description || item.label}
              >
                <div className={`
                  text-xl transition-transform duration-200
                  ${isActive ? 'scale-110' : 'hover:scale-105'}
                `}>
                  {item.icon}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
