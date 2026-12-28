import { type At, type Pose, type V3, type Puppet, keys, sin } from './rig.ts';

export interface Build {
  /** Chiều cao hông, vai, bề ngang... tính bằng mét. */
  hip: number;
  torso: number;
  neck: number;
  shoulder: number;
  arm: number;
  fore: number;
  hipW: number;
}
export const HUMAN: Build = { hip: 0.86, torso: 0.5, neck: 0.075, shoulder: 0.23, arm: 0.28, fore: 0.27, hipW: 0.1 };

/** Cổ chân cao hơn đế giày, và mũi giày trước cổ chân (mét, ở cỡ người). */
export const FOOT = { ankle: 0.08, toe: 0.135 };

/** `fine`: thêm khớp cổ, xương đòn và bàn chân. Các khớp cũ vẫn ở đúng chỗ. */
export function humanBones(p: Puppet, b: Build, k = 1, fine = false) {
  const s = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k];
  p.bone('hips', null, s(0, b.hip, 0));
  p.bone('spine', 'hips', s(0, 0.06, 0));
  p.bone('chest', 'spine', s(0, b.torso * 0.5, 0));
  const neck = b.torso * 0.5 - 0.02;
  if (fine) p.bone('neck', 'chest', s(0, neck, 0));
  p.bone('head', fine ? 'neck' : 'chest', s(0, b.torso * 0.5 + b.neck - (fine ? neck : 0), 0));
  for (const [n, x] of [['L', 1], ['R', -1]] as const) {
    if (fine) p.bone(`shoulder${n}`, 'chest', s(0.06 * x, b.torso * 0.4, 0));
    p.bone(`arm${n}`, fine ? `shoulder${n}` : 'chest', fine ? s((b.shoulder - 0.06) * x, b.torso * 0.02, 0) : s(b.shoulder * x, b.torso * 0.42, 0));
    p.bone(`fore${n}`, `arm${n}`, s(0, -b.arm, 0));
    p.bone(`hand${n}`, `fore${n}`, s(0, -b.fore, 0));
    p.bone(`leg${n}`, 'hips', s(b.hipW * x, 0, 0));
    p.bone(`shin${n}`, `leg${n}`, s(0, -b.hip * 0.48, 0));
    if (fine) p.bone(`foot${n}`, `shin${n}`, s(0, -(b.hip * 0.52 - FOOT.ankle), 0));
  }
}

export interface Style {
  /** Tư thế nền cộng vào mọi động tác. */
  base: Pose;
  /** Biên độ bước. */
  stride?: number;
  /** Nhấp nhô khi đứng. */
  breath?: number;
  two?: boolean;
}
const mix = (a: Pose, b: Pose): Pose => {
  const out: Pose = { ...a };
  for (const [k, v] of Object.entries(b) as [string, V3][]) {
    const x = out[k] ?? [0, 0, 0];
    out[k] = [x[0] + v[0], x[1] + v[1], x[2] + v[2]];
  }
  return out;
};

