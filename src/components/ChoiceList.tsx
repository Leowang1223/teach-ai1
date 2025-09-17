'use client';

import { ReactNode } from 'react';

interface ChoiceListProps {
  options: string[];
  selectedValue?: string;
  correctValue?: string;
  onSelect: (value: string) => void;
  disabled?: boolean;
  showResult?: boolean;
  multiSelect?: boolean;
  layout?: 'vertical' | 'grid';
}

export default function ChoiceList({
  options,
  selectedValue,
  correctValue,
  onSelect,
  disabled = false,
  showResult = false,
  multiSelect = false,
  layout = 'vertical'
}: ChoiceListProps) {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  const getButtonClass = (option: string, index: number) => {
    const isSelected = selectedValue === option;
    const isCorrect = option === correctValue;
    
    let baseClass = "w-full p-4 text-left border-2 rounded-lg transition-all ";
    
    if (showResult) {
      if (isSelected) {
        baseClass += isSelected && isCorrect
          ? "border-green-500 bg-green-50 text-green-800" 
          : "border-red-500 bg-red-50 text-red-800";
      } else if (isCorrect) {
        baseClass += "border-green-500 bg-green-50 text-green-800";
      } else {
        baseClass += "border-gray-200 bg-gray-50 text-gray-500";
      }
    } else {
      baseClass += isSelected
        ? "border-blue-500 bg-blue-50 text-blue-800"
        : "border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50";
    }

    if (disabled) {
      baseClass += " cursor-not-allowed opacity-60";
    } else {
      baseClass += " cursor-pointer";
    }

    return baseClass;
  };

  const containerClass = layout === 'grid' 
    ? "grid gap-3 md:grid-cols-2" 
    : "space-y-3";

  return (
    <div className="max-w-2xl mx-auto">
      <div className={containerClass}>
        {options.map((option, index) => {
          const isSelected = selectedValue === option;
          const isCorrect = option === correctValue;
          
          return (
            <button
              key={index}
              onClick={() => !disabled && onSelect(option)}
              disabled={disabled}
              className={getButtonClass(option, index)}
              aria-pressed={isSelected}
            >
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium flex-shrink-0">
                  {letters[index]}
                </span>
                <span className="flex-1 text-left">{option}</span>
                
                {/* 結果指示器 */}
                {showResult && isCorrect && (
                  <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {showResult && isSelected && !isCorrect && (
                  <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 鍵盤提示 */}
      {!disabled && !showResult && (
        <div className="mt-6 text-center text-sm text-gray-500">
          鍵盤快捷鍵：
          <kbd className="bg-gray-100 px-2 py-1 rounded text-xs mx-1">A-{letters[options.length - 1]}</kbd>
          選擇
        </div>
      )}
    </div>
  );
}
