/**
 * Mốc giờ của đòn quái và boss, để dáng người khớp vùng đỏ báo trước.
 * Luật chơi quyết định đòn trúng lúc nào (`src/core/bosses.ts`, `balance.ts`); bảng này chỉ chép lại các mốc đó cho phần vẽ,
 * và có ca kiểm thử chạy luật chơi thật để đối chiếu.
 */
import type { Beat } from './walker.ts';

/** Chỗ của các mốc trong động tác (phần của cả động tác): hết lấy đà, rồi từng lần chạm. */
export interface Mark {
  draw: number;
  hit: readonly number[];
  /** Từ lúc hết lấy đà tới lúc chạm mất bao nhiêu giây khi chơi. */
  whip: number;
}
type Hits = readonly number[] | ((dur: number) => readonly number[]);
interface Play {
  mark: Mark;
  /** Giây trúng đòn kể từ lúc bắt đầu phát, theo thời lượng luật chơi yêu cầu. */
  at: Hits;
}
const one = (draw: number, hit: number, whip: number): Mark => ({ draw, hit: [hit], whip });


export const PLAYS: Record<string, Record<string, Play>> = {
  'moc-tinh': {
    atk1: { mark: one(0.42, 0.65, 0.34), at: [1.05] },
    atk2: { mark: one(0.42, 0.65, 0.34), at: [0.95] },
    // Dậm rễ: một cú dậm rồi ba nhịp dồn rễ, mỗi nhịp một vùng đỏ.
    e: { mark: { draw: 0.3, hit: [0.445, 0.57, 0.71, 0.85], whip: 0.26 }, at: (dur) => (dur > 4 ? [1.1] : [1.0, 1.5, 2.0, 2.5]) },
    f: { mark: one(0.41, 0.57, 0.2), at: [0.6] },
  },
};

/** Mốc giờ cho một lần phát, hoặc null nếu động tác này không có mốc. */
export function beatOf(id: string, name: string, dur: number, len: number): Beat | null {
  const p = dur > 0 ? PLAYS[id]?.[name] : undefined;
  if (!p) return null;
  const at = typeof p.at === 'function' ? p.at(dur) : p.at;
  const { draw, hit, whip } = p.mark;
  const w = Math.min(whip, at[0]! * 0.6);
  const out: [number, number][] = [[0, 0], [at[0]! - w, draw * len]];
  at.forEach((t, i) => out.push([t, hit[Math.min(i, hit.length - 1)]! * len]));
  // Ít lần chạm hơn số nhịp có trong động tác thì đi thẳng tới đoạn cuối.
  if (at[at.length - 1]! < dur) out.push([dur, len]);
  return out;
}
