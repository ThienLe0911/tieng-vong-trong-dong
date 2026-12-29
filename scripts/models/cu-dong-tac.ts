/** Động tác của Giáp Đồng: khối đồng rỗng nặng nề. Hông dồn trước, thân theo sau, cây búa trống tới cuối cùng rồi mới dừng. */
import * as THREE from 'three';
import { FRAMES } from '../../src/render/beasts.ts';
import { Person } from './dang-nguoi.ts';
import { euler, quat } from './nhip.ts';
import { sin, type Pose, type Puppet } from './rig.ts';

const BASE: Pose = {
  spine: [0.12, 0, 0], armL: [-0.2, 0, 0.22], armR: [-0.35, 0, -0.22], foreL: [-0.5, 0, 0], foreR: [-0.35, 0, 0], handR: [1.25, 0, 0],
  legL: [-0.12, 0, 0.06], shinL: [0.2, 0, 0], legR: [-0.12, 0, -0.06], shinR: [0.2, 0, 0], $root: [0, -0.015, 0],
};
/** Vai trống xoay theo chừng này phần của cánh tay. */
const PAD = 0.4;

export function cuClips(p: Puppet, hip: number) {
  const add = p.clip.bind(p);
  const none = new THREE.Quaternion();
  p.clip = (name, dur, pose, rate) => add(name, dur, (t) => {
    const q = pose(t);
    for (const n of ['L', 'R'] as const) {
      const rest = quat(BASE[`arm${n}`]!);
      q[`trong${n}`] = euler(none.clone().slerp(quat(q[`arm${n}`] ?? [0, 0, 0]).multiply(rest.clone().invert()), PAD).multiply(rest));
    }
    return q;
  }, rate);

  const a = new Person(p, {
    base: BASE, frame: FRAMES['cu-tram']!, hip, breath: 0.03, rate: 30,
    stroll: { lean: 0.16, bob: 0.03, twist: 0.13, arm: 0.35, sway: 0.05, low: 0.06 },
    tips: [
      { arm: 'armR', end: 'handR', points: [[0, -0.37, 1.16], [0, -0.37, 2.04], [0, 0.37, 1.16], [0, 0.37, 2.04]], floor: 0.02 },
      { arm: 'armL', end: 'handL', points: [[0, -0.18, 0.12], [0, -0.18, -0.12]], floor: 0.05 },
    ],
    // Khi đi thì nhấc búa lên, búa nặng nên tay phải gần như không vung.
    hum: (clip, t): Record<string, readonly number[]> => (clip === 'run'
      ? { armR: [-0.05 - 0.1 * sin(t, 1, 0.3), 0, -0.06], foreR: [-0.55 - 0.08 * sin(t, 2, 0.1), 0, 0], handR: [0.1 + 0.07 * sin(t, 2, 0), 0, 0] }
      : {}),
  });
  Object.assign(a.o.lead!, { handR: -0.012, foreR: -0.008 });
  a.idle();
  a.stride('run', 0.56);

  // Búa nện: vung búa qua đầu, ngả cả người ra sau, rồi bổ xuống ngay trước mặt.
  const T = [0, 0.16, 0.36, 0.46, 0.55, 0.64, 0.7, 0.84, 1];
  const slam = (name: string, side: 1 | -1) => a.strike(name, 0.6, T, {
    $root: [0, a.go(-0.04 * side, -0.1, -0.02), a.go(-0.04 * side, -0.05, -0.14), a.go(-0.04 * side, -0.06, -0.17), a.go(0, -0.08, 0.08), a.go(0.02 * side, -0.3, 0.3), a.go(0.02 * side, -0.27, 0.3), a.go(0.02 * side, -0.28, 0.28), 0],
    hips: [0, [0.1, -0.12 * side, 0], [-0.1, -0.28 * side, 0], [-0.13, -0.32 * side, 0], [0.05, 0, 0], [0.26, 0.16 * side, 0], [0.22, 0.16 * side, 0], [0.24, 0.15 * side, 0], 0],
    spine: [0, [0.24, 0, 0], [-0.08, -0.14 * side, 0], [-0.13, -0.16 * side, 0], [0.12, 0, 0], [0.45, 0.1 * side, 0], [0.4, 0.1 * side, 0], [0.42, 0.1 * side, 0], 0],
    chest: [0, [0.12, 0, 0], [-0.2, -0.24 * side, 0.05 * side], [-0.26, -0.28 * side, 0.06 * side], [0.05, 0, 0], [0.34, 0.2 * side, 0], [0.28, 0.2 * side, 0], [0.32, 0.18 * side, 0], 0],
    neck: [0, null, [0.1, 0.15 * side, 0], [0.12, 0.18 * side, 0], null, [-0.2, -0.1 * side, 0], null, [-0.18, 0, 0], 0], head: [0, [-0.1, 0, 0], [0.1, 0.25 * side, 0], [0.12, 0.28 * side, 0], [-0.1, 0, 0], [-0.45, -0.15 * side, 0], [-0.3, -0.15 * side, 0], [-0.4, 0, 0], 0],
    shoulderR: [0, null, [0, 0.1, -0.25], [0, 0.12, -0.3], null, [0, -0.2, 0.05], null, null, 0],
    armR: side > 0
      ? [0, [0.1, 0, -0.3], [-2.4, 0, -0.35], [-2.65, 0, -0.32], [-2.35, 0, -0.1], [-1.15, 0, 0.1], [-1.2, 0, 0.1], [-1.15, 0, 0.1], 0]
      : [0, [-0.4, 0, 0.1], [-2.3, 0, 0.3], [-2.55, 0, 0.36], [-2.3, 0, 0.2], [-1.15, 0, 0.1], [-1.2, 0, 0.1], [-1.15, 0, 0.1], 0],
    foreR: [0, [-0.6, 0, 0], [-0.85, 0, 0], [-0.95, 0, 0], [-0.75, 0, 0], [-0.08, 0, 0], [-0.14, 0, 0], [-0.1, 0, 0], 0], handR: [0, [1.1, 0, 0], [1.5, 0, 0], [1.6, 0, 0], [1.35, 0, 0], [0.75, 0, 0], [0.72, 0, 0], [0.75, 0, 0], 0],
    shoulderL: [0, null, [0, -0.1, 0.1], null, null, [0, 0.2, 0.1], null, null, 0], armL: [0, [-0.5, 0, 0.3], [-1.35, 0, 0.3], [-1.45, 0, 0.3], [-0.9, 0, 0.35], [0.55, 0, 0.65], [0.5, 0, 0.7], [0.5, 0, 0.6], 0], foreL: [0, null, [-0.5, 0, 0], [-0.45, 0, 0], null, [-0.55, 0, 0], null, [-0.5, 0, 0], 0],
    footL: [a.toe('L'), null, a.toe('L', 0, 0.05, 0.05), a.toe('L', 0, 0.12, 0.12), a.toe('L', 0, 0.09, 0.32), a.toe('L', 0, 0, 0.36), null, a.toe('L', 0, 0, 0.36), a.toe('L')],
    footR: [a.toe('R'), null, null, a.toe('R'), a.toe('R', 0, 0, 0, 0.25), a.toe('R', 0, 0, 0, 0.55), null, a.toe('R', 0, 0, 0, 0.5), a.toe('R')],
  }, 0.8);
  slam('atk1', 1);
  slam('atk2', -1);
  // Sóng đồng: kéo búa ra sau sườn phải, rồi quét sát đất hất đồng nóng về phía trước.
  a.strike('atk3', 0.8, T, {
    $root: [0, a.go(-0.02, -0.08, 0), a.go(-0.08, -0.17, -0.12), a.go(-0.09, -0.19, -0.14), a.go(0, -0.22, 0.06), a.go(0.07, -0.18, 0.22), a.go(0.07, -0.16, 0.22), a.go(0.06, -0.15, 0.2), 0],
    hips: [0, [0.08, -0.2, 0], [0.12, -0.5, 0], [0.12, -0.56, 0], [0.16, -0.1, 0], [0.1, 0.35, 0], [0.08, 0.38, 0], [0.08, 0.34, 0], 0], spine: [0, null, [0.26, -0.25, 0], [0.26, -0.28, 0], [0.32, 0, 0], [0.16, 0.22, 0], null, [0.16, 0.2, 0], 0], chest: [0, null, [0.14, -0.4, 0.06], [0.14, -0.45, 0.06], [0.15, 0, 0], [0.02, 0.4, -0.05], [0, 0.45, -0.05], [0.02, 0.4, -0.05], 0],
    neck: [0, null, [-0.1, 0.4, 0], [-0.1, 0.44, 0], [-0.15, 0.1, 0], [-0.1, -0.25, 0], null, null, 0], head: [0, null, [-0.2, 0.6, 0], [-0.2, 0.64, 0], [-0.25, 0.1, 0], [-0.1, -0.4, 0], null, null, 0],
    shoulderR: [0, null, [0, 0.25, 0], [0, 0.3, 0], null, [0, -0.35, 0], null, null, 0], armR: [0, [0, 0, -0.35], [0.45, 0, -0.6], [0.55, 0, -0.65], [-0.5, 0, -0.45], [-1.35, 0, 0.05], [-1.5, 0, 0.15], [-1.35, 0, 0.1], 0], foreR: [0, null, [-0.45, 0, 0], [-0.5, 0, 0], [-0.2, 0, 0], [-0.15, 0, 0], [-0.3, 0, 0], [-0.25, 0, 0], 0], handR: [0, [0.9, 0, 0], [0.3, 0, 0], [0.25, 0, 0], [0.75, 0, 0], [0.95, 0, 0], [0.8, 0, 0], [0.95, 0, 0], 0],
    armL: [0, null, [-0.95, 0.1, 0.2], [-1.0, 0.1, 0.2], null, [0.45, 0, 0.75], [0.5, 0, 0.8], [0.4, 0, 0.7], 0], foreL: [0, null, [-0.8, 0, 0], null, null, [-0.45, 0, 0], null, null, 0],
    footL: [a.toe('L'), null, a.toe('L', 0, 0.04, 0.05), a.toe('L', 0, 0.07, 0.1), a.toe('L', 0.02, 0.05, 0.24), a.toe('L', 0.03, 0, 0.28), null, a.toe('L', 0.03, 0, 0.28), a.toe('L')],
    footR: [a.toe('R'), null, a.toe('R'), null, a.toe('R', 0, 0, 0, 0.2), a.toe('R', 0, 0, 0, 0.5), null, a.toe('R', 0, 0, 0, 0.45), a.toe('R')],
  }, 0.8);
  // Hai tiếng gõ báo trước đòn: nhấc búa dộng xuống đất hai lần, tiếng sau mạnh hơn.
  const lift = (k: number) => [-0.55 - 0.25 * k, 0, -0.15];
  a.strike('knock', 1.2, [0, 0.18, 0.33, 0.44, 0.56, 0.67, 1], {
    $root: [0, a.go(0, -0.03, -0.02), a.go(0, -0.09, 0.02), a.go(0, -0.04, -0.01), a.go(0, -0.03, -0.03), a.go(0, -0.11, 0.03), 0], hips: [0, [-0.02, -0.06, 0], [0.06, 0, 0], null, [-0.04, -0.08, 0], [0.08, 0, 0], 0], spine: [0, [0, 0, 0], [0.24, 0, 0], [0.1, 0, 0], [-0.04, 0, 0], [0.28, 0, 0], 0], chest: [0, [-0.06, 0, 0], [0.08, 0, 0], null, [-0.1, 0, 0], [0.1, 0, 0], 0],
    head: [0, [0.05, 0, 0], [-0.12, 0, 0], null, [0.08, 0, 0], [-0.2, 0, 0], 0], shoulderR: [0, [0, 0, -0.12], [0, 0, 0], null, [0, 0, -0.18], [0, 0, 0], 0], armR: [0, lift(0.6), [-0.2, 0, -0.18], lift(0.5), lift(1), [-0.16, 0, -0.18], 0], foreR: [0, [-0.6, 0, 0], [-0.35, 0, 0], [-0.55, 0, 0], [-0.8, 0, 0], [-0.3, 0, 0], 0], handR: [0, [1.2, 0, 0], [1.2, 0, 0], [1.2, 0, 0], [1.25, 0, 0], [1.15, 0, 0], 0],
    armL: [0, [-0.3, 0, 0.3], [-0.05, 0, 0.35], null, [-0.35, 0, 0.35], [0, 0, 0.4], 0],
    footL: [a.toe('L')], footR: [a.toe('R')],
  }, 0.5);

  a.hit();
  // Chống búa mà gượng.
  a.stun({ armR: [[-0.1, 0, -0.1]], foreR: [[0.05, 0, 0]], handR: [[0.05, 0, 0]] });
  a.kneel({ armR: [[-0.75, 0, -0.1]], foreR: [[-0.35, 0, 0]], handR: [[0.6, 0, 0]] });
  a.phase({ $root: [0, a.go(0, -0.1, 0), a.go(0, -0.14, -0.02), null, a.go(0, -0.05, 0.02), a.go(0, -0.055, 0.02), null, 0], handR: [0, [-0.2, 0, 0], [-0.25, 0, 0], null, [-0.7, 0, 0], [-0.75, 0, 0], null, 0] }, 0.8);
  a.die({ handR: [0, null, null, [0.1, 0, 0], null, [0.35, 0, 0], null, [0.35, 0, 0]] }, 0.75);
}
