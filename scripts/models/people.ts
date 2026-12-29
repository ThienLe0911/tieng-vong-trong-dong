/** Bộ phận dùng chung cho mọi nhân vật dạng người: thân, tay áo, váy, chân, bàn tay, khuôn mặt, tóc, râu. */
import * as THREE from 'three';
import { humanBones, type Build } from './human.ts';
import { moves, type Moves } from './mien.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, tone, type Key, type Tone, type Vert, type Weights } from './sculpt.ts';

export const PI = Math.PI;
export const TAU = PI * 2;
export type Paint = (a: number, v: number, p: THREE.Vector3) => Tone;
export type Side = 'L' | 'R';
export const SIDES = [['L', 1], ['R', -1]] as const;
export const wide = (v: number, a: number, b: number) => a + (b - a) * v;
export const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/** Đường cong trơn qua bảng số: cột đầu là mốc tăng dần. */
export function curve(table: readonly (readonly number[])[]) {
  return (y: number): number[] => {
    let i = 0;
    while (i < table.length - 2 && y > table[i + 1]![0]!) i++;
    const [a, b, c, d] = [table[Math.max(0, i - 1)]!, table[i]!, table[i + 1]!, table[Math.min(table.length - 1, i + 2)]!];
    const t = THREE.MathUtils.clamp((y - b[0]!) / (c[0]! - b[0]!), 0, 1);
    return b.slice(1).map((_, j) => {
      const k = j + 1;
      return 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3);
    });
  };
}

/** Mặt cắt thân người 1,7 m: [cao so với hông, nửa ngang, nửa dày, lệch trước]. */
const BODY: [number, number, number, number][] = [
  [-0.085, 0.206, 0.158, -0.008], [-0.01, 0.184, 0.142, -0.008], [0.07, 0.139, 0.106, 0], [0.16, 0.143, 0.108, 0.004], [0.27, 0.163, 0.12, 0.008],
  [0.38, 0.18, 0.121, 0.004], [0.47, 0.196, 0.108, -0.004], [0.535, 0.182, 0.086, -0.012], [0.577, 0.112, 0.07, -0.014], [0.608, 0.06, 0.057, -0.01],
];
export interface Shape {
  /** Nhân bề ngang, bề dày và cộng độ lệch trước cho từng mặt cắt. */
  w?: number[];
  d?: number[];
  z?: number[];
  /** Nếp vải: nhân bán kính theo góc và độ cao. */
  fold?: (a: number, y: number) => number;
  /** Thêm khớp cổ, xương đòn, bàn chân. */
  fine?: boolean;
}

