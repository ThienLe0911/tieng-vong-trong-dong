/** Màn Câm: khối sương nhiều lớp đang cuộn, mũ trùm rỗng tối đen, vành trống vỡ sau đầu, vài đốm sáng là tiếng người còn mắc bên trong. */
import { manClips } from './man-dong-tac.ts';
import { PI, TAU, curve, vec, wide } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';

const PALE = '#c9d9e4';
const MID = '#6f879d';
const DEEP = '#2f4157';
const NIGHT = '#0b1018';
const W: Weights = [['than', 1]];

/** Số dải của gấu sương. */
const HEM = 8;

export function buildManCam(id: string): Sculpt {
  const p = new Sculpt(id);
  p.voxel = 0.12;
  p.reach = 1.1;
  const at = (name: string, from: string | null, q: V3) => { const o = from ? p.joint(from) : vec(0, 0, 0); p.bone(name, from, [q[0] - o.x, q[1] - o.y, q[2] - o.z]); };
  at('than', null, [0, 2.4, 0]);
  at('nguc', 'than', [0, 4.1, 0]);
  at('dau', 'nguc', [0, 5.65, -0.1]);
  at('vanh', 'nguc', [0, 6.35, -1.05]);
  // Kênh g của chất liệu sương là độ trong: 0 đặc, 1 tan hết.
  const prof = curve([[-0.13, 3.15, 2.55], [0.8, 2.75, 2.2], [2.2, 2.15, 1.72], [3.8, 1.72, 1.36], [5.0, 1.55, 1.1], [5.7, 1.05, 0.85], [6.3, 0.75, 0.7]]);
  const layer = (o: { y0: number; y1: number; k: number; folds: number; amp: number; twist: number; thin: number; c: [Tone, Tone]; seed: number; nu: number; nv: number }) =>
    p.grid('suong', o.nu, o.nv, (u, v) => {
      const a = u * TAU + PI;
      const y = wide(v, o.y0, o.y1);
      const [rx, rz] = prof(y) as [number, number];
      const t = a + o.twist * y;
      const f = Math.sin(t * o.folds) * 0.65 + 0.5 * Math.sin(t * (o.folds + 3) + o.seed) + 0.5 * noise(Math.sin(a) * 2 + o.seed, y * 0.7, Math.cos(a) * 2);
      const m = o.k * (1 + o.amp * f * (1 - 0.6 * v));
      // Gấu tan thành từng dải: chỗ nếp lõm thì trong hẳn.
      const hem = smooth(-0.02, 0.3, v + 0.13 * f);
      return { p: vec(Math.sin(a) * rx * m, y + 0.25 * f * (1 - v) ** 2, Math.cos(a) * rz * m), c: mix(o.c[0], o.c[1], 0.45 + 0.4 * f + 0.25 * v), w: W, g: 1 - (1 - o.thin) * hem * smooth(1, o.thin ? 0.9 : 0.84, v) * (0.75 + 0.25 * f), uv: [a * rx, y] };
    }, { flip: true, crease: 180, ao: 0, group: 'than' });
  layer({ y0: 0.1, y1: 6.2, k: 0.74, folds: 5, amp: 0.07, twist: 0.3, thin: 0, c: ['#141d2a', DEEP], seed: 1, nu: 26, nv: 10 });
  layer({ y0: -0.1, y1: 5.8, k: 0.88, folds: 7, amp: 0.1, twist: 0.22, thin: 0.38, c: ['#22303f', MID], seed: 4, nu: 34, nv: 11 });
  layer({ y0: -0.13, y1: 5.2, k: 1.04, folds: 6, amp: 0.13, twist: -0.18, thin: 0.68, c: [DEEP, PALE], seed: 7, nu: 34, nv: 10 });

  // Dải sương quấn quanh thân, cuộn lên.
  const wisp = (pts: V3[], r: number, c0: Tone, c1: Tone, thin: number, seg = 6, div = 14) => p.tube('suong', pts.map((q, i) => { const t = i / (pts.length - 1); const m = r * Math.sin((0.12 + 0.88 * t) * PI) ** 0.7 + 0.02; return { p: q, r: [m, m * 0.55] as [number, number] }; }), { seg, div, w: W, color: (a, v) => mix(c0, c1, 0.5 + 0.5 * Math.cos(a) * (1 - v)), glow: (_, v) => 1 - (1 - thin) * Math.sin((0.06 + 0.9 * v) * PI), ao: 0, group: 'cuon', crease: 180 });
  for (let i = 0; i < 9; i++) {
    const a0 = (i / 9) * TAU + 0.4;
    const y0 = 0.3 + 2.6 * rand(i, 1);
    const d = i % 2 ? 1 : -1;
    wisp(Array.from({ length: 7 }, (_, j) => { const t = j / 6; const y = y0 + t * (1.6 + 1.1 * rand(i, 2)); const [rx, rz] = prof(Math.min(6, y)) as [number, number]; const a = a0 + d * t * 1.7; const k = 1.08 + 0.2 * Math.sin(t * PI) + 0.25 * t * t; return [Math.sin(a) * rx * k, y, Math.cos(a) * rz * k] as V3; }), 0.3, MID, PALE, 0.35);
  }
  // Tua rách buông quanh gấu.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.1;
    const L = 1.3 + 1.2 * rand(i, 4);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    p.grid('suong', 3, 6, (u, v) => { const y = 0.35 + L * (1 - v); const [rx, rz] = prof(y) as [number, number]; const x = (u - 0.5) * 0.62 * (1 - 0.65 * v); const k = 1.02 + 0.16 * v * v; return { p: vec(s * rx * k + c * x, y - 0.35 * v, c * rz * k - s * x + 0.08 * Math.sin(v * 6 + i)), c: mix(MID, PALE, 0.4 + 0.5 * Math.sin(u * PI)), w: W, g: 1 - 0.62 * Math.sin((0.1 + 0.85 * v) * PI) * Math.sin((0.08 + 0.84 * u) * PI), uv: [x + i, y] }; }, { ao: 0, group: 'tua', crease: 180 });
  }

  // ---------- Đầu: mũ trùm sương, khoảng tối và đôi mắt ----------
  const H = vec(0, 6.35, -0.1);
  const cowl = (u: number, v: number, k = 1) => {
    const t = u * TAU + PI;
    const [sx, cy] = [Math.sin(t), Math.cos(t)];
    const q = wide(v, 0.05, 2.3);
    const r = Math.sin(Math.min(q, PI / 2 + (q - PI / 2) * 0.5)) * k;
    const f = 1 + 0.05 * Math.sin(t * 7 + v * 3) * v + 0.05 * noise(sx * 2, cy * 2, v * 3);
    return vec(H.x + sx * 1.12 * r * f, H.y + (cy * (cy > 0 ? 1.4 : 1.55) + (cy > 0 ? 0.3 * bump(t - TAU, 0.45) * v : 0)) * r * f, H.z - Math.cos(q) * 1.3 * k + 0.22 * v * Math.max(0, cy));
  };
  p.grid('suong', 28, 9, (u, v) => ({ p: cowl(u, v), c: mix(DEEP, PALE, 0.1 + 0.25 * Math.sin(u * TAU * 7 + v * 3) + 0.55 * smooth(0.55, 1, v)), w: W, g: 0.0, uv: [u * 6, v * 3] }), { ao: 0, group: 'mu', crease: 180, flip: true });
  p.grid('suong', 28, 7, (u, v) => ({ p: cowl(u, v * 0.98, 1.14).add(vec(0, 0.02, -0.08)), c: mix(MID, PALE, 0.5 + 0.5 * Math.sin(u * TAU * 5)), w: W, g: 0.66, uv: [u * 6 + 3, v * 3] }), { ao: 0, group: 'mu', crease: 180, flip: true });
  // Khoảng trống đen: khối đặc duy nhất, giữ cho đôi mắt không lẫn vào trời.
  p.grid('vai', 18, 10, (u, v) => { const t = u * TAU; const q = wide(v, 0.02, 1.62); const r = Math.sin(q); return { p: vec(H.x + Math.sin(t) * 0.98 * r, H.y - 0.08 + Math.cos(t) * (Math.cos(t) > 0 ? 1.2 : 1.36) * r, H.z - 0.1 + Math.cos(q) * 0.62), c: mix(NIGHT, '#26364a', smooth(1.0, 1.6, q)), w: W }; }, { ao: 0, group: 'mu', flip: true, crease: 180 });
  for (const s of [1, -1]) {
    // Mắt dài, đuôi mắt chảy xuống như sương.
    const eye = (w: number, h: number, off: number, c: Tone, g: number) => p.grid('vai', 8, 2, (u, v) => { const t = u * 2 - 1; const x = s * (0.4 + t * w); const y = 0.14 + 0.06 * t + (v - 0.5) * h * (1 - t * t) ** 0.6 - 0.05 * t * t; const d = Math.sqrt(Math.max(0, 1 - (x / 0.94) ** 2 - ((y + 0.08) / 1.2) ** 2)); return { p: vec(H.x + x, H.y + y, H.z - 0.1 + d * 0.62 + off), c, g, w: W }; }, { ao: 0, group: 'mu', flip: s > 0 });
    eye(0.32, 0.2, 0.012, '#3b6079', 0.8);
    eye(0.27, 0.095, 0.03, '#ffffff', 1);
    p.grid('vai', 2, 6, (u, v) => { const x = s * (0.42 + 0.06 * v) + (u - 0.5) * 0.09 * (1 - v); const y = 0.06 - v * 0.75; const d = Math.sqrt(Math.max(0, 1 - (x / 0.94) ** 2 - ((y + 0.08) / 1.36) ** 2)); return { p: vec(H.x + x, H.y + y, H.z - 0.08 + d * 0.62), c: mix('#bfe2f2', '#1a2735', v), g: 0.9 * (1 - v), w: W }; }, { ao: 0, group: 'mu', flip: true });
  }

  // ---------- Vành trống vỡ sau đầu ----------
  const O = vec(0, 6.35, -1.05);
  const arc = (r: number, w: number, a0: number, a1: number, c: Tone, g: number, div: number) => p.tube('suong', Array.from({ length: 9 }, (_, i) => { const a = wide(i / 8, a0, a1); return { p: [O.x + Math.sin(a) * r, O.y + Math.cos(a) * r, O.z] as V3, r: [w, w * 0.6] as [number, number] }; }), { seg: 6, div, w: W, color: (a, v) => mix(c, PALE, 0.35 * Math.max(0, Math.cos(a)) + 0.2 * noise(v * 20, 2)), glow: (_, v) => 1 - (1 - g) * smooth(0, 0.06, v) * smooth(1, 0.94, v), ao: 0, group: 'vanh', front: [0, 0, 1], crease: 180 });
  arc(2.2, 0.2, -1.95, -0.25, DEEP, 0.08, 18);
  arc(2.2, 0.2, -0.08, 1.15, DEEP, 0.08, 14);
  arc(2.24, 0.18, 1.35, 2.0, DEEP, 0.2, 8);
  arc(1.62, 0.1, -1.6, 0.7, MID, 0.15, 18);
  arc(1.62, 0.1, 0.95, 1.7, MID, 0.25, 8);
  const ray: [Vert, Vert, Vert][] = [];
  for (let i = 0; i < 17; i++) {
    const a = -1.9 + i * 0.235;
    if (i === 7 || i === 13) continue;
    const L = 2.42 + 0.25 * (i % 2);
    const V = (r: number, b: number, g: number): Vert => ({ p: vec(O.x + Math.sin(b) * r, O.y + Math.cos(b) * r, O.z), c: mix(MID, PALE, 0.4), w: W, g });
    ray.push([V(2.3, a - 0.075, 0.1), V(L, a, 0.5), V(2.3, a + 0.075, 0.1)]);
    ray.push([V(1.7, a - 0.05, 0.3), V(2.02, a, 0.6), V(1.7, a + 0.05, 0.3)]);
  }
  p.faces('suong', ray, { ao: 0, group: 'vanh' });
  p.faces('suong', ray.map(([a, b, c]) => [a, c, b]), { ao: 0, group: 'vanh' });

  // ---------- Hai tay dài buông tới đất ----------
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    at(`vai${n}`, 'nguc', [0.95 * s, 5.2, 0]);
    at(`khuyu${n}`, `vai${n}`, [2.5 * s, 3.55, 0.72]);
    at(`tay${n}`, `khuyu${n}`, [2.97 * s, 2.0, 1.42]);
    at(`mang${n}`, `khuyu${n}`, [2.97 * s, 2.1, 1.38]);
    p.loose.add(`mang${n}`);
    for (let i = 0; i < 5; i++) at(`ngon${n}${i}`, `tay${n}`, [(3.02 + (i - 2) * 0.39) * s, 1.1, 1.98]);
    const sleeve = (k: number, g: number, c0: Tone, c1: Tone, n: number) => p.tube('suong', [{ p: [0.9 * s, 5.25, 0], r: 0.5 * k }, { p: [1.75 * s, 4.75, 0.25], r: 0.56 * k }, { p: [2.55 * s, 3.5, 0.75], r: 0.46 * k }, { p: [2.95 * s, 2.35, 1.25], r: 0.55 * k }, { p: [3.02 * s, 1.35, 1.7], r: 0.72 * k }], { seg: 12, div: 14, w: W, color: (a, v) => mix(c0, c1, 0.45 + 0.4 * Math.sin(a * 4 + v * 7)), glow: (a, v) => 1 - (1 - g) * smooth(0, 0.12, v) * smooth(1.02, 0.8, v + 0.05 * Math.sin(a * 5)), shape: (a, v) => 1 + 0.1 * Math.sin(a * 4 + v * 7 + n) + 0.08 * Math.sin(a * 7), ao: 0, group: 'tay', crease: 180 });
    sleeve(0.78, 0.05, '#1f2c3c', DEEP, 0);
    sleeve(1.05, 0.42, MID, PALE, 2);
    // Bàn tay xương xẩu, ngón dài nhọn.
    for (let i = 0; i < 5; i++) {
      const o = (i - 2) * 0.27;
      const thumb = i === 0;
      p.tube('suong', [{ p: [(3.0 + o * 0.5) * s, 1.75, 1.6], r: 0.17 }, { p: [(3.02 + o * 1.45) * s, 1.05, 2.0 + (thumb ? 0.15 : 0)], r: 0.1 }, { p: [(3.0 + o * 2.0) * s, 0.5, 2.3], r: 0.075 }, { p: [(2.96 + o * 2.0) * s, -0.1 + 0.12 * Math.abs(i - 2), 2.3], r: 0.012 }], { seg: 6, div: 8, w: W, color: (a, v) => mix('#1f2c3c', MID, 0.25 + 0.4 * Math.cos(a) + 0.3 * v), glow: (_, v) => 0.06 + 0.35 * v ** 3, shape: (_, v) => 1 + 0.2 * bump(v - 0.4, 0.06) + 0.15 * bump(v - 0.7, 0.05), ao: 0, group: `ngon${i}`, crease: 180 });
    }
  }
  // Tiếng người mắc trong sương: những đốm vàng nhạt lửng lơ.
  for (let i = 0; i < 16; i++) {
    const a = wide(rand(i, 11), -1.5, 1.5);
    const y = 0.9 + 3.9 * rand(i, 12);
    const [rx, rz] = prof(y) as [number, number];
    const k = 0.84 + 0.14 * rand(i, 13);
    p.blob('vai', [Math.sin(a) * rx * k, y, Math.cos(a) * rz * k], 0.035 + 0.045 * rand(i, 14), { color: i % 3 ? '#ffe2a0' : '#bff1ff', w: W, detail: 1, glow: 1, ao: 0, group: 'dom' });
  }
  // Gấu sương: tám dải quanh thân, mỗi dải tự đung đưa.
  for (let i = 0; i < HEM; i++) {
    const a = (i / HEM) * TAU;
    const [rx, rz] = prof(1.9) as [number, number];
    at(`gau${i}`, 'than', [Math.sin(a) * rx * 0.85, 1.9, Math.cos(a) * rz * 0.85]);
    p.loose.add(`gau${i}`);
  }
  const trunk = (q: { x: number; y: number; z: number }): Weights => {
    const up = smooth(3.3, 4.9, q.y);
    const down = 0.92 * smooth(2.1, 0.5, q.y);
    const a = ((Math.atan2(q.x, q.z) / TAU + 1) % 1) * HEM;
    const [i, f] = [Math.floor(a) % HEM, a % 1];
    const g = smooth(0.1, 0.9, f);
    return up > 0 ? [['nguc', up], ['than', 1 - up]] : [['than', 1 - down], [`gau${i}`, down * (1 - g)], [`gau${(i + 1) % HEM}`, down * g]];
  };
  p.reweigh((v, group) => {
    const n = v.p.x > 0 ? 'L' : 'R';
    const y = v.p.y;
    if (group === 'mu') { const t = smooth(4.9, 5.6, y); return [['dau', t], ['nguc', 1 - t]]; }
    if (group === 'vanh') return [['vanh', 1]];
    if (group === 'tay') {
      const [a, b, c] = [smooth(5.45, 4.75, y), smooth(3.95, 3.1, y), smooth(2.35, 1.6, y)];
      return [['nguc', 1 - a], [`vai${n}`, a * (1 - b)], [`khuyu${n}`, a * b * (1 - c)], [`mang${n}`, a * b * c]];
    }
    if (group.startsWith('ngon')) { const t = smooth(1.3, 0.9, y); return [[`tay${n}`, 1 - t], [`ngon${n}${group.slice(4)}`, t]]; }
    return trunk(v.p);
  });
  manClips(p);
  return p;
}
