/**
 * Động tác chung cho boss và quái dạng người. Mỗi con có tính nết riêng (nặng nhẹ, tay buông hay thủ, dáng đi),
 * nên cùng một khung mốc mà ra chuyển động khác nhau. Mọi giá trị là phần cộng thêm vào tư thế nền của con đó.
 */
import * as THREE from 'three';
import type { Frame } from '../../src/render/walker.ts';
import { Actor, euler, pair, quat, type Row, type Sheet, type Tip } from './nhip.ts';
import { sin, type Pose, type Puppet } from './rig.ts';

export interface Nature {
  base: Pose;
  frame: Frame;
  /** Hông cao bao nhiêu mét. */
  hip: number;
  tips?: readonly Tip[];
  rate?: number;
  /** Nhịp thở, và người đung đưa lúc đứng. */
  breath: number;
  /** Dáng đi: chúi trước, nhún (phần của hông), vặn thân, vung tay, lắc ngang (phần của hông). */
  stroll: { lean: number; bob: number; twist: number; arm: number; sway: number; low: number };
  /** Phần thêm cho từng con (đuôi, vạt, khiên...) theo tên động tác và số cột. */
  extra?: (clip: string, T: readonly number[]) => Sheet;
  /** Phần thêm cho động tác lặp. */
  hum?: (clip: string, t: number) => Record<string, readonly number[]>;
}

/** Bộ phận nào đi trước: hông kéo ngực, ngực kéo vai, vai kéo tay. */
const LEAD: Record<string, number> = { $root: 0.045, hips: 0.06, spine: 0.045, chest: 0.025, neck: 0.015, head: 0.005, shoulderL: 0.012, shoulderR: 0.012, foreL: -0.015, foreR: -0.015, handL: -0.03, handR: -0.03 };

export class Person extends Actor {
  readonly n: Nature;
  readonly H: number;
  constructor(p: Puppet, n: Nature) {
    super(p, { base: n.base, legs: n.frame.legs, lead: LEAD, rate: n.rate ?? 30, ...(n.tips ? { tips: n.tips } : {}) });
    this.n = n;
    this.H = n.hip;
  }
  /** Dời người, tính theo phần của chiều cao hông. */
  go(x: number, y: number, z: number): number[] {
    return [x * this.H, y * this.H, z * this.H];
  }
  /** Động tác một lần, bảng ghi phần cộng thêm. */
  move(name: string, dur: number, T: readonly number[], rows: Sheet, lag = 1) {
    return this.act(name, dur, T, { ...this.rel(rows), ...this.rel(this.n.extra?.(name, T) ?? {}) }, { lag });
  }
  /** Đòn riêng của từng con, bảng ghi giá trị thật. */
  strike(name: string, dur: number, T: readonly number[], rows: Sheet, lag = 1) {
    return this.act(name, dur, T, { ...rows, ...this.rel(this.n.extra?.(name, T) ?? {}) }, { lag });
  }
  /** Mũi chân dời khỏi chỗ đứng: ngang, cao, trước (phần của chiều cao hông), chúc mũi, xoay. */
  toe(n: 'L' | 'R', x = 0, y = 0, z = 0, pitch = 0, yaw = 0): number[] {
    const f = this.stand[`foot${n}`]!;
    return [f[0]! + x * this.H, y * this.H, f[2]! + z * this.H, pitch, f[4]! + yaw];
  }
  hum(name: string, dur: number, at: (t: number) => Record<string, readonly number[]>, fixed: Sheet = {}) {
    return this.loop(name, dur, (t) => ({ ...at(t), ...this.n.hum?.(name, t) }), this.rel({ ...fixed, ...this.n.extra?.(name, [0]) }));
  }

