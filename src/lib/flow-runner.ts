// 控制整段 pipeline：不渲染倒數，只在背景計算 elapsed，達到 softStop 就結束。
import { PipelinePlan, PlanStep } from './plan';

export type FlowState = {
  plan: PipelinePlan;
  stepIndex: number;
  startedAt: number;      // ms
  served: Record<PlanStep['type'], number>; // 已供題數
  softGraceMs: number;    // 允許超時完當前題，例如 30_000
};

export function makeFlowState(plan: PipelinePlan): FlowState {
  return {
    plan, stepIndex: 0, startedAt: Date.now(),
    served: { 'match-pic':0, 'listen-choice':0, 'word-order':0, 'shadow':0 },
    softGraceMs: 30000
  };
}

export function shouldSoftStop(s: FlowState): boolean {
  const elapsed = Date.now() - s.startedAt;
  return elapsed >= s.plan.totalMs;
}

export function currentStep(s: FlowState): PlanStep | null {
  return s.plan.steps[s.stepIndex] ?? null;
}

export function incServed(s: FlowState, type: PlanStep['type']) {
  s.served[type] = (s.served[type] ?? 0) + 1;
}

export function stepQuotaReached(s: FlowState): boolean {
  const step = currentStep(s);
  if (!step) return true;
  return (s.served[step.type] || 0) >= step.count;
}

export function nextStep(s: FlowState): 'CONTINUE'|'END' {
  s.stepIndex++;
  if (s.stepIndex >= s.plan.steps.length) return 'END';
  return 'CONTINUE';
}
