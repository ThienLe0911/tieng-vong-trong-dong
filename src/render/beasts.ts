/** Dáng đi, phần mềm và mốc đòn của từng boss, quái. Khớp với bộ xương trong `scripts/models`. */
import * as THREE from 'three';
import { beatOf } from './beat.ts';
import type { Find, Rig } from './body.ts';
import type { Capsule, Strand } from './sway.ts';
import { HUMAN_FRAME, Walker, type Frame, type LegSpec } from './walker.ts';

type Human = Pick<LegSpec, 'sole' | 'wide' | 'fore'>;
/** Hai chân dạng người. */
const legs = (o: Human): LegSpec[] => (['L', 'R'] as const).map((s) => ({ bones: [`leg${s}`, `shin${s}`, `foot${s}`], side: s === 'L' ? 1 : -1, beat: s === 'L' ? 0 : 0.5, ...o }));
/** Hai đùi, để vải và dây không chui vào. */
const thighs = (r: number, len: number): Capsule[] => (['L', 'R'] as const).map((s) => ({ bone: `leg${s}`, from: [0, 0, 0], to: [0, -len, 0], r }));

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const FRAMES: Record<string, Frame> = {
  // Cây cổ thụ: bước gần hai giây một vòng, đặt cả tảng rễ xuống đất.
  'moc-tinh': {
    ...HUMAN_FRAME,
    k: 3,
    legs: legs({ sole: { ankle: 0.24, toe: 0.75, raise: 0.55 }, wide: 0.62, fore: 0.6 }),
    speed: { walk: 1.4, run: 1.4 },
    brisk: 1.2,
    steps: { cycle: [1.9, 1.6], speed: [0.4, 1.4], reach: [1.0, 1.4], duty: 0.62 },
    hipTurn: 0.4,
    lean: 0.5,
    roll: 0.35,
    high: [0.2, 0.16],
    settle: 1,
    step: 0.42,
    free: new Set(),
    leap: 4,
    blend: 3,
    loop: new Set(['open', 'stun']),
    smooth: true,
    glide: true,
    strands: [
      { bone: 'tan0', tip: [0, 0.7, -0.2], k: 150, c: 15, wind: 1.2, hang: 0, max: 0.24 },
      { bone: 'tan1', tip: [0.6, 0.6, 0], k: 120, c: 15, wind: 1.2, hang: 0, max: 0.25 },
      { bone: 'tan2', tip: [-0.6, 0.55, 0], k: 115, c: 15, wind: 1.2, hang: 0, max: 0.25 },
      { bone: 'tan3', tip: [0.24, 0.95, -0.5], k: 140, c: 15, wind: 1, hang: 0, max: 0.22 },
      { bone: 'tan4', tip: [-0.6, 0.34, -0.6], k: 140, c: 15, wind: 1, hang: 0, max: 0.22 },
      { bone: 'rauL', tip: [0.05, -0.4, 0.05], k: 60, c: 4, wind: 1.5, hang: 0.4, max: 0.5 },
      { bone: 'rauR', tip: [-0.05, -0.4, 0.05], k: 60, c: 4, wind: 1.5, hang: 0.4, max: 0.5 },
      ...range(3).map((i): Strand => ({ bone: `reu${i}`, tip: [0, -0.6, 0], k: 48, c: 3.4, wind: 1.6, hang: 0.6, max: 0.45 })),
      ...range(11).map((i): Strand => ({ bone: `day${i}`, tip: [0, -0.7, 0], k: 45, c: 3.6, wind: 1.4, hang: 0.5, max: 0.75, off: thighs(0.42, 1.0) })),
    ],
    beat: (name, dur, clip) => beatOf('moc-tinh', name, dur, clip.duration),
  },
};

/** Bộ phát động tác của một boss hay quái. */
export const bodyOf = (id: string, root: THREE.Object3D, find: Find): Rig => new Walker(root, find, FRAMES[id]!);
