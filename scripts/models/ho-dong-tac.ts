/** Động tác của Hồ Tinh: dẻo, lướt, xoắn người lấy đà rồi vung; chín đuôi xoè cụp theo ý, mỗi đuôi trễ một nhịp riêng. */
import { FRAMES } from '../../src/render/beasts.ts';
import { Person } from './dang-nguoi.ts';
import type { Row, Sheet } from './nhip.ts';
import { sin, type Pose, type Puppet } from './rig.ts';

const NINE = Array.from({ length: 9 }, (_, i) => ({ i, a: ((i - 4) / 4) * 1.25 }));
const BASE: Pose = {
  armL: [-0.25, 0, 0.22], armR: [-0.25, 0, -0.22], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0],
  ...Object.fromEntries(NINE.flatMap(({ i, a }) => [[`t${i}`, [-0.85 + Math.abs(a) * 0.16, 0, -a]], [`u${i}`, [0.5, 0, -a * 0.12]]])),
};
/** Cả bó đuôi: [ngả ra trước, xoè thêm bao nhiêu phần, hất sang bên]. */
type Fan = readonly ([number, number, number] | null | 0)[];
const fan = (v: Fan): Sheet => Object.fromEntries(NINE.flatMap(({ i, a }) => [
  [`t${i}`, v.map((c) => (c ? [c[0], 0, -a * c[1] + c[2]] : c))],
  [`u${i}`, v.map((c) => (c ? [c[0] * 0.5, 0, c[2] * 0.6] : c))],
] as [string, Row][]));

const TAILS: Record<string, Fan> = {
  atk1: [0, [0.1, -0.2, 0.1], [0.4, -0.35, 0.2], [0.45, -0.4, 0.22], [-0.2, -0.5, 0], [-0.55, -0.6, -0.1], [-0.5, -0.45, 0], 0],
  atk2: [0, [0.1, 0, 0.25], [0.25, 0.12, 0.4], null, [0.1, 0, -0.35], [-0.1, -0.05, -0.45], [0, 0, -0.2], 0],
  q: [0, [0.2, -0.3, 0], [0.42, -0.45, 0], null, [0.35, 0.2, 0], [0.1, 0.3, 0], [0.05, 0.15, 0], 0],
  f: [0, [0.15, 0.2, 0], [0.2, 0.22, 0.2], [0.3, 0.2, 0.4], [0.05, 0, -0.4], [0.15, 0.2, 0], 0],
  spin: [0, [0.2, -0.3, 0.2], [0.3, -0.45, 0.35], [-0.1, 0.1, 0.1], [-0.4, 0.32, -0.25], [-0.42, 0.34, -0.3], [-0.25, 0.2, -0.1], 0],
  hit: [0, [-0.2, 0.15, 0], null, 0],
  phase: [0, [0.2, -0.4, 0], [0.3, -0.6, 0], null, [0.35, 0.3, 0], [0.42, 0.36, 0], [0.38, 0.32, 0], 0],
  die: [0, [0.2, 0.1, 0], [0.1, 0, 0], [-0.25, 0.1, 0], null, [-0.7, 0.25, 0], [-0.68, 0.25, 0], [-0.72, 0.28, 0]],
  stun: [[-0.45, -0.1, 0]],
  kneel: [[-0.35, 0.05, 0]],
};
const TURN = Math.PI * 2;

