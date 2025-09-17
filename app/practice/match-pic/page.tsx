'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSessionStore } from '@/store/session';
import { ContentRegistry } from '@/lib/content-registry';
import { preloadHints } from '@/lib/hint-service';
import { QuestionShell, MatchBoard, ResultBanner, BottomNav } from '@/components';
import { getStepRoute } from '@/lib/conductor';
import type { MatchPicQuestion, WrongItem } from '@/types/content';

// 動態載入題庫
const loadQuestions = async (level: string): Promise<MatchPicQuestion[]> => {
  try {
    console.log(`🔄 載入 match-pic 題目 (${level})`);
    
    const aiQuestions = await ContentRegistry.getBatch({
      level: level as any,
      type: 'match-pic',
      batchSize: 6
    });
    if (aiQuestions.length > 0) {
      console.log(`✅ 使用 AI 題庫: ${aiQuestions.length} 題`);
      return aiQuestions as MatchPicQuestion[];
    }
    
    console.log('⚠️  AI 題庫為空，使用靜態檔案');
    const module = await import(`@/content/${level}/match-pic.json`);
    return module.default;
  } catch (error) {
    console.error('Failed to load questions:', error);
    return [];
  }
};

export default function MatchPicPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { level, pushWrong, plan, nextStep, getCurrentProgress } = useSessionStore();
  
  // 檢查是否為會話模式
  const isSessionMode = !!searchParams.get('session') && !!plan;
  
  const [questions, setQuestions] = useState<MatchPicQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, Record<string, string>>>({});
  const [showFeedback, setShowFeedback] = useState<Record<string, boolean>>({});
  const [isCompleted, setIsCompleted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showResult, setShowResult] = useState(false);

  // 載入題目和預載入提示
  useEffect(() => {
    const loadData = async () => {
      const loadedQuestions = await loadQuestions(level);
      if (loadedQuestions.length > 0) {
        const selectedQuestions = loadedQuestions.slice(0, 6);
        setQuestions(selectedQuestions);
        
        // 預載入所有題目的提示
        try {
          const allTexts = selectedQuestions.flatMap(q => q.pairs.map(p => p.correctText));
          await preloadHints(allTexts);
          console.log('✅ Hints preloaded for match-pic questions');
        } catch (error) {
          console.warn('⚠️ Failed to preload hints:', error);
        }
      }
      setLoading(false);
    };
    loadData();
  }, [level]);

  // 處理配對選擇
  const handlePairAnswer = (pairId: string, selectedText: string) => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return;

    const pair = currentQuestion.pairs.find(p => p.imageId === pairId);
    if (!pair) return;

    const isCorrect = selectedText === pair.correctText;

    setUserAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        [pairId]: selectedText
      }
    }));

    if (!isCorrect) {
      setShowFeedback(prev => ({ ...prev, [pairId]: true }));
      setTimeout(() => {
        setShowFeedback(prev => ({ ...prev, [pairId]: false }));
      }, 1500);

      const wrongItem: WrongItem = {
        id: `${currentQuestion.id}_${pairId}`,
        type: 'match-pic',
        level: currentQuestion.level,
        questionType: 'match-pic',
        prompt: `${currentQuestion.prompt} - ${pair.imageId}`,
        userAnswer: [selectedText],
        correctAnswer: [pair.correctText],
        timestamp: Date.now()
      };
      pushWrong(wrongItem);
    }

    checkQuestionCompletion(currentQuestion.id);
  };

  // 檢查題目完成狀態  
  const checkQuestionCompletion = (questionId: string) => {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;

    const questionAnswers = userAnswers[questionId] || {};
    const allPairsAnswered = question.pairs.every(pair => 
      questionAnswers[pair.imageId]
    );

    if (allPairsAnswered) {
      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
        } else {
          let totalCorrect = 0;
          questions.forEach(q => {
            const qAnswers = userAnswers[q.id] || {};
            totalCorrect += q.pairs.filter(pair => 
              qAnswers[pair.imageId] === pair.correctText
            ).length;
          });
          setCorrectCount(totalCorrect);
          setIsCompleted(true);
          setShowResult(true);
          
          // 在會話模式下，自動進入下一步驟
          if (isSessionMode) {
            setTimeout(() => {
              nextStep();
            }, 2000); // 顯示結果 2 秒後自動進入下一步
          }
        }
      }, 1000);
    }
  };

  // 處理會話模式下的手動下一步
  const handleNextStep = () => {
    if (isSessionMode && plan) {
      nextStep();
    } else {
      router.push('/practice');
    }
  };

  if (loading) {
    return (
      <QuestionShell
        currentIndex={0}
        totalCount={1}
        questionItem={{}}
      >
        <div className="text-center py-8">
          <h2 className="text-xl font-medium mb-4">Picture Matching Practice</h2>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading...</span>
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
          <h2 className="text-xl font-medium mb-4">Picture Matching Practice</h2>
          <p className="text-gray-600 mb-4">No suitable practice questions found</p>
          <button
            onClick={() => router.push('/practice')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Back to Practice Menu
          </button>
        </div>
      </QuestionShell>
    );
  }

  if (isCompleted) {
    const totalPairs = questions.reduce((sum, q) => sum + q.pairs.length, 0);
    const score = Math.round((correctCount / totalPairs) * 100);

    return (
      <>
        <QuestionShell
          currentIndex={questions.length}
          totalCount={questions.length}
          questionItem={{}}
        >
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold mb-4">Picture Matching Complete!</h2>
            <div className="text-6xl mb-4">{score >= 80 ? '🎉' : score >= 60 ? '👍' : '💪'}</div>
            <div className="text-lg mb-4">Score: {score}% ({correctCount}/{totalPairs})</div>
            <div className="text-gray-600 mb-6">
              {score >= 80 ? 'Excellent performance!' : score >= 60 ? 'Good job!' : 'Keep practicing!'}
            </div>
            <div className="space-y-3">
              {isSessionMode ? (
                <>
                  <div className="text-sm text-blue-600 mb-2">
                    Session will continue automatically...
                  </div>
                  <button
                    onClick={handleNextStep}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700"
                  >
                    Continue Session
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => window.location.reload()}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700"
                  >
                    Practice Again
                  </button>
                  <button
                    onClick={() => router.push('/review')}
                    className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700"
                  >
                    Review Mistakes
                  </button>
                </>
              )}
            </div>
          </div>
        </QuestionShell>
        <ResultBanner
          isVisible={showResult}
          isCorrect={score >= 80}
          message={`Picture matching complete! Score: ${score}%`}
          onHide={() => setShowResult(false)}
        />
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
          <h2 className="text-xl font-medium text-center">Picture Matching Practice</h2>
          <h3 className="text-lg text-center text-gray-700">{currentQuestion.prompt}</h3>
          <MatchBoard
            pairs={currentQuestion.pairs}
            onAnswer={handlePairAnswer}
            userAnswers={userAnswers[currentQuestion.id] || {}}
            showFeedback={showFeedback}
          />
        </div>
      </QuestionShell>
      <BottomNav />
    </>
  );
}
