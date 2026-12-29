/** Vô Thanh: dáng cao gầy trong nhiều lớp khăn trắng, mặt nạ đồng nhẵn không có miệng. Giai đoạn 3 mặt nạ vỡ một mảng, lộ mắt Ngân. */
import type * as THREE from 'three';
import { drumFace } from './an.ts';
import { HUMAN } from './human.ts';
import { Figure, PI, SIDES, TAU, arr, face, vec, wide } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';
import { voClips } from './vo-dong-tac.ts';

const W0 = '#f7f8fa';
const W1 = '#d3dae4';
const W2 = '#8d9ab0';
const W3 = '#4c586e';
const DARK = '#141a24';
const BR = '#7d5526';
const GOLD = '#c08a3c';
const PAT = '#3f7f70';
const HEAD: Weights = [['head', 1]];

/** Gấu khăn rách: các mũi nhọn dài ngắn không đều. */
const rag = (a: number, n: number, k: number, salt: number) => {
  const x = (a / TAU + 1) * n;
  const i = Math.floor(x);
  const t = x - i;
  return k * (0.3 + 0.9 * rand(((i % n) + n) % n, salt)) * Math.abs(Math.sin(t * PI)) - k * 0.35;
};

export function buildVoThanh(id: string): Sculpt {
  const p = new Sculpt(id);
  const k = 1.18;
  const b = { ...HUMAN, hip: 1.0, torso: 0.54, neck: 0.13, shoulder: 0.21 };
  const f = new Figure(p, b, {
    fine: true,
    w: [0.8, 0.82, 0.86, 0.84, 0.86, 0.88, 0.88, 0.86, 0.84, 0.9], d: [0.86, 0.88, 0.94, 0.94, 0.98, 0.98, 0.94, 0.92, 0.9, 0.95],
    fold: (a, y) => 1 + 0.03 * Math.sin(y * 44 + a * 1.6) + 0.02 * noise(Math.sin(a) * 6, y * 14, 3),
  });
  for (const [i, x] of [-0.26, -0.1, 0.1, 0.26].entries()) {
    p.bone(`sash${i}`, 'chest', [x, 0.2, -0.12]);
    p.bone(`tail${i}`, `sash${i}`, [0, -0.44, -0.05]);
    p.bone(`mut${i}`, `tail${i}`, [0, -0.38, -0.04]);
    p.loose.add(`mut${i}`);
  }
  const cloth = (n: number, dark = 0): Tone => mix(mix(W2, W1, smooth(-0.9, 0, n)), W0, smooth(-0.1, 0.8, n) - dark);

  // Thân quấn khăn chéo lớp lớp.
  f.wrap('voan', { nu: 22, nv: 20, y0: 0.96, color: (a, y) => cloth(Math.sin(y * 44 + a * 1.6) * 0.9 + noise(a * 3, y * 9) * 0.4, 0.3) });
  for (const [s, y0, y1] of [[1, 0.02, 0.92], [-1, 0.02, 0.92], [1, 0.3, 0.75]] as const)
    p.grid('voan', 14, 2, (u, v) => {
      const a = s * wide(u, -PI * 0.95, PI * 0.95);
      const y = f.h(wide(u, y0, y1)) + (v - 0.5) * 0.075;
      return { p: f.skin(a, y, 0.012 + 0.007 * Math.sin(v * PI)), c: cloth(Math.sin(v * PI) * 1.4 - 0.7 + 0.4 * noise(u * 9, v)), w: f.trunk(y), uv: [a * 0.15, y] };
    }, { crease: 60, flip: s > 0 });

  // Áo dài ba tầng, tầng trong xanh xám, càng ra ngoài càng trắng và càng ngắn.
  const LAYER = [
    { y1: 0.09, r: [0.25, 0.24], n: 10, amp: 0.075, k: 0.035, salt: 1, c: (x: number): Tone => mix(W3, W2, 0.45 + 0.5 * x), a0: -PI, a1: PI, nu: 34 },
    { y1: 0.19, r: [0.275, 0.262], n: 8, amp: 0.07, k: 0.1, salt: 2, c: (x: number): Tone => cloth(x - 0.45), a0: 0.42, a1: TAU - 0.42, nu: 34 },
    { y1: 0.46, r: [0.262, 0.248], n: 7, amp: 0.06, k: 0.2, salt: 3, c: (x: number): Tone => cloth(x + 0.1), a0: 0.62, a1: TAU - 0.62, nu: 30 },
  ];
  for (const [i, L] of LAYER.entries()) f.skirt('voan', {
    y0: 1.1 + i * 0.012, y1: L.y1, nu: L.nu, nv: 9, a0: L.a0, a1: L.a1, k: 0.9, group: `vay${i}`,
    at: (v) => { const t = Math.pow(v, 0.75); const y = (1.1 - L.y1) / 1.08; return [0.118 + i * 0.01 + (L.r[0]! - 0.12) * t * y ** 0.5, 0.1 + i * 0.01 + (L.r[1]! - 0.1) * t * y ** 0.5, -0.004]; },
    pleat: (a, v) => L.amp * (0.25 + v) * (Math.sin(a * L.n + i) * 0.7 + 0.4 * noise(a * 3, v * 2, i)), hem: (a) => rag(a, 13 + i * 3, L.k, L.salt),
    color: (a, v) => mix(L.c(Math.sin(a * L.n + i) + 0.4 * noise(a * 4, v * 5)), W3, 0.35 * smooth(0.8, 1, v) * (i ? 0.7 : 1)),
  });
  f.hem([0, 1.1, -1.1, 2.1, -2.1, PI], [0.16, 0.14], 0.1, [0.82, 0.25], 0.9, 3);
  // Hai dải khăn lễ buông trước, thêu răng cưa chàm.
  for (const s of [1, -1]) {
    const le = `le${s > 0 ? 'L' : 'R'}`;
    p.bone(le, 'hips', [s * 0.09, 0, 0.15]);
    p.loose.add(le);
    const leg = (q: THREE.Vector3): Weights => { const t = smooth(1.08, 0.85, q.y); return [['hips', 1 - t], [le, t]]; };
    const at = (u: number, v: number, off = 0) => {
      const y = 1.5 - v * 1.12 - (v > 0.98 ? 0.035 * Math.sin(u * PI) : 0);
      const body = f.skin(s * 0.3, Math.max(1.02, y), 0.03);
      return vec(s * (0.062 + 0.03 * v) + (u - 0.5) * (0.07 + 0.03 * v), y, body.z + 0.115 * smooth(1.05, 0.5, y) + 0.008 * Math.sin(v * 13 + s) * v + off);
    };
    p.grid('voan', 3, 15, (u, v) => { const q = at(u, v); return { p: q, c: v > 0.95 ? W3 : cloth(0.5 + 0.7 * Math.sin(u * 7 + v * 6)), w: q.y > 1.08 ? f.trunk(q.y) : leg(q), uv: [q.x, q.y] }; }, { crease: 70 });
    for (const [v0, v1] of [[0.82, 0.88], [0.93, 0.89]] as const) p.faces('voan', Array.from({ length: 4 }, (_, i): [Vert, Vert, Vert] => {
      const P = (u: number, v: number): Vert => { const q = at(u, v, 0.004); return { p: q, c: W3, w: leg(q) }; };
      const [x, y, z] = [P(i / 4, v0), P((i + 1) / 4, v0), P((i + 0.5) / 4, v1)];
      return v1 > v0 ? [x, z, y] : [x, y, z];
    }), { ao: 0 });
  }
  // Đai dây bện và mảnh trống khắc chữ mờ.
  p.tube('voan', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return { p: arr(f.skin(a, 1.1, 0.024)), r: 0.016 }; }), { seg: 5, div: 24, w: f.trunk(1.1), front: [0, 1, 0], color: (a, v) => mix(W3, W2, 0.5 + 0.5 * Math.sin(v * 130 + a * 2)), shape: (a, v) => 1 + 0.14 * Math.sin(v * 130 + a * 2) });
  drumFace(p, 'dong', f.skin(0, 1.1, 0.04), vec(0, 0, 1), 0.05, f.trunk(1.1), 10, true);

  // Áo choàng vai rách, phủ xuống khuỷu.
  for (const [i, L] of [{ y1: 1.12, r: [0.37, 0.2], k: 0.17, off: 0 }, { y1: 1.33, r: [0.33, 0.195], k: 0.12, off: 0.024 }].entries()) p.grid('voan', 30, 7, (u, v) => {
    const a = wide(u, 0.36 + i * 0.12, TAU - 0.36 - i * 0.12);
    const t = Math.sin(Math.min(1, v * 1.5) * PI * 0.5);
    const y0 = 1.665 + i * 0.014;
    const y = y0 - (y0 - 1.52) * v ** 0.8 * 0.6 - (1.6 - L.y1) * v * v * (1 + rag(a, 15, L.k, 5 + i) / 0.4) * 0.92;
    const m = 1 + 0.07 * v * Math.sin(a * 11 + i * 2) + 0.05 * v * noise(a * 3, v * 3);
    const q = vec(Math.sin(a) * wide(t, 0.085 + L.off, L.r[0]!) * m, y, Math.cos(a) * wide(t, 0.08 + L.off, L.r[1]!) * m - 0.012);
    const arm = 0.6 * smooth(0.15, 0.3, Math.abs(q.x)) * smooth(0.2, 0.7, v);
    const side = 0.8 * smooth(0.04, 0.15, Math.abs(q.x));
    return { p: q, c: mix(cloth(Math.sin(a * 11 + i * 2) + 0.5 * noise(a * 4, v * 4) + 0.2 * i), W2, 0.4 * smooth(0.8, 1, v)), w: [['chest', (1 - arm) * (1 - side)], [q.x > 0 ? 'shoulderL' : 'shoulderR', (1 - arm) * side], [q.x > 0 ? 'armL' : 'armR', arm]], uv: [a * 0.25, y] };
  }, { group: `choang${i}`, crease: 70 });

  for (const [n, s] of SIDES) {
    // Tay áo dài quấn chặt rồi buông vạt rách ở cổ tay.
    f.sleeve('voan', n, s, { end: 0.55, yoke: 0.85, r: (t) => [wide(smooth(0, 0.6, t), 0.05, 0.036) + 0.05 * smooth(0.72, 1, t), wide(smooth(0, 0.6, t), 0.054, 0.04) + 0.075 * smooth(0.72, 1, t)], color: (a, v) => cloth(Math.sin(v * 58 + a) * 0.9 * smooth(0.9, 0.7, v) + 0.2, 0.15), shape: (a, v) => 1 + 0.06 * Math.sin(v * 58 + a) * smooth(0.95, 0.75, v), seg: 11, div: 22 });
    p.grid('voan', 6, 6, (u, v) => {
      const o = f.J[`hand${n}`]!;
      const a = wide(u, -0.9, 0.9) + PI;
      return { p: vec(o.x + Math.sin(a) * 0.075 * (1 - 0.3 * v), o.y + 0.05 - v * (0.36 + rag(u * TAU, 5, 0.1, 9 + s)), o.z + Math.cos(a) * 0.1 * (1 - 0.2 * v) - 0.03 * v), c: cloth(0.6 * Math.sin(u * 16) + 0.3, 0.2 * v), w: [[`fore${n}`, 1]], uv: [u * 0.2, v * 0.36] };
    }, { group: `vat${n}`, crease: 70 });
    const O = f.J[`hand${n}`]!;
    p.bone(`tay${n}`, `fore${n}`, [0, O.y + 0.03 - f.J[`fore${n}`]!.y, -0.08]);
    p.loose.add(`tay${n}`);
    p.weigh((v) => { const t = smooth(O.y + 0.05, O.y - 0.08, v.y); return [[`fore${n}`, 1 - t], [`tay${n}`, t]]; });
    f.hand(n, s, (a, v) => mix('#c9d2dd', W3, 0.35 + 0.3 * Math.cos(a * 2) + 0.45 * smooth(0.6, 1, v)), { k: 1.08, curl: 1.5, len: 1.35, claw: { color: '#2a3242', len: 0.03 } });
    f.leg('voan', n, s, { y0: 0.3, y1: 0.07, r: [[0.3, 0.05], [0.07, 0.036]], color: () => W2, seg: 6, div: 3 });
    f.foot(n, s, { mat: 'voan', color: () => W2, sole: W3, k: 0.75 });
  }

  // ---------- Đầu: khăn trùm rỗng, mặt nạ nằm trong ----------
  const C = vec(0, f.J['head']!.y + 0.1, 0.005);
  const cowl = (u: number, v: number, off = 0) => {
    const t = u * TAU;
    const [sx, cy] = [Math.sin(t), Math.cos(t)];
    const q = wide(v, 0.05, 2.12);
    const r = Math.sin(Math.min(q, PI / 2 + (q - PI / 2) * 0.45));
    const up = cy > 0;
    const fold = 1 + 0.035 * Math.sin(t * 9 + v * 2) * v + 0.03 * noise(sx * 3, cy * 3, v * 3);
    const y = cy * (up ? 0.176 : 0.25) * r * fold + (up ? 0.03 * bump(t > PI ? t - TAU : t, 0.55) * v + 0.02 * r : 0) + 0.012;
    // Chóp khăn hơi rủ về trước như tấm voan nặng.
    return vec(C.x + sx * (0.138 - 0.024 * (up ? 0 : -cy)) * r * fold + sx * off, C.y + y + cy * off, C.z - 0.02 - Math.cos(q) * 0.165 + 0.02 * v * Math.max(0, cy));
  };
  p.grid('voan', 34, 11, (u, v) => ({ p: cowl(u, v), c: mix(cloth(Math.sin(u * TAU * 9 + v * 2) * 0.8 + 0.35), W2, 0.35 * smooth(0.5, 0.52, Math.abs(u - 0.5) < 0.2 ? 1 : 0)), w: Math.cos(u * TAU) < -0.5 ? [['head', 0.55], ['neck', 0.45]] : HEAD, uv: [u * 0.8, v * 0.35] }), { group: 'khan', crease: 70 });
  p.grid('voan', 26, 4, (u, v) => ({ p: cowl(u, 1 - v * 0.62, -0.012), c: mix(W3, DARK, smooth(0, 0.35, v)), w: HEAD, uv: [u, v] }), { group: 'khan', crease: 70, flip: true });
  // Khăn quấn cổ nhiều vòng.
  for (const [y, r, h] of [[-0.215, 0.1, 0.034], [-0.17, 0.088, 0.03]] as const) p.tube('voan', Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * TAU; return { p: [C.x + Math.sin(a) * r, C.y + y + 0.02 * Math.cos(a * 2 + r * 40) - 0.02 * Math.cos(a), C.z - 0.015 + Math.cos(a) * r] as V3, r: [h, 0.02] as [number, number], w: [['chest', 0.4], ['neck', 0.6]] as Weights }; }), { seg: 7, div: 22, front: [0, 0, 1], group: 'co', color: (a, v) => cloth(Math.sin(a * 2 + v * 20) * 0.8) });
  // Khuôn mặt người ẩn sau mặt nạ: chỉ lộ khi vỡ.
  face(p, vec(C.x, C.y - 0.012, C.z - 0.008), { skin: '#e6c3a8', warm: '#b98572', k: [0.9, 0.98, 0.95], jaw: 0.27, nose: 0.6, nu: 14, nv: 10, eye: { iris: '#5b3320', shine: 1.4, w: 0.21, h: 0.12 }, lid: [0.12, 0.14], brow: { color: '#2b1a16', h: 0.7 }, mouth: null, ear: null, still: true });
  const mask = (lon: number, lat: number, off = 0) => {
    const [cl, sl] = [Math.cos(lat), Math.sin(lat)];
    const low = smooth(-0.15, -1.3, lat);
    const d = vec(Math.sin(lon) * cl, sl, Math.cos(lon) * cl);
    const F = Math.max(0, Math.cos(lon));
    let m = 0;
    m += 0.016 * bump(lon, 0.075) * smooth(-0.62, -0.4, lat) * smooth(0.62, 0.3, lat); // sống mũi là một gờ mảnh, thẳng
    m += 0.012 * bump(lat - 0.2 - 0.12 * Math.cos(Math.min(1.2, Math.abs(lon)) * 1.7), 0.05) * smooth(1.25, 0.8, Math.abs(lon)); // gờ mày cong như vành trống
    m -= 0.011 * (bump(lon - 0.4, 0.26) + bump(lon + 0.4, 0.26)) * bump(lat - 0.05, 0.12);
    return vec(d.x * 0.121 * (1 - 0.3 * low), d.y * (lat < 0 ? 0.185 : 0.176), d.z * (0.142 - 0.012 * low)).addScaledVector(d, m * F + off).add(C).add(vec(0, 0.004, 0));
  };
  // Màu đồng già: chỗ lõm bám gỉ xanh, hai vệt gỉ chảy dưới mắt như nước mắt.
  const mc = (lon: number, lat: number) => {
    const x = Math.abs(lon);
    const tear = bump(x - 0.4 - 0.03 * Math.sin(lat * 9), 0.055) * smooth(-0.0, -0.12, lat) * smooth(-1.15, -0.7, lat);
    const c = mix(mix(BR, GOLD, 0.3 + 0.7 * bump(lon, 0.07) * smooth(-0.6, -0.4, lat) + 0.7 * bump(lat - 0.2 - 0.12 * Math.cos(Math.min(1.2, x) * 1.7), 0.05)), '#6b4418', 0.4 * smooth(0.6, 1.2, x));
    return mix(c, PAT, Math.min(1, 0.85 * tear + 0.75 * smooth(0.0, 0.42, fbm(lon * 4, lat * 4, 4)) + 0.5 * smooth(-0.6, -1.1, lat)));
  };
  const hole = (lon: number, lat: number) => Math.hypot((lon - 0.46) / 0.42, (lat - 0.0 + 0.25 * (lon - 0.46)) / 0.42) * (1 + 0.32 * Math.sin(Math.atan2(lat, lon - 0.46) * 5 + 1));
  const NU = 28;
  const NV = 26;
  const LON = (u: number) => { const t = u * 2 - 1; return (0.7 * t + 0.3 * t ** 3) * 1.62; };
  const LAT = (v: number) => -1.5 + v * 2.85;
  p.grid('lanh', NU, NV, (u, v) => ({ p: mask(LON(u), LAT(v)), c: mc(LON(u), LAT(v)), w: HEAD, uv: [LON(u) * 0.12, LAT(v) * 0.15] }), { flip: true, group: 'na', crease: 50, ao: 0.5 });
  // Bản vỡ: cùng khuôn nhưng thủng một mảng, mép và đường nứt sáng trắng.
  const broken: [Vert, Vert, Vert][] = [];
  const at = (i: number, j: number): Vert => {
    let [lon, lat] = [LON(i / NU), LAT(j / NV)];
    // Đỉnh nằm trong lỗ thì kéo ra đúng mép lỗ, để mép vỡ là đường gãy chứ không phải bậc thang.
    const h0 = hole(lon, lat);
    if (h0 < 1) [lon, lat] = [0.46 + (lon - 0.46) / Math.max(0.05, h0), lat / Math.max(0.05, h0)];
    const h = Math.max(1, h0);
    const crack = Math.max(bump(lat - 0.55 - 0.5 * (lon - 0.3) - 0.07 * Math.sin(lon * 17), 0.025) * smooth(0.2, 0.3, lon + 0.25), bump(lon - 0.25 - 0.25 * (lat + 0.4) - 0.06 * Math.sin(lat * 13), 0.03) * smooth(-0.3, -0.45, lat));
    const g = Math.max(0.9 * bump(h - 1.0, 0.13), crack);
    return { p: mask(lon, lat, h < 1.25 ? -0.003 : 0), c: mix(mc(lon, lat), '#f4fbff', g), w: HEAD, g: g * 0.9, uv: [lon * 0.12, lat * 0.15] };
  };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    if ([[0, 0], [1, 0], [0, 1], [1, 1]].filter(([x, y]) => hole(LON((i + x!) / NU), LAT((j + y!) / NV)) < 1).length > 2) continue;
    const [q, r, s, t] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
    broken.push([q, r, t], [q, t, s]);
  }
  p.faces('nut', broken, { crease: 50, group: 'na', ao: 0.4 });
  // Khe mắt: rãnh đen dài xếch, bên trong một vệt sáng lạnh.
  const slit = (s: number, h: number, w: number, off: number, c: Tone, g: number, mat: string) => p.grid(mat, 8, 2, (u, v) => {
    const t = u * 2 - 1;
    return { p: mask(s * (0.4 + t * w), 0.055 + 0.055 * t + (v - 0.5) * h * (1 - t * t) ** 0.6, off), c, w: HEAD, g };
  }, { ao: 0, group: 'na', flip: s > 0 });
  slit(-1, 0.13, 0.25, 0.0022, '#0c0a08', 0, 'dong');
  slit(-1, 0.055, 0.19, 0.0042, '#f6fdff', 1, 'dong');
  slit(1, 0.13, 0.25, 0.0022, '#0c0a08', 0, 'lanh');
  slit(1, 0.055, 0.19, 0.0042, '#f6fdff', 1, 'lanh');
  // Mặt trời trống trên trán, hai vòng tròn đồng tâm ở má; nơi đáng ra là miệng chỉ có đồng nhẵn.
  drumFace(p, 'dong', mask(0, 0.62, 0.001), vec(0, 0.42, 1), 0.036, HEAD, 10, true);
  const curl = (s: number, mat: string) => { for (const r of [0.15, 0.09]) p.tube(mat, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return { p: arr(mask(s * 0.74 + Math.cos(a) * r, -0.42 + Math.sin(a) * r, 0.001)), r: [0.0028, 0.0028] as [number, number] }; }), { seg: 4, div: 14, w: HEAD, color: GOLD, group: 'na', ao: 0, front: [s, 0, 1] }); };
  curl(-1, 'dong');
  curl(1, 'lanh');

  // ---------- Bốn dải khăn dài sau lưng ----------
  for (const [i, x] of [-0.26, -0.1, 0.1, 0.26].entries()) {
    const S = f.J['chest']!;
    const o = vec(S.x + x, S.y + 0.2, S.z - 0.12);
    const L = 1.18 + 0.05 * (i % 2);
    p.grid('voan', 4, 15, (u, v) => {
      const w = (0.17 - 0.05 * v + 0.02 * Math.sin(v * 9 + i)) * (v > 0.97 ? 0.75 : 1);
      const [t, e] = [smooth(0.28, 0.48, v), smooth(0.6, 0.8, v)];
      const q = vec(o.x * wide(v, 0.8, 1.05) + (u - 0.5) * w + 0.03 * Math.sin(v * 5 + i * 1.7), o.y + 0.045 - v * (L + rag(u * TAU, 3, 0.12, 20 + i)), o.z - 0.03 - 0.075 * v - 0.022 * Math.cos(u * TAU) - 0.02 * Math.sin(v * 8 + i));
      return { p: q, c: mix(cloth(0.35 + 0.8 * Math.sin(u * 9 + v * 4 + i)), v > 0.94 ? W3 : W2, v > 0.94 ? 0.6 : 0.3 * v), w: [[`sash${i}`, 1 - t], [`tail${i}`, t * (1 - e)], [`mut${i}`, t * e]], uv: [u * 0.17, v * L] };
    }, { group: `dai${i}`, crease: 70, flip: true });
  }

  p.resize(k);
  voClips(p, b.hip * k);
  return p;
}
