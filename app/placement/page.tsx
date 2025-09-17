'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ttsPlayZh, stopAllTTS } from '@/lib/audio';
import type { PlacementQuestion, WrongItem, UserLevel } from '@/types/content';
import placementQuestions from '@/content/placement-A0-A2.json';

const TOTAL_TIME = 5 * 60; // 5分鐘

function PlacementTest() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { 
    pushWrong, 
    clearWrong, 
    setLevel, 
    generateNewSession, 
    setPlacementScore,
    setPlacementCompleted 
  } = useSessionStore();
  
  // 從 URL 獲取當前題號，預設為 0
  const currentQuestionIndex = parseInt(searchParams?.get('q') || '0');
  
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [questions] = useState<PlacementQuestion[]>(placementQuestions as PlacementQuestion[]);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [showResult, setShowResult] = useState(false);
  const [questionResults, setQuestionResults] = useState<Record<string, boolean>>({});
  const [currentScore, setCurrentScore] = useState(0);

  // 計時器
  useEffect(() => {
    if (timeLeft > 0 && !showResult) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      submitTest();
    }
  }, [timeLeft, showResult]);

  // 播放題目語音
  const playQuestionAudio = async (question: PlacementQuestion) => {
    stopAllTTS();
    try {
      // 優先播放實際內容，而不是題目標題
      const textToPlay = question.content || question.prompt;
      
      if (question.audioUrl) {
        // 如果有音頻 URL，優先播放音頻文件
        const audio = new Audio(question.audioUrl);
        await audio.play();
      } else {
        // 否則使用 TTS 播放內容
        await ttsPlayZh(textToPlay);
      }
    } catch (error) {
      console.error('播放音頻失敗:', error);
      // 音頻播放失敗時，嘗試使用 TTS 播放內容
      try {
        const textToPlay = question.content || question.prompt;
        await ttsPlayZh(textToPlay);
      } catch (ttsError) {
        console.error('TTS 播放失敗:', ttsError);
      }
    }
  };

  // 播放選項語音
  const playOptionAudio = async (text: string, audioUrl?: string) => {
    stopAllTTS();
    try {
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        await audio.play();
      } else {
        await ttsPlayZh(text);
      }
    } catch (error) {
      console.error('播放選項音頻失敗:', error);
      try {
        await ttsPlayZh(text);
      } catch (ttsError) {
        console.error('TTS 播放失敗:', ttsError);
      }
    }
  };

  // 格式化時間顯示
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // 處理答案選擇
  const handleAnswer = (questionId: string, selectedOptions: string[]) => {
    const question = questions.find((q: any) => q.id === questionId);
    if (!question) return;

    const isCorrect = JSON.stringify(selectedOptions.sort()) === JSON.stringify(question.answer.sort());
    
    setAnswers((prev: any) => ({
      ...prev,
      [questionId]: selectedOptions
    }));

    setQuestionResults((prev: any) => ({
      ...prev,
      [questionId]: isCorrect
    }));

    // 如果答錯，加入錯題庫
    if (!isCorrect) {
      const wrongItem: WrongItem = {
        id: questionId,
        type: 'qa',
        level: question.level as UserLevel,
        questionType: 'listen-choice',
        prompt: question.prompt,
        userAnswer: selectedOptions,
        correctAnswer: question.answer,
        timestamp: Date.now()
      };
      pushWrong(wrongItem);
    }

    // 延遲跳到下一題
    setTimeout(() => {
      goToNextQuestion();
    }, 1500);
  };

  // 跳到下一題
  const goToNextQuestion = () => {
    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex < questions.length) {
      router.push(`/placement?q=${nextIndex}`);
    } else {
      submitTest();
    }
  };

  // 提交測驗
  const submitTest = () => {
    const correctCount = Object.values(questionResults).filter(result => !!result).length;
    const score = Math.round((correctCount / questions.length) * 100);
    
    let determinedLevel: UserLevel = 'A0';
    if (score >= 85) {
      determinedLevel = 'A2';
    } else if (score >= 60) {
      determinedLevel = 'A1';
    }

    setCurrentScore(score);
    setLevel(determinedLevel);
    setPlacementScore(score);
    setPlacementCompleted(true);
    generateNewSession();
    setShowResult(true);
  };

  // 如果顯示結果
  if (showResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">測驗完成！</h1>
          
          <div className="mb-6">
            <div className="text-4xl font-bold text-blue-600 mb-2">{currentScore}分</div>
            <div className="text-lg text-gray-700">
              您的等級：
              <span className="font-semibold text-blue-600 ml-1">
                {currentScore >= 85 ? 'A2' : currentScore >= 60 ? 'A1' : 'A0'}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-sm text-gray-600 mb-6">
            <p>• A0 (&lt;60分): 基礎入門</p>
            <p>• A1 (60-84分): 初級程度</p>
            <p>• A2 (≥85分): 初中級程度</p>
          </div>

          <button
            onClick={() => router.push('/practice')}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            開始練習
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const hasAnswered = currentQuestion && answers[currentQuestion.id];
  const isCorrect = currentQuestion && questionResults[currentQuestion.id];

  if (!currentQuestion) {
    return <div>載入中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 頂部工具列 */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-semibold">分班小測驗</h1>
              <div className="text-sm text-gray-600">
                {currentQuestionIndex + 1} / {questions.length}
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className={`text-lg font-mono ${timeLeft <= 60 ? 'text-red-600' : 'text-gray-700'}`}>
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>
          
          {/* 進度條 */}
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* 題目內容 */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* 題目描述 */}
          <div className="mb-6">
            <h2 className="text-xl font-medium text-gray-900 mb-4">
              {currentQuestion.prompt}
            </h2>
            
            {/* 題目語音播放按鈕 */}
            <div className="flex gap-2 mb-4">
              <button 
                onClick={() => playQuestionAudio(currentQuestion)}
                className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
              >
                🔊 播放題目
              </button>
              {currentQuestion.audioUrl && (
                <span className="text-xs text-gray-500 flex items-center">
                  (有音頻文件)
                </span>
              )}
              {currentQuestion.content && (
                <span className="text-xs text-gray-500 flex items-center">
                  內容: {currentQuestion.content}
                </span>
              )}
            </div>
          </div>

          {/* 答案區域 */}
          <div className="space-y-3">
            {currentQuestion.type === 'word-order' ? (
              <WordOrderQuestion 
                question={currentQuestion}
                onAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
                hasAnswered={!!hasAnswered}
                isCorrect={isCorrect}
              />
            ) : (
              <MultipleChoiceQuestion 
                question={currentQuestion}
                onAnswer={(answer) => handleAnswer(currentQuestion.id, [answer])}
                hasAnswered={!!hasAnswered}
                isCorrect={isCorrect}
              />
            )}
          </div>

          {/* 答題結果提示 - 只對非語序題顯示 */}
          {hasAnswered && currentQuestion.type !== 'word-order' && (
            <div className={`mt-6 p-4 rounded-lg ${isCorrect ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {isCorrect ? '✅ 答對了！' : '❌ 答錯了，正確答案會在回顧中顯示'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PlacementPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">載入中...</div>}>
      <PlacementTest />
    </Suspense>
  );
}

// 多選題組件
function MultipleChoiceQuestion({ 
  question, 
  onAnswer, 
  hasAnswered, 
  isCorrect 
}: {
  question: PlacementQuestion;
  onAnswer: (answer: string) => void;
  hasAnswered: boolean;
  isCorrect: boolean;
}) {
  // 播放選項語音
  const playOptionAudio = async (text: string, audioUrl?: string) => {
    stopAllTTS();
    try {
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        await audio.play();
      } else {
        await ttsPlayZh(text);
      }
    } catch (error) {
      console.error('播放選項音頻失敗:', error);
      try {
        await ttsPlayZh(text);
      } catch (ttsError) {
        console.error('TTS 播放失敗:', ttsError);
      }
    }
  };

  return (
    <>
      {question.options?.map((option) => (
        <button
          key={option.id}
          onClick={() => !hasAnswered && onAnswer(option.id)}
          disabled={hasAnswered}
          className={`w-full p-4 text-left border rounded-lg transition-colors ${
            hasAnswered
              ? question.answer.includes(option.id)
                ? 'bg-green-100 border-green-300'
                : 'bg-gray-100 border-gray-300'
              : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
          }`}
        >
          <div className="flex items-center space-x-3">
            {/* 圖片顯示 */}
            {option.imageUrl && (
              <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center overflow-hidden">
                <img 
                  src={option.imageUrl} 
                  alt={option.text}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // 圖片載入失敗時顯示佔位文字
                    e.currentTarget.style.display = 'none';
                    const nextEl = e.currentTarget.nextElementSibling as HTMLElement;
                    if (nextEl) nextEl.style.display = 'flex';
                  }}
                />
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-500" style={{display: 'none'}}>
                  圖片
                </div>
              </div>
            )}
            
            {/* 文字內容 */}
            <div className="flex-1">
              <span>{option.text}</span>
            </div>
            
            {/* 語音播放按鈕 */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                playOptionAudio(option.text, option.audioUrl);
              }}
              className="ml-2 p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded"
              disabled={hasAnswered}
            >
              🔊
            </button>
          </div>
        </button>
      ))}
    </>
  );
}

// 語序題組件
function WordOrderQuestion({ 
  question, 
  onAnswer, 
  hasAnswered, 
  isCorrect 
}: {
  question: PlacementQuestion;
  onAnswer: (answer: string[]) => void;
  hasAnswered: boolean;
  isCorrect: boolean;
}) {
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>(
    question.options?.map(opt => opt.id) || []
  );
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);

  // 播放詞語語音
  const playWordAudio = async (wordId: string) => {
    const option = question.options?.find(opt => opt.id === wordId);
    if (option) {
      stopAllTTS();
      try {
        if (option.audioUrl) {
          const audio = new Audio(option.audioUrl);
          await audio.play();
        } else {
          await ttsPlayZh(option.text);
        }
      } catch (error) {
        console.error('播放詞語音頻失敗:', error);
        try {
          await ttsPlayZh(option.text);
        } catch (ttsError) {
          console.error('TTS 播放失敗:', ttsError);
        }
      }
    }
  };

  const handleWordClick = (wordId: string) => {
    if (hasAnswered) return;
    
    if (selectedOrder.includes(wordId)) {
      // 移除詞語
      setSelectedOrder(prev => prev.filter(id => id !== wordId));
      setAvailableWords(prev => [...prev, wordId]);
    } else {
      // 添加詞語
      setSelectedOrder(prev => [...prev, wordId]);
      setAvailableWords(prev => prev.filter(id => id !== wordId));
    }
  };

  const submitOrder = () => {
    if (selectedOrder.length === question.options?.length) {
      onAnswer(selectedOrder);
    }
  };

  const getWordText = (wordId: string) => {
    return question.options?.find(opt => opt.id === wordId)?.text || '';
  };

  const getCorrectAnswer = () => {
    return question.answer.map(id => getWordText(id)).join('');
  };

  // 檢查答案是否正確
  const checkAnswer = () => {
    return JSON.stringify(selectedOrder) === JSON.stringify(question.answer);
  };

  return (
    <div className="space-y-6">
      {/* 選中的詞語順序 */}
      <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg min-h-[60px]">
        <div className="flex flex-wrap gap-2">
          {selectedOrder.map((wordId, index) => (
            <div key={`selected-${wordId}`} className="flex items-center gap-1">
              <button
                onClick={() => handleWordClick(wordId)}
                disabled={hasAnswered}
                className={`px-3 py-2 rounded border ${
                  hasAnswered
                    ? question.answer[index] === wordId
                      ? 'bg-green-100 border-green-300'
                      : 'bg-red-100 border-red-300'
                    : 'bg-blue-100 border-blue-300 hover:bg-blue-200'
                }`}
              >
                {getWordText(wordId)}
              </button>
              <button
                onClick={() => playWordAudio(wordId)}
                className="p-1 text-blue-600 hover:text-blue-700 text-sm"
                disabled={hasAnswered}
              >
                🔊
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 可選詞語 */}
      <div className="flex flex-wrap gap-2">
        {availableWords.map((wordId) => (
          <div key={`available-${wordId}`} className="flex items-center gap-1">
            <button
              onClick={() => handleWordClick(wordId)}
              disabled={hasAnswered}
              className="px-3 py-2 border border-gray-300 rounded hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
            >
              {getWordText(wordId)}
            </button>
            <button
              onClick={() => playWordAudio(wordId)}
              className="p-1 text-blue-600 hover:text-blue-700 text-sm"
              disabled={hasAnswered}
            >
              🔊
            </button>
          </div>
        ))}
      </div>

      {/* 提交按鈕 */}
      {!hasAnswered && (
        <button
          onClick={submitOrder}
          disabled={selectedOrder.length !== question.options?.length}
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          確認順序
        </button>
      )}

      {/* 答案結果提示 */}
      {hasAnswered && (
        <div className="space-y-3">
          {!isCorrect ? (
            <>
              {/* 先顯示錯誤 */}
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="text-red-800 font-medium mb-2">❌ 答錯了</div>
                <div className="text-red-700 text-sm">
                  你的答案: {selectedOrder.map(id => getWordText(id)).join('')}
                </div>
              </div>
              
              {/* 顯示正確答案按鈕 */}
              {!showCorrectAnswer && (
                <button
                  onClick={() => setShowCorrectAnswer(true)}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  查看正確答案
                </button>
              )}
              
              {/* 正確答案 */}
              {showCorrectAnswer && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="text-green-800 font-medium mb-2">✅ 正確答案</div>
                  <div className="text-green-700 text-sm">
                    {getCorrectAnswer()}
                  </div>
                  <button
                    onClick={() => {
                      const correctText = question.content || getCorrectAnswer();
                      ttsPlayZh(correctText);
                    }}
                    className="mt-2 px-3 py-1 bg-green-100 text-green-700 rounded text-sm hover:bg-green-200"
                  >
                    🔊 播放正確答案
                  </button>
                </div>
              )}
            </>
          ) : (
            /* 答對了 */
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="text-green-800 font-medium mb-2">✅ 答對了！</div>
              <div className="text-green-700 text-sm">
                {getCorrectAnswer()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