export class Figure {
  readonly p: Sculpt;
  readonly b: Build;
  readonly J: Record<string, THREE.Vector3>;
  readonly y0: number;
  readonly y1: number;
  readonly prof: (y: number) => number[];
  readonly fold: (a: number, y: number) => number;
  readonly fine: boolean;
  constructor(p: Sculpt, b: Build, s: Shape = {}) {
    this.p = p;
    this.b = b;
    this.fine = s.fine ?? false;
    humanBones(p, b, 1, this.fine);
    this.J = Object.fromEntries(p.bones.map((x) => [x.name, p.joint(x.name)]));
    const T = b.torso / 0.5;
    const sh = b.shoulder / 0.23;
    const table = BODY.map(([y, rx, rz, cz], i) => [b.hip + (y > 0 ? y * T : y), rx * (s.w?.[i] ?? 1) * (i > 4 ? 1 + (sh - 1) * Math.min(1, (i - 4) / 2) : 1), rz * (s.d?.[i] ?? 1), cz + (s.z?.[i] ?? 0)]);
    this.prof = curve(table);
    this.y0 = table[0]![0]!;
    this.y1 = table[table.length - 1]![0]! - 0.006;
    this.fold = s.fold ?? ((a, y) => 1 + 0.02 * noise(Math.sin(a) * 5, y * 14 + a, 3) + 0.012 * Math.sin(y * 60 + Math.abs(a) * 5) * bump(Math.abs(a) - 1.5, 0.7));
  }
  /** Cổ: chân cổ theo ngực, giữa cổ theo xương cổ, trên theo đầu. */
  nape = (v: THREE.Vector3): Weights => {
    const [n, h] = [this.J['neck']!.y, this.J['head']!.y];
    const lo = smooth(n - 0.03, n + 0.02, v.y);
    const hi = smooth(h - 0.01, h + 0.05, v.y);
    return [['chest', 1 - lo], ['neck', lo * (1 - hi)], ['head', lo * hi]];
  };
  j(n: string, x = 0, y = 0, z = 0): V3 {
    const o = this.J[n]!;
    return [o.x + x, o.y + y, o.z + z];
  }
  /** Độ cao trên thân theo tỉ lệ: 0 là hông, 1 là chân cổ. */
  h(t: number) {
    return this.b.hip + t * this.b.torso * 1.216;
  }
  trunk = (y: number): Weights => {
    const [sp, ch] = [this.J['spine']!.y, this.J['chest']!.y];
    const s = smooth(sp - 0.08, sp + 0.08, y);
    const c = smooth(ch - 0.11, ch + 0.05, y);
    return [['hips', 1 - s], ['spine', s * (1 - c)], ['chest', s * c]];
  };
  /** Trọng số cho váy và vạt áo dài: chia cho hai đùi, xuống dưới gối thì theo ống chân. */
  legs = (x: number, y: number, k = 0.9): Weights => {
    const hip = this.b.hip;
    const knee = this.J['shinL']!.y;
    const t = k * smooth(hip - 0.02, hip - 0.32, y);
    const L = smooth(-0.1, 0.1, x);
    const s = 0.85 * smooth(knee + 0.1, knee - 0.14, y);
    return [['hips', 1 - t], ['legL', t * (1 - s) * L], ['legR', t * (1 - s) * (1 - L)], ['shinL', t * s * L], ['shinR', t * s * (1 - L)]];
  };
  /** Điểm trên mặt thân tại góc a (0 là phía trước), nhô ra `off`. */
  skin(a: number, y: number, off = 0) {
    const [rx, rz, cz] = this.prof(y) as [number, number, number];
    const m = this.fold(a, y);
    const n = vec(Math.sin(a) / rx, 0, Math.cos(a) / rz).normalize();
    return vec(Math.sin(a) * rx * m, y, Math.cos(a) * rz * m + cz).addScaledVector(n, off);
  }
  /** Vỏ hoặc dải ôm theo thân. */
  wrap(mat: string, o: { y0?: number; y1?: number; a0?: number; a1?: number; nu: number; nv: number; off?: number | ((a: number, y: number) => number); color: (a: number, y: number) => Tone; crease?: number; group?: string }) {
    const [a0, a1, y0, y1] = [o.a0 ?? -PI, o.a1 ?? PI, o.y0 ?? this.y0, o.y1 ?? this.y1];
    this.p.grid(mat, o.nu, o.nv, (u, v) => {
      const a = wide(u, a0, a1);
      const y = wide(v, y0, y1);
      return { p: this.skin(a, y, typeof o.off === 'function' ? o.off(a, y) : (o.off ?? 0)), c: o.color(a, y), w: this.trunk(y), uv: [a * 0.16, y] };
    }, { crease: o.crease ?? 75, flip: true, ...(o.group ? { group: o.group } : {}) });
  }
  /** Dây, nẹp nằm trên mặt thân: danh sách [góc, cao]. */
  strip(mat: string, pts: (readonly [number, number])[], r: number | [number, number], color: Tone | Paint, o: { off?: number; seg?: number; div?: number } = {}) {
    this.p.tube(mat, pts.map(([a, y]) => ({ p: arr(this.skin(a, y, o.off ?? 0.006)), r, w: this.trunk(y) })), { seg: o.seg ?? 5, div: o.div ?? pts.length * 2, color, front: [0, 0.3, 1], crease: 50, start: 'flat', end: 'flat' });
  }
  /** Váy hoặc vạt áo buông từ hông. `at` trả về [nửa ngang, nửa dày, lệch trước] theo v. */
  /** `sit`: chỗ của vải khi ngồi, theo góc, chiều dài 0..1 và điểm lúc đứng. */
  skirt(mat: string, o: { sit?: (a: number, v: number) => THREE.Vector3; y0: number; y1: number; at: (v: number) => [number, number, number]; nu: number; nv: number; color: Paint; pleat?: (a: number, v: number) => number; hem?: (a: number) => number; a0?: number; a1?: number; k?: number; group?: string; bands?: number[] }) {
    // Chỗ đổi màu có hai hàng điểm sát nhau để viền sắc nét.
    const rows = [...Array.from({ length: o.nv + 1 }, (_, i) => i / o.nv).filter((v) => !o.bands?.some((b) => Math.abs(b - v) < 0.3 / o.nv)), ...(o.bands ?? []).flatMap((b) => [b - 0.0006, b + 0.0006])].sort((a, b) => a - b);
    this.p.grid(mat, o.nu, rows.length - 1, (u, t) => {
      const v = rows[Math.round(t * (rows.length - 1))]!;
      const a = wide(u, o.a0 ?? -PI, o.a1 ?? PI);
      const [rx, rz, cz] = o.at(v);
      const m = 1 + (o.pleat?.(a, v) ?? 0);
      const y = o.y0 - v * (o.y0 - o.y1 + (o.hem?.(a) ?? 0));
      const p = vec(Math.sin(a) * rx * m, y, Math.cos(a) * rz * m + cz);
      return { p, c: o.color(a, v, p), w: this.legs(p.x, y, o.k), uv: [a * 0.2, y], ...(o.sit ? { alt: o.sit(a, v) } : {}) };
    }, { crease: 70, ...(o.group ? { group: o.group } : {}) });
  }
  /**
   * Vạt mềm quanh hông cho váy dài: `n` tấm vải vừa dựng chuyển dần từ chân sang các xương phụ `vat0…` khi xuống tới gấu.
   * `at` là hướng của từng vạt, `r` là chỗ gắn quanh hông, `y` là khoảng cao chuyển dần từ trên xuống dưới.
   */
  hem(at: readonly number[], r: [number, number], drop: number, y: [number, number], k: number, n: number) {
    at.forEach((a, i) => {
      this.p.bone(`vat${i}`, 'hips', [Math.sin(a) * r[0], -drop, Math.cos(a) * r[1]]);
      this.p.loose.add(`vat${i}`);
    });
    const span = (TAU / at.length) * 1.2;
    this.p.weigh((v, was) => {
      const t = k * smooth(y[0], y[1], v.y);
      const a = Math.atan2(v.x, v.z);
      const near = at.map((h) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) / span) ** 2);
      const sum = near.reduce((x, q) => x + q, 0) || 1;
      return [...was.map(([m, q]) => [m, q * (1 - t)] as [string, number]), ...near.map((q, i) => [`vat${i}`, (q / sum) * t] as [string, number])];
    }, n);
  }
  /** Trọng số dọc cánh tay: vai, bắp tay, khuỷu, cẳng tay. */
  armW(n: Side, y: number): Weights {
    const f = smooth(0.045, -0.045, y - this.J[`fore${n}`]!.y);
    return [[`arm${n}`, 1 - f], [`fore${n}`, f]];
  }
  /** Ống tay áo liền từ ngực qua vai. `end` tính theo khoảng cách dưới khớp vai. */
  sleeve(mat: string, n: Side, s: number, o: { end: number; r: (t: number) => number | [number, number]; color: Paint; seg?: number; div?: number; shape?: (a: number, v: number) => number; yoke?: number; cap?: 'round' | 'flat' | 'open' }) {
    const A = this.J[`arm${n}`]!;
    const R = (t: number): [number, number] => {
      const r = o.r(t);
      return typeof r === 'number' ? [r, r * 1.05] : r;
    };
    const y = o.yoke ?? 1;
    const [r0, r1] = R(0);
    // Có xương đòn thì vải vai theo xương đòn, không bị kéo dãn khi giơ tay.
    const cw = (k: number): Weights => (this.fine ? [['chest', Math.max(0, 0.75 - 1.6 * k)], [`shoulder${n}`, 1 - k - Math.max(0, 0.75 - 1.6 * k)], [`arm${n}`, k]] : [['chest', 1 - k], [`arm${n}`, k]]);
    const keys: Key[] = [
      { p: [A.x * 0.4, A.y + 0.018, A.z - 0.012], r: [r0 * 0.86 * y, r1 * 0.9 * y], w: cw(0) },
      { p: [A.x * 0.7, A.y + 0.012, A.z - 0.009], r: [r0 * 0.95 * y, r1 * 1.05 * y], w: cw(0.12) },
      { p: [A.x * 0.94, A.y - 0.012, A.z - 0.003], r: [r0 * 1.04, r1 * 1.06], w: cw(0.5) },
      { p: [A.x + s * 0.008, A.y - 0.06, A.z], r: [r0, r1], w: cw(0.94) },
    ];
    const n2 = Math.max(2, Math.round((o.end - 0.06) / 0.075));
    for (let i = 1; i <= n2; i++) {
      const d = wide(i / n2, 0.06, o.end);
      keys.push({ p: [A.x + s * 0.008 * (1 - i / n2), A.y - d, A.z], r: R(d / o.end), w: this.armW(n, A.y - d) });
    }
    this.p.tube(mat, keys, { seg: o.seg ?? 10, div: o.div ?? keys.length * 2, color: o.color, crease: 80, end: o.cap ?? 'open', group: `tay${n}`, ...(o.shape ? { shape: o.shape } : {}) });
  }
  /** Cánh tay trần từ `from` tới cổ tay. */
  flesh(n: Side, from: number, skin: Paint, k = 1, o: { seg?: number; mat?: string } = {}) {
    const A = this.J[`arm${n}`]!;
    const all = this.b.arm + this.b.fore;
    const e = this.b.arm;
    const R = (d: number): number | [number, number] => {
      if (d < e * 0.6) return (0.047 + 0.004 * bump(d - e * 0.35, 0.08)) * k;
      if (d < e + 0.02) return 0.041 * k;
      const t = (d - e) / this.b.fore;
      return [wide(smooth(0.25, 1, t), 0.044, 0.026) * k, wide(smooth(0.25, 1, t), 0.045, 0.031) * k];
    };
    const ds = [from, ...[e * 0.4, e * 0.75, e, e + 0.06, e + this.b.fore * 0.6].filter((d) => d > from + 0.02), all - 0.012];
    this.p.tube(o.mat ?? 'da', ds.map((d) => ({ p: [A.x, A.y - d, A.z] as V3, r: R(d), w: this.armW(n, A.y - d) })), { seg: o.seg ?? 9, div: ds.length * 2, color: skin, group: `tay${n}` });
  }
  /** Ống quần hoặc chân trần từ hông tới `y1`. */
  leg(mat: string, n: Side, s: number, o: { y0?: number; y1: number; r: [y: number, r: number][]; color: Paint; seg?: number; div?: number; shape?: (a: number, v: number) => number; end?: 'flat' | 'open' | 'round' }) {
    const [K, H] = [this.J[`shin${n}`]!, this.J[`leg${n}`]!];
    const R = curve([...o.r].sort((a, b) => a[0] - b[0]));
    const y0 = o.y0 ?? H.y;
    const ys = [y0, ...[H.y - 0.13, H.y - 0.28, K.y + 0.05, K.y, K.y - 0.05, K.y - 0.12, K.y - 0.22, K.y - 0.33].filter((y) => y < y0 - 0.02 && y > o.y1 + 0.02), o.y1];
    this.p.tube(mat, ys.map((y) => {
      const f = smooth(K.y + 0.05, K.y - 0.05, y);
      const r = R(y)[0]!;
      return { p: [H.x + s * 0.002, y, H.z + 0.006 * bump(y - K.y - 0.12, 0.14) - 0.006 * bump(y - K.y + 0.12, 0.1)] as V3, r: [r, r * 1.1] as [number, number], w: [[`leg${n}`, 1 - f], [`shin${n}`, f]] as Weights };
    }), { seg: o.seg ?? 10, div: o.div ?? ys.length * 2, color: o.color, start: 'round', end: o.end ?? 'open', group: `chan${n}`, ...(o.shape ? { shape: o.shape } : {}) });
  }
  /** Bàn chân trần hoặc đi giày. Đế chạm y = 0. */
  foot(n: Side, s: number, o: { mat?: string; color: Paint; sole: Tone; k?: number; lift?: number; toes?: Tone; strap?: Tone }) {
    const K = this.J[`shin${n}`]!;
    const S: Weights = [[`${this.fine ? 'foot' : 'shin'}${n}`, 1]];
    const q = o.k ?? 1;
    this.p.grid(o.mat ?? 'da', 9, 6, (u, v) => {
      const a = (u - 0.5) * TAU;
      const z = (-0.06 + v * (o.toes ? 0.2 : 0.222)) * q;
      const w = 0.045 * q * Math.pow(Math.sin(Math.min(1, v * 1.2 + 0.12) * PI * 0.5), 0.6) * (1 - (o.toes ? 0.05 : 0.42) * smooth(0.65, 1, v)) * (v === 0 || v === 1 ? 0.45 : 1);
      const top = (0.075 * (1 - smooth(0.2, 0.75, v)) + (o.toes ? 0.028 : 0.04)) * q * (v === 0 ? 0.65 : v === 1 ? 0.6 : 1);
      const y = Math.cos(a) > 0 ? 0.018 + Math.cos(a) * top : 0.018 + Math.cos(a) * 0.018;
      const p = vec(K.x + s * 0.01 * v + Math.sin(a) * w, Math.max(0, y) + (o.lift ?? 0), z);
      return { p, c: y < 0.02 ? o.sole : o.color(a, v, p), w: S, uv: [a * 0.04, z] };
    }, { crease: 50, group: `chan${n}` });
    if (o.toes) for (let i = 0; i < 5; i++) {
      const x = K.x + s * (-0.029 + i * 0.0165) * q;
      this.p.blob(o.mat ?? 'da', [x, 0.015 * q, (0.147 - i * 0.008 - (i ? 0 : -0.004)) * q], [(i ? 0.0085 : 0.0125) * q, (i ? 0.011 : 0.0135) * q, (i ? 0.02 : 0.024) * q], { color: (d) => (d.y > 0.35 && d.z > 0.3 ? mix(o.toes!, '#f4dcc0', 0.45) : o.toes!), w: S, detail: 0, group: `chan${n}` });
    }
    if (o.strap) for (const [x0, x1, z0, z1] of [[-0.04, 0.0, 0.05, 0.11], [0.044, 0.0, 0.05, 0.11], [-0.046, 0.046, 0.045, 0.045]] as const)
      this.p.tube('da-thuoc', [0, 0.5, 1].map((t) => ({ p: [K.x + s * wide(t, x0, x1) * q, (x0 * x1 < 0 ? 0.03 + 0.045 * Math.sin(t * PI) : wide(t, 0.03, 0.052)) * q, wide(t, z0, z1) * q] as V3, r: [0.007, 0.004] as [number, number] })), { seg: 4, div: 3, w: S, color: o.strap, front: [0, 1, 0.3], group: `chan${n}` });
  }
  /** Bàn tay thả lỏng; `curl` là độ khum ngón, `claw` là vuốt. */
  hand(n: Side, s: number, color: Paint, o: { k?: number; curl?: number; claw?: { color: Tone; len: number }; seg?: number; mat?: string; len?: number } = {}) {
    const O = this.J[`hand${n}`]!;
    const q = o.k ?? 1;
    const m = o.mat ?? 'da';
    const L0 = o.len ?? 1;
    const at = (x: number, y: number, z: number): V3 => [O.x + x * s * q, O.y + y * q, O.z + z * q];
    const base = { w: [[`hand${n}`, 1]] as Weights, group: `ban${n}`, front: [0, 0, 1] as V3 };
    this.p.tube(m, [{ p: at(0, 0.02, 0), r: [0.025 * q, 0.028 * q] }, { p: at(0.002, -0.015, 0.002), r: [0.021 * q, 0.034 * q] }, { p: at(0.004, -0.05, 0.002), r: [0.019 * q, 0.041 * q] }], { ...base, color, seg: 7, div: 3, start: 'round', end: 'round' });
    const c = o.curl ?? 1;
    const finger = (keys: Key[], front: V3) => {
      this.p.tube(m, keys, { ...base, color, seg: o.seg ?? 5, div: (o.seg ?? 5) < 5 ? 3 : 4, end: 'round', front });
      if (!o.claw) return;
      const [a, b] = [vec(...keys[keys.length - 2]!.p), vec(...keys[keys.length - 1]!.p)];
      const d = b.clone().sub(a).normalize();
      const r = (keys[keys.length - 1]!.r as number) * 1.05;
      const l = o.claw.len;
      this.p.tube(m, [{ p: arr(b.clone().addScaledVector(d, -0.004)), r }, { p: arr(b.clone().addScaledVector(d, l * 0.5).add(vec(-s * l * 0.08, 0, 0))), r: r * 0.65 }, { p: arr(b.clone().addScaledVector(d, l).add(vec(-s * l * 0.28, 0, 0))), r: 0.0008 }], { ...base, color: o.claw.color, seg: 5, div: 3, front });
    };
    for (let i = 0; i < 4; i++) {
      const z = 0.031 - i * 0.02;
      const L = [0.058, 0.066, 0.062, 0.05][i]! * L0;
      finger([{ p: at(0.004, -0.055, z), r: 0.0105 * q }, { p: at(0.006, -0.055 - L * 0.5, z * 1.05), r: 0.0098 * q }, { p: at(-0.008 * c, -0.055 - L * 0.92, z), r: 0.009 * q }, { p: at(-0.026 * c, -0.055 - L * 1.12, z * 0.95), r: 0.0075 * q }], [0, 0, 1]);
    }
    finger([{ p: at(-0.004, -0.012, 0.028), r: 0.0115 * q }, { p: at(-0.016, -0.04, 0.045), r: 0.0115 * q }, { p: at(-0.022, -0.072, 0.046), r: 0.0085 * q }], [1, 0, 0]);
  }
  neck(color: Paint, k = 1) {
    const [c, h] = [this.J['chest']!, this.J['head']!];
    this.p.tube('da', [{ p: [0, this.y1 - 0.06, -0.012], r: [0.056 * k, 0.052 * k] }, { p: [0, this.y1 - 0.012, -0.01], r: [0.046 * k, 0.045 * k] }, { p: [0, h.y + 0.05, 0.004], r: [0.049 * k, 0.05 * k] }], { seg: 9, div: 4, w: [['chest', 1]], color, group: 'than' });
    this.p.shift(['chest', 'head'], (c.y + h.y * 3) / 4 + 0.03, h.y + 0.04);
    if (this.fine) this.p.weigh(this.nape);
  }
}

