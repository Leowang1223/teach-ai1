// /src/engine/session-plan.ts
export type Mode = 'match-pic'|'word-order'|'listen-choice'|'shadow';
export type Segment = { mode: Mode; minutes: number };
export type SessionPlan = Segment[];

export function defaultPlan(daily: 5|10|20): SessionPlan {
  if (daily===5)  return [{mode:'match-pic',minutes:1.5},{mode:'word-order',minutes:1.5},{mode:'listen-choice',minutes:1},{mode:'shadow',minutes:1}];
  if (daily===10) return [{mode:'match-pic',minutes:2.5},{mode:'word-order',minutes:2.5},{mode:'listen-choice',minutes:2.5},{mode:'shadow',minutes:2.5}];
  return               [{mode:'match-pic',minutes:5},{mode:'word-order',minutes:5},{mode:'listen-choice',minutes:5},{mode:'shadow',minutes:5}];
}
