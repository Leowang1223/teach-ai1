'use client';

interface ProgressBarProps {
  current: number;
  total: number;
  showNumbers?: boolean;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'blue' | 'green' | 'purple' | 'orange';
  animated?: boolean;
  className?: string;
}

export default function ProgressBar({
  current,
  total,
  showNumbers = true,
  showPercentage = false,
  size = 'md',
  color = 'blue',
  animated = true,
  className = ''
}: ProgressBarProps) {
  const percentage = total > 0 ? Math.min(Math.max((current / total) * 100, 0), 100) : 0;
  
  // 尺寸樣式
  const sizeStyles = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4'
  };

  // 顏色樣式
  const colorStyles = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500'
  };

  return (
    <div className={`w-full ${className}`}>
      {/* 標籤區域 */}
      {(showNumbers || showPercentage) && (
        <div className="flex justify-between items-center mb-2 text-sm">
          <div className="text-gray-600">
            進度
            {showNumbers && (
              <span className="ml-2 font-medium">
                {current} / {total}
              </span>
            )}
          </div>
          {showPercentage && (
            <div className="text-gray-800 font-medium">
              {Math.round(percentage)}%
            </div>
          )}
        </div>
      )}

      {/* 進度條容器 */}
      <div className={`
        w-full bg-gray-200 rounded-full overflow-hidden
        ${sizeStyles[size]}
      `}>
        {/* 進度條填充 */}
        <div
          className={`
            h-full rounded-full transition-all duration-300 ease-out
            ${colorStyles[color]}
            ${animated ? 'transition-all duration-500 ease-out' : ''}
          `}
          style={{ width: `${percentage}%` }}
        >
          {/* 動畫效果 */}
          {animated && percentage > 0 && (
            <div className="h-full w-full bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-pulse" />
          )}
        </div>
      </div>

      {/* 步驟指示器（可選） */}
      {total <= 10 && total > 1 && (
        <div className="flex justify-between mt-2">
          {Array.from({ length: total }, (_, index) => (
            <div
              key={index}
              className={`
                w-2 h-2 rounded-full transition-all duration-300
                ${index < current 
                  ? colorStyles[color]
                  : 'bg-gray-300'
                }
              `}
              title={`步驟 ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
