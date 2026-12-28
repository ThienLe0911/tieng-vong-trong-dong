export interface Vec {
  x: number;
  z: number;
}

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
/** Góc quay quanh trục đứng: yaw 0 nhìn về +z. */
export const yawTo = (from: Vec, to: Vec) => Math.atan2(to.x - from.x, to.z - from.z);
export const dir = (yaw: number): Vec => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
export const angleDiff = (a: number, b: number) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
export const turn = (from: number, to: number, max: number) => from + clamp(angleDiff(from, to), -max, max);
export const along = (p: Vec, yaw: number, d: number): Vec => ({ x: p.x + Math.sin(yaw) * d, z: p.z + Math.cos(yaw) * d });

/** Bộ sinh số có hạt giống (mulberry32) để mọi lượt chơi lặp lại được. */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
  int(n: number) {
    return Math.floor(this.next() * n);
  }
  pick<T>(xs: readonly T[]): T {
    return xs[this.int(xs.length)]!;
  }
}
