/** Động tác của An. Mỗi động tác ghi mốc cho từng bộ phận: hông đi trước, rồi ngực, vai, tay, dùi. */
import * as THREE from 'three';
import { gait, legPose, lift, pitchDown, pitchUp, solveLeg, swing } from '../../src/render/leg.ts';
import { FOOT, HUMAN } from './human.ts';
import { sin, type Pose, type Puppet, type V3 } from './rig.ts';

export const AN_BASE: Pose = { armR: [-0.35, 0, -0.18], foreR: [-1.0, 0, 0], handR: [-0.45, 0, 0], armL: [0, 0, 0.12], foreL: [-0.2, 0, 0], legL: [-0.03, 0, 0.03], legR: [0.02, 0, -0.03] };

const SIZE = { thigh: HUMAN.hip * 0.48, shin: HUMAN.hip * 0.52 - FOOT.ankle, ankle: FOOT.ankle, toe: FOOT.toe };
/** Tâm cán dùi so với cổ tay phải. */
const GRIP = 0.068;
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const quat = (r: number[]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
const euler = (q: THREE.Quaternion): V3 => {
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return [e.x, e.y, e.z];
};

/**
 * Mốc của từng bộ phận. Xương thì ghi góc. `L`, `R` là mũi giày [ngang, cao, trước, chúc mũi, xoay].
 * `dui` là tay phải cầm dùi, so với ngực: [ngang, cao, trước của cổ tay, hướng dùi xoay ngang, hướng dùi chúc lên].
 * `hai` từ 0 tới 1: tay trái rời ra hay nắm chung cán dùi.
 */
type Track = [t: number, value: number[]][];
type Score = Record<string, Track>;

/** Đường cong qua các mốc, không vọt quá mốc và không khựng ở mốc giữa. */
function curve(k: Track, t: number): number[] {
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

/** Bộ phận nào đi trước bao nhiêu (phần của động tác). Tay cầm dùi tới sau cùng. */
const LEAD: Record<string, number> = { $root: 0.05, hips: 0.075, spine: 0.055, chest: 0.035, neck: 0.03, head: 0.03, L: 0.02, R: 0.02 };

const REST: Record<string, V3> = { hips: [0, 0.86, 0], spine: [0, 0.06, 0], chest: [0, 0.25, 0], shoulderL: [0.06, 0.2, 0], shoulderR: [-0.06, 0.2, 0], armL: [0.17, 0.01, 0], armR: [-0.17, 0.01, 0] };
const [UPPER, FORE] = [HUMAN.arm, HUMAN.fore];

/** Đưa cổ tay tới `wrist` (so với ngực), khuỷu hướng về `elbow`. */
function reach(side: 'L' | 'R', shoulder: THREE.Quaternion, wrist: THREE.Vector3, elbow: THREE.Vector3) {
  const o = v3(REST[`arm${side}`]!).applyQuaternion(shoulder).add(v3(REST[`shoulder${side}`]!));
  const d = wrist.clone().sub(o);
  const D = THREE.MathUtils.clamp(d.length(), 0.12, (UPPER + FORE) * 0.985);
  d.normalize();
  const pole = elbow.clone().addScaledVector(d, -elbow.dot(d)).normalize();
  const a = Math.acos((UPPER ** 2 + D * D - FORE ** 2) / (2 * UPPER * D));
  const bend = Math.PI - Math.acos(THREE.MathUtils.clamp((UPPER ** 2 + FORE ** 2 - D * D) / (2 * UPPER * FORE), -1, 1));
  const Y = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(pole, Math.sin(a)).negate();
  const Z = pole.clone().negate().addScaledVector(Y, pole.dot(Y)).normalize();
  const arm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z));
  const fore = quat([-bend, 0, 0]);
  return { arm: shoulder.clone().invert().multiply(arm), fore, to: arm.clone().multiply(fore) };
}
const aim = (yaw: number, up: number) => new THREE.Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up));
/** Bàn tay phải nắm cán dùi hướng về `dir`, cổ tay bẻ ít nhất. */
function grip(fore: THREE.Quaternion, dir: THREE.Vector3) {
  // Mốc nằm giữa trục cẳng tay và mặt gập của khuỷu: dùi quét ngang qua trước mặt mà cổ tay không phải xoay tròn.
  const y = new THREE.Vector3(0, 0.8, 1).applyQuaternion(fore);
  y.addScaledVector(dir, -y.dot(dir)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(dir), y, dir));
}
/** Xương đòn đi theo cổ tay: tay đưa ra trước thì vai đẩy ra trước, tay giơ cao thì vai nhô lên. */
const clavicle = (side: 'L' | 'R', wrist: THREE.Vector3) => {
  const s = side === 'L' ? 1 : -1;
  const out = THREE.MathUtils.clamp((wrist.z - 0.05) * 0.5, -0.3, 0.3);
  const up = THREE.MathUtils.clamp((wrist.y - 0.12) * 0.5, -0.05, 0.4);
  return quat([0, -s * out, s * up]);
};

/** Cổ tay ở đâu so với ngực khi tay để theo góc `arm`, `fore` (vai chưa nhúc nhích). */
function wristOf(side: 'L' | 'R', arm: number[], fore: number[]) {
  const a = quat(arm);
  return v3([0, -FORE, 0]).applyQuaternion(quat(fore)).add(v3([0, -UPPER, 0])).applyQuaternion(a).add(v3(REST[`arm${side}`]!)).add(v3(REST[`shoulder${side}`]!));
}