  idle() {
    const b = this.n.breath;
    const H = this.H;
    return this.hum('idle', 2.4, (t) => ({
      $root: [0.018 * H * sin(t, 1, 0.1), -0.012 * H * (1 + sin(t)), 0],
      hips: [0, 0.02 * sin(t, 1, 0.1), -0.014 * sin(t, 1, 0.1)], spine: [b * sin(t, 1, -0.03), 0, 0.014 * sin(t, 1, 0.05)], chest: [b * sin(t, 1, -0.09), -0.02 * sin(t, 1, 0.02), 0],
      neck: [-b * 0.7 * sin(t, 1, -0.13), 0.03 * sin(t, 1, 0.25), 0], head: [-b * sin(t, 1, -0.17), 0.05 * sin(t, 1, 0.2), 0.015 * sin(t, 1, 0.3)],
      shoulderL: [0, 0, b * sin(t, 1, -0.06)], shoulderR: [0, 0, -b * sin(t, 1, -0.06)],
      armL: [b * sin(t, 1, -0.12), 0, b * sin(t, 1, -0.1)], armR: [b * sin(t, 1, -0.16), 0, -b * sin(t, 1, -0.1)],
      foreL: [-b * 1.3 * sin(t, 1, -0.2), 0, 0], foreR: [-b * 1.3 * sin(t, 1, -0.24), 0, 0], handL: [b * 1.8 * sin(t, 1, -0.28), 0, 0], handR: [b * 1.2 * sin(t, 1, -0.32), 0, 0],
    }));
  }
  /** Đi hay chạy; bàn chân do bộ phát lo, ở đây chỉ có thân theo nhịp chân. */
  stride(name: 'run' | 'walk', dur: number, k = 1) {
    const { frame: F, stroll: w } = this.n;
    const speed = name === 'walk' ? F.speed.walk : F.speed.run;
    const mid = 0.27;
    const c = (t: number, off: number, n = 1) => Math.cos((t - off) * Math.PI * 2 * n);
    return this.walk(name, dur, { speed, steps: F.steps, k: F.k, high: F.high[0] + F.high[1], roll: F.roll }, (t) => ({
      $root: this.go(w.sway * k * c(t, mid), (-w.low - w.bob * c(t, 0.07, 2)) * (0.5 + 0.5 * k), 0.02 * k),
      hips: [w.lean * 0.35 * k, -w.twist * 0.7 * k * c(t, 0.03), -0.05 * k * c(t, mid)], spine: [w.lean * 0.4 * k + 0.02 * c(t, 0.07, 2), w.twist * 0.55 * k * c(t, 0.03), 0.045 * k * c(t, mid)],
      chest: [w.lean * 0.25 * k + 0.03 * c(t, 0.14, 2), w.twist * k * c(t, 0.1), 0.02 * c(t, mid)],
      neck: [-w.lean * 0.4 * k - 0.02 * c(t, 0.15, 2), -w.twist * 0.4 * k * c(t, 0.1), 0], head: [-w.lean * 0.5 * k - 0.035 * c(t, 0.2, 2), -w.twist * 0.45 * k * c(t, 0.12), -0.03 * k * c(t, mid + 0.08)],
      shoulderL: [0, 0.1 * w.arm * c(t, 0.1), 0.03 * c(t, 0.14, 2)], shoulderR: [0, 0.1 * w.arm * c(t, 0.1), -0.03 * c(t, 0.14, 2)],
      armL: [w.arm * k * c(t, 0.09), 0, 0.03 * k], armR: [-w.arm * k * c(t, 0.09), 0, -0.03 * k],
      foreL: [-0.25 * w.arm * k + 0.45 * w.arm * k * c(t, 0.16), 0, 0], foreR: [-0.25 * w.arm * k - 0.45 * w.arm * k * c(t, 0.16), 0, 0],
      handL: [0.35 * w.arm * k * c(t, 0.23), 0, 0], handR: [-0.25 * w.arm * k * c(t, 0.23), 0, 0],
      ...this.n.hum?.(name, t),
    }));
  }
  hit(own: Sheet = {}) {
    return this.move('hit', 0.3, [0, 0.32, 0.6, 1], {
      $root: [0, this.go(0.02, -0.04, -0.07), this.go(0.01, -0.025, -0.04), 0], hips: [0, [-0.06, 0.08, 0.02], null, 0], spine: [0, [-0.14, 0.12, 0.05], null, 0], chest: [0, [-0.2, 0.18, 0.06], [-0.08, 0.08, 0.03], 0],
      neck: [0, [-0.1, 0, 0.08], null, 0], head: [0, [-0.14, 0.1, 0.18], [0.02, 0.05, 0.1], 0],
      shoulderL: [0, [0, -0.1, 0.18], null, 0], shoulderR: [0, [0, 0.1, -0.18], null, 0], armL: [0, [-0.35, 0, 0.3], [-0.25, 0, 0.2], 0], armR: [0, [-0.2, 0, -0.25], [-0.15, 0, -0.18], 0], foreL: [0, [-0.4, 0, 0], null, 0], foreR: [0, [-0.3, 0, 0], null, 0], ...own,
    }, 0.6);
  }
  stun(droop: Sheet = {}) {
    const H = this.H;
    return this.hum('stun', 1.6, (t) => ({
      $root: [0.06 * H * sin(t), -0.015 * H * sin(t, 2), 0.045 * H * sin(t, 1, 0.25)], hips: [0.04 * sin(t, 1, 0.25), 0, -0.05 * sin(t)], spine: [0.06 * sin(t, 1, 0.2), 0.07 * sin(t, 1, -0.05), 0.05 * sin(t, 1, -0.08)], chest: [0.06 * sin(t, 1, 0.14), 0.07 * sin(t, 1, -0.1), 0.05 * sin(t, 1, -0.14)],
      neck: [0.06 * sin(t, 1, 0.1), 0, 0.1 * sin(t, 1, -0.2)], head: [0.07 * sin(t, 1, 0.05), 0.1 * sin(t, 1, -0.2), 0.16 * sin(t, 1, -0.24)],
      armL: [0.14 * sin(t, 1, 0.05), 0, 0.07 * sin(t, 1, -0.2)], armR: [0.12 * sin(t, 1, -0.02), 0, 0.05 * sin(t, 1, -0.2)], foreL: [0.1 * sin(t, 1, -0.08), 0, 0], foreR: [0.08 * sin(t, 1, -0.14), 0, 0], handL: [0.14 * sin(t, 1, -0.16), 0, 0], handR: [0.08 * sin(t, 1, -0.22), 0, 0],
    }), { $root: [this.go(0, -0.12, 0)], hips: [[0.1, 0, 0]], spine: [[0.26, 0, 0]], chest: [[0.16, 0, 0]], neck: [[0.14, 0, 0]], head: [[0.24, 0, 0]], ...pair('arm', [[-0.25, 0, -0.08]]), ...pair('fore', [[0.2, 0, 0]]), footL: [[0.03 * H, 0, 0.1 * H]], footR: [[-0.03 * H, 0, -0.06 * H]], ...droop });
  }
  /** Quỳ một gối. */
  kneel(rows: Sheet = {}) {
    const H = this.H;
    return this.hum('kneel', 2.4, (t) => ({
      $root: [0, 0.008 * H * sin(t), 0], spine: [0.03 * sin(t, 1, -0.03), 0, 0], chest: [0.035 * sin(t, 1, -0.09), 0, 0], neck: [-0.02 * sin(t, 1, -0.12), 0, 0], head: [0.03 * sin(t, 1, -0.16), 0.03 * sin(t, 1, 0.2), 0],
      shoulderL: [0, 0, 0.04 * sin(t, 1, -0.08)], shoulderR: [0, 0, -0.04 * sin(t, 1, -0.08)], armL: [-0.03 * sin(t, 1, -0.1), 0, 0], armR: [-0.03 * sin(t, 1, -0.1), 0, 0],
    }), { $root: [this.go(0, -0.46, 0)], hips: [[0.06, 0, 0]], spine: [[0.2, 0, 0]], chest: [[0.1, 0, 0]], neck: [[0.1, 0, 0]], head: [[0.12, 0, 0]], armL: [[-0.35, 0, 0]], foreL: [[-0.2, 0, 0]], footL: [[0.02 * H, 0, 0.36 * H]], footR: [[0, 0, -0.42 * H, 1.15]], ...rows });
  }
  /** Khựng lại, sụm hai gối, gập người xuống. */
  die(rows: Sheet = {}, fold = 1) {
    const H = this.H;
    const back = (x: number): Row => [0, [0, 0, 0], [0.02 * x * H, 0, -0.1 * H, 0.3], [0.02 * x * H, 0, -0.34 * H, 1.1], null, [0.02 * x * H, 0, -0.42 * H, 1.35], null, [0.02 * x * H, 0, -0.42 * H, 1.35]];
    return this.move('die', 1.4, [0, 0.12, 0.28, 0.46, 0.56, 0.74, 0.84, 1], {
      $root: [0, this.go(0, -0.03, -0.08), this.go(0, -0.16, -0.04), this.go(0, -0.5, 0), this.go(0, -0.47, 0.02), this.go(0, -0.6, -0.12), this.go(0, -0.585, -0.12), this.go(0, -0.6, -0.12)],
      hips: [0, [-0.1, 0, 0], [0.02, 0, 0.03], [0.05, 0, 0.03], null, [0.35 * fold, 0, 0], null, [0.35 * fold, 0, 0]], spine: [0, [-0.18, 0, 0], [0.05, 0, 0], [0.3, 0, 0.03], null, [0.62 * fold, 0, 0.05], [0.58 * fold, 0, 0.05], [0.62 * fold, 0, 0.05]],
      chest: [0, [-0.22, 0, 0], [0, 0, 0], [0.22, 0.05, 0], null, [0.42 * fold, 0.08, 0.04], [0.38 * fold, 0.08, 0.04], [0.42 * fold, 0.08, 0.04]], neck: [0, [-0.15, 0, 0], null, [0.2, 0, 0.05], null, [0.25, 0, 0.1], null, [0.25, 0, 0.1]], head: [0, [-0.25, 0, 0], [0, 0, 0.1], [0.3, 0, 0.1], [0.2, 0, 0.1], [0.3, 0.1, 0.2], null, [0.32, 0.1, 0.22]],
      shoulderL: [0, [0, -0.1, 0.2], null, [0, 0.1, -0.05], null, [0, 0.15, -0.1], null, [0, 0.15, -0.1]], shoulderR: [0, [0, 0.1, -0.2], null, [0, -0.1, 0.05], null, [0, -0.15, 0.1], null, [0, -0.15, 0.1]],
      armL: [0, [-0.4, 0, 0.5], [-0.2, 0, 0.35], [0.1, 0, 0.12], null, [-0.55, 0, 0.18], null, [-0.55, 0, 0.2]], armR: [0, [-0.3, 0, -0.45], [-0.2, 0, -0.3], [0.1, 0, -0.12], null, [-0.4, 0, -0.22], null, [-0.4, 0, -0.24]], foreL: [0, [-0.4, 0, 0], null, [0.1, 0, 0], null, [0.05, 0, 0], null, [0.05, 0, 0]], foreR: [0, [-0.3, 0, 0], null, [0.1, 0, 0], null, [0.05, 0, 0], null, [0.05, 0, 0]],
      footL: back(1), footR: back(-1), ...rows,
    }, 0.7);
  }
  /** Chuyển giai đoạn: co người lại rồi bung ra. */
  phase(rows: Sheet = {}, wide = 1) {
    return this.move('phase', 1.6, [0, 0.18, 0.36, 0.45, 0.54, 0.66, 0.8, 1], {
      $root: [0, this.go(0, -0.14, 0), this.go(0, -0.2, -0.02), null, this.go(0, 0.0, 0.03), this.go(0, -0.02, 0.03), null, 0], hips: [0, [0.1, 0, 0], [0.14, 0, 0], null, [-0.08, 0, 0], [-0.1, 0, 0], null, 0],
      spine: [0, [0.3, 0, 0], [0.42, 0, 0], null, [-0.18, 0, 0], [-0.22, 0, 0], [-0.18, 0, 0], 0], chest: [0, [0.2, 0, 0], [0.3, 0, 0], null, [-0.24, 0, 0], [-0.28, 0.05, 0], [-0.24, -0.04, 0], 0], neck: [0, [0.1, 0, 0], [0.18, 0, 0], null, [-0.18, 0, 0], [-0.2, 0, 0], null, 0], head: [0, [0.15, 0, 0], [0.25, 0, 0], null, [-0.35, 0, 0], [-0.38, 0.1, 0.08], [-0.34, -0.1, -0.06], 0],
      ...pair('shoulder', [0, [0, -0.2, 0], [0, -0.28, 0.05], null, [0, 0.18, 0.22], [0, 0.2, 0.25], null, 0]), ...pair('arm', [0, [-0.5, -0.1, -0.1], [-0.65, -0.15, -0.16], null, [-0.35, 0.2, 0.95 * wide], [-0.3, 0.2, 1.1 * wide], [-0.32, 0.2, 1.02 * wide], 0]), ...pair('fore', [0, [-0.8, 0, 0], [-1.0, 0, 0], null, [-0.2, 0, 0], [-0.1, 0, 0], [-0.15, 0, 0], 0]), ...pair('hand', [0, [0.2, 0, 0], [0.3, 0, 0], null, [-0.3, 0, 0], [-0.25, 0, 0], null, 0]),
      ...rows,
    });
  }
  /** Hiện ra từ tư thế co người. Đầu động tác không phải tư thế nền. */
  spawn(rows: Sheet = {}) {
    return this.move('spawn', 0.8, [0, 0.3, 0.6, 0.8, 1], {
      $root: [this.go(0, -0.42, 0), this.go(0, -0.3, 0.02), this.go(0, -0.07, 0), this.go(0, -0.045, 0), 0], hips: [[0.2, 0, 0], [0.16, 0, 0], [-0.04, 0, 0], null, 0], spine: [[0.6, 0, 0], [0.4, 0, 0], [-0.12, 0, 0], null, 0], chest: [[0.4, 0, 0], [0.3, 0, 0], [-0.14, 0, 0], null, 0], neck: [[0.2, 0, 0], null, [-0.08, 0, 0], null, 0], head: [[0.3, 0, 0], [0.3, 0, 0], [-0.2, 0, 0], null, 0],
      ...pair('arm', [[-0.3, 0, -0.1], [-0.35, 0, 0], [-0.25, 0, 0.5], [-0.12, 0, 0.3], 0]), ...pair('fore', [[-0.7, 0, 0], [-0.6, 0, 0], [-0.1, 0, 0], null, 0]), ...rows,
    });
  }
}

/** Miếng vai có khớp riêng, xoay theo `share` phần của cánh tay: tay lật ngược qua đầu mà miếng vai vẫn giữ nguyên khối. */
export function pads(p: Puppet, base: Pose, bone: string, share: number) {
  const add = p.clip.bind(p);
  const none = new THREE.Quaternion();
  p.clip = (name, dur, pose, rate) => add(name, dur, (t) => {
    const q = pose(t);
    for (const n of ['L', 'R'] as const) {
      const rest = quat(base[`arm${n}`]!);
      q[`${bone}${n}`] = euler(none.clone().slerp(quat(q[`arm${n}`] ?? [0, 0, 0]).multiply(rest.clone().invert()), share).multiply(rest));
    }
    return q;
  }, rate);
}
