/** Giáp Đồng: bộ giáp khổng lồ gỉ xanh, ngực là một chuông đồng khoét cửa, bên trong thấy cụ Trầm ôm mảnh trống. */
import { drumFace } from './an.ts';
import { cuClips } from './cu-dong-tac.ts';
import { Figure, PI, SIDES, TAU, arr, curve, vec, wide, type Paint } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';
import { oldFace, teeth } from './tram-ngan.ts';

const BR = '#8d6230';
const GOLD = '#d6a24a';
const PAT = '#4c8f7d';
const PAT_LIGHT = '#86c2ab';
const PAT_DARK = '#23443c';
const VOID = '#0a1110';
const CRACK = '#eafff4';

/** Đồng gỉ: chỗ gờ sáng vàng, chỗ lõm và chân mảng thì xanh. `e` là độ nổi 0..1. */
const rust = (x: number, y: number, e: number): Tone => {
  const n = fbm(x * 3.2, y * 3.6, 7);
  const c = mix(mix(PAT_DARK, PAT, 0.55 + n), mix(BR, GOLD, 0.35 + 0.5 * e), smooth(-0.25, 0.5, n + e * 0.9 - 0.32));
  return mix(c, PAT_LIGHT, 0.55 * smooth(0.3, 0.6, noise(x * 7 + 4, y * 7, 2)) * (1 - e));
};

/** Cụ Trầm cỡ người thật, ngồi co trong lòng giáp. */
function prisoner() {
  const q = new Sculpt('cu');
  const W: Weights = [['x', 1]];
  oldFace(q, vec(0, 0.42, 0.06), true);
  const cloth: Paint = (a, v) => mix('#46301f', '#8a6641', 0.45 + 0.5 * noise(a * 2, v * 6));
  q.tube('vai', [{ p: [0, 0.29, -0.03], r: [0.055, 0.055] }, { p: [0, 0.235, -0.03], r: [0.15, 0.085] }, { p: [0, 0.16, -0.02], r: [0.2, 0.12] }, { p: [0, 0.02, -0.01], r: [0.18, 0.13] }, { p: [0, -0.16, 0], r: [0.19, 0.14] }], { seg: 12, div: 6, w: W, color: cloth, start: 'round', end: 'flat' });
  // Tóc bạc rối.
  q.blob('toc', [0, 0.45, 0.02], [0.118, 0.142, 0.118], { color: (d) => mix('#a7a8a6', '#efece4', 0.4 + 0.5 * Math.sin(Math.atan2(d.x, d.y) * 14)), w: W, detail: 1, dent: (d) => 1 - 0.3 * Math.max(0, d.z) ** 2 });
  // Hai tay ghì mảnh trống vào ngực.
  for (const s of [1, -1]) {
    q.tube('vai', [{ p: [s * 0.18, 0.18, -0.01], r: 0.066 }, { p: [s * 0.25, 0.03, 0.06], r: 0.06 }, { p: [s * 0.21, -0.03, 0.17], r: 0.052 }], { seg: 8, div: 6, w: W, color: cloth, start: 'round', end: 'flat' });
    q.tube('da', [{ p: [s * 0.215, -0.03, 0.16], r: 0.035 }, { p: [s * 0.13, 0.0, 0.235], r: 0.03 }, { p: [s * 0.075, 0.015, 0.255], r: [0.04, 0.022] }], { seg: 7, div: 5, w: W, color: (_, v) => mix('#a8653f', '#33241d', smooth(0.5, 1, v)), end: 'round' });
    for (let i = 0; i < 4; i++) q.tube('da', [{ p: [s * 0.08, 0.045 - i * 0.022, 0.255], r: 0.011 }, { p: [s * 0.035, 0.05 - i * 0.026, 0.262], r: 0.009 }, { p: [s * 0.012, 0.046 - i * 0.026, 0.25], r: 0.007 }], { seg: 4, div: 2, w: W, color: '#4a3026' });
  }
  return q;
}

