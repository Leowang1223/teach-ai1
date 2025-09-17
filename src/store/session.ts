import { create } from 'zustand';
import type { UserLevel, Preferences, WrongItem } from '@/types/content';
import type { SessionPlan } from '@/lib/conductor';
import type { PipelinePlan, StepType } from '@/lib/plan';
import type { FlowState } from '@/lib/flow-runner';
import type { Mode, SessionPlan as RunnerPlan } from '@/engine/session-plan';

export interface SessionState {
  // 使用者等級
  level: UserLevel;
  
  // 偏好設定
  preferences: Preferences;
  
  // 錯題暫存
  wrongBank: WrongItem[];
  
  // 本回合 ID
  sessionId: string;
  
  // 分班測驗狀態
  placementScore: number;
  placementCompleted: boolean;
  
  // 會話導航狀態 (舊版)
  plan: SessionPlan | null;
  stepIndex: number;
  startedAt: number; // ms
  
  // Pipeline 模式狀態
  mode: 'pipeline' | 'free' | 'session';
  pipelinePlan: PipelinePlan | null;
  flow: FlowState | null;
  
  // Session Runner 狀態
  sessionPlan: RunnerPlan | null;
  sessionMode: Mode | null;
  currentSegment: number;
  segmentStartTime: number;
  sessionStartTime: number;
  isSessionPaused: boolean;
}

export interface SessionActions {
  // 基本設定方法
  setLevel: (level: UserLevel) => void;
  setPreferences: (newPreferences: Partial<Preferences>) => void;
  
  // 錯題管理
  pushWrong: (item: WrongItem) => void;
  clearWrong: () => void;
  
  // Session 管理
  generateNewSession: () => void;
  setPlacementScore: (score: number) => void;
  setPlacementCompleted: (completed: boolean) => void;
  
  // 會話導航方法 (舊版)
  startSession: (minutes: number, level: UserLevel) => void;
  nextStep: () => void;
  tick: () => void;
  getCurrentProgress: () => any;
  endSession: () => void;
  
  // Pipeline 模式方法
  startPipeline: (minutes: 5|10|15) => void;
  markServed: (type: StepType) => void;
  gotoNext: () => 'CONTINUE'|'END';
  resetPipeline: () => void;
  
  // Session Runner 方法
  startSessionRunner: (daily: 5|10|20) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  nextSegment: () => 'CONTINUE'|'END';
  resetSessionRunner: () => void;
  getCurrentSegment: () => { mode: Mode; minutes: number; elapsed: number } | null;
  getSessionProgress: () => { totalMinutes: number; elapsed: number; remaining: number };
}

