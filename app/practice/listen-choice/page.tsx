'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ContentRegistry } from '@/lib/content-registry';
import { ttsPlayZh, stopAllTTS } from '@/lib/audio';
import { preloadHints } from '@/lib/hint-service';
import QuestionShell from '@/components/QuestionShell';
import ScenePicker, { getRandomSceneKeyword, type SceneOption } from '@/components/ScenePicker';
import type { ListenChoiceQuestion, WrongItem } from '@/types/content';

// 動態載入題庫（優先使用 AI 生成，回退到靜態檔案）
const loadQuestionsFromRegistry = async (level: string, sceneKeyword?: string): Promise<ListenChoiceQuestion[]> => {
  try {
    console.log(`🔄 載入 listen-choice 題目 (${level}${sceneKeyword ? `, 情境: ${sceneKeyword}` : ''})`);
    
    // 1. 嘗試從 AI 題庫獲取
    const aiQuestions = await ContentRegistry.getBatch({
      level: level as any,
      type: 'listen-choice',
      batchSize: 8
    });
    if (aiQuestions.length > 0) {
      console.log(`✅ 使用 AI 題庫: ${aiQuestions.length} 題`);
      return aiQuestions as ListenChoiceQuestion[];
    }
    
    // 2. 回退到靜態檔案
    console.log('⚠️  AI 題庫為空，使用靜態檔案');
    const module = await import(`@/content/${level}/listen-choice.json`);
    return module.default;
  } catch (error) {
    console.error('Failed to load questions:', error);
    
    // 3. 最後回退：生成少量題目
    try {
      console.log('🆘 靜態檔案載入失敗，嘗試即時生成題目');
      await ContentRegistry.ensureStock({
        level: level as any,
        type: 'listen-choice',
        minCount: 3
      });
      const emergencyQuestions = await ContentRegistry.getBatch({
        level: level as any,
        type: 'listen-choice',
        batchSize: 3
      });
      if (emergencyQuestions.length > 0) {
        return emergencyQuestions as ListenChoiceQuestion[];
      }
    } catch (genError) {
      console.error('題目生成也失敗:', genError);
    }
    
    return [];
  }
};

