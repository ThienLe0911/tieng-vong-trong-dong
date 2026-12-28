/** An: thợ đúc đồng 19 tuổi. Áo chàm xắn tay, tạp dề da cháy sém, tóc búi, dùi trống đồng. */
import * as THREE from 'three';
import { AN_BASE, anClips } from './an-dong-tac.ts';
import { HUMAN, humanBones, humanClips } from './human.ts';
import { moves, type Moves } from './mien.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Key, type Tone, type Vert, type Weights } from './sculpt.ts';

const PI = Math.PI;
const SKIN = '#eab183';
const SKIN_WARM = '#d5805a';
const CHAM = '#2f4f92';
const CHAM_DARK = '#1b2c58';
const CHAM_LIGHT = '#5478bd';
const RED = '#c4402a';
const RED_DARK = '#7d2219';
const CREAM = '#e3cfa0';
const LEATHER = '#a96f3e';
const LEATHER_DARK = '#6d4324';
const CHAR = '#1d1411';
const PANTS = '#4a3d38';
const PANTS_DARK = '#2b2322';
const HAIR = '#1c1413';
const HAIR_LIGHT = '#3d2b25';
const BRONZE = '#b9822f';
const GOLD = '#e8b552';
const PATINA = '#4f8f7c';
const WOOD = '#7d5230';

