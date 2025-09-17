'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session';

// Practice activity types
type PracticeType = 'match-pic' | 'word-order' | 'listen-choice';

interface PracticeActivity {
  type: PracticeType;
  title: string;
  description: string;
  timeAllocation: number; // minutes
  icon: string;
  color: string;
}

interface PracticeSession {
  id: string;
  title: string;
  totalTime: number; // minutes
  activities: PracticeActivity[];
}

const PRACTICE_ACTIVITIES: Record<PracticeType, Omit<PracticeActivity, 'timeAllocation'>> = {
  'match-pic': {
    type: 'match-pic',
    title: 'Visual Vocabulary',
    description: 'Match images with Chinese words',
    icon: '🖼️',
    color: 'blue'
  },
  'word-order': {
    type: 'word-order',
    title: 'Sentence Building',
    description: 'Arrange words in correct order',
    icon: '🔤',
    color: 'green'
  },
  'listen-choice': {
    type: 'listen-choice',
    title: 'Listening Practice',
    description: 'Listen and choose correct answer',
    icon: '🎧',
    color: 'purple'
  }
};

// Generate practice sessions based on time available
function generatePracticeSessions(totalMinutes: number): PracticeSession[] {
  const sessions: PracticeSession[] = [];
  
  if (totalMinutes >= 15) {
    // Full session - all three activities
    const timePerActivity = Math.floor(totalMinutes / 3);
    sessions.push({
      id: 'full',
      title: 'Complete Learning Session',
      totalTime: totalMinutes,
      activities: [
        { ...PRACTICE_ACTIVITIES['match-pic'], timeAllocation: timePerActivity },
        { ...PRACTICE_ACTIVITIES['word-order'], timeAllocation: timePerActivity },
        { ...PRACTICE_ACTIVITIES['listen-choice'], timeAllocation: totalMinutes - (timePerActivity * 2) }
      ]
    });
  }
  
  if (totalMinutes >= 10) {
    // Medium session - two activities
    const timePerActivity = Math.floor(totalMinutes / 2);
    sessions.push({
      id: 'medium',
      title: 'Focused Practice Session',
      totalTime: totalMinutes,
      activities: [
        { ...PRACTICE_ACTIVITIES['match-pic'], timeAllocation: timePerActivity },
        { ...PRACTICE_ACTIVITIES['listen-choice'], timeAllocation: totalMinutes - timePerActivity }
      ]
    });
  }
  
  if (totalMinutes >= 5) {
    // Quick session - one activity
    sessions.push({
      id: 'quick',
      title: 'Quick Practice Session',
      totalTime: totalMinutes,
      activities: [
        { ...PRACTICE_ACTIVITIES['listen-choice'], timeAllocation: totalMinutes }
      ]
    });
  }
  
  return sessions;
}

