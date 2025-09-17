'use client';

import { useState, useRef, useEffect } from 'react';
// import PracticeImage from './PracticeImage';

interface MatchPair {
  imageId: string;
  correctText: string;
  options: string[];
}

interface MatchBoardProps {
  pairs: MatchPair[];
  userAnswers: Record<string, string>;
  onAnswer: (imageId: string, answer: string) => void;
  showFeedback: Record<string, boolean>;
  disabled?: boolean;
}

// Helper function to get English translation for Chinese text
async function getTranslation(chineseText: string): Promise<string> {
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textZh: chineseText })
    });
    
    if (response.ok) {
      const result = await response.json();
      return result.en || chineseText;
    }
  } catch (error) {
    console.warn('Translation failed:', error);
  }
  return chineseText;
}

export default function MatchBoard({
  pairs,
  userAnswers,
  onAnswer,
  showFeedback,
  disabled = false
}: MatchBoardProps) {
  const [translations, setTranslations] = useState<Record<string, string>>({});

  // Get translations for all unique Chinese words
  useEffect(() => {
    const uniqueTexts = new Set<string>();
    pairs.forEach(pair => {
      uniqueTexts.add(pair.correctText);
      pair.options.forEach(option => uniqueTexts.add(option));
    });

    const fetchTranslations = async () => {
      const newTranslations: Record<string, string> = {};
      
      for (const text of Array.from(uniqueTexts)) {
        try {
          const translation = await getTranslation(text);
          newTranslations[text] = translation;
        } catch (error) {
          console.warn(`Failed to translate: ${text}`, error);
          newTranslations[text] = text;
        }
      }
      
      setTranslations(newTranslations);
    };

    fetchTranslations();
  }, [pairs]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="space-y-6">
        {pairs.map((pair) => (
          <MatchPairItem
            key={pair.imageId}
            pair={pair}
            userAnswer={userAnswers[pair.imageId]}
            onAnswer={onAnswer}
            showFeedback={showFeedback[pair.imageId]}
            disabled={disabled}
            translation={translations[pair.correctText]}
          />
        ))}
      </div>
    </div>
  );
}

interface MatchPairItemProps {
  pair: MatchPair;
  userAnswer?: string;
  onAnswer: (imageId: string, answer: string) => void;
  showFeedback: boolean;
  disabled: boolean;
  translation?: string;
}

function MatchPairItem({
  pair,
  userAnswer,
  onAnswer,
  showFeedback,
  disabled,
  translation
}: MatchPairItemProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const hasAnswered = !!userAnswer;
  const isCorrect = userAnswer === pair.correctText;

  // 鍵盤事件處理
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (hasAnswered || disabled) return;

      const keyMap: Record<string, number> = {
        '1': 0, '2': 1, '3': 2, '4': 3,
        'a': 0, 'b': 1, 'c': 2, 'd': 3
      };

      const optionIndex = keyMap[event.key.toLowerCase()];
      
      if (optionIndex !== undefined && pair.options[optionIndex]) {
        onAnswer(pair.imageId, pair.options[optionIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [hasAnswered, pair.options, pair.imageId, onAnswer, disabled]);

  return (
    <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-8 bg-white rounded-lg p-6 border border-gray-200">
      {/* 圖片區域 */}
      <div className="flex-shrink-0">
        <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center">
          <span className="text-gray-500 text-center">
            📸<br/>{pair.imageId}
          </span>
        </div>
      </div>

      {/* 選項區域 */}
      <div className="flex-1 w-full">
        <div className="grid grid-cols-2 gap-3">
          {pair.options.map((option, optionIndex) => {
            const isSelected = userAnswer === option;
            const isCorrectOption = option === pair.correctText;
            
            let buttonClass = "p-3 text-left border-2 rounded-lg transition-all ";
            
            if (hasAnswered) {
              if (isSelected) {
                buttonClass += isCorrect 
                  ? "border-green-500 bg-green-50 text-green-800" 
                  : "border-red-500 bg-red-50 text-red-800";
              } else if (isCorrectOption) {
                buttonClass += "border-green-500 bg-green-50 text-green-800";
              } else {
                buttonClass += "border-gray-200 bg-gray-100 text-gray-500";
              }
              buttonClass += " cursor-default";
            } else {
              buttonClass += isSelected 
                ? "border-blue-500 bg-blue-50 text-blue-800" 
                : "border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50 cursor-pointer";
            }

            if (disabled) {
              buttonClass += " opacity-60 cursor-not-allowed";
            }

            return (
              <button
                key={optionIndex}
                onClick={() => !hasAnswered && !disabled && onAnswer(pair.imageId, option)}
                className={buttonClass}
                disabled={hasAnswered || disabled}
              >
                <div className="flex items-center justify-between">
                  <span>{option}</span>
                  {hasAnswered && isCorrectOption && (
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {hasAnswered && isSelected && !isCorrect && (
                    <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