export default function ListenChoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { level, pushWrong } = useSessionStore();
  
  // Guided mode support
  const isGuided = searchParams.get('guided') === 'true';
  const timeLimit = searchParams.get('timeLimit') ? parseInt(searchParams.get('timeLimit')!) : null;
  
  // 場景選擇狀態
  const [selectedScene, setSelectedScene] = useState<SceneOption | null>(null);
  const [showScenePicker, setShowScenePicker] = useState(true);
  
  // 練習狀態
  const [questions, setQuestions] = useState<ListenChoiceQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Guided mode timer
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Initialize guided mode
  useEffect(() => {
    if (isGuided) {
      // Skip scene picker in guided mode
      setShowScenePicker(false);
      setSelectedScene({ 
        id: 'random', 
        name: 'Mixed Topics', 
        icon: '🎯',
        description: 'Mixed practice topics',
        emoji: '🎯',
        keywords: []
      } as SceneOption);
      
      if (timeLimit) {
        setTimeRemaining(timeLimit * 60); // convert minutes to seconds
        setIsTimerActive(true);
      }
    }
  }, [isGuided, timeLimit]);

  // Timer countdown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isTimerActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(time => {
          if (time <= 1) {
            // Time's up - return to guided practice
            if (isGuided) {
              router.push('/practice/guided');
            }
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    }
    
    return () => clearInterval(interval);
  }, [isTimerActive, timeRemaining, isGuided, router]);

  // 從 URL 參數初始化場景
  useEffect(() => {
    const sceneParam = searchParams.get('scene');
    if (sceneParam) {
      // 如果有場景參數，直接開始練習
      setSelectedScene({ id: sceneParam } as SceneOption);
      setShowScenePicker(false);
    }
  }, [searchParams]);

  // 當場景選擇後，載入題目
  useEffect(() => {
    if (selectedScene && !showScenePicker) {
      loadQuestions();
    }
  }, [selectedScene, showScenePicker, level]);

  // 頁面卸載時停止所有 TTS
  useEffect(() => {
    return () => {
      stopAllTTS();
    };
  }, []);

  // 處理場景選擇
  const handleSceneSelect = async (scene: SceneOption) => {
    setSelectedScene(scene);
    setShowScenePicker(false);
  };

  // 載入題目（帶場景資訊）
  const loadQuestions = async () => {
    setIsLoading(true);
    try {
      const sceneKeyword = selectedScene ? getRandomSceneKeyword(selectedScene.id, Date.now()) : '';
      const loadedQuestions = await loadQuestionsFromRegistry(level, sceneKeyword);
      if (loadedQuestions.length > 0) {
        const questionsToUse = loadedQuestions.slice(0, 8); // 取前8題
        setQuestions(questionsToUse);
        setCurrentQuestionIndex(0);
        setSelectedAnswer('');
        setShowResult(false);
        setIsCorrect(false);
        setCorrectCount(0);
        setIsCompleted(false);
        
        // 預加載提示
        const sentences = questionsToUse.map(q => q.sentence);
        try {
          await preloadHints(sentences);
          console.log('✅ listen-choice 提示預加載完成');
        } catch (error) {
          console.error('⚠️ listen-choice 提示預加載失敗:', error);
        }
        
        // 自動播放第一題
        setTimeout(() => {
          playCurrentAudio();
        }, 1000);
      }
    } catch (error) {
      console.error('載入題目失敗:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 播放當前題目音頻（「播放範讀」呼叫 ttsPlayZh(sentence)）
  const playCurrentAudio = async () => {
    if (questions.length === 0) return;
    
    const currentQuestion = questions[currentQuestionIndex];
    setIsPlaying(true);
    
    try {
      // 停止之前的播放，避免重疊
      stopAllTTS();
      await ttsPlayZh(currentQuestion.sentence);
    } catch (error) {
      console.error('播放音頻失敗:', error);
    } finally {
      setIsPlaying(false);
    }
  };

  // 處理選項點擊（選擇後即時判斷，錯誤 toast「答錯了」+ pushWrong()，不跳頁；自動進下一題）
  const handleOptionClick = (option: string) => {
    if (showResult) return; // 已提交後不能再選擇
    
    const currentQuestion = questions[currentQuestionIndex];
    const isAnswerCorrect = option === currentQuestion.correctAnswer;
    
    setSelectedAnswer(option);
    setIsCorrect(isAnswerCorrect);
    setShowResult(true);

    if (!isAnswerCorrect) {
      // 錯誤提示 toast
      alert('答錯了！正確答案是：' + currentQuestion.correctAnswer);
      
      // 加入錯題庫
      const wrongItem: WrongItem = {
        id: currentQuestion.id,
        type: 'listen-choice',
        level: currentQuestion.level,
        questionType: 'listen-choice',
        prompt: currentQuestion.prompt,
        userAnswer: option,
        correctAnswer: currentQuestion.correctAnswer,
        timestamp: Date.now()
      };
      pushWrong(wrongItem);
    } else {
      setCorrectCount(prev => prev + 1);
    }

    // 1.2秒後自動跳到下一題
    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      } else {
        setIsCompleted(true);
      }
    }, 1200);
  };

  // 當題目切換時重置狀態
  useEffect(() => {
    setSelectedAnswer('');
    setShowResult(false);
    setIsCorrect(false);
  }, [currentQuestionIndex]);

  // 鍵盤事件處理
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (showResult || !questions.length) return;

      const currentQuestion = questions[currentQuestionIndex];
      
      switch (event.key.toLowerCase()) {
        case ' ':
          event.preventDefault();
          playCurrentAudio();
          break;
        case '1':
        case 'a':
          handleOptionClick(currentQuestion.options[0]);
          break;
        case '2':
        case 'b':
          handleOptionClick(currentQuestion.options[1]);
          break;
        case '3':
        case 'c':
          handleOptionClick(currentQuestion.options[2]);
          break;
        case '4':
        case 'd':
          if (currentQuestion.options[3]) {
            handleOptionClick(currentQuestion.options[3]);
          }
          break;
        case 'enter':
          // Enter 鍵現在不需要特殊處理，因為選擇後立即判斷
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [questions, currentQuestionIndex, showResult]);

  // 如果顯示場景選擇器
  if (showScenePicker) {
    return (
      <div className="min-h-screen bg-gray-50">
        <ScenePicker
          onSelect={handleSceneSelect}
          selectedScene={selectedScene?.id}
          title="選擇聽辨練習情境"
          subtitle="選擇你想練習的生活情境，系統會生成相關的聽力題目"
        />
      </div>
    );
  }

  // 載入中
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">正在載入聽辨練習題目...</p>
        </div>
      </div>
    );
  }

  // 無題目
  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">暫無 {level} 等級的聽選練習題目</p>
          <button
            onClick={() => router.push('/practice')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            返回練習選單
          </button>
        </div>
      </div>
    );
  }

  // 完成畫面
  if (isCompleted) {
    const score = Math.round((correctCount / questions.length) * 100);

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">聽選練習完成！</h1>
          
          <div className="mb-6">
            <div className="text-4xl font-bold text-blue-600 mb-2">{score}分</div>
            <div className="text-gray-600">
              正確: {correctCount} / {questions.length}
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => {
                setIsCompleted(false);
                setCurrentQuestionIndex(0);
                setCorrectCount(0);
                loadQuestions();
              }}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              再練習一次
            </button>
            
            <button
              onClick={() => router.push('/practice')}
              className="w-full bg-gray-200 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              返回練習選單
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <QuestionShell
      currentIndex={currentQuestionIndex}
      totalCount={questions.length}
      questionItem={currentQuestion}
      primaryAction={{
        label: '🔊 播放',
        onClick: playCurrentAudio,
        disabled: isPlaying
      }}
      menuActions={[
        {
          label: '重新選擇情境',
          onClick: () => setShowScenePicker(true),
          icon: <span>🎭</span>
        },
        {
          label: '練習設定',
          onClick: () => router.push('/settings'),
          icon: <span>⚙️</span>
        }
      ]}
    >
      {/* 題目描述 */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Listening Practice</h2>
          {isGuided && timeRemaining > 0 && (
            <div className="ml-4 flex items-center space-x-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
              <span>⏰</span>
              <span>{Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}</span>
            </div>
          )}
        </div>
        <p className="text-gray-600">Listen to the audio and choose the correct answer</p>
        {selectedScene && !isGuided && (
          <div className="mt-2 inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
            Scene: {selectedScene.name || selectedScene.id}
          </div>
        )}
        {isGuided && (
          <div className="mt-2 inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
            🎯 Guided Practice Mode
          </div>
        )}
      </div>

      {/* 選項區域 */}
      <div className="max-w-2xl mx-auto">
        <div className="grid gap-3">
          {currentQuestion.options.map((option, index) => {
            const letters = ['A', 'B', 'C', 'D'];
            const isSelected = selectedAnswer === option;
            const isCorrectOption = option === currentQuestion.correctAnswer;
            
            let buttonClass = "w-full p-4 text-left border-2 rounded-lg transition-all ";
            
            if (showResult) {
              if (isSelected) {
                buttonClass += isCorrect 
                  ? "border-green-500 bg-green-50 text-green-800" 
                  : "border-red-500 bg-red-50 text-red-800";
              } else if (isCorrectOption) {
                buttonClass += "border-green-500 bg-green-50 text-green-800";
              } else {
                buttonClass += "border-gray-200 bg-gray-50 text-gray-500";
              }
            } else {
              buttonClass += isSelected
                ? "border-blue-500 bg-blue-50 text-blue-800"
                : "border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50";
            }

            return (
              <button
                key={index}
                onClick={() => !showResult && handleOptionClick(option)}
                disabled={showResult}
                className={buttonClass}
              >
                <div className="flex items-center space-x-3">
                  <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium">
                    {letters[index]}
                  </span>
                  <span className="flex-1">{option}</span>
                  {showResult && isCorrectOption && (
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {showResult && isSelected && !isCorrect && (
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 鍵盤提示 */}
        <div className="mt-6 text-center text-sm text-gray-500">
          鍵盤快捷鍵：
          <kbd className="bg-gray-100 px-2 py-1 rounded text-xs mx-1">空格</kbd>
          播放，
          <kbd className="bg-gray-100 px-2 py-1 rounded text-xs mx-1">A-D</kbd>
          選擇
        </div>

        {/* 反饋訊息 */}
        {showResult && (
          <div className={`mt-6 p-4 rounded-lg text-center ${
            isCorrect 
              ? 'bg-green-50 border border-green-200 text-green-800' 
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}>
            <div className="font-medium mb-1">
              {isCorrect ? '✅ 答對了！' : '❌ 答錯了'}
            </div>
            <div className="text-sm">
              {currentQuestionIndex < questions.length - 1 
                ? '自動進入下一題...' 
                : '即將顯示結果...'}
            </div>
          </div>
        )}
      </div>
    </QuestionShell>
  );
}
