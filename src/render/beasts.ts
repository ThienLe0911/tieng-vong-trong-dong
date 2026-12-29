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

/** Hai ống chân, cho vạt dài quá gối. */
const shins = (r: number, len: number): Capsule[] => (['L', 'R'] as const).map((s) => ({ bone: `shin${s}`, from: [0, 0, 0], to: [0, -len, 0], r }));
/** Bàn chân cỡ người thật, thu phóng theo cỡ của con đó. */
const shoe = (k: number, toe = 1, raise = 1.15) => ({ ankle: 0.08 * k, toe: 0.135 * k * toe, raise });
/** Dáng người chung cho boss và quái: chân luôn bám đất, kể cả lúc quỳ và gục. */
const BIPED = { ...HUMAN_FRAME, settle: 1, smooth: true, glide: true, free: new Set<string>() };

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
  // Cáo chín đuôi: nhẹ, lướt sát đất, đuôi và tóc theo sau từng cử động.
  'ho-tinh': {
    ...BIPED,
    k: 1.12,
    legs: legs({ sole: shoe(1.12, 0.75), wide: 0.075, fore: 0.09 }),
    speed: { walk: 1.6, run: 4.2 },
    steps: { cycle: [0.74, 0.47], speed: [1, 4.2], reach: [0.45, 0.68], duty: 0.6 },
    high: [0.07, 0.085],
    roll: 0.65,
    leap: 1.1,
    blend: 1.6,
    resume: new Set(['f']),
    strands: [
      ...range(9).flatMap((i): Strand[] => [
        { bone: `u${i}`, tip: [0, 0.3, 0], k: 85 - (i % 3) * 8, c: 12, wind: 0.8, hang: 0, max: 0.8, led: true },
        { bone: `v${i}`, tip: [0, 0.3, 0], k: 56 - (i % 4) * 5, c: 11, wind: 0.8, hang: 0, max: 0.9 },
      ]),
      { bone: 'toc0', tip: [0, -0.3, 0], k: 60, c: 7, wind: 1.6, hang: 0.35, max: 0.4 },
      { bone: 'toc1', tip: [0, -0.3, 0], k: 48, c: 6, wind: 2, hang: 0.4, max: 0.5 },
      { bone: 'ongL', tip: [0, -0.3, -0.05], k: 45, c: 10, wind: 2, hang: 0.4, max: 0.9 },
      { bone: 'ongR', tip: [0, -0.3, -0.05], k: 45, c: 10, wind: 2, hang: 0.4, max: 0.9 },
      { bone: 'taiL', tip: [0.05, 0.2, -0.02], k: 420, c: 40, wind: 0.6, hang: 0, max: 0.5 },
      { bone: 'taiR', tip: [-0.05, 0.2, -0.02], k: 420, c: 40, wind: 0.6, hang: 0, max: 0.5 },
      ...range(6).map((i): Strand => ({ bone: `vat${i}`, tip: [0, -0.8, 0], k: 60, c: 8, wind: 2.4, hang: 0.5, max: 0.7, floor: 0.04, wrap: true, off: [...thighs(0.1, 0.5), ...shins(0.1, 0.42)] })),
    ],
    beat: (name, dur, clip) => beatOf('ho-tinh', name, dur, clip.duration),
  },
  // Bóng khăn trắng: cao, chậm, bước ngắn dưới nhiều lớp vải; mọi dải khăn trôi theo.
  'vo-thanh': {
    ...BIPED,
    k: 1.18,
    legs: legs({ sole: shoe(1.18, 0.75), wide: 0.07, fore: 0.1 }),
    speed: { walk: 1.4, run: 3.6 },
    steps: { cycle: [0.95, 0.56], speed: [1, 3.6], reach: [0.5, 0.75], duty: 0.6 },
    high: [0.08, 0.09],
    roll: 0.6,
    leap: 1.1,
    blend: 1.8,
    strands: [
      ...range(4).flatMap((i): Strand[] => [
        { bone: `sash${i}`, tip: [0, -0.52, -0.06], k: 70 - (i % 2) * 8, c: 11, wind: 0.8, hang: 0, max: 0.8, led: true, off: [{ bone: 'hips', from: [0, 0, 0], to: [0, 0.45, 0], r: 0.2 }] },
        { bone: `tail${i}`, tip: [0, -0.45, -0.05], k: 60 - (i % 2) * 6, c: 12, wind: 1, hang: 0.3, max: 1.1, bend: 0.6, led: true, floor: 0.12 },
        { bone: `mut${i}`, tip: [0, -0.4, -0.04], k: 46, c: 10, wind: 1.2, hang: 0.4, max: 1.2, bend: 0.6, floor: 0.05 },
      ]),
      { bone: 'leL', tip: [0, -0.75, 0.05], k: 45, c: 8, wind: 1.6, hang: 0.5, max: 0.9, floor: 0.1, off: [...thighs(0.2, 0.56), ...shins(0.2, 0.4)] },
      { bone: 'leR', tip: [0, -0.75, 0.05], k: 45, c: 8, wind: 1.6, hang: 0.5, max: 0.9, floor: 0.1, off: [...thighs(0.2, 0.56), ...shins(0.2, 0.4)] },
      { bone: 'tayL', tip: [0, -0.36, 0], k: 42, c: 13, wind: 2, hang: 0.25, max: 1.9 },
      { bone: 'tayR', tip: [0, -0.36, 0], k: 42, c: 13, wind: 2, hang: 0.25, max: 1.9 },
      ...range(6).map((i): Strand => ({ bone: `vat${i}`, tip: [0, -0.9, 0], k: 52, c: 8, wind: 2, hang: 0.5, max: 0.7, floor: 0.06, wrap: true, off: [...thighs(0.11, 0.56), ...shins(0.1, 0.42)] })),
    ],
    beat: (name, dur, clip) => beatOf('vo-thanh', name, dur, clip.duration),
  },
  // Giáp đồng khổng lồ: bước nặng, thân đi trước rồi búa mới tới; lá giáp quanh hông va theo từng bước.
  'cu-tram': {
    ...BIPED,
    k: 2.05,
    legs: legs({ sole: { ankle: 0.164, toe: 0.45, raise: 0.6 }, wide: 0.33, fore: 0.02 }),
    speed: { walk: 2.3, run: 2.3 },
    brisk: 2,
    steps: { cycle: [1.3, 1.0], speed: [0.6, 2.3], reach: [0.9, 1.3], duty: 0.62 },
    hipTurn: 0.4,
    lean: 0.5,
    roll: 0.4,
    high: [0.13, 0.12],
    step: 0.36,
    leap: 3,
    blend: 2.4,
    strands: [
      ...range(8).map((i): Strand => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return { bone: `la${i}`, tip: [Math.sin(a) * 0.15, -0.6, Math.cos(a) * 0.14], k: 75 - (i % 3) * 8, c: 7, wind: 0.3, hang: 0.35, max: 0.8, off: thighs(0.25, 0.78) }; }),
      { bone: 'mao', tip: [0, 0.3, -0.1], k: 260, c: 13, wind: 0.8, hang: 0, max: 0.2 },
      { bone: 'cu', tip: [0, 0.45, 0], k: 60, c: 7, wind: 0, hang: 0, max: 0.09 },
      { bone: 'trongL', tip: [0.4, 0.3, 0], k: 260, c: 16, wind: 0.2, hang: 0, max: 0.14, led: true },
      { bone: 'trongR', tip: [-0.4, 0.3, 0], k: 260, c: 16, wind: 0.2, hang: 0, max: 0.14, led: true },
    ],
    beat: (name, dur, clip) => beatOf('cu-tram', name, dur, clip.duration),
  },
  // Cá thần: không có chân, thân uốn thành một làn sóng chạy từ cổ tới đuôi; nửa mình chìm dưới nước.
  'ngu-tinh': {
    ...HUMAN_FRAME,
    root: 'than',
    k: 3,
    legs: [],
    lean: 0,
    free: new Set(),
    leap: 3,
    blend: 1.6,
    loop: new Set(['stun']),
    smooth: true,
    pick: (name, dur) => (name !== 'charge' || dur === 0 ? name : dur > 1.2 ? 'charge-duoi' : dur < 0.98 ? 'charge-phun' : name),
    hidden: new Set(['rise']),
    // Đớp trượt thì đầu mắc trên mỏm đá, quẫy tới khi tuột ra.
    after: { atk1: 'mac' },
    wave: [
      { bones: ['co', 'than', 'd0', 'd1', 'd2', 'd3', 'duoi'], amp: [[0, 0.04, 0], [0, 0.035, 0.02], [0, 0.07, 0.02], [0, 0.1, 0.02], [0, 0.13, 0.02], [0, 0.16, 0], [0, 0.22, 0]], hz: 0.42, lag: 0.11, gain: { dive: [1.3, 2.6], rise: [1.3, 2.6], charge: [0.6, 1.8], 'charge-duoi': [0.2, 1], atk1: [0.5, 2], mac: [1.7, 3], atk2: [0.6, 1.5], atk3: [0.25, 1], stun: [0.35, 1.4], phase: [0.8, 3], die: [0.12, 0.6] } },
      { bones: ['vayL'], amp: [[0.05, 0.08, 0.2]], hz: 0.5, lag: 0, gain: { dive: [0.4, 1], mac: [1.7, 3], stun: [0.8, 2.6], phase: [1, 3], die: [0.2, 1] } },
      { bones: ['vayR'], amp: [[0.05, -0.08, -0.2]], hz: 0.5, lag: 0, gain: { dive: [0.4, 1], mac: [1.7, 3], stun: [0.8, 2.6], phase: [1, 3], die: [0.2, 1] } },
    ],
    strands: [
      { bone: 'vi', tip: [0, 0, -1.2], k: 50, c: 10, wind: 0.3, hang: 0, max: 0.9 },
      ...(['L', 'R'] as const).flatMap((n): Strand[] => {
        const s = n === 'L' ? 1 : -1;
        return [
          { bone: `mep${n}`, tip: [s * 0.45, -0.75, -0.7], k: 60, c: 8, wind: 0.8, hang: 0, max: 0.6 },
          { bone: `bung${n}`, tip: [s * 0.3, -0.5, -0.9], k: 55, c: 8, wind: 0.8, hang: 0, max: 0.5 },
          ...[0, 1].flatMap((i): Strand[] => [
            { bone: `rau${n}${i}`, tip: [s * 0.7, -0.45, 0.1], k: 32, c: 7, wind: 0.4, hang: 0.1, max: 0.9 },
            { bone: `ria${n}${i}`, tip: [s * 0.3, -0.8, -0.4], k: 110, c: 14, wind: 0.5, hang: 0.1, fast: 9, max: 0.9 },
          ]),
        ];
      }),
      ...range(12).map((i): Strand => ({ bone: `rong${i}`, tip: [0.03, -0.8, -0.15], k: 34 - (i % 4) * 3, c: 5, wind: 1.4, hang: 0.4, max: 0.9 })),
    ],
    beat: (name, dur, clip) => beatOf('ngu-tinh', name, dur, clip.duration),
  },
  // Khối sương không chân: thân đung đưa như cột khói, gấu sương và tay áo kéo lê theo sau.
  'man-cam': {
    ...HUMAN_FRAME,
    root: 'than',
    k: 3,
    legs: [],
    lean: 0,
    free: new Set(),
    leap: 3,
    blend: 2,
    soft: ['than'],
    loop: new Set(['stun']),
    smooth: true,
    glide: true,
    wave: [{ bones: ['than', 'nguc', 'dau'], amp: [[0.015, 0.02, 0.02], [0.02, 0.03, 0.03], [0.02, 0.03, 0.035]], hz: 0.27, lag: 0.13, gain: { run: [1.3, 1.3], stun: [0.6, 1], die: [0, 1] } }],
    strands: [
      ...range(8).map((i): Strand => { const a = (i / 8) * Math.PI * 2; return { bone: `gau${i}`, tip: [Math.sin(a) * 0.65, -1.8, Math.cos(a) * 0.5], k: 26 - (i % 3) * 3, c: 5, wind: 1, hang: 0, max: 0.55 }; }),
      ...(['L', 'R'] as const).map((n): Strand => ({ bone: `mang${n}`, tip: [n === 'L' ? 0.05 : -0.05, -0.75, 0.32], k: 45, c: 9, wind: 1, hang: 0.15, max: 0.7 })),
    ],
    beat: (name, dur, clip) => beatOf('man-cam', name, dur, clip.duration),
  },
  // Rễ cây sống dậy: thấp lom khom, bước loạng choạng, chân tòe rễ nên nhấc thẳng lên rồi cắm xuống.
  'ma-re': {
    ...BIPED,
    k: 0.75,
    legs: legs({ sole: { ankle: 0.08, toe: 0.1, raise: 0.5 }, wide: 0.13, fore: 0.05 }),
    speed: { walk: 1.2, run: 2.1 },
    steps: { cycle: [0.8, 0.52], speed: [0.8, 2.1], reach: [0.32, 0.4], duty: 0.6 },
    high: [0.05, 0.04],
    roll: 0.1,
    hipTurn: 0.6,
    step: 0.24,
    blend: 1.3,
    strands: [
      { bone: 'reu', tip: [0, -0.2, -0.02], k: 60, c: 6, wind: 1, hang: 0.4, max: 0.6 },
      ...range(3).map((i): Strand => ({ bone: `nam${i}`, tip: [0, 0.12, 0], k: 210 - i * 25, c: 9, wind: 0.4, hang: 0, max: 0.35 })),
      ...(['L', 'R'] as const).map((n): Strand => ({ bone: `rau${n}`, tip: [n === 'L' ? 0.02 : -0.02, -0.15, 0], k: 75, c: 6, wind: 1, hang: 0.5, max: 0.8 })),
    ],
    beat: (name, dur, clip) => beatOf('ma-re', name, dur, clip.duration),
  },
  // Khiên trước ngực, bước ngắn và chắc.
  'linh-vo-oc': {
    ...BIPED,
    k: 0.9,
    legs: legs({ sole: { ankle: 0.08, toe: 0.185, raise: 0.6 }, wide: 0.14, fore: 0.04 }),
    speed: { walk: 1.3, run: 2.5 },
    steps: { cycle: [0.85, 0.62], speed: [0.8, 2.5], reach: [0.44, 0.6], duty: 0.6 },
    high: [0.05, 0.05],
    roll: 0.4,
    stretch: 0.88,
    hipTurn: 0.5,
    step: 0.26,
    blend: 1.3,
    strands: [
      ...range(6).map((i): Strand => { const a = (i / 6) * Math.PI * 2; return { bone: `rong${i}`, tip: [Math.sin(a) * 0.05, -0.32, Math.cos(a) * 0.05], k: 62 - (i % 3) * 7, c: 7, wind: 1.2, hang: 0.3, max: 0.9, off: thighs(0.12, 0.32) }; }),
      ...(['L', 'R'] as const).map((n): Strand => ({ bone: `rau${n}`, tip: [n === 'L' ? 0.02 : -0.02, -0.11, 0.03], k: 80, c: 9, wind: 0.8, hang: 0.2, max: 0.6, fast: 8 })),
    ],
    beat: (name, dur, clip) => beatOf('linh-vo-oc', name, dur, clip.duration),
  },
  // Khối đất nung: đi chậm, đặt cả bàn chân, lá giáp lạch cạch.
  'tuong-dat': {
    ...BIPED,
    k: 1.35,
    legs: legs({ sole: { ankle: 0.12, toe: 0.32, raise: 0.6 }, wide: 0.25, fore: 0.02 }),
    speed: { walk: 1.2, run: 1.9 },
    brisk: 1.6,
    steps: { cycle: [1.25, 1.02], speed: [0.6, 1.9], reach: [0.62, 0.92], duty: 0.63 },
    hipTurn: 0.4,
    lean: 0.5,
    high: [0.08, 0.08],
    roll: 0.4,
    step: 0.3,
    leap: 2,
    blend: 1.8,
    strands: [
      ...range(9).map((i): Strand => { const a = (i / 9) * Math.PI * 2; return { bone: `la${i}`, tip: [Math.sin(a) * 0.04, -0.34, Math.cos(a) * 0.04], k: 85 - (i % 3) * 8, c: 7, wind: 0.2, hang: 0.35, max: 0.7, off: thighs(0.2, 0.5) }; }),
      ...(['L', 'R'] as const).map((n): Strand => ({ bone: `tai${n}`, tip: [0, -0.32, 0], k: 90, c: 7, wind: 0.2, hang: 0.5, max: 0.4 })),
    ],
    beat: (name, dur, clip) => beatOf('tuong-dat', name, dur, clip.duration),
  },
  // Khối nấm mềm: không bước mà nảy, cả khối nén giãn quanh đế; mũ, vành mũ và nấm con lắc theo.
  'nam-cam': {
    ...HUMAN_FRAME,
    root: 'root',
    k: 0.6,
    legs: [],
    lean: 0,
    free: new Set(),
    leap: 1.1,
    soft: ['root'],
    // Chạm đất là một góc gãy thật: nội suy cong sẽ làm đế chìm xuống đất.
    smooth: false,
    glide: true,
    strands: [
      { bone: 'mu', tip: [0, 0.36, 0], k: 260, c: 17, wind: 0.3, hang: 0, max: 0.22, fast: 7, led: true },
      ...range(6).map((i): Strand => { const a = (i / 6) * Math.PI * 2; return { bone: `vanh${i}`, tip: [Math.sin(a) * 0.17, -0.06, Math.cos(a) * 0.17], k: 200 - (i % 3) * 15, c: 16, wind: 0.6, hang: 0, max: 0.34, fast: 7 }; }),
      { bone: 'con0', tip: [-0.02, 0.15, -0.01], k: 190, c: 11, wind: 0.6, hang: 0, max: 0.4, fast: 8 },
      { bone: 'con1', tip: [-0.03, 0.09, 0], k: 230, c: 11, wind: 0.6, hang: 0, max: 0.4, fast: 8 },
      { bone: 'con2', tip: [0.02, 0.12, -0.02], k: 210, c: 11, wind: 0.6, hang: 0, max: 0.4, fast: 8 },
    ],
    beat: (name, dur, clip) => beatOf('nam-cam', name, dur, clip.duration),
  },
  // Bốn chân, phi nước đại: hai chân sau đạp gần như cùng lúc, nửa vòng sau tới hai chân trước.
  'bong-cao': {
    ...BIPED,
    k: 0.6,
    legs: ([['BL', 1, 0], ['BR', -1, 0.12], ['FL', 1, 0.5], ['FR', -1, 0.62]] as const).map(([n, side, beat]): LegSpec => ({
      bones: [`u${n}`, `l${n}`, `foot${n}`], side, beat, wide: 0.085, fore: n[0] === 'B' ? -0.32 : 0.24, sole: { ankle: 0.05, toe: 0.07, raise: 0.4, hock: n[0] === 'B' },
    })),
    speed: { walk: 1.5, run: 5.4 },
    steps: { cycle: [0.6, 0.42], speed: [1, 5.4], reach: [0.3, 0.4], duty: 0.5 },
    high: [0.05, 0.05],
    hipTurn: 0,
    roll: 0.2,
    carry: 0.8,
    stretch: 0.85,
    step: 0.16,
    settle: 0.7,
    leap: 1.1,
    strands: [
      { bone: 'tail', tip: [0, 0.03, -0.17], k: 120, c: 22, wind: 0.8, hang: 0, max: 0.4, fast: 8, led: true },
      { bone: 'duoi', tip: [0, 0.02, -0.19], k: 85, c: 19, wind: 1, hang: 0, max: 0.4, fast: 8, led: true },
      { bone: 'tip', tip: [0, 0.05, -0.3], k: 60, c: 17, wind: 1.2, hang: 0, max: 0.45, fast: 8, led: true },
      { bone: 'taiL', tip: [0.04, 0.17, -0.04], k: 300, c: 26, wind: 0.8, hang: 0, max: 0.45 },
      { bone: 'taiR', tip: [-0.04, 0.17, -0.04], k: 300, c: 26, wind: 0.8, hang: 0, max: 0.45 },
    ],
  },
};

/** Bộ phát động tác của một boss hay quái. */
export const bodyOf = (id: string, root: THREE.Object3D, find: Find): Rig => new Walker(root, find, FRAMES[id]!);
