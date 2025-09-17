'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ContentRegistry } from '@/lib/content-registry';
import { QuestionShell, AudioBar, ResultBanner, BottomNav } from '@/components';
// import WordOrderBoard from '@/components/WordOrderBoard';
import { ttsPlayZh } from '@/lib/audio';
import { preloadHints } from '@/lib/hint-service';
import type { WordOrderQuestion, WrongItem } from '@/types/content';

// 動態載入題庫
const loadQuestions = async (level: string): Promise<WordOrderQuestion[]> => {
  try {
    console.log(`🔄 載入 word-order 題目 (${level})`);
    
    const aiQuestions = await ContentRegistry.getBatch({
      level: level as any,
      type: 'word-order',
      batchSize: 6
    });
    if (aiQuestions.length > 0) {
      console.log(`✅ 使用 AI 題庫: ${aiQuestions.length} 題`);
      return aiQuestions as WordOrderQuestion[];
    }
    
    console.log('⚠️  AI 題庫為空，使用靜態檔案');
    const module = await import(`@/content/${level}/word-order.json`);
    return module.default;
  } catch (error) {
    console.error('Failed to load questions:', error);
    return [];
  }
};

// 打亂陣列
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// 簡化的詞語排序組件
function SimpleWordOrderBoard({ 
  scrambledWords, 
  correctOrder, 
  onSubmit, 
  disabled = false, 
  showResult = false, 
  isCorrect = false, 
  userAnswer = [] 
}: {
  scrambledWords: string[];
  correctOrder: string[];
  onSubmit: (userOrder: string[]) => void;
  disabled?: boolean;
  showResult?: boolean;
  isCorrect?: boolean;
  userAnswer?: string[];
}) {
  const [availableWords, setAvailableWords] = useState<string[]>(scrambledWords);
  const [userOrder, setUserOrder] = useState<string[]>([]);

  useEffect(() => {
    setAvailableWords(scrambledWords);
    setUserOrder([]);
  }, [scrambledWords]);

  const handleWordClick = (word: string) => {
    if (disabled) return;
    setAvailableWords(prev => prev.filter(w => w !== word));
    setUserOrder(prev => [...prev, word]);
  };

  const handleRemoveFromOrder = (word: string, index: number) => {
    if (disabled) return;
    setUserOrder(prev => prev.filter((_, i) => i !== index));
    setAvailableWords(prev => [...prev, word]);
  };

  const handleSubmit = () => {
    if (userOrder.length > 0) {
      onSubmit(userOrder);
    }
  };

  const handleReset = () => {
    if (disabled) return;
    setAvailableWords(scrambledWords);
    setUserOrder([]);
  };

  // 獲取詞彙錯誤類型
  const getWordErrorType = (word: string, position: number): 'correct' | 'wrong-position' | 'extra' => {
    if (!showResult || isCorrect) return 'correct';
    
    const displayAnswer = userAnswer.length > 0 ? userAnswer : userOrder;
    const correctWord = correctOrder[position];
    const userWord = displayAnswer[position];
    
    if (userWord === correctWord) {
      return 'correct';
    } else if (correctOrder.includes(userWord)) {
      return 'wrong-position';
    } else {
      return 'extra';
    }
  };

  // 獲取詞彙樣式
  const getWordStyle = (errorType: string): string => {
    const baseStyle = "px-3 py-2 rounded-lg text-sm font-medium";
    
    switch (errorType) {
      case 'correct':
        return `${baseStyle} bg-green-100 text-green-800 border-2 border-green-200`;
      case 'wrong-position':
        return `${baseStyle} bg-yellow-100 text-yellow-800 border-2 border-yellow-200`;
      case 'extra':
        return `${baseStyle} bg-red-100 text-red-800 border-2 border-red-200`;
      default:
        return `${baseStyle} bg-blue-100 text-blue-800 border border-blue-200 hover:bg-blue-200 cursor-pointer`;
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
      {/* 可用詞語池 */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">
          可用詞語 ({availableWords.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {availableWords.map((word, index) => (
            <button
              key={`${word}-${index}`}
              onClick={() => handleWordClick(word)}
              disabled={disabled}
              className={`
                px-3 py-2 bg-blue-100 border border-blue-200 rounded-lg text-sm font-medium transition-all
                ${disabled 
                  ? 'cursor-default opacity-50' 
                  : 'hover:bg-blue-200 cursor-pointer'
                }
              `}
            >
              {word}
            </button>
          ))}
          {availableWords.length === 0 && (
            <p className="text-gray-500 text-sm italic">所有詞語已使用</p>
          )}
        </div>
      </div>

      {/* 排序區 */}
      <div className="bg-blue-50 rounded-lg p-4 min-h-[120px]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-700">
            請排列正確順序 ({userOrder.length}/{correctOrder.length})
          </h3>
          {userOrder.length > 0 && !disabled && (
            <button
              onClick={handleReset}
              className="text-xs text-gray-600 hover:text-gray-800 underline"
            >
              清空重來
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 min-h-[60px] items-start">
          {showResult && !isCorrect ? (
            // 顯示錯誤標記的結果視圖
            (userAnswer.length > 0 ? userAnswer : userOrder).map((word, index) => {
              const errorType = getWordErrorType(word, index);
              return (
                <div key={`result-${word}-${index}`} className={getWordStyle(errorType)}>
                  <span className="mr-2 text-xs opacity-70">{index + 1}.</span>
                  {word}
                  {errorType === 'correct' && <span className="ml-1 text-green-600">✓</span>}
                  {errorType === 'wrong-position' && <span className="ml-1 text-yellow-600">⚠️</span>}
                  {errorType === 'extra' && <span className="ml-1 text-red-600">✗</span>}
                </div>
              );
            })
          ) : (
            // 正常排序視圖
            userOrder.map((word, index) => (
              <button
                key={`${word}-${index}`}
                onClick={() => handleRemoveFromOrder(word, index)}
                disabled={disabled}
                className={`
                  px-3 py-2 bg-blue-100 border-2 border-blue-300 rounded-lg text-sm font-medium transition-all
                  ${disabled 
                    ? 'cursor-default' 
                    : 'hover:bg-blue-200 cursor-pointer'
                  }
                  ${showResult && isCorrect ? 'border-green-500 bg-green-100 text-green-800' : ''}
                `}
              >
                <span className="mr-2 text-xs text-gray-600">{index + 1}.</span>
                {word}
                {showResult && isCorrect && <span className="ml-1 text-green-600">✓</span>}
              </button>
            ))
          )}

          {userOrder.length === 0 && (
            <span className="text-gray-500 text-sm">點擊上方詞語開始排序</span>
          )}
        </div>
      </div>

      {/* 正確答案顯示（結果狀態） */}
      {showResult && !isCorrect && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-green-800 mb-2">正確順序：</h4>
          <div className="flex flex-wrap gap-2">
            {correctOrder.map((word, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-green-100 border border-green-300 text-green-800 rounded text-sm"
              >
                {index + 1}. {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 提交按鈕 */}
      {!showResult && (
        <div className="flex justify-center">
          <button
            onClick={handleSubmit}
            disabled={disabled || userOrder.length === 0}
            className={`
              px-6 py-3 rounded-lg font-medium transition-all
              ${disabled || userOrder.length === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow hover:shadow-lg'
              }
            `}
          >
            提交答案 ({userOrder.length}/{correctOrder.length})
          </button>
        </div>
      )}
    </div>
  );
}

export default function WordOrderPage() {
  const router = useRouter();
  const { level, pushWrong } = useSessionStore();
  
  const [questions, setQuestions] = useState<WordOrderQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastUserAnswer, setLastUserAnswer] = useState<string[]>([]); // 保存用戶答案用於錯誤標記

  // 載入題目
  useEffect(() => {
    const loadData = async () => {
      const loadedQuestions = await loadQuestions(level);
      if (loadedQuestions.length > 0) {
        const questionsToUse = loadedQuestions.slice(0, 8);
        setQuestions(questionsToUse);
        
        // 預加載提示
        const sentences = questionsToUse.map(q => q.sentence);
        try {
          await preloadHints(sentences);
          console.log('✅ 提示預加載完成');
        } catch (error) {
          console.error('⚠️ 提示預加載失敗:', error);
        }
      }
      setLoading(false);
    };
    loadData();
  }, [level]);

  // 處理答案提交
  const handleSubmit = (userOrder: string[]) => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return;

    // 保存用戶答案用於錯誤標記
    setLastUserAnswer(userOrder);

    const isAnswerCorrect = JSON.stringify(userOrder) === JSON.stringify(currentQuestion.answer);
    setIsCorrect(isAnswerCorrect);
    setShowResult(true);

    if (isAnswerCorrect) {
      setCorrectCount(prev => prev + 1);
      // 播放正確答案音頻
      ttsPlayZh(currentQuestion.sentence);
    } else {
      // 加入錯題庫
      const wrongItem: WrongItem = {
        id: currentQuestion.id,
        type: 'word-order',
        level: currentQuestion.level,
        questionType: 'word-order',
        prompt: currentQuestion.prompt,
        userAnswer: userOrder,
        correctAnswer: currentQuestion.answer,
        timestamp: Date.now()
      };
      pushWrong(wrongItem);
    }

    // 2秒後跳轉下一題或完成
    setTimeout(() => {
      setShowResult(false);
      setLastUserAnswer([]); // 清除用戶答案
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      } else {
        setIsCompleted(true);
      }
    }, 3000); // 延長到3秒以便用戶看清錯誤標記
  };

  if (loading) {
    return (
      <QuestionShell
        currentIndex={0}
        totalCount={1}
        questionItem={{}}
      >
        <div className="text-center py-8">
          <h2 className="text-xl font-medium mb-4">詞語排序</h2>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">載入中...</span>
          </div>
        </div>
      </QuestionShell>
    );
  }

  if (questions.length === 0) {
    return (
      <QuestionShell
        currentIndex={0}
        totalCount={1}
        questionItem={{}}
      >
        <div className="text-center py-8">
          <h2 className="text-xl font-medium mb-4">詞語排序</h2>
          <p className="text-gray-600 mb-4">找不到適合的練習題目</p>
          <button
            onClick={() => router.push('/practice')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            返回練習選單
          </button>
        </div>
      </QuestionShell>
    );
  }

  if (isCompleted) {
    const score = Math.round((correctCount / questions.length) * 100);

    return (
      <>
        <QuestionShell
          currentIndex={questions.length}
          totalCount={questions.length}
          questionItem={{}}
        >
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold mb-4">詞語排序完成！</h2>
            <div className="text-6xl mb-4">{score >= 80 ? '🎉' : score >= 60 ? '👍' : '💪'}</div>
            <div className="text-lg mb-4">得分: {score}分 ({correctCount}/{questions.length})</div>
            <div className="text-gray-600 mb-6">
              {score >= 80 ? '表現優秀！' : score >= 60 ? '不錯的表現！' : '繼續加油！'}
            </div>
            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700"
              >
                再練習一次
              </button>
              <button
                onClick={() => router.push('/review')}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700"
              >
                查看錯題
              </button>
            </div>
          </div>
        </QuestionShell>
        <BottomNav />
      </>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  
  return (
    <>
      <QuestionShell
        currentIndex={currentQuestionIndex + 1}
        totalCount={questions.length}
        questionItem={currentQuestion}
        questionText={currentQuestion.prompt}
      >
        <div className="space-y-6">
          <h2 className="text-xl font-medium text-center">詞語排序</h2>
          <h3 className="text-lg text-center text-gray-700">{currentQuestion.prompt}</h3>
          
          <AudioBar
            text={currentQuestion.sentence}
            onPlayStart={() => ttsPlayZh(currentQuestion.sentence)}
            showText={false}
          />
          
          <SimpleWordOrderBoard
            scrambledWords={shuffleArray(currentQuestion.words)}
            correctOrder={currentQuestion.answer}
            onSubmit={handleSubmit}
            disabled={showResult}
            showResult={showResult}
            isCorrect={isCorrect}
            userAnswer={lastUserAnswer}
          />
        </div>
      </QuestionShell>
      
      <ResultBanner
        isVisible={showResult}
        isCorrect={isCorrect}
        message={isCorrect ? '排序正確！' : '再試試看！'}
        onHide={() => setShowResult(false)}
      />
      
      <BottomNav />
    </>
  );
}
