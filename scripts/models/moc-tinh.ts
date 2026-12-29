/** Mộc Tinh: cây chiên đàn cổ thụ nhổ rễ đứng dậy. Thân xoắn, vỏ nứt, hốc ngực sáng găm mảnh trống. */
import * as THREE from 'three';
import { SHAPES, type Shape } from '../../src/render/face.ts';
import { humanBones } from './human.ts';
import { bend } from './mien.ts';
import { FINGERS, mocClips } from './moc-dong-tac.ts';
import type { V3 } from './rig.ts';
import { Sculpt, bump, fbm, mix, noise, rand, smooth, type Key, type Tone, type Vert, type Weights } from './sculpt.ts';

const PI = Math.PI;
const TAU = PI * 2;
const BARK = '#7a5a3e';
const BARK_LIGHT = '#a98a62';
const BARK_DARK = '#35241a';
const CORE = '#ffcf5a';
const EMBER = '#e0701c';
const MOSS = '#6d9a3c';
const MOSS_DARK = '#33521f';
const LEAF = '#7fb544';
const LEAF_LIGHT = '#bcd85e';
const LEAF_DARK = '#2f5a2a';
const BRONZE = '#b9822f';
const GOLD = '#ffcf6a';
const PATINA = '#4f8f7c';

export function buildMocTinh(id: string): Sculpt {
  const p = new Sculpt(id);
  p.voxel = 0.055;
  p.reach = 0.55;
  const k = 3.0;
  const b = { hip: 0.72, torso: 0.62, neck: 0.04, shoulder: 0.36, arm: 0.4, fore: 0.42, hipW: 0.17 };
  humanBones(p, b, k, true);
  const LOOSE = (name: string, parent: string, at: V3) => {
    const o = p.joint(parent);
    p.bone(name, parent, [at[0] - o.x, at[1] - o.y, at[2] - o.z]);
    p.loose.add(name);
  };
  for (const [n, s] of [['L', 1], ['R', -1]] as const) FINGERS.forEach((a, i) => p.bone(`f${i}${n}`, `hand${n}`, [Math.sin(a) * 0.17 * s, -0.18, Math.cos(a) * 0.15]));
  // Phần mềm: ba cụm tán trên đầu, hai cụm sau lưng, râu, tảng rêu, dây rễ quanh hông.
  LOOSE('tan0', 'head', [0, 4.98, -0.02]);
  LOOSE('tan1', 'head', [0.24, 5.03, 0.17]);
  LOOSE('tan2', 'head', [-0.24, 5.06, 0.17]);
  LOOSE('tan3', 'chest', [0.5, 3.95, -0.5]);
  LOOSE('tan4', 'chest', [-0.45, 3.7, -0.55]);
  LOOSE('rauL', 'head', [0.25, 4.36, 0.42]);
  LOOSE('rauR', 'head', [-0.25, 4.36, 0.42]);
  LOOSE('reu0', 'shoulderL', [1.06, 4.3, -0.04]);
  LOOSE('reu1', 'shoulderR', [-1.0, 4.26, -0.02]);
  LOOSE('reu2', 'chest', [0.6, 4.28, -0.3]);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + 0.3 * (rand(i, 4) - 0.5);
    LOOSE(`day${i}`, 'hips', [Math.sin(a) * 0.72, 2.2, Math.cos(a) * 0.56]);
  }
  const J = Object.fromEntries(p.bones.map((x) => [x.name, p.joint(x.name)]));

  /** Màu vỏ: rãnh sâu thì tối, gờ thì sáng, mặt trên bám rêu. */
  const bark = (q: THREE.Vector3, ridge: number, moss = 0): Tone => {
    const n = fbm(q.x * 1.6, q.y * 1.1, q.z * 1.6);
    const c = mix(mix(BARK_DARK, BARK, smooth(-0.9, 0.25, ridge)), BARK_LIGHT, 0.75 * smooth(0.25, 1.1, ridge) + 0.12 * n);
    return moss > 0 ? mix(c, mix(MOSS_DARK, MOSS, 0.4 + n), 0.8 * smooth(0.3, 0.95, moss + n * 0.8 + 0.12 * ridge)) : c;
  };
  /** Gờ xoắn quanh thân hay cành, -1..1. */
  const ridges = (a: number, y: number, n: number, twist: number, salt: number) => {
    const t = a + y * twist + 0.35 * noise(y * 0.8, salt);
    return 0.62 * Math.cos(t * n) + 0.38 * Math.cos(t * (n * 2 - 1) + 1.3 + salt) + 0.35 * noise(Math.sin(a) * 2 + salt, y * 1.7, Math.cos(a) * 2);
  };

  // ---------- Thân: một khối duy nhất từ gốc tới cổ, khoét hốc ngực ----------
  const PROFILE: [y: number, rx: number, rz: number, x: number, z: number][] = [
    [1.42, 0.2, 0.16, 0, 0], [1.7, 0.46, 0.36, 0, 0], [2.1, 0.68, 0.5, 0.02, 0], [2.6, 0.66, 0.55, 0.07, 0], [3.05, 0.84, 0.68, 0.02, 0], [3.55, 1.06, 0.8, -0.04, -0.02], [3.92, 1.04, 0.74, -0.02, -0.06], [4.16, 0.74, 0.56, 0.02, -0.06], [4.34, 0.4, 0.34, 0.02, 0],
  ];
  const prof = (y: number) => {
    let i = 0;
    while (i < PROFILE.length - 2 && y > PROFILE[i + 1]![0]) i++;
    const [q, c] = [PROFILE[i]!, PROFILE[i + 1]!];
    const t = THREE.MathUtils.smootherstep((y - q[0]) / (c[0] - q[0]), 0, 1) * 0.5 + ((y - q[0]) / (c[0] - q[0])) * 0.5;
    return [1, 2, 3, 4].map((j) => q[j]! + (c[j]! - q[j]!) * t) as [number, number, number, number];
  };
  const trunk = (y: number): Weights => {
    const s = smooth(2.15, 2.65, y);
    const c = smooth(2.95, 3.45, y);
    return [['hips', 1 - s], ['spine', s * (1 - c)], ['chest', s * c]];
  };
  /** Phần vai theo xương đòn, phần cổ theo cổ. */
  const upper = (q: THREE.Vector3, y: number): Weights => {
    const n = smooth(4.05, 4.32, y) * 0.85;
    const s = 0.7 * smooth(0.5, 0.95, Math.abs(q.x)) * smooth(3.3, 3.8, y) * (1 - n);
    return [...trunk(y).map(([b, k]) => [b, k * (1 - n - s)] as [string, number]), ['neck', n], [q.x > 0 ? 'shoulderL' : 'shoulderR', s]];
  };
  const HOLLOW = { y: 3.6, w: 0.43, h: 0.6 };
  const holeAt = (x: number, y: number, z: number) => (z > 0 ? Math.hypot((x - 0.05 * Math.sin(y * 5)) / HOLLOW.w, (y - HOLLOW.y) / HOLLOW.h) * (1 + 0.1 * noise(x * 6, y * 6)) : 9);
  p.grid('vo-cay', 48, 27, (u, v) => {
    // Phía trước dày điểm hơn để hốc ngực sắc nét.
    const t = (u - 0.5) * TAU;
    const a = t - 0.58 * Math.sin(t);
    const y = 1.42 + v * 2.92;
    const [rx, rz, cx, cz] = prof(y);
    const r = ridges(a, y, 5, 0.75, 1);
    const m = 1 + 0.1 * r + 0.07 * noise(Math.sin(a) * 1.4, y * 0.9, Math.cos(a) * 1.4 + 4);
    const q = new THREE.Vector3(cx + Math.sin(a) * rx * m, y, cz + Math.cos(a) * rz * m);
    const d = holeAt(q.x, q.y, q.z);
    const lip = bump(d - 1.14, 0.2);
    const deep = smooth(1.03, 0.62, d);
    q.z += 0.17 * lip - 0.62 * deep;
    q.x *= 1 - 0.12 * deep;
    // Miệng hốc cháy sém, vách trong đỏ than rồi vàng rực ở đáy.
    const char = bump(d - 1.03, 0.09);
    const heat = smooth(0.99, 0.86, d);
    let c = bark(q, r + lip * 0.7, y > 3.7 ? smooth(3.7, 4.05, y) * 0.7 * (0.6 + 0.4 * Math.cos(a + 2)) : 0);
    c = mix(c, '#1a0d07', char * 0.95);
    c = mix(c, mix('#b8400e', CORE, smooth(0.9, 0.6, d)), heat);
    // Ánh lửa hắt lên mép gỗ.
    c = mix(c, EMBER, 0.45 * bump(d - 1.28, 0.16));
    return { p: q, c, w: upper(q, y), g: Math.max(heat * (0.55 + 0.45 * smooth(0.95, 0.6, d)), 0.12 * bump(d - 1.28, 0.16)), uv: [a * 0.9, y] };
  }, { crease: 62, group: 'than', flip: true });
  shard(p, new THREE.Vector3(-0.05, HOLLOW.y - 0.03, 0.46));

  /** Rễ, dây, cành: ống thuôn dần, hơi cong queo. */
  const vine = (keys: Key[], seg: number, div: number, o: { moss?: number; salt?: number; group?: string; end?: 'round' | 'flat' } = {}) =>
    p.tube('vo-cay', keys, {
      seg, div, group: o.group ?? 'than', crease: 65, end: o.end ?? 'round',
      shape: (a, v) => 1 + 0.1 * Math.cos(a * 3 + v * 6 + (o.salt ?? 0)) + 0.13 * noise(v * 7, o.salt ?? 0, a),
      color: (a, v, q) => bark(q, Math.cos(a * 3 + v * 6 + (o.salt ?? 0)) * 0.8, (o.moss ?? 0) * (0.75 + 0.35 * noise(v * 5, o.salt ?? 0, a))),
    });
  // Rễ quấn chéo thân và buông dưới hông: phá dáng "người máy".
  const wrap = (a0: number, a1: number, y0: number, y1: number, r: number, salt: number) => {
    const n = 5;
    vine(Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const [a, y] = [a0 + (a1 - a0) * t, y0 + (y1 - y0) * t];
      const [rx, rz, cx, cz] = prof(y);
      const out = i === 0 || i === n ? 0.82 : 1.05;
      return { p: [cx + Math.sin(a) * rx * out, y, cz + Math.cos(a) * rz * out] as V3, r: r * (1 - 0.5 * t), w: trunk(y) };
    }), 6, 10, { salt });
  };
  wrap(-1.95, 0.75, 3.75, 2.05, 0.15, 1);
  wrap(1.9, 4.3, 3.7, 2.2, 0.13, 4);
  wrap(1.5, 0.35, 2.75, 1.85, 0.11, 7);
  // Váy rễ buông quanh hông, che chỗ chân nối vào thân.
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + 0.3 * (rand(i, 4) - 0.5);
    const [x, z] = [Math.sin(a), Math.cos(a)];
    // Hai bên hông ngắn để chân bước không xuyên, trước và sau dài.
    const L = (0.38 + 0.5 * z * z) * (0.75 + 0.5 * rand(i, 5));
    const r = 0.1 + 0.07 * rand(i, 6);
    vine([{ p: [x * 0.6, 2.42, z * 0.46], r: r * 0.7 }, { p: [x * 0.74, 2.1, z * 0.58], r }, { p: [x * 0.66, 2.1 - L * 0.55, z * 0.6], r: r * 0.7 }, { p: [Math.sin(a + 0.25) * 0.58, 2.1 - L, z * 0.58], r: 0.015 }].map((q) => ({ ...q, p: q.p as V3, w: [['hips', 1]] as Weights })), 5, 5, { salt: i, moss: i % 4 === 1 ? 0.6 : 0 });
    p.weigh((v) => { const t = smooth(2.25, 1.95, v.y); return [['hips', 1 - t], [`day${i}`, t]]; });
  }

  // ---------- Tay và chân ----------
  for (const [n, s] of [['L', 1], ['R', -1]] as const) {
    const [A, F, H, L, S] = ['arm', 'fore', 'hand', 'leg', 'shin'].map((x) => [[`${x}${n}`, 1]] as Weights) as [Weights, Weights, Weights, Weights, Weights];
    const big = s > 0 ? 1.12 : 0.94;
    const g = `tay${n}`;
    const at = (bone: string, x: number, y: number, z: number): V3 => [J[bone + n]!.x + x * s, J[bone + n]!.y + y, J[bone + n]!.z + z];
    const limb = (keys: Key[], seg: number, div: number, w: Weights, salt: number, group: string, cap: { start?: 'round'; end?: 'round' }, moss = 0) =>
      p.tube('vo-cay', keys, {
        seg, div, w, group, crease: 62, ...cap,
        shape: (a, v) => 1 + 0.1 * ridges(a, v * 2.4, 3, 0.9 * s, salt) * Math.min(1, 4 * v + 0.3),
        color: (a, v, q) => bark(q, ridges(a, v * 2.4, 3, 0.9 * s, salt), moss * smooth(0.6, 0, v) * (0.7 + 0.3 * Math.cos(a - 1.5 * s))),
      });
    // Bả vai: khối gỗ nối thân với tay, nửa theo ngực nửa theo tay.
    const both = (q: number): Weights => (q < 0.2 ? [['chest', 0.6 - 2 * q], [`shoulder${n}`, 0.4 + q], [`arm${n}`, q]] : [[`shoulder${n}`, 1 - q], [`arm${n}`, q]]);
    vine([{ p: [s * 0.5, 3.92, -0.08], r: 0.34, w: both(0) }, { p: [s * 0.85, 4.08, -0.06], r: 0.38 * big, w: both(0.2) }, { p: [s * 1.12, 4.0, 0], r: 0.37 * big, w: both(0.65) }, { p: [s * 1.17, 3.7, 0], r: 0.27, w: both(1) }], 9, 6, { moss: 0.5, salt: 3 * s });
    limb([{ p: at('arm', 0, 0, 0), r: 0.31 * big }, { p: at('arm', 0.03, -0.45, 0.02), r: 0.27 * big }, { p: at('arm', -0.02, -0.85, -0.02), r: 0.21 * big }, { p: at('fore', 0, 0, 0), r: 0.23 * big }], 11, 8, A, 2 + s, g, { start: 'round', end: 'round' }, 0.8);
    limb([{ p: at('fore', 0, 0, 0), r: 0.23 * big }, { p: at('fore', 0.04, -0.35, 0.03), r: 0.24 * big }, { p: at('fore', 0.03, -0.8, 0.03), r: 0.31 * big }, { p: at('fore', 0, -1.18, 0), r: 0.3 * big }], 12, 9, F, 6 + s, g, { start: 'round', end: 'round' });
    // Rễ bện quanh tay.
    const spiral = (bone: string, w: Weights, y0: number, y1: number, r0: number, r1: number, a0: number, turn: number, th: number, salt: number) =>
      vine(Array.from({ length: 6 }, (_, i) => {
        const t = i / 5;
        const a = a0 + turn * t;
        const r = r0 + (r1 - r0) * t;
        return { p: at(bone, Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r), r: th * (0.7 + 0.6 * Math.sin(t * PI)), w };
      }), 4, 8, { salt, group: g });
    spiral('arm', A, -0.15, -1.1, 0.31 * big, 0.23 * big, 0.5, 4.2, 0.075, 2);
    spiral('fore', F, 0.05, -1.15, 0.24 * big, 0.33 * big, 2.4, 4.6, 0.09, 5);
    spiral('fore', F, -0.1, -1.2, 0.25 * big, 0.32 * big, 5.2, 3.6, 0.07, 9);
    // Bướu ở khuỷu và bàn tay bằng rễ.
    p.blob('vo-cay', at('fore', 0.05, 0.02, -0.14), [0.17, 0.2, 0.15], { w: F, detail: 1, group: g, dent: (d) => 1 + 0.2 * noise(d.x * 3, d.y * 3, d.z * 3), color: (d, q) => bark(q, d.z * -1) });
    p.blob('vo-cay', at('hand', 0, -0.12, 0.02), [0.34 * big, 0.33, 0.3], { w: H, detail: 2, group: g, crease: 55, dent: (d) => 1 + 0.13 * Math.cos(Math.atan2(d.x, d.z) * 5) + 0.12 * noise(d.x * 3, d.y * 3, d.z * 3 + s), color: (d, q) => bark(q, Math.cos(Math.atan2(d.x, d.z) * 5)) });
    const fingers: [len: number, r: number][] = [[0.72, 0.105], [0.92, 0.11], [0.88, 0.105], [0.74, 0.095], [0.62, 0.11]];
    fingers.forEach(([len, r], i) => {
      const a = FINGERS[i]!;
      const [x, z] = [Math.sin(a), Math.cos(a)];
      vine([
        { p: at('hand', x * 0.17, -0.18, z * 0.15), r: r * 1.25 }, { p: at('hand', x * 0.36, -0.36, z * 0.32), r }, { p: at('hand', x * 0.42, -0.2 - len * 0.62, z * 0.42), r: r * 0.85 },
        { p: at('hand', x * 0.3, -0.2 - len * 0.9, z * 0.4 + 0.04), r: r * 0.5 }, { p: at('hand', x * 0.16, -0.2 - len * 1.05, z * 0.3 + 0.06), r: r * 0.12 },
      ].map((q) => ({ ...q, w: H })), 6, 7, { salt: i + 3 * s, group: g });
      p.weigh((v) => { const t = smooth(J[`hand${n}`]!.y - 0.2, J[`hand${n}`]!.y - 0.4, v.y); return [[`hand${n}`, 1 - t], [`f${i}${n}`, t]]; });
    });

    // Chân như gốc cây, xòe ra thành rễ.
    const c = `chan${n}`;
    limb([{ p: at('leg', 0, 0, 0), r: 0.36 }, { p: at('leg', 0.02, -0.4, 0.02), r: 0.36 }, { p: at('leg', 0, -0.8, 0.02), r: 0.29 }, { p: at('shin', 0, 0, 0), r: 0.29 }], 11, 7, L, 11 + s, c, { start: 'round', end: 'round' });
    limb([{ p: at('shin', 0, 0, 0), r: 0.29 }, { p: at('shin', 0, -0.4, -0.02), r: 0.29 }, { p: at('shin', 0, -0.78, 0), r: 0.36 }, { p: at('shin', 0, -1.03, 0.02), r: 0.5 }], 13, 7, S, 14 + s, c, { start: 'round' });
    const sole = (v: THREE.Vector3): Weights => { const t = smooth(0.55, 0.22, v.y); return [[`shin${n}`, 1 - t], [`foot${n}`, t]]; };
    p.weigh(sole);
    p.blob('vo-cay', at('shin', 0.03, 0.02, 0.17), [0.2, 0.24, 0.16], { w: S, detail: 1, group: c, dent: (d) => 1 + 0.2 * noise(d.x * 3, d.y * 3 + s, d.z * 3), color: (d, q) => bark(q, d.z, 0.5) });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.25 * s + 0.35 * (rand(i, 20 + s) - 0.5);
      // Hai bên xòe rộng; trước và sau ngắn, vì khi bước cổ chân gập làm đầu rễ chúc xuống đất.
      const reach = 0.56 + 0.34 * Math.sin(a) ** 2 + 0.1 * Math.max(0, Math.sin(a)) + 0.08 * rand(i, 9);
      const [x, z] = [Math.sin(a), Math.cos(a)];
      const r = 0.11 + 0.06 * rand(i, 13);
      const bend = 0.35 * (rand(i, 31) - 0.5);
      vine([
        { p: at('shin', x * 0.27, -0.62, z * 0.27), r: r * 0.95 }, { p: at('shin', x * 0.42, -0.87, z * 0.42), r: r * 1.2 }, { p: at('shin', x * reach * 0.8 + bend * z * 0.3, -1.045, z * reach * 0.8 - bend * x * 0.3), r: [r, r * 0.62] },
        { p: at('shin', x * reach * 1.12 + bend * z, -1.1, z * reach * 1.12 - bend * x), r: r * 0.16 },
      ].map((q) => ({ ...q, r: q.r as Key['r'], w: S })), 6, 6, { salt: i + 5 * s, group: c, moss: i % 3 === 1 ? 0.55 : 0 });
      p.weigh(sole);
    }
  }

  // ---------- Đầu: gốc cây cụt có mặt ----------
  const W: Weights = [['head', 1]];
  const C = J['head']!.clone().add(new THREE.Vector3(0, 0.36, 0.22));
  const h = (x: number, y: number, z: number): V3 => [C.x + x, C.y + y, C.z + z];
  /** Khe miệng chạy ở độ cao nào, theo góc quanh đầu. */
  const slit = (a: number) => -0.24 + 0.035 * Math.cos(a * 11) - 0.16 * a * a;
  /** Gỗ mặt đổi theo sắc mặt: hàm dưới hạ, khóe miệng và gờ mày xê dịch. */
  const wood = (e: Shape, q: THREE.Vector3) => {
    const [y, a] = [q.y - C.y, Math.atan2(q.x - C.x, q.z - C.z)];
    const x = Math.abs(a);
    const gap = bump(a, 0.5) * bump(y - slit(a), 0.045);
    const open = (e === 'noi' ? 1 : e === 'ngac' ? 0.5 : 0) * smooth(1.25, 0.6, x);
    // Than nằm lưng chừng khe và banh ra hai bên, nên miệng mở ra là thấy lòng lò.
    const below = smooth(slit(a) - 0.01, slit(a) - 0.075, y);
    q.y -= (0.27 + 0.05 * bump(a, 0.28)) * open * Math.max(below, 0.9 * gap);
    const wide = a + Math.sign(a) * open * 0.3 * smooth(0, 0.25, x) * smooth(0.95, 0.45, x) * bump(y - slit(a), 0.06);
    const r = Math.hypot(q.x - C.x, q.z - C.z);
    q.x = C.x + Math.sin(wide) * r;
    // Cằm đưa ra trước, để không chìm sau vành ngực.
    q.z = C.z + Math.cos(wide) * r + open * (0.12 * below * (1 - 0.7 * bump(a, 0.28)) - 0.1 * gap);
    // Khép đáy cằm lại, để lúc ngửa đầu không nhìn xuyên vào trong.
    q.lerp(new THREE.Vector3(C.x, q.y + 0.04, C.z), 0.85 * open * smooth(-0.41, -0.49, y));
    q.y += (e === 'cuoi' ? 0.065 : e === 'buon' ? -0.06 : 0) * bump(x - 0.52, 0.2) * bump(y - slit(x), 0.09);
    const brow = bump(y - 0.21 - 0.1 * x, 0.1) * smooth(1.2, 0.8, x);
    const [inn, out] = [smooth(0.55, 0.1, x), smooth(0.3, 0.7, x)];
    q.y += brow * (e === 'gian' ? 0.03 * out - 0.075 * inn : e === 'buon' ? 0.085 * inn - 0.05 * out : e === 'ngac' ? 0.075 : e === 'cuoi' ? 0.05 * inn : 0);
    return q;
  };
  p.grid('vo-cay', 34, 16, (u, v) => {
    const t = (u - 0.5) * TAU;
    const a = t - 0.45 * Math.sin(t);
    const y = -0.5 + v * 1.06;
    const F = Math.max(0, Math.cos(a));
    const f = ridges(a, y * 2 + 9, 6, 0.5, 21);
    let m = 0.8 + 0.2 * smooth(-0.5, -0.05, y) - 0.12 * smooth(0.3, 0.56, y);
    m *= 1 + 0.075 * f * (1 - 0.6 * F * bump(y - 0.02, 0.2));
    const q = new THREE.Vector3(Math.sin(a) * 0.46 * m, y, Math.cos(a) * 0.43 * m);
    const eye = bump(Math.abs(a) - 0.52, 0.2) * bump(y - 0.06 - 0.12 * (Math.abs(a) - 0.5), 0.085);
    const mouth = bump(a, 0.5) * bump(y - slit(a), 0.06);
    q.z += F * (0.19 * bump(y - 0.2 - 0.1 * Math.abs(a), 0.08) * bump(a, 0.95) + 0.1 * bump(a, 0.15) * bump(y + 0.03, 0.17) - 0.15 * eye - 0.12 * mouth + 0.07 * bump(y + 0.42, 0.12) * bump(a, 0.5));
    q.y -= 0.06 * F * bump(a, 0.25) * bump(y - 0.21, 0.1);
    // Miệng gốc cây vỡ thành răng nhọn.
    if (v === 1) q.y += 0.02 + 0.22 * Math.abs(noise(a * 3.5, 6));
    const dark = Math.max(eye, mouth);
    return { p: q.add(C), c: mix(mix(bark(q, f + 0.8 * F * bump(y - 0.21, 0.09), smooth(0.35, 0.6, y) * 0.7), '#120a07', smooth(0.25, 0.8, dark)), EMBER, mouth ** 3 * 0.8), w: W, g: 0.6 * mouth ** 4, uv: [a * 0.45, y] };
  }, { crease: 58, group: 'dau', flip: true });
  bend(p, wood);
  // Lửa trong họng: lúc ngậm miệng là một sợi chỉ giấu sau thớ gỗ, há ra mới bùng lên.
  p.grid('vo-cay', 7, 1, (u, v) => {
    const x = 2 * u - 1;
    const a = 0.66 * x;
    const at = (open: number) => new THREE.Vector3(Math.sin(a) * (0.3 + 0.07 * open), slit(a) + 0.03 - 0.01 * v - 0.27 * open * v * Math.sqrt(1.02 - x * x), Math.cos(a) * (0.262 + 0.115 * open - 0.02 * open * v)).add(C);
    return { p: at(0), mien: SHAPES.map((e) => at(e === 'noi' ? 1 : e === 'ngac' ? 0.5 : 0)), c: mix(CORE, EMBER, Math.abs(x) ** 2 * 0.9 + 0.25 * (1 - v)), w: W, g: 0.75 };
  }, { crease: 60, group: 'dau', ao: 0 });
  // Mắt than hồng nằm sâu trong hốc.
  for (const s of [1, -1]) {
    const o = new THREE.Vector3(...h(0.205 * s, 0.065, 0.335));
    const eye = (q: number, a: number, z: number, c: Tone): Vert => {
      const [x, y] = [Math.cos(a) * 0.11 * q, Math.sin(a) * (Math.sin(a) > 0 ? 0.012 : 0.07) * q];
      return { p: new THREE.Vector3(x * s, y + x * 0.5, z - Math.max(0, x) * 0.35).add(o), c, w: W, g: 1 };
    };
    p.faces('vo-cay', Array.from({ length: 8 }, (_, i) => {
      const [a0, a1] = [(i / 8) * TAU, ((i + 1) / 8) * TAU];
      const f: [Vert, Vert, Vert] = [eye(0, 0, 0.03, '#ffe27a'), eye(1, a0, 0, '#ff9a1f'), eye(1, a1, 0, '#ff9a1f')];
      return s > 0 ? f : [f[0], f[2], f[1]];
    }), { ao: 0, group: 'dau' });
    // Mí gỗ khép: con mắt than dẹt lại thành khe; buồn hay cười thì đuôi mắt hạ, hết xếch.
    const squint: Record<Shape, number> = { noi: 1, cuoi: 0.6, buon: 0.8, gian: 0.7, ngac: 1.35, nham: 0.08 };
    bend(p, (e, q) => {
      const x = (q.x - o.x) * s;
      q.y = o.y + x * 0.5 + (q.y - o.y - x * 0.5) * squint[e] - (e === 'buon' ? 0.75 * x : e === 'cuoi' ? 0.7 * x : 0) + (e === 'nham' ? -0.03 : 0);
      return q;
    });
  }
  // Râu rễ và rêu dưới cằm.
  for (let i = 0; i < 8; i++) {
    const a = (i < 4 ? -1 : 1) * (0.45 + (i % 4) * 0.27);
    const L = 0.22 + 0.16 * (i % 4 === 3 ? 0.4 : 1) + 0.1 * rand(i, 40);
    vine([{ p: h(Math.sin(a) * 0.3, -0.34, Math.cos(a) * 0.3 + 0.03), r: 0.07 }, { p: h(Math.sin(a) * 0.36, -0.34 - L * 0.5, Math.cos(a) * 0.34 + 0.1), r: 0.05 }, { p: h(Math.sin(a + 0.15) * 0.3, -0.34 - L, Math.cos(a) * 0.32 + 0.1), r: 0.008 }].map((q) => ({ ...q, w: W })), 4, 4, { salt: i, group: 'dau', moss: i % 2 ? 0.7 : 0 });
    p.weigh((v) => { const t = smooth(C.y - 0.34, C.y - 0.5, v.y); return [['head', 1 - t], [i < 4 ? 'rauR' : 'rauL', t]]; });
    bend(p, (e, q) => wood(e, q.clone().setY(C.y - 0.36)).sub(q.clone().setY(C.y - 0.36)).add(q));
  }
  // Cành như gạc, lệch hai bên.
  const branch = (pts: V3[], r: number, salt: number, w: Weights = W, seg = 6) => vine(pts.map((q, i) => ({ p: q, r: r * (1 - 0.8 * (i / (pts.length - 1))), w })), seg, 2 * pts.length, { salt, group: 'canh' });
  /** Cành uốn dần từ gốc: đầu cành theo hẳn cụm tán. */
  const bough = (bone: string, from: string, o: THREE.Vector3, L: number) => p.weigh((v) => { const t = smooth(0.05, L, v.distanceTo(o)); return [[from, 1 - t], [bone, t]]; });
  branch([h(0.24, 0.35, -0.05), h(0.52, 0.62, -0.1), h(0.72, 0.98, -0.02), h(1.02, 1.12, 0.02)], 0.13, 1);
  bough('tan1', 'head', J['tan1']!, 0.6);
  branch([h(0.62, 0.8, -0.06), h(0.55, 1.1, 0.06), h(0.62, 1.3, 0.1)], 0.07, 2, W, 4);
  bough('tan1', 'head', J['tan1']!, 0.6);
  branch([h(-0.24, 0.38, -0.05), h(-0.44, 0.72, -0.12), h(-0.78, 0.86, -0.08), h(-0.96, 1.16, 0)], 0.12, 3);
  bough('tan2', 'head', J['tan2']!, 0.6);
  branch([h(-0.6, 0.8, -0.1), h(-0.98, 0.72, 0.1), h(-1.2, 0.8, 0.16)], 0.065, 4, W, 4);
  bough('tan2', 'head', J['tan2']!, 0.6);
  branch([h(0, 0.4, -0.2), h(0.05, 0.8, -0.34), h(-0.08, 1.12, -0.36)], 0.12, 5);
  bough('tan0', 'head', J['tan0']!, 0.6);
  // Cành gãy sau lưng và trên vai trái.
  const chest: Weights = [['chest', 1]];
  branch([[0.5, 3.95, -0.5], [0.78, 4.4, -0.86], [0.72, 4.85, -1.0]], 0.15, 6, chest);
  bough('tan3', 'chest', J['tan3']!, 0.6);
  branch([[-0.45, 3.7, -0.55], [-0.72, 3.95, -0.98], [-1.06, 4.02, -1.12]], 0.12, 7, chest, 5);
  bough('tan4', 'chest', J['tan4']!, 0.6);

  /** Cụm lá: lõi khối cứng cạnh, ngoài phủ lá đơn. */
  let clump = 0;
  const foliage = (c: V3, R: number, w: Weights, leaves: number, detail: number) => {
    const n = ++clump;
    p.blob('la', c, [R, R * 0.72, R * 0.94], {
      w, detail, crease: 0, group: 'tan', dent: (d) => 1 + 0.24 * noise(d.x * 2.2 + n * 3, d.y * 2.2, d.z * 2.2) + 0.1 * noise(d.x * 5, d.y * 5 + n, d.z * 5),
      color: (d, q) => mix(mix(LEAF_DARK, MOSS, smooth(-0.6, 0.5, d.y)), LEAF, 0.55 * smooth(0.2, 1, d.y) + 0.25 * noise(q.x * 5, q.y * 5, q.z * 5)),
    });
    const list: [Vert, Vert, Vert][] = [];
    for (let i = 0; i < leaves; i++) {
      const y = 1 - 1.75 * ((i + 0.5) / leaves);
      const a = i * 2.39996 + n;
      const e = Math.sqrt(1 - y * y);
      const d = new THREE.Vector3(Math.cos(a) * e, y, Math.sin(a) * e);
      const m = 0.97 + 0.24 * noise(d.x * 2.2 + n * 3, d.y * 2.2, d.z * 2.2);
      const o = new THREE.Vector3(c[0] + d.x * R * m, c[1] + d.y * R * 0.72 * m, c[2] + d.z * R * 0.94 * m);
      // Lá chỉ ra ngoài và rủ xuống.
      const along = d.clone().multiplyScalar(0.55).add(new THREE.Vector3(1.1 * (rand(i, n) - 0.5), -0.25 - 0.5 * rand(i, 2), 1.1 * (rand(i, 3) - 0.5))).normalize();
      const side = along.clone().cross(new THREE.Vector3(0, 1, 0.2)).normalize();
      const L = R * (0.42 + 0.22 * rand(i, 7));
      const V = (q: number, x: number, up: number, col: Tone): Vert => ({ p: o.clone().addScaledVector(along, q * L).addScaledVector(side, x * L).addScaledVector(d, up * L), c: col, w, uv: [x * L, q * L] });
      const col = mix(LEAF_DARK, i % 5 === 0 ? LEAF_LIGHT : LEAF, 0.45 + 0.55 * smooth(-0.7, 0.8, y) - 0.2 * rand(i, 11));
      const [base, l, rr, tip] = [V(-0.25, 0, 0, mix(col, LEAF_DARK, 0.5)), V(0.4, -0.34, 0.12, col), V(0.4, 0.34, 0.12, col), V(1, 0, -0.12, mix(col, LEAF_LIGHT, 0.4))];
      for (const f of [[base, rr, l], [l, rr, tip]] as [Vert, Vert, Vert][]) {
        const out = f[1].p.clone().sub(f[0].p).cross(f[2].p.clone().sub(f[0].p)).dot(d) > 0;
        list.push(out ? f : [f[0], f[2], f[1]]);
      }
    }
    p.faces('la', list, { ao: 0, crease: 0 });
  };
  foliage(h(0.02, 1.02, -0.22), 0.66, [['tan0', 1]], 46, 2);
  foliage(h(0.8, 0.98, 0), 0.5, [['tan1', 1]], 34, 2);
  foliage(h(-0.8, 0.98, -0.04), 0.54, [['tan2', 1]], 36, 2);
  foliage(h(-1.2, 0.74, 0.14), 0.3, [['tan2', 1]], 18, 1);
  foliage(h(0.36, 0.72, -0.5), 0.42, [['tan0', 1]], 20, 1);
  foliage([0.74, 4.92, -1.0], 0.4, [['tan3', 1]], 22, 1);
  foliage([-1.1, 4.06, -1.14], 0.34, [['tan4', 1]], 18, 1);
  // Rêu thành tảng trên vai, có dây rủ.
  for (const [x, y, z, r, s, on, hang] of [[1.06, 4.36, -0.04, 0.42, 1, 'shoulderL', 'reu0'], [-1.0, 4.32, -0.02, 0.36, -1, 'shoulderR', 'reu1'], [0.6, 4.34, -0.3, 0.32, 1, 'chest', 'reu2']] as const) {
    const w: Weights = on === 'chest' ? [['chest', 0.7], ['shoulderL', 0.3]] : [[on, 0.7], ['chest', 0.1], [s > 0 ? 'armL' : 'armR', 0.2]];
    p.blob('reu', [x, y - 0.07, z], [r, r * 0.55, r * 0.95], { w, detail: 2, crease: 85, group: 'reu', dent: (d) => 1 + 0.3 * noise(d.x * 3.4 + x, d.y * 3, d.z * 3), color: (d, q) => mix(MOSS_DARK, MOSS, 0.45 + 0.5 * d.y + 0.5 * noise(q.x * 6, q.y * 6, q.z * 6)) });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25 + 0.4;
      const L = 0.3 + 0.35 * rand(i, 50 + s);
      p.tube('reu', [{ p: [x + Math.sin(a) * r * 0.85, y - 0.1, z + Math.cos(a) * r * 0.8], r: 0.055 }, { p: [x + Math.sin(a) * r * 1.05, y - 0.2 - L * 0.5, z + Math.cos(a) * r * 0.98], r: 0.045 }, { p: [x + Math.sin(a) * r * 1.02, y - 0.2 - L, z + Math.cos(a) * r * 0.96], r: 0.008 }], { seg: 3, div: 3, w, color: (_, v) => mix(MOSS, MOSS_DARK, v * 0.7), group: 'reu', crease: 50 });
      p.weigh((v, was) => { const t = smooth(y - 0.12, y - 0.3, v.y); return [...was.map(([n, q]) => [n, q * (1 - t)] as [string, number]), [hang, t]]; });
    }
  }

  mocClips(p);
  return p;
}

