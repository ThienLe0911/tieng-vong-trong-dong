/** Đốm, chim Lạc đồng hành bằng đồng với một cánh sứt, và hình nộm rơm để An tập đánh. */
import * as THREE from 'three';
import type { Shape } from '../../src/render/face.ts';
import { bend } from './mien.ts';
import { PI, TAU, arr, curve, vec, wide } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';

const W: Weights = [['root', 1]];
const [BR, GOLD, DARK, PAT] = ['#80502a', '#c98d42', '#38220f', '#3f7f70'];
const LIT = '#7ff2e6';

export function buildDom(id: string): Sculpt {
  const p = new Sculpt(id);
  p.voxel = 0.012;
  p.reach = 0.1;
  p.bone('root', null, [0, 0, 0]);
  const metal = (n: number): Tone => mix(mix(DARK, BR, smooth(-0.8, 0.1, n)), GOLD, 0.8 * smooth(0.2, 1, n));
  // Mình thon, cổ vươn, đầu nhỏ, mỏ rất dài như chim trên mặt trống.
  const spine = curve([[0, 0, 0.02, -0.25, 0.02, 0.016], [0.15, 0, 0.012, -0.17, 0.062, 0.05], [0.35, 0, 0, -0.05, 0.1, 0.092], [0.52, 0, 0.004, 0.06, 0.102, 0.1], [0.66, 0, 0.035, 0.145, 0.07, 0.078], [0.78, 0, 0.095, 0.195, 0.041, 0.045], [0.88, 0, 0.155, 0.235, 0.036, 0.039], [1, 0, 0.185, 0.285, 0.044, 0.046]]);
  p.tube('dong', [0, 0.1, 0.2, 0.35, 0.5, 0.62, 0.7, 0.78, 0.88, 0.95, 1].map((t) => { const [x, y, z, a, b] = spine(t) as [number, number, number, number, number]; return { p: [x, y, z] as V3, r: [a, b] as [number, number] }; }), {
    seg: 16, div: 26, w: W, start: 'round', end: 'round', front: [0, 1, 0], group: 'minh', crease: 60,
    // Vảy lông chìm: hàng gờ so le.
    color: (a, v) => mix(metal(0.45 * Math.cos(a) + 0.6 * Math.sin(v * 60 + Math.abs(Math.sin(a * 5)) * 2)), PAT, 0.7 * smooth(0.1, 0.5, noise(a * 1.6, v * 9, 4)) * smooth(0.6, -0.4, Math.cos(a))),
    shape: (a, v) => 1 + 0.035 * Math.sin(v * 60 + Math.abs(Math.sin(a * 5)) * 2) * smooth(0.95, 0.8, v),
  });
  const H = vec(0, 0.192, 0.292);
  /** Xoay quanh trục ngang tại một điểm. */
  const nod = (q: THREE.Vector3, o: THREE.Vector3, a: number) => q.sub(o).applyAxisAngle(vec(1, 0, 0), a).add(o);
  for (const [dy, s, c] of [[0.004, 1, GOLD], [-0.012, 0.8, BR]] as const) {
    p.tube('dong', [{ p: [0, H.y + dy, H.z + 0.02], r: [0.026 * s, 0.017 * s] }, { p: [0, H.y + dy * 1.4 - 0.004, H.z + 0.1], r: [0.014 * s, 0.01 * s] }, { p: [0, H.y + dy * 0.8 - 0.012, H.z + 0.22 * (0.75 + 0.25 * s)], r: [0.008 * s, 0.006 * s] }, { p: [0, H.y - 0.022, H.z + 0.318 * (0.8 + 0.2 * s)], r: 0.0015 }], { seg: 6, div: 6, w: W, front: [0, 1, 0], color: (_, v) => mix(c, DARK, 0.7 * smooth(0.5, 1, v)), group: 'mo' });
    bend(p, (e, q) => nod(q, vec(0, H.y, H.z + 0.02), e === 'noi' ? (dy < 0 ? 0.3 : -0.07) : e === 'ngac' && dy < 0 ? 0.16 : 0));
  }
  for (const s of [1, -1]) {
    // Mắt tròn sáng có vành, trông lúc nào cũng hơi giận dỗi.
    const E = vec(s * 0.04, H.y + 0.008, H.z + 0.008);
    p.tube('dong', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return { p: [E.x - s * 0.001, E.y + Math.sin(a) * 0.018, E.z + Math.cos(a) * 0.018] as V3, r: 0.0045 }; }), { seg: 4, div: 10, w: W, color: GOLD, front: [1, 0, 0], ao: 0 });
    const wink = (e: Shape, q: THREE.Vector3) => { const k = e === 'nham' ? 0.12 : e === 'cuoi' ? 0.7 : e === 'gian' ? 0.75 : e === 'ngac' ? 1.18 : 1; q.y = E.y + (q.y - E.y) * k - (k < 1 ? 0.004 * (1 - k) : 0); return q; };
    p.blob('dong', arr(E), [0.008, 0.0145, 0.0145], { color: LIT, glow: 1, w: W, detail: 1, ao: 0 });
    bend(p, wink);
    p.blob('dong', [E.x + s * 0.006, E.y + 0.001, E.z + 0.004], [0.004, 0.007, 0.007], { color: '#0a1a1c', w: W, detail: 1, ao: 0 });
    bend(p, wink);
    p.tube('dong', [{ p: [E.x + s * 0.002, E.y + 0.026, E.z - 0.022], r: 0.004 }, { p: [E.x + s * 0.006, E.y + 0.019, E.z + 0.006], r: 0.0065 }, { p: [E.x - s * 0.008, E.y + 0.01, E.z + 0.028], r: 0.003 }], { seg: 4, div: 3, w: W, color: DARK, ao: 0, front: [0, 1, 0] });
    // Gờ mày nhấc lên khi vui hay ngạc nhiên, chúi xuống khi giận, đầu mày nhấc khi buồn.
    bend(p, (e, q) => {
      if (e === 'ngac' || e === 'cuoi') q.y += e === 'ngac' ? 0.011 : 0.006;
      if (e === 'nham') q.y -= 0.007;
      return e === 'gian' ? nod(q, E, 0.3) : e === 'buon' ? nod(q, vec(E.x, E.y + 0.012, E.z - 0.012), -0.5) : q;
    });
    // Chân co dưới bụng.
    p.tube('dong', [{ p: [s * 0.045, -0.07, -0.03], r: 0.016 }, { p: [s * 0.05, -0.098, -0.07], r: 0.009 }, { p: [s * 0.05, -0.1, -0.15], r: 0.007 }], { seg: 5, div: 3, w: W, color: BR, front: [0, 1, 0], group: 'chan' });
    for (let i = 0; i < 3; i++) p.tube('dong', [{ p: [s * 0.05, -0.1, -0.15], r: 0.006 }, { p: [s * (0.05 + (i - 1) * 0.02), -0.106, -0.2], r: 0.001 }], { seg: 4, div: 1, w: W, color: GOLD, front: [0, 1, 0], group: 'chan' });
  }

  /** Lông vũ: gốc, hướng, dài, rộng; mặt trên có sống và khe sáng, mặt dưới phẳng. */
  const feather = (o: V3, yaw: number, L: number, w: number, tone: number, o2: { lit?: boolean; cut?: number; pitch?: number; roll?: number } = {}) => {
    const d = vec(Math.sin(yaw), Math.sin(o2.pitch ?? 0), -Math.cos(yaw)).normalize();
    const s = vec(Math.cos(yaw), o2.roll ?? 0, Math.sin(yaw)).normalize();
    const n = s.clone().cross(d).normalize();
    if (n.y < 0) n.negate();
    const cut = o2.cut ?? 1;
    const at = (u: number, v: number, h: number) => {
      const t = u * 2 - 1;
      const q = v * cut;
      const half = w * 0.5 * Math.sin(Math.min(1, q * 1.6 + 0.28) * PI * 0.5) * (1 - smooth(0.72, 1, q) * 0.92);
      const jag = cut < 1 && v === 1 ? 0.05 * L * (rand(Math.round(u * 9), Math.round(yaw * 99)) - 0.5) * 3 : 0;
      return vec(...o).addScaledVector(d, q * L + jag).addScaledVector(s, t * half).addScaledVector(n, h * (1 - Math.abs(t)) - 0.02 * q * q * L);
    };
    for (const m of [1, -1]) p.grid('dong', 2, 4, (u, v) => ({ p: at(u, v, m > 0 ? 0.008 : -0.002), c: m > 0 ? metal(tone + (u === 0.5 ? 0.7 : -0.35) - 0.3 * v) : mix(DARK, PAT, 0.4), w: W, uv: [u * w, v * L] }), { flip: m > 0 !== d.clone().cross(s).dot(n) > 0, crease: 25, group: 'long', ao: 0.4 });
    if (o2.lit) p.grid('dong', 1, 3, (u, v) => { const q = 0.16 + v * 0.62; return { p: at(0.5 + (u - 0.5) * 0.16, q, 0.0115), c: LIT, w: W, g: 0.95 }; }, { flip: d.clone().cross(s).dot(n) < 0, ao: 0 });
  };
  // Mào ba lông vút ra sau.
  for (const [i, L] of [0.15, 0.17, 0.13].entries()) for (const m of [1, -1]) p.grid('dong', 2, 4, (u, v) => { const a = 0.5 + i * 0.4; const t = u * 2 - 1; const w = 0.017 * Math.sin((0.15 + 0.85 * v) * PI) + 0.002; const b = a + v * 0.45; return { p: vec(m * 0.005 * (1 - Math.abs(t)), H.y + 0.03 + Math.cos(b) * v * L * 1.14 + Math.sin(b) * t * w, H.z - 0.01 - i * 0.012 - Math.sin(b) * v * L + Math.cos(b) * t * w), c: v > 0.75 ? LIT : metal(0.3 + 0.6 * (1 - Math.abs(t))), g: 0.9 * smooth(0.7, 0.8, v), w: W, uv: [u * 0.03, v * L] }; }, { flip: m < 0, crease: 40, group: 'mao' });

  // ---------- Cánh: bên trái lành, bên phải sứt ngang ----------
  for (const s of [1, -1]) {
    const max = s > 0 ? 0.57 : 0.37;
    const arm = (x: number): V3 => [s * x, 0.045 + 0.03 * Math.sin(Math.min(1, x / 0.45) * PI * 0.6), 0.1 + 0.075 * Math.sin(Math.min(1, x / 0.4) * PI) - 0.24 * Math.max(0, x - 0.22) - 0.02];
    // Xương cánh.
    p.tube('dong', [0.05, 0.13, 0.22, 0.31, ...(s > 0 ? [0.4, 0.5] : [0.36])].map((x) => ({ p: arm(x), r: [0.024 - 0.032 * x, 0.017 - 0.02 * x] as [number, number] })), { seg: 7, div: s > 0 ? 11 : 8, w: W, front: [0, 1, 0], color: (a, v) => metal(0.7 * Math.cos(a) + 0.5 * Math.sin(v * 40)), group: 'long', start: 'round', end: s > 0 ? 'round' : 'flat' });
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = 0.085 + 0.4 * t;
      if (s < 0 && x > max) continue;
      const o = arm(x);
      const yaw = s * (0.05 + 1.0 * t ** 2.1);
      const broken = s < 0 && x > 0.25;
      feather([o[0], o[1] - 0.004 - 0.003 * (i % 2), o[2] - 0.005], yaw, 0.27 + 0.05 * Math.sin(t * PI) - 0.03 * t, 0.062, i % 2 ? -0.05 : 0.35, { lit: true, ...(broken ? { cut: [0.62, 0.42, 0.3][Math.round((x - 0.285) / 0.04)] ?? 0.35 } : {}) });
    }
    // Hàng lông phủ ngắn phía trên.
    for (let i = 0; i < 8; i++) { const x = 0.075 + 0.05 * i; if (x > max - 0.04) continue; const o = arm(x); feather([o[0], o[1] + 0.012, o[2] + 0.005], s * (0.04 + 0.55 * (i / 7) ** 2), 0.125 - 0.004 * i, 0.058, 0.55); }
    if (s < 0) {
      // Vết gãy cũ: mép đồng sáng và một đường nứt.
      const o = arm(0.36);
      p.blob('dong', [o[0] - 0.004, o[1], o[2]], [0.007, 0.012, 0.015], { color: '#ffe0a0', glow: 0.35, w: W, detail: 1, ao: 0 });
      p.tube('dong', [[0.35, 0.0], [0.31, -0.03], [0.32, -0.07], [0.27, -0.1]].map(([x, z]) => { const q = arm(x!); return { p: [q[0], q[1] + 0.026, q[2] + z!] as V3, r: [0.0035, 0.002] as [number, number] }; }), { seg: 4, div: 5, w: W, color: LIT, glow: () => 1, ao: 0, front: [0, 1, 0] });
    }
  }
  // Đuôi năm lông dài.
  for (const [a, L, y] of [[-0.42, 0.29, 0], [0.42, 0.29, 0], [-0.2, 0.34, 0.006], [0.2, 0.34, 0.006], [0, 0.38, 0.012]] as const) feather([a * 0.05, 0.02 + y, -0.215], a, L, 0.055, 0.3, { lit: true, pitch: 0.06 });

  // Hoa văn sáng khắc trên mình: mặt trời giữa lưng, vòng tròn đồng tâm, răng cưa quanh cổ.
  const on = (a: number, v: number, off = 0.0025) => { const [, y, z, rx, ry] = spine(v) as [number, number, number, number, number]; const k = 1 + 0.035; return vec(Math.sin(a) * (rx * k + off), y + Math.cos(a) * (ry * k + off), z); };
  const mark = (tris: [number, number][][]) => p.faces('dong', tris.map((t) => { const [x, y, z] = t.map(([a, v]) => ({ p: on(a, v), c: LIT, g: 1, w: W } satisfies Vert)) as [Vert, Vert, Vert]; const n = y.p.clone().sub(x.p).cross(z.p.clone().sub(x.p)); const c = on(t[0]![0], t[0]![1]).sub(on(t[0]![0], t[0]![1], -0.05)); return n.dot(c) > 0 ? [x, y, z] : [x, z, y]; }) as [Vert, Vert, Vert][], { ao: 0 });
  const rays: [number, number][][] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; const P = (r: number, b: number): [number, number] => [Math.sin(b) * r * 5.2, 0.44 + Math.cos(b) * r]; rays.push([P(0.022, a - 0.25), P(0.022, a + 0.25), P(0.07, a)]); }
  for (let i = 0; i < 16; i++) { const [a, b] = [(i / 16) * TAU, ((i + 1) / 16) * TAU]; const P = (r: number, c: number): [number, number] => [Math.sin(c) * r * 5.2, 0.44 + Math.cos(c) * r]; rays.push([P(0.09, a), P(0.099, a), P(0.099, b)], [P(0.09, a), P(0.099, b), P(0.09, b)]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; rays.push([[a - 0.2, 0.735], [a + 0.2, 0.735], [a, 0.78]]); }
  mark(rays);
  for (const v of [0.715, 0.8]) p.tube('dong', Array.from({ length: 13 }, (_, i) => ({ p: arr(on((i / 12) * TAU, v, 0.0)), r: 0.0032 })), { seg: 4, div: 14, w: W, color: LIT, glow: () => 1, ao: 0, front: [0, 0, 1] });
  return p;
}