/** Mọi động tác dùng chung cho dạng người. Góc x âm là đưa ra trước. */
export function humanClips(p: Puppet, st: Style, want: string[], hip: number) {
  const B = st.base;
  const S = st.stride ?? 0.75;
  const br = st.breath ?? 0.03;
  const K = (list: [number, Pose][]) => keys(B, list.map(([t, q]) => [t, q]));
  const drop = (y: number, z = 0): Pose => ({ $root: [0, -y * hip, z * hip] });
  const all: Record<string, [number, (t: number) => Pose]> = {
    idle: [2.4, (t) => mix(B, { spine: [br * sin(t), 0, 0], head: [-br * sin(t, 1, 0.1), 0.06 * sin(t, 1, 0.3), 0], armL: [br * sin(t, 1, 0.2), 0, br], armR: [br * sin(t, 1, 0.25), 0, -br], $root: [0, -0.012 * hip * (1 + sin(t)), 0] })],
    run: [0.56, (t) => mix(B, {
      hips: [0.16, 0.16 * sin(t), 0], spine: [0.1, -0.2 * sin(t), 0],
      legL: [-S * sin(t) - 0.15, 0, 0], legR: [S * sin(t) - 0.15, 0, 0],
      shinL: [S * (0.75 + 0.75 * sin(t, 1, 0.28)), 0, 0], shinR: [S * (0.75 - 0.75 * sin(t, 1, 0.28)), 0, 0],
      armL: [S * 0.8 * sin(t), 0, 0.1], armR: [-S * 0.3 * sin(t), 0, 0], foreL: [-0.7, 0, 0],
      $root: [0, hip * 0.04 * sin(t, 2, 0.1), 0],
    })],
    walk: [1.0, (t) => mix(B, {
      spine: [0.03, -0.08 * sin(t), 0],
      legL: [-S * 0.55 * sin(t), 0, 0], legR: [S * 0.55 * sin(t), 0, 0],
      shinL: [S * 0.35 * (1 + sin(t, 1, 0.28)), 0, 0], shinR: [S * 0.35 * (1 - sin(t, 1, 0.28)), 0, 0],
      armL: [S * 0.45 * sin(t), 0, 0.05], armR: [-S * 0.2 * sin(t), 0, 0],
      $root: [0, hip * 0.015 * sin(t, 2), 0],
    })],
    // Quét ngang phải sang trái.
    atk1: [0.6, K([[0, {}], [0.22, { chest: [0, -0.95, 0], spine: [0, -0.35, 0], armR: [-1.1, 0, -0.5], foreR: [-0.5, 0, 0], handR: [0.9, 0, 0], armL: [-0.9, 0, 0.2], foreL: [-0.9, 0, 0], ...drop(0.06) }], [0.46, { chest: [0.1, 1.05, 0], spine: [0.1, 0.4, 0], armR: [-1.45, 0, 0.15], foreR: [-0.1, 0, 0], handR: [1.3, 0, 0], legR: [0.45, 0, 0], legL: [-0.55, 0, 0], shinL: [0.5, 0, 0], ...drop(0.09, 0.05) }], [0.7, { chest: [0.1, 1.15, 0], armR: [-1.3, 0, 0.2], handR: [1.2, 0, 0], legR: [0.4, 0, 0], legL: [-0.45, 0, 0], shinL: [0.4, 0, 0], ...drop(0.07, 0.04) }], [1, {}]])],
    // Quét ngược lại.
    atk2: [0.6, K([[0, { chest: [0.05, 0.7, 0], armR: [-1.2, 0, 0.2], handR: [1.1, 0, 0] }], [0.2, { chest: [0, 1.1, 0], spine: [0, 0.3, 0], armR: [-1.3, 0, 0.5], foreR: [-0.7, 0, 0], handR: [1.4, 0, 0], ...drop(0.05) }], [0.46, { chest: [0.1, -1.0, 0], spine: [0.1, -0.35, 0], armR: [-1.4, 0, -0.55], foreR: [-0.05, 0, 0], handR: [1.3, 0, 0], legL: [0.4, 0, 0], legR: [-0.55, 0, 0], shinR: [0.5, 0, 0], ...drop(0.09, 0.05) }], [0.7, { chest: [0.1, -1.05, 0], armR: [-1.2, 0, -0.5], handR: [1.1, 0, 0], ...drop(0.06, 0.04) }], [1, {}]])],
    // Bổ từ trên xuống.
    atk3: [0.8, K([[0, {}], [0.3, { spine: [-0.3, 0, 0], chest: [-0.25, 0, 0], armR: [-2.9, 0, 0.25], foreR: [-0.5, 0, 0], handR: [0.2, 0, 0], armL: [-2.9, 0, -0.25], foreL: [-0.6, 0, 0], legL: [-0.3, 0, 0], ...drop(-0.05) }], [0.48, { spine: [0.6, 0, 0], chest: [0.4, 0, 0], head: [-0.4, 0, 0], armR: [-1.15, 0, 0.2], foreR: [-0.1, 0, 0], handR: [0.75, 0, 0], armL: [-1.15, 0, -0.2], foreL: [-0.2, 0, 0], legL: [-0.85, 0, 0], shinL: [0.95, 0, 0], legR: [0.5, 0, 0], shinR: [0.35, 0, 0], ...drop(0.17, 0.08) }], [0.75, { spine: [0.55, 0, 0], chest: [0.35, 0, 0], armR: [-1.1, 0, 0.2], handR: [0.7, 0, 0], armL: [-1.1, 0, -0.2], legL: [-0.8, 0, 0], shinL: [0.9, 0, 0], legR: [0.45, 0, 0], shinR: [0.35, 0, 0], ...drop(0.16, 0.08) }], [1, {}]])],
    dodge: [0.38, K([[0, { spine: [0.3, 0, 0], ...drop(0.1) }], [0.3, { hips: [0.55, 0, 0], spine: [0.45, 0, 0], head: [-0.6, 0, 0], armL: [0.9, 0, 0.3], armR: [0.5, 0, -0.3], legL: [-1.25, 0, 0], shinL: [1.4, 0, 0], legR: [0.45, 0, 0], shinR: [0.6, 0, 0], ...drop(0.26) }], [0.75, { hips: [0.45, 0, 0], spine: [0.4, 0, 0], head: [-0.5, 0, 0], armL: [0.8, 0, 0.3], armR: [0.4, 0, -0.3], legL: [-1.1, 0, 0], shinL: [1.3, 0, 0], legR: [0.5, 0, 0], shinR: [0.6, 0, 0], ...drop(0.24) }], [1, {}]])],
    q: [0.58, K([[0, {}], [0.25, { hips: [0.2, 0, 0], spine: [-0.1, 0, 0], armR: [-3.0, 0, 0.2], foreR: [-0.4, 0, 0], handR: [0.1, 0, 0], armL: [-3.0, 0, -0.2], foreL: [-0.5, 0, 0], legL: [-1.0, 0, 0], shinL: [1.2, 0, 0], legR: [0.5, 0, 0], shinR: [1.0, 0, 0], ...drop(-0.42) }], [0.5, { hips: [0.15, 0, 0], spine: [0.65, 0, 0], chest: [0.45, 0, 0], head: [-0.5, 0, 0], armR: [-1.05, 0, 0.2], handR: [0.8, 0, 0], armL: [-1.05, 0, -0.2], legL: [-1.0, 0, 0], shinL: [1.2, 0, 0], legR: [0.55, 0, 0], shinR: [0.5, 0, 0], ...drop(0.24, 0.05) }], [0.8, { spine: [0.6, 0, 0], chest: [0.4, 0, 0], armR: [-1.0, 0, 0.2], handR: [0.75, 0, 0], armL: [-1.0, 0, -0.2], legL: [-0.95, 0, 0], shinL: [1.1, 0, 0], legR: [0.5, 0, 0], shinR: [0.5, 0, 0], ...drop(0.22, 0.05) }], [1, {}]])],
    // Dậm đất.
    e: [0.6, K([[0, {}], [0.25, { spine: [-0.2, 0, 0], armL: [-2.4, 0, 0.9], armR: [-2.4, 0, -0.9], foreL: [-0.4, 0, 0], legR: [-1.5, 0, 0], shinR: [1.5, 0, 0], ...drop(-0.08) }], [0.48, { spine: [0.45, 0, 0], head: [-0.3, 0, 0], armL: [0.3, 0, 0.9], armR: [-0.2, 0, -0.9], legR: [-0.8, 0, 0.1], shinR: [0.95, 0, 0], legL: [0.4, 0, 0.15], shinL: [0.6, 0, 0], ...drop(0.2) }], [0.78, { spine: [0.4, 0, 0], armL: [0.25, 0, 0.8], armR: [-0.2, 0, -0.8], legR: [-0.75, 0, 0.1], shinR: [0.9, 0, 0], legL: [0.35, 0, 0.15], shinL: [0.6, 0, 0], ...drop(0.18) }], [1, {}]])],
    // Giơ tay dựng khiên.
    r: [0.5, K([[0, {}], [0.35, { chest: [0, 0.35, 0], armL: [-1.6, 0, 0.1], foreL: [-0.5, 0, 0], armR: [-0.4, 0, -0.5], legL: [-0.3, 0, 0], shinL: [0.35, 0, 0], ...drop(0.05) }], [0.8, { chest: [0, 0.3, 0], armL: [-1.6, 0, 0.1], foreL: [-0.4, 0, 0], armR: [-0.4, 0, -0.5], ...drop(0.05) }], [1, {}]])],
    // Chỉ lên trời.
    f: [0.8, K([[0, {}], [0.35, { spine: [-0.15, 0, 0], head: [-0.5, 0, 0], armL: [-2.9, 0, 0.15], foreL: [0, 0, 0], armR: [0.2, 0, -0.4] }], [0.7, { spine: [0.15, 0, 0], armL: [-1.5, 0, 0.1], armR: [0.2, 0, -0.4] }], [1, {}]])],
    hit: [0.3, K([[0, {}], [0.3, { spine: [-0.4, 0.2, 0], head: [-0.3, 0, 0.2], armL: [-0.6, 0, 0.6], armR: [-0.4, 0, -0.5], legR: [0.35, 0, 0], ...drop(0.05, -0.04) }], [1, {}]])],
    die: [1.4, K([[0, {}], [0.2, { spine: [-0.35, 0, 0], head: [-0.3, 0, 0], armL: [-0.5, 0, 0.7], armR: [-0.4, 0, -0.6], ...drop(0.05) }], [0.5, { hips: [0.1, 0, 0], spine: [0.4, 0, 0], head: [0.4, 0, 0], armL: [0.1, 0, 0.3], armR: [0.1, 0, -0.3], legL: [-0.2, 0, 0], shinL: [1.75, 0, 0], legR: [0, 0, 0], shinR: [1.6, 0, 0], ...drop(0.46) }], [0.8, { hips: [1.35, 0, 0], spine: [0.2, 0, 0], head: [0, 0.8, 0], armL: [-2.4, 0, 0.5], armR: [-2.2, 0, -0.5], legL: [0.15, 0, 0], shinL: [0.1, 0, 0], legR: [0.05, 0, 0], shinR: [0.3, 0, 0], ...drop(0.84, 0.3) }], [1, { hips: [1.42, 0, 0], spine: [0.12, 0, 0], head: [0, 0.8, 0], armL: [-2.4, 0, 0.5], armR: [-2.2, 0, -0.5], legL: [0.1, 0, 0], shinL: [0.05, 0, 0], legR: [0.05, 0, 0], shinR: [0.15, 0, 0], ...drop(0.86, 0.3) }]])],
    spawn: [0.8, K([[0, { spine: [1.2, 0, 0], head: [0.6, 0, 0], armL: [0.2, 0, 0.2], armR: [0.2, 0, -0.2], legL: [-1.6, 0, 0], shinL: [2.2, 0, 0], legR: [-1.6, 0, 0], shinR: [2.2, 0, 0], ...drop(0.6) }], [0.8, { spine: [-0.15, 0, 0], armL: [-0.4, 0, 0.5], armR: [-0.4, 0, -0.5] }], [1, {}]])],
    // Gầm: chuyển giai đoạn.
    phase: [1.6, K([[0, { spine: [0.6, 0, 0], head: [0.4, 0, 0], ...drop(0.12) }], [0.35, { spine: [0.75, 0, 0], head: [0.4, 0, 0], armL: [-0.5, 0, 0.2], armR: [-0.5, 0, -0.2], legL: [-0.5, 0, 0], shinL: [0.8, 0, 0], legR: [-0.3, 0, 0], shinR: [0.6, 0, 0], ...drop(0.18) }], [0.6, { spine: [-0.4, 0, 0], head: [-0.6, 0, 0], armL: [-0.7, 0, 1.3], armR: [-0.7, 0, -1.3], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], ...drop(0) }], [0.85, { spine: [-0.35, 0, 0], head: [-0.5, 0, 0], armL: [-0.7, 0, 1.2], armR: [-0.7, 0, -1.2], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0] }], [1, {}]])],
    spin: [0.8, (t) => mix(B, { hips: [0.1, t * Math.PI * 2, 0], armL: [-0.3, 0, 1.2], armR: [-0.3, 0, -1.2], $root: [0, -0.06 * hip, 0] })],
    stun: [1.6, (t) => mix(B, { spine: [0.5, 0.1 * sin(t), 0], head: [0.4, 0, 0.25 * sin(t)], armL: [-0.4, 0, 0.1], armR: [-0.4, 0, -0.1], legL: [-0.35, 0, 0], shinL: [0.6, 0, 0], legR: [-0.2, 0, 0], shinR: [0.45, 0, 0], $root: [0, -0.1 * hip, 0] })],
    // Ưỡn ngực, để lộ hốc sáng.
    open: [2.0, (t) => mix(B, { spine: [-0.3 + 0.04 * sin(t, 2), 0, 0], head: [-0.3, 0.1 * sin(t), 0], armL: [0.3, 0, 0.9], armR: [0.3, 0, -0.9], legL: [-0.4, 0, 0], shinL: [0.7, 0, 0], legR: [0.1, 0, 0], shinR: [0.4, 0, 0], $root: [0, -0.1 * hip, 0] })],
    kneel: [2.4, (t) => mix(B, { spine: [0.35 + br * sin(t), 0, 0], head: [0.15, 0, 0], armL: [-0.5, 0, 0.1], foreL: [-0.4, 0, 0], legL: [-1.45, 0, 0], shinL: [1.5, 0, 0], legR: [0.15, 0, 0], shinR: [1.45, 0, 0], $root: [0, -0.47 * hip, 0] })],
    // Ngồi bệt khoanh chân.
    sit: [2.4, (t) => mix(B, { spine: [0.12 + br * sin(t), 0, 0], legL: [-1.45, 0.75, 0.25], shinL: [1.9, 0, 0], legR: [-1.45, -0.75, -0.25], shinR: [1.9, 0, 0], armL: [-0.55, 0, 0.1], foreL: [-0.7, 0, 0], armR: [-0.55, 0, -0.1], foreR: [-0.7, 0, 0], ...(B['handR'] ? { handR: [1.35, 0, 0] as V3 } : {}), $root: [0, -0.84 * hip, 0] })],
    // Vẫn ngồi mà gõ hai nhịp lên mép mâm.
    'knock-sit': [1.2, (t) => {
      const k = Math.max(0, Math.sin(t * Math.PI * 4));
      return mix(B, { spine: [0.16, 0, 0], head: [0.12 * k, 0, 0], legL: [-1.45, 0.75, 0.25], shinL: [1.9, 0, 0], legR: [-1.45, -0.75, -0.25], shinR: [1.9, 0, 0], armL: [-0.55, 0, 0.1], foreL: [-0.7, 0, 0], armR: [-0.7 - 0.35 * k, 0, 0.05], foreR: [-0.55 - 0.25 * k, 0, 0], $root: [0, -0.84 * hip, 0] });
    }],
    // Gõ hai nhịp chậm.
    knock: [1.2, (t) => {
      const k = Math.max(0, Math.sin(t * Math.PI * 4));
      return mix(B, { armR: [-0.9 - 0.4 * k, 0, 0.1], foreR: [-0.9 + 0.5 * k, 0, 0], head: [0.15 * k, 0, 0] });
    }],
    work: [1.4, (t) => mix(B, { spine: [0.3 + 0.12 * sin(t), 0, 0], armL: [-1.0 + 0.25 * sin(t), 0, 0], foreL: [-0.5, 0, 0], armR: [-1.0 + 0.25 * sin(t, 1, 0.05), 0, 0], foreR: [-0.4, 0, 0], legL: [-0.3, 0, 0], shinL: [0.35, 0, 0] })],
    dive: [0.7, K([[0, {}], [1, {}]])],
  };
  // Quái dùng một đòn chung tên "attack".
  all['attack'] = [0.95, K([[0, {}], [0.45, { spine: [-0.25, -0.3, 0], chest: [0, -0.5, 0], armR: [-2.5, 0, -0.3], foreR: [-0.5, 0, 0], armL: [-0.6, 0, 0.3] }], [0.66, { spine: [0.45, 0.3, 0], chest: [0.1, 0.55, 0], armR: [-0.9, 0, 0.2], foreR: [-0.1, 0, 0], armL: [0.3, 0, 0.4], legR: [0.35, 0, 0], legL: [-0.5, 0, 0], shinL: [0.5, 0, 0], ...drop(0.08, 0.06) }], [0.8, { spine: [0.4, 0.3, 0], chest: [0.1, 0.5, 0], armR: [-0.8, 0, 0.2], ...drop(0.08, 0.05) }], [1, {}]])];
  for (const n of want) {
    const c = all[n];
    if (!c) throw new Error(`Không có động tác ${n}`);
    p.clip(n, c[0], c[1]);
  }
}

export const at = (p: V3, r?: V3, s?: V3 | number): At => ({ p, ...(r ? { r } : {}), ...(s !== undefined ? { s } : {}) });