const BASE_DUI = (() => {
  const h = wristOf('R', AN_BASE['armR']!, AN_BASE['foreR']!);
  const d = v3([0, 0, 1]).applyQuaternion(quat(AN_BASE['armR']!).multiply(quat(AN_BASE['foreR']!)).multiply(quat(AN_BASE['handR']!)));
  return [h.x, h.y, h.z, Math.atan2(d.x, d.z), Math.asin(d.y)];
})();
/** Hướng khuỷu phải lúc vác dùi. */
const ELBOW = v3([0, 0, -1]).applyQuaternion(quat(AN_BASE['armR']!)).toArray() as number[];
/** Chỗ đặt mũi giày lúc đứng, khớp với dáng đứng đã duyệt. */
export const STAND = { L: [0.126, 0, 0.158, 0, 0.05], R: [-0.126, 0, 0.118, 0, -0.05] };
const DEFAULT: Record<string, number[]> = { ...AN_BASE, dui: BASE_DUI, L: STAND.L, R: STAND.R, hai: [0], khuyu: ELBOW };
const TORSO = ['hips', 'spine', 'chest', 'neck', 'head'];

/** Đầu dùi cách tay cầm bao xa, và thấp nhất cách đất bao nhiêu (nửa bề dày của đầu dùi). */
const [REACH, LOW] = [0.98, 0.13];
/** Dùi bổ tới đất thì dừng ở đó: ngửa dùi lên vừa đủ để đầu dùi không chìm. */
function above(out: Pose, x: number, y: number, z: number, yaw: number, up: number) {
  const h = quat(out['hips']!);
  const s = h.clone().multiply(quat(out['spine']!));
  const c = s.clone().multiply(quat(out['chest']!));
  const o = v3(REST['hips']!).add(v3(out['$root']!)).add(v3(REST['spine']!).applyQuaternion(h)).add(v3(REST['chest']!).applyQuaternion(s));
  const high = (u: number) => v3([x, y, z]).addScaledVector(aim(yaw, u), REACH).applyQuaternion(c).add(o).y;
  if (high(up) >= LOW) return up;
  let [lo, hi] = [up, up + 1.6];
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2;
    if (high(m) < LOW) lo = m;
    else hi = m;
  }
  return hi;
}

