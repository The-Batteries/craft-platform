import type { ScoringGrade, ScoringVerdict, ScriptureSource } from '@craft/contract';

export const SCRIPTURE_BADGE: Record<ScriptureSource, string> = {
  quran: 'bg-[#D4FF00]/15 text-[#D4FF00] border-[#D4FF00]/50',
  taurat: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  zabur: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  injil: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
};

export const GRADE_STYLE: Record<ScoringGrade, string> = {
  S: 'bg-[#D4FF00]/15 text-[#D4FF00] border-[#D4FF00]/50',
  A: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  B: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  C: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  D: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export const VERDICT_STYLE: Record<ScoringVerdict, string> = {
  APPROVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  CONDITIONAL_SHURA: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};