export function buildHinhNom(id: string): Sculpt {
  const p = new Sculpt(id);
  p.bone('root', null, [0, 0, 0]);
  const [STRAW, STRAW_DARK, STRAW_LIGHT] = ['#cfa455', '#7c5a26', '#f0d692'];
  const straw = (n: number): Tone => mix(mix(STRAW_DARK, STRAW, smooth(-0.8, 0.2, n)), STRAW_LIGHT, 0.7 * smooth(0.3, 1.1, n));
  p.tube('go', [{ p: [0.01, 0, 0], r: 0.058 }, { p: [-0.008, 0.3, 0.004], r: 0.05 }, { p: [0, 0.6, 0], r: 0.052 }], { seg: 7, div: 3, w: W, color: (a, v) => mix('#7a5533', '#3f2a18', 0.5 + 0.5 * Math.sin(a * 2 + v * 7)), end: 'flat' });
  // Rơm bó: thân thắt ở eo, xòe hai đầu, sợi dọc nổi rõ.
  const sheaf = (rows: [y: number, r: number][], seg: number, at: (a: number, r: number, y: number) => ReturnType<typeof vec>, group: string, ragged: number, flip = true) => p.grid('rom', seg, rows.length - 1, (u, v) => {
    const i = Math.round(v * (rows.length - 1)); const j = Math.round(u * seg) % seg; const [y, r] = rows[i]!; const a = u * TAU; const end = i === 0 || i === rows.length - 1;
    return { p: at(a, r * (1 + (j % 2 ? 0.07 : -0.03)), y + (end ? ragged * (rand(j, i) - 0.5) : 0)), c: straw((j % 2 ? 0.8 : -0.3) + 0.5 * noise(j, y * 7) - (end ? 0.3 : 0)), w: W, uv: [a * 0.2, y] };
  }, { group, crease: 30, flip });
  sheaf([[0.44, 0.31], [0.56, 0.25], [0.68, 0.2], [0.84, 0.235], [0.88, 0.2], [0.92, 0.235], [1.08, 0.265], [1.2, 0.25], [1.32, 0.17], [1.4, 0.08]], 22, (a, r, y) => vec(Math.sin(a) * r, y, Math.cos(a) * r * 0.86), 'than', 0.09);
  // Đáy bó rơm và tay ngang.
  p.grid('rom', 14, 1, (u, v) => ({ p: vec(Math.sin(u * TAU) * 0.29 * v, 0.5 - 0.03 * v, Math.cos(u * TAU) * 0.25 * v), c: STRAW_DARK, w: W }), { ao: 0 });
  for (const s of [1, -1]) {
    sheaf([[0.1, 0.1], [0.3, 0.088], [0.5, 0.075], [0.545, 0.06], [0.59, 0.08], [0.7, 0.12], [0.79, 0.14]], 13, (a, r, y) => vec(s * y, 1.2 + Math.cos(a) * r - 0.05 * y * y, Math.sin(a) * r * s), `tay${s}`, 0.05);
    p.grid('rom', 10, 1, (u, v) => ({ p: vec(s * (0.76 - 0.04 * v), 1.168 + Math.cos(u * TAU) * 0.13 * (1 - v), Math.sin(u * TAU) * 0.13 * (1 - v) * s), c: mix(STRAW_DARK, STRAW, 1 - v), w: W }), { ao: 0 });
  }
  const rope = (c: V3, rx: number, ry: number, ax: 'x' | 'y', r = 0.016) => p.tube('da-thuoc', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return { p: (ax === 'y' ? [c[0] + Math.sin(a) * rx, c[1] + 0.008 * Math.sin(a * 2), c[2] + Math.cos(a) * ry] : [c[0], c[1] + Math.sin(a) * rx, c[2] + Math.cos(a) * ry]) as V3, r }; }), { seg: 4, div: 12, w: W, color: (a, v) => mix('#8a6a3c', '#4a3520', 0.5 + 0.5 * Math.sin(v * 80 + a * 2)), front: ax === 'y' ? [0, 1, 0] : [1, 0, 0] });
  rope([0, 0.88, 0], 0.208, 0.18, 'y'); rope([0, 1.405, 0], 0.085, 0.08, 'y');
  for (const s of [1, -1]) rope([s * 0.545, 1.185, 0], 0.066, 0.066, 'x', 0.013);
  // Áo rách vắt chéo và mảnh vải đỏ ở đai.
  const skin = (a: number, y: number, off: number) => { const r = curve([[0.6, 0.23], [0.84, 0.25], [0.92, 0.25], [1.08, 0.28], [1.2, 0.268], [1.32, 0.195]])(y)[0]! + off; return vec(Math.sin(a) * r, y, Math.cos(a) * r * 0.86); };
  p.grid('vai', 12, 4, (u, v) => { const a = wide(u, -1.7, 1.75); const y = 1.03 + 0.17 * Math.sin(a * 0.9) + (v - 0.5) * 0.17 + (v === 0 ? 0.03 * Math.sin(u * 40) : 0); return { p: skin(a, Math.min(1.31, y), 0.014 + 0.008 * Math.sin(u * 19 + v * 5)), c: mix('#3f5a78', '#22344a', 0.4 + 0.5 * noise(u * 9, v * 4)), w: W, uv: [a * 0.25, y] }; }, { flip: true, crease: 70 });
  p.grid('vai', 3, 4, (u, v) => { const q = skin(0.35 + (u - 0.5) * 0.42, 0.88 - v * 0.27 - (v === 1 ? 0.03 * (u * 3 % 2) : 0), 0.03 + 0.03 * v); return { p: q, c: mix('#b03a2a', '#6a1c18', 0.3 + 0.4 * Math.sin(u * 7 + v * 5)), w: W, uv: [u * 0.1, v * 0.27] }; }, { crease: 70 });
  // Đầu rơm bọc vải thô, mặt vẽ than: hai mắt gạch chéo, miệng cười xiêu.
  const C = vec(0, 1.56, 0);
  const hd = (a: number, y: number, off = 0) => { const r = Math.sqrt(Math.max(0.0004, 1 - (y / 0.185) ** 2)) * 0.168 + off; return vec(C.x + Math.sin(a) * r, C.y + y, C.z + Math.cos(a) * r); };
  p.grid('vai', 16, 8, (u, v) => { const a = u * TAU - PI; const y = wide(v, -0.175, 0.175); return { p: hd(a, y, 0.005 * Math.sin(a * 6 + y * 20)), c: mix('#d8c294', '#947646', 0.35 + 0.5 * noise(a * 3, y * 14) + 0.3 * smooth(-0.08, -0.17, y)), w: W, uv: [a * 0.16, y] }; }, { flip: true, crease: 70, group: 'dau' });
  const coal = (pts: [number, number][], r = 0.011) => p.tube('vai', pts.map(([a, y]) => ({ p: arr(hd(a, y, 0.007)), r: [r, 0.004] as [number, number] })), { seg: 4, div: pts.length > 2 ? 7 : 1, w: W, color: '#231a16', ao: 0, front: [0, 0, 1] });
  for (const s of [1, -1]) { coal([[s * 0.42 - 0.14, 0.07], [s * 0.42 + 0.14, 0.0]]); coal([[s * 0.42 - 0.14, 0.0], [s * 0.42 + 0.14, 0.07]]); }
  coal([[-0.42, -0.045], [-0.2, -0.085], [0.1, -0.09], [0.45, -0.035]]);
  // Nón rách trên đầu.
  for (const f of [0, 1]) p.grid('rom', 18, 3, (u, v) => { const a = u * TAU; const bite = f + v > 0 && a > 3.9 && a < 4.5 ? 0.78 : 1; const r = 0.36 * v * bite * (1 + 0.02 * Math.sin(a * 9) * v); return { p: vec(Math.sin(a) * r, 1.87 - f * 0.008 - 0.215 * v ** 0.95 * bite, Math.cos(a) * r), c: f ? STRAW_DARK : mix('#b98f45', '#e2c078', 0.4 + 0.5 * Math.sin(v * 30) * v), w: W, uv: [a * 0.2, v * 0.4] }; }, { group: 'non', flip: f === 1, crease: 60, ao: 0.5 });
  return p;
}
