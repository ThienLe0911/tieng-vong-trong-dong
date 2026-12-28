/** Ba người làng khác hẳn nhau: bác hàng xóm già bụng phệ, người đàn bà khăn mỏ quạ, trai làng đóng khố xăm mình. */
import { HUMAN, humanClips } from './human.ts';
import { Figure, PI, SIDES, TAU, arr, bun, face, hairCap, hairline, lock, paint, vec, wide, type Paint } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Tone, type Weights } from './sculpt.ts';
import { PEOPLE, teeth } from './tram-ngan.ts';

const BASE = { base: { armL: [0, 0, 0.1] as V3, armR: [0, 0, -0.1] as V3, foreL: [-0.25, 0, 0] as V3, foreR: [-0.25, 0, 0] as V3 }, stride: 0.7 };
const HEAD: Weights = [['head', 1]];
const hipW: Weights = [['hips', 1]];
const STRAW = '#dcc184';
const STRAW_DARK = '#8f7038';

/** Nón lá: vành nan, chóp nhọn, quai vải. */
function cone(p: Sculpt, C: ReturnType<typeof vec>, tip: number, r: number, ribs: number, tilt = 0.1) {
  const h = tip - (C.y + 0.075);
  const at = (a: number, k: number, off = 0) => {
    const y = C.y + 0.075 + h * (1 - k) + off;
    return vec(C.x + Math.sin(a) * r * k, y - tilt * Math.cos(a) * k * 0.35, C.z - 0.01 + Math.cos(a) * r * k);
  };
  const col = (a: number, k: number) => mix(STRAW_DARK, STRAW, 0.75 + 0.22 * Math.cos(a * ribs) - 0.6 * bump(((k * 9) % 1) - 0.5, 0.12) + 0.2 * noise(a * 3, k * 8));
  p.grid('rom', ribs, 7, (u, v) => ({ p: at(u * TAU, v ** 0.9), c: col(u * TAU, v), w: HEAD, uv: [u * TAU * r * 0.6, v * r] }), { group: 'non', crease: 50, ao: 0.3 });
  p.grid('rom', ribs, 2, (u, v) => ({ p: at(u * TAU, 1 - v * 0.62, -0.012 * (1 + v)), c: mix(STRAW_DARK, '#4a3818', 0.3 + 0.6 * v), w: HEAD, uv: [u * TAU * r * 0.6, v * r] }), { group: 'non', crease: 50, ao: 0.3 });
  p.tube('rom', Array.from({ length: 17 }, (_, i) => ({ p: arr(at((i / 16) * TAU, 1, -0.004)), r: 0.0065 })), { seg: 3, div: 18, w: HEAD, color: '#a98a4c', group: 'non', front: [0, 1, 0] });
  for (const s of [1, -1]) p.tube('vai', [{ p: [C.x + s * 0.13, C.y + 0.11, C.z], r: [0.009, 0.004] }, { p: [C.x + s * 0.113, C.y - 0.02, C.z + 0.03], r: [0.009, 0.004] }, { p: [C.x + s * 0.07, C.y - 0.11, C.z + 0.06], r: [0.009, 0.004] }, { p: [C.x, C.y - 0.142, C.z + 0.07], r: [0.009, 0.004] }], { seg: 4, div: 7, w: HEAD, color: '#7a2f28', group: 'quai' });
}