const generateSessionId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const useSessionStore = create<SessionState & SessionActions>((set, get) => ({
  // 初始狀態
  level: 'A0',
  preferences: {
    dailyTargetMinutes: 10,
    dailyMinutes: 10,
    soundEnabled: true,
    notificationsEnabled: true,
  },
  wrongBank: [],
  sessionId: generateSessionId(),
  placementScore: 0,
  placementCompleted: false,
  
  // 舊版狀態
  plan: null,
  stepIndex: 0,
  startedAt: 0,
  
  // Pipeline 狀態
  mode: 'free',
  pipelinePlan: null,
  flow: null,
  
  // Session Runner 狀態
  sessionPlan: null,
  sessionMode: null,
  currentSegment: 0,
  segmentStartTime: 0,
  sessionStartTime: 0,
  isSessionPaused: false,
  
  // 基本設定方法
  setLevel: (level) => set({ level }),
  
  setPreferences: (newPreferences) => set((state) => ({
    preferences: { ...state.preferences, ...newPreferences }
  })),
  
  // 錯題管理
  pushWrong: (item) => set((state) => ({
    wrongBank: [...state.wrongBank, item]
  })),
  
  clearWrong: () => set({ wrongBank: [] }),
  
  // Session 管理
  generateNewSession: () => set({
    sessionId: generateSessionId(),
    wrongBank: [],
    placementScore: 0,
    placementCompleted: false,
  }),
  
  setPlacementScore: (score) => set({ placementScore: score }),
  
  setPlacementCompleted: (completed) => set({ placementCompleted: completed }),
  
  // 會話導航方法 (舊版)
  startSession: (minutes, level) => {
    const { makePlan } = require('@/lib/conductor');
    const plan = makePlan(minutes, level);
    set({
      plan,
      stepIndex: 0,
      startedAt: Date.now(),
    });
  },
  
  nextStep: () => {
    const state = get();
    if (!state.plan) return;
    
    const newStepIndex = state.stepIndex + 1;
    set({ stepIndex: newStepIndex });
    
    const { calculateProgress } = require('@/lib/conductor');
    const progress = calculateProgress(state.plan, newStepIndex, state.startedAt);
    
    if (progress.isCompleted || progress.isExpired) {
      if (typeof window !== 'undefined') {
        window.location.href = '/review';
      }
    }
  },
  
  tick: () => {
    const state = get();
    if (!state.plan) return;
    
    const { calculateProgress } = require('@/lib/conductor');
    const progress = calculateProgress(state.plan, state.stepIndex, state.startedAt);
    
    if (progress.isExpired) {
      if (typeof window !== 'undefined') {
        window.location.href = '/review';
      }
    }
  },
  
  getCurrentProgress: () => {
    const state = get();
    if (!state.plan) return null;
    
    const { calculateProgress } = require('@/lib/conductor');
    return calculateProgress(state.plan, state.stepIndex, state.startedAt);
  },
  
  endSession: () => set({
    plan: null,
    stepIndex: 0,
    startedAt: 0,
  }),
  
  // Pipeline 模式方法
  startPipeline: (minutes) => {
    const state = get();
    const { buildPipelinePlan } = require('@/lib/plan');
    const { makeFlowState } = require('@/lib/flow-runner');
    
    const plan = buildPipelinePlan(minutes, state.level);
    const flow = makeFlowState(plan);
    
    set({
      mode: 'pipeline',
      pipelinePlan: plan,
      flow,
    });
  },
  
  markServed: (type) => {
    const state = get();
    if (!state.flow) return;
    
    const { incServed } = require('@/lib/flow-runner');
    incServed(state.flow, type);
    set({ flow: state.flow });
  },
  
  gotoNext: () => {
    const state = get();
    if (!state.flow) return 'END';
    
    const { nextStep } = require('@/lib/flow-runner');
    const result = nextStep(state.flow);
    set({ flow: state.flow });
    return result;
  },
  
  resetPipeline: () => set({
    mode: 'free',
    pipelinePlan: null,
    flow: null,
  }),
  
  // Session Runner 方法
  startSessionRunner: (daily) => {
    const { defaultPlan } = require('@/engine/session-plan');
    const plan = defaultPlan(daily);
    const now = Date.now();
    
    set({
      mode: 'session',
      sessionPlan: plan,
      sessionMode: plan[0]?.mode || null,
      currentSegment: 0,
      segmentStartTime: now,
      sessionStartTime: now,
      isSessionPaused: false,
    });
  },
  
  pauseSession: () => set({ isSessionPaused: true }),
  
  resumeSession: () => {
    const now = Date.now();
    set({ 
      isSessionPaused: false,
      segmentStartTime: now, // 重設當前段落開始時間
    });
  },
  
  nextSegment: () => {
    const state = get();
    if (!state.sessionPlan) return 'END';
    
    const nextIndex = state.currentSegment + 1;
    
    if (nextIndex >= state.sessionPlan.length) {
      return 'END';
    }
    
    const now = Date.now();
    set({
      currentSegment: nextIndex,
      sessionMode: state.sessionPlan[nextIndex].mode,
      segmentStartTime: now,
    });
    
    return 'CONTINUE';
  },
  
  resetSessionRunner: () => set({
    mode: 'free',
    sessionPlan: null,
    sessionMode: null,
    currentSegment: 0,
    segmentStartTime: 0,
    sessionStartTime: 0,
    isSessionPaused: false,
  }),
  
  getCurrentSegment: () => {
    const state = get();
    if (!state.sessionPlan || state.currentSegment >= state.sessionPlan.length) {
      return null;
    }
    
    const segment = state.sessionPlan[state.currentSegment];
    const elapsed = state.isSessionPaused ? 0 : (Date.now() - state.segmentStartTime) / 1000 / 60; // 分鐘
    
    return {
      mode: segment.mode,
      minutes: segment.minutes,
      elapsed,
    };
  },
  
  getSessionProgress: () => {
    const state = get();
    if (!state.sessionPlan) {
      return { totalMinutes: 0, elapsed: 0, remaining: 0 };
    }
    
    const totalMinutes = state.sessionPlan.reduce((sum, seg) => sum + seg.minutes, 0);
    const elapsed = state.isSessionPaused ? 0 : (Date.now() - state.sessionStartTime) / 1000 / 60;
    const remaining = Math.max(0, totalMinutes - elapsed);
    
    return { totalMinutes, elapsed, remaining };
  },
}));
