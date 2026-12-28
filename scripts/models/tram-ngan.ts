/** Cụ Trầm và Ngân: hai khuôn mặt gánh hai cảnh xúc động nhất, nên dồn chi tiết vào mắt, mày, râu và bàn tay. */
import * as THREE from 'three';
import { drumFace } from './an.ts';
import { HUMAN, humanClips } from './human.ts';
import { Figure, PI, SIDES, TAU, arr, beard, bun, face, hairCap, hairline, lock, paint, vec, wide, type Paint } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Vert, type Weights } from './sculpt.ts';

export const PEOPLE = ['idle', 'walk', 'sit', 'knock', 'knock-sit', 'work', 'kneel', 'atk1'];
const GOLD = '#e8b552';

/** Răng cưa hoa văn chạy quanh một dải. */
export function teeth(p: Sculpt, mat: string, n: number, at: (k: number, v: number) => Vert, up = true) {
  p.faces(mat, Array.from({ length: n }, (_, i) => {
    const [a, b, c] = [at(i / n, up ? 0 : 1), at((i + 0.9) / n, up ? 0 : 1), at((i + 0.45) / n, up ? 1 : 0)];
    return up ? [a, b, c] : [a, c, b];
  }), { ao: 0 });
}

// ---------- Cụ Trầm ----------
const OLD = { skin: '#c98a5e', warm: '#9c5638' };
const NAU = '#7d5a3a';
const NAU_DARK = '#46301f';
const NAU_LIGHT = '#a98258';
const SOOT = '#33241d';
const WHITE = '#efece4';
const WHITE_DARK = '#a7a8a6';

/** Khuôn mặt cụ Trầm, dùng lại trong bộ giáp đồng. */
export function oldFace(p: Sculpt, C: ReturnType<typeof vec>, lite = false) {
  const f = face(p, C, {
    ...OLD, ...(lite ? { nu: 16, nv: 12 } : {}), age: 1, jaw: 0.24, cheek: 0.008, nose: 1.15, chin: 0.004,
    eye: { w: 0.18, h: 0.095, low: 0.07, tilt: -0.02, y: -0.01, iris: '#4b2c17', white: '#f0e4d0' },
    lid: [0.3, 0.2], lash: '#2c1b14', lashK: 0.75,
    brow: { color: '#d9d6cd', h: 1.2, pts: [[0.15, 0.2, 0.05], [0.34, 0.27, 0.06], [0.58, 0.23, 0.05], [0.74, 0.12, 0.02]] },
    mouth: { color: '#8f4a38', w: 0.15, curve: 0.012, h: 0.8 },
    tint: (lon, lat, c) => mix(c, '#5a3524', 0.35 * smooth(0.35, 0.75, fbm(lon * 9 + 3, lat * 9, 2))),
  });
  // Lông mày rậm rủ xuống đuôi mắt.
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    const a = f.surf(s * (0.2 + i * 0.14), 0.235 + (i === 1 ? 0.03 : 0) - (i > 2 ? 0.04 : 0), 0.004).sub(C);
    lock(p, C, [arr(a), [a.x + s * 0.017, a.y - 0.002 - i * 0.002, a.z + 0.009 - i * 0.003], [a.x + s * (0.03 + i * 0.002), a.y - 0.014 - i * 0.009, a.z + 0.004 - i * 0.005]], 0.006, WHITE, '#fffdf6', { div: 3, group: 'may', flat: 0.7 });
    f.cling();
  }
  beard(p, f, { color: WHITE_DARK, light: '#fbfaf4', span: 1.42, nu: lite ? 14 : 22, nv: lite ? 6 : 8, from: (l) => -0.64 + 0.42 * smooth(0.45, 1.35, l) + 0.02 * Math.sin(l * 21), len: (l) => 0.27 * (1 - 0.8 * smooth(0.05, 1.2, l)), fwd: 0.03 });
  // Ria mép dài hai bên.
  for (const s of [1, -1]) {
    lock(p, C, [[0.003 * s, -0.045, 0.125], [0.028 * s, -0.049, 0.122], [0.052 * s, -0.076, 0.108], [0.064 * s, -0.13, 0.095], [0.06 * s, -0.17, 0.095]], 0.0085, WHITE_DARK, WHITE, { group: 'ria', seg: 5, div: 6 });
    f.cling();
    lock(p, C, [[0.002 * s, -0.05, 0.126], [0.026 * s, -0.057, 0.122], [0.045 * s, -0.09, 0.11], [0.05 * s, -0.14, 0.101]], 0.0065, WHITE_DARK, WHITE, { group: 'ria' });
    f.cling();
  }
  return f;
}