function pose(s: Score, t: number, lag: number): Pose {
  // Nhịp lệch chỉ có ở giữa động tác, đầu và cuối thì mọi bộ phận gặp nhau.
  const w = lag * THREE.MathUtils.smoothstep(t, 0, 0.12) * (1 - THREE.MathUtils.smoothstep(t, 0.8, 1));
  const get = (n: string) => (s[n] ? curve(s[n], t + (LEAD[n] ?? 0) * w) : (DEFAULT[n] ?? [0, 0, 0]));
  const out: Pose = {};
  for (const n of [...TORSO, '$root', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR']) out[n] = get(n).slice(0, 3) as V3;

  // Tay phải.
  if (s['dui']) {
    const [x, y, z, yaw, want] = get('dui') as [number, number, number, number, number];
    const up = above(out, x, y, z, yaw, want);
    const wrist = v3([x, y, z]);
    const sh = clavicle('R', wrist);
    const r = reach('R', sh, wrist, v3(get('khuyu')));
    const hand = grip(r.to, aim(yaw, up));
    out['shoulderR'] = euler(sh);
    out['armR'] = euler(r.arm);
    out['foreR'] = euler(r.fore);
    out['handR'] = euler(r.to.clone().invert().multiply(hand));
    const k = get('hai')[0]!;
    if (k > 0) {
      // Tay trái nắm cán phía sau tay phải.
      const at = wrist.clone().add(v3([0, -GRIP, 0]).applyQuaternion(hand)).addScaledVector(aim(yaw, up), 0.13).add(v3([0, GRIP, 0]).applyQuaternion(hand));
      // Trộn theo chỗ của cổ tay và khuỷu, không trộn góc, nên tay không bao giờ lật.
      const loose = quat(out['armL']!);
      const wristL = wristOf('L', out['armL']!, out['foreL']!).lerp(at, k);
      const elbow = v3([0, 0, -1]).applyQuaternion(loose).lerp(v3([0.9, -0.45, 0.1]).normalize(), k);
      const sl = clavicle('L', wristL);
      const l = reach('L', sl, wristL, elbow);
      const palm = l.to.clone().multiply(quat(out['handL']!)).slerp(grip(l.to, aim(yaw, up)), k);
      out['shoulderL'] = euler(sl);
      out['armL'] = euler(l.arm);
      out['foreL'] = euler(l.fore);
      out['handL'] = euler(l.to.clone().invert().multiply(palm));
    }
  }
  if (!out['shoulderL']) {
    const sl = clavicle('L', wristOf('L', out['armL']!, out['foreL']!));
    out['shoulderL'] = euler(sl);
    out['armL'] = euler(sl.clone().invert().multiply(quat(out['armL']!)));
  }

  // Chân: đặt mũi giày đúng chỗ rồi tính ngược.
  const hips = quat(out['hips']!);
  const root = v3(REST['hips']!).add(v3(out['$root']!));
  for (const [n, x] of [['L', 1], ['R', -1]] as const) {
    const [fx, fy, fz, pitch, yaw] = get(n) as [number, number, number, number, number];
    const o = legPose();
    solveLeg(v3([HUMAN.hipW * x, 0, 0]).applyQuaternion(hips).add(root), hips, v3([fx, fy, fz]), yaw, pitch, SIZE, o);
    out[`leg${n}`] = euler(o.leg);
    out[`shin${n}`] = euler(o.shin);
    out[`foot${n}`] = euler(o.foot);
  }
  return out;
}

/** Động tác ngắn: chỉ thu về một phần, lúc chạy sẽ nối nốt vào động tác sau nên tay không phải giật về. */
const unfinished = (s: Score, part: number): Score => Object.fromEntries(Object.entries(s).map(([n, k]) => {
  if (n === 'L' || n === 'R' || k.length < 2) return [n, k];
  const [was, last] = [k[k.length - 2]![1], k[k.length - 1]!];
  return [n, [...k.slice(0, -1), [last[0], last[1].map((x, i) => was[i]! + (x - was[i]!) * part)]]];
}));

/** Đi và chạy thẳng tới. Đầu vòng là lúc chân trái chạm đất. */
function stepping(speed: number, o: { lean: number; low: number; bob: number; twist: number; push: number; high: number; arm: number }): (t: number) => Pose {
  const g = gait(speed, 1);
  const foot = (ph: number, side: number): number[] => {
    const f = ph - Math.floor(ph);
    const x = side * 0.075;
    if (f < g.duty) {
      const s = f / g.duty;
      return [x, 0, g.step * (0.5 - s) + 0.05, pitchDown(s, 1, o.push), 0];
    }
    const u = (f - g.duty) / (1 - g.duty);
    const back = -speed * g.cycle * (1 - g.duty) * 0.3;
    return [x, lift(u, o.high), swing(u, -g.step / 2 + 0.05, g.step / 2 + 0.05, back), pitchUp(u, o.push, 1, o.push), 0];
  };
  return (t) => {
    // `c` là 1 khi chân trái ở trước nhất.
    const mid = g.duty / 2;
    const c = Math.cos((t - 0.02) * Math.PI * 2);
    const late = Math.cos((t - 0.07) * Math.PI * 2);
    const sway = Math.sin(((t - mid) * 1 + 0.25) * Math.PI * 2);
    const y = -o.low - o.bob * Math.cos((t - mid) * Math.PI * 4);
    const p = pose({
      hips: [[0, [o.lean * 0.35, -o.twist * c, -0.05 * sway * (o.bob / 0.03)]]],
      spine: [[0, [o.lean * 0.4, o.twist * 0.8 * c, 0.04 * sway]]],
      chest: [[0, [o.lean * 0.35 + 0.03 * Math.cos((t - mid - 0.06) * Math.PI * 4), o.twist * 1.1 * late, 0]]],
      neck: [[0, [-o.lean * 0.45, -o.twist * 0.45 * late, 0]]],
      head: [[0, [-o.lean * 0.45 - 0.03 * Math.cos((t - mid - 0.1) * Math.PI * 4), -o.twist * 0.45 * late, 0]]],
      armL: [[0, [0.25 + o.arm * late, 0, 0.16]]],
      foreL: [[0, [-1.05 + 0.35 * o.arm * late, 0, 0]]],
      handL: [[0, [-0.15, 0, -0.1]]],
      // Tay phải vác dùi bên vai, chỉ đưa nhẹ theo nhịp.
      dui: [[0, [BASE_DUI[0]!, BASE_DUI[1]! + 0.02 * Math.cos((t - mid - 0.1) * Math.PI * 4), BASE_DUI[2]! + 0.09 * o.arm * late, BASE_DUI[3]!, BASE_DUI[4]! - 0.12 + 0.07 * Math.cos((t - mid - 0.14) * Math.PI * 4)]]],
      $root: [[0, [0.012 * sway, y, 0]]],
      L: [[0, foot(t, 1)]],
      R: [[0, foot(t + 0.5, -1)]],
    }, t, 0);
    return p;
  };
}

export function anClips(p: Puppet) {
  const B = BASE_DUI;
  const add = (name: string, dur: number, s: Score, part = 1) => {
    const score = unfinished(s, part);
    p.clip(name, dur, (t) => pose(score, t, 1), 50);
  };

  p.clip('idle', 2.4, (t) => {
    const br = sin(t);
    return pose({
      hips: [[0, [0, 0.02 * sin(t, 1, 0.1), 0.012 * sin(t, 1, 0.3)]]],
      spine: [[0, [0.02 * br, 0, -0.01 * sin(t, 1, 0.3)]]],
      chest: [[0, [-0.025 * sin(t, 1, -0.06), -0.02 * sin(t, 1, 0.05), 0]]],
      neck: [[0, [0.012 * sin(t, 1, -0.12), 0, 0]]],
      head: [[0, [-0.012 * br, 0.05 * sin(t, 1, 0.3), 0]]],
      armL: [[0, [0.03 * sin(t, 1, -0.1), 0, 0.14 + 0.02 * sin(t, 1, -0.05)]]],
      foreL: [[0, [-0.24 + 0.04 * sin(t, 1, -0.2), 0, 0]]],
      dui: [[0, [B[0]!, B[1]! + 0.008 * sin(t, 1, -0.08), B[2]!, B[3]!, B[4]! + 0.025 * sin(t, 1, -0.2)]]],
      $root: [[0, [0.008 * sin(t, 1, 0.3), -0.012 - 0.008 * br, 0]]],
    }, t, 0);
  }, 20);
  p.clip('run', 0.56, stepping(6.2, { lean: 0.42, low: 0.055, bob: 0.03, twist: 0.2, push: 0.95, high: 0.2, arm: 0.75 }), 50);
  p.clip('walk', 1.0, stepping(1.4, { lean: 0.1, low: 0.03, bob: 0.014, twist: 0.09, push: 0.6, high: 0.05, arm: 0.38 }), 30);

  // Quét ngang phải sang trái. Kết thúc xoắn sang trái, đúng tư thế mở đầu của đòn 2.
  const cuoi1: Record<string, number[]> = { hips: [0.04, 0.38, 0], spine: [0.06, 0.24, 0], chest: [0.04, 0.42, 0.04], neck: [0, -0.4, 0], head: [0, -0.42, 0], dui: [0.05, 0.08, 0.3, 1.75, 0.25], khuyu: [-0.5, -0.8, 0.1], armL: [0.35, 0, 0.45], foreL: [-0.9, 0, 0], $root: [0, -0.075, 0.02], L: [0.13, 0, 0.36, 0, 0.12], R: [-0.13, 0, -0.06, 0.4, -0.25] };
  const cuoi2: Record<string, number[]> = { hips: [0.02, -0.4, 0], spine: [0.02, -0.22, 0], chest: [0, -0.4, -0.04], neck: [0, 0.38, 0], head: [0, 0.4, 0], dui: [-0.36, 0.2, 0.12, -1.7, 0.75], khuyu: [-0.6, -0.5, -0.6], armL: [-0.7, 0, 0.25], foreL: [-1.0, 0, 0], $root: [0, -0.07, 0.02], L: [0.13, 0, -0.06, 0.4, 0.25], R: [-0.13, 0, 0.36, 0, -0.12] };
  const from = (c: Record<string, number[]>, n: string): [number, number[]] => [0, c[n]!];
  const end = (c: Record<string, number[]>, n: string, t = 1): [number, number[]] => [t, c[n]!];
  add('atk1', 0.6, {
    hips: [[0, [0, -0.1, 0]], [0.17, [-0.02, -0.34, 0]], [0.385, [0.06, 0.12, 0]], [0.58, [0.06, 0.46, 0]], end(cuoi1, 'hips')],
    spine: [[0, [0, -0.06, 0]], [0.18, [-0.03, -0.2, 0]], [0.385, [0.1, 0.06, 0]], [0.58, [0.09, 0.3, 0]], end(cuoi1, 'spine')],
    chest: [[0, [0, -0.1, 0]], [0.19, [-0.04, -0.33, -0.05]], [0.385, [0.08, 0.08, 0]], [0.6, [0.06, 0.52, 0.05]], end(cuoi1, 'chest')],
    neck: [[0, [0, 0.1, 0]], [0.19, [0, 0.33, 0]], [0.385, [-0.06, -0.1, 0]], [0.6, [-0.04, -0.45, 0]], end(cuoi1, 'neck')],
    head: [[0, [0, 0.12, 0]], [0.19, [0, 0.36, 0]], [0.385, [-0.08, -0.12, 0]], [0.6, [-0.04, -0.48, 0]], end(cuoi1, 'head')],
    dui: [[0, [B[0]!, B[1]!, B[2]!, -1.2, 1.1]], [0.17, [-0.45, 0.1, 0.04, -1.75, 0.3]], [0.29, [-0.3, 0.1, 0.3, -1.05, 0.02]], [0.385, [-0.06, 0.06, 0.44, -0.1, -0.02]], [0.48, [0.1, 0.06, 0.4, 0.85, 0.02]], [0.62, [0.12, 0.08, 0.3, 1.75, 0.12]], end(cuoi1, 'dui')],
    khuyu: [[0, ELBOW], [0.17, [-0.5, -0.4, -0.75]], [0.385, [-0.7, -0.75, 0]], end(cuoi1, 'khuyu')],
    armL: [[0, [-0.2, 0, 0.2]], [0.18, [-1.05, 0, 0.1]], [0.385, [-0.1, 0, 0.5]], [0.6, [0.55, 0, 0.55]], end(cuoi1, 'armL')],
    foreL: [[0, [-0.6, 0, 0]], [0.18, [-1.15, 0, 0]], [0.385, [-1.0, 0, 0]], end(cuoi1, 'foreL')],
    $root: [[0, [0, -0.03, 0]], [0.17, [-0.02, -0.07, -0.04]], [0.385, [0, -0.1, 0.05]], [0.6, [0, -0.1, 0.05]], end(cuoi1, '$root')],
    L: [[0, STAND.L], [0.06, [0.126, 0.03, 0.18, 0.15, 0.05]], [0.2, [0.13, 0.09, 0.36, -0.1, 0.1]], [0.34, [0.13, 0, 0.42, 0, 0.12]], [0.7, [0.13, 0, 0.4, 0, 0.12]], end(cuoi1, 'L')],
    R: [[0, STAND.R], [0.2, [-0.13, 0, 0.0, 0.05, -0.3]], [0.4, [-0.13, 0, -0.08, 0.55, -0.15]], [0.7, [-0.13, 0, -0.08, 0.55, -0.2]], end(cuoi1, 'R')],
  });
  // Quét ngược lại, trái sang phải, hất nhẹ lên để lấy đà cho đòn bổ.
  add('atk2', 0.6, {
    hips: [from(cuoi1, 'hips'), [0.13, [0.02, 0.46, 0]], [0.368, [0.05, -0.1, 0]], [0.56, [0.05, -0.48, 0]], end(cuoi2, 'hips')],
    spine: [from(cuoi1, 'spine'), [0.14, [0.04, 0.32, 0]], [0.368, [0.08, -0.05, 0]], [0.56, [0.05, -0.28, 0]], end(cuoi2, 'spine')],
    chest: [from(cuoi1, 'chest'), [0.15, [0, 0.52, 0.05]], [0.368, [0.06, -0.06, 0]], [0.58, [0.02, -0.5, -0.05]], end(cuoi2, 'chest')],
    neck: [from(cuoi1, 'neck'), [0.15, [0, -0.48, 0]], [0.368, [-0.05, 0.08, 0]], [0.58, [-0.02, 0.45, 0]], end(cuoi2, 'neck')],
    head: [from(cuoi1, 'head'), [0.15, [0, -0.5, 0]], [0.368, [-0.06, 0.1, 0]], [0.58, [-0.02, 0.46, 0]], end(cuoi2, 'head')],
    dui: [from(cuoi1, 'dui'), [0.13, [0.1, 0.06, 0.29, 1.8, 0.1]], [0.27, [0.08, 0.04, 0.4, 1.1, -0.04]], [0.368, [-0.08, 0.05, 0.45, 0.1, 0]], [0.46, [-0.3, 0.1, 0.36, -0.9, 0.12]], [0.62, [-0.42, 0.17, 0.14, -1.7, 0.45]], end(cuoi2, 'dui')],
    khuyu: [from(cuoi1, 'khuyu'), [0.368, [-0.6, -0.8, 0.05]], [0.62, [-0.6, -0.55, -0.55]], end(cuoi2, 'khuyu')],
    armL: [from(cuoi1, 'armL'), [0.15, [0.5, 0, 0.55]], [0.368, [-0.2, 0, 0.45]], [0.6, [-0.9, 0, 0.15]], end(cuoi2, 'armL')],
    foreL: [from(cuoi1, 'foreL'), [0.368, [-0.9, 0, 0]], [0.6, [-1.15, 0, 0]], end(cuoi2, 'foreL')],
    $root: [from(cuoi1, '$root'), [0.14, [0.02, -0.08, -0.01]], [0.368, [0, -0.1, 0.06]], [0.6, [0, -0.095, 0.05]], end(cuoi2, '$root')],
    L: [from(cuoi1, 'L'), [0.2, [0.13, 0, 0.2, 0.05, 0.3]], [0.4, [0.13, 0, -0.04, 0.55, 0.15]], [0.7, [0.13, 0, -0.08, 0.55, 0.2]], end(cuoi2, 'L')],
    R: [from(cuoi1, 'R'), [0.08, [-0.13, 0.05, 0.0, 0.5, -0.2]], [0.2, [-0.13, 0.09, 0.3, 0.05, -0.12]], [0.34, [-0.13, 0, 0.42, 0, -0.12]], [0.7, [-0.13, 0, 0.4, 0, -0.12]], end(cuoi2, 'R')],
  });
  // Bổ hai tay từ trên xuống.
  add('atk3', 0.8, {
    hips: [from(cuoi2, 'hips'), [0.18, [-0.12, -0.2, 0]], [0.385, [0.3, 0.05, 0]], [0.52, [0.36, 0.08, 0]], [0.75, [0.28, 0.06, 0]], [1, [0.03, 0, 0]]],
    spine: [from(cuoi2, 'spine'), [0.2, [-0.24, -0.08, 0]], [0.385, [0.28, 0.02, 0]], [0.52, [0.42, 0.02, 0]], [0.75, [0.36, 0.02, 0]], [1, [0.03, 0, 0]]],
    chest: [from(cuoi2, 'chest'), [0.21, [-0.28, -0.05, 0]], [0.385, [0.2, 0, 0]], [0.52, [0.34, 0, 0]], [0.75, [0.28, 0, 0]], [1, [0.02, 0, 0]]],
    neck: [from(cuoi2, 'neck'), [0.21, [0.15, 0.1, 0]], [0.385, [-0.2, 0, 0]], [0.55, [-0.32, 0, 0]], [0.75, [-0.28, 0, 0]], [1, [0, 0, 0]]],
    head: [from(cuoi2, 'head'), [0.21, [0.18, 0.12, 0]], [0.385, [-0.25, 0, 0]], [0.55, [-0.4, 0, 0]], [0.75, [-0.34, 0, 0]], [1, [0, 0, 0]]],
    dui: [from(cuoi2, 'dui'), [0.12, [-0.34, 0.42, 0.2, -1.1, 1.15]], [0.2, [-0.12, 0.56, 0.08, -0.2, 1.75]], [0.29, [-0.08, 0.5, 0.26, -0.05, 1.05]], [0.385, [-0.06, 0.16, 0.44, 0, 0.0]], [0.47, [-0.05, -0.02, 0.4, 0, -0.32]], [0.75, [-0.05, -0.01, 0.4, 0, -0.28]], [1, [B[0]!, B[1]!, B[2]!, -0.35, 1.25]]],
    khuyu: [from(cuoi2, 'khuyu'), [0.2, [-0.8, 0.1, 0.4]], [0.385, [-0.8, -0.5, 0]], [0.75, [-0.8, -0.5, 0]], [1, ELBOW]],
    hai: [[0, [0]], [0.23, [1]], [0.72, [1]], [0.92, [0]], [1, [0]]],
    armL: [from(cuoi2, 'armL'), [0.2, [-1.8, 0, 0.1]], [0.75, [-0.8, 0, 0.1]], [1, [-0.05, 0, 0.16]]],
    foreL: [from(cuoi2, 'foreL'), [0.75, [-0.9, 0, 0]], [1, [-0.4, 0, 0]]],
    $root: [from(cuoi2, '$root'), [0.18, [0, 0.0, -0.02]], [0.385, [0, -0.17, 0.12]], [0.5, [0, -0.22, 0.14]], [0.75, [0, -0.2, 0.13]], [1, [0, -0.03, 0]]],
    L: [from(cuoi2, 'L'), [0.1, [0.13, 0.07, 0.05, 0.4, 0.1]], [0.22, [0.13, 0.15, 0.4, 0, 0.05]], [0.37, [0.14, 0, 0.6, 0, 0.08]], [0.8, [0.14, 0, 0.58, 0, 0.08]], [0.9, [0.13, 0.04, 0.38, 0.1, 0.05]], [1, STAND.L]],
    R: [from(cuoi2, 'R'), [0.2, [-0.13, 0, 0.16, 0.05, -0.15]], [0.4, [-0.13, 0, -0.1, 0.7, -0.12]], [0.75, [-0.13, 0, -0.1, 0.65, -0.12]], [1, STAND.R]],
  });
  // Lướt: thân đổ tới trước, thấp, hai chân đạp rồi thu về.
  add('dodge', 0.38, {
    hips: [[0, [0.2, 0, 0]], [0.25, [0.62, 0.18, 0]], [0.7, [0.5, 0.14, 0]], [1, [0.12, 0, 0]]],
    spine: [[0, [0.15, 0, 0]], [0.25, [0.36, -0.08, 0]], [0.7, [0.34, -0.06, 0]], [1, [0.08, 0, 0]]],
    chest: [[0, [0.05, 0, 0]], [0.3, [0.22, -0.12, 0]], [0.7, [0.2, -0.1, 0]], [1, [0.03, 0, 0]]],
    neck: [[0, [-0.1, 0, 0]], [0.3, [-0.5, 0, 0]], [0.7, [-0.45, 0, 0]], [1, [-0.05, 0, 0]]],
    head: [[0, [-0.1, 0, 0]], [0.3, [-0.42, 0, 0]], [0.7, [-0.36, 0, 0]], [1, [-0.05, 0, 0]]],
    armL: [[0, [-0.4, 0, 0.2]], [0.35, [0.95, 0, 0.42]], [0.75, [0.8, 0, 0.36]], [1, [0.1, 0, 0.16]]],
    foreL: [[0, [-0.8, 0, 0]], [0.35, [-0.35, 0, 0]], [0.75, [-0.5, 0, 0]], [1, [-0.4, 0, 0]]],
    dui: [[0, B], [0.35, [-0.36, -0.1, -0.12, -2.75, 0.1]], [0.72, [-0.36, -0.08, -0.08, -2.7, 0.25]], [1, [-0.3, B[1]!, B[2]! * 0.8, -1.9, 1.1]]],
    $root: [[0, [0, -0.08, 0]], [0.28, [0, -0.25, 0.06]], [0.7, [0, -0.22, 0.05]], [1, [0, -0.06, 0]]],
    L: [[0, [0.1, 0.03, 0.2, 0, 0]], [0.3, [0.1, 0.06, 0.56, -0.1, 0]], [0.72, [0.1, 0.03, 0.5, -0.05, 0]], [1, [0.12, 0, 0.2, 0, 0.05]]],
    R: [[0, [-0.1, 0, 0, 0.5, 0]], [0.3, [-0.11, 0.07, -0.55, 1.1, 0]], [0.72, [-0.11, 0.08, -0.42, 0.95, 0]], [1, [-0.12, 0, 0.08, 0.15, -0.05]]],
  });
  // Nhịp Lửa: lao lên, xoay dùi qua đầu rồi nện xuống.
  add('q', 0.58, {
    hips: [[0, [0.1, 0, 0]], [0.12, [0.22, -0.15, 0]], [0.34, [-0.05, -0.1, 0]], [0.517, [0.34, 0.05, 0]], [0.64, [0.4, 0.05, 0]], [0.82, [0.32, 0.04, 0]], [1, [0.03, 0, 0]]],
    spine: [[0, [0.08, 0, 0]], [0.12, [0.2, -0.08, 0]], [0.36, [-0.26, -0.05, 0]], [0.517, [0.3, 0, 0]], [0.64, [0.46, 0, 0]], [0.82, [0.38, 0, 0]], [1, [0.03, 0, 0]]],
    chest: [[0, [0.04, 0, 0]], [0.12, [0.12, -0.1, 0]], [0.37, [-0.3, 0, 0]], [0.517, [0.2, 0, 0]], [0.65, [0.36, 0, 0]], [0.82, [0.3, 0, 0]], [1, [0.02, 0, 0]]],
    neck: [[0, [-0.05, 0, 0]], [0.36, [0.12, 0, 0]], [0.517, [-0.2, 0, 0]], [0.65, [-0.34, 0, 0]], [0.82, [-0.28, 0, 0]], [1, [0, 0, 0]]],
    head: [[0, [-0.05, 0, 0]], [0.36, [0.14, 0, 0]], [0.517, [-0.24, 0, 0]], [0.65, [-0.42, 0, 0]], [0.82, [-0.34, 0, 0]], [1, [0, 0, 0]]],
    dui: [[0, B], [0.13, [-0.42, 0.06, 0.12, -1.4, 0.95]], [0.21, [-0.42, 0.32, 0.22, -1.0, 1.2]], [0.29, [-0.22, 0.52, 0.14, -0.4, 1.55]], [0.37, [-0.1, 0.57, 0.08, -0.1, 1.85]], [0.44, [-0.08, 0.5, 0.26, 0, 1.0]], [0.517, [-0.06, 0.16, 0.44, 0, 0]], [0.6, [-0.05, -0.02, 0.4, 0, -0.34]], [0.82, [-0.05, -0.01, 0.4, 0, -0.3]], [1, [B[0]!, B[1]!, B[2]!, -0.35, 1.3]]],
    khuyu: [[0, ELBOW], [0.34, [-0.8, 0.1, 0.4]], [0.517, [-0.8, -0.5, 0]], [0.82, [-0.8, -0.5, 0]], [1, ELBOW]],
    hai: [[0, [0]], [0.04, [0]], [0.34, [1]], [0.8, [1]], [0.95, [0]], [1, [0]]],
    armL: [[0, [0, 0, 0.2]], [0.14, [-0.5, 0, 0.35]], [0.32, [-1.9, 0, 0.1]], [0.82, [-0.8, 0, 0.1]], [1, [-0.05, 0, 0.16]]],
    foreL: [[0, [-0.4, 0, 0]], [0.14, [-0.7, 0, 0]], [0.82, [-0.9, 0, 0]], [1, [-0.4, 0, 0]]],
    $root: [[0, [0, -0.06, 0]], [0.1, [0, -0.14, 0.02]], [0.32, [0, 0.32, 0.04]], [0.42, [0, 0.24, 0.06]], [0.517, [0, -0.18, 0.1]], [0.62, [0, -0.25, 0.12]], [0.82, [0, -0.21, 0.11]], [1, [0, -0.03, 0]]],
    L: [[0, STAND.L], [0.1, [0.12, 0.02, 0.24, 0.1, 0]], [0.32, [0.12, 0.62, 0.36, 0.25, 0]], [0.42, [0.13, 0.4, 0.5, 0, 0]], [0.517, [0.14, 0, 0.54, 0, 0.08]], [0.84, [0.14, 0, 0.52, 0, 0.08]], [0.92, [0.13, 0.04, 0.34, 0.1, 0.05]], [1, STAND.L]],
    R: [[0, STAND.R], [0.1, [-0.12, 0, -0.06, 0.6, 0]], [0.32, [-0.12, 0.5, -0.3, 1.3, 0]], [0.42, [-0.12, 0.3, -0.24, 1.0, 0]], [0.517, [-0.13, 0, -0.14, 0.75, -0.1]], [0.82, [-0.13, 0, -0.14, 0.7, -0.1]], [1, STAND.R]],
  });
  // Sóng Trống: co chân phải rồi dậm, hai tay mở ra.
  add('e', 0.6, {
    hips: [[0, [0, 0, 0]], [0.24, [-0.06, 0.12, 0.08]], [0.473, [0.2, -0.05, 0]], [0.6, [0.24, -0.06, 0]], [0.8, [0.18, -0.04, 0]], [1, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.25, [-0.16, 0.06, 0.04]], [0.473, [0.2, 0, 0]], [0.6, [0.3, 0, 0]], [0.8, [0.22, 0, 0]], [1, [0, 0, 0]]],
    chest: [[0, [0, 0, 0]], [0.27, [-0.2, 0, 0]], [0.473, [0.1, 0, 0]], [0.62, [0.22, 0, 0]], [0.8, [0.16, 0, 0]], [1, [0, 0, 0]]],
    neck: [[0, [0, 0, 0]], [0.27, [0.1, 0, 0]], [0.5, [-0.2, 0, 0]], [0.8, [-0.18, 0, 0]], [1, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.27, [0.12, 0, 0]], [0.5, [-0.25, 0, 0]], [0.8, [-0.2, 0, 0]], [1, [0, 0, 0]]],
    armL: [[0, [0, 0, 0.14]], [0.26, [-2.2, 0, 0.7]], [0.49, [-0.3, 0, 1.15]], [0.62, [0.2, 0, 1.0]], [0.8, [0.15, 0, 0.8]], [1, [0, 0, 0.14]]],
    foreL: [[0, [-0.24, 0, 0]], [0.26, [-0.7, 0, 0]], [0.49, [-0.15, 0, 0]], [0.8, [-0.3, 0, 0]], [1, [-0.24, 0, 0]]],
    dui: [[0, B], [0.24, [-0.42, 0.46, 0.1, -1.3, 1.15]], [0.36, [-0.5, 0.3, 0.1, -1.5, 0.75]], [0.49, [-0.5, 0.02, 0.06, -1.55, 0.2]], [0.62, [-0.46, -0.06, 0.02, -1.6, 0.12]], [0.8, [-0.44, -0.03, 0.02, -1.6, 0.3]], [1, B]],
    $root: [[0, [0, -0.02, 0]], [0.22, [0.05, 0.0, 0]], [0.473, [0, -0.16, 0.04]], [0.58, [0, -0.2, 0.05]], [0.8, [0, -0.16, 0.04]], [1, [0, -0.02, 0]]],
    L: [[0, STAND.L], [0.3, [0.13, 0, 0.12, 0, 0.15]], [0.5, [0.16, 0, 0.06, 0.1, 0.3]], [0.8, [0.16, 0, 0.06, 0.1, 0.3]], [0.9, [0.14, 0.03, 0.12, 0.1, 0.15]], [1, STAND.L]],
    R: [[0, STAND.R], [0.06, [-0.12, 0.03, 0.14, 0.3, 0]], [0.26, [-0.14, 0.42, 0.42, 0.15, -0.1]], [0.37, [-0.15, 0.3, 0.42, 0, -0.15]], [0.473, [-0.17, 0, 0.4, 0, -0.2]], [0.82, [-0.17, 0, 0.38, 0, -0.2]], [0.91, [-0.14, 0.03, 0.24, 0.1, -0.1]], [1, STAND.R]],
  }, 0.6);
  // Vòng Đồng: hạ tấn, đẩy lòng bàn tay trái ra trước.
  add('r', 0.5, {
    hips: [[0, [0, 0, 0]], [0.2, [0, 0.22, 0]], [0.5, [0.05, -0.2, 0]], [0.78, [0.04, -0.16, 0]], [1, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.2, [-0.04, 0.12, 0]], [0.5, [0.05, -0.12, 0]], [0.78, [0.04, -0.1, 0]], [1, [0, 0, 0]]],
    chest: [[0, [0, 0, 0]], [0.22, [-0.05, 0.28, 0]], [0.52, [0.04, -0.3, 0]], [0.8, [0.03, -0.24, 0]], [1, [0, 0, 0]]],
    neck: [[0, [0, 0, 0]], [0.22, [0, -0.25, 0]], [0.52, [0, 0.25, 0]], [0.8, [0, 0.2, 0]], [1, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.22, [0, -0.25, 0]], [0.52, [0, 0.28, 0]], [0.8, [0, 0.22, 0]], [1, [0, 0, 0]]],
    armL: [[0, [0, 0, 0.14]], [0.24, [-0.5, 0, 0.35]], [0.52, [-1.62, 0, 0.05]], [0.8, [-1.55, 0, 0.06]], [1, [0, 0, 0.14]]],
    foreL: [[0, [-0.24, 0, 0]], [0.24, [-1.9, 0, 0]], [0.54, [-0.12, 0, 0]], [0.8, [-0.2, 0, 0]], [1, [-0.24, 0, 0]]],
    handL: [[0, [0, 0, 0]], [0.3, [-0.5, 0, 0]], [0.56, [-1.2, 0, 0]], [0.8, [-1.1, 0, 0]], [1, [0, 0, 0]]],
    dui: [[0, B], [0.24, [-0.34, 0.0, 0.1, -0.9, 0.9]], [0.55, [-0.4, -0.02, -0.06, -1.7, 0.55]], [0.8, [-0.4, 0, -0.05, -1.7, 0.6]], [1, B]],
    $root: [[0, [0, -0.02, 0]], [0.2, [0, -0.05, -0.03]], [0.52, [0, -0.12, 0.05]], [0.8, [0, -0.1, 0.04]], [1, [0, -0.02, 0]]],
    L: [[0, STAND.L], [0.1, [0.13, 0.04, 0.2, 0.1, 0.05]], [0.26, [0.14, 0.05, 0.34, 0, 0.05]], [0.42, [0.14, 0, 0.42, 0, 0.05]], [0.8, [0.14, 0, 0.41, 0, 0.05]], [0.9, [0.13, 0.03, 0.28, 0.1, 0.05]], [1, STAND.L]],
    R: [[0, STAND.R], [0.45, [-0.15, 0, 0.02, 0.15, -0.35]], [0.8, [-0.15, 0, 0.02, 0.15, -0.35]], [1, STAND.R]],
  }, 0.4);
  // Chim Lạc Giáng: gọi lên trời rồi phất tay xuống.
  add('f', 0.8, {
    hips: [[0, [0, 0, 0]], [0.14, [0.05, 0.12, 0]], [0.38, [-0.1, -0.05, 0]], [0.66, [0.14, 0.12, 0]], [0.82, [0.1, 0.1, 0]], [1, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.14, [0.1, 0.06, 0]], [0.4, [-0.16, 0, 0]], [0.66, [0.16, 0.06, 0]], [0.82, [0.12, 0.05, 0]], [1, [0, 0, 0]]],
    chest: [[0, [0, 0, 0]], [0.15, [0.08, 0.08, 0]], [0.42, [-0.2, -0.1, 0]], [0.68, [0.12, 0.12, 0]], [0.84, [0.1, 0.1, 0]], [1, [0, 0, 0]]],
    neck: [[0, [0, 0, 0]], [0.15, [0.1, 0, 0]], [0.4, [-0.26, 0, 0]], [0.68, [-0.05, -0.1, 0]], [1, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.15, [0.12, 0, 0]], [0.42, [-0.38, 0, 0]], [0.68, [-0.08, -0.12, 0]], [1, [0, 0, 0]]],
    armL: [[0, [0, 0, 0.14]], [0.16, [0.3, 0, 0.25]], [0.4, [-2.95, 0, 0.12]], [0.52, [-3.0, 0, 0.12]], [0.7, [-1.3, 0, 0.1]], [0.84, [-1.15, 0, 0.1]], [1, [0, 0, 0.14]]],
    foreL: [[0, [-0.24, 0, 0]], [0.16, [-1.3, 0, 0]], [0.42, [-0.05, 0, 0]], [0.6, [-0.4, 0, 0]], [0.74, [-0.08, 0, 0]], [1, [-0.24, 0, 0]]],
    dui: [[0, B], [0.16, [-0.36, -0.02, 0.06, -1.2, 0.9]], [0.42, [-0.42, -0.02, -0.08, -1.8, 0.45]], [0.84, [-0.42, 0, -0.06, -1.8, 0.55]], [1, B]],
    $root: [[0, [0, -0.02, 0]], [0.14, [0, -0.09, 0]], [0.4, [0, -0.005, 0]], [0.68, [0, -0.1, 0.03]], [0.84, [0, -0.08, 0.02]], [1, [0, -0.02, 0]]],
    L: [[0, STAND.L], [0.5, STAND.L], [0.56, [0.13, 0.05, 0.24, 0.1, 0.05]], [0.66, [0.13, 0, 0.34, 0, 0.08]], [0.84, [0.13, 0, 0.34, 0, 0.08]], [0.92, [0.13, 0.03, 0.24, 0.1, 0.05]], [1, STAND.L]],
    R: [[0, STAND.R], [0.4, [-0.126, 0, 0.118, 0.15, -0.05]], [0.7, [-0.13, 0, 0.1, 0.25, -0.2]], [1, STAND.R]],
  }, 0.5);
  // Trúng đòn: ngực bật ra trước, đầu và tay văng theo sau, rồi gồng lại.
  add('hit', 0.3, {
    hips: [[0, [0, 0, 0]], [0.28, [-0.16, 0.14, 0]], [0.6, [0.06, 0.05, 0]], [1, [0, 0, 0]]],
    spine: [[0, [0, 0, 0]], [0.26, [-0.26, 0.12, 0]], [0.62, [0.1, 0.03, 0]], [1, [0, 0, 0]]],
    chest: [[0, [0, 0, 0]], [0.24, [-0.24, 0.12, 0.05]], [0.64, [0.1, 0, 0]], [1, [0, 0, 0]]],
    neck: [[0, [0, 0, 0]], [0.2, [0.12, 0, 0]], [0.45, [-0.25, 0.05, 0.08]], [0.75, [0.05, 0, 0]], [1, [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.2, [0.15, 0, 0]], [0.45, [-0.3, 0.05, 0.12]], [0.78, [0.06, 0, 0]], [1, [0, 0, 0]]],
    armL: [[0, [0, 0, 0.14]], [0.35, [-0.75, 0, 0.6]], [0.7, [-0.35, 0, 0.3]], [1, [0, 0, 0.14]]],
    foreL: [[0, [-0.24, 0, 0]], [0.35, [-0.7, 0, 0]], [0.7, [-0.8, 0, 0]], [1, [-0.24, 0, 0]]],
    dui: [[0, B], [0.35, [-0.42, 0.0, 0.16, -1.0, 0.75]], [0.7, [-0.36, -0.03, 0.12, -0.7, 0.95]], [1, B]],
    $root: [[0, [0, -0.02, 0]], [0.3, [0, -0.06, -0.09]], [0.65, [0, -0.09, -0.04]], [1, [0, -0.02, 0]]],
    L: [[0, STAND.L], [1, STAND.L]],
    R: [[0, STAND.R], [0.12, [-0.13, 0.04, 0.04, 0.3, -0.1]], [0.36, [-0.14, 0, -0.14, 0.15, -0.25]], [0.75, [-0.14, 0, -0.14, 0.15, -0.25]], [0.88, [-0.13, 0.03, 0, 0.2, -0.1]], [1, STAND.R]],
  });
}
