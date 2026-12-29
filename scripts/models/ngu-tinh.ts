/** Ngư Tinh: cá thần khổng lồ, đầu và mình phủ vảy đá, hàm há đầy răng, mảnh trống cắm giữa trán. Dọc trục z, đầu hướng +z, y = 0 là mặt nước. */
import * as THREE from 'three';
import type { Shape } from '../../src/render/face.ts';
import { bend } from './mien.ts';
import { nguClips } from './ngu-dong-tac.ts';
import { PI, TAU, arr, curve, vec, wide } from './people.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Tone, type Vert, type Weights } from './sculpt.ts';

const ST = '#5f7079';
const ST_DARK = '#2b3840';
const ST_LIGHT = '#a3b2b0';
const MOSS = '#6d8a4a';
const BELLY = '#b9bfae';
const FLESH = '#7a2b30';
const FLESH_DARK = '#2a0d12';
const TOOTH = '#efe8d2';
const GOLD = '#d9a549';
const HOT = '#ffb24d';
const W: Weights = [['than', 1]];

export function buildNguTinh(id: string): Sculpt {
  const p = new Sculpt(id);
  p.voxel = 0.07;
  p.reach = 0.65;
  // [z, nửa ngang, lên, xuống, tâm]
  const cut = curve([[-6.3, 0.1, 0.32, 0.28, -0.1], [-5.4, 0.42, 0.68, 0.55, -0.06], [-4.1, 1.0, 1.2, 0.95, 0.1], [-2.7, 1.55, 1.72, 1.3, 0.38], [-1.1, 1.95, 2.05, 1.55, 0.66], [0.4, 2.08, 2.06, 1.6, 0.86], [1.5, 1.98, 1.78, 1.5, 0.98], [2.3, 1.72, 1.4, 0.3, 1.02], [3.0, 1.34, 0.98, 0.22, 1.03], [3.5, 0.86, 0.56, 0.15, 1.06], [3.74, 0.3, 0.16, 0.05, 1.1]]);
  // Xương sống: giữa thân là gốc, một nhánh ra đầu, một nhánh ra đuôi. Mỗi mốc là chỗ nối với đốt phía trước nó.
  const loose = (name: string, from: string, q: V3) => {
    p.bone(name, from, arr(vec(...q).sub(p.joint(from))));
    p.loose.add(name);
  };
  const joint = (name: string, from: string | null, z: number) => { const q = vec(0, cut(z)[3]!, z); p.bone(name, from, arr(from ? q.sub(p.joint(from)) : q)); };
  joint('than', null, -0.4);
  joint('co', 'than', 0.7);
  joint('dau', 'co', 1.5);
  p.bone('ham', 'dau', arr(vec(0, 0.92, 1.3).sub(p.joint('dau'))));
  joint('d0', 'than', -1.5);
  joint('d1', 'd0', -2.7);
  joint('d2', 'd1', -3.8);
  joint('d3', 'd2', -4.8);
  joint('duoi', 'd3', -5.7);
  loose('vi', 'duoi', [0, -0.1, -6.5]);
  const SPINE: [string, number][] = [['dau', 1.5], ['co', 0.7], ['than', -1.5], ['d0', -2.7], ['d1', -3.8], ['d2', -4.8], ['d3', -5.7], ['duoi', -99]];
  const spine = (z: number): Weights => {
    let left = 1;
    return SPINE.map(([n, at], i) => {
      const next = i === SPINE.length - 1 ? 0 : smooth(at + 0.42, at - 0.42, z);
      const k = left - Math.min(left, next);
      left = Math.min(left, next);
      return [n, k];
    });
  };
  const LIP = PI / 2 + 0.12;
  const at = (t: number, z: number, off = 0) => {
    const [rx, up, dn, cy] = cut(z) as [number, number, number, number];
    const [s, c] = [Math.sin(t), Math.cos(t)];
    // Thân hơi vuông ở lưng, má phồng sau mắt.
    const m = 1 + 0.05 * bump(z - 1.2, 0.7) * bump(Math.abs(t) - 1.3, 0.5) + 0.02 * noise(t * 3, z * 1.4);
    const n = vec(s / rx, c / (c > 0 ? up : dn), 0).normalize();
    return vec(s * rx * m, cy + c * (c > 0 ? up : dn) * m, z).addScaledVector(n, off);
  };
  const stone = (x: number, z: number, e: number): Tone => mix(mix(mix(ST_DARK, ST, 0.5 + 0.6 * e + 0.5 * fbm(x * 1.7, z * 1.7, 3)), ST_LIGHT, 0.55 * smooth(0.45, 1, e)), MOSS, 0.6 * smooth(0.12, 0.5, noise(x * 1.1 + 5, z * 0.9, 8)));

  // ---------- Mình ----------
  p.grid('da-tang', 26, 17, (u, v) => {
    const t = u * TAU - PI;
    const z = wide(v, -6.3, 1.5);
    const low = smooth(1.75, 2.4, Math.abs(t));
    return { p: at(t, z), c: mix(stone(t, z, 0), BELLY, 0.75 * low + 0.12 * low * Math.sin(z * 9)), w: W, uv: [t * 1.4, z] };
  }, { group: 'minh', crease: 70 });
  // Nửa đầu trên.
  p.grid('da-tang', 24, 11, (u, v) => {
    const t = wide(u, -LIP, LIP);
    const z = wide(v ** 0.85, 1.42, 3.74);
    return { p: at(t, z), c: stone(t * 2, z, 0.35), w: W, uv: [t * wide(v, 1.7, 0.5), z] };
  }, { group: 'dau', crease: 70 });

  // ---------- Hàm dưới há rộng ----------
  const jaw = curve([[1.35, 1.95, 1.42, 0.92], [2.2, 1.72, 1.02, 0.5], [2.95, 1.36, 0.66, 0.16], [3.45, 0.9, 0.42, 0.0], [3.72, 0.34, 0.2, -0.02]]);
  const jw = (t: number, z: number, off = 0) => {
    const [rx, dn, lip] = jaw(z) as [number, number, number];
    const n = vec(Math.sin(t) / rx, -Math.cos(t) / dn, 0).normalize();
    return vec(Math.sin(t) * rx, lip - Math.cos(t) * dn, z).addScaledVector(n, off);
  };
  /** Hàm dưới xoay quanh khớp sau má. Lúc thường há sẵn; giận, buồn thì khép lên, mỗi tiếng lại há ra. */
  const swing: Record<Shape, number> = { noi: 0.25, cuoi: -0.08, buon: -0.2, gian: -0.23, ngac: 0.12, nham: 0 };
  const hinge = vec(0, 0.92, 1.3);
  const drop = (e: Shape, q: THREE.Vector3) => {
    const z = q.z;
    q.sub(hinge).applyAxisAngle(vec(1, 0, 0), swing[e] * smooth(1.3, 2.1, z)).add(hinge);
    if (e === 'cuoi') q.y += 0.12 * bump(z - 2.0, 0.6);
    return q;
  };
  p.grid('da-tang', 20, 9, (u, v) => {
    const t = wide(u, -PI / 2, PI / 2);
    const z = wide(v ** 0.85, 1.35, 3.72);
    return { p: jw(t, z), c: mix(stone(t * 2 + 9, z, 0.2), BELLY, 0.6 * smooth(1.1, 0.3, Math.abs(t))), w: W, uv: [t * 1.3, z] };
  }, { group: 'ham', crease: 70, flip: true });
  // Lúc khép, cằm nhấc khỏi mặt đất: vuốt đầu hàm vào môi cho kín.
  bend(p, (e, q) => {
    const lip = jaw(q.z)[2]!;
    if (swing[e] < 0) q.y = lip + (q.y - lip) * (1 - 0.75 * smooth(3.45, 3.72, q.z));
    return drop(e, q);
  });
  // Khoang miệng đỏ sẫm: vòm, sàn, lưỡi, họng.
  p.grid('da', 10, 8, (u, v) => {
    const z = wide(v, 1.0, 3.66);
    const [rx, , , cy] = cut(z) as [number, number, number, number];
    const x = u * 2 - 1;
    return { p: vec(x * rx * 0.94, cy - 0.12 + 0.42 * (1 - x * x) * smooth(3.7, 2.6, z), z), c: mix(FLESH_DARK, FLESH, smooth(1.4, 3.2, z) * (0.7 + 0.3 * Math.cos(z * 14))), w: W, uv: [x, z] };
  }, { group: 'mieng', flip: true, ao: 0.5 });
  p.grid('da', 10, 8, (u, v) => {
    const z = wide(v, 1.0, 3.64);
    const [rx, dn, lip] = jaw(Math.max(1.35, z)) as [number, number, number];
    const x = u * 2 - 1;
    return { p: vec(x * rx * 0.92, lip - 0.45 * dn * (1 - x * x), z), c: mix(FLESH_DARK, FLESH, smooth(1.4, 3.2, z)), w: W, uv: [x, z] };
  }, { group: 'mieng', ao: 0.5 });
  bend(p, drop);
  p.tube('da', [{ p: [0, 0.75, 1.3], r: [0.75, 0.25] }, { p: [0, 0.38, 2.1], r: [0.72, 0.2] }, { p: [0, 0.18, 2.8], r: [0.5, 0.14] }, { p: [0, 0.2, 3.2], r: [0.22, 0.09] }], { seg: 10, div: 8, w: W, color: (a, v) => mix('#a14348', FLESH_DARK, 0.75 * bump(a, 0.25) + 0.5 * (1 - v)), front: [0, 1, 0], group: 'mieng', end: 'round' });
  bend(p, drop);
  p.blob('da', [0, 0.9, 1.15], [1.75, 0.95, 0.3], { color: '#12060a', w: W, detail: 1, ao: 0 });

  // Môi đá và răng nanh lởm chởm.
  for (const [f, up] of [[(s: number, z: number) => at(s * LIP, z, 0.02), true], [(s: number, z: number) => jw((s * PI) / 2, z, 0.02), false]] as const) {
    const path: V3[] = [];
    for (let i = 0; i <= 8; i++) path.push(arr(f(-1, wide((i / 8) ** 0.8, 1.45, 3.72))));
    for (let i = 8; i >= 0; i--) path.push(arr(f(1, wide((i / 8) ** 0.8, 1.45, 3.72))));
    p.tube('da-tang', path.map((q) => ({ p: q, r: [0.13, 0.15] as [number, number] })), { seg: 6, div: 40, w: W, color: (a, v) => stone(v * 20, a, 0.6 + 0.4 * noise(v * 40, 1)), front: [0, 1, 0], group: up ? 'dau' : 'ham', shape: (a, v) => 1 + 0.22 * noise(v * 46, a) });
    if (!up) bend(p, drop);
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
      const z = 1.95 + (i / 8) ** 0.8 * 1.74;
      const q = f(s, z);
      const L = (up ? [0.24, 0.34, 0.28, 0.5, 0.3, 0.62, 0.34, 0.46, 0.3] : [0.2, 0.3, 0.44, 0.3, 0.56, 0.36, 0.7, 0.4, 0.3])[i]! * (0.9 + 0.2 * rand(i, s + 2));
      const d = up ? -1 : 1;
      const inn = 0.93;
      p.tube('da', [{ p: [q.x * inn, q.y - d * 0.04, q.z - 0.05], r: 0.055 + L * 0.13 }, { p: [q.x * inn + s * 0.03, q.y + d * L * 0.55, q.z + 0.03], r: 0.035 + L * 0.08 }, { p: [q.x * inn - s * 0.03, q.y + d * L, q.z - 0.02], r: 0.006 }], { seg: 5, div: 3, w: W, color: (_, v) => mix('#8d7a58', TOOTH, smooth(0, 0.45, v)), group: 'rang', ao: 0.4 });
      if (!up) bend(p, drop);
    }
  }

  // ---------- Vảy đá ----------
  const plate = (o: (x: number, y: number, h: number) => ReturnType<typeof vec>, sz: number, c: (e: number) => Tone, thick: number) => {
    // Viền khiên: gốc nằm dưới vảy trước, mũi vểnh ra sau.
    const R: [number, number][] = [[-0.5, 0.5], [-0.58, 0.05], [-0.36, -0.42], [0, -0.66], [0.36, -0.42], [0.58, 0.05], [0.5, 0.5]];
    const lift = (y: number) => thick * (0.35 + 0.65 * smooth(0.5, -0.6, y));
    const V = (x: number, y: number, h: number, e: number): Vert => ({ p: o(x * sz, y * sz, h), c: c(e), w: W, uv: [x * sz + rand(Math.round(sz * 999)), y * sz] });
    const mid = V(0, -0.05, thick * 1.35, 0.55);
    const top = R.map(([x, y]) => V(x, y, lift(y), y < 0.3 ? 0.95 : 0.1));
    const bot = R.map(([x, y]) => V(x * 0.96, y * 0.96, -0.02, 0));
    const out: [Vert, Vert, Vert][] = [];
    for (let i = 0; i < 6; i++) out.push([mid, top[i]!, top[i + 1]!]);
    for (let i = 1; i < 5; i++) out.push([top[i]!, bot[i]!, bot[i + 1]!], [top[i]!, bot[i + 1]!, top[i + 1]!]);
    p.faces('da-tang', out.map(([a, b, c]) => [a, c, b]), { crease: 35, group: 'vay', ao: 0.35 });
  };
  let n = 0;
  for (let j = 0; j < 15; j++) {
    const z = wide(j / 14, -5.5, 1.75);
    const [rx, up] = cut(z) as [number, number];
    const size = wide(smooth(-5.5, 0.5, z), 0.36, 0.72);
    const arc = 1.95;
    const cnt = Math.max(3, Math.round(((rx + up) * 0.5 * arc * 2) / (size * 0.98)));
    for (let i = 0; i < cnt; i++) {
      const t0 = ((i + (j % 2 ? 0.5 : 0)) / cnt) * 2 * arc - arc;
      const k = n++;
      const sz = size * (0.94 + 0.24 * rand(k, 1));
      const tilt = 0.16 * (rand(k, 2) - 0.5);
      const R = (rx + up) / 2;
      plate((x, y, h) => at(t0 + (x + y * tilt) / R, z + y, h), sz, (e) => mix(stone(t0 * 2 + rand(k, 3) * 3, z + rand(k, 4), e), rand(k, 5) > 0.86 ? '#c3b596' : ST_DARK, rand(k, 5) > 0.86 ? 0.5 : 0.25 * rand(k, 6)), 0.1 + 0.07 * rand(k, 7));
    }
  }
  // Mảng đá trên đầu và má, nhỏ dần về mõm.
  for (let j = 0; j < 5; j++) {
    const z = 2.12 + j * 0.31;
    const [rx, up] = cut(z) as [number, number];
    const cnt = [8, 7, 6, 5, 4][j]!;
    for (let i = 0; i < cnt; i++) {
      const t0 = (((i + 0.5) / cnt) * 2 - 1) * 1.42;
      if (Math.abs(t0) < 0.42 && j < 2) continue;
      if (Math.abs(Math.abs(t0) - 0.98) < 0.36 && j < 2) continue;
      const k = n++;
      plate((x, y, h) => at(t0 + x / ((rx + up) / 2), z + y, h), 0.5 - j * 0.05, (e) => stone(t0 * 3, z * 2 + rand(k, 3), e), 0.07);
    }
  }
  // Tấm mang: hai gờ đá cong sau má.
  for (const s of [1, -1]) for (const [z, r] of [[1.25, 0.15], [0.78, 0.11]] as const)
    p.tube('da-tang', Array.from({ length: 7 }, (_, i) => { const t = wide(i / 6, 0.85, 2.15); return { p: arr(at(s * t, z - 0.42 * Math.sin((i / 6) * PI), 0.08)), r: [r * (0.5 + Math.sin((i / 6) * PI)), r] as [number, number] }; }), { seg: 6, div: 10, w: W, color: (a, v) => stone(v * 4, a, 0.7), front: [0, 0, 1], group: 'mang' });

  // ---------- Mắt ----------
  for (const s of [1, -1]) {
    const E = at(s * 0.98, 2.3, -0.02);
    const N = at(s * 0.98, 2.3, 1).sub(at(s * 0.98, 2.3, 0)).add(vec(0, 0, 0.45)).normalize();
    p.blob('da', arr(E), 0.36, { color: (d) => mix('#ffe58a', '#e07a1c', smooth(0.75, 0.2, d.dot(N))), w: W, detail: 2, glow: 0.85, ao: 0 });
    // Mắt nheo hay khép: dẹt lại theo chiều dọc trong hốc đá.
    const U = vec(0, 1, 0).addScaledVector(N, -N.y).normalize();
    const squint: Record<Shape, number> = { noi: 1, cuoi: 0.7, buon: 0.72, gian: 0.62, ngac: 1.08, nham: 0.07 };
    const lids = (e: Shape, q: THREE.Vector3) => {
      const d = q.clone().sub(E);
      q.addScaledVector(U, (squint[e] - 1) * d.dot(U));
      // Nhắm hẳn thì cả tròng thụt vào hốc.
      return e === 'nham' ? q.addScaledVector(N, -0.8 * Math.max(0, d.dot(N)) - 0.02) : q;
    };
    bend(p, lids);
    // Con ngươi khe dọc.
    const R = N.clone().cross(U);
    const V = (a: number, k: number): Vert => ({ p: E.clone().addScaledVector(N.clone().addScaledVector(U, Math.sin(a) * 0.75 * k).addScaledVector(R, Math.cos(a) * 0.2 * k).normalize(), 0.372), c: '#0c0906', w: W });
    p.faces('da', Array.from({ length: 10 }, (_, i) => [V(0, 0), V((i / 10) * TAU, 1), V(((i + 1) / 10) * TAU, 1)].reverse() as [Vert, Vert, Vert]), { ao: 0 });
    bend(p, lids);
    p.faces('da', Array.from({ length: 10 }, (_, i) => [V(0, 0), V((i / 10) * TAU, 1), V(((i + 1) / 10) * TAU, 1)] as [Vert, Vert, Vert]), { ao: 0 });
    bend(p, lids);
    // Hốc mắt và gờ mày đá đè xuống, nhìn dữ.
    p.tube('da-tang', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return { p: arr(E.clone().addScaledVector(N, 0.06).addScaledVector(U, Math.sin(a) * 0.39).addScaledVector(R, Math.cos(a) * 0.4)), r: 0.12 }; }), { seg: 5, div: 14, w: W, color: (a, v) => stone(v * 7, a, 0.55), front: arr(N), group: 'dau' });
    p.tube('da-tang', [{ p: arr(at(s * 0.42, 2.75, 0.06)), r: [0.12, 0.14] }, { p: arr(at(s * 0.62, 2.5, 0.2)), r: [0.2, 0.2] }, { p: arr(at(s * 0.82, 2.1, 0.32)), r: [0.24, 0.24] }, { p: arr(at(s * 1.0, 1.6, 0.34)), r: [0.16, 0.18] }, { p: arr(at(s * 1.08, 1.2, 0.42)), r: 0.03 }], { seg: 7, div: 9, w: W, color: (a, v) => stone(v * 6, a + 3, 0.85), front: [0, 1, 0], group: 'dau', shape: (a, v) => 1 + 0.18 * noise(v * 12, a * 2) });
    // Giận thì đầu mày đè xuống mõm, buồn thì đầu mày nhướn lên, đuôi mày sụp.
    bend(p, (e, q) => {
      const [inn, out] = [smooth(2.0, 2.7, q.z), smooth(2.2, 1.5, q.z)];
      q.y += e === 'gian' ? 0.06 * out - 0.17 * inn : e === 'buon' ? 0.2 * inn - 0.16 * out : e === 'ngac' ? 0.16 : e === 'cuoi' ? 0.05 : 0;
      return q;
    });
    // Lỗ mũi.
    p.blob('da', arr(at(s * 0.4, 3.42, 0.0)), [0.08, 0.05, 0.1], { color: '#0c0c10', w: W, detail: 1, ao: 0 });
    // Râu dài.
    for (const [z, l, o] of [[3.1, 1, 0], [2.5, 0.75, 0.35]] as const) { const q = jw((s * PI) / 2.2, z, 0.05); const [r0, r1] = [`rau${s > 0 ? 'L' : 'R'}${o ? 1 : 0}`, `ria${s > 0 ? 'L' : 'R'}${o ? 1 : 0}`]; const mid: V3 = [q.x + s * (0.75 + o * 0.6) * l, q.y - 0.5 * l, q.z + 0.12]; loose(r0, 'ham', arr(q)); loose(r1, r0, mid); p.tube('da', [{ p: arr(q), r: 0.1, w: [['ham', 1]] }, { p: [q.x + s * 0.45 * l, q.y - 0.15, q.z + 0.2], r: 0.075, w: [[r0, 1]] }, { p: [q.x + s * (0.95 + o) * l, q.y - 0.75 * l, q.z + 0.05], r: 0.05, w: [[r0, 0.4], [r1, 0.6]] }, { p: [q.x + s * (1.15 + o) * l, q.y - 1.35 * l, q.z - 0.35], r: 0.012, w: [[r1, 1]] }], { seg: 6, div: 9, w: W, color: (_, v) => mix('#8d9a8c', '#c9a469', v), group: 'rau' }); bend(p, (e, r) => drop(e, r.clone().setZ(z)).sub(r.clone().setZ(z)).add(r)); }
  }

  // ---------- Mảnh trống trên trán ----------
  const O = at(0, 2.18, 0.1);
  const N = vec(0.1, 0.86, 0.62).normalize();
  const U = vec(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const S = N.clone().cross(U);
  const edge = (a: number) => (a > 0.5 && a < 2.5 ? 0.5 + 0.26 * Math.abs(Math.sin(a * 5.3)) + 0.1 * Math.sin(a * 11) : 1);
  const disc = (k: number, a: number, h: number) => { const r = Math.min(k, edge(a)) * 0.6; return O.clone().addScaledVector(U, Math.cos(a) * r).addScaledVector(S, Math.sin(a) * r).addScaledVector(N, h); };
  const rows: [number, number, Tone, number][] = [[1.0, -0.12, '#5b3d1c', 0], [1.02, 0.06, GOLD, 0], [0.88, 0.08, GOLD, 0], [0.84, 0.045, '#3f7466', 0], [0.66, 0.045, '#5a8d78', 0], [0.62, 0.07, GOLD, 0], [0.54, 0.04, '#3f7466', 0], [0.3, 0.05, HOT, 0.5], [0, 0.07, '#ffe9b0', 1]];
  p.grid('dong', 28, rows.length - 1, (u, v) => { const [k, h, c, g] = rows[Math.round(v * (rows.length - 1))]!; const a = u * TAU; return { p: disc(k, a, h), c, g, w: W, uv: [Math.cos(a) * k * 0.6, Math.sin(a) * k * 0.6] }; }, { crease: 30, group: 'trong', flip: true, ao: 0.4 });
  p.faces('dong', Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; const V = (k: number, b: number, h: number): Vert => ({ p: disc(k, b, h), c: k > 0.3 ? GOLD : '#fff3c8', g: k > 0.3 ? 0.35 : 1, w: W }); return [V(0.2, a - 0.24, 0.08), V(0.2, a + 0.24, 0.08), V(0.52, a, 0.09)].reverse() as [Vert, Vert, Vert]; }), { ao: 0 });
  // Mạch nóng lan từ mảnh trống ra đá.
  for (const [i, d] of [[0.55, -0.6], [-0.6, -0.5], [0.35, 0.95], [-0.42, 0.9], [0.05, -1.25], [0.0, 1.15]].entries()) {
    const pts = Array.from({ length: 6 }, (_, j) => { const q = j / 5; return at(d[0]! * (0.42 + 0.6 * q) / 1.2 + 0.05 * (rand(i, j) - 0.5), 2.18 + d[1]! * (0.45 + 0.6 * q) + 0.1 * (rand(j, i + 9) - 0.5), 0.115); });
    p.tube('dong', pts.map((q, j) => ({ p: arr(q), r: 0.035 * (1 - j / 6.5) })), { seg: 4, div: 6, w: W, color: HOT, glow: () => 1, front: [0, 1, 0], ao: 0 });
  }

  // ---------- Vây ----------
  const fan = (n2: number, nv: number, f: (u: number, v: number) => ReturnType<typeof vec>, nrm: V3, thick: number, group: string) => {
    const NN = vec(...nrm);
    for (const m of [1, -1]) p.grid('da-tang', n2 * 2, nv, (u, v) => {
      const ray = Math.abs(Math.cos(u * n2 * PI));
      const e = u === 0 || u === 1 || v === 1 ? 0 : 1;
      return { p: f(u, v * (1 - 0.13 * (1 - ray) * v)).addScaledVector(NN, m * thick * (1 - 0.75 * v) * (0.35 + 0.65 * ray) * e), c: mix(mix('#26444c', '#4d8186', v), stone(u * 5, v * 2, 0.8), ray * (1 - 0.5 * v)), w: W, uv: [u * 2, v * 2] };
    }, { flip: m < 0, crease: 50, group });
  };
  // Vây lưng: dãy gai đá nối màng.
  const back = (z: number) => at(0, z, -0.05);
  fan(9, 4, (u, v) => { const z = wide(u, 1.35, -4.9); const h = 1.02 * Math.sin(Math.min(1, u * 1.5 + 0.18) * PI * 0.62) * (1 - 0.35 * u); const q = back(z); return vec(0, q.y + v * h * 0.92, z - v * h * 0.75); }, [-1, 0, 0], 0.09, 'lung');
  for (let i = 0; i <= 9; i++) { const u = i / 9; const z = wide(u, 1.35, -4.9); const h = 1.08 * Math.sin(Math.min(1, u * 1.5 + 0.18) * PI * 0.62) * (1 - 0.35 * u); const q = back(z); p.tube('da-tang', [{ p: [0, q.y - 0.1, z], r: 0.17 }, { p: [0, q.y + h * 0.5, z - h * 0.36], r: 0.1 }, { p: [0, q.y + h * 0.98, z - h * 0.86], r: 0.012 }], { seg: 5, div: 4, w: W, color: (_, v) => mix(ST_DARK, BELLY, smooth(0.3, 1, v)), group: 'lung' }); }
  for (const s of [1, -1]) {
    // Vây ngực xòe như cánh quạt.
    const B = at(s * 1.72, 0.35, -0.05);
    const n = s > 0 ? 'L' : 'R';
    p.bone(`vay${n}`, 'than', arr(B.clone().sub(p.joint('than'))));
    loose(`mep${n}`, `vay${n}`, [B.x + s * 0.55, B.y - 0.5, B.z - 0.25]);
    loose(`bung${n}`, 'd0', [s * 0.8, -0.66, -2.45]);
    fan(6, 5, (u, v) => { const a = wide(u, -0.35, 1.45); const L = 1.75 * (0.72 + 0.35 * Math.sin(u * PI * 0.8 + 0.4)); return vec(B.x + s * (0.12 + Math.cos(a) * 0.62 * L * v), B.y - Math.sin(a) * L * v * 0.72 + 0.2 * v * v, B.z + 0.35 - u * 0.75 - v * L * (0.45 + 0.3 * u)); }, [s * 0.4, 0.9, 0.2], 0.1, `nguc${s}`);
    fan(3, 3, (u, v) => vec(s * (0.75 + 0.35 * v + 0.2 * u), -0.62 - v * 0.55 + 0.1 * u, -2.2 - u * 0.7 - v * 0.8), [s, 0.3, 0], 0.07, `bung${s}`);
  }
  // Đuôi lưỡi liềm dựng đứng.
  fan(9, 5, (u, v) => { const a = wide(u, -1.15, 1.2); const L = 1.35 + 0.65 * Math.abs(a) ** 1.4; return vec(0.05 * Math.sin(v * 3), -0.1 + Math.sin(a) * L * v * 0.95 + a * 0.18, -5.95 - Math.cos(a) * L * v * 0.75); }, [1, 0, 0], 0.09, 'duoi');
  // Rong rêu rủ hai bên sườn.
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; const z = -4.2 + i * 0.46; const q = at(s * (1.05 + 0.4 * rand(i, 3)), z, 0.14); const L = 0.6 + 0.5 * rand(i, 4); const at0 = spine(z); loose(`rong${i}`, at0.reduce((m, x) => (x[1] > m[1] ? x : m))[0], arr(q)); const R: Weights = [[`rong${i}`, 1]]; p.tube('reu', [{ p: arr(q), r: [0.1, 0.04], w: at0.filter(([, k]) => k > 0) }, { p: [q.x + s * 0.12, q.y - L * 0.5, z - 0.1], r: [0.09, 0.03], w: R }, { p: [q.x + s * 0.04, q.y - L, z - 0.2], r: [0.02, 0.01], w: R }], { seg: 4, div: 4, w: W, color: (_, v) => mix('#33502e', '#8ea650', v), front: [s, 0, 0], group: 'rong' }); }
  p.reweigh((v, group) => {
    if (group === 'rau' || group === 'rong') return null;
    const { x, y, z } = v.p;
    const n = x > 0 ? 'L' : 'R';
    // Hàm dưới là những khối có hình mặt trong các nhóm miệng.
    if (['ham', 'mieng', 'rang'].includes(group) && v.mien) { const t = smooth(1.3, 2.1, z); return [['ham', t], ['dau', 1 - t]]; }
    if (group.startsWith('nguc')) {
      const d = v.p.distanceTo(p.joint(`vay${n}`));
      const [a, b] = [smooth(0.05, 0.4, d), smooth(0.55, 1.4, d)];
      return [['than', 1 - a], [`vay${n}`, a * (1 - b)], [`mep${n}`, a * b]];
    }
    if (group.startsWith('bung')) { const t = smooth(0.1, 0.6, v.p.distanceTo(p.joint(`bung${n}`))); return [...spine(z).map(([m, k]) => [m, k * (1 - t)] as [string, number]), [`bung${n}`, t]]; }
    if (group === 'duoi') { const t = smooth(-6.25, -7.2, z - 0.25 * Math.abs(y)); return [['duoi', 1 - t], ['vi', t]]; }
    return ['dau', 'ham', 'mieng', 'rang', 'trong'].includes(group) && z > 1.6 ? [['dau', 1]] : spine(z);
  });
  nguClips(p);
  return p;
}