export function buildAn(id: string): Sculpt {
  const p = new Sculpt(id);
  humanBones(p, HUMAN, 1, true);
  // Tạp dề treo ở hai khớp háng, để mỗi vạt đi trước đùi bên đó.
  for (const [n, x] of [['L', 1], ['R', -1]] as const) p.bone(`apron${n}`, 'hips', [HUMAN.hipW * x, 0, 0]);
  const loose = (name: string, parent: string, at: V3) => {
    p.bone(name, parent, at);
    p.loose.add(name);
  };
  // Hai đuôi khăn thắt lưng, hai đuôi khăn đầu (mỗi đuôi hai đốt), búi tóc, tóc mai, tóc gáy.
  const KNOT: V3 = [0.036, 0.07, -0.13];
  for (const [n, len] of [['L', 0.43], ['R', 0.35]] as const) {
    loose(`sash${n}1`, 'hips', KNOT);
    loose(`sash${n}2`, `sash${n}1`, [0, -len * 0.5, -0.02]);
  }
  for (const [n, len] of [['L', 0.2], ['R', 0.16]] as const) {
    loose(`band${n}1`, 'head', [0, 0.146, -0.142]);
    loose(`band${n}2`, `band${n}1`, [0, -len * 0.5, -0.035]);
  }
  loose('hair', 'head', [0, 0.2, -0.07]);
  loose('nape', 'head', [0, 0.05, -0.105]);
  for (const [n, x] of [['L', 1], ['R', -1]] as const) loose(`lock${n}`, 'head', [0.09 * x, 0.17, 0.06]);
  const J = Object.fromEntries(p.bones.map((b) => [b.name, p.joint(b.name)]));
  const j = (n: string, x = 0, y = 0, z = 0): V3 => [J[n]!.x + x, J[n]!.y + y, J[n]!.z + z];

  // ---------- Thân áo ----------
  const PROFILE: [y: number, rx: number, rz: number, cz: number][] = [
    [0.775, 0.206, 0.158, -0.008], [0.85, 0.184, 0.142, -0.008], [0.93, 0.139, 0.106, 0], [1.02, 0.143, 0.108, 0.004], [1.13, 0.163, 0.12, 0.008],
    [1.24, 0.18, 0.121, 0.004], [1.33, 0.196, 0.108, -0.004], [1.395, 0.182, 0.086, -0.012], [1.437, 0.112, 0.07, -0.014], [1.468, 0.06, 0.057, -0.01],
  ];
  const prof = (y: number) => {
    let i = 0;
    while (i < PROFILE.length - 2 && y > PROFILE[i + 1]![0]) i++;
    const [a, b, c, d] = [PROFILE[Math.max(0, i - 1)]!, PROFILE[i]!, PROFILE[i + 1]!, PROFILE[Math.min(PROFILE.length - 1, i + 2)]!];
    const t = THREE.MathUtils.clamp((y - b[0]) / (c[0] - b[0]), 0, 1);
    return [1, 2, 3].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)) as [number, number, number];
  };
  /** Trọng số theo chiều cao thân. */
  const trunk = (y: number, x = 0): Weights => {
    const s = smooth(0.84, 1.0, y);
    const c = smooth(1.06, 1.22, y);
    // Mỏm vai đi theo xương đòn.
    const v = 0.6 * smooth(0.09, 0.19, Math.abs(x)) * smooth(1.25, 1.36, y);
    return [['hips', 1 - s], ['spine', s * (1 - c)], ['chest', s * c * (1 - v)], [x > 0 ? 'shoulderL' : 'shoulderR', s * c * v]];
  };
  const fold = (a: number, y: number) =>
    1 + 0.03 * Math.sin(a * 13 + noise(a * 2, y * 9) * 2) * bump(y - 0.9, 0.07) + 0.035 * Math.sin(a * 9 + 1) * smooth(0.87, 0.77, y) + 0.018 * noise(Math.sin(a) * 6, y * 16 + a, 3) + 0.012 * Math.sin(y * 70 + Math.abs(a) * 5) * bump(Math.abs(a) - 1.5, 0.7) * smooth(0.95, 1.1, y);
  const skinOf = (a: number, y: number, off = 0) => {
    const [rx, rz, cz] = prof(y);
    const m = fold(a, y);
    // Lưng hơi phẳng, ngực hơi đầy.
    const n = new THREE.Vector3(Math.sin(a) / rx, 0, Math.cos(a) / rz).normalize();
    return new THREE.Vector3(Math.sin(a) * rx * m, y, Math.cos(a) * rz * m + cz + 0.012 * bump(y - 1.2, 0.08) * Math.max(0, Math.cos(a)) ** 2).addScaledVector(n, off);
  };
  const cloth = (a: number, y: number) => {
    const f = (fold(a, y) - 1) * 9;
    return mix(mix(CHAM_DARK, CHAM, 0.72 + f), CHAM_LIGHT, 0.14 * fbm(a * 3, y * 12) + 0.3 * smooth(1.25, 1.42, y) + Math.max(0, f) * 0.35);
  };
  p.grid('vai', 24, 14, (u, v) => {
    const a = (u - 0.5) * PI * 2;
    const y = 0.775 + v * (1.462 - 0.775);
    return { p: skinOf(a, y), c: cloth(a, y), w: trunk(y, skinOf(a, y).x), uv: [a * 0.16, y] };
  }, { crease: 80, flip: true });
  /** Dải nằm trên mặt thân áo. */
  const onBody = (mat: string, a0: number, a1: number, y0: number, y1: number, nu: number, nv: number, off: number, color: (a: number, y: number) => Tone, crease = 60) =>
    p.grid(mat, nu, nv, (u, v) => {
      const a = a0 + (a1 - a0) * u;
      const y = y0 + (y1 - y0) * v;
      return { p: skinOf(a, y, off), c: color(a, y), w: trunk(y, skinOf(a, y, off).x), uv: [a * 0.16, y] };
    }, { crease, flip: true });
  /** Răng cưa hoa văn Đông Sơn trên một mặt cho trước. */
  const teeth = (mat: string, n: number, at: (k: number, v: number) => Vert, up = true) =>
    p.faces(mat, Array.from({ length: n }, (_, i) => {
      const [a, b, c] = [at(i / n, up ? 0 : 1), at((i + 0.9) / n, up ? 0 : 1), at((i + 0.45) / n, up ? 1 : 0)];
      return up ? [a, b, c] : [a, c, b];
    }), { ao: 0 });
  // Gấu áo thêu.
  onBody('vai', -PI, PI, 0.768, 0.8, 26, 1, 0.004, () => RED);
  teeth('vai', 22, (k, v) => ({ p: skinOf(k * PI * 2 - PI, 0.804 + v * 0.022, 0.0045), c: CREAM, w: trunk(0.8) }));

  // Cổ áo chéo, để lộ cổ.
  p.grid('da', 6, 5, (u, v) => {
    const y = 1.268 + v * 0.17;
    const half = (y - 1.268) / 2.5 + 0.002;
    const a = Math.asin(THREE.MathUtils.clamp(((u - 0.5) * 2 * half) / prof(y)[0], -0.95, 0.95));
    return { p: skinOf(a, y, 0.004), c: mix(SKIN, SKIN_WARM, 0.35 + 0.3 * (1 - v)), w: trunk(y) };
  }, { flip: true });
  for (const s of [1, -1]) {
    const line: Key[] = [];
    for (const [a, y] of [[s * -0.18, 1.222], [0, 1.262], [s * 0.2, 1.325], [s * 0.42, 1.388], [s * 0.95, 1.432], [s * 1.8, 1.448], [s * PI, 1.45]] as const) line.push({ p: skinOf(a, y, 0.006).toArray() as V3, r: [0.017, 0.0075], w: trunk(y, skinOf(a, y).x) });
    p.tube('vai', line, { seg: 5, div: 10, color: (a) => (Math.abs(a) > 1.2 && Math.abs(a) < 2 ? RED : CHAM_LIGHT), front: [0, 0.35, 1], crease: 50, end: 'flat', start: 'flat' });
  }

  // ---------- Tạp dề da ----------
  const scorch = (x: number, y: number) => {
    const n = fbm(x * 16, y * 13, 2);
    const edge = smooth(0.6, 0.45, y + n * 0.06);
    const spot = smooth(0.32, 0.55, fbm(x * 9 + 4, y * 9, 7));
    return mix(mix(mix(LEATHER, LEATHER_DARK, 0.35 + n * 0.55), CHAR, spot * 0.75), CHAR, edge);
  };
  onBody('da-thuoc', -0.82, 0.82, 0.95, 1.262, 8, 5, 0.011, (a, y) => mix(scorch(Math.sin(a) * 0.17, y), '#b98350', smooth(1.245, 1.258, y) + smooth(0.76, 0.82, Math.abs(a)) * 0.8));
  p.grid('da-thuoc', 12, 9, (u, v) => {
    const x = (u - 0.5) * 2;
    const wide = 0.15 + 0.035 * smooth(0, 0.6, v);
    const hem = 0.022 * Math.abs(noise(u * 9, 1)) + 0.03 * x * x;
    const y = 0.945 - v * (0.5 - hem);
    const [rx, rz, cz] = prof(Math.max(0.79, y));
    const X = x * wide;
    const z = cz + rz * Math.sqrt(Math.max(0.05, 1 - (X / (rx + 0.03)) ** 2)) + 0.028 + v * 0.016 + 0.008 * Math.sin(x * 7 + 0.6) * v;
    // Từ khớp háng trở xuống, vải đi trọn theo đùi bên nó; chỉ một dải hẹp ở giữa căng giữa hai đùi.
    const leg = smooth(0.9, 0.8, y);
    const L = smooth(-0.16, 0.16, x);
    return { p: new THREE.Vector3(X, y, z), c: mix(scorch(X, y), '#b98350', smooth(0.88, 0.97, Math.abs(x)) * (1 - v) * 0.8), w: [['hips', 1 - leg], ['apronL', leg * L], ['apronR', leg * (1 - L)]], uv: [X, y] };
  });
  // Túi và quai chéo sau lưng, khóa là một mặt trống nhỏ.
  onBody('da-thuoc', -0.4, 0.4, 1.02, 1.12, 4, 2, 0.02, (_, y) => mix(LEATHER, '#b98350', smooth(1.1, 1.12, y)));
  for (const s of [1, -1]) {
    const line: Key[] = [];
    for (const [a, y] of [[0.52, 1.25], [0.72, 1.33], [1.12, 1.396], [1.85, 1.398], [2.45, 1.345], [2.85, 1.25], [PI, 1.17], [3.55, 1.08], [4.0, 0.975]] as const) line.push({ p: skinOf(s * a, y, 0.009).toArray() as V3, r: [0.019, 0.0055], w: trunk(y, skinOf(s * a, y).x) });
    p.tube('da-thuoc', line, { seg: 5, div: 14, color: (a) => (Math.abs(Math.abs(a) - PI / 2) < 0.6 ? '#b98350' : LEATHER), front: [0, 0.3, 1], crease: 45 });
  }
  const back = skinOf(PI, 1.17, 0.013);
  drumFace(p, 'dong', back, new THREE.Vector3(0, 0.02, -1), 0.05, trunk(1.17), 8);

  // ---------- Khăn thắt lưng đỏ, nơ và hai đuôi sau lưng ----------
  onBody('vai', -PI, PI, 0.892, 0.968, 20, 3, 0.018, (a, y) => mix(RED, RED_DARK, 0.4 + 0.6 * Math.sin(y * 210 + Math.sin(a * 3) * 1.6)), 50);
  const knot = skinOf(PI - 0.25, 0.93, 0.024).toArray() as V3;
  p.blob('vai', knot, [0.03, 0.026, 0.022], { color: RED, w: [['hips', 0.6], ['spine', 0.4]], detail: 1 });
  for (const s of [1, -1]) {
    p.tube('vai', [{ p: knot, r: [0.008, 0.008] }, { p: [knot[0] + s * 0.05, knot[1] + 0.03, knot[2] - 0.018], r: [0.026, 0.01] }, { p: [knot[0] + s * 0.092, knot[1] - 0.004, knot[2] - 0.004], r: [0.024, 0.01] }, { p: [knot[0] + s * 0.02, knot[1] - 0.012, knot[2] - 0.004], r: [0.01, 0.006] }], { seg: 5, div: 6, w: [['hips', 0.7], ['spine', 0.3]], color: (a) => mix(RED, RED_DARK, 0.3 + 0.3 * Math.cos(a * 2)), front: [0, 0, -1], crease: 60 });
    const len = s > 0 ? 0.43 : 0.35;
    p.grid('vai', 2, 7, (u, v) => {
      const x = (u - 0.5) * (0.05 + 0.035 * v);
      const y = knot[1] - 0.01 - v * len - (v > 0.99 ? 0.03 * Math.abs(u - 0.5) * 2 : 0);
      const [a, b] = [smooth(0, 0.18, v), smooth(0.35, 0.7, v)];
      const n = s > 0 ? 'L' : 'R';
      const q = new THREE.Vector3(knot[0] + s * (0.014 + 0.05 * v) + x, y, knot[2] - 0.012 - 0.03 * Math.sin(v * 5 + s) * v - 0.012 * Math.cos(u * PI * 2) * (0.4 + v));
      return { p: q, c: v > 0.86 && v < 0.94 ? CREAM : mix(RED, RED_DARK, 0.25 + 0.5 * Math.sin(u * 7 + v * 5)), w: [['hips', 1 - a], [`sash${n}1`, a * (1 - b)], [`sash${n}2`, a * b]], uv: [x, y] };
    }, { crease: 70, flip: true });
  }

  // ---------- Quần, xà cạp, giày ----------
  p.tube('vai', [{ p: [0, 0.9, 0], r: [0.128, 0.098] }, { p: [0, 0.83, -0.004], r: [0.148, 0.112] }, { p: [0, 0.78, -0.004], r: [0.13, 0.1] }], { seg: 12, div: 2, w: [['hips', 1]], color: PANTS_DARK, end: 'round' });
  const pants = (y: number) => (a: number, v: number) => mix(PANTS_DARK, PANTS, 0.65 + 0.5 * noise(a * 1.6, v * 7 + y, 5) + 0.25 * Math.cos(a));
  const crinkle = (at: number, w: number) => (a: number, v: number) => 1 + 0.045 * Math.sin(v * 46 + Math.sin(a + 0.6) * 2.4) * bump(v - at, w) + 0.02 * noise(a * 1.5, v * 6, 9);
  for (const [n, s] of [['L', 1], ['R', -1]] as const) {
    const W: Weights = [[`leg${n}`, 1]];
    const S: Weights = [[`shin${n}`, 1]];
    /** Cổ giày ôm cẳng chân, thân giày đi theo bàn chân. */
    const B = (y: number): Weights => {
      const k = 0.85 * smooth(0.085, 0.13, y);
      return [[`foot${n}`, 1 - k], [`shin${n}`, k]];
    };
    const K = J[`shin${n}`]!;
    p.tube('vai', [{ p: j(`leg${n}`), r: [0.076, 0.088] }, { p: j(`leg${n}`, 0.002 * s, -0.13, 0.004), r: [0.08, 0.09] }, { p: j(`leg${n}`, 0.003 * s, -0.29, 0.006), r: [0.067, 0.071] }, { p: j(`shin${n}`), r: 0.0605 }], { seg: 10, div: 6, w: W, color: pants(1), shape: crinkle(0.95, 0.2), start: 'round', end: 'round', group: `chan${n}` });
    p.tube('vai', [{ p: j(`shin${n}`), r: 0.0605 }, { p: j(`shin${n}`, 0, -0.1, -0.006), r: [0.061, 0.066] }, { p: j(`shin${n}`, 0, -0.19, -0.006), r: [0.061, 0.064] }, { p: j(`shin${n}`, 0, -0.225, -0.004), r: [0.046, 0.05] }], { seg: 10, div: 5, w: S, color: pants(4), shape: crinkle(0.75, 0.3), start: 'round', group: `chan${n}` });
    // Xà cạp quấn chéo.
    p.tube('vai', [{ p: [K.x, 0.232, -0.004], r: [0.049, 0.053] }, { p: [K.x, 0.15, -0.002], r: [0.043, 0.047] }, { p: [K.x, 0.062, 0], r: [0.037, 0.043] }], { seg: 8, div: 8, w: S, color: (a, v) => (((v * 5 + a / (PI * 2) + 9) % 1) < 0.2 ? '#8d7a58' : mix('#cdb88c', '#a8946b', noise(a, v * 9) * 0.5 + 0.4)), shape: (a, v) => 1 + 0.07 * (1 - ((v * 5 + a / (PI * 2) + 9) % 1)), group: `chan${n}`, crease: 40 });
    p.tube('vai', [{ p: [K.x, 0.24, -0.004], r: [0.053, 0.057] }, { p: [K.x, 0.218, -0.004], r: [0.053, 0.057] }], { seg: 9, div: 1, w: S, color: RED, start: 'flat', end: 'flat', group: `chan${n}`, crease: 40 });
    // Giày da mũi hơi cong.
    p.grid('da-thuoc', 10, 6, (u, v) => {
      const a = (u - 0.5) * PI * 2;
      const z = -0.062 + v * 0.225;
      const wide = 0.044 * Math.pow(Math.sin(Math.min(1, v * 1.25 + 0.12) * PI * 0.5), 0.6) * (1 - 0.45 * smooth(0.65, 1, v)) * (v === 0 || v === 1 ? 0.35 : 1);
      const top = (0.085 * (1 - smooth(0.2, 0.75, v)) + 0.045) * (v === 0 ? 0.65 : v === 1 ? 0.5 : 1);
      const y = Math.cos(a) > 0 ? 0.02 + Math.cos(a) * top : 0.02 + Math.cos(a) * 0.02;
      const lift = 0.014 * smooth(0.75, 1, v);
      return { p: new THREE.Vector3(K.x + s * 0.006 * v + Math.sin(a) * wide, Math.max(0, y) + lift, z), c: y < 0.022 ? CHAR : mix(LEATHER_DARK, LEATHER, 0.5 + 0.5 * Math.cos(a) + 0.3 * noise(a, v * 5)), w: B(Math.max(0, y) + lift), uv: [a * 0.04, z] };
    }, { crease: 50, group: `chan${n}` });
  }

  // ---------- Tay ----------
  for (const [n, s] of [['L', 1], ['R', -1]] as const) {
    const A: Weights = [[`arm${n}`, 1]];
    const F: Weights = [[`fore${n}`, 1]];
    const g = `tay${n}`;
    const sleeve = (a: number, v: number) => mix(mix(CHAM_DARK, CHAM, 0.75 + 0.6 * Math.sin(v * 24 + Math.sin(a) * 2.5) * smooth(0.35, 0.9, v)), CHAM_LIGHT, 0.35 * smooth(0.35, 0, v) + 0.12 * noise(a * 2, v * 8));
    p.tube('vai', [{ p: j(`arm${n}`, -s * 0.004), r: [0.056, 0.06] }, { p: j(`arm${n}`, 0, -0.06), r: [0.056, 0.06] }, { p: j(`arm${n}`, 0, -0.15), r: [0.054, 0.056] }, { p: j(`arm${n}`, 0, -0.215), r: [0.057, 0.058] }], { seg: 11, div: 6, w: A, color: sleeve, shape: (a, v) => 1 + 0.045 * Math.sin(v * 24 + Math.sin(a) * 2.5) * smooth(0.35, 0.9, v), start: 'round', group: g, crease: 80 });
    // Cầu vai nối thân với tay, nửa theo ngực nửa theo tay.
    const both = (k: number, q: number): Weights => [['chest', (1 - k) * (1 - q)], [`shoulder${n}`, (1 - k) * q], [`arm${n}`, k]];
    p.tube('vai', [{ p: [s * 0.09, 1.402, -0.012], r: [0.05, 0.056], w: both(0, 0.2) }, { p: [s * 0.155, 1.392, -0.01], r: [0.054, 0.066], w: both(0.08, 0.6) }, { p: [s * 0.212, 1.373, -0.004], r: [0.061, 0.068], w: both(0.45, 0.9) }, { p: [s * 0.238, 1.33, 0], r: [0.0615, 0.0655], w: both(0.92, 1) }, { p: [s * 0.238, 1.285, 0], r: [0.058, 0.062], w: both(1, 1) }], { seg: 9, div: 6, color: (a, v) => mix(cloth(a, 1.36), CHAM_DARK, 0.25 * smooth(0.6, 1, v)), crease: 80 });
    // Tay áo xắn hai nấc.
    for (const [y, r, c] of [[-0.205, 0.067, CHAM_LIGHT], [-0.236, 0.063, '#7d9ad2']] as const) p.tube('vai', [{ p: j(`arm${n}`, 0, y + 0.018), r: r * 0.93 }, { p: j(`arm${n}`, 0, y), r }, { p: j(`arm${n}`, 0, y - 0.018), r: r * 0.93 }], { seg: 11, div: 2, w: A, color: (a) => mix(c, CHAM, 0.25 + 0.25 * noise(a * 2, y * 30)), start: 'flat', end: 'flat', group: g, crease: 70 });
    const flesh = (a: number, v: number) => mix(SKIN, SKIN_WARM, 0.25 + 0.35 * bump(v, 0.18) + 0.2 * noise(a, v * 4));
    p.tube('da', [{ p: j(`arm${n}`, 0, -0.2), r: 0.044 }, { p: j(`fore${n}`), r: 0.041 }], { seg: 10, div: 1, w: A, color: flesh, end: 'round', group: g });
    p.tube('da', [{ p: j(`fore${n}`), r: 0.041 }, { p: j(`fore${n}`, 0, -0.06, 0.003), r: [0.044, 0.045] }, { p: j(`fore${n}`, 0, -0.16), r: [0.034, 0.037] }, { p: j(`hand${n}`, 0, 0.012), r: [0.026, 0.03] }], { seg: 10, div: 6, w: F, color: flesh, start: 'round', group: g });
    // Bao cổ tay da buộc dây, viền đồng.
    p.tube('da-thuoc', [{ p: j(`fore${n}`, 0, -0.125, 0.001), r: [0.046, 0.049] }, { p: j(`fore${n}`, 0, -0.185), r: [0.039, 0.042] }, { p: j(`fore${n}`, 0, -0.245), r: [0.034, 0.037] }], { seg: 10, div: 4, w: F, color: (_, v) => mix(LEATHER, LEATHER_DARK, 0.3 + 0.7 * smooth(0.75, 1, Math.abs(Math.sin(v * 15.7)))), start: 'flat', end: 'flat', group: g, crease: 45 });
    p.tube('dong', [{ p: j(`fore${n}`, 0, -0.118, 0.001), r: [0.049, 0.052] }, { p: j(`fore${n}`, 0, -0.136, 0.001), r: [0.049, 0.052] }], { seg: 10, div: 2, w: F, color: GOLD, shape: (_, v) => 1 + 0.05 * bump(v - 0.5, 0.3), start: 'flat', end: 'flat', group: g, crease: 40 });
    hand(p, n, s, J[`hand${n}`]!);
  }

  // ---------- Cổ, đầu ----------
  p.tube('da', [{ p: [0, 1.4, -0.012], r: [0.056, 0.052], w: [['chest', 1]] }, { p: [0, 1.45, -0.01], r: [0.046, 0.045], w: [['chest', 0.3], ['neck', 0.7]] }, { p: [0, 1.54, 0.004], r: [0.049, 0.05], w: [['head', 1]] }], { seg: 10, div: 4, color: (_, v) => mix(SKIN, SKIN_WARM, 0.25 + 0.45 * smooth(0.6, 1, v)), group: 'than' });
  head(p, new THREE.Vector3(0, J['head']!.y + 0.1, 0.008));
  mallet(p, J['handR']!);

  // Động tác cốt truyện giữ như cũ, động tác đi lại và chiến đấu làm riêng cho An.
  humanClips(p, { base: AN_BASE }, ['die', 'sit', 'kneel', 'work'], HUMAN.hip);
  anClips(p);
  // Vạt tạp dề nằm đúng trên đùi; lúc chạy game thì đung đưa thêm.
  for (const c of p.clips) {
    const pose = c.pose;
    c.pose = (t) => {
      const q = pose(t);
      return { ...q, apronL: q['legL'] ?? [0, 0, 0], apronR: q['legR'] ?? [0, 0, 0] };
    };
  }
  return p;
}