// ---------- Bác hàng xóm ----------
export function buildHangXom(id: string): Sculpt {
  const p = new Sculpt(id);
  const S = { skin: '#b9764a', warm: '#8f4a2e' };
  const f = new Figure(p, HUMAN, {
    // Bụng phệ, vai xuôi.
    w: [1.06, 1.12, 1.36, 1.38, 1.22, 1.06, 0.98, 0.95, 1.05, 1.1], d: [1.08, 1.2, 1.62, 1.72, 1.5, 1.2, 1.08, 1.05, 1.1, 1.1], z: [0.004, 0.016, 0.036, 0.042, 0.026, 0.008, 0, 0, 0, 0],
    fold: () => 1,
  });
  const NAVEL = f.h(0.2);
  const flesh: Paint = (a, v) => mix(S.skin, S.warm, 0.3 + 0.35 * noise(a * 2, v * 8));
  f.wrap('da', { nu: 12, nv: 10, a0: -1.05, a1: 1.05, y0: 0.93, color: (a, y) => mix(mix(S.skin, S.warm, 0.25 + 0.3 * fbm(a * 3, y * 8) + 0.5 * bump(a, 0.05) * smooth(f.h(0.95), f.h(0.5), y) * 0.5), '#4a2214', 0.85 * bump(a, 0.045) * bump(y - NAVEL, 0.014) + 0.5 * (bump(a - 0.62, 0.07) + bump(a + 0.62, 0.07)) * bump(y - f.h(0.68), 0.018)) });
  // Áo cánh nâu phanh ngực, hai vạt lệch.
  const ao: (a: number, y: number) => Tone = (a, y) => mix(mix('#2f3b46', '#5b7185', 0.65 + 0.7 * noise(a * 4, y * 9, 2) + 0.25 * Math.sin(y * 34 + a * 6)), '#93a9b8', 0.25 * smooth(1.2, 1.42, y));
  const open = (y: number) => wide(smooth(0.78, 1.4, y), 0.66, 0.36) + 0.035 * Math.sin(y * 23);
  p.grid('vai', 20, 9, (u, v) => {
    const y = wide(v, 0.79, f.y1 - 0.008);
    const a = open(y) + u * (TAU - 2 * open(y));
    const m = 0.016 + 0.012 * Math.sin(a * 7) * smooth(1.1, 0.8, y) + 0.02 * smooth(0.95, 0.79, y) + 0.006 * noise(a * 5, y * 16);
    return { p: f.skin(a, y, m), c: u < 0.02 || u > 0.98 ? '#26313b' : ao(a, y), w: f.trunk(y), uv: [a * 0.17, y] };
  }, { crease: 75, flip: true });
  for (const s of [1, -1]) f.strip('vai', [0.785, 0.9, 1.02, 1.15, 1.28, 1.38, 1.44].map((y) => [s * open(y), y] as const), [0.012, 0.007], '#26313b', { off: 0.02, div: 10, seg: 5 });
  f.neck((_, v) => mix(S.skin, S.warm, 0.4 + 0.3 * v), 1.12);
  // Quần nâu buộc dải, xắn thấp cao lệch nhau.
  p.tube('vai', [{ p: [0, 0.95, 0.03], r: [0.186, 0.17] }, { p: [0, 0.9, 0.02], r: [0.205, 0.18] }, { p: [0, 0.83, 0.004], r: [0.2, 0.15] }, { p: [0, 0.79, 0], r: [0.16, 0.11] }], { seg: 14, div: 4, w: hipW, color: paint('#33271d', '#6b4c33', 2), end: 'round', start: 'flat' });
  p.tube('vai', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return { p: [Math.sin(a) * 0.196, 0.93 - 0.012 * Math.cos(a), 0.025 + Math.cos(a) * 0.18] as V3, r: [0.014, 0.01] as [number, number] }; }), { seg: 5, div: 20, w: hipW, color: '#a23f2d', front: [0, 1, 0] });
  for (const [x, l] of [[0.02, 0.2], [-0.015, 0.15]] as const) p.tube('vai', [{ p: [x, 0.93, 0.21], r: [0.016, 0.005] }, { p: [x * 1.6, 0.86, 0.218], r: [0.018, 0.005] }, { p: [x * 2.2, 0.93 - l, 0.2], r: [0.02, 0.004] }], { seg: 4, div: 4, w: hipW, color: '#a23f2d', end: 'flat' });
  for (const [n, s] of SIDES) {
    const y1 = s > 0 ? 0.33 : 0.22;
    f.leg('vai', n, s, { y1, r: [[0.86, 0.108], [0.72, 0.104], [0.6, 0.092], [0.42, 0.074], [y1, 0.076]], color: paint('#33271d', '#6b4c33', 3), shape: (a, v) => 1 + 0.03 * Math.sin(v * 34 + Math.sin(a) * 2.2), seg: 9, div: 9 });
    p.tube('vai', [0.02, 0, -0.02].map((o, i) => ({ p: [f.J[`shin${n}`]!.x, y1 + o, 0] as V3, r: i === 1 ? 0.08 : 0.074 })), { seg: 9, div: 2, w: [[`shin${n}`, 1]], color: '#80604a', start: 'flat', end: 'flat', group: `chan${n}` });
    f.leg('da', n, s, { y0: y1 + 0.05, y1: 0.05, r: [[0.4, 0.055], [0.28, 0.058], [0.15, 0.04], [0.05, 0.036]], color: flesh, seg: 8, div: 6 });
    f.foot(n, s, { color: flesh, sole: '#8a6d3e', toes: '#a5663f', strap: '#5a3b22', k: 1.06 });
    f.sleeve('vai', n, s, { end: 0.36, r: (t) => wide(t, 0.063, 0.071), color: (a, v) => ao(a, 1.2 + v * 0.3), shape: (a, v) => 1 + 0.05 * Math.sin(v * 22 + Math.sin(a) * 2) * smooth(0.4, 0.9, v), seg: 10, div: 9 });
    f.flesh(n, 0.3, flesh, 1.12, { seg: 8 });
    f.hand(n, s, flesh, { k: 1.1, seg: 4 });
  }
  // Bầu nước đeo hông.
  p.blob('go', [0.215, 0.83, 0.03], [0.05, 0.062, 0.05], { color: (d) => mix('#7a4a22', '#c88a42', 0.5 + 0.5 * d.y), w: hipW, detail: 1 });
  p.tube('go', [{ p: [0.215, 0.875, 0.03], r: 0.028 }, { p: [0.212, 0.92, 0.03], r: 0.024 }, { p: [0.21, 0.945, 0.03], r: 0.011 }], { seg: 7, div: 4, w: hipW, color: '#c88a42', end: 'flat' });

  const C = vec(0, f.J['head']!.y + 0.1, 0.012);
  const F = face(p, C, {
    ...S, k: [1.1, 0.98, 1.04], jaw: 0.02, cheek: 0.012, nose: 1.45, chin: 0.006, age: 0.7, blush: '#c4502f', nu: 20, nv: 12,
    eye: { w: 0.17, h: 0.085, low: 0.05, tilt: -0.015, iris: '#3a2214' }, lid: [0.22, 0.16], lash: '#2c1b14', lashK: 0.8,
    brow: { color: '#8a857e', h: 1.25, pts: [[0.15, 0.25, 0.04], [0.36, 0.33, 0.06], [0.58, 0.29, 0.045], [0.74, 0.19, 0.012]] },
    mouth: { color: '#9c4a3a', w: 0.22, curve: 0.05, h: 1 },
  });
  hairCap(p, C, { line: hairline(0.5, -0.06, -0.72), color: '#6d6a66', light: '#c9c6c0', nu: 20, nv: 3, lift: 0.8, k: [1.08, 1, 1.02] });
  for (const s of [1, -1]) {
    lock(p, C, [[0.004 * s, -0.047, 0.137], [0.036 * s, -0.045, 0.133], [0.064 * s, -0.058, 0.118], [0.08 * s, -0.052, 0.105]], 0.0115, '#77736e', '#d8d5ce', { seg: 5, div: 6, group: 'ria' });
    F.cling();
  }
  for (let i = -2; i <= 2; i++) { const q = F.surf(i * 0.13, -0.84, 0.002).sub(C); lock(p, C, [arr(q), [q.x * 1.05, q.y - 0.02, q.z + 0.008], [q.x * 0.8, q.y - 0.05 + Math.abs(i) * 0.008, q.z + 0.006]], 0.0095, '#77736e', '#d8d5ce', { div: 3, group: 'ria' }); F.cling(); }
  cone(p, C, 1.89, 0.33, 18);
  humanClips(p, BASE, PEOPLE, HUMAN.hip);
  return p;
}

