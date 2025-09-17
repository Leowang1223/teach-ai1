'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSessionStore } from '@/store/session';
import type { Mode } from '@/engine/session-plan';

// Practice component slots
function MatchSlot() {
  const nextSegment = useSessionStore(state => state.nextSegment);
  const t = useTranslations('session-runner');
  
  return (
    <div className="p-6 bg-blue-50 rounded-lg">
      <h2 className="text-xl font-bold mb-4">Match Pictures</h2>
      <p className="mb-4 text-gray-600">Click to match images with Chinese words</p>
      
      {/* Simplified match demo */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white p-4 rounded border cursor-pointer hover:bg-gray-50">
          <div className="w-16 h-16 bg-gray-200 rounded mb-2 mx-auto"></div>
          <p className="text-center">🍎</p>
        </div>
        <div className="bg-white p-4 rounded border cursor-pointer hover:bg-gray-50">
          <p className="text-center text-lg">蘋果</p>
        </div>
      </div>
      
      <button
        onClick={() => nextSegment()}
        className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600"
      >
        {t('completeSegment')}
      </button>
    </div>
  );
}

function OrderSlot() {
  const nextSegment = useSessionStore(state => state.nextSegment);
  const t = useTranslations('session-runner');
  
  return (
    <div className="p-6 bg-green-50 rounded-lg">
      <h2 className="text-xl font-bold mb-4">Word Order</h2>
      <p className="mb-4 text-gray-600">Drag words to form correct sentences</p>
      
      {/* Simplified order demo */}
      <div className="mb-4">
        <p className="mb-2 font-medium">Form sentence: "我喜歡吃蘋果"</p>
        <div className="flex gap-2 flex-wrap">
          {['我', '喜歡', '吃', '蘋果'].map((word, i) => (
            <div key={i} className="bg-white px-3 py-1 rounded border cursor-move hover:bg-gray-50">
              {word}
            </div>
          ))}
        </div>
      </div>
      
      <button
        onClick={() => nextSegment()}
        className="w-full bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600"
      >
        {t('completeSegment')}
      </button>
    </div>
  );
}

function ListenSlot() {
  const nextSegment = useSessionStore(state => state.nextSegment);
  const t = useTranslations('session-runner');
  
  return (
    <div className="p-6 bg-yellow-50 rounded-lg">
      <h2 className="text-xl font-bold mb-4">Listen & Choose</h2>
      <p className="mb-4 text-gray-600">Listen to audio and choose the correct answer</p>
      
      {/* Simplified listen demo */}
      <div className="mb-4">
        <button className="bg-gray-200 px-4 py-2 rounded mb-4 hover:bg-gray-300">
          🔊 Play Audio
        </button>
        <div className="space-y-2">
          {['蘋果', '香蕉', '橘子'].map((option, i) => (
            <div key={i} className="bg-white p-3 rounded border cursor-pointer hover:bg-gray-50">
              {option}
            </div>
          ))}
        </div>
      </div>
      
      <button
        onClick={() => nextSegment()}
        className="w-full bg-yellow-500 text-white py-2 px-4 rounded hover:bg-yellow-600"
      >
        {t('completeSegment')}
      </button>
    </div>
  );
}

function ShadowSlot() {
  const nextSegment = useSessionStore(state => state.nextSegment);
  const t = useTranslations('session-runner');
  
  return (
    <div className="p-6 bg-purple-50 rounded-lg">
      <h2 className="text-xl font-bold mb-4">Shadow Practice</h2>
      <p className="mb-4 text-gray-600">Listen and repeat sentences</p>
      
      {/* Simplified shadow demo */}
      <div className="mb-4">
        <p className="text-lg mb-4 text-center">「你好，很高興見到你」</p>
        <div className="flex gap-2 justify-center mb-4">
          <button className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">
            🔊 Play
          </button>
          <button className="bg-red-200 px-4 py-2 rounded hover:bg-red-300">
            🎤 Record
          </button>
        </div>
      </div>
      
      <button
        onClick={() => nextSegment()}
        className="w-full bg-purple-500 text-white py-2 px-4 rounded hover:bg-purple-600"
      >
        {t('completeSegment')}
      </button>
    </div>
  );
}

// Mode selector component
function ModeRenderer({ mode }: { mode: Mode }) {
  switch (mode) {
    case 'match-pic': return <MatchSlot />;
    case 'word-order': return <OrderSlot />;
    case 'listen-choice': return <ListenSlot />;
    case 'shadow': return <ShadowSlot />;
    default: return <div>未知模式</div>;
  }
}

// Timer component
function Timer() {
  const { getCurrentSegment, getSessionProgress, isSessionPaused } = useSessionStore();
  const [timeLeft, setTimeLeft] = useState(0);
  const t = useTranslations('session-runner');
  
  useEffect(() => {
    const interval = setInterval(() => {
      if (isSessionPaused) return;
      
      const segment = getCurrentSegment();
      if (!segment) return;
      
      const remaining = segment.minutes - segment.elapsed;
      setTimeLeft(Math.max(0, remaining));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [getCurrentSegment, getSessionProgress, isSessionPaused]);
  
  const formatTime = (minutes: number) => {
    const mins = Math.floor(minutes);
    const secs = Math.floor((minutes - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  return (
    <div className="text-center mb-4">
      <div className="text-2xl font-mono font-bold">
        {formatTime(timeLeft)}
      </div>
      <div className="text-sm text-gray-500">{t('timeRemaining')}</div>
    </div>
  );
}

// Progress bar component
function ProgressBar() {
  const getCurrentSegment = useSessionStore(state => state.getCurrentSegment);
  const { currentSegment, sessionPlan } = useSessionStore();
  const t = useTranslations('session-runner');
  
  const segment = getCurrentSegment();
  if (!segment || !sessionPlan) return null;
  
  const segmentProgress = Math.min(1, segment.elapsed / segment.minutes);
  const overallProgress = currentSegment / sessionPlan.length;
  
  return (
    <div className="mb-6">
      <div className="flex justify-between text-sm text-gray-500 mb-1">
        <span>{t('segmentProgress')}</span>
        <span>{currentSegment + 1} / {sessionPlan.length}</span>
      </div>
      
      {/* Segment progress */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
        <div 
          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${segmentProgress * 100}%` }}
        ></div>
      </div>
      
      {/* Overall progress */}
      <div className="w-full bg-gray-200 rounded-full h-1">
        <div 
          className="bg-gray-400 h-1 rounded-full transition-all duration-300"
          style={{ width: `${overallProgress * 100}%` }}
        ></div>
      </div>
    </div>
  );
}

export default function SessionPage() {
  const router = useRouter();
  const t = useTranslations('session-runner');
  const {
    mode,
    sessionMode,
    sessionPlan,
    currentSegment,
    isSessionPaused,
    pauseSession,
    resumeSession,
    nextSegment,
    resetSessionRunner,
  } = useSessionStore();
  
  const [autoProgressTimer, setAutoProgressTimer] = useState<NodeJS.Timeout | null>(null);
  
  // Auto-progress when time expires
  useEffect(() => {
    if (mode !== 'session' || isSessionPaused || !sessionMode) return;
    
    const segment = useSessionStore.getState().getCurrentSegment();
    if (!segment) return;
    
    const remaining = segment.minutes - segment.elapsed;
    if (remaining <= 0) {
      const result = nextSegment();
      if (result === 'END') {
        router.push('/practice');
        return;
      }
    }
    
    // Set timer for auto-progress
    const timer = setTimeout(() => {
      const result = nextSegment();
      if (result === 'END') {
        router.push('/practice');
      }
    }, remaining * 60 * 1000);
    
    setAutoProgressTimer(timer);
    
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [currentSegment, isSessionPaused, sessionMode, mode, nextSegment, router]);
  
  // Redirect if not in session mode
  useEffect(() => {
    if (mode !== 'session') {
      router.push('/practice');
    }
  }, [mode, router]);
  
  if (mode !== 'session' || !sessionMode || !sessionPlan) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Loading practice session...</p>
          <button
            onClick={() => router.push('/practice')}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Back to Practice
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">{t('timedPractice')}</h1>
            <div className="flex gap-2">
              <button
                onClick={isSessionPaused ? resumeSession : pauseSession}
                className={`px-3 py-1 rounded text-sm ${
                  isSessionPaused 
                    ? 'bg-green-500 text-white hover:bg-green-600' 
                    : 'bg-yellow-500 text-white hover:bg-yellow-600'
                }`}
              >
                {isSessionPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                onClick={() => {
                  resetSessionRunner();
                  router.push('/practice');
                }}
                className="px-3 py-1 rounded text-sm bg-gray-500 text-white hover:bg-gray-600"
              >
                End
              </button>
            </div>
          </div>
          
          <Timer />
          <ProgressBar />
        </div>
        
        {/* Practice Content */}
        <div className="bg-white rounded-lg shadow-sm">
          {!isSessionPaused ? (
            <ModeRenderer mode={sessionMode} />
          ) : (
            <div className="p-6 text-center">
              <div className="text-6xl mb-4">⏸️</div>
              <h2 className="text-xl font-bold mb-2">{t('sessionPaused')}</h2>
              <p className="text-gray-600 mb-4">Click "Resume" to continue practice</p>
              <button
                onClick={resumeSession}
                className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600"
              >
                {t('continueSession')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
