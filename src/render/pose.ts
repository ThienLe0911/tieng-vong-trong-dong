/** Tư thế của một bộ xương: đọc từ động tác ở thời điểm bất kỳ, và nối hai tư thế mà vẫn giữ đà. */
import * as THREE from 'three';

export interface Pose {
  q: Record<string, THREE.Quaternion>;
  /** Chỗ của xương gốc so với gốc nhân vật. */
  at: THREE.Vector3;
  /** Độ nén, giãn của những xương co giãn được. */
  s: Record<string, THREE.Vector3>;
}
export const poseOf = (names: readonly string[], at: THREE.Vector3, soft: readonly string[] = []): Pose => ({
  q: Object.fromEntries(names.map((n) => [n, new THREE.Quaternion()])),
  at: at.clone(),
  s: Object.fromEntries(soft.map((n) => [n, new THREE.Vector3(1, 1, 1)])),
});

type Read = (t: number) => number[];
/** Lấy tư thế của một động tác ở thời điểm bất kỳ. */
export class Sampler {
  readonly clip: THREE.AnimationClip;
  private turns: [string, Read][] = [];
  private sizes: [string, Read][] = [];
  private move: Read | null = null;
  /** `smooth`: đi qua các mốc bằng đường cong, để động tác phát chậm lại vẫn mượt. */
  constructor(clip: THREE.AnimationClip, root: string, names: ReadonlySet<string>, smooth = false) {
    this.clip = clip;
    for (const t of clip.tracks) {
      const [bone, prop] = t.name.split('.') as [string, string];
      const get = smooth ? curved(t) : (t as unknown as { createInterpolant(r?: Float32Array): THREE.Interpolant }).createInterpolant();
      const read: Read = (at) => get.evaluate(at) as unknown as number[];
      if (prop === 'quaternion' && names.has(bone)) this.turns.push([bone, read]);
      if (prop === 'scale') this.sizes.push([bone, read]);
      if (prop === 'position' && bone === root) this.move = read;
    }
  }
  read(t: number, out: Pose) {
    for (const [n, get] of this.turns) out.q[n]!.fromArray(get(t)).normalize();
    for (const [n, get] of this.sizes) out.s[n]?.fromArray(get(t));
    if (this.move) out.at.fromArray(this.move(t));
  }
}

function curved(t: THREE.KeyframeTrack): THREE.Interpolant {
  const n = t.getValueSize();
  const v = Float32Array.from(t.values);
  // Hai mốc liền nhau có thể ghi cùng một góc bằng hai dấu ngược nhau.
  if (n === 4) for (let i = 4; i < v.length; i += 4) {
    const dot = v[i]! * v[i - 4]! + v[i + 1]! * v[i - 3]! + v[i + 2]! * v[i - 2]! + v[i + 3]! * v[i - 1]!;
    if (dot < 0) for (let j = 0; j < 4; j++) v[i + j] = -v[i + j]!;
  }
  const out = new THREE.CubicInterpolant(t.times, v, n);
  const loop = Array.from({ length: n }, (_, i) => Math.abs(v[i]! - v[v.length - n + i]!)).every((d) => d < 0.002);
  if (loop) out.settings = { endingStart: THREE.WrapAroundEnding, endingEnd: THREE.WrapAroundEnding };
  return out;
}

/** Phần lệch so với động tác mới, tắt dần theo lò xo tới hạn: nối cả góc lẫn vận tốc nên không khựng, không giật. */
export class Ease {
  private x = new THREE.Vector3();
  private v = new THREE.Vector3();
  private rate = 30;
  private t = 9;
  start(x: THREE.Vector3, v: THREE.Vector3, rate: number) {
    this.x.copy(x);
    this.v.copy(v).clampLength(0, x.length() * rate + 3);
    this.rate = rate;
    this.t = 0;
  }
  get live() {
    return this.t * this.rate < 12;
  }
  next(dt: number, out: THREE.Vector3) {
    this.t += dt;
    const { rate: r, t } = this;
    return out.copy(this.v).addScaledVector(this.x, r).multiplyScalar(t).add(this.x).multiplyScalar(Math.exp(-r * t));
  }
}

const axis = new THREE.Vector3();
/** Góc xoay viết thành véc-tơ: hướng là trục, độ dài là góc. */
export const toVec = (q: THREE.Quaternion, out: THREE.Vector3) => {
  const s = q.w < 0 ? -1 : 1;
  const w = THREE.MathUtils.clamp(q.w * s, -1, 1);
  const n = Math.hypot(q.x, q.y, q.z);
  return n < 1e-7 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar((s * 2 * Math.acos(w)) / n);
};
export const fromVec = (v: THREE.Vector3, out: THREE.Quaternion) => {
  const a = v.length();
  return a < 1e-7 ? out.identity() : out.setFromAxisAngle(axis.copy(v).divideScalar(a), a);
};