// ---------- Người đàn bà ----------
/** `ba`: bà cụ tóc bạc, người đẫy, áo nâu sẫm, vấn khăn, đeo túi trầu; ngược lại là chị hàng rau trẻ, chít khăn mỏ quạ, cắp giỏ. */
export function buildLangNu(id: string, ba = false): Sculpt {
  const p = new Sculpt(id);
  const S = ba ? { skin: '#c18a63', warm: '#8f5638' } : { skin: '#dca071', warm: '#b56a47' };
  const f = new Figure(p, HUMAN, { w: ba ? [1.3, 1.36, 1.36, 1.3, 1.22, 1.12, 1.0, 0.92, 0.9, 0.9] : [1.0, 1.02, 0.94, 0.9, 0.92, 0.9, 0.82, 0.8, 0.84, 0.88], d: ba ? [1.36, 1.5, 1.6, 1.56, 1.48, 1.4, 1.24, 1.12, 1.0, 0.94] : [1.02, 1.02, 0.98, 0.98, 1.1, 1.14, 0.98, 0.95, 0.9, 0.9], fold: (a, y) => 1 + 0.012 * noise(Math.sin(a) * 5, y * 13 + a, 3) });
  const YEM = ba ? '#e6dcc4' : '#c0503c';
  f.wrap('vai', { nu: 20, nv: 11, y0: ba ? 0.965 : 0.9, color: (a, y) => mix(YEM, ba ? '#a3967a' : '#7e2c22', 0.3 + 0.4 * noise(a * 5, y * 10)) });
  // Cổ yếm và khoảng da hở.
  p.grid('da', 8, 4, (u, v) => {
    const a = (u - 0.5) * 2.5;
    const y = wide(v, f.h(0.8) + 0.1 * Math.abs(u - 0.5) * 2, f.h(0.985));
    return { p: f.skin(a, y, 0.004), c: mix(S.skin, S.warm, 0.25 + 0.3 * (1 - v)), w: f.trunk(y) };
  }, { flip: true });
  // Áo tứ thân nâu non, hai vạt trước buộc chéo, viền sáng.
  const NON = ba ? '#6b3a35' : '#8d6a3c';
  const ao: (a: number, y: number) => Tone = (a, y) => mix(mix(ba ? '#2c1719' : '#4a3520', NON, 0.7 + 0.6 * noise(a * 4, y * 8) + 0.2 * Math.sin(a * 9 + y * 12)), ba ? '#8d5148' : '#c9a468', 0.3 * smooth(1.2, 1.42, y));
  const open = (y: number) => wide(smooth(1.0, 1.42, y), ba ? 0.1 : 0.12, ba ? 0.3 : 0.62);
  p.grid('vai', 20, 9, (u, v) => {
    const y = wide(v, 0.94, f.y1 - 0.006);
    const a = open(y) + u * (TAU - 2 * open(y));
    return { p: f.skin(a, y, 0.014 + 0.005 * Math.sin(a * 6 + y * 20)), c: ao(a, y), w: f.trunk(y), uv: [a * 0.16, y] };
  }, { crease: 75, flip: true });
  for (const s of [1, -1]) f.strip('vai', [1.0, 1.1, 1.2, 1.3, 1.38, 1.44].map((y) => [s * open(y), y] as const), [0.013, 0.006], '#e0c48c', { off: 0.018, div: 8 });
  // Váy đụp đen gấu cạp đỏ, hai vạt áo buông trước, vạt sau.
  f.skirt('vai', {
    y0: 0.98, y1: 0.16, nu: 22, nv: 7, bands: [0.86, 0.91], at: (v) => [(ba ? 0.195 : 0.14) + (ba ? 0.05 : 0.12) * v ** 0.75, (ba ? 0.178 : 0.112) + (ba ? 0.05 : 0.12) * v ** 0.75, -0.002], pleat: (a, v) => 0.06 * v * Math.sin(a * 8 + 0.6),
    color: (a, v) => (!ba && v > 0.91 ? '#8a2f28' : !ba && v > 0.86 ? '#d8b066' : mix(ba ? '#1d1712' : '#17181f', ba ? '#5b4a3a' : '#3d4354', 0.45 + 0.45 * Math.sin(a * 8 + 0.6) + 0.2 * noise(a * 3, v * 5))),
  });
  f.skirt('vai', { a0: PI - 1.15, a1: PI + 1.15, y0: 0.98, y1: 0.46, nu: 10, nv: 4, bands: [0.94], k: 0.8, at: (v) => [(ba ? 0.214 : 0.156) + (ba ? 0.05 : 0.11) * v ** 0.8, (ba ? 0.197 : 0.128) + (ba ? 0.05 : 0.115) * v ** 0.8, -0.004], pleat: (a, v) => 0.05 * v * Math.sin(a * 6), color: (a, v) => (v > 0.94 ? '#e0c48c' : ao(a, 1 - v * 0.5)) });
  for (const s of [1, -1]) p.grid('vai', 3, 6, (u, v) => {
    const x = s * (0.03 + 0.045 * v) + (u - 0.5) * (0.05 + 0.055 * v);
    const y = 0.96 - v * (s > 0 ? 0.42 : 0.34);
    return { p: vec(x, y, (ba ? 0.2 : 0.13) + (ba ? 0.05 : 0.1) * v ** 0.7 + 0.008 * Math.sin(u * 6 + v * 4)), c: v > 0.93 ? '#e0c48c' : ao(u * 2, y), w: f.legs(x, y, 0.8), uv: [x, y] };
  }, { crease: 70 });
  // Thắt lưng hoa lý và hồng, nơ buông.
  f.wrap('vai', { nu: 20, nv: 3, y0: 0.955, y1: 1.02, off: 0.022, color: (_, y) => (ba ? '#a8894f' : y > 0.99 ? '#d8708a' : '#8fb05a'), crease: 50 });
  if (!ba) for (const [x, l, c] of [[0.03, 0.3, '#8fb05a'], [-0.03, 0.24, '#d8708a'], [0.0, 0.2, '#8fb05a']] as const) p.grid('vai', 1, 5, (u, v) => ({ p: vec(x * (1 + v) + (u - 0.5) * 0.036, 0.985 - v * l, 0.15 + 0.095 * v ** 0.7 + 0.006 * Math.sin(v * 7)), c: mix(c, '#3d3a24', 0.2 + 0.2 * Math.sin(v * 9)), w: f.legs(x, 0.985 - v * l, 0.6) }), { crease: 70 });
  const flesh: Paint = (a, v) => mix(S.skin, S.warm, 0.25 + 0.25 * noise(a * 2, v * 6));
  for (const [n, s] of SIDES) {
    // Không dựng đùi vì sẽ đâm xuyên váy khi ngồi; váy lót ôm cẳng chân để quỳ vẫn kín và liền bàn chân.
    f.leg('vai', n, s, { y0: 0.34, y1: 0.13, r: [[0.34, 0.054], [0.13, 0.04]], color: () => (ba ? '#3a2f25' : '#282c38'), seg: 7, div: 2 });
    f.leg('da', n, s, { y0: 0.155, y1: 0.05, r: [[0.155, 0.035], [0.05, 0.031]], color: flesh, seg: 7, div: 2 });
    f.foot(n, s, { color: flesh, sole: '#6b4a2c', toes: '#cf9268', strap: '#8a2f28', k: 0.92 });
    f.sleeve('vai', n, s, { end: 0.47, yoke: 0.88, r: (t) => (ba ? 0.066 : 0.05) + 0.012 * smooth(0.4, 1, t), color: (a, v) => (v > 0.95 ? '#e0c48c' : ao(a, 1 + v)), shape: (a, v) => 1 + 0.05 * Math.sin(v * 30 + Math.sin(a) * 2) * smooth(0.35, 0.8, v), seg: 9, div: 12 });
    f.flesh(n, 0.4, flesh, 0.9, { seg: 8 });
    f.hand(n, s, flesh, { k: 0.93, seg: 4 });
  }
  // Giỏ tre bên hông.
  const gio = (y: number) => 0.075 + 0.028 * Math.sin((y - 0.72) * 14);
  if (!ba) p.grid('rom', 14, 7, (u, v) => { const a = u * TAU; const y = 0.72 + v * 0.17; const m = 1 + 0.05 * Math.cos(a * 14 + (Math.round(v * 7) % 2) * PI); return { p: vec(-0.225 + Math.sin(a) * gio(y) * m, y, 0.01 + Math.cos(a) * gio(y) * m), c: mix(STRAW_DARK, STRAW, Math.round(v * 7) % 2 ? 0.8 : 0.45), w: hipW, uv: [a * 0.08, y] }; }, { crease: 30, flip: true, group: 'gio' });
  if (ba) {
    // Túi trầu thêu bên hông.
    p.blob('vai', [-0.275, 0.84, 0.05], [0.045, 0.065, 0.05], { color: (d) => mix('#b03a48', '#5e1c2a', 0.5 - 0.5 * d.y), w: hipW, detail: 2, dent: (d) => 1 - 0.35 * smooth(0.3, 1, d.y), group: 'gio' });
    p.tube('da-thuoc', [{ p: [-0.235, 0.985, 0.05], r: 0.005 }, { p: [-0.275, 0.89, 0.05], r: 0.005 }], { seg: 4, div: 2, w: hipW, color: '#d8b066', group: 'gio' });
  } else for (let i = 0; i < 4; i++) p.blob('la', [-0.225 + 0.045 * Math.sin(i * 2.4), 0.9 + 0.012 * (i % 2), 0.01 + 0.045 * Math.cos(i * 2.4)], [0.034, 0.03, 0.034], { color: i % 2 ? '#6fa040' : '#8dbb52', w: hipW, detail: 1, dent: (d) => 1 + 0.25 * noise(d.x * 4 + i, d.y * 4, d.z * 4), group: 'gio' });

  f.neck((_, v) => mix(S.skin, S.warm, 0.25 + 0.4 * smooth(0.5, 1, v)), 0.86);
  const C = vec(0, f.J['head']!.y + 0.1, 0.008);
  if (ba) face(p, C, {
    ...S, k: [1.06, 0.95, 1.02], jaw: 0.2, cheek: 0.014, nose: 1.1, blush: '#b8543f', nu: 18, nv: 12, age: 0.8,
    eye: { w: 0.17, h: 0.08, low: 0.06, tilt: -0.015, y: -0.01 }, lid: [0.3, 0.2], lashK: 0.6,
    brow: { color: '#a8a29a', h: 0.6, pts: [[0.16, 0.215, 0.03], [0.36, 0.255, 0.036], [0.58, 0.225, 0.03], [0.74, 0.15, 0.01]] },
    mouth: { color: '#8c2f2c', w: 0.19, curve: 0.045, h: 0.9 }, ear: null,
  });
  else face(p, C, {
    ...S, k: [1.02, 0.96, 1], jaw: 0.14, cheek: 0.009, nose: 0.95, blush: '#d4573f', nu: 20, nv: 13, age: 0.22,
    eye: { w: 0.18, h: 0.1, low: 0.07, tilt: 0.012 }, lid: [0.14, 0.08], lashK: 0.9,
    brow: { color: '#2b1a16', h: 0.72, pts: [[0.16, 0.225, 0.034], [0.36, 0.268, 0.046], [0.58, 0.25, 0.034], [0.74, 0.18, 0.01]] },
    mouth: { color: '#a83c36', w: 0.19, curve: 0.034, h: 1.05 }, ear: null,
  });
  if (ba) {
    // Tóc bạc rẽ ngôi, khăn nhung vấn quanh đầu, búi thấp sau gáy.
    hairCap(p, C, { line: (l) => 0.74 + 0.05 * bump(l, 0.1) - 0.3 * smooth(0.3, 1.05, l) - 0.75 * smooth(1.05, 1.6, l), pole: [0, 1, 0.05], color: '#8f8a84', light: '#eeeae2', nu: 22, nv: 4, lift: 0.9 });
    p.tube('vai', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU + PI; return { p: arr(C.clone().add(vec(Math.sin(a) * 0.099, 0.092 - 0.006 * Math.cos(a), Math.cos(a) * 0.106 - 0.006))), r: [0.03, 0.022] as [number, number] }; }), { seg: 6, div: 18, w: HEAD, front: [0, 1, 0], group: 'dau', color: (a, v) => mix('#2a1c2c', '#5d3f5c', 0.4 + 0.5 * Math.sin(v * 90 + a * 2)) });
    bun(p, vec(0, C.y - 0.03, C.z - 0.135), [0.045, 0.045, 0.04], vec(0, 0.2, -1).normalize(), '#8f8a84', '#eeeae2', 1);
  } else {
    // Khăn mỏ quạ: chóp nhọn giữa trán, trùm tai, thắt sau gáy; lộ hai mái tóc rẽ.
    hairCap(p, C, { line: (l) => 0.66 + 0.06 * bump(l, 0.1) - 0.34 * smooth(0.3, 1.05, l) - 0.5 * smooth(1.05, 1.5, l), pole: [0, 1, 0.1], color: '#17110f', light: '#43302a', nu: 26, nv: 4, lift: 0.7 });
    const kh = (l: number) => (l < 1.3 ? 0.9 - 0.2 * bump(l, 0.16) - 0.28 * smooth(0.25, 0.9, l) - 1.05 * smooth(0.85, 1.3, l) : -0.43 - 0.42 * smooth(1.4, 2.2, l));
    hairCap(p, C, { line: kh, pole: [0, 1, -0.2], color: '#15161d', light: '#3b4257', nu: 30, nv: 6, lift: 1.5, k: [1.1, 1.045, 1.09], mat: 'vai' });
    const kn = vec(0, C.y - 0.075, C.z - 0.15);
    p.blob('vai', arr(kn), [0.028, 0.02, 0.02], { color: '#22263a', w: HEAD, detail: 1, group: 'dau' });
    for (const s of [1, -1]) p.grid('vai', 2, 5, (u, v) => ({ p: vec(kn.x + s * (0.012 + 0.05 * v) + (u - 0.5) * (0.03 + 0.03 * v), kn.y - v * 0.15, kn.z - 0.012 - 0.02 * Math.sin(v * 3)), c: mix('#15161d', '#3b4257', 0.3 + 0.4 * Math.sin(v * 7 + u * 3)), w: [['head', 1 - 0.5 * v], ['chest', 0.5 * v]] }), { flip: true, group: 'khan' });
  }
  humanClips(p, BASE, PEOPLE, HUMAN.hip);
  return p;
}

