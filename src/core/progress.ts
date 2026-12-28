import { LAST_LEVEL } from './data/levels.ts';

export type SkillId = 'q' | 'e' | 'r' | 'f';
export type Checkpoint = 'start' | 'cp' | 'man-cam';

export interface Progress {
  v: 1;
  /** Ải đã qua (0 là mở đầu). */
  cleared: number[];
  /** Ải đã nhặt Tiếng Vọng. */
  echoes: number[];
  /** Kết đã xem (1, 2). */
  endings: number[];
  at: { level: number; cp: Checkpoint };
}

export const newProgress = (): Progress => ({ v: 1, cleared: [], echoes: [], endings: [], at: { level: 0, cp: 'start' } });

const add = (xs: number[], x: number) => (xs.includes(x) ? xs : [...xs, x].sort((a, b) => a - b));

export const ECHO_TOTAL = 4;
export const hasSkill = (p: Progress, s: SkillId): boolean =>
  s === 'q' || (s === 'e' && p.cleared.includes(1)) || (s === 'r' && p.cleared.includes(2)) || (s === 'f' && p.cleared.includes(3));
export const hasMaster = (p: Progress) => p.cleared.includes(4);
export const hasAllEchoes = (p: Progress) => p.echoes.length >= ECHO_TOTAL;
export const missingEchoes = (p: Progress) => ECHO_TOTAL - p.echoes.length;
export const levelOpen = (p: Progress, id: number) => id === 0 || (id <= LAST_LEVEL && p.cleared.includes(id - 1));
export const isFresh = (p: Progress) => p.cleared.length === 0 && p.at.level === 0;

export const withEcho = (p: Progress, level: number): Progress => ({ ...p, echoes: add(p.echoes, level) });
export const withCleared = (p: Progress, level: number): Progress => ({
  ...p,
  cleared: add(p.cleared, level),
  at: { level: Math.min(level + 1, LAST_LEVEL), cp: 'start' },
});
export const withEnding = (p: Progress, ending: number): Progress => ({ ...withCleared(p, LAST_LEVEL), endings: add(p.endings, ending) });
export const withPoint = (p: Progress, level: number, cp: Checkpoint): Progress => ({ ...p, at: { level, cp } });

export const serialize = (p: Progress) => JSON.stringify(p);

/** Đọc dữ liệu lưu. Trả về null nếu hỏng hoặc khác phiên bản. */
export function parseProgress(raw: string | null): Progress | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<Progress> | null;
    if (!o || o.v !== 1) return null;
    const ints = (xs: unknown, lo: number, hi: number): number[] | null =>
      Array.isArray(xs) && xs.every((x) => Number.isInteger(x) && x >= lo && x <= hi) ? [...new Set(xs as number[])].sort((a, b) => a - b) : null;
    const cleared = ints(o.cleared, 0, LAST_LEVEL);
    const echoes = ints(o.echoes, 1, ECHO_TOTAL);
    const endings = ints(o.endings, 1, 2);
    if (!cleared || !echoes || !endings || !o.at) return null;
    const { level, cp } = o.at;
    if (!Number.isInteger(level) || !['start', 'cp', 'man-cam'].includes(cp)) return null;
    const p: Progress = { v: 1, cleared, echoes, endings, at: { level, cp } };
    if (level < 0 || !levelOpen(p, level)) return null;
    if (cp === 'man-cam' && (level !== LAST_LEVEL || !hasAllEchoes(p))) return null;
    return p;
  } catch {
    return null;
  }
}