// ---------- Đầu ----------
export interface FaceOpt {
  skin: Tone;
  warm: Tone;
  /** Thu phóng đầu theo ba trục. */
  k?: V3;
  /** Thuôn cằm (An là 0.2), cằm nhô, gò má, mũi. */
  jaw?: number;
  chin?: number;
  cheek?: number;
  nose?: number;
  /** 0 trẻ, 1 già: hốc mắt sâu, má hóp, nếp nhăn. */
  age?: number;
  blush?: Tone;
  eye?: { w?: number; h?: number; low?: number; tilt?: number; x?: number; y?: number; iris?: Tone; white?: Tone; shine?: number };
  /** Mí trên sụp xuống bao nhiêu, và mép ngoài sụp thêm. */
  lid?: [number, number];
  lash?: Tone;
  lashK?: number;
  brow?: { color: Tone; h: number; pts?: [number, number, number][] } | null;
  mouth?: { color: Tone; low?: Tone; w: number; curve: number; h?: number } | null;
  /** Vẽ thêm màu lên da: trả về màu mới. */
  tint?: (lon: number, lat: number, c: THREE.Color) => Tone;
  nu?: number;
  nv?: number;
  ear?: Tone | null;
  /** Mặt luôn bị che: không cần sắc mặt. */
  still?: boolean;
}
export function face(p: Sculpt, C: THREE.Vector3, o: FaceOpt) {
  const w: Weights = [['head', 1]];
  const g = 'dau';
  const K = o.k ?? [1, 1, 1];
  const age = o.age ?? 0;
  const surf = (lon: number, lat: number, off = 0) => {
    const [cl, sl] = [Math.cos(lat), Math.sin(lat)];
    const d = vec(Math.sin(lon) * cl, sl, Math.cos(lon) * cl);
    const jaw = smooth(0.05, -1.0, lat);
    const P = vec(d.x * 0.109 * K[0] * (1 - (o.jaw ?? 0.2) * jaw), d.y * (lat < 0 ? 0.131 : 0.137) * K[1], d.z * (0.116 - 0.008 * jaw) * K[2]);
    const F = Math.max(0, Math.cos(lon));
    const nose = o.nose ?? 1;
    let k = 0;
    k += 0.0085 * nose * bump(lon, 0.16) * bump(lat + 0.1, 0.24);
    k += 0.0175 * nose * bump(lon, 0.14 + 0.03 * age) * bump(lat + 0.235, 0.09);
    k -= (0.0065 + 0.0035 * age) * (bump(lon - 0.4, 0.2) + bump(lon + 0.4, 0.2)) * bump(lat - 0.02, 0.14);
    k += (o.cheek ?? 0.005) * (bump(lon - 0.6, 0.28) + bump(lon + 0.6, 0.28)) * bump(lat + 0.3 - 0.08 * age, 0.2);
    k -= 0.007 * age * (bump(lon - 0.72, 0.22) + bump(lon + 0.72, 0.22)) * bump(lat + 0.6, 0.18);
    k += 0.005 * age * bump(Math.abs(lon) - 0.36, 0.26) * bump(lat - 0.27, 0.09);
    k += 0.0045 * bump(lon, 0.22) * bump(lat + 0.5, 0.08);
    k += (o.chin ?? 0.008) * bump(lon, 0.3) * bump(lat + 0.92, 0.2);
    return P.addScaledVector(d, k * F + off).add(C);
  };
  const E = { w: 0.198, h: 0.118, low: 0.084, tilt: 0.022, x: 0.395, y: 0.005, iris: '#4a2410' as Tone, white: '#fbf5ea' as Tone, shine: 1, ...o.eye };
  const M = o.still ? null : moves(surf, { ...E, lid: o.lid ?? [0, 0] }, o.mouth?.w ?? 0.185);
  const mien = (f: Moves | undefined, lon: number, lat: number, off: number, v = 0) => (f ? { mien: f(lon, lat, off, v) } : {});
  const skin = tone(o.skin);
  p.grid('da', o.nu ?? 22, o.nv ?? 14, (u, v) => {
    const t = (u - 0.5) * 2;
    const lon = (0.62 * t + 0.38 * t * t * t) * 2.1;
    const lat = -1.45 + v * 2.35;
    const blush = (bump(lon - 0.62, 0.22) + bump(lon + 0.62, 0.22)) * bump(lat + 0.27, 0.15);
    const nose = bump(lon, 0.16) * bump(lat + 0.24, 0.12);
    const sock = (bump(lon - 0.4, 0.22) + bump(lon + 0.4, 0.22)) * bump(lat - 0.05, 0.12);
    const c = mix(mix(skin, o.blush ?? '#d9694a', blush * 0.42 + nose * 0.32), o.warm, sock * (0.45 + 0.35 * age) + 0.55 * smooth(-0.75, -1.2, lat) + 0.3 * age * Math.max(0, fbm(lon * 6, lat * 6)));
    return { p: surf(lon, lat), ...mien(M?.skin, lon, lat, 0), c: o.tint ? o.tint(lon, lat, c) : c, w, uv: [lon * 0.11, lat * 0.13] };
  }, { group: g, ao: 0.7, flip: true });

  /** Hình phẳng dán trên mặt. */
  const patch = (mat: string, cx: number, cy: number, ring: (a: number) => [number, number], n: number, off: number, color: (k: number, a: number) => Tone, glow = 0, move = M?.skin) => {
    const V0: Vert = { p: surf(cx, cy, off * 1.25), ...mien(move, cx, cy, off * 1.25), c: color(0, 0), w, g: glow };
    const V1 = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU;
      const [x, y] = ring(a);
      return { p: surf(cx + x, cy + y, off), ...mien(move, cx + x, cy + y, off), c: color(1, a), w, g: glow } satisfies Vert;
    });
    p.faces(mat, Array.from({ length: n }, (_, i) => [V0, V1[i]!, V1[i + 1]!]), { crease: 80, ao: 0, group: g });
  };
  /** Vệt cong: [ngang, dọc, dày]. Viết từ trái sang phải hay ngược lại đều được. */
  const stroke = (pts: [number, number, number][], n: number, off: number, color: Tone, mat = 'toc', move = M?.skin) =>
    p.grid(mat, n, 1, (u, v) => {
      const f = u * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const t = f - i;
      const e = t * t * (3 - 2 * t);
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const [x, y, h] = [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * (k ? e : t)) as [number, number, number];
      return { p: surf(x, y + (v - 0.5) * h, off), ...mien(move, x, y + (v - 0.5) * h, off, v), c: color, w };
    }, { ao: 0, group: g, crease: 80, flip: pts[pts.length - 1]![0] > pts[0]![0] });

  const crease = mix(o.warm, '#5a2a1c', 0.45);
  for (const s of [1, -1]) {
    const [ex, ey] = [E.x * s, E.y];
    const Y = M?.eye(s);
    const top = (k: number) => Math.sqrt(Math.max(0, 1 - k * k)) * E.h + E.tilt * k;
    const bot = (k: number) => -Math.sqrt(Math.max(0, 1 - k * k)) * E.low + E.tilt * k;
    patch('da', ex, ey, (a) => [Math.cos(a) * E.w, Math.sin(a) * (Math.sin(a) > 0 ? E.h : E.low) + E.tilt * Math.cos(a) * s], 14, 0.0022, (k) => (k ? mix(E.white, '#b9a48e', 0.45) : E.white), 0.12, Y?.white);
    const ir = Math.min(0.104, E.h * 0.9);
    patch('da', ex - 0.012 * s, ey + 0.004, (a) => [Math.cos(a) * ir * 0.97, Math.sin(a) * ir], 11, 0.0036, (k, a) => (k ? mix(E.iris, '#140806', 0.75) : mix(E.iris, '#2a130a', Math.max(0, Math.sin(a)) * 0.4)), 0.05, Y?.ball);
    patch('da', ex - 0.012 * s, ey + 0.004, (a) => [Math.cos(a) * ir * 0.5, Math.sin(a) * ir * 0.54], 8, 0.0046, () => '#0c0605', 0, Y?.ball);
    if (E.shine) patch('da', ex + 0.016, ey + 0.036, (a) => [Math.cos(a) * 0.026 * E.shine, Math.sin(a) * 0.028 * E.shine], 6, 0.0056, () => '#ffffff', 0.7, Y?.ball);
    // Mí trên sụp: che phần trên con mắt bằng da.
    const drop = (k: number) => (o.lid?.[0] ?? 0) + (o.lid?.[1] ?? 0) * smooth(0, 1, k);
    const lidY = (k: number) => top(k) - (top(k) - bot(k)) * drop(k);
    if (o.lid) p.grid('da', 8, 3, (u, v) => {
      const k = (u * 2 - 1) * 1.04;
      const [lon, lat, off] = [ex + k * E.w * s, ey + wide(v, lidY(k), top(k) + 0.02), 0.0062 - 0.004 * v];
      return { p: surf(lon, lat, off), ...mien(Y?.lid, lon, lat, off, v), c: mix(o.skin, o.warm, 0.55 + 0.4 * (1 - v)), w };
    }, { ao: 0, group: g, crease: 80, flip: s > 0 });
    const X = (k: number) => ex + k * E.w * 1.02 * s;
    const lk = o.lashK ?? 1;
    stroke(([-1.02, -0.55, 0, 0.6, 1.18] as const).map((k, i) => [X(k), ey + (Math.abs(k) > 1 ? E.tilt * k - (k < 0 ? 0 : 0.012) : lidY(k)) + 0.004, [0.012, 0.03, 0.036, 0.042, 0.016][i]! * lk]), 9, 0.0072, o.lash ?? '#140c0a', 'toc', Y?.lash);
    stroke([[X(-0.6), ey + bot(-0.6) - 0.004, 0.006], [X(0.2), ey + bot(0.2) - 0.008, 0.01], [X(0.95), ey + bot(0.95) + 0.004, 0.012]], 6, 0.0032, crease, 'da', Y?.under);
    if (o.lid || age) stroke([[X(-0.7), ey + top(-0.7) + 0.05, 0.006], [X(0.1), ey + top(0.1) + 0.038, 0.012], [X(1.05), ey + top(1) + 0.03, 0.008]], 6, 0.003, crease, 'da');
    if (o.brow !== null) {
      const B = o.brow ?? { color: '#2a1c18', h: 1 };
      const pts = B.pts ?? [[0.16, 0.222, 0.036], [0.36, 0.272, 0.052], [0.57, 0.268, 0.04], [0.74, 0.21, 0.012]];
      stroke(pts.map(([x, y, h]) => [x * s, y, h * B.h]), 7, 0.0042, B.color);
    }
    if (age) {
      const L = (pts: [number, number, number][], n = 8) => stroke(pts.map(([x, y, h]) => [x * s, y, h * (0.6 + 0.5 * age)]), n, 0.0016, crease, 'da');
      L([[0.2, -0.24, 0.006], [0.31, -0.4, 0.016], [0.35, -0.6, 0.006]]);
      L([[0.24, -0.115, 0.002], [0.42, -0.15, 0.009], [0.6, -0.1, 0.002]]);
      for (const [y0, y1] of [[0.04, 0.12], [0.0, 0.0], [-0.04, -0.12]] as const) L([[0.65, y0, 0.007], [0.83, y1, 0.002]], 2);
    }
    patch('da', 0.052 * s, -0.292, (a) => [Math.cos(a) * 0.022, Math.sin(a) * 0.013], 6, 0.0012, () => mix(o.warm, '#5a2a1c', 0.6));
    if (o.ear !== null) p.blob('da', [C.x + 0.105 * s * K[0], C.y - 0.012, C.z - 0.012], [0.013, 0.031 * (1 + 0.25 * age), 0.02], { color: (d) => mix(o.skin, o.warm, 0.35 + 0.5 * Math.max(0, d.z)), w, detail: 1, group: g });
  }
  if (age > 0.4) for (const y of [0.42, 0.52]) stroke([[-0.38, y - 0.015, 0.002], [-0.2, y + 0.015, 0.01], [0, y - 0.004, 0.008], [0.2, y + 0.015, 0.01], [0.38, y - 0.015, 0.002]], 14, 0.0016, crease, 'da');
  if (o.mouth !== null) {
    const m = o.mouth ?? { color: '#a8483a', w: 0.185, curve: 0.01 };
    const [W, q, h] = [m.w, m.curve, m.h ?? 1];
    stroke([[-W, -0.488 + q, 0.008], [-W * 0.49, -0.468, 0.036 * h], [0, -0.478, 0.028 * h], [W * 0.49, -0.468, 0.036 * h], [W, -0.488 + q, 0.008]], 10, 0.0022, m.color, 'da', M?.upperLip);
    stroke([[-W * 0.89, -0.502 + q * 0.8, 0.008], [0, -0.53, 0.052 * h], [W * 0.89, -0.502 + q * 0.8, 0.008]], 8, 0.0026, m.low ?? mix(m.color, '#e09a80', 0.35), 'da', M?.lowerLip);
    stroke([[-W * 1.08, -0.488 + q * 1.3, 0.01], [-W * 0.43, -0.497, 0.009], [W * 0.43, -0.497, 0.009], [W * 1.08, -0.488 + q * 1.3, 0.01]], 8, 0.0044, mix(m.color, '#2a0c0a', 0.65), 'da', M?.gap);
  }
  /** Khối vừa thêm (râu, lông mày rời) đi theo mảng da ngay dưới nó. */
  const cling = () => M && p.express(M.follow(C, [0.109 * K[0], 0.134 * K[1], 0.116 * K[2]]));
  return { surf, patch, stroke, C, w, g, K, M, cling };
}
export type Face = ReturnType<typeof face>;