/** Bàn tay: phải nắm cán dùi, trái thả lỏng. */
function hand(p: Sculpt, n: 'L' | 'R', s: number, o: THREE.Vector3) {
  const w: Weights = [[`hand${n}`, 1]];
  const q = (x: number, y: number, z: number): V3 => [o.x + x * s, o.y + y, o.z + z];
  const col = (a: number, v: number) => mix(SKIN, SKIN_WARM, 0.3 + 0.35 * smooth(0.6, 1, v) + 0.1 * Math.cos(a));
  const base = { w, color: col, group: `ban${n}`, front: [0, 0, 1] as V3 };
  p.tube('da', [{ p: q(0, 0.02, 0), r: [0.025, 0.028] }, { p: q(0.002, -0.015, 0.002), r: [0.021, 0.034] }, { p: q(0.004, -0.05, 0.002), r: [0.019, 0.041] }], { ...base, seg: 8, div: 3, start: 'round', end: 'round' });
  if (n === 'R') {
    // Ngón cuộn quanh cán (trục z, tâm thấp hơn cổ tay).
    for (let i = 0; i < 4; i++) {
      const z = 0.034 - i * 0.021;
      const R = 0.029;
      const keys: Key[] = [0.62, 0.2, -0.3, -0.8, -1.25].map((t, k) => ({ p: q(Math.cos(t * PI) * R * (t > 0.4 ? -0.9 : 1), GRIP + Math.sin(t * PI) * R, z), r: [0.0105 - k * 0.0006, 0.0115 - k * 0.0006] }));
      keys[0] = { p: q(0.012, -0.046, z), r: 0.0115 };
      p.tube('da', keys, { ...base, seg: 5, div: 4, end: 'round' });
    }
    p.tube('da', [{ p: q(-0.01, -0.02, 0.026), r: 0.012 }, { p: q(-0.03, -0.045, 0.036), r: 0.0125 }, { p: q(-0.03, -0.075, 0.034), r: 0.011 }, { p: q(-0.014, -0.097, 0.03), r: 0.0085 }], { ...base, seg: 5, div: 4, end: 'round', front: [1, 0, 0] });
    return;
  }
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - i * 0.02;
    const L = [0.058, 0.066, 0.062, 0.05][i]!;
    p.tube('da', [{ p: q(0.004, -0.055, z), r: 0.0105 }, { p: q(0.006, -0.055 - L * 0.5, z * 1.05), r: 0.0098 }, { p: q(-0.008, -0.055 - L * 0.92, z), r: 0.009 }, { p: q(-0.026, -0.055 - L * 1.12, z * 0.95), r: 0.0075 }], { ...base, seg: 5, div: 4, end: 'round' });
  }
  p.tube('da', [{ p: q(-0.004, -0.012, 0.028), r: 0.0115 }, { p: q(-0.016, -0.04, 0.045), r: 0.0115 }, { p: q(-0.022, -0.072, 0.046), r: 0.0085 }], { ...base, seg: 5, div: 4, end: 'round', front: [1, 0, 0] });
}
/** Tâm cán dùi so với cổ tay. */
const GRIP = -0.068;