/** Mảnh trống đồng vỡ găm trong hốc: một múi mặt trống có tâm sao và các vành. */
function shard(p: Sculpt, c: THREE.Vector3) {
  const w: Weights = [['chest', 1]];
  const rot = new THREE.Euler(-0.18, 0.28, 0.42);
  const P = (r: number, a: number, h: number, col: Tone, g = 0): Vert => ({ p: new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r - 0.34, h).applyEuler(rot).add(c), c: col, w, g, uv: [Math.sin(a) * r * 0.3, Math.cos(a) * r * 0.3] });
  // Mép vỡ lởm chởm.
  const rim = (a: number) => 0.68 - 0.1 * Math.abs(noise(a * 5, 3)) - (a > 0.42 ? 0.16 : 0) - (a < -0.5 ? 0.07 : 0);
  const cut: [k: number, h: number, col: Tone][] = [[0.02, 0.05, GOLD], [0.3, 0.035, BRONZE], [0.34, 0.07, GOLD], [0.42, 0.07, GOLD], [0.46, 0.03, PATINA], [0.66, 0.03, mix(PATINA, BRONZE, 0.5)], [0.7, 0.07, GOLD], [0.78, 0.07, GOLD], [0.82, 0.03, BRONZE], [1, 0.045, GOLD], [1, -0.05, BRONZE]];
  p.grid('dong', 9, cut.length - 1, (u, v) => {
    const a = (u - 0.5) * 1.55;
    const [q, h, col] = cut[Math.round(v * (cut.length - 1))]!;
    return P(q * rim(a), a, h, col, 0.12);
  }, { crease: 25, ao: 0, flip: true });
  const tri: [Vert, Vert, Vert][] = [];
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.29;
    tri.push([P(0.02, a, 0.09, '#fff0b0', 0.5), P(0.12, a + 0.14, 0.055, GOLD, 0.35), P(0.29 * rim(a) * 1.4, a, 0.05, GOLD, 0.35)], [P(0.02, a, 0.09, '#fff0b0', 0.5), P(0.29 * rim(a) * 1.4, a, 0.05, GOLD, 0.35), P(0.12, a - 0.14, 0.055, GOLD, 0.35)]);
    tri.push([P(0.48 * rim(a), a + 0.1, 0.045, GOLD, 0.2), P(0.48 * rim(a), a - 0.1, 0.045, GOLD, 0.2), P(0.64 * rim(a), a, 0.045, GOLD, 0.2)]);
  }
  const N = new THREE.Vector3(0, 0, 1).applyEuler(rot);
  p.faces('dong', tri.map(([a, b, d]) => (b.p.clone().sub(a.p).cross(d.p.clone().sub(a.p)).dot(N) > 0 ? [a, b, d] : [a, d, b])), { ao: 0 });
}
