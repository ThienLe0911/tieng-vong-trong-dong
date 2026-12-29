/**
 * Bộ soạn động tác theo mốc riêng của từng bộ phận, dùng cho mọi cơ thể.
 * Chân ghi bằng chỗ đặt mũi chân trên mặt đất rồi tính ngược ra góc, nên thân nhún thế nào bàn chân vẫn bám đất.
 */
import * as THREE from 'three';
import { centre, gait, legPose, lift, pitchDown, pitchUp, solveLeg, swing, type LegSize, type Steps } from '../../src/render/leg.ts';
import type { LegSpec } from '../../src/render/walker.ts';
import type { Pose, Puppet, V3 } from './rig.ts';

export const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
export const quat = (r: readonly number[]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
export const euler = (q: THREE.Quaternion): V3 => {
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return [e.x, e.y, e.z];
};

export type Track = [t: number, value: number[]][];
/** Mốc của từng bộ phận. Xương thì ghi góc, `$root` là dời cả người, chân thì ghi [ngang, cao, trước, chúc mũi, xoay] của mũi chân. */
export type Score = Record<string, Track>;

/** Đường cong qua các mốc, không vọt quá mốc và không khựng ở mốc giữa. */
export function curve(k: Track, t: number): number[] {
  const n = k.length;
  if (t <= k[0]![0]) return k[0]![1];
  if (t >= k[n - 1]![0]) return k[n - 1]![1];
  let i = 0;
  while (t > k[i + 1]![0]) i++;
  const [t0, a] = k[i]!;
  const [t1, b] = k[i + 1]!;
  const h = t1 - t0;
  const u = (t - t0) / h;
  const slope = (j: number, c: number) => {
    if (j <= 0 || j >= n - 1) return 0;
    const [x0, x1, x2] = [k[j - 1]![0], k[j]![0], k[j + 1]![0]];
    const d0 = (k[j]![1][c]! - k[j - 1]![1][c]!) / (x1 - x0);
    const d1 = (k[j + 1]![1][c]! - k[j]![1][c]!) / (x2 - x1);
    if (d0 * d1 <= 0) return 0;
    const [w0, w1] = [2 * (x2 - x1) + (x1 - x0), x2 - x1 + 2 * (x1 - x0)];
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  };
  return a.map((x, c) => (2 * u ** 3 - 3 * u * u + 1) * x + (u ** 3 - 2 * u * u + u) * h * slope(i, c) + (3 * u * u - 2 * u ** 3) * b[c]! + (u ** 3 - u * u) * h * slope(i + 1, c));
}

/** Một hàng mốc: giá trị, `null` là không đặt mốc ở cột đó, `0` là về tư thế nền. */
export type Row = (readonly number[] | null | 0)[];
export type Sheet = Record<string, Row>;

/** Giữ nguyên dáng của cột `i` tới thời điểm `t`: chèn thêm một cột y hệt ngay sau nó. */
export const hold = (T: readonly number[], rows: Sheet, i: number, t: number): [number[], Sheet] => [
  [...T.slice(0, i + 1), t, ...T.slice(i + 1)],
  Object.fromEntries(Object.entries(rows).map(([n, r]) => [n, r.length > i ? [...r.slice(0, i + 1), r[i]!, ...r.slice(i + 1)] : r])),
];

/** Bên trái và bên phải làm đối xứng: ghi hàng của bên trái. */
export const pair = (name: string, row: Row): Sheet => ({ [`${name}L`]: row, ...mirror({ [`${name}L`]: row }) });
/** Soi gương một bảng mốc: trái thành phải. */
export const mirror = (rows: Sheet): Sheet => Object.fromEntries(Object.entries(rows).map(([n, row]) => {
  const to = /[LR]$/.test(n) ? n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L') : n;
  const shift = n.startsWith('foot') || n === '$root';
  return [to, row.map((v) => (v === null || v === 0 ? v : shift ? v.map((x, i) => (i === 0 || i === 4 ? -x : x)) : [v[0]!, -(v[1] ?? 0), -(v[2] ?? 0)]))];
}));

export interface Stage {
  /** Tư thế đứng đã duyệt. */
  base: Pose;
  legs: readonly LegSpec[];
  /** Bộ phận nào đi trước bao nhiêu phần của động tác; số âm là đi sau. */
  lead?: Record<string, number>;
  /** Tay hay vũ khí không được chìm xuống đất: chìm bao nhiêu thì cả cánh tay nhấc lên bấy nhiêu quanh vai. */
  tips?: readonly Tip[];
  /** Số mẫu mỗi giây. */
  rate?: number;
}
export interface Tip {
  /** Xương nối vào thân, và xương cuối mang các điểm. */
  arm: string;
  end: string;
  points: readonly V3[];
  /** Điểm thấp nhất được phép thấp tới đâu. */
  floor?: number;
}

/** Soạn động tác cho một con rối. */
export class Actor {
  readonly p: Puppet;
  readonly o: Stage;
  /** Chỗ đặt mũi chân lúc đứng, suy ra từ tư thế nền và ép xuống mặt đất. */
  readonly stand: Record<string, number[]> = {};
  private at: Map<string, THREE.Vector3>;
  private up: Map<string, string | null>;
  private size: Record<string, LegSize> = {};
  private order: string[];
  private lower: Set<string>;

  constructor(p: Puppet, o: Stage) {
    this.p = p;
    this.o = o;
    this.at = new Map(p.bones.map((b) => [b.name, v3(b.pos)]));
    this.up = new Map(p.bones.map((b) => [b.name, b.parent]));
    this.lower = new Set(o.legs.flatMap((l) => l.bones));
    this.order = p.bones.filter((b) => !p.loose.has(b.name) && !this.lower.has(b.name)).map((b) => b.name);
    for (const l of o.legs) {
      const [leg, shin, foot] = l.bones;
      this.size[foot] = { thigh: -this.at.get(shin)!.y, shin: -this.at.get(foot)!.y, ...l.sole };
      const { at, turn } = this.place(leg, o.base);
      const a = turn.multiply(quat(o.base[leg] ?? [0, 0, 0]));
      at.add(this.at.get(shin)!.clone().applyQuaternion(a));
      a.multiply(quat(o.base[shin] ?? [0, 0, 0]));
      at.add(this.at.get(foot)!.clone().applyQuaternion(a));
      const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(a.multiply(quat(o.base[foot] ?? [0, 0, 0])));
      const yaw = Math.atan2(nose.x, nose.z);
      this.stand[foot] = [at.x + Math.sin(yaw) * l.sole.toe, 0, at.z + Math.cos(yaw) * l.sole.toe, 0, yaw];
    }
  }

  /** Khớp `bone` ở đâu và xương cha xoay thế nào ở một tư thế. */
  place(bone: string, pose: Pose) {
    const chain: string[] = [];
    for (let n = this.up.get(bone) ?? null; n; n = this.up.get(n) ?? null) chain.unshift(n);
    const at = v3(pose.$root ?? [0, 0, 0]);
    const turn = new THREE.Quaternion();
    for (const n of chain) {
      at.add(this.at.get(n)!.clone().applyQuaternion(turn));
      turn.multiply(quat(pose[n] ?? [0, 0, 0]));
    }
    return { at: at.add(this.at.get(bone)!.clone().applyQuaternion(turn)), turn };
  }

  /** Tư thế ở thời điểm `t`. Đầu và cuối thì mọi bộ phận gặp nhau, ở giữa thì mỗi bộ phận lệch nhịp theo `lead`. */
  pose(s: Score, t: number, lag = 1): Pose {
    const w = lag * THREE.MathUtils.smoothstep(t, 0, 0.12) * (1 - THREE.MathUtils.smoothstep(t, 0.85, 1));
    const lead = this.o.lead ?? {};
    const get = (n: string, rest: readonly number[]) => (s[n] ? curve(s[n], t + (lead[n] ?? 0) * w) : [...rest]);
    const out: Pose = {};
    for (const n of ['$root', ...this.order]) out[n] = get(n, this.o.base[n] ?? [0, 0, 0]) as V3;
    for (const n of Object.keys(s)) if (n.startsWith('*')) out[n] = get(n, [1, 1, 1]) as V3;
    for (const l of this.o.legs) this.foot(out, l, get(l.bones[2], this.stand[l.bones[2]]!));
    for (const tip of this.o.tips ?? []) this.raise(out, tip);
    return out;
  }
  /** Nhấc cánh tay lên khỏi mặt đất, xoay ít nhất có thể quanh vai. */
  private raise(out: Pose, { arm, end, points, floor = 0 }: Tip) {
    const { at, turn } = this.place(arm, out);
    const last = this.place(end, out);
    last.turn.multiply(quat(out[end] ?? [0, 0, 0]));
    const list = points.map((p) => v3(p).applyQuaternion(last.turn).add(last.at).sub(at));
    const low = (a: number, axis: THREE.Vector3) => at.y + Math.min(...list.map((p) => p.clone().applyAxisAngle(axis, a).y));
    if (at.y + Math.min(...list.map((p) => p.y)) >= floor) return;
    const mean = list.reduce((n, p) => n.add(p), new THREE.Vector3());
    const axis = mean.cross(new THREE.Vector3(0, 1, 0)).normalize();
    let [lo, hi] = [0, 1.6];
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (low(mid, axis) < floor) lo = mid;
      else hi = mid;
    }
    const world = turn.clone().multiply(quat(out[arm] ?? [0, 0, 0])).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, hi));
    out[arm] = euler(turn.invert().multiply(world));
  }
  /** Đặt một bàn chân rồi tính ngược ra góc đùi, cẳng, cổ chân. */
  private foot(out: Pose, l: LegSpec, [x, y, z, pitch, yaw]: number[]) {
    const [leg, shin, foot] = l.bones;
    const { at, turn } = this.place(leg, out);
    const o = legPose();
    solveLeg(at, turn, v3([x!, y!, z!]), yaw!, pitch!, this.size[foot]!, o);
    out[leg] = euler(o.leg);
    out[shin] = euler(o.shin);
    out[foot] = euler(o.foot);
  }

  /** Bảng ghi phần cộng thêm vào tư thế nền (chân: vào chỗ đứng) thành bảng giá trị thật. */
  rel(rows: Sheet): Sheet {
    return Object.fromEntries(Object.entries(rows).map(([n, row]) => {
      const rest = this.stand[n] ?? (n.startsWith('*') ? [0, 0, 0] : (this.o.base[n] ?? [0, 0, 0]));
      return [n, row.map((v) => (v === null || v === 0 ? v : rest.map((x, i) => x + (v[i] ?? 0))))];
    }));
  }
  /** Bảng mốc: `T` là các cột thời gian, mỗi hàng là một bộ phận. */
  sheet(T: readonly number[], rows: Sheet): Score {
    return Object.fromEntries(Object.entries(rows).map(([n, row]) => {
      const rest = this.stand[n] ?? (n.startsWith('*') ? [1, 1, 1] : (this.o.base[n] ?? [0, 0, 0]));
      const k: Track = row.flatMap((v, i) => (v === null ? [] : [[T[i]!, v === 0 ? [...rest] : v.length < rest.length ? [...v, ...rest.slice(v.length)] : [...v]] as Track[number]]));
      return [n, k];
    }));
  }
  /** Động tác một lần, soạn bằng bảng mốc. */
  act(name: string, dur: number, T: readonly number[], rows: Sheet, o: { lag?: number; more?: (t: number, q: Pose) => void } = {}) {
    const s = this.sheet(T, rows);
    this.p.clip(name, dur, (t) => {
      const q = this.pose(s, t, o.lag ?? 1);
      o.more?.(t, q);
      return q;
    }, this.o.rate ?? 40);
    return this;
  }
  /** Động tác lặp: mỗi bộ phận là phần cộng thêm vào tư thế nền, theo thời gian 0..1. Bộ phận trong `fixed` thì là giá trị thật. */
  loop(name: string, dur: number, at: (t: number) => Record<string, readonly number[]>, fixed: Sheet = {}) {
    const still = this.sheet([0], fixed);
    this.p.clip(name, dur, (t) => {
      const s: Score = { ...still };
      for (const [n, v] of Object.entries(at(t))) {
        const rest = still[n]?.[0]![1] ?? this.stand[n] ?? (n.startsWith('*') ? [1, 1, 1] : (this.o.base[n] ?? [0, 0, 0]));
        s[n] = [[0, rest.map((x, i) => x + (v[i] ?? 0))]];
      }
      return this.pose(s, 0, 0);
    }, this.o.rate ?? 40);
    return this;
  }

  /** Mũi chân ở nhịp `ph` của vòng bước (0 là lúc chạm đất), so với chỗ đứng giữa. */
  tread(l: LegSpec, ph: number, o: { speed: number; steps: Steps; k: number; high: number; roll: number; push: number }): number[] {
    const g = gait(o.speed, 1, o.steps);
    const f = (((ph + l.beat) % 1) + 1) % 1;
    const mid = centre(1) * o.k + (l.fore ?? 0);
    if (f < g.duty) {
      const s = f / g.duty;
      return [l.side * l.wide, 0, g.step * (0.5 - s) + mid, pitchDown(s, 1, o.push) * o.roll, 0];
    }
    const u = (f - g.duty) / (1 - g.duty);
    const back = -o.speed * g.cycle * (1 - g.duty);
    return [l.side * l.wide, lift(u, o.high), swing(u, -g.step / 2 + mid, g.step / 2 + mid, back), pitchUp(u, o.push, 1, o.push) * o.roll, 0];
  }
  /** Một vòng đi. `body` cho phần thân theo nhịp; chân tự tính. */
  walk(name: string, dur: number, o: { speed: number; steps: Steps; k: number; high: number; roll: number; push?: number }, body: (t: number) => Record<string, readonly number[]>) {
    return this.loop(name, dur, (t) => ({ ...body(t), ...Object.fromEntries(this.o.legs.map((l) => {
      const at = this.tread(l, t, { ...o, push: o.push ?? 0.8 });
      return [l.bones[2], at.map((x, i) => x - this.stand[l.bones[2]]![i]!)];
    })) }));
  }
}
