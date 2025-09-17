// 把 minutes 轉成各題型題數（不顯示倒數，只做上限控制）
export type StepType = 'match-pic'|'listen-choice'|'word-order'|'shadow';
export type PlanStep = { type: StepType; count: number };
export type PipelinePlan = { steps: PlanStep[]; totalMs: number };

const MODULE_SPEC = {
  'match-pic':     { avgSec: 18, weight: 0.35 },
  'listen-choice': { avgSec: 20, weight: 0.30 },
  'word-order':    { avgSec: 32, weight: 0.20 },
  'shadow':        { avgSec: 40, weight: 0.15 }
} as const;

export function buildPipelinePlan(minutes: 5|10|15, level:'A0'|'A1'|'A2'): PipelinePlan {
  const totalMs = minutes*60*1000;
  // 依易→難排序固定，權重按 MODULE_SPEC
  const order: StepType[] = ['match-pic','listen-choice','word-order','shadow'];
  const totalSec = minutes*60;
  const steps: PlanStep[] = order.map((t) => {
    const shareSec = totalSec * MODULE_SPEC[t].weight;
    const c = Math.max(1, Math.floor(shareSec / MODULE_SPEC[t].avgSec));
    return { type: t, count: c };
  });
  // 調整總數：至少每型 1 題；可依 level 微調（A0 增加前兩型，A2 增加後兩型）
  if (level==='A0') { steps[0].count += 1; steps[1].count += 1; }
  if (level==='A2') { steps[2].count += 1; steps[3].count += 1; }
  return { steps, totalMs };
}