export function buildTram(id: string): Sculpt {
  const p = new Sculpt(id);
  const b = { ...HUMAN, hip: 0.76, torso: 0.46 };
  const f = new Figure(p, b, {
    // Vai xuôi, lưng gù, bụng lép.
    w: [1, 1, 1.06, 1.06, 1.0, 0.95, 0.92, 0.9, 0.95, 1], d: [0.96, 0.96, 1.05, 1.08, 1.06, 1.12, 1.18, 1.12, 1.05, 1], z: [0, 0, 0, 0.004, -0.004, -0.016, -0.024, -0.02, -0.008, 0],
    fold: (a, y) => 1 + 0.03 * noise(Math.sin(a) * 5, y * 13 + a, 3) + 0.028 * Math.sin(a * 11 + y * 9) * bump(y - 0.86, 0.09) + 0.012 * Math.sin(y * 62 + Math.abs(a) * 6) * bump(Math.abs(a) - 1.5, 0.7),
  });
  const cloth = (a: number, y: number) => {
    const m = (f.fold(a, y) - 1) * 10;
    return mix(mix(NAU_DARK, NAU, 0.75 + m), NAU_LIGHT, 0.2 * smooth(1.05, 1.25, y) + 0.14 * fbm(a * 3, y * 11) + Math.max(0, m) * 0.3);
  };
  f.wrap('vai', { nu: 24, nv: 13, color: cloth });
  // Cổ áo chéo lộ xương đòn.
  p.grid('da', 6, 5, (u, v) => {
    const y = wide(v, f.h(0.68), f.h(0.985));
    const half = (y - f.h(0.68)) / 2.4 + 0.002;
    const a = Math.asin(Math.max(-0.95, Math.min(0.95, ((u - 0.5) * 2 * half) / f.prof(y)[0]!)));
    const q = f.skin(a, y, 0.004);
    return { p: q, c: mix(OLD.skin, OLD.warm, 0.4 + 0.4 * bump(Math.abs(q.x) - 0.03 - (y - f.h(0.9)) * 0.5, 0.01) + 0.3 * (1 - v)), w: f.trunk(y) };
  }, { flip: true });
  for (const s of [1, -1]) f.strip('vai', [[s * -0.2, f.h(0.58)], [0, f.h(0.66)], [s * 0.2, f.h(0.77)], [s * 0.42, f.h(0.88)], [s * 0.95, f.h(0.945)], [s * 1.8, f.h(0.97)], [s * PI, f.h(0.975)]], [0.017, 0.008], (a) => (Math.abs(a) > 1.2 && Math.abs(a) < 2 ? NAU_DARK : NAU_LIGHT), { div: 10 });
  // Vạt áo ngắn phủ hông, vá hai chỗ.
  f.skirt('vai', {
    y0: 0.83, y1: 0.52, nu: 24, nv: 5, k: 0.75, at: (v) => [wide(v, 0.15, 0.212), wide(v, 0.112, 0.172), -0.004],
    pleat: (a, v) => 0.05 * v * Math.sin(a * 8 + 1) + 0.03 * noise(a * 3, v * 3), hem: (a) => 0.025 * noise(a * 4, 2),
    color: (a, v) => mix(mix(NAU_DARK, NAU, 0.7 + 0.35 * Math.sin(a * 8 + 1)), NAU_LIGHT, 0.12 + 0.6 * smooth(0.94, 1, v)),
  });
  for (const [a0, a1, y0, y1, c] of [[0.35, 0.95, f.h(0.32), f.h(0.5), '#5b6b4a'], [-2.5, -1.95, f.h(0.55), f.h(0.75), '#8d6b45']] as const) {
    f.wrap('vai', { a0, a1, y0, y1, nu: 3, nv: 2, off: 0.006, color: (a, y) => mix(c, NAU_DARK, 0.25 + 0.3 * noise(a * 9, y * 40)) });
    for (let i = 0; i < 4; i++) { const a = wide((i + 0.5) / 4, a0, a1); f.strip('vai', [[a, y0 - 0.006], [a, y0 + 0.012]], 0.0028, '#d8c49a', { off: 0.008, seg: 3, div: 1 }); }
  }
  // Thắt lưng dây thừng và ống giắt đồ nghề.
  for (const [y, k] of [[0.822, 0], [0.846, 2]] as const) p.tube('da-thuoc', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return { p: arr(f.skin(a, y, 0.014)), r: 0.0125 }; }), { seg: 5, div: 26, w: f.trunk(y), front: [0, 1, 0], color: (a, v) => mix('#b89a62', '#6d5230', 0.5 + 0.5 * Math.sin(v * 150 + a * 2 + k)), shape: (a, v) => 1 + 0.12 * Math.sin(v * 150 + a * 2 + k) });
  p.tube('da-thuoc', [{ p: [0.03, 0.83, 0.13], r: 0.011 }, { p: [0.036, 0.75, 0.158], r: 0.012 }, { p: [0.03, 0.66, 0.178], r: 0.014 }, { p: [0.034, 0.62, 0.182], r: 0.004 }], { seg: 5, div: 6, w: [['hips', 1]], color: '#b89a62' });
  drumFace(p, 'dong', vec(-0.085, 0.795, 0.146), vec(-0.35, 0.05, 1), 0.036, [['hips', 1]], 8, true);

  p.tube('vai', [{ p: [0, 0.79, 0], r: [0.125, 0.098] }, { p: [0, 0.72, -0.004], r: [0.14, 0.11] }, { p: [0, 0.67, -0.004], r: [0.12, 0.095] }], { seg: 12, div: 2, w: [['hips', 1]], color: '#41342a', end: 'round' });
  // Quần xắn tới bắp chân, chân trần đi dép cói.
  const leg = paint('#2c241d', '#584737', 3);
  const bare: Paint = (a, v) => mix(OLD.skin, OLD.warm, 0.35 + 0.3 * noise(a, v * 9) + 0.2 * smooth(0.6, 1, v));
  for (const [n, s] of SIDES) {
    f.leg('vai', n, s, { y1: 0.27, r: [[0.8, 0.078], [0.62, 0.077], [0.42, 0.063], [0.34, 0.064], [0.27, 0.066]], color: leg, shape: (a, v) => 1 + 0.035 * Math.sin(v * 38 + Math.sin(a) * 2.4) });
    p.tube('vai', [0.29, 0.268, 0.246].map((y, i) => ({ p: [f.J[`shin${n}`]!.x, y, 0] as V3, r: i === 1 ? 0.069 : 0.064 })), { seg: 9, div: 2, w: [[`shin${n}`, 1]], color: '#7a664e', start: 'flat', end: 'flat', group: `chan${n}` });
    f.leg('da', n, s, { y0: 0.3, y1: 0.05, r: [[0.3, 0.05], [0.24, 0.051], [0.14, 0.036], [0.05, 0.034]], color: bare, seg: 8 });
    f.foot(n, s, { color: bare, sole: '#a58a55', toes: '#b8774e', strap: '#c7a868' });
    // Tay áo xắn quá khuỷu, cẳng tay gân guốc, bàn tay ám khói.
    f.sleeve('vai', n, s, { end: 0.29, r: (t) => wide(t, 0.056, 0.064), color: (a, v) => mix(cloth(a, 1.1), NAU_DARK, 0.25 + 0.3 * Math.sin(v * 26 + Math.sin(a) * 2) * v), shape: (a, v) => 1 + 0.05 * Math.sin(v * 26 + Math.sin(a) * 2.5) * smooth(0.4, 0.8, v) });
    for (const [d, r] of [[0.272, 0.07], [0.302, 0.066]] as const) p.tube('vai', [0.018, 0, -0.018].map((o, i) => ({ p: f.j(`arm${n}`, 0, -d + o), r: i === 1 ? r : r * 0.93 })), { seg: 10, div: 2, w: f.armW(n, f.J[`arm${n}`]!.y - d), color: (a) => mix(NAU_LIGHT, NAU, 0.4 + 0.3 * noise(a * 2, d * 30)), start: 'flat', end: 'flat', group: `tay${n}` });
    f.flesh(n, 0.25, (a, v) => mix(mix(OLD.skin, OLD.warm, 0.35 + 0.5 * Math.max(0, noise(a * 3, v * 9))), SOOT, 0.85 * smooth(0.62, 0.95, v)), 0.92);
    // Dải vải quấn cổ tay.
    p.tube('vai', [{ p: f.j(`hand${n}`, 0, 0.075), r: [0.037, 0.04] }, { p: f.j(`hand${n}`, 0, 0.018), r: [0.031, 0.036] }], { seg: 8, div: 5, w: [[`fore${n}`, 1]], color: (a, v) => mix('#c9b88f', '#7d6a48', ((v * 4 + a / TAU + 5) % 1) < 0.25 ? 1 : 0.15 + 0.4 * noise(a * 2, v * 9)), shape: (a, v) => 1 + 0.08 * (1 - ((v * 4 + a / TAU + 5) % 1)), start: 'flat', end: 'flat', group: `tay${n}` });
    f.hand(n, s, (a, v) => mix(SOOT, '#7a4c36', 0.2 + 0.5 * Math.max(0, noise(a * 2, v * 7)) + 0.35 * smooth(0.75, 1, v)), { k: 1.12, curl: 1.3 });
  }

  f.neck((a, v) => mix(OLD.skin, OLD.warm, 0.45 + 0.4 * Math.max(0, Math.cos(a * 4)) * (1 - v) + 0.4 * smooth(0.6, 1, v)), 0.92);
  const C = vec(0, f.J['head']!.y + 0.1, 0.01);
  oldFace(p, C);
  // Tóc bạc thưa, trán hói cao, búi củ hành cài trâm gỗ.
  const pole = hairCap(p, C, { line: hairline(0.86, 0.02, -0.7), color: WHITE_DARK, light: '#fbfaf4', nu: 34, nv: 6, lift: 0.8 });
  const B = C.clone().addScaledVector(pole, 0.142).add(vec(0, 0.022, -0.012));
  bun(p, B, [0.05, 0.05, 0.048], pole, WHITE_DARK, '#fbfaf4');
  p.tube('vai', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return { p: arr(B.clone().addScaledVector(pole, -0.04).add(vec(Math.cos(a) * 0.036, Math.sin(a) * 0.02, Math.sin(a) * 0.03))), r: 0.008 }; }), { seg: 4, div: 10, w: [['head', 1]], color: '#8a3c2a', group: 'dau', front: [0, 1, 0] });
  p.tube('da-thuoc', [{ p: [B.x - 0.095, B.y - 0.012, B.z], r: 0.004 }, { p: [B.x + 0.09, B.y + 0.014, B.z], r: 0.0065 }], { seg: 5, div: 1, w: [['head', 1]], color: '#6d4a2c', group: 'dau', start: 'flat', end: 'flat', front: [0, 1, 0] });
  for (const s of [1, -1]) {
    lock(p, C, [[0.1 * s, 0.04, 0.03], [0.118 * s, -0.01, 0.03], [0.108 * s, -0.07, 0.04]], 0.012, WHITE_DARK, WHITE);
    lock(p, C, [[0.05 * s, -0.05, -0.112], [0.056 * s, -0.11, -0.11], [0.05 * s, -0.15, -0.1]], 0.013, WHITE_DARK, WHITE);
  }
  // Khăn lau mồ hôi vắt vai.
  p.grid('vai', 4, 12, (u, v) => {
    const t = v * 2 - 1;
    // Nửa cung ôm vai rồi buông thẳng trước ngực và sau lưng.
    const arc = Math.min(1, Math.abs(t) / 0.38) * PI * 0.5;
    const drop = Math.max(0, Math.abs(t) - 0.38) * (t > 0 ? 0.4 : 0.3);
    const y = f.h(0.86) + 0.082 * Math.cos(arc) - drop;
    const front = 0.088 + 0.045 * smooth(0, 0.15, drop) + 0.012;
    const q = vec(-0.1 - 0.02 * Math.cos(arc) + (u - 0.5) * (0.07 + 0.02 * Math.abs(t)) + 0.006 * Math.sin(v * 9), y + 0.006 * Math.sin(u * 11), -0.018 + Math.sin(arc) * (t > 0 ? front : -0.118) + 0.007 * Math.sin(u * 12 + v * 5));
    return { p: q, c: mix(v < 0.06 || v > 0.94 || (v > 0.86 && v < 0.89) ? '#7a3324' : '#cbbd9d', '#8d7c5c', 0.3 + 0.4 * noise(u * 5, v * 12)), w: [['chest', 0.9], ['spine', 0.1]], uv: [u * 0.09, v * 0.6] };
  }, { crease: 70 });

  humanClips(p, { base: { spine: [0.32, 0, 0], chest: [0.28, 0, 0], head: [-0.45, 0, 0], armL: [-0.35, 0, 0.1], armR: [-0.35, 0, -0.1], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0], legL: [-0.12, 0, 0], shinL: [0.2, 0, 0], legR: [-0.12, 0, 0], shinR: [0.2, 0, 0], $root: [0, -0.015, 0] }, stride: 0.5 }, PEOPLE, b.hip);
  return p;
}