export default function GuidedPracticePage() {
  const router = useRouter();
  const { preferences, level } = useSessionStore();
  const [availableTime, setAvailableTime] = useState(15); // default 15 minutes
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<PracticeSession | null>(null);
  const [currentActivityIndex, setCurrentActivityIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [showTimeInput, setShowTimeInput] = useState(false);

  useEffect(() => {
    // Use user's daily target or default
    const targetTime = preferences.dailyMinutes || preferences.dailyTargetMinutes || 15;
    setAvailableTime(targetTime);
  }, [preferences]);

  useEffect(() => {
    const generatedSessions = generatePracticeSessions(availableTime);
    setSessions(generatedSessions);
  }, [availableTime]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(time => {
          if (time <= 1) {
            // Time's up for current activity
            handleActivityComplete();
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    }
    
    return () => clearInterval(interval);
  }, [isActive, timeRemaining]);

  const startSession = (session: PracticeSession) => {
    setSelectedSession(session);
    setCurrentActivityIndex(0);
    setTimeRemaining(session.activities[0].timeAllocation * 60); // convert to seconds
    setIsActive(true);
  };

  const handleActivityComplete = () => {
    if (!selectedSession) return;
    
    // Move to next activity or end session
    if (currentActivityIndex < selectedSession.activities.length - 1) {
      const nextIndex = currentActivityIndex + 1;
      setCurrentActivityIndex(nextIndex);
      setTimeRemaining(selectedSession.activities[nextIndex].timeAllocation * 60);
    } else {
      // Session complete
      setIsActive(false);
      setSelectedSession(null);
      setCurrentActivityIndex(0);
      alert('🎉 Practice session completed! Great job!');
    }
  };

  const navigateToActivity = (activity: PracticeActivity) => {
    router.push(`/practice/${activity.type}?guided=true&timeLimit=${activity.timeAllocation}`);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 text-blue-800 border-blue-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      purple: 'bg-purple-100 text-purple-800 border-purple-200'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  if (selectedSession && isActive) {
    const currentActivity = selectedSession.activities[currentActivityIndex];
    
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          {/* Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Activity {currentActivityIndex + 1} of {selectedSession.activities.length}</span>
              <span>{formatTime(timeRemaining)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                style={{ 
                  width: `${((currentActivity.timeAllocation * 60 - timeRemaining) / (currentActivity.timeAllocation * 60)) * 100}%` 
                }}
              />
            </div>
          </div>
          
          {/* Current Activity */}
          <div className="mb-8">
            <div className="text-4xl mb-4">{currentActivity.icon}</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{currentActivity.title}</h2>
            <p className="text-gray-600 mb-6">{currentActivity.description}</p>
            
            <button
              onClick={() => navigateToActivity(currentActivity)}
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors text-lg font-medium"
            >
              Start Practice
            </button>
          </div>
          
          {/* Session Info */}
          <div className="border-t pt-4">
            <p className="text-sm text-gray-500">
              Time allocated: {currentActivity.timeAllocation} minutes
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Guided Practice Sessions</h1>
              <p className="text-gray-600">Structured learning designed for optimal progress</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Available Time</p>
                <div className="flex items-center space-x-2">
                  <span className="text-2xl font-bold text-blue-600">{availableTime}</span>
                  <span className="text-gray-500">min</span>
                  <button
                    onClick={() => setShowTimeInput(!showTimeInput)}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    ✏️
                  </button>
                </div>
              </div>
              
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                Level: {level}
              </span>
            </div>
          </div>
          
          {showTimeInput && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">
                  Set practice time:
                </label>
                <select
                  value={availableTime}
                  onChange={(e) => setAvailableTime(Number(e.target.value))}
                  className="border border-gray-300 rounded px-3 py-1 text-sm"
                >
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
                <button
                  onClick={() => setShowTimeInput(false)}
                  className="text-green-600 hover:text-green-700 text-sm"
                >
                  ✓ Set
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Session Options */}
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
          {sessions.map((session) => (
            <div key={session.id} className="bg-white rounded-lg shadow-lg p-6">
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{session.title}</h3>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <span>⏰ {session.totalTime} minutes</span>
                  <span>•</span>
                  <span>{session.activities.length} activities</span>
                </div>
              </div>
              
              {/* Activity List */}
              <div className="space-y-3 mb-6">
                {session.activities.map((activity, index) => (
                  <div
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg border ${getColorClasses(activity.color)}`}
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-lg">{activity.icon}</span>
                      <div>
                        <p className="font-medium">{activity.title}</p>
                        <p className="text-xs opacity-75">{activity.description}</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium">{activity.timeAllocation}min</span>
                  </div>
                ))}
              </div>
              
              <button
                onClick={() => startSession(session)}
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Start Session
              </button>
            </div>
          ))}
        </div>
        
        {/* Free Practice Link */}
        <div className="mt-8 text-center">
          <button
            onClick={() => router.push('/practice')}
            className="text-blue-600 hover:text-blue-700 text-sm underline"
          >
            Or choose individual practice activities
          </button>
        </div>
      </div>
    </div>
  );
}