/** Mặt trống thu nhỏ: ngôi sao nhiều cánh, vành tròn và răng cưa. */
/** `solid`: tô kín cả đĩa. An và Mộc Tinh đã chốt nên vẫn để hở, chỉ có hoa văn nổi. */
export function drumFace(p: Sculpt, mat: string, c: THREE.Vector3, n: THREE.Vector3, r: number, w: Weights, rays: number, solid = false) {
  const N = n.clone().normalize();
  const U = new THREE.Vector3(0, 1, 0).addScaledVector(N, -N.y);
  if (U.lengthSq() < 0.01) U.set(1, 0, 0);
  U.normalize();
  const S = N.clone().cross(U);
  const at = (k: number, a: number, h: number, col: Tone): Vert => ({ p: c.clone().addScaledVector(U, Math.cos(a) * k * r).addScaledVector(S, Math.sin(a) * k * r).addScaledVector(N, h * r), c: col, w, uv: [Math.cos(a) * k * r, Math.sin(a) * k * r] });
  const TAU = PI * 2;
  // Mặt cắt: vành ngoài cao, lòng trũng màu gỉ xanh, hai gờ tròn.
  const cut: [number, number, Tone][] = [[1.02, 0.02, BRONZE], [1.0, 0.12, GOLD], [0.9, 0.13, GOLD], [0.86, 0.02, PATINA], [0.7, 0.02, mix(PATINA, BRONZE, 0.4)], [0.66, 0.08, GOLD], [0.6, 0.01, PATINA], [0, 0.01, mix(PATINA, BRONZE, 0.5)]];
  p.grid(mat, rays, cut.length - 1, (u, v) => {
    const [k, h, col] = cut[Math.round(v * (cut.length - 1))]!;
    return at(k, u * TAU, h, col);
  }, { crease: 25, ao: 0, flip: solid });
  const star: [Vert, Vert, Vert][] = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU;
    const d = PI / rays;
    const tip = at(0.58, a, 0.03, GOLD);
    const [l, rr] = [at(0.24, a - d, 0.05, GOLD), at(0.24, a + d, 0.05, GOLD)];
    const top = at(0, 0, 0.17, '#ffd98a');
    star.push([top, l, tip], [top, tip, rr]);
    // Răng cưa giữa hai vành.
    star.push([at(0.725, a - d * 0.8, 0.045, GOLD), at(0.85, a, 0.045, GOLD), at(0.725, a + d * 0.8, 0.045, GOLD)]);
  }
  p.faces(mat, star.map(([a, b, d]) => {
    const f = b.p.clone().sub(a.p).cross(d.p.clone().sub(a.p));
    return f.dot(N) > 0 ? [a, b, d] : [a, d, b];
  }), { ao: 0 });
}