export function buildGiap(id: string): Sculpt {
  const p = new Sculpt(id);
  const k = 2.05;
  const b = { hip: 0.8, torso: 0.6, neck: 0.04, shoulder: 0.36, arm: 0.32, fore: 0.34, hipW: 0.15 };
  const f = new Figure(p, b, { fine: true });
  const HEAD: Weights = [['head', 1]];

  /** Xương phụ cho phần đung đưa: nó đi theo `from`, gốc đặt tại `at`. */
  const loose = (name: string, from: string, at: V3) => {
    p.bone(name, from, arr(vec(...at).sub(f.J[from]!)));
    p.loose.add(name);
  };

  // ---------- Thân chuông ----------
  const cut = curve([[0.76, 0.23, 0.195, 0], [0.86, 0.225, 0.19, 0], [0.95, 0.225, 0.195, 0.005], [1.06, 0.285, 0.255, 0.012], [1.18, 0.325, 0.3, 0.015], [1.31, 0.33, 0.295, 0.005], [1.42, 0.3, 0.245, -0.008], [1.49, 0.21, 0.18, -0.012], [1.52, 0.15, 0.14, -0.012]]);
  const at = (a: number, y: number, off = 0) => {
    const [rx, rz, cz] = cut(y) as [number, number, number];
    const n = vec(Math.sin(a) / rx, 0, Math.cos(a) / rz).normalize();
    return vec(Math.sin(a) * rx, y, Math.cos(a) * rz + cz).addScaledVector(n, off);
  };
  const ridge = (y: number) => 0.012 * (bump(y - 1.02, 0.009) + bump(y - 1.075, 0.008) + bump(y - 1.455, 0.01)) + 0.01 * bump(y - 0.955, 0.012);
  // Cửa vòm trước ngực.
  const WY = 1.262;
  const door = (y: number) => (Math.abs(y - WY) < 0.165 ? 0.74 * Math.sqrt(1 - ((y - WY) / 0.165) ** 2) : 0);
  const ys = [0.86, 0.94, 0.955, 0.97, 1.008, 1.02, 1.032, 1.064, 1.075, 1.0965, 1.099, 1.12, 1.16, 1.22, 1.29, 1.35, 1.4, 1.425, 1.4275, 1.455, 1.47, 1.52];
  p.grid('dong', 30, ys.length - 1, (u, v) => {
    const y = ys[Math.round(v * (ys.length - 1))]!;
    const g = door(y);
    const a = wide(u, g, TAU - g);
    const e = ridge(y) * 80;
    return { p: at(a, y, ridge(y)), c: rust(a * 0.9, y * 3, e), w: f.trunk(y), uv: [a * 0.3, y] };
  }, { crease: 40, flip: true, group: 'than' });
  // Gờ khung cửa.
  p.tube('dong', Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * TAU; const y = WY + 0.166 * Math.sin(t); return { p: arr(at(0.745 * Math.cos(t), y, 0.006)), r: [0.02, 0.024] as [number, number], w: f.trunk(y) }; }), { seg: 5, div: 26, color: (a, v) => rust(v * 9, a * 0.4, 0.75), front: [0, 0, 1], group: 'khung' });
  // Lòng giáp tối om.
  p.grid('dong', 14, 6, (u, v) => { const a = wide(u, -PI * 0.98, PI * 0.98); const y = wide(v, 1.06, 1.46); return { p: at(a, y, -0.03), c: mix(VOID, '#1c302b', 0.5 * bump(v - 0.5, 0.3)), w: f.trunk(y), uv: [a * 0.3, y] }; }, { ao: 0, group: 'long' });
  loose('cu', 'chest', [0, 1.04, 0.06]);
  p.graft(prisoner(), 0.57, [0, 1.1, 0.115], [['cu', 1]]);
  drumFace(p, 'dong', vec(0, 1.15, 0.272), vec(0, 0.2, 1), 0.066, [['cu', 1]], 12, true);
  p.blob('dong', [0, 1.151, 0.276], [0.018, 0.018, 0.01], { color: '#ffc46a', glow: 1, w: [['cu', 1]], detail: 1, ao: 0 });

  // Hoa văn Đông Sơn: răng cưa, vòng tròn có tâm, chim Lạc.
  const tri = (y0: number, h: number, n: number, up: boolean) => teeth(p, 'dong', n, (q, v) => { const a = q * TAU; const y = y0 + v * h; return { p: at(a, y, 0.003), c: GOLD, w: f.trunk(y) }; }, !up);
  tri(1.036, 0.03, 34, true);
  tri(0.975, 0.027, 30, false);
  const coin = (o: (x: number, y: number, h: number) => Vert, r: number, n = 6) => p.grid('dong', n, 3, (u, v) => {
    const [q, h, c] = ([[1, 0.002, GOLD], [0.8, 0.007, GOLD], [0.55, 0.002, PAT_DARK], [0, 0.011, GOLD]] as const)[Math.round(v * 3)]!;
    const t = o(Math.cos(u * TAU) * q * r, Math.sin(u * TAU) * q * r, h);
    return { ...t, c };
  }, { crease: 25, ao: 0 });
  for (let i = 0; i < 8; i++) { const a = wide(i / 7, 1.15, TAU - 1.15); coin((x, y, h) => ({ p: at(a + x / 0.32, 1.13 + y, h), c: GOLD, w: f.trunk(1.13) }), 0.026); }
  /** Chim Lạc dang cánh, vẽ phẳng trong ô vuông đơn vị. */
  const LAC: [number, number][][] = [
    [[-0.95, 0.12], [-0.38, 0.03], [-0.36, 0.13]], [[-0.38, 0.03], [-0.2, 0.0], [-0.36, 0.13]], [[-0.36, 0.13], [-0.2, 0.0], [-0.12, 0.3]], [[-0.2, 0.0], [0.3, -0.1], [0.2, 0.1]], [[-0.2, 0.0], [0.2, 0.1], [-0.02, 0.12]],
    [[-0.05, 0.1], [0.2, 0.1], [0.42, 0.62]], [[0.0, 0.0], [0.1, -0.06], [0.32, -0.5]], [[0.2, 0.1], [0.3, -0.1], [0.95, 0.12]], [[0.3, -0.1], [0.95, -0.14], [0.95, 0.12]],
  ];
  const lac = (o: (x: number, y: number) => Vert, r: number, m = 1) => p.faces('dong', LAC.map((t) => {
    const [x, y, z] = t.map(([q, w]) => o(q! * r * m, w! * r)) as [Vert, Vert, Vert];
    return m > 0 ? [x, y, z] : [x, z, y];
  }), { ao: 0 });
  for (const a of [1.35, 2.35, PI, -2.35, -1.35]) lac((x, y) => { const Y = 1.27 + y; return { p: at(a + x / 0.33, Y, 0.004), c: GOLD, w: f.trunk(Y) }; }, 0.1);

  // Đai và tám lá giáp quanh hông.
  p.grid('dong', 26, 3, (u, v) => { const a = u * TAU; const y = wide(v, 0.87, 0.945); const r = 0.02 + 0.012 * Math.sin(v * PI); return { p: at(a, y, r), c: rust(a, y * 5, 0.5 + 0.4 * Math.sin(v * PI)), w: f.trunk(y), uv: [a * 0.24, y] }; }, { flip: true, crease: 40, group: 'dai' });
  drumFace(p, 'dong', at(0, 0.905, 0.034), vec(0, 0, 1), 0.066, f.trunk(0.9), 10, true);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8;
    const L = i === 0 || i === 7 || i === 3 || i === 4 ? 0.33 : 0.27;
    loose(`la${i}`, 'hips', [Math.sin(a) * 0.235, 0.895, Math.cos(a) * 0.212]);
    const pl = (u: number, v: number, off = 0) => {
      const t = u * 2 - 1;
      const da = t * (0.36 + 0.03 * v);
      const r = 0.225 + 0.075 * v + 0.016 * ((v * 3 + 0.01) % 1) + 0.02 * (1 - t * t) + off;
      const q = vec(Math.sin(a + da) * r, 0.895 - v * L - (v > 0.98 ? 0.03 * (1 - Math.abs(t)) : 0), Math.cos(a + da) * r * 0.9);
      return { p: q, w: [[`la${i}`, 1]] as Weights };
    };
    p.grid('dong', 4, 6, (u, v) => ({ ...pl(u, v), c: rust(a + u, v * 1.5, Math.max(Math.abs(u * 2 - 1) > 0.9 ? 0.9 : 0.1, 0.8 * smooth(0.55, 0.95, (v * 3 + 0.01) % 1))), uv: [u * 0.2, v * L] }), { crease: 45, group: `la${i}` });
    p.grid('dong', 1, 2, (u, v) => ({ ...pl(u, v, -0.01), c: PAT_DARK, uv: [u, v] }), { flip: true, ao: 0, group: `la${i}` });
    teeth(p, 'dong', 4, (q, v) => ({ ...pl(0.06 + q * 0.88, 0.94 - v * 0.1, 0.004), c: GOLD }));
  }

  // ---------- Mũ trụ: vòm chuông, mào lông chim, khe mắt trắng ----------
  const H = vec(0, f.J['head']!.y + 0.1, 0);
  const helm = (a: number, y: number, off = 0) => {
    const r = curve([[-0.13, 0.155], [-0.06, 0.152], [0.04, 0.148], [0.12, 0.13], [0.19, 0.09], [0.235, 0.03], [0.245, 0.002]])(y)[0]! + off;
    const front = Math.max(0, Math.cos(a));
    return vec(Math.sin(a) * r, y - 0.05 * front ** 3 * smooth(0, -0.13, y), Math.cos(a) * r * 1.1 + 0.02 * front ** 6).add(H);
  };
  const hr = (y: number) => 0.012 * bump(y - 0.075, 0.012) + 0.012 * bump(y + 0.12, 0.012);
  const hy = [-0.13, -0.12, -0.108, -0.04, 0.03, 0.063, 0.075, 0.087, 0.135, 0.18, 0.215, 0.24, 0.245];
  p.grid('dong', 22, hy.length - 1, (u, v) => { const a = u * TAU; const y = hy[Math.round(v * (hy.length - 1))]!; return { p: helm(a, y, hr(y)), c: rust(a * 0.5 + 3, y * 5, hr(y) * 80 + 0.25), w: HEAD, uv: [a * 0.15, y] }; }, { crease: 40, flip: true, group: 'mu' });
  // Khe mắt đen, mắt trắng hẹp xếch, sống mũi như mỏ chim.
  for (const s of [1, -1]) {
    const eye = (h: number, w: number, off: number, c: Tone, g: number) => p.grid('dong', 6, 2, (u, v) => { const t = u * 2 - 1; return { p: helm(s * (0.46 + t * w), 0.008 + 0.018 * t + (v - 0.5) * h * (1 - t * t) ** 0.5, off), c, w: HEAD, g }; }, { ao: 0, flip: s > 0, group: 'mu' });
    eye(0.05, 0.36, 0.003, VOID, 0);
    eye(0.02, 0.27, 0.006, '#ffffff', 1);
    // Gờ mày và tấm má.
    p.tube('dong', [[0.08, 0.022], [0.3, 0.036], [0.6, 0.052], [0.95, 0.058]].map(([a, y]) => ({ p: arr(helm(s * a!, y!, 0.008)), r: [0.012, 0.016] as [number, number] })), { seg: 5, div: 5, w: HEAD, color: GOLD, group: 'mu', front: [0, 0, 1] });
    lac((x, y) => ({ p: helm(s * (1.55 - x / 0.16), -0.045 + y, 0.004), c: GOLD, w: HEAD }), 0.06, -s);
    p.grid('dong', 3, 5, (u, v) => { const a = s * wide(u, 0.42, 1.25); return { p: helm(a, -0.06 - v * 0.13, 0.016 + 0.012 * v), c: rust(a, v, u === 0 || v === 1 ? 0.9 : 0.2), w: HEAD, uv: [a * 0.15, v * 0.13] }; }, { crease: 40, flip: s < 0, group: 'ma' });
  }
  p.tube('dong', [{ p: arr(helm(0, 0.085, 0)), r: [0.016, 0.014] }, { p: arr(helm(0, 0.02, 0.016)), r: [0.018, 0.018] }, { p: arr(helm(0, -0.05, 0.034)), r: [0.015, 0.016] }, { p: arr(helm(0, -0.1, 0.02)), r: 0.004 }], { seg: 6, div: 6, w: HEAD, color: (_, v) => rust(v, 2, 0.9), front: [0, 0, 1], group: 'mu' });
  teeth(p, 'dong', 22, (q, v) => ({ p: helm(q * TAU, 0.092 + v * 0.028, 0.003), c: GOLD, w: HEAD }), false);
  // Mào lông chim Lạc xòe dọc.
  loose('mao', 'head', [0, H.y + 0.19, -0.02]);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const o = wide(t, 0.95, -1.75);
    const L = 0.125 + 0.028 * Math.sin(t * PI);
    const d = vec(0, Math.cos(o), Math.sin(o));
    const s = vec(0, -Math.sin(o), Math.cos(o));
    const B = H.clone().add(vec(0, 0.13, -0.01)).addScaledVector(d, 0.075);
    for (const m of [1, -1]) p.grid('dong', 2, 5, (u, v) => {
      const w = 0.032 * Math.sin(Math.min(1, v * 0.8 + 0.2) * PI) ** 0.7 + 0.006;
      const e = 1 - Math.abs(u * 2 - 1);
      return { p: B.clone().addScaledVector(d, v * L).addScaledVector(s, (u - 0.5) * 2 * w - 0.02 * v * v).add(vec(m * 0.007 * e, 0, 0)), c: mix(rust(i, v * 2, 0.3), v > 0.8 ? '#a33d2c' : GOLD, v > 0.8 ? 0.8 : 0.7 * e), w: [['mao', 1]], uv: [u * 0.05, v * L] };
    }, { flip: m > 0, crease: 50, group: 'mao' });
  }
  // Cổ giáp.
  p.tube('dong', [{ p: [0, 1.47, -0.01], r: 0.15 }, { p: [0, 1.5, -0.005], r: 0.165 }, { p: [0, 1.525, 0], r: 0.14 }], { seg: 16, div: 3, w: [['chest', 0.5], ['neck', 0.5]], color: (a, v) => rust(a, v, 0.6), group: 'co' });

  // ---------- Tay: vai là mặt trống, cẳng tay là thạp đồng ----------
  for (const [n, s] of SIDES) {
    const A = f.J[`arm${n}`]!;
    const N = vec(s * 0.8, 0.62, 0.08).normalize();
    const c0 = vec(A.x + s * 0.02, A.y + 0.015, A.z);
    // Tang trống úp lên vai: chỉ xoay theo một phần cánh tay.
    p.bone(`trong${n}`, `shoulder${n}`, arr(A.clone().sub(f.J[`shoulder${n}`]!)));
    const PAD: Weights = [[`trong${n}`, 1]];
    const E1 = vec(0, 0, 1);
    const E2 = N.clone().cross(E1).normalize();
    const E3 = E2.clone().cross(N).normalize();
    const prof: [number, number, number][] = [[0.205, -0.11, 0.2], [0.2, -0.085, 0.9], [0.175, -0.07, 0.1], [0.15, -0.01, 0.2], [0.158, 0.035, 0.1], [0.185, 0.06, 0.3], [0.196, 0.078, 0.95], [0.175, 0.095, 0.9]];
    p.grid('dong', 18, prof.length - 1, (u, v) => { const [r, h, e] = prof[Math.round(v * (prof.length - 1))]!; const a = u * TAU; return { p: c0.clone().addScaledVector(N, h).addScaledVector(E2, Math.cos(a) * r).addScaledVector(E3, Math.sin(a) * r), c: rust(a * 0.8 + s, h * 6, e), w: PAD, uv: [a * 0.18, h] }; }, { crease: 35, group: `vai${n}` });
    drumFace(p, 'dong', c0.clone().addScaledVector(N, 0.096), N, 0.176, PAD, 14, true);
    teeth(p, 'dong', 18, (q, v) => { const a = q * TAU; const r = 0.154 + 0.008 * v; return { p: c0.clone().addScaledVector(N, -0.05 + v * 0.05).addScaledVector(E2, Math.cos(a) * r * (1.06 - 0.06 * v)).addScaledVector(E3, Math.sin(a) * r * (1.06 - 0.06 * v)), c: GOLD, w: PAD }; });
    // Chỏm vai đặc lấp lòng tang trống, nối thân với bắp tay: giơ búa lên cũng không thấy ruột rỗng.
    p.tube('dong', [{ p: [A.x - s * 0.16, A.y, A.z], r: 0.1 }, { p: [A.x - s * 0.07, A.y + 0.005, A.z], r: 0.135 }, { p: [A.x + s * 0.05, A.y + 0.005, A.z], r: 0.125 }, { p: [A.x + s * 0.11, A.y, A.z], r: 0.07 }], { seg: 7, div: 3, color: (a, v) => rust(a, v * 2, 0.1), w: PAD, group: `chom${n}`, start: 'flat', end: 'flat' });
    // Bắp tay bọc đai xếp lớp.
    p.tube('dong', [-0.04, 0.02, 0.1, 0.2, 0.3, 0.37].map((d) => ({ p: [A.x, A.y - d, 0] as V3, r: d < 0.05 ? 0.09 : 0.084, w: f.armW(n, A.y - d) })), { seg: 10, div: 10, color: (a, v) => rust(a, v * 2, 0.75 * (((v * 5) % 1) > 0.6 ? 1 : 0)), shape: (_, v) => 1 + 0.12 * ((v * 5 + 0.01) % 1), group: `tay${n}`, crease: 40 });
    const F = f.J[`fore${n}`]!;
    const FW: Weights = [[`fore${n}`, 1]];
    const gy: [number, number, number][] = [[0.035, 0.088, 0.3], [0.03, 0.125, 0.9], [0.005, 0.128, 0.9], [-0.005, 0.108, 0.1], [-0.08, 0.103, 0.1], [-0.09, 0.114, 0.9], [-0.105, 0.114, 0.9], [-0.115, 0.107, 0.1], [-0.2, 0.119, 0.1], [-0.215, 0.136, 0.9], [-0.25, 0.146, 0.9], [-0.27, 0.142, 0.6], [-0.272, 0.09, 0]];
    const gr = curve([...gy].reverse().map(([y, r]) => [y, r]));
    p.grid('dong', 16, gy.length - 1, (u, v) => { const [y, r, e] = gy[Math.round(v * (gy.length - 1))]!; const a = u * TAU; return { p: vec(F.x + Math.sin(a) * r, F.y + y, F.z + Math.cos(a) * r), c: rust(a, y * 5 + s, e), w: FW, uv: [a * 0.12, y] }; }, { crease: 35, group: `ong${n}` });
    const on = (a: number, y: number, off = 0.003) => { const r = gr(y)[0]! + off; return vec(F.x + Math.sin(a) * r, F.y + y, F.z + Math.cos(a) * r); };
    teeth(p, 'dong', 16, (q, v) => ({ p: on(q * TAU, -0.165 - v * 0.03), c: GOLD, w: FW }), false);
    for (let i = 0; i < 5; i++) coin((x, y, h) => ({ p: on((i / 5) * TAU + x / 0.105, -0.042 + y, h + 0.001), c: GOLD, w: FW }), 0.027);
    // Nắm đấm bọc giáp, ngón cuộn quanh cán búa (cán chạy dọc trục z qua khớp tay).
    const O = f.J[`hand${n}`]!;
    const HW: Weights = [[`hand${n}`, 1]];
    p.blob('dong', [O.x + s * 0.012, O.y + 0.012, O.z], [0.062, 0.075, 0.098], { color: (d) => rust(d.x * 2, d.y * 2, 0.4 + 0.4 * d.y), w: HW, detail: 1, group: `ban${n}` });
    for (let i = 0; i < 4; i++) p.tube('dong', [0.35, -0.5, -1.4, -2.4, -3.3].map((t, j) => ({ p: [O.x + s * Math.cos(t) * 0.066, O.y + Math.sin(t) * 0.07 - 0.004, O.z + 0.072 - i * 0.048] as V3, r: j === 4 ? 0.018 : 0.026 })), { seg: 5, div: 5, w: HW, color: (_, v) => rust(v * 3 + i, 2, Math.abs(Math.sin(v * 9)) * 0.9), front: [0, 0, 1], start: 'flat', end: 'flat', group: `ban${n}`, crease: 40 });
    p.tube('dong', [{ p: [O.x - s * 0.04, O.y + 0.05, O.z + 0.05], r: 0.028 }, { p: [O.x - s * 0.07, O.y, O.z + 0.085], r: 0.027 }, { p: [O.x - s * 0.03, O.y - 0.052, O.z + 0.096], r: 0.02 }], { seg: 5, div: 3, w: HW, color: rust(3, 1, 0.6), end: 'round', group: `ban${n}` });
  }

  // ---------- Chân ----------
  for (const [n, s] of SIDES) {
    const L = f.J[`leg${n}`]!;
    const K = f.J[`shin${n}`]!;
    p.tube('dong', [0.0, 0.1, 0.2, 0.3, 0.4].map((d) => { const t = smooth(0.34, 0.42, d); return { p: [L.x, L.y - d, 0] as V3, r: wide(d / 0.4, 0.13, 0.1), w: [[`leg${n}`, 1 - t], [`shin${n}`, t]] as Weights }; }), { seg: 10, div: 10, start: 'round', color: (a, v) => rust(a, v * 2 + s, 0.7 * (((v * 5) % 1) > 0.6 ? 1 : 0)), shape: (_, v) => 1 + 0.1 * ((v * 5 + 0.01) % 1), group: `chan${n}`, crease: 40 });
    const SH: Weights = [[`shin${n}`, 1]];
    // Vành ống chân ngả theo bàn chân, để lúc khuỵu gối không cắm xuống đất.
    const rim = (y: number): Weights => { const t = 0.75 * smooth(-0.18, -0.3, y); return [[`shin${n}`, 1 - t], [`foot${n}`, t]]; };
    const gy: [number, number, number][] = [[0.055, 0.075, 0.2], [0.05, 0.118, 0.9], [0.02, 0.125, 0.9], [0.01, 0.11, 0.1], [-0.12, 0.108, 0.1], [-0.13, 0.12, 0.9], [-0.15, 0.12, 0.9], [-0.16, 0.112, 0.1], [-0.27, 0.13, 0.1], [-0.285, 0.146, 0.9], [-0.325, 0.152, 0.8], [-0.33, 0.1, 0]];
    p.grid('dong', 16, gy.length - 1, (u, v) => { const [y, r, e] = gy[Math.round(v * (gy.length - 1))]!; const a = u * TAU; return { p: vec(K.x + Math.sin(a) * r, K.y + y, Math.cos(a) * r * (1 + 0.1 * Math.max(0, Math.cos(a)))), c: rust(a + 2, y * 5 + s, e), w: rim(y), uv: [a * 0.12, y] }; }, { crease: 35, group: `ongchan${n}` });
    teeth(p, 'dong', 16, (q, v) => { const a = q * TAU; const y = -0.235 - 0.032 * v; const r = 0.13 + 0.003 * v; return { p: vec(K.x + Math.sin(a) * r, K.y + y, Math.cos(a) * r * (1 + 0.1 * Math.max(0, Math.cos(a)))), c: GOLD, w: rim(y) }; }, false);
    drumFace(p, 'dong', vec(K.x, K.y + 0.02, 0.135), vec(0, 0.15, 1), 0.062, SH, 9, true);
    // Giày giáp ba lá chồng.
    p.grid('dong', 10, 9, (u, v) => {
      const a = (u - 0.5) * TAU;
      const z = -0.11 + v * 0.36;
      const st = ((v * 3.6) % 1) * 0.012;
      const w = (0.1 + st) * Math.sin(Math.min(1, v * 1.4 + 0.3) * PI * 0.5) * (1 - 0.4 * smooth(0.7, 1, v)) * (v === 0 || v === 1 ? 0.5 : 1);
      const top = (0.12 * (1 - smooth(0.25, 0.8, v)) + 0.045 + st) * (v === 1 ? 0.4 : 1);
      const y = Math.cos(a) > 0 ? 0.03 + Math.cos(a) * top : 0.03 + Math.cos(a) * 0.03;
      return { p: vec(K.x + s * 0.015 * v + Math.sin(a) * w, Math.max(0, y), z), c: rust(a, v * 2, st * 70), w: [[`foot${n}`, 1]], uv: [a * 0.1, z] };
    }, { crease: 35, group: `giay${n}` });
  }

  // ---------- Búa: một chiếc trống đồng gắn cán ----------
  const R = f.J['handR']!;
  const HR: Weights = [['handR', 1]];
  p.tube('go', [{ p: [R.x, R.y, R.z - 0.3], r: 0.032 }, { p: [R.x, R.y, R.z + 0.3], r: 0.03 }, { p: [R.x, R.y, R.z + 0.8], r: 0.034 }], { seg: 7, div: 5, w: HR, color: (a, v) => (v > 0.3 && v < 0.62 && Math.sin(v * 170 + a) > 0 ? '#8a6a42' : '#4a321f'), group: 'can', start: 'flat', front: [0, 1, 0] });
  p.tube('dong', [{ p: [R.x, R.y, R.z - 0.34], r: 0.022 }, { p: [R.x, R.y, R.z - 0.31], r: 0.05 }, { p: [R.x, R.y, R.z - 0.27], r: 0.036 }], { seg: 8, div: 4, w: HR, color: GOLD, group: 'can', start: 'flat', front: [0, 1, 0] });
  const bz = R.z + 0.78;
  const by: [number, number, number][] = [[0.182, 0.216, 0.9], [0.165, 0.226, 0.95], [0.14, 0.222, 0.3], [0.09, 0.205, 0.1], [0.05, 0.178, 0.1], [0.04, 0.186, 0.9], [0.02, 0.18, 0.2], [-0.07, 0.172, 0.1], [-0.08, 0.182, 0.9], [-0.1, 0.182, 0.8], [-0.15, 0.206, 0.2], [-0.182, 0.222, 0.9]];
  p.grid('dong', 20, by.length - 1, (u, v) => { const [y, r, e] = by[Math.round(v * (by.length - 1))]!; const a = u * TAU; return { p: vec(R.x + Math.sin(a) * r, R.y + y, bz + Math.cos(a) * r), c: rust(a, y * 6, e), w: HR, uv: [a * 0.2, y] }; }, { crease: 35, group: 'bua' });
  drumFace(p, 'dong', vec(R.x, R.y + 0.182, bz), vec(0, 1, 0), 0.214, HR, 16, true);
  p.grid('dong', 14, 1, (u, v) => ({ p: vec(R.x + Math.sin(u * TAU) * 0.22 * v, R.y - 0.18, bz + Math.cos(u * TAU) * 0.22 * v), c: PAT_DARK, w: HR }), { ao: 0, group: 'bua' });
  teeth(p, 'dong', 22, (q, v) => ({ p: vec(R.x + Math.sin(q * TAU) * (0.177 - 0.003 * v), R.y - 0.005 - 0.045 * v, bz + Math.cos(q * TAU) * (0.177 - 0.003 * v)), c: GOLD, w: HR }), false);
  for (const s of [1, -1]) for (const o of [-0.35, 0.35]) p.tube('dong', Array.from({ length: 6 }, (_, i) => { const t = (i / 5) * PI; const a = s * (PI / 2) + o; const r = 0.19 + 0.05 * Math.sin(t); return { p: [R.x + Math.sin(a) * r, R.y + 0.03 + 0.06 * Math.cos(t), bz + Math.cos(a) * r] as V3, r: [0.016, 0.009] as [number, number] }; }), { seg: 4, div: 6, w: HR, color: GOLD, group: 'bua', front: [0, 0, 1] });

  // ---------- Lành và nứt ----------
  // Ba nan đồng chắn cửa ngực: còn nguyên ở giai đoạn đầu, gãy cụt khi giáp nứt.
  for (const [i, x] of [-0.34, 0, 0.34].entries()) {
    const h = 0.158 * Math.sqrt(1 - (x / 0.76) ** 2);
    const bar = (t: number): V3 => { const y = WY + h * t; return arr(at(x, y, 0.022 * (1 - t * t))); };
    const rod = (mat: string, t0: number, t1: number, c: (v: number) => Tone, g: (v: number) => number, r1 = 1) => p.tube(mat, Array.from({ length: 5 }, (_, j) => { const t = wide(j / 4, t0, t1); return { p: bar(t), r: [0.017 * wide(j / 4, 1, r1), 0.011 * wide(j / 4, 1, r1)] as [number, number], w: [['chest', 1]] as Weights }; }), { seg: 5, div: 4, color: (_, v) => c(v), glow: (_, v) => g(v), end: 'flat', group: 'khung' });
    if (i !== 1) rod('lanh', -1, 1, (v) => rust(v * 3 + i, 1, 0.5 + 0.5 * bump(v - 0.5, 0.1)), () => 0);
    else for (const [t0, t1] of [[-1, -0.55], [1, 0.62]] as const) rod('lanh', t0, t1, (v) => rust(v * 3, 1, 0.6), () => 0, 0.6);
    const up = [-0.45, -0.75, -0.35][i]!;
    const dn = [0.55, 0.7, 0.8][i]!;
    rod('nut', -1, up, (v) => mix(rust(v * 3 + i, 1, 0.5), CRACK, smooth(0.8, 1, v)), (v) => smooth(0.85, 1, v), 0.45);
    rod('nut', 1, dn, (v) => mix(rust(v * 3 + i, 1, 0.5), CRACK, smooth(0.8, 1, v)), (v) => smooth(0.85, 1, v), 0.45);
  }
  // Đường nứt sáng, rìa đen, bò theo mặt giáp.
  const crack = (on: (x: number, y: number, off: number) => { p: ReturnType<typeof vec>; w: Weights }, path: [number, number][], r: number, salt: number, side = 1) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < 3; j++) {
      const [a, c] = [path[i]!, path[i + 1]!];
      const jag = i + j ? 0.45 * (rand(i * 3 + j, salt) - 0.5) : 0;
      const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
      pts.push([a[0] + (dx * j) / 3 - dy * jag, a[1] + (dy * j) / 3 + dx * jag]);
    }
    pts.push(path[path.length - 1]!);
    for (const [m, off, c, g] of [[2.4, 0.004, '#071310', 0], [1, 0.0065, CRACK, 1]] as const) p.grid('nut', pts.length - 1, 1, (u, v) => {
      const i = Math.round(u * (pts.length - 1));
      const [A, B] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const h = r * m * Math.sin(Math.min(1, 0.25 + u) * PI * 0.5) * (1 - u) ** 0.6 * (0.7 + 0.6 * rand(i, salt + 1)) * (v * 2 - 1);
      const q = on(pts[i]![0] - ((B[1] - A[1]) / l) * h, pts[i]![1] + ((B[0] - A[0]) / l) * h, off);
      return { ...q, c, g };
    }, { ao: 0, crease: 80, flip: side > 0 });
  };
  const body = (x: number, y: number, off: number) => ({ p: at(x / 0.31, y, off + ridge(y)), w: f.trunk(y) });
  crack(body, [[0.2, 1.33], [0.29, 1.38], [0.33, 1.45], [0.42, 1.48]], 0.013, 1);
  crack(body, [[0.24, 1.25], [0.36, 1.22], [0.44, 1.12], [0.56, 1.08], [0.66, 1.16]], 0.016, 2);
  crack(body, [[0.36, 1.22], [0.48, 1.28], [0.55, 1.38]], 0.01, 3);
  crack(body, [[-0.1, 1.11], [-0.16, 1.03], [-0.1, 0.96], [-0.17, 0.88]], 0.015, 4);
  crack(body, [[-0.16, 1.03], [-0.3, 1.02], [-0.4, 1.1], [-0.52, 1.07]], 0.013, 5);
  crack(body, [[-0.23, 1.32], [-0.33, 1.36], [-0.42, 1.31], [-0.55, 1.37]], 0.011, 6);
  crack(body, [[0.98, 1.4], [0.9, 1.28], [1.02, 1.17], [0.92, 1.04]], 0.018, 7);
  const hd = (x: number, y: number, off: number) => ({ p: helm(x / 0.15, y, off + hr(y)), w: HEAD });
  crack(hd, [[0.02, 0.2], [0.05, 0.12], [0.03, 0.07], [0.1, 0.03], [0.13, -0.05]], 0.012, 8);
  crack(hd, [[0.05, 0.12], [0.13, 0.13], [0.18, 0.08]], 0.008, 9);
  crack(hd, [[-0.05, -0.02], [-0.07, -0.08], [-0.04, -0.13]], 0.008, 10);
  for (const [n, s] of SIDES) {
    const [F, K] = [f.J[`fore${n}`]!, f.J[`shin${n}`]!];
    crack((x, y, off) => ({ p: vec(F.x + Math.sin(x / 0.11) * (0.118 + off), F.y + y, F.z + Math.cos(x / 0.11) * (0.118 + off)), w: [[`fore${n}`, 1]] }), [[s * 0.05, -0.02], [s * 0.02, -0.1], [s * 0.09, -0.15], [s * 0.05, -0.22]], 0.011, 11 + s);
    crack((x, y, off) => ({ p: vec(K.x + Math.sin(x / 0.12) * (0.122 + off), K.y + y, Math.cos(x / 0.12) * (0.134 + off)), w: [[`shin${n}`, 1]] }), [[s * 0.08, -0.03], [s * 0.03, -0.12], [s * 0.09, -0.2], [s * 0.04, -0.27]], 0.011, 14 + s);
  }

  p.resize(k);
  cuClips(p, b.hip * k);
  return p;
}