/** Đường tóc của An: trán cao, vòng qua tai xuống gáy. */
export const hairline = (front: number, ear = -0.12, nape = -0.78) => (lon: number) =>
  lon < 1.62 ? (lon < 0.95 ? front - 0.16 * Math.cos(lon * 3.2) * bump(lon, 0.5) : THREE.MathUtils.lerp(front, ear, smooth(0.95, 1.42, lon))) : THREE.MathUtils.lerp(ear, nape, smooth(1.62, 2.3, lon));

/** Mũ tóc chải về một cực. */
export function hairCap(p: Sculpt, C: THREE.Vector3, o: { line: (lon: number) => number; pole?: V3; color: Tone; light: Tone; nu?: number; nv?: number; lift?: number; k?: V3; mat?: string }) {
  const pole = vec(...(o.pole ?? [0, 0.8, -0.6])).normalize();
  const E1 = vec(1, 0, 0);
  const E2 = pole.clone().cross(E1).normalize();
  const K = o.k ?? [1, 1, 1];
  const dir = (az: number, th: number) => pole.clone().multiplyScalar(Math.cos(th)).addScaledVector(E1, Math.sin(th) * Math.sin(az)).addScaledVector(E2, Math.sin(th) * Math.cos(az));
  const NU = o.nu ?? 34;
  const edge = Array.from({ length: NU + 1 }, (_, i) => {
    let th = 0.2;
    while (th < 2.7) {
      const d = dir((i / NU) * TAU, th);
      if (Math.asin(d.y) <= o.line(Math.abs(Math.atan2(d.x, d.z)))) break;
      th += 0.01;
    }
    return th;
  });
  p.grid(o.mat ?? 'toc', NU, o.nv ?? 6, (u, v) => {
    const i = Math.round(u * NU);
    const az = u * TAU;
    const th = 0.02 + (edge[i]! - 0.02) * v;
    const strand = Math.abs(Math.sin(i * 1.571 + 0.3)) * 0.6 + rand(i % NU, 3) * 0.6;
    const off = (0.006 * strand + 0.009 * Math.sin(Math.min(1, v * 1.15) * PI)) * (o.lift ?? 1) - 0.007 * smooth(0.9, 1, v);
    const d = dir(az, th);
    return { p: vec(d.x * (0.115 * K[0] + off), d.y * (0.145 * K[1] + off) + 0.002, d.z * (0.124 * K[2] + off) - 0.004).add(C), c: mix(o.color, o.light, 0.12 + 0.35 * strand * Math.sin(v * PI) ** 2), w: [['head', 1]], uv: [az * 0.12, th * 0.13] };
  }, { group: 'dau', crease: 28, flip: true });
  return pole;
}
/** Lọn tóc, râu: ống dẹt thuôn dần, toạ độ so với tâm đầu. */
export function lock(p: Sculpt, C: THREE.Vector3, pts: V3[], r: number, color: Tone, light: Tone, o: { w?: (t: number) => Weights; seg?: number; div?: number; group?: string; mat?: string; tip?: number; flat?: number } = {}) {
  p.tube(o.mat ?? 'toc', pts.map((q, i) => {
    const t = i / (pts.length - 1);
    const m = r * (1 - (1 - (o.tip ?? 0.15)) * t);
    return { p: [C.x + q[0], C.y + q[1], C.z + q[2]] as V3, r: [m, m * (o.flat ?? 0.55)] as [number, number], w: o.w?.(t) ?? [['head', 1]] };
  }), { seg: o.seg ?? 4, div: o.div ?? 5, color: (a, v) => mix(color, light, 0.25 + 0.35 * Math.cos(a) * (1 - v * 0.5)), group: o.group ?? 'lon', crease: 50 });
}
/** Búi tóc xoắn. */
export function bun(p: Sculpt, at: THREE.Vector3, r: V3, axis: THREE.Vector3, color: Tone, light: Tone, detail = 2) {
  const E1 = Math.abs(axis.x) > 0.9 ? vec(0, 1, 0) : vec(1, 0, 0);
  const E2 = axis.clone().cross(E1).normalize();
  const swirl = (d: THREE.Vector3) => Math.sin(Math.atan2(d.dot(E1), d.dot(E2)) * 3 + d.dot(axis) * 5.5);
  p.blob('toc', arr(at), r, { w: [['head', 1]], detail, group: 'dau', crease: 45, dent: (d) => 1 + 0.075 * swirl(d), color: (d) => mix(color, light, 0.2 + 0.55 * Math.max(0, swirl(d))) });
}
/** Râu quai nón buông dài theo hàm. `len` theo kinh độ. */
export function beard(p: Sculpt, f: Face, o: { color: Tone; light: Tone; from: (lon: number) => number; len: (lon: number) => number; span?: number; nu?: number; nv?: number; fwd?: number; w?: (t: number) => Weights }) {
  const span = o.span ?? 1.3;
  const NU = o.nu ?? 18;
  p.grid('toc', NU, o.nv ?? 7, (u, v) => {
    const i = Math.round(u * NU);
    const lon = (u * 2 - 1) * span;
    const lat = o.from(Math.abs(lon));
    const edge = Math.abs(u * 2 - 1);
    const strand = i % 2 ? 1 : 0;
    // Nửa đầu bám theo hàm, nửa sau buông xuống thành chóp.
    const hug = Math.min(1, v / 0.4);
    const S = f.surf(lon, wide(hug, lat, Math.max(-1.25, lat - 0.45)), 0.004 + 0.012 * Math.sin(hug * PI * 0.6) + 0.004 * strand - (v === 0 || edge > 0.99 ? 0.006 : 0));
    const fall = Math.max(0, (v - 0.32) / 0.68);
    const L = o.len(Math.abs(lon)) * (0.94 + 0.12 * rand(i, 7));
    const skin = f.M?.skin(lon, wide(hug, lat, Math.max(-1.25, lat - 0.45)), 0).map((q) => q.sub(f.surf(lon, wide(hug, lat, Math.max(-1.25, lat - 0.45)))));
    S.x = f.C.x + (S.x - f.C.x) * (1 - 0.72 * fall * fall) + 0.004 * Math.sin(v * 9 + i);
    S.y -= L * fall;
    S.z += (o.fwd ?? 0.02) * Math.sin(fall * PI * 0.8) - (S.z - f.C.z) * 0.2 * fall + 0.004 * strand * fall;
    return { p: S, ...(skin ? { mien: skin.map((q) => q.add(S)) } : {}), c: mix(o.color, o.light, 0.25 + 0.5 * strand + 0.25 * noise(i, v * 4)), w: o.w?.(v) ?? [['head', 1]], uv: [lon * 0.11, S.y] };
  }, { group: 'rau', crease: 40, ao: 0.6 });
}
export const paint = (dark: Tone, base: Tone, n = 3, k = 0.5): Paint => (a, v) => mix(dark, base, 0.65 + k * noise(a * 1.6, v * n * 3, 5) + 0.2 * Math.cos(a));