function mallet(p: Sculpt, o: THREE.Vector3) {
  const w: Weights = [['handR', 1]];
  const g = 'dui';
  const q = (z: number, x = 0, y = 0): V3 => [o.x + x, o.y + GRIP + y, o.z + z];
  const up: V3 = [0, 1, 0];
  p.tube('go', [{ p: q(-0.4), r: 0.02 }, { p: q(-0.1), r: 0.0185 }, { p: q(0.3), r: 0.018 }, { p: q(0.86), r: 0.022 }], { seg: 7, div: 6, w, group: g, front: up, color: (a, v) => mix(WOOD, '#4d2f1b', 0.35 + 0.8 * noise(a * 2.5, v * 5, 4)), shape: (a, v) => 1 + 0.05 * noise(a * 2, v * 14) });
  // Dây da quấn chỗ tay cầm.
  p.tube('da-thuoc', [{ p: q(-0.13), r: 0.0215 }, { p: q(0.15), r: 0.0215 }], { seg: 7, div: 14, w, group: g, front: up, color: (a, v) => (((v * 9 + a / (PI * 2) + 5) % 1) < 0.25 ? CHAR : LEATHER), shape: (a, v) => 0.95 + 0.13 * Math.sin(((v * 9 + a / (PI * 2) + 5) % 1) * PI), start: 'flat', end: 'flat', crease: 70 });
  // Chuôi đồng.
  p.tube('dong', [{ p: q(-0.37), r: 0.022 }, { p: q(-0.395), r: 0.034 }, { p: q(-0.42), r: 0.036 }, { p: q(-0.455), r: 0.018 }], { seg: 8, div: 4, w, group: g, front: up, color: (_, v) => mix(BRONZE, GOLD, bump(v - 0.55, 0.3)), start: 'flat', end: 'round', crease: 50 });
  // Đầu dùi dáng trống đồng: tang phình, lưng thắt, chân choãi.
  const cut: [z: number, r: number, c: Tone][] = [
    [0.835, 0.03, BRONZE], [0.842, 0.098, BRONZE], [0.852, 0.108, GOLD], [0.866, 0.106, GOLD], [0.874, 0.093, PATINA], [0.905, 0.081, BRONZE], [0.918, 0.086, GOLD], [0.928, 0.086, GOLD], [0.938, 0.079, PATINA],
    [0.985, 0.081, BRONZE], [0.998, 0.09, GOLD], [1.012, 0.103, BRONZE], [1.05, 0.113, mix(BRONZE, GOLD, 0.35)], [1.085, 0.108, BRONZE], [1.095, 0.116, GOLD], [1.113, 0.116, GOLD],
  ];
  p.grid('dong', 15, cut.length - 1, (u, v) => {
    const [z, r, c] = cut[Math.round(v * (cut.length - 1))]!;
    const a = u * PI * 2;
    return { p: new THREE.Vector3(...q(z, Math.cos(a) * r, Math.sin(a) * r)), c: mix(c, PATINA, 0.22 * Math.max(0, noise(a * 2, z * 30))), w, uv: [a * 0.1, z] };
  }, { crease: 32, group: g, flip: true });
  const N = new THREE.Vector3(0, 0, 1);
  drumFace(p, 'dong', new THREE.Vector3(...q(1.108)), N, 0.113, w, 12);
  drumFace(p, 'dong', new THREE.Vector3(...q(0.846)), N.clone().negate(), 0.1, w, 8);
  // Răng cưa chạy quanh lưng và tang trống.
  for (const [z0, z1, r0, r1, n] of [[0.943, 0.98, 0.0815, 0.083, 16], [1.022, 1.055, 0.109, 0.1155, 18]] as const) {
    p.faces('dong', Array.from({ length: n }, (_, i) => {
      const P = (k: number, z: number, r: number): Vert => ({ p: new THREE.Vector3(...q(z, Math.cos(k) * r, Math.sin(k) * r)), c: '#ffd27a', w });
      const a = (i / n) * PI * 2;
      const d = (PI / n) * 0.85;
      return [P(a - d, z0, r0), P(a + d, z0, r0), P(a, z1, r1)];
    }), { ao: 0 });
  }
  // Dải vải đỏ buộc dưới đầu dùi.
  p.tube('vai', [{ p: q(0.79), r: 0.03 }, { p: q(0.83), r: 0.03 }], { seg: 8, div: 3, w, group: g, front: up, color: RED, shape: (_, v) => 0.85 + 0.2 * Math.sin(v * PI), start: 'flat', end: 'flat' });
  for (const s of [1, -1]) p.grid('vai', 2, 6, (u, v) => ({ p: new THREE.Vector3(...q(0.8 - v * (s > 0 ? 0.2 : 0.15), s * (0.028 + 0.03 * Math.sin(v * 3)) + (u - 0.5) * 0.02, -0.02 - v * 0.035 + (u - 0.5) * 0.03)), c: v > 0.8 ? CREAM : mix(RED, RED_DARK, 0.3 + 0.4 * Math.sin(v * 9)), w }), { group: g });
}

