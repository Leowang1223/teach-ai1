// Session conductor for automatic sequential practice
export type StepType = 'match-pic' | 'word-order' | 'listen-choice' | 'shadow';

export const DEFAULT_FLOW: StepType[] = [
  'match-pic',
  'word-order', 
  'listen-choice',
  'shadow'
];

export const STEP_LABELS: Record<StepType, string> = {
  'match-pic': 'Picture Matching',
  'word-order': 'Word Order',
  'listen-choice': 'Listening Practice',
  'shadow': 'Shadow Reading'
};

export const STEP_ROUTES: Record<StepType, string> = {
  'match-pic': '/practice/match-pic',
  'word-order': '/practice/word-order',
  'listen-choice': '/practice/listen-choice',
  'shadow': '/shadow'
};

export interface SessionPlan {
  steps: StepType[];
  totalMs: number; // 依 settings 5/10/20 分鐘換算
  stepTimeMs: number; // 每個步驟的時間
  sessionId: string;
  level: 'A0' | 'A1' | 'A2';
}

/**
 * 根據時間和等級創建練習計劃
 */
export function makePlan(minutes: number, level: 'A0' | 'A1' | 'A2'): SessionPlan {
  let steps = [...DEFAULT_FLOW];
  
  // 根據等級微調步驟
  if (level === 'A0') {
    // A0 重點放在基礎練習
    steps = ['match-pic', 'word-order', 'listen-choice'];
  } else if (level === 'A1') {
    // A1 保持完整流程
    steps = [...DEFAULT_FLOW];
  } else if (level === 'A2') {
    // A2 更多口語練習
    steps = ['match-pic', 'listen-choice', 'shadow', 'word-order'];
  }
  
  const totalMs = minutes * 60 * 1000;
  const stepTimeMs = Math.floor(totalMs / steps.length);
  
  return {
    steps,
    totalMs,
    stepTimeMs,
    sessionId: generateSessionId(),
    level
  };
}

/**
 * 生成會話 ID
 */
function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 計算會話進度
 */
export function calculateProgress(plan: SessionPlan, stepIndex: number, startedAt: number): {
  currentStep: StepType | null;
  nextStep: StepType | null;
  stepProgress: number; // 0-1
  totalProgress: number; // 0-1
  timeLeftMs: number;
  isCompleted: boolean;
  isExpired: boolean;
} {
  const now = Date.now();
  const elapsedMs = now - startedAt;
  const timeLeftMs = Math.max(0, plan.totalMs - elapsedMs);
  const isExpired = timeLeftMs <= 0;
  const isCompleted = stepIndex >= plan.steps.length;
  
  const currentStep = isCompleted ? null : plan.steps[stepIndex];
  const nextStep = stepIndex + 1 < plan.steps.length ? plan.steps[stepIndex + 1] : null;
  
  // 計算當前步驟的進度
  const stepElapsedMs = elapsedMs % plan.stepTimeMs;
  const stepProgress = Math.min(1, stepElapsedMs / plan.stepTimeMs);
  
  // 計算總進度
  const totalProgress = Math.min(1, (stepIndex + stepProgress) / plan.steps.length);
  
  return {
    currentStep,
    nextStep,
    stepProgress,
    totalProgress,
    timeLeftMs,
    isCompleted,
    isExpired
  };
}

/**
 * 格式化剩餘時間
 */
export function formatTimeLeft(timeLeftMs: number): string {
  const totalSeconds = Math.ceil(timeLeftMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * 獲取步驟路由（帶會話參數）
 */
export function getStepRoute(step: StepType, sessionId: string): string {
  const baseRoute = STEP_ROUTES[step];
  return `${baseRoute}?session=${sessionId}`;
}