// ---------- Trai làng ----------
export function buildLangNam(id: string): Sculpt {
  const p = new Sculpt(id);
  const S = { skin: '#c07a49', warm: '#8a4526' };
  const INK = '#25363f';
  const f = new Figure(p, HUMAN, { w: [0.92, 0.92, 0.98, 1.02, 1.1, 1.14, 1.1, 1.04, 1.12, 1.15], d: [0.95, 0.95, 0.98, 1.0, 1.1, 1.18, 1.18, 1.12, 1.15, 1.1], fold: (a, y) => {
    // Cơ ngực, múi bụng, xương bả vai.
    const F = Math.max(0, Math.cos(a));
    const pec = 0.07 * (bump(a - 0.5, 0.34) + bump(a + 0.5, 0.34)) * bump(y - 1.285, 0.075);
    const abs = 0.028 * (bump(a - 0.2, 0.13) + bump(a + 0.2, 0.13)) * (0.55 + 0.45 * Math.cos((y - 1.0) * 74)) * smooth(1.2, 1.15, y) * smooth(0.88, 0.94, y);
    const back = 0.045 * (bump(a - 2.55, 0.3) + bump(a + 2.55, 0.3)) * bump(y - 1.3, 0.09) - 0.035 * bump(Math.abs(a) - PI, 0.13) * smooth(0.95, 1.1, y);
    return 1 + pec * F ** 0.3 + abs + back - 0.025 * bump(a, 0.09) * smooth(0.95, 1.05, y);
  } });
  const flesh: Paint = (a, v) => mix(S.skin, S.warm, 0.22 + 0.3 * noise(a * 2, v * 6));
  f.wrap('da', { nu: 26, nv: 16, y0: 0.87, color: (a, y) => mix(mix(S.skin, S.warm, 0.3 - 5 * (f.fold(a, y) - 1.02) + 0.15 * fbm(a * 3, y * 8)), '#4a2214', 0.45 * (bump(a - 0.55, 0.05) + bump(a + 0.55, 0.05)) * bump(y - 1.262, 0.012)), crease: 80 });
  f.neck((_, v) => mix(S.skin, S.warm, 0.3 + 0.3 * v), 1.08);
  // Khố dài hoa văn buông trước sau.
  p.tube('vai', [{ p: [0, 0.945, 0], r: [0.142, 0.112] }, { p: [0, 0.87, -0.006], r: [0.165, 0.135] }, { p: [0, 0.79, -0.004], r: [0.15, 0.12] }, { p: [0, 0.75, 0], r: [0.1, 0.085] }], { seg: 16, div: 5, w: hipW, color: paint('#4a2018', '#a8452f', 2), end: 'round', start: 'flat' });
  for (const [y, c] of [[0.925, '#e6cd94'], [0.9, '#a8452f']] as const) p.tube('vai', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return { p: [Math.sin(a) * 0.158, y, Math.cos(a) * 0.126 - 0.003] as V3, r: 0.0135 }; }), { seg: 5, div: 18, w: hipW, color: (_, v) => mix(c, '#4a2018', 0.25 + 0.25 * Math.sin(v * 90)), front: [0, 1, 0] });
  for (const z of [1, -1]) {
    const L = z > 0 ? 0.46 : 0.34;
    const at = (u: number, v: number, off = 0) => vec((u - 0.5) * (0.15 + 0.03 * v), 0.915 - v * L, z * (0.135 + 0.055 * Math.sin(Math.min(1, v * 1.3) * 1.7) + 0.006 * Math.sin(u * 9 + v * 4) + off));
    p.grid('vai', 4, 8, (u, v) => { const q = at(u, v); return { p: q, c: v > 0.94 ? '#e6cd94' : Math.abs((v * 5) % 1) < 0.16 && v > 0.3 ? '#e6cd94' : mix('#4a2018', '#a8452f', 0.75 + 0.3 * Math.sin(u * 8)), w: f.legs(q.x, q.y, 0.65), uv: [q.x, q.y] }; }, { crease: 70, flip: z < 0 });
    teeth(p, 'vai', 6, (k, v) => { const q = at(z > 0 ? k : 1 - k, 0.66 - v * 0.09, 0.003); return { p: q, c: '#e6cd94', w: f.legs(q.x, q.y, 0.65) }; });
  }
  for (const [n, s] of SIDES) {
    f.leg('da', n, s, { y1: 0.05, r: [[0.86, 0.083], [0.72, 0.086], [0.56, 0.067], [0.46, 0.055], [0.4, 0.05], [0.28, 0.061], [0.14, 0.039], [0.05, 0.035]], color: (a, v) => mix(S.skin, S.warm, 0.25 + 0.35 * bump(v - 0.47, 0.04) + 0.2 * noise(a * 2, v * 9)), seg: 9, div: 11 });
    p.tube('dong', [0.105, 0.09, 0.075].map((y, i) => ({ p: [f.J[`shin${n}`]!.x, y, 0] as V3, r: i === 1 ? 0.047 : 0.043 })), { seg: 9, div: 2, w: [[`shin${n}`, 1]], color: '#d69a3c', start: 'flat', end: 'flat', group: `chan${n}` });
    f.foot(n, s, { color: flesh, sole: '#6d3b22', toes: '#ad6a3f', k: 1.05 });
    // Tay trần vạm vỡ, xăm vòng.
    f.sleeve('da', n, s, { end: 0.54, cap: 'flat', r: (t) => { const d = t * 0.54; return d < 0.3 ? [0.055 + 0.009 * bump(d - 0.13, 0.08), 0.056 + 0.011 * bump(d - 0.13, 0.08)] : [wide(smooth(0.33, 0.54, d), 0.051, 0.03), wide(smooth(0.33, 0.54, d), 0.052, 0.034)]; }, color: flesh, seg: 9, div: 14, yoke: 1.12 });
    // Vòng xăm trên bắp tay và bắp chân.
    const ring = (y: number, x: number, r: number, w: Weights, group: string) => {
      p.tube('da', [{ p: [x, y + 0.004, 0], r }, { p: [x, y - 0.004, 0], r }], { seg: 10, div: 1, w, color: INK, group });
      teeth(p, 'da', 7, (k, v) => ({ p: vec(x + Math.sin(k * TAU) * (r + 0.002), y - 0.008 - v * 0.02, Math.cos(k * TAU) * (r + 0.004)), c: INK, w }), false);
    };
    ring(f.J[`arm${n}`]!.y - 0.12, f.J[`arm${n}`]!.x + s * 0.006, 0.0665, [[`arm${n}`, 1]], `tay${n}`);
    ring(f.J[`arm${n}`]!.y - 0.17, f.J[`arm${n}`]!.x + s * 0.005, 0.0635, [[`arm${n}`, 1]], `tay${n}`);
    p.tube('dong', [0.055, 0.035, 0.015].map((o, i) => ({ p: f.j(`hand${n}`, 0, o), r: i === 1 ? 0.043 : 0.038 })), { seg: 9, div: 2, w: [[`fore${n}`, 1]], color: '#d69a3c', start: 'flat', end: 'flat', group: `tay${n}` });
    f.hand(n, s, flesh, { k: 1.1, seg: 4 });
  }
  // Mặt trời xăm trước ngực: hai vòng tròn và tám tia; dải răng cưa quanh bụng.
  const O = f.h(0.7);
  for (const r of [0.03, 0.062]) f.strip('da', Array.from({ length: 15 }, (_, i) => [Math.sin((i / 14) * TAU) * r * 5.6, O + Math.cos((i / 14) * TAU) * r] as const), [0.0035, 0.0012], INK, { off: 0.0015, seg: 3, div: 20 });
  p.faces('da', Array.from({ length: 10 }, (_, i) => {
    const at = (a: number, r: number) => ({ p: f.skin(Math.sin(a) * r * 5.6, O + Math.cos(a) * r, 0.0025), c: INK, w: f.trunk(O) });
    const a = (i / 10) * TAU;
    return [at(a + 0.2, 0.034), at(a, 0.057), at(a - 0.2, 0.034)];
  }), { ao: 0 });
  teeth(p, 'da', 22, (k, v) => { const y = f.h(0.24) + v * 0.024; return { p: f.skin(k * TAU - PI, y, 0.002), c: INK, w: f.trunk(y) }; });
  f.wrap('da', { nu: 24, nv: 1, y0: f.h(0.222), y1: f.h(0.232), off: 0.002, color: () => INK });
  // Vòng cổ nanh thú.
  for (let i = 0; i < 9; i++) { const a = wide(i / 8, -0.8, 0.8); const q = f.skin(a, f.h(0.93) - 0.06 * Math.cos(a * 1.7), 0.008); p.tube('vo-so', [{ p: arr(q), r: 0.007 }, { p: [q.x * 1.02, q.y - 0.022 - (i === 4 ? 0.012 : 0), q.z + 0.006], r: 0.0008 }], { seg: 4, div: 1, w: [['chest', 1]], color: '#efe4c8', ao: 0 }); }

  const C = vec(0, f.J['head']!.y + 0.1, 0.008);
  face(p, C, {
    ...S, k: [1.03, 1, 1.02], jaw: 0.06, cheek: 0.005, nose: 1.2, chin: 0.013, nu: 20, nv: 13, blush: '#b44f32',
    eye: { w: 0.18, h: 0.098, low: 0.068, tilt: 0.02 }, lashK: 0.8,
    brow: { color: '#1c1210', h: 1.15, pts: [[0.14, 0.19, 0.04], [0.36, 0.25, 0.058], [0.58, 0.25, 0.044], [0.76, 0.18, 0.012]] },
    mouth: { color: '#96442f', w: 0.21, curve: 0.022, h: 1 },
  });
  // Tóc ngắn dựng, khăn trán đỏ giắt lông chim.
  hairCap(p, C, { line: hairline(0.56, -0.08, -0.5), color: '#140f0e', light: '#4a3830', nu: 28, nv: 5, lift: 1.5 });
  for (let i = 0; i < 9; i++) {
    const a = rand(i, 1) * TAU;
    const t = 0.15 + 0.75 * rand(i, 2);
    const d = vec(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t));
    const o = [d.x * 0.115, d.y * 0.143, d.z * 0.123] as V3;
    lock(p, C, [o, [o[0] * 1.13, o[1] * 1.1, o[2] * 1.12 + 0.004], [o[0] * 1.24 + 0.012 * Math.sin(i), o[1] * 1.16, o[2] * 1.18 + 0.014]], 0.02, '#140f0e', '#4a3830', { div: 3, group: 'toc' });
  }
  p.grid('vai', 20, 2, (u, v) => { const a = (u - 0.5) * TAU; const y = 0.055 + 0.014 * Math.cos(a) + (v - 0.5) * 0.034; const k = Math.sqrt(1 - (y / 0.155) ** 2); return { p: vec(Math.sin(a) * 0.136 * k, y, Math.cos(a) * 0.146 * k - 0.004).add(C), c: mix('#c4402a', '#6d1e16', 0.3 + 0.3 * Math.sin(a * 5)), w: HEAD }; }, { group: 'dau', flip: true, crease: 60 });
  for (const [x, top, sw] of [[0.075, 1.89, 0.035], [0.1, 1.84, 0.075]] as const) p.grid('la', 4, 7, (u, v) => {
    const w = 0.024 * Math.sin(Math.min(1, v * 1.15 + 0.06) * PI) ** 0.7 + 0.002;
    const y = wide(v, C.y + 0.05, top);
    return { p: vec(x + sw * v ** 1.6 + (u - 0.5) * 2 * w, y - Math.abs(u - 0.5) * 0.02, C.z - 0.085 - 0.03 * v + 0.012 * (1 - Math.abs(u - 0.5) * 2)), c: u === 0.5 ? '#f3ead2' : v > 0.72 ? '#a8452f' : mix('#e9dfc4', '#8d9a8a', 0.5 + 0.5 * Math.sin(v * 24)), w: HEAD, uv: [u * 0.05, v * 0.2] };
  }, { group: 'long', crease: 30, ao: 0.3 });
  humanClips(p, BASE, PEOPLE, HUMAN.hip);
  return p;
}