export function hoClips(p: Puppet, hip: number) {
  const a = new Person(p, {
    base: BASE, frame: FRAMES['ho-tinh']!, hip, breath: 0.04,
    stroll: { lean: 0.34, bob: 0.018, twist: 0.13, arm: 0.42, sway: 0.03, low: 0.08 },
    tips: (['L', 'R'] as const).map((n) => ({ arm: `arm${n}`, end: `hand${n}`, points: [[0, -0.2, 0]], floor: 0.04 })),
    extra: (clip) => (TAILS[clip] ? fan(TAILS[clip]) : {}),
    hum: (clip, t) => {
      const run = clip === 'run';
      const m = clip === 'stun' || clip === 'kneel' ? 0.5 : run ? 0.7 : 1;
      return Object.fromEntries(NINE.flatMap(({ i, a: q }) => [
        [`t${i}`, [(run ? -0.42 : 0) + m * 0.07 * sin(t, 1, i * 0.13), 0, (run ? q * 0.38 : 0) + m * 0.08 * sin(t, 1, i * 0.21)]],
        [`u${i}`, [(run ? -0.1 : 0) + m * 0.1 * sin(t, 1, i * 0.13 - 0.2), 0, m * 0.11 * sin(t, 1, i * 0.21 - 0.2)]],
      ]));
    },
  });
  // Đuôi không đi cùng lúc: đuôi giữa trước, đuôi ngoài sau.
  Object.assign(a.o.lead!, Object.fromEntries(NINE.flatMap(({ i, a: q }) => [[`t${i}`, -0.02 - 0.035 * Math.abs(q) - 0.01 * (i % 2)], [`u${i}`, -0.06 - 0.035 * Math.abs(q) - 0.01 * (i % 2)]])));
  a.idle();
  a.stride('run', 0.56);

  // Lướt cào: thu mình thấp, xoắn vai, rồi phóng đi như mũi tên, vuốt đi trước.
  a.strike('atk1', 0.6, [0, 0.14, 0.32, 0.42, 0.54, 0.62, 0.74, 1], {
    $root: [0, a.go(0, -0.08, -0.03), a.go(0, -0.17, -0.14), a.go(0, -0.19, -0.16), a.go(0, -0.12, 0.12), a.go(0, -0.16, 0.2), a.go(0, -0.16, 0.16), 0],
    hips: [0, [0.1, -0.2, 0], [0.12, -0.5, 0.05], [0.12, -0.55, 0.05], [0.26, 0.2, 0], [0.28, 0.35, 0], [0.24, 0.3, 0], 0],
    spine: [0, null, [0.4, -0.25, 0], [0.44, -0.28, 0], [0.44, 0.1, 0], [0.44, 0.2, 0], null, 0],
    chest: [0, null, [0.12, -0.4, 0.06], [0.12, -0.45, 0.06], [0.1, 0.2, 0], [0.08, 0.42, -0.05], null, 0],
    neck: [0, null, [-0.2, 0.45, 0], [-0.2, 0.5, 0], null, [-0.3, -0.3, 0], null, 0], head: [0, null, [-0.3, 0.55, 0.1], [-0.3, 0.6, 0.12], null, [-0.4, -0.42, 0], null, 0],
    shoulderR: [0, null, [0, 0.35, -0.2], [0, 0.4, -0.22], null, [0, -0.4, 0], null, 0], armR: [0, [-0.2, 0, -0.6], [0.55, 0, -0.75], [0.65, 0, -0.75], [-1.0, 0, -0.4], [-1.85, 0, -0.1], [-1.7, 0, -0.15], 0], foreR: [0, null, [-1.7, 0, 0], [-1.75, 0, 0], [-0.9, 0, 0], [-0.1, 0, 0], [-0.25, 0, 0], 0], handR: [0, null, [0.5, 0, 0], [0.55, 0, 0], null, [-0.45, 0, 0], null, 0],
    shoulderL: [0, null, [0, -0.25, 0.1], null, null, [0, 0.3, 0.1], null, 0], armL: [0, null, [-1.25, 0.2, 0.15], [-1.3, 0.2, 0.15], null, [0.75, 0, 0.55], [0.65, 0, 0.5], 0], foreL: [0, null, [-0.9, 0, 0], null, null, [-0.35, 0, 0], null, 0], handL: [0, null, [-0.5, 0, 0], null, null, [0.2, 0, 0], null, 0],
    footL: [a.toe('L'), a.toe('L', 0.02, 0.05, 0.12), a.toe('L', 0.03, 0, 0.26), null, a.toe('L', 0, 0.12, 0.33), a.toe('L', 0, 0.1, 0.42, 0.2), a.toe('L', 0, 0.03, 0.4), a.toe('L')],
    footR: [a.toe('R'), null, a.toe('R', -0.03, 0, -0.2, 0.5), a.toe('R', -0.03, 0, -0.2, 0.6), a.toe('R', 0, 0.13, -0.28, 1), a.toe('R', 0, 0.12, -0.5, 1.2), a.toe('R', 0, 0.03, -0.4, 0.8), a.toe('R')],
  });
  // Cào: vươn cao, ưỡn, xoắn ngược rồi quét chéo xuống bằng cả hai vuốt.
  const DRAW: Record<string, number[]> = {
    $root: a.go(-0.03, -0.05, -0.08), hips: [-0.05, -0.42, 0.05], spine: [-0.12, -0.25, 0.04], chest: [-0.2, -0.45, 0.08], neck: [0.1, 0.4, 0], head: [0.05, 0.5, 0.1],
    shoulderR: [0, 0.3, -0.45], armR: [-2.55, 0, -0.75], foreR: [-0.95, 0, 0], handR: [-0.6, 0, 0], shoulderL: [0, -0.2, 0.1], armL: [-1.2, 0.2, 0.25], foreL: [-0.8, 0, 0], handL: [-0.4, 0, 0],
  };
  const HIT: Record<string, number[]> = {
    $root: a.go(0.03, -0.15, 0.17), hips: [0.22, 0.35, -0.04], spine: [0.24, 0.22, 0], chest: [0.24, 0.42, -0.06], neck: [-0.15, -0.35, 0], head: [-0.3, -0.42, 0],
    shoulderR: [0, -0.4, 0.05], armR: [-0.75, 0, 0.3], foreR: [-0.15, 0, 0], handR: [0.35, 0, 0], shoulderL: [0, 0.25, 0.15], armL: [0.55, 0, 0.75], foreL: [-0.5, 0, 0], handL: [0.3, 0, 0],
  };
  const HOLD: Record<string, number[]> = { ...HIT, $root: a.go(0.03, -0.16, 0.17), chest: [0.28, 0.5, -0.06], armR: [-0.6, 0, 0.42], armL: [0.6, 0, 0.7] };
  const cols = (list: (Record<string, number[]> | null | 0)[]): Sheet => Object.fromEntries(Object.keys(DRAW).map((n) => [n, list.map((c) => (c ? (c[n] ?? null) : c))]));
  a.strike('atk2', 0.6, [0, 0.21, 0.34, 0.4, 0.5, 0.6, 0.72, 1], {
    ...cols([0, { ...DRAW, armR: [-1.4, 0, -0.9], foreR: [-1.4, 0, 0], $root: a.go(0, -0.12, -0.03), hips: [0.05, -0.2, 0], chest: [0, -0.25, 0] }, { ...DRAW, chest: [-0.17, -0.42, 0.07] }, DRAW, { armR: [-1.9, 0, -0.35], foreR: [-0.7, 0, 0], armL: [-0.4, 0, 0.5] }, HIT, HOLD, 0]),
    footL: [a.toe('L'), null, a.toe('L', 0, 0.02, 0.05), a.toe('L', 0, 0.05, 0.12), a.toe('L', 0, 0.1, 0.28), a.toe('L', 0, 0, 0.36), a.toe('L', 0, 0, 0.36), a.toe('L')],
    footR: [a.toe('R'), null, a.toe('R', -0.03, 0, -0.12, 0.1), null, null, a.toe('R', -0.03, 0, -0.12, 0.7), a.toe('R', -0.03, 0, -0.12, 0.6), a.toe('R')],
  });
  // Cầu lửa: gom lửa về trước bụng, cuộn người lại, rồi hất hai tay áo ra hai bên thành hình quạt.
  a.strike('q', 0.58, [0, 0.16, 0.32, 0.42, 0.52, 0.6, 0.78, 1], {
    $root: [0, a.go(0, -0.08, -0.03), a.go(0, -0.2, -0.1), a.go(0, -0.22, -0.11), null, a.go(0, -0.06, 0.12), a.go(0, -0.07, 0.1), 0], hips: [0, null, [0.12, -0.3, 0], [0.14, -0.32, 0], null, [0, 0.12, 0], null, 0],
    spine: [0, null, [0.3, -0.12, 0], [0.33, -0.14, 0], null, [-0.08, 0.06, 0], null, 0], chest: [0, null, [0.26, -0.2, 0], [0.3, -0.24, 0], null, [-0.2, 0.1, 0], [-0.16, 0.05, 0], 0],
    neck: [0, null, [0, 0.3, 0], null, null, [-0.05, -0.1, 0], null, 0], head: [0, null, [0.05, 0.32, 0], [0.1, 0.34, 0], null, [-0.12, -0.15, 0], null, 0],
    shoulderL: [0, null, [0, -0.35, 0], null, null, [0, 0.3, 0.12], null, 0], shoulderR: [0, null, [0, 0.35, 0], null, null, [0, -0.3, -0.12], null, 0],
    armL: [0, [-0.7, -0.2, 0.2], [-0.85, -0.5, -0.12], [-0.9, -0.55, -0.15], [-1.3, 0, 0.45], [-1.4, 0.2, 1.0], [-1.2, 0.2, 1.05], 0], armR: [0, [-0.7, 0.2, -0.2], [-0.75, 0.5, 0.12], [-0.8, 0.55, 0.15], [-1.3, 0, -0.45], [-1.4, -0.2, -1.0], [-1.2, -0.2, -1.05], 0],
    foreL: [0, null, [-1.35, 0, 0], [-1.4, 0, 0], [-0.8, 0, 0], [-0.12, 0, 0], [-0.25, 0, 0], 0], foreR: [0, null, [-1.45, 0, 0], [-1.5, 0, 0], [-0.8, 0, 0], [-0.12, 0, 0], [-0.25, 0, 0], 0], handL: [0, null, [0.3, 0, 0], [0.4, 0, 0], null, [-0.7, 0, 0], [-0.5, 0, 0], 0], handR: [0, null, [0.3, 0, 0], [0.4, 0, 0], null, [-0.7, 0, 0], [-0.5, 0, 0], 0],
    footL: [a.toe('L'), null, a.toe('L', 0.02, 0.04, 0.05), a.toe('L', 0.02, 0.08, 0.12), null, a.toe('L', 0.03, 0, 0.3), a.toe('L', 0.03, 0, 0.3), a.toe('L')], footR: [a.toe('R'), null, null, a.toe('R', 0, 0, 0, 0), null, a.toe('R', 0, 0, 0, 0.55), a.toe('R', 0, 0, 0, 0.45), a.toe('R')],
  });
  // Phân thân: đứng thẳng, tay mời gọi; mỗi loạt đạn là một cú vung giống cú cào.
  const LURE: Record<string, number[]> = { $root: a.go(0, -0.03, 0), hips: [0, -0.1, 0.04], spine: [-0.05, -0.05, 0], chest: [-0.08, 0.1, 0.03], neck: [0, 0.05, 0], head: [-0.05, 0.05, 0.12], shoulderR: [0, 0, -0.1], armR: [-1.2, 0, -0.35], foreR: [-1.2, 0, 0], handR: [-0.7, 0, 0], shoulderL: [0, 0, 0.1], armL: [-0.7, 0, 0.75], foreL: [-1.0, 0, 0], handL: [-0.5, 0, 0] };
  a.strike('f', 0.8, [0, 0.24, 0.36, 0.5, 0.62, 0.76, 1], {
    ...cols([0, LURE, { ...DRAW, chest: [-0.1, -0.2, 0.05], armR: [-1.9, 0, -0.65] }, DRAW, HIT, LURE, 0]),
    footL: [a.toe('L')], footR: [a.toe('R'), a.toe('R', -0.03, 0, -0.1), a.toe('R', -0.03, 0, -0.1), a.toe('R', -0.03, 0, -0.1, 0.1), a.toe('R', -0.03, 0, -0.1, 0.6), a.toe('R', -0.03, 0, -0.1), a.toe('R')],
  });
  // Chín đuôi quét vòng: xoắn người thấp, rồi xoay trọn một vòng trên chân trái, đuôi xoè ngang như chong chóng.
  const spun = (y: number) => [0.1, y, 0];
  // Chân trái nhún xoay tại chỗ, chân phải vẽ một vòng quanh nó rồi về chỗ cũ.
  const w = a.toe('L')[0]! - a.toe('R')[0]!;
  const orbit = (turn: number, y: number, r = 1.6) => { const L = a.toe('L'); return [L[0]! - w * r * Math.cos(turn), y * hip, L[2]! + w * r * Math.sin(turn), y > 0 ? 0.3 : 0, turn]; };
  a.strike('spin', 0.8, [0, 0.2, 0.4, 0.52, 0.72, 0.78, 0.88, 1], {
    $root: [0, a.go(0, -0.12, 0), a.go(0, -0.26, 0), a.go(0, -0.2, 0), a.go(0, -0.12, 0), a.go(0, -0.16, 0), a.go(0, -0.1, 0), [0, 0, 0]],
    hips: [[0, 0, 0], spun(-0.45), spun(-0.8), spun(0.9), spun(TURN + 0.1), spun(TURN + 0.15), spun(TURN + 0.05), [0, TURN, 0]],
    spine: [0, [0.2, -0.2, 0], [0.32, -0.35, 0], [0.12, 0.1, 0], [0.05, 0.3, 0], [0.1, 0.25, 0], null, 0], chest: [0, [0.1, -0.25, 0], [0.18, -0.4, 0], [0, 0.1, 0], [-0.08, 0.35, 0], null, null, 0],
    neck: [0, [0, 0.4, 0], [-0.1, 0.6, 0], [0, 0.2, 0], [0, -0.3, 0], null, null, 0], head: [0, [-0.1, 0.5, 0], [-0.2, 0.75, 0], [0, 0.3, 0], [-0.1, -0.35, 0], null, null, 0],
    armL: [0, [-0.8, 0, 0.1], [-1.1, -0.3, 0], [-0.7, 0, 0.8], [-0.35, 0, 1.25], [-0.35, 0, 1.2], [-0.3, 0, 0.8], 0], armR: [0, [-0.3, 0, -0.5], [0.2, 0, -0.55], [-0.2, 0, -0.9], [-0.35, 0, -1.25], [-0.35, 0, -1.2], [-0.3, 0, -0.8], 0],
    foreL: [0, null, [-1.4, 0, 0], [-0.7, 0, 0], [-0.2, 0, 0], null, null, 0], foreR: [0, null, [-1.3, 0, 0], [-0.7, 0, 0], [-0.2, 0, 0], null, null, 0], handL: [0, null, [0.3, 0, 0], null, [-0.4, 0, 0], null, null, 0], handR: [0, null, [0.3, 0, 0], null, [-0.4, 0, 0], null, null, 0],
    footL: [a.toe('L'), null, a.toe('L', 0, 0, 0, 0, -0.1), a.toe('L', 0, 0.06, 0, 0.5, 1.2), a.toe('L', 0, 0, 0, 0, TURN), null, null, a.toe('L', 0, 0, 0, 0, TURN)],
    footR: [a.toe('R'), null, a.toe('R', -0.06, 0, -0.1), orbit(1.4, 0.14), orbit(TURN, 0, 1.4), null, orbit(TURN, 0, 1.4), a.toe('R', 0, 0, 0, 0, TURN)],
  });
  a.hit();
  a.phase({ $root: [0, a.go(0, -0.12, 0), a.go(0, -0.17, -0.02), null, a.go(0, 0, 0.03), a.go(0, -0.02, 0.03), null, 0] }, 1.05);
  a.stun();
  a.die();
  a.kneel();
}
