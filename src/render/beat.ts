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
  /** Mốc giờ viết tay, cho lần phát không đi thẳng từ đầu tới cuối; chỗ trong động tác tính bằng phần 0..1. */
  beat?: (dur: number) => Beat | null;
}
const one = (draw: number, hit: number, whip: number): Mark => ({ draw, hit: [hit], whip });
/** Hồ Tinh bắn lửa ở các giây này kể từ lúc phân thân; `cao` là đoạn cào dùng chung cho cú vung ấy. */
const VOLLEYS = [1.87, 4.67, 7.47];

/**
 * Quái trúng đòn khi hết thời gian lấy đà. Luật chơi chỉ phát động tác thêm 0,35 giây nhưng con quái còn đứng thở lâu hơn thế,
 * nên phần thu về được kéo ra cho hết `rest` giây; có lệnh mới thì chuyển ngay.
 */
const foe = (whip: number, rest: number): Play => ({
  mark: one(0.46, 0.64, whip),
  at: (dur) => [dur - 0.35],
  beat: (dur) => { const t = dur - 0.35; return [[0, 0], [t - whip, 0.46], [t, 0.64], [t + rest * 0.45, 0.84], [t + rest, 1]]; },
});

export const PLAYS: Record<string, Record<string, Play>> = {
  'moc-tinh': {
    atk1: { mark: one(0.42, 0.65, 0.34), at: [1.05] },
    atk2: { mark: one(0.42, 0.65, 0.34), at: [0.95] },
    // Dậm rễ: một cú dậm rồi ba nhịp dồn rễ, mỗi nhịp một vùng đỏ.
    e: { mark: { draw: 0.3, hit: [0.445, 0.57, 0.71, 0.85], whip: 0.26 }, at: (dur) => (dur > 4 ? [1.1] : [1.0, 1.5, 2.0, 2.5]) },
    f: { mark: one(0.41, 0.57, 0.2), at: [0.6] },
  },
  'ho-tinh': {
    // Lấy đà, lao đi trong 0,22 giây, rồi luật chơi nối sang cú cào.
    atk1: { mark: one(0.42, 0.62, 0.2), at: [0.75], beat: (dur) => [[0, 0], [0.56, 0.42], [0.77, 0.62], [1.0, 0.74], [dur, 1]] },
    // Bản 0,7 giây chỉ là đoạn sau của cú vung đã lấy đà trong `f`.
    atk2: { mark: one(0.4, 0.6, 0.2), at: (dur) => (dur < 0.8 ? [0.02] : [0.65]), beat: (dur) => (dur < 0.8 ? [[0, 0.6], [dur, 1]] : null) },
    q: { mark: one(0.42, 0.6, 0.22), at: [0.75] },
    f: { mark: one(0.5, 0.62, 0.22), at: VOLLEYS, beat: (dur) => [[0, 0], [0.7, 0.24], ...VOLLEYS.flatMap((t): Beat => [[t - 0.75, 0.24], [t - 0.24, 0.5], [t, 0.62], [t + 0.6, 0.76], [t + 0.601, 0.24]]).slice(0, -1), [dur, 1]] },
    spin: { mark: one(0.4, 0.69, 0.42), at: [1.62] },
  },
  'vo-thanh': {
    atk1: { mark: one(0.42, 0.62, 0.24), at: [0.85] },
    // Khăn bên trái rồi khăn bên phải.
    atk2: { mark: { draw: 0.3, hit: [0.44, 0.66], whip: 0.24 }, at: [0.9, 1.35] },
    atk3: { mark: one(0.44, 0.62, 0.22), at: [0.75] },
    q: { mark: one(0.42, 0.62, 0.2), at: [0.75], beat: (dur) => [[0, 0], [0.56, 0.42], [0.77, 0.62], [0.98, 0.74], [dur, 1]] },
    e: { mark: one(0.44, 0.62, 0.22), at: [0.9] },
    f: { mark: one(0.46, 0.66, 0.26), at: [1.35] },
  },
  'ngu-tinh': {
    // Ngoi lên lấy đà rồi đớp, phun hoặc quật; cú đánh tới nơi đúng lúc hết động tác này.
    charge: { mark: one(0.62, 1, 0.17), at: (dur) => [dur] },
    atk2: { mark: one(0, 0.02, 0.02), at: [0.02], beat: (dur) => [[0, 0], [dur, 1]] },
  },
  // Động tác soạn đúng bằng thời lượng của đòn, chỉ cần ghi lại lúc chạm.
  'man-cam': {
    atk1: { mark: one(0.37, 0.4348, 0.15), at: [1] },
    atk2: { mark: { draw: 0.255, hit: [0.95 / 3, 0.45, 1.75 / 3, 2.15 / 3, 0.85], whip: 0.18 }, at: [0.985, 1.385, 1.785, 2.185, 2.585] },
    e: { mark: one(0.285, 0.3235, 0.13), at: [1.1] },
    spin: { mark: one(0.39, 0.575, 0.58), at: [1.7] },
  },
  'ma-re': { attack: foe(0.16, 0.8) },
  // Lao đi trong nửa sau của lúc lấy đà; động tác dài đúng bằng đòn.
  'bong-cao': { attack: { mark: one(0.27, 0.545, 0.21), at: (dur) => [dur - 0.35] } },
  // Phồng ba nấc rồi nổ; động tác dài đúng bằng đòn.
  'nam-cam': { attack: { mark: one(0.1, 0.75, 0.3), at: (dur) => [dur - 0.35], beat: (dur) => [[0, 0], [dur - 0.35, 0.75], [dur, 1]] } },
  'linh-vo-oc': { attack: foe(0.16, 0.8) },
  'tuong-dat': { attack: foe(0.24, 1.1) },
  'cu-tram': {
    atk1: { mark: one(0.46, 0.64, 0.26), at: (dur) => [dur - 0.6] },
    atk2: { mark: one(0.46, 0.64, 0.26), at: (dur) => [dur - 0.6] },
    atk3: { mark: one(0.46, 0.64, 0.28), at: (dur) => [dur - 0.6] },
  },
};

/** Mốc giờ cho một lần phát, hoặc null nếu động tác này không có mốc. */
export function beatOf(id: string, name: string, dur: number, len: number): Beat | null {
  const p = dur > 0 ? PLAYS[id]?.[name] : undefined;
  if (!p) return null;
  const own = p.beat?.(dur);
  if (own) return own.map(([t, u]) => [t, u * len] as const);
  const at = typeof p.at === 'function' ? p.at(dur) : p.at;
  const { draw, hit, whip } = p.mark;
  const w = Math.min(whip, at[0]! * 0.6);
  const out: [number, number][] = [[0, 0], [at[0]! - w, draw * len]];
  at.forEach((t, i) => out.push([t, hit[Math.min(i, hit.length - 1)]! * len]));
  // Ít lần chạm hơn số nhịp có trong động tác thì đi thẳng tới đoạn cuối.
  if (at[at.length - 1]! < dur) out.push([dur, len]);
  return out;
}