// ---------- Ngân ----------
const NG = { skin: '#efc09a', warm: '#cf8463' };
const NGA = '#f0e8d6';
const NGA_DARK = '#b3a188';
const SON = '#9c4a3c';
const SON_DARK = '#5a2620';
const DEN = '#17110f';
const DEN_LIGHT = '#43302a';

export function buildNgan(id: string): Sculpt {
  const p = new Sculpt(id);
  const b = { ...HUMAN, hip: 1.0, torso: 0.54, neck: 0.13, shoulder: 0.21 };
  const f = new Figure(p, b, {
    w: [0.92, 0.94, 0.88, 0.86, 0.9, 0.92, 0.9, 0.86, 0.84, 0.86], d: [0.95, 0.95, 0.92, 0.92, 1.0, 1.08, 0.98, 0.92, 0.88, 0.88],
    fold: (a, y) => 1 + 0.014 * noise(Math.sin(a) * 5, y * 12 + a, 3) + 0.016 * Math.sin(a * 12 + 1) * bump(y - 1.12, 0.07),
  });
  const T = f.trunk;
  // Áo yếm trắng ngà, cổ tròn viền đỏ son.
  const shirt = (a: number, y: number) => mix(mix(NGA_DARK, NGA, 0.85 + (f.fold(a, y) - 1) * 12), '#ffffff', 0.25 * smooth(1.3, 1.5, y));
  f.wrap('voan', { nu: 24, nv: 13, y0: 0.93, color: shirt });
  // Ngực áo thêu mặt trời Đông Sơn.
  const collar = f.h(0.9);
  p.grid('da', 10, 4, (u, v) => {
    const a = (u - 0.5) * 2 * 1.5;
    const low = collar - 0.075 * Math.cos(a / 1.5 * PI * 0.5) + 0.01;
    const y = wide(v, low, f.h(0.985));
    const q = f.skin(a, y, 0.0035);
    return { p: q, c: mix(NG.skin, NG.warm, 0.22 + 0.5 * bump(Math.abs(q.x) - 0.045, 0.012) * bump(v - 0.55, 0.3) + 0.2 * (1 - v)), w: T(y) };
  }, { flip: true });
  f.strip('vai', Array.from({ length: 13 }, (_, i) => { const a = wide(i / 12, -1.55, 1.55); return [a, collar - 0.075 * Math.cos((a / 1.55) * PI * 0.5) + 0.01] as [number, number]; }), [0.0115, 0.006], (a) => (Math.abs(a) > 1.1 && Math.abs(a) < 2 ? GOLD : SON), { div: 18 });
  drumFace(p, 'dong', f.skin(0, f.h(0.57), 0.012), vec(0, 0.06, 1), 0.05, T(f.h(0.57)), 12, true);
  for (const s of [1, -1]) f.strip('vai', [[s * 0.3, f.h(0.59)], [s * 0.75, f.h(0.62)], [s * 1.3, f.h(0.6)], [s * 2.1, f.h(0.55)], [s * PI, f.h(0.53)]], [0.012, 0.005], SON, { div: 14, off: 0.011 });
  // Đai lưng rộng: sơn đỏ, khóa đồng, tua.
  f.wrap('vai', { nu: 24, nv: 4, y0: 1.035, y1: 1.15, off: 0.013, color: (_, y) => (y < 1.05 || y > 1.137 ? GOLD : mix(SON, SON_DARK, 0.3 + 0.4 * Math.sin(y * 260))), crease: 50 });
  teeth(p, 'vai', 26, (k, v) => ({ p: f.skin(k * TAU - PI, 1.064 + v * 0.05, 0.0155), c: '#f0d9a6', w: T(1.09) }));
  // Dáng váy lúc ngồi khoanh chân: đội lên ở hai đùi và gối, võng ở giữa, rồi xòe ra đất thành nếp.
  const KNEE = [0.502, 0.257] as const;
  const lap = (a: number, v: number, off = 0) => {
    const side = bump(Math.abs(a) - 1.09, 0.62);
    const edge = (0.3 + 0.13 * smooth(2.4, 0.6, Math.abs(a)) + 0.27 * side) * (1 + 0.035 * Math.sin(a * 13 + 0.6) * smooth(0.6, 1, v));
    const belt = 1 / Math.hypot(Math.sin(a) / 0.143, Math.cos(a) / 0.119);
    const r = belt + (edge - belt) * v ** 0.85;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    // Khoảng cách tới đùi (từ hông ra gối), nhìn từ trên xuống.
    const [dx, dz] = [KNEE[0] - 0.1, KNEE[1]];
    const t = THREE.MathUtils.clamp(((Math.abs(x) - 0.1) * dx + z * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(Math.abs(x) - 0.1 - t * dx, z - t * dz);
    const thigh = wide(t, 0.235, 0.195) * Math.exp(-((d / 0.125) ** 2));
    const waist = 0.25 * (1 - v) ** 2.9;
    const fold = 0.011 * Math.sin(a * 13 + 0.6 + v * 2) * smooth(0.25, 0.7, v);
    const y = (waist ** 4 + thigh ** 4) ** 0.25 * (1 - smooth(0.8, 0.985, v)) + fold;
    return vec(x, Math.max(0.012, y) + 0.008 + off, z);
  };
  // Váy hai tầng: tầng trong đỏ son dài chấm gót, tầng ngoài trắng ngà xẻ hai bên.
  f.skirt('vai', {
    // Chỉ ló viền đỏ và vàng dưới gấu tầng ngoài; phần trong nằm dưới đất để không chọc lên ở gối.
    sit: (a, v) => { const q = lap(a, 1); const k = 0.86 + 0.21 * v; return q.set(q.x * k, 0.009 - 0.05 * smooth(0.45, 0, v), q.z * k); },
    y0: 0.36, y1: 0.1, nu: 26, nv: 4, bands: [0.84], at: (v) => [0.165 + 0.05 * v, 0.14 + 0.045 * v, -0.004], pleat: (a, v) => 0.05 * (0.4 + 0.6 * v) * Math.sin(a * 9),
    color: (a, v) => (v > 0.84 ? '#e2b765' : mix(SON_DARK, SON, 0.55 + 0.45 * Math.sin(a * 9))),
  });
  for (const m of [0, PI]) f.skirt('voan', {
    // Hai vạt gối lên nhau một chút để khe xẻ không hở ra đất.
    sit: (a, v) => lap(m + (a - m) * 1.05, v, m ? -0.006 : 0.006),
    a0: m - 1.56, a1: m + 1.56, y0: 1.09, y1: 0.27, nu: 15, nv: 9, k: 0.9, bands: [0.945], at: (v) => [0.136 + 0.125 * v ** 0.8, 0.108 + 0.125 * v ** 0.8, -0.004], pleat: (a, v) => 0.075 * v * Math.sin(a * 7 + m),
    hem: (a) => 0.05 * Math.cos((a - m) * 1.2),
    color: (a, v) => {
      const edge = Math.max(smooth(0.944, 0.946, v), smooth(1.4, 1.48, Math.abs(a - m)));
      return mix(mix('#9c8468', NGA, 0.72 + 0.3 * Math.sin(a * 7 + m) + 0.25 * noise(a * 5, v * 3)), SON, edge * 0.9);
    },
  });
  // Dải thêu răng cưa gần gấu. Lúc ngồi gấu xòe rộng ở gối, nên giữ nguyên cỡ từng răng quanh tâm của nó.
  const seam = (a: number, v: number) => {
    const step = 2.3 / 14;
    const mid = (Math.floor(THREE.MathUtils.clamp((a + 1.15) / step + 1e-4, 0, 13.999)) + 0.5) * step - 1.15;
    const at = lap(mid, 0.93);
    return lap(mid + (a - mid) * Math.min(1, 0.42 / Math.hypot(at.x, at.z)), 0.94 - v * 0.05, 0.018);
  };
  teeth(p, 'voan', 14, (k, v) => { const a = wide(k, -1.15, 1.15); const q = vec(Math.sin(a) * (0.136 + 0.125 * 0.86) * (1 + 0.043 * Math.sin(a * 7)), 0.4 + v * 0.05 - 0.04 * Math.cos(a * 1.2), Math.cos(a) * (0.108 + 0.12 * 0.86) * (1 + 0.043 * Math.sin(a * 7)) + 0.004); return { p: q, c: SON, w: f.legs(q.x, q.y, 0.85), alt: seam(a, v) }; });
  for (const [x, l] of [[0.028, 0.34], [-0.022, 0.27]] as const) p.grid('vai', 2, 6, (u, v) => ({ p: vec(x + (u - 0.5) * (0.034 + 0.02 * v) + 0.01 * Math.sin(v * 5), 1.07 - v * l, 0.128 + 0.075 * v ** 0.7 + 0.008 * Math.sin(v * 7 + x * 90)), c: v > 0.84 ? '#e9cf94' : mix(SON, SON_DARK, 0.25 + 0.4 * Math.sin(v * 8 + u * 3)), w: f.legs(x, 1.07 - v * l, 0.5), uv: [u * 0.05, v * l], alt: lap(Math.atan2(x * (1 + 2 * v) + (u - 0.5) * (0.034 + 0.02 * v), 0.13 + 0.8 * v * l), v * l * 2, 0.006 + 0.02 * smooth(0, 0.35, v)) }), { crease: 70 });
  drumFace(p, 'dong', f.skin(0, 1.092, 0.021), vec(0, 0, 1), 0.046, T(1.09), 10, true);

  const flesh: Paint = (a, v) => mix(NG.skin, NG.warm, 0.2 + 0.2 * noise(a, v * 5));
  for (const [n, s] of SIDES) {
    // Không dựng đùi và gối vì sẽ đâm xuyên váy khi ngồi; váy lót ôm cẳng chân để quỳ vẫn kín và liền bàn chân.
    f.leg('vai', n, s, { y0: 0.32, y1: 0.08, r: [[0.32, 0.05], [0.08, 0.037]], color: () => SON_DARK, seg: 7, div: 2 });
    f.leg('da', n, s, { y0: 0.115, y1: 0.05, r: [[0.115, 0.032], [0.05, 0.03]], color: flesh, seg: 7, div: 2 });
    f.foot(n, s, { color: flesh, sole: '#7d5a3a', toes: '#e2a67f', strap: SON, k: 0.92 });
    // Tay áo loe ba phần, viền son.
    f.sleeve('voan', n, s, { end: 0.4, yoke: 0.86, r: (t) => [0.042 + 0.046 * smooth(0.45, 1, t), 0.046 + 0.059 * smooth(0.45, 1, t)], color: (a, v) => (v > 0.94 ? SON : mix(shirt(a, 1.4), NGA_DARK, 0.25 * Math.max(0, Math.sin(v * 20 + a * 2)))), shape: (a, v) => 1 + 0.05 * Math.sin(a * 5 + v * 4) * smooth(0.5, 1, v), seg: 12 });
    f.flesh(n, 0.27, flesh, 0.82);
    // Vòng đồng và băng quấn lòng bàn tay của người đánh trống ba đêm liền.
    p.tube('dong', [0.066, 0.05, 0.034].map((o, i) => ({ p: f.j(`hand${n}`, 0, o), r: i === 1 ? 0.032 : 0.029 })), { seg: 10, div: 4, w: [[`fore${n}`, 1]], color: (_, v) => mix(GOLD, '#8a6424', bump(v - 0.5, 0.12)), shape: (_, v) => 1 + 0.12 * Math.abs(Math.sin(v * 9)), start: 'flat', end: 'flat', group: `tay${n}` });
    f.hand(n, s, (_, v) => mix(NG.skin, NG.warm, 0.25 + 0.45 * smooth(0.7, 1, v)), { k: 0.93 });
    p.tube('voan', [{ p: f.j(`hand${n}`, 0, 0.004), r: [0.027, 0.034] }, { p: f.j(`hand${n}`, 0.002 * s, -0.03, 0.002), r: [0.0235, 0.041] }, { p: f.j(`hand${n}`, 0.004 * s, -0.05, 0.002), r: [0.0225, 0.0425] }], { seg: 9, div: 4, w: [[`hand${n}`, 1]], color: (a, v) => mix('#f3ead9', '#b8604c', 0.6 * smooth(0.15, 0.6, noise(a * 2, v * 4, s) + 0.25 * smooth(0.6, 1, v))), shape: (a, v) => 1 + 0.05 * ((v * 3 + a / TAU + 3) % 1), start: 'flat', end: 'flat', group: `ban${n}` });
  }

  f.neck((_, v) => mix(NG.skin, NG.warm, 0.18 + 0.45 * smooth(0.6, 1, v)), 0.82);
  // Chuỗi hạt đồng.
  for (let i = 0; i < 9; i++) { const a = wide(i / 8, -0.95, 0.95); p.blob('dong', arr(f.skin(a, f.h(0.965) - 0.05 * Math.cos(a * 1.4), 0.009)), i === 4 ? 0.0135 : 0.0085, { color: i % 2 ? GOLD : '#4f8f7c', w: [['chest', 1]], detail: 0, crease: 0, ao: 0 }); }

  const C = vec(0, f.J['head']!.y + 0.1, 0.008);
  const F = face(p, C, {
    ...NG, k: [0.97, 1, 1], jaw: 0.27, cheek: 0.004, nose: 0.85, chin: 0.009, blush: '#e07a62',
    eye: { w: 0.205, h: 0.128, low: 0.088, tilt: -0.006, iris: '#5b3320', shine: 1.15 },
    // Mắt buồn: mí hơi sụp ở đuôi, mày nhướn vào giữa.
    lid: [0.1, 0.14], lash: '#160c0a', lashK: 0.95,
    brow: { color: '#2b1a16', h: 0.72, pts: [[0.15, 0.29, 0.03], [0.34, 0.3, 0.046], [0.56, 0.262, 0.036], [0.74, 0.185, 0.01]] },
    mouth: { color: '#b14f46', low: '#d3766a', w: 0.172, curve: 0.012, h: 1.2 },
  });
  // Tóc dài rẽ ngôi giữa, vành đồng, hai lọn trước ngực, suối tóc sau lưng.
  hairCap(p, C, { line: (l) => hairline(0.62, -0.02, -0.85)(l) - 0.0 + 0.1 * bump(l, 0.12), pole: [0, 1, -0.12], color: DEN, light: DEN_LIGHT, nu: 38, nv: 7, lift: 1.15 });
  // Suối tóc là vỏ kín: nửa đầu mặt ngoài, nửa sau vòng lại mặt trong.
  p.grid('toc', 34, 10, (u, v) => {
    const i = Math.round(u * 34);
    const out = i <= 22;
    const x = out ? i / 22 : 1 - (i - 22) / 12;
    const a = PI + (x - 0.5) * 2 * wide(v, 1.5, 0.95);
    const L = 0.66 + 0.05 * Math.cos((x - 0.5) * 3) - (out && x > 0 && x < 1 ? 0.05 * rand(i, 2) : 0.03);
    const y = C.y - 0.02 - v * L;
    const strand = i % 2;
    const R = wide(smooth(0, 0.35, v), 0.128, 0.142) + 0.05 * smooth(0.25, 0.6, v) + 0.006 * strand - (out ? 0 : 0.022 * Math.sin(x * PI));
    const q = vec(C.x + Math.sin(a) * R * wide(v, 1, 0.92), y, C.z + Math.cos(a) * R * wide(v, 0.98, 0.95) - 0.03 * bump(v - 0.75, 0.3) - 0.006);
    q.x += 0.01 * Math.sin(v * 6 + 0.4 * i) * v;
    const ch = smooth(0.06, 0.4, v);
    const sp = smooth(0.62, 1, v) * 0.6;
    return { p: q, c: mix(DEN, DEN_LIGHT, 0.15 + 0.4 * strand + 0.25 * bump(v - 0.12, 0.1)), w: [['head', 1 - ch], ['chest', ch * (1 - sp)], ['spine', ch * sp]], uv: [a * 0.13, y] };
  }, { group: 'toc', crease: 32 });
  const hang = (t: number): Weights => [['head', 1 - smooth(0.15, 0.6, t)], ['chest', smooth(0.15, 0.6, t)]];
  for (const s of [1, -1]) {
    lock(p, C, [[0.01 * s, 0.13, 0.08], [0.06 * s, 0.11, 0.094], [0.1 * s, 0.05, 0.076], [0.113 * s, -0.02, 0.06], [0.107 * s, -0.09, 0.062]], 0.0135, DEN, DEN_LIGHT, { div: 8, seg: 5 });
    lock(p, C, [[0.106 * s, 0.02, 0.03], [0.118 * s, -0.07, 0.03], [0.108 * s, -0.16, 0.052], [0.112 * s, -0.25, 0.1], [0.096 * s, -0.33, 0.122], [0.102 * s, -0.43, 0.128]], 0.017, DEN, DEN_LIGHT, { w: hang, div: 9, seg: 5, group: 'lontruoc', tip: 0.3, flat: 0.45 });
    p.tube('dong', [{ p: [C.x + 0.1 * s, C.y - 0.355, C.z + 0.124], r: 0.0135 }, { p: [C.x + 0.099 * s, C.y - 0.38, C.z + 0.127], r: 0.0125 }], { seg: 7, div: 2, w: [['chest', 1]], color: GOLD, shape: (_, v) => 1 + 0.12 * bump(v - 0.5, 0.25), start: 'flat', end: 'flat' });
    p.blob('dong', [C.x + 0.104 * s, C.y - 0.058, C.z + 0.002], [0.008, 0.014, 0.008], { color: GOLD, w: [['head', 1]], detail: 0, ao: 0, crease: 0 });
  }
  p.grid('dong', 26, 3, (u, v) => {
    const a = (u - 0.5) * TAU;
    const y = 0.066 + 0.014 * Math.cos(a) + (v - 0.5) * 0.022;
    const k = Math.sqrt(1 - (y / 0.155) ** 2);
    return { p: vec(Math.sin(a) * 0.1295 * k, y, Math.cos(a) * 0.1385 * k - 0.004).add(C), c: v === 0 || v === 1 ? '#a8782c' : GOLD, w: [['head', 1]], uv: [a * 0.12, y] };
  }, { group: 'dau', crease: 40, flip: true });
  drumFace(p, 'dong', vec(0, C.y + 0.082, C.z + 0.131), vec(0, 0.35, 1), 0.024, [['head', 1]], 8, true);
  // Búi nhỏ sau đỉnh đầu, hai trâm đồng.
  const ax = vec(0, 0.85, -0.5).normalize();
  const B = vec(0, C.y + 0.142, C.z - 0.055);
  bun(p, B, [0.06, 0.052, 0.058], ax, DEN, DEN_LIGHT);
  for (const s of [1, -1]) p.tube('dong', [{ p: [B.x - 0.03 * s, B.y - 0.02, B.z], r: 0.003 }, { p: [B.x + 0.085 * s, B.y + 0.03, B.z - 0.005], r: 0.004 }, { p: [B.x + 0.1 * s, B.y + 0.036, B.z - 0.005], r: 0.0095 }], { seg: 5, div: 5, w: [['head', 1]], color: GOLD, group: 'dau', end: 'round', front: [0, 1, 0] });
  void F;

  humanClips(p, { base: { armL: [-0.05, 0, 0.1], armR: [-0.05, 0, -0.1], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] }, stride: 0.45 }, [...PEOPLE, 'run', 'atk2'], b.hip);
  p.mould(['sit', 'knock-sit']);
  return p;
}