function head(p: Sculpt, C: THREE.Vector3) {
  const w: Weights = [['head', 1]];
  const g = 'dau';
  // Bề mặt khuôn mặt theo kinh độ (0 là phía trước) và vĩ độ.
  const surf = (lon: number, lat: number, off = 0) => {
    const [cl, sl] = [Math.cos(lat), Math.sin(lat)];
    const d = new THREE.Vector3(Math.sin(lon) * cl, sl, Math.cos(lon) * cl);
    const jaw = smooth(0.05, -1.0, lat);
    const P = new THREE.Vector3(d.x * 0.109 * (1 - 0.2 * jaw), d.y * (lat < 0 ? 0.131 : 0.137), d.z * (0.116 - 0.008 * jaw));
    const F = Math.max(0, Math.cos(lon));
    let k = 0;
    k += 0.0085 * bump(lon, 0.16) * bump(lat + 0.1, 0.24); // sống mũi
    k += 0.0175 * bump(lon, 0.14) * bump(lat + 0.235, 0.09); // đầu mũi
    k -= 0.0065 * (bump(lon - 0.4, 0.2) + bump(lon + 0.4, 0.2)) * bump(lat - 0.02, 0.14); // hốc mắt
    k += 0.005 * (bump(lon - 0.6, 0.28) + bump(lon + 0.6, 0.28)) * bump(lat + 0.3, 0.22); // gò má
    k += 0.0045 * bump(lon, 0.22) * bump(lat + 0.5, 0.08); // môi
    k += 0.008 * bump(lon, 0.3) * bump(lat + 0.92, 0.2); // cằm
    P.addScaledVector(d, k * F + off);
    return P.add(C);
  };
  const M = moves(surf, { x: 0.395, y: 0.005, w: 0.198, h: 0.118, low: 0.084, tilt: 0.022, lid: [0, 0] }, 0.185);
  p.grid('da', 24, 15, (u, v) => {
    const t = (u - 0.5) * 2;
    const lon = (0.62 * t + 0.38 * t * t * t) * 2.1;
    const lat = -1.45 + v * 2.35;
    const blush = (bump(lon - 0.62, 0.22) + bump(lon + 0.62, 0.22)) * bump(lat + 0.27, 0.15);
    const nose = bump(lon, 0.16) * bump(lat + 0.24, 0.12);
    const sock = (bump(lon - 0.4, 0.22) + bump(lon + 0.4, 0.22)) * bump(lat - 0.07, 0.1);
    return { p: surf(lon, lat), mien: M.skin(lon, lat, 0), c: mix(mix(SKIN, '#d9694a', blush * 0.45 + nose * 0.35), SKIN_WARM, sock * 0.45 + 0.55 * smooth(-0.75, -1.2, lat)), w, uv: [lon * 0.11, lat * 0.13] };
  }, { group: g, ao: 0.7, flip: true });
  // Hình phẳng dán trên mặt: toạ độ (lon, lat).
  const patch = (mat: string, cx: number, cy: number, ring: (a: number) => [number, number], n: number, off: number, color: (k: number, a: number) => Tone, glow = 0, move: Moves = M.skin) => {
    const V0: Vert = { p: surf(cx, cy, off * 1.25), mien: move(cx, cy, off * 1.25), c: color(0, 0), w, g: glow };
    const V1 = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * PI * 2;
      const [x, y] = ring(a);
      return { p: surf(cx + x, cy + y, off), mien: move(cx + x, cy + y, off), c: color(1, a), w, g: glow } satisfies Vert;
    });
    p.faces(mat, Array.from({ length: n }, (_, i) => [V0, V1[i]!, V1[i + 1]!]), { crease: 80, ao: 0, group: g });
  };
  /** Vệt cong dày mỏng khác nhau: mi, mày, môi. */
  const stroke = (pts: [x: number, y: number, h: number][], n: number, off: number, color: Tone, mat = 'toc', move: Moves = M.skin) =>
    p.grid(mat, n, 1, (u, v) => {
      const f = u * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const t = f - i;
      const e = t * t * (3 - 2 * t);
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const [x, y, h] = [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * (k ? e : t)) as [number, number, number];
      return { p: surf(x, y + (v - 0.5) * h, off), mien: move(x, y + (v - 0.5) * h, off, v), c: color, w };
    }, { ao: 0, group: g, crease: 80, flip: pts[pts.length - 1]![0] > pts[0]![0] });
  for (const s of [1, -1]) {
    const ex = 0.395 * s;
    const ey = 0.005;
    const Y = M.eye(s);
    const lid = (a: number): [number, number] => [Math.cos(a) * 0.198, Math.sin(a) * (Math.sin(a) > 0 ? 0.118 : 0.084) + 0.022 * Math.cos(a) * s];
    patch('da', ex, ey, lid, 14, 0.0022, (k) => (k ? '#d9cdbd' : '#fbf5ea'), 0.12, Y.white);
    patch('da', ex - 0.012 * s, ey + 0.006, (a) => [Math.cos(a) * 0.1, Math.sin(a) * 0.104], 12, 0.0036, (k, a) => (k ? '#2a130a' : mix('#8a4a20', '#2a130a', a)), 0.05, Y.ball);
    patch('da', ex - 0.012 * s, ey + 0.006, (a) => [Math.cos(a) * 0.05, Math.sin(a) * 0.056], 8, 0.0046, () => '#0c0605', 0, Y.ball);
    patch('da', ex + 0.016, ey + 0.04, (a) => [Math.cos(a) * 0.027, Math.sin(a) * 0.029], 6, 0.0056, () => '#ffffff', 0.7, Y.ball);
    const X = (k: number) => ex + k * 0.203 * s;
    stroke([[X(-1.02), ey - 0.022, 0.012], [X(-0.55), ey + 0.08, 0.034], [X(0), ey + 0.122, 0.042], [X(0.6), ey + 0.104, 0.048], [X(1.2), ey + 0.06, 0.018]], 10, 0.005, '#140c0a', 'toc', Y.lash);
    stroke([[X(-0.6), ey - 0.076, 0.006], [X(0.2), ey - 0.093, 0.01], [X(0.95), ey - 0.03, 0.012]], 6, 0.0032, '#8a4a34', 'da', Y.under);
    stroke([[0.16 * s, 0.222, 0.036], [0.36 * s, 0.272, 0.052], [0.57 * s, 0.268, 0.04], [0.74 * s, 0.21, 0.012]], 7, 0.0038, '#2a1c18');
    p.blob('da', [C.x + 0.105 * s, C.y - 0.012, C.z - 0.012], [0.013, 0.031, 0.02], { color: (d) => mix(SKIN, SKIN_WARM, 0.35 + 0.5 * Math.max(0, d.z)), w, detail: 1, group: g });
    p.blob('dong', [C.x + 0.111 * s, C.y - 0.05, C.z - 0.006], 0.009, { color: GOLD, w, detail: 0, ao: 0, crease: 0 });
    // Bóng cánh mũi.
    patch('da', 0.052 * s, -0.292, (a) => [Math.cos(a) * 0.022, Math.sin(a) * 0.013], 6, 0.0012, () => '#8f4f36');
  }
  stroke([[-0.185, -0.488, 0.008], [-0.09, -0.468, 0.036], [0, -0.478, 0.028], [0.09, -0.468, 0.036], [0.185, -0.488, 0.008]], 10, 0.0022, '#a8483a', 'da', M.upperLip);
  stroke([[-0.165, -0.502, 0.008], [0, -0.53, 0.052], [0.165, -0.502, 0.008]], 8, 0.0026, '#c4604c', 'da', M.lowerLip);
  stroke([[-0.2, -0.488, 0.01], [-0.08, -0.497, 0.009], [0.08, -0.497, 0.009], [0.2, -0.488, 0.01]], 8, 0.0044, '#5c211b', 'da', M.gap);

  // ---------- Tóc chải ngược về búi ----------
  const pole = new THREE.Vector3(0, 0.8, -0.6).normalize();
  const E1 = new THREE.Vector3(1, 0, 0);
  const E2 = pole.clone().cross(E1).normalize();
  const dirAt = (az: number, th: number) => pole.clone().multiplyScalar(Math.cos(th)).addScaledVector(E1, Math.sin(th) * Math.sin(az)).addScaledVector(E2, Math.sin(th) * Math.cos(az));
  const inHair = (d: THREE.Vector3) => {
    const lat = Math.asin(d.y);
    const lon = Math.abs(Math.atan2(d.x, d.z));
    const line = lon < 0.95 ? 0.6 - 0.16 * Math.cos(lon * 3.2) * bump(lon, 0.5) + 0.0 * lon : THREE.MathUtils.lerp(0.6, -0.12, smooth(0.95, 1.42, lon));
    const nape = THREE.MathUtils.lerp(-0.12, -0.78, smooth(1.62, 2.3, lon));
    return lat > (lon < 1.62 ? line : nape);
  };
  const NU = 38;
  const edge = Array.from({ length: NU + 1 }, (_, i) => {
    const az = (i / NU) * PI * 2;
    let th = 0.2;
    while (th < 2.7 && inHair(dirAt(az, th))) th += 0.01;
    return th;
  });
  const skull = (d: THREE.Vector3, off: number) => new THREE.Vector3(d.x * (0.115 + off), d.y * (0.145 + off) + 0.002, d.z * (0.124 + off) - 0.004).add(C);
  p.grid('toc', NU, 6, (u, v) => {
    const i = Math.round(u * NU);
    const az = u * PI * 2;
    const th = 0.02 + (edge[i]! - 0.02) * v;
    const strand = Math.abs(Math.sin(i * 1.571 + 0.3)) * 0.6 + rand(i % NU, 3) * 0.6;
    const lift = 0.006 * strand + 0.009 * Math.sin(Math.min(1, v * 1.15) * PI) - 0.007 * smooth(0.9, 1, v);
    return { p: skull(dirAt(az, th), lift), c: mix(HAIR, HAIR_LIGHT, 0.12 + 0.35 * strand * Math.sin(v * PI) ** 2), w, uv: [az * 0.12, th * 0.13] };
  }, { group: g, crease: 28, flip: true });
  // Búi tóc cuộn xoắn, dây buộc đỏ, trâm đồng.
  const bun = C.clone().addScaledVector(pole, 0.15).add(new THREE.Vector3(0, 0.05, -0.018));
  const H: Weights = [['hair', 1]];
  p.blob('toc', bun.toArray() as V3, [0.074, 0.076, 0.071], { w: H, detail: 2, group: g, crease: 45,
    dent: (d) => {
      const l = d.dot(pole);
      const a = Math.atan2(d.dot(E1), d.dot(E2));
      return 1 + 0.075 * Math.sin(a * 3 + l * 5.5);
    },
    color: (d) => mix(HAIR, HAIR_LIGHT, 0.2 + 0.55 * Math.max(0, Math.sin(Math.atan2(d.dot(E1), d.dot(E2)) * 3 + d.dot(pole) * 5.5))) });
  const tie = bun.clone().addScaledVector(pole, -0.056);
  p.grid('vai', 10, 4, (u, v) => {
    const [a, b] = [u * PI * 2, v * PI * 2];
    const c = tie.clone().addScaledVector(E1, Math.cos(a) * 0.049).addScaledVector(E2, Math.sin(a) * 0.049);
    const out = c.clone().sub(tie).normalize();
    return { p: c.addScaledVector(out, Math.cos(b) * 0.012).addScaledVector(pole, Math.sin(b) * 0.012), c: mix(RED, RED_DARK, 0.3 + 0.3 * Math.sin(a * 6)), w: H };
  }, { group: g, flip: true });
  const pin = (k: number): V3 => bun.clone().add(new THREE.Vector3(k * 0.124, k * 0.032, -0.012)).toArray() as V3;
  p.tube('dong', [{ p: pin(-1), r: 0.0035 }, { p: pin(1), r: 0.0055 }], { seg: 5, div: 2, w: H, color: GOLD, group: g, start: 'flat', end: 'flat', front: [0, 1, 0] });
  drumFace(p, 'dong', new THREE.Vector3(...pin(1.04)), new THREE.Vector3(0.55, 0.15, -0.8), 0.022, H, 6);
  // Khăn vấn đỏ quanh trán và hai đuôi khăn sau gáy.
  p.grid('vai', 22, 3, (u, v) => {
    const a = (u - 0.5) * PI * 2;
    const f = Math.cos(a);
    const y = 0.062 + 0.018 * f + (v - 0.5) * 0.03;
    const k = Math.sqrt(1 - (y / 0.15) ** 2);
    const puff = 0.019 + 0.005 * Math.sin(v * PI);
    return { p: new THREE.Vector3(Math.sin(a) * (0.115 + puff) * k, y, Math.cos(a) * (0.124 + puff) * k - 0.004).add(C), c: mix(RED, RED_DARK, 0.2 + 0.4 * Math.sin(v * 9 + Math.sin(a * 2) * 2)), w, uv: [a * 0.12, y] };
  }, { group: g, crease: 60, flip: true });
  const kn = new THREE.Vector3(0, C.y + 0.046, C.z - 0.139);
  p.blob('vai', kn.toArray() as V3, [0.02, 0.016, 0.014], { color: RED, w, detail: 1, group: g });
  const tail = (s: number, v: number): Weights => {
    const [a, b, n] = [smooth(0, 0.2, v), smooth(0.3, 0.7, v), s > 0 ? 'L' : 'R'];
    return [['head', 1 - a], [`band${n}1`, a * (1 - b)], [`band${n}2`, a * b]];
  };
  for (const s of [1, -1]) p.grid('vai', 2, 7, (u, v) => ({ p: new THREE.Vector3(kn.x + s * (0.008 + v * 0.045) + (u - 0.5) * (0.022 + v * 0.014), kn.y - v * (s > 0 ? 0.2 : 0.16), kn.z - 0.012 - 0.03 * Math.sin(v * 2.6) + 0.008 * Math.cos(u * PI * 2)), c: v > 0.85 ? CREAM : mix(RED, RED_DARK, 0.25 + 0.4 * Math.sin(v * 8 + s)), w: tail(s, v) }), { group: 'khan', crease: 80, flip: true });
  // Lọn tóc mai và tóc con.
  const lock = (pts: V3[], r: number, bone = '', color: Tone = HAIR) => p.tube('toc', pts.map((q, i) => ({ p: [C.x + q[0], C.y + q[1], C.z + q[2]] as V3, r: [r * (1 - 0.82 * (i / (pts.length - 1))), r * 0.55 * (1 - 0.8 * (i / (pts.length - 1)))] as [number, number], w: bone ? [['head', 1 - Math.min(1, i / 1.5)], [bone, Math.min(1, i / 1.5)]] as Weights : w })), { seg: 4, div: 5, color: (a, v) => mix(color, HAIR_LIGHT, 0.25 + 0.3 * Math.cos(a) * (1 - v)), group: 'lon', crease: 50 });
  for (const s of [1, -1]) {
    lock([[0.07 * s, 0.092, 0.092], [0.103 * s, 0.05, 0.078], [0.112 * s, -0.02, 0.062], [0.098 * s, -0.085, 0.066]], 0.015, s > 0 ? 'lockL' : 'lockR');
    lock([[0.1 * s, 0.03, 0.03], [0.121 * s, -0.03, 0.02], [0.112 * s, -0.1, 0.012]], 0.012, s > 0 ? 'lockL' : 'lockR');
    lock([[0.05 * s, -0.05, -0.115], [0.056 * s, -0.11, -0.112], [0.044 * s, -0.16, -0.095]], 0.014, 'nape');
  }
  lock([[0.005, 0.135, 0.085], [0.04, 0.128, 0.112], [0.07, 0.085, 0.115], [0.074, 0.05, 0.105]], 0.013);
  lock([[-0.005, 0.135, 0.085], [-0.03, 0.125, 0.115], [-0.052, 0.098, 0.12]], 0.011);
  lock([[0, -0.06, -0.12], [0.004, -0.12, -0.122], [0, -0.18, -0.105]], 0.016, 'nape');
}
