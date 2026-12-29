/** Hồ Tinh: người phụ nữ mặt cáo thật (mõm, tai, má lông), áo tím viền vàng, chín dải đuôi lửa xanh mềm. */
import * as THREE from 'three';
import { drumFace } from './an.ts';
import { SHAPES, type Shape } from '../../src/render/face.ts';
import { hoClips } from './ho-dong-tac.ts';
import { HUMAN } from './human.ts';
import { bend } from './mien.ts';
import { Figure, PI, SIDES, TAU, arr, bun, curve, hairCap, hairline, lock, vec, wide } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';
import { teeth } from './tram-ngan.ts';

const FUR = '#e07a35';
const FUR_DARK = '#8f3a1a';
const CREAM = '#fff0dc';
const INK = '#24100f';
const TIM = '#7a3a86';
const TIM_DARK = '#351640';
const TIM_LIGHT = '#b273b8';
const GOLD = '#f0bd58';
const FIRE = '#28cfc0';
const FIRE_DARK = '#127a8a';
const FIRE_LIGHT = '#c8fff0';
const HEAD: Weights = [['head', 1]];

export function buildHoTinh(id: string): Sculpt {
  const p = new Sculpt(id);
  const k = 1.12;
  const b = { ...HUMAN, hip: 0.94, torso: 0.5 };
  const f = new Figure(p, b, {
    fine: true,
    w: [0.96, 0.98, 0.84, 0.8, 0.86, 0.88, 0.86, 0.84, 0.86, 0.9], d: [1, 1, 0.86, 0.84, 1.02, 1.16, 1.0, 0.94, 0.9, 0.9],
    fold: (a, y) => 1 + 0.012 * noise(Math.sin(a) * 5, y * 12 + a, 3) + 0.016 * Math.sin(a * 12 + 1) * bump(y - 1.1, 0.06),
  });
  const silk = (n: number): Tone => mix(mix(TIM_DARK, TIM, smooth(-0.9, 0.15, n)), TIM_LIGHT, 0.75 * smooth(0.2, 1.1, n));
  f.wrap('vai', { nu: 24, nv: 11, y0: 0.9, color: (a, y) => silk(0.1 + (f.fold(a, y) - 1) * 26 + 0.35 * noise(a * 3, y * 9)) });
  // Ngực lông trắng và cổ áo chéo ba lớp.
  p.grid('long', 8, 6, (u, v) => {
    const y = wide(v, f.h(0.6), f.h(0.985));
    const half = 0.008 + (y - f.h(0.6)) * 0.42;
    const a = Math.asin(Math.max(-0.95, Math.min(0.95, ((u - 0.5) * 2 * half) / f.prof(y)[0]!)));
    return { p: f.skin(a, y, 0.006 + 0.008 * Math.cos(a * 3)), c: mix(CREAM, FUR, 0.12 + 0.3 * smooth(0.6, 1, Math.abs(u - 0.5) * 2)), w: f.trunk(y), uv: [a * 0.16, y] };
  }, { flip: true });
  for (const [off, r, c, d] of [[0.007, 0.022, '#e9d3b0', 0], [0.013, 0.021, '#a83246', 0.05], [0.019, 0.021, TIM_DARK, 0.1]] as const) for (const s of [1, -1])
    f.strip('vai', [[s * -0.22, f.h(0.5)], [s * d, f.h(0.59)], [s * (0.24 + d), f.h(0.74)], [s * (0.44 + d), f.h(0.87)], [s * (0.9 + d), f.h(0.95)], [s * 1.8, f.h(0.985)], [s * PI, f.h(0.99)]], [r, 0.007], (a) => (off > 0.018 && Math.abs(a) > 1.05 && Math.abs(a) < 2.1 ? GOLD : c), { off, div: 11 });
  // Đai rộng thêu, khóa mặt trống, dây tua.
  f.wrap('vai', { nu: 24, nv: 4, y0: 1.0, y1: 1.12, off: 0.015, color: (_, y) => (y < 1.012 || y > 1.108 ? GOLD : mix('#a83246', '#4d1022', 0.35 + 0.4 * Math.sin(y * 220))), crease: 50 });
  teeth(p, 'vai', 24, (q, v) => ({ p: f.skin(q * TAU - PI, 1.028 + v * 0.055, 0.0175), c: GOLD, w: f.trunk(1.05) }));
  drumFace(p, 'dong', f.skin(0, 1.06, 0.026), vec(0, 0, 1), 0.058, f.trunk(1.06), 12, true);
  // Váy: tầng trong lửa cam, tầng ngoài tím xẻ trước, vạt sau quét đất.
  f.skirt('vai', { y0: 0.86, y1: 0.05, nu: 26, nv: 5, bands: [0.9], at: (v) => [0.17 + 0.06 * v, 0.14 + 0.07 * v, 0], pleat: (a, v) => 0.08 * (0.3 + v) * Math.sin(a * 11), color: (a, v) => (v > 0.9 ? GOLD : mix('#4d1022', '#c4483a', 0.5 + 0.45 * Math.sin(a * 11))) });
  f.skirt('vai', {
    y0: 1.03, y1: 0.09, a0: 0.3, a1: TAU - 0.3, nu: 32, nv: 9, bands: [0.93, 0.955], at: (v) => { const t = v ** 0.8; return [0.142 + 0.15 * t, 0.115 + 0.17 * t, -0.03 * v]; }, pleat: (a, v) => 0.075 * (0.2 + v) * Math.sin(a * 9 + 0.5),
    hem: (a) => -0.02 + 0.09 * bump(Math.abs(a - PI) - (PI - 0.3), 0.5) * -1, color: (a, v) => (v > 0.955 ? '#a83246' : v > 0.93 || Math.abs(a - PI) > PI - 0.36 ? GOLD : silk(Math.sin(a * 9 + 0.5) + 0.4 * noise(a * 4, v * 6) - 0.2 * v)),
  });
  // Mây lửa thêu trên vạt.
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const y = 0.62 - i * 0.17;
    const v = (1.03 - y) / 0.96;
    const t = v ** 0.8;
    const at = (a: number, dy: number): V3 => { const m = 1 + 0.075 * (0.2 + v) * Math.sin(a * 9 + 0.5); return [Math.sin(a) * (0.142 + 0.15 * t) * m * 1.012, y + dy, Math.cos(a) * (0.115 + 0.17 * t) * m * 1.012 - 0.03 * v]; };
    const c = s * (0.95 + 0.1 * (i % 2));
    p.tube('vai', Array.from({ length: 8 }, (_, j) => { const q = j / 7; const an = q * 7.2; const r = 0.05 * (1 - q * 0.75); const P = at(c + (Math.cos(an) * r) / 0.24, Math.sin(an) * r); return { p: P, r: [0.006, 0.003] as [number, number], w: f.legs(P[0], P[1]) }; }), { seg: 3, div: 11, color: GOLD, front: [s, 0, 0.6], ao: 0 });
  }

  // Gấu váy có năm vạt mềm đi chậm hơn chân.
  const HEM = [0.75, -0.75, 2.1, PI, -2.1];
  HEM.forEach((a, i) => { p.bone(`vat${i}`, 'hips', [Math.sin(a) * 0.15, -0.12, Math.cos(a) * 0.13]); p.loose.add(`vat${i}`); });
  p.weigh((v, was) => {
    const t = 0.9 * smooth(0.72, 0.2, v.y);
    const a = Math.atan2(v.x, v.z);
    const near = HEM.map((h) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) / 1.5) ** 2);
    const sum = near.reduce((x, y) => x + y, 0) || 1;
    return [...was.map(([n, q]) => [n, q * (1 - t)] as [string, number]), ...near.map((q, i) => [`vat${i}`, (q / sum) * t] as [string, number])];
  }, 8);

  // ---------- Tay: áo phượng rộng, bàn tay lông sẫm, vuốt ngà ----------
  for (const [n, s] of SIDES) {
    f.sleeve('vai', n, s, { end: 0.33, yoke: 0.86, r: (t) => [0.05 - 0.004 * t, 0.054], color: (a, v) => silk(Math.sin(v * 26 + a * 2) * 0.6 + 0.1), shape: (a, v) => 1 + 0.04 * Math.sin(v * 26 + a * 2) * smooth(0.35, 0.8, v), seg: 11, div: 13 });
    const F = f.J[`fore${n}`]!;
    // Ống loe thõng về sau.
    p.grid('vai', 16, 7, (u, v) => {
      const a = u * TAU;
      const back = Math.max(0, -Math.cos(a));
      const r = 0.05 + 0.055 * v;
      const y = F.y + 0.06 - v * (0.27 + 0.2 * back ** 2);
      return { p: vec(F.x + Math.sin(a) * r * (1 - 0.15 * back), y, F.z + Math.cos(a) * (r + 0.05 * v * back)), c: v > 0.93 ? GOLD : v > 0.8 ? '#a83246' : silk(0.7 * Math.sin(a * 5 + v * 4)), w: f.armW(n, y), uv: [a * 0.08, y] };
    }, { group: `ong${n}`, crease: 70 });
    p.bone(`ong${n}`, `fore${n}`, [0, -0.02, -0.03]);
    p.loose.add(`ong${n}`);
    p.weigh((v, was) => { const t = smooth(F.y + 0.02, F.y - 0.2, v.y) * smooth(F.z + 0.05, F.z - 0.06, v.z); return [...was.map(([m, q]) => [m, q * (1 - t)] as [string, number]), [`ong${n}`, t]]; });
    f.flesh(n, 0.34, (a, v) => mix(FUR, INK, smooth(0.45, 0.95, v) + 0.15 * noise(a * 3, v * 9)), 0.92, { mat: 'long' });
    f.hand(n, s, (_, v) => mix(INK, FUR_DARK, 0.25 * (1 - v)), { mat: 'long', k: 1.0, len: 1.15, curl: 1.4, claw: { color: '#f2dfb8', len: 0.05 } });
    p.tube('dong', [0.05, 0.036, 0.022].map((o, i) => ({ p: f.j(`hand${n}`, 0, o), r: i === 1 ? 0.037 : 0.033 })), { seg: 9, div: 2, w: [[`fore${n}`, 1]], color: GOLD, start: 'flat', end: 'flat', group: `tay${n}` });
    f.foot(n, s, { mat: 'long', color: () => INK, sole: INK, k: 0.75 });
    // Ống chân sẫm, chỉ thấy khi vạt váy tung lên.
    const [K, A] = [f.J[`shin${n}`]!, f.J[`foot${n}`]!];
    p.tube('long', [{ p: arr(K), r: 0.042 }, { p: [K.x, (K.y + A.y) / 2, K.z], r: 0.038 }, { p: [A.x, A.y - 0.02, A.z + 0.004], r: 0.028 }], { seg: 6, div: 3, w: [[`shin${n}`, 1]], color: INK, ao: 0, group: `ong-chan${n}` });
    p.weigh((v) => { const t = smooth(A.y + 0.04, A.y - 0.01, v.y); return [[`shin${n}`, 1 - t], [`foot${n}`, t]]; });
    // Cầu vai lông.
    for (let i = 0; i < 7; i++) {
      const a = s * wide(i / 6, 0.7, 2.5);
      const q = f.skin(a, f.h(0.93), 0.012);
      const o = vec(Math.sin(a), 0, Math.cos(a));
      lock(p, q, [[0, 0.008, 0], [o.x * 0.045, 0.012, o.z * 0.04], [o.x * 0.09, -0.03 - 0.01 * (i % 2), o.z * 0.07]], 0.03, CREAM, '#ffffff', { mat: 'long', w: () => [['chest', 0.25], [`shoulder${n}`, 0.75]], div: 4, seg: 5, group: 'covai', tip: 0.05 });
    }
  }

  // ---------- Đầu cáo: tiện dọc theo trục mõm ----------
  const C = vec(0, f.J['head']!.y + 0.1, 0.0);
  // [z, nửa ngang, trên, dưới, lệch dọc]
  const cut = curve([[-0.125, 0.004, 0.004, 0.004, 0.02], [-0.1, 0.07, 0.066, 0.062, 0.012], [-0.05, 0.108, 0.108, 0.09, 0.004], [0.0, 0.122, 0.122, 0.096, 0], [0.045, 0.119, 0.116, 0.092, -0.004], [0.085, 0.09, 0.094, 0.08, -0.012], [0.115, 0.06, 0.062, 0.062, -0.024], [0.15, 0.041, 0.037, 0.045, -0.036], [0.195, 0.031, 0.026, 0.034, -0.044], [0.23, 0.022, 0.02, 0.026, -0.047], [0.246, 0.006, 0.006, 0.01, -0.044]]);
  const fox = (z: number, t: number, off = 0) => {
    const [rx, up, dn, yc] = cut(z) as [number, number, number, number];
    const [s, c] = [Math.sin(t), Math.cos(t)];
    // Má lông phồng ra hai bên, hơi nhọn xuống.
    const cheek = 1 + 0.16 * bump(z - 0.02, 0.05) * bump(Math.abs(t) - 1.95, 0.45);
    const eye = 1 - 0.07 * bump(z - 0.082, 0.03) * bump(Math.abs(t) - 0.95, 0.3);
    const m = cheek * eye;
    return vec(s * (rx * m + off), yc + c * ((c > 0 ? up : dn) * m + off), z + off * smooth(0.18, 0.246, z)).add(C);
  };
  const coat = (z: number, t: number): Tone => {
    const x = Math.abs(t);
    const n = 0.18 * noise(t * 5, z * 40);
    // Trắng ở má, mõm dưới, cằm; cam trên trán; sẫm quanh mắt.
    const pale = Math.max(smooth(1.5 + n, 1.85 + n, x), smooth(0.13, 0.19, z) * smooth(0.65 + n, 1.05 + n, x), 0.95 * bump(x - 0.42, 0.13) * bump(z - 0.088, 0.018));
    let c = mix(mix(FUR, FUR_DARK, 0.3 * smooth(0.02, -0.1, z) + 0.45 * bump(x, 0.16) * smooth(0.16, 0.02, z)), CREAM, pale);
    c = mix(c, INK, 0.9 * bump(x - 1.02, 0.17) * bump(z - 0.098, 0.022) + 0.75 * bump(x - 1.25, 0.12) * bump(z - 0.128, 0.028));
    return mix(c, INK, smooth(0.226, 0.234, z) * smooth(1.9, 1.5, x));
  };
  /** Khe miệng chạy ở góc nào quanh mõm, theo chiều dài mõm. */
  const slit = (z: number) => 1.62 + 0.26 * smooth(0.1, 0.13, z) + 0.12 * smooth(0.13, 0.17, z) + 0.25 * smooth(0.17, 0.215, z) + 0.35 * smooth(0.215, 0.24, z);
  /** Hàm dưới xoay quanh khớp; `soft` là bề rộng chỗ da giãn dưới khe miệng. */
  const jaw = (soft: number) => (e: Shape, q: THREE.Vector3) => {
    const a = e === 'noi' ? 0.3 : e === 'ngac' ? 0.14 : 0;
    const z = q.z - C.z;
    const t = Math.abs(Math.atan2(q.x - C.x, q.y - C.y - (cut(z) as [number, number, number, number])[3]));
    const k = a * smooth(slit(z) - soft * 0.3, slit(z) + soft, t) * smooth(0.085, 0.135, z);
    const hinge = vec(C.x, C.y - 0.03, C.z + 0.085);
    q.sub(hinge).applyAxisAngle(vec(1, 0, 0), k).add(hinge);
    // Cười thì mép miệng nhếch, buồn thì trễ xuống.
    q.y += (e === 'cuoi' ? 0.011 : e === 'buon' ? -0.007 : 0) * bump(z - 0.115, 0.03) * bump(t - slit(z), 0.5);
    return q;
  };
  p.grid('long', 26, 24, (u, v) => {
    const t = u * TAU - PI;
    const z = wide(v, -0.125, 0.246);
    return { p: fox(z, t), c: coat(z, t), w: HEAD, uv: [t * 0.09, -z] };
  }, { group: 'dau', crease: 70, ao: 0.7 });
  bend(p, jaw(0.2));
  // Mũi ướt, đường mép miệng mỉa mai, răng nanh.
  p.blob('dong', [C.x, C.y - 0.033, C.z + 0.243], [0.0165, 0.0125, 0.012], { color: '#120a0c', w: HEAD, detail: 1, group: 'dau', ao: 0 });
  const trail = (pts: [number, number][], r: number, c: Tone, mat = 'long', off = 0.0015, n = 9) => p.tube(mat, pts.map(([z, t]) => ({ p: arr(fox(z, t, off)), r: [r, r * 0.6] as [number, number] })), { seg: 4, div: n, w: HEAD, color: c, group: 'dau', ao: 0, front: [Math.sign(pts[1]![1]) || 1, 0, 0.3] });
  for (const s of [1, -1]) {
    trail([[0.24, s * 2.6], [0.215, s * 2.25], [0.17, s * 2.0], [0.13, s * 1.88], [0.1, s * 1.62]], 0.0032, INK);
    bend(p, jaw(0.02));
    p.tube('long', [{ p: arr(fox(0.198, s * 2.12, 0)), r: 0.005 }, { p: arr(fox(0.2, s * 2.12, 0.002).add(vec(0, -0.022, 0.002))), r: 0.0008 }], { seg: 4, div: 1, w: HEAD, color: '#fffaf0', ao: 0 });
    // Mắt xếch phát sáng, viền kẻ đỏ. Mắt nheo hay mở theo sắc mặt.
    const squint: Record<Shape, number> = { noi: 1, cuoi: 0.62, buon: 0.8, gian: 0.5, ngac: 1.25, nham: 0.06 };
    const eye = (m: number, off: number, c: Tone, g: number, mat = 'long') => {
      const V = (a: number, q: number): Vert => {
        const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
        const at = (y: number) => fox(0.093 - 0.026 * x * m + 0.004 * y, s * (0.94 - 0.16 * y * m * (1 - 0.35 * x) - 0.13 * x * m), off);
        return { p: at(y), mien: SHAPES.map((e) => at(y * squint[e])), c, w: HEAD, g };
      };
      p.faces(mat, Array.from({ length: 12 }, (_, i) => { const [a, d] = [(i / 12) * TAU, ((i + 1) / 12) * TAU]; const t: [Vert, Vert, Vert] = [V(0, 0), V(a, 1), V(d, 1)]; return s > 0 ? t : [t[0], t[2], t[1]]; }), { crease: 80, ao: 0, group: 'dau' });
    };
    eye(1.4, 0.0022, INK, 0);
    eye(1.05, 0.0036, '#38d9d0', 0.95);
    eye(0.6, 0.0046, '#eafff8', 1);
    p.tube('long', [{ p: arr(fox(0.1, s * 0.76, 0.006)), r: [0.0022, 0.005] }, { p: arr(fox(0.1, s * 1.1, 0.006)), r: [0.0022, 0.005] }], { seg: 4, div: 2, w: HEAD, color: '#0a1418', ao: 0, group: 'dau' });
    bend(p, (e, q) => q.lerp(fox(0.1, s * 0.94, 0.006), 1 - Math.min(1, squint[e])));
    trail([[0.072, s * 0.72], [0.045, s * 0.66], [0.01, s * 0.74]], 0.006, '#c22f3a', 'long', 0.003, 5);
    bend(p, (e, q) => { q.y += (e === 'gian' ? -0.012 : e === 'ngac' || e === 'buon' ? 0.009 : e === 'cuoi' ? 0.004 : 0) * smooth(0.0, 0.07, q.z - C.z); return q; });
    trail([[0.058, s * 1.18], [0.03, s * 1.2], [0.0, s * 1.12]], 0.0045, '#c22f3a', 'long', 0.003, 5);
    // Túm lông má.
    for (let i = 0; i < 5; i++) {
      const o = fox(0.028 - i * 0.013, s * (1.55 + i * 0.22), -0.006).sub(C);
      const d = vec(o.x, o.y, 0).normalize();
      lock(p, C, [arr(o), [o.x + d.x * 0.035, o.y + d.y * 0.02 - 0.006, o.z - 0.014], [o.x + d.x * 0.075, o.y + d.y * 0.03 - 0.03, o.z - 0.034]], 0.026, i < 2 ? FUR : CREAM, '#fffaf0', { mat: 'long', seg: 5, div: 4, group: 'ma', tip: 0.05 });
    }
    // Tai lớn, lòng tai sẫm, chóp đen.
    const ear = (m: number, off: number, col: (v: number, u: number) => Tone, flip: boolean) => p.grid('long', 6, 8, (u, v) => {
      const t = u * 2 - 1;
      const w = 0.058 * m * (1 - v) ** 0.72 * (1 + 0.25 * v);
      const y = 0.06 + v * 0.222 * (0.86 + 0.14 * m);
      return { p: vec(C.x + s * (0.074 + 0.042 * v + 0.012 * v * v) + t * w * 0.92, C.y + y - Math.abs(t) * 0.02, C.z + 0.006 - 0.03 * v + (1 - t * t) * -0.03 * (1 - v * 0.6) + off), c: col(v, t), w: HEAD, uv: [t * 0.05, y] };
    }, { group: 'tai', crease: 80, ao: 0.6, flip });
    ear(1, -0.006, (v) => mix(FUR, INK, smooth(0.5, 0.85, v)), true);
    ear(0.98, 0, (v, t) => mix(mix('#3b1a22', '#7d3a3a', 0.4 * (1 - v)), v > 0.75 ? INK : CREAM, smooth(0.62, 0.95, Math.abs(t))), false);
    p.bone(`tai${s > 0 ? 'L' : 'R'}`, 'head', [C.x + s * 0.074, C.y + 0.07 - f.J['head']!.y, C.z]);
    p.loose.add(`tai${s > 0 ? 'L' : 'R'}`);
    p.weigh((v) => { const t = smooth(C.y + 0.08, C.y + 0.17, v.y); return [['head', 1 - t], [`tai${s > 0 ? 'L' : 'R'}`, t]]; }, 2);
    for (let i = 0; i < 3; i++) lock(p, C, [[s * (0.062 + i * 0.012), 0.085, 0.01], [s * (0.07 + i * 0.015), 0.13, 0.016], [s * (0.08 + i * 0.022), 0.17 - i * 0.012, 0.004]], 0.01, CREAM, '#ffffff', { mat: 'long', div: 3, group: 'tai', tip: 0.05 });
    p.tube('dong', Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * TAU; return { p: [C.x + s * 0.122 + 0.012 * Math.cos(a), C.y + 0.075 - 0.014 + 0.014 * Math.sin(a), C.z - 0.004] as V3, r: 0.0025 }; }), { seg: 3, div: 7, w: HEAD, color: GOLD, ao: 0 });
  }
  // Dấu lửa vàng giữa trán.
  p.faces('dong', ([[0.088, 0, 0.055, 0.14, 0.03, 0], [0.088, 0, 0.055, -0.14, 0.03, 0]] as const).map(([z0, t0, z1, t1, z2, t2]) => {
    const V = (z: number, t: number): Vert => ({ p: fox(z, t, 0.0035), c: GOLD, w: HEAD });
    return t1 > 0 ? [V(z0, t0), V(z1, t1), V(z2, t2)] : [V(z0, t0), V(z2, t2), V(z1, t1)];
  }), { ao: 0 });

  // Tóc đen dài, búi cao cài trâm.
  hairCap(p, C, { line: (l) => (l < 1.2 ? 1.0 - 0.25 * smooth(0.5, 1.2, l) : hairline(0.6, 0.35, -0.8)(l)), pole: [0, 0.9, -0.5], color: '#1b0f1c', light: '#5a3560', nu: 30, nv: 5, lift: 1.4, k: [1.0, 0.9, 1.0] });
  const ax = vec(0, 0.75, -0.65).normalize();
  const B = vec(0, C.y + 0.145, C.z - 0.095);
  bun(p, B, [0.068, 0.062, 0.062], ax, '#1b0f1c', '#6d4474');
  for (const s of [1, -1]) {
    p.tube('dong', [{ p: [s * 0.03, B.y, B.z], r: 0.004 }, { p: [s * 0.12, B.y + 0.045, B.z - 0.01], r: 0.005 }, { p: [s * 0.14, B.y + 0.055, B.z - 0.01], r: 0.012 }], { seg: 5, div: 4, w: HEAD, color: GOLD, end: 'round', front: [0, 1, 0] });
    for (let i = 0; i < 3; i++) p.blob('dong', [s * 0.138, B.y + 0.03 - i * 0.02, B.z - 0.01], 0.0075, { color: i % 2 ? GOLD : '#4fd0c0', w: HEAD, detail: 0, crease: 0, ao: 0 });
  }
  p.grid('toc', 26, 8, (u, v) => {
    const i = Math.round(u * 26);
    const out = i <= 17;
    const x = out ? i / 17 : 1 - (i - 17) / 9;
    const a = PI + (x - 0.5) * 2 * wide(v, 1.35, 0.9);
    const y = C.y + 0.02 - v * (0.74 - 0.05 * rand(i, 2));
    const R = 0.122 + 0.055 * smooth(0.25, 0.6, v) + 0.006 * (i % 2) - (out ? 0 : 0.022 * Math.sin(x * PI));
    const ch = smooth(0.08, 0.4, v);
    const sp = 0.6 * smooth(0.6, 1, v);
    return { p: vec(Math.sin(a) * R * 0.95 + 0.012 * Math.sin(v * 6 + i * 0.4) * v, y, Math.cos(a) * R - 0.012), c: mix('#1b0f1c', '#5a3560', 0.2 + 0.45 * (i % 2) + 0.2 * bump(v - 0.15, 0.1)), w: [['head', 1 - ch], ['chest', ch * (1 - sp)], ['spine', ch * sp]], uv: [a * 0.13, y] };
  }, { group: 'toc', crease: 32 });
  const cy = f.J['chest']!.y;
  p.bone('toc0', 'chest', [0, C.y - 0.14 - cy, -0.13]);
  p.bone('toc1', 'toc0', [0, -0.28, -0.03]);
  p.loose.add('toc0').add('toc1');
  p.weigh((v) => { const [a, b, c] = [smooth(C.y, C.y - 0.16, v.y), smooth(C.y - 0.12, C.y - 0.34, v.y), smooth(C.y - 0.38, C.y - 0.56, v.y)]; return [['head', 1 - a], ['chest', a * (1 - b)], ['toc0', b * (1 - c)], ['toc1', b * c]]; });
  p.tube('long', [{ p: [0, f.y1 - 0.05, -0.012], r: 0.062 }, { p: [0, f.y1, -0.008], r: 0.055 }, { p: [0, C.y - 0.05, 0.0], r: 0.066 }], { seg: 10, div: 4, w: [['chest', 1]], color: (a) => mix(CREAM, FUR, smooth(0.9, 1.8, Math.abs(a))), group: 'co' });
  p.weigh(f.nape);

  // ---------- Chín đuôi: gốc lông cam, ngọn lửa xanh liếm lên ----------
  const H = f.J['hips']!;
  for (let i = 0; i < 9; i++) {
    p.bone(`t${i}`, 'hips', [0, 0.05, -0.12]);
    p.bone(`u${i}`, `t${i}`, [0, 0.56, 0]);
    p.bone(`v${i}`, `u${i}`, [0, 0.26, 0]);
    p.loose.add(`v${i}`);
    const y0 = H.y + 0.05;
    const TOP = 1.105 - (i % 2) * 0.06;
    const w = (y: number): Weights => { const [t, q] = [smooth(0.42, 0.7, y), smooth(0.72, 0.94, y)]; return [[`t${i}`, 1 - t], [`u${i}`, t * (1 - q)], [`v${i}`, t * q]]; };
    // Đường cong chữ S, mỗi đuôi một pha.
    const mid = (y: number): V3 => [0.085 * Math.sin(y * 5.4 + i * 1.3) * smooth(0.1, 0.5, y), y0 + y, -0.12 + 0.1 * Math.sin(y * 5 + 0.3) * smooth(0.05, 0.5, y) + 0.02 * Math.cos(i * 2.1) * y];
    const R = curve([[0, 0.022], [0.15, 0.036], [0.35, 0.062], [0.55, 0.074], [0.7, 0.066], [0.78, 0.03]]);
    p.tube('long', [0, 0.13, 0.26, 0.4, 0.54, 0.66, 0.74].map((y) => ({ p: mid(y), r: [R(y)[0]!, R(y)[0]! * 0.78] as [number, number], w: w(y) })), {
      seg: 7, div: 8, group: `duoi${i}`, end: 'round', front: [0, 0, 1], shape: (t, v) => 1 + 0.07 * Math.sin(t * 5 + v * 9),
      color: (t, v) => mix(mix(FUR_DARK, FUR, 0.35 + 0.65 * smooth(0, 0.4, v) + 0.2 * Math.sin(t * 5 + v * 9)), mix(CREAM, FIRE, smooth(0.78, 1, v)), smooth(0.5, 0.75, v)), glow: (_, v) => 0.6 * smooth(0.72, 1, v),
    });
    // Vỏ lửa ngoài và lõi sáng. Vân dọc chạy từ 1 (gốc) tới 0 (ngọn) để lửa liếm lên.
    const flame = (lo: number, hi: number, r: number, seg: number, div: number, col: (v: number) => Tone, dx: number, g: string) => p.grid('lua', seg, div, (u, v) => {
      const t = u * TAU;
      const y = wide(v, lo, hi);
      const m = mid(y);
      const rr = r * Math.sin(Math.min(1, v * 1.35 + 0.16) * PI * 0.62) ** 1.2 * (1 - v ** 2.2) + 0.002;
      const lick = 1 + 0.22 * Math.sin(t * 3 + v * 7 + i);
      return { p: vec(m[0] + Math.sin(t) * rr * lick + dx * v * v, m[1], m[2] + Math.cos(t) * rr * 0.62 * lick + 0.03 * v * v), c: col(v), w: w(y), g: 1, uv: [t / TAU + i, 1 - v] };
    }, { group: g, ao: 0, flip: true });
    flame(0.4, TOP, 0.088, 7, 9, (v) => mix(mix(FIRE_DARK, FIRE, smooth(0, 0.35, v)), '#6ff5d8', smooth(0.5, 1, v)), 0.02 * Math.sin(i * 2), `lua${i}`);
    flame(0.52, TOP - 0.12, 0.042, 5, 6, (v) => mix('#7df2dd', FIRE_LIGHT, v), 0, `loi${i}`);
    for (const s of [1, -1]) flame(0.5 + 0.05 * s, 0.86 + 0.07 * s, 0.034, 4, 4, (v) => mix(FIRE_DARK, FIRE, v), s * 0.13, `luoi${i}${s}`);
  }

  p.resize(k);
  hoClips(p, b.hip * k);
  return p;
}
