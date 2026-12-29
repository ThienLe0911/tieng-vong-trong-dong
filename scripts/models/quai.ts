/** Năm loại quái: mỗi con một bóng dáng riêng để nhận ra ngay từ xa. */
import { HUMAN, humanBones } from './human.ts';
import { Figure, PI, SIDES, TAU, arr, curve, vec, wide, type Paint } from './people.ts';
import { caoClips } from './cao-dong-tac.ts';
import { namClips } from './nam-dong-tac.ts';
import { maClips, tuongClips, vocClips } from './quai-dong-tac.ts';
import type { Pose, V3 } from './rig.ts';
import { Sculpt, bump, mix, noise, rand, smooth, type Key, type Tone, type Vert, type Weights } from './sculpt.ts';

type P3 = ReturnType<typeof vec>;
const HEAD: Weights = [['head', 1]];
const CHEST: Weights = [['chest', 1]];

// ---------- Ma Rễ ----------
export function buildMaRe(id: string): Sculpt {
  const p = new Sculpt(id);
  const b = { hip: 0.6, torso: 0.56, neck: 0.06, shoulder: 0.25, arm: 0.4, fore: 0.42, hipW: 0.12 };
  humanBones(p, b, 1, true);
  const J = (n: string) => p.joint(n);
  const [LIGHT, BARK, DARK] = ['#d2b080', '#8a6643', '#3a291c'];
  const SAP = '#b6ff5e';
  const loose = (name: string, from: string, at: V3) => { p.bone(name, from, arr(vec(...at).sub(p.joint(from)))); p.loose.add(name); };
  const bark = (n: number): Tone => mix(mix(DARK, BARK, smooth(-0.7, 0.1, n)), LIGHT, 0.75 * smooth(0.25, 1, n));
  const root = (keys: Key[], o: { seg?: number; div?: number; w?: Weights; group?: string; salt?: number; end?: 'round' | 'flat' }) => {
    const q = o.salt ?? 0;
    p.tube('go', keys, { seg: o.seg ?? 6, div: o.div ?? keys.length * 2, ...(o.w ? { w: o.w } : {}), group: o.group ?? 'than', end: o.end ?? 'round', start: 'round', crease: 50, color: (a, v) => bark(Math.cos(a * 2 + v * 5 + q) + 0.5 * noise(a * 2, v * 9, q)), shape: (a, v) => 1 + 0.12 * Math.sin(a * 3 + v * 8 + q) + 0.1 * noise(a, v * 8, q) });
  };
  const trunk = (y: number): Weights => { const s = smooth(0.58, 0.76, y); const c = smooth(0.82, 1.0, y); return [['hips', 1 - s], ['spine', s * (1 - c)], ['chest', s * c]]; };
  // Thân: lõi rỗng phát sáng xanh, rễ xoắn bện ra ngoài.
  p.tube('go', [0.56, 0.64, 0.76, 0.92, 1.06, 1.18, 1.27].map((y, i) => ({ p: [0, y, [0, 0, -0.01, -0.02, -0.035, -0.04, -0.02][i]!] as V3, r: [[0.13, 0.11], [0.14, 0.12], [0.12, 0.105], [0.165, 0.14], [0.2, 0.16], [0.17, 0.14], [0.08, 0.08]][i] as [number, number], w: trunk(y) })), { seg: 13, div: 10, start: 'round', end: 'round', group: 'than', crease: 45, color: (a, v) => bark(Math.sin(a * 5 + v * 9) + 0.4 * noise(a * 3, v * 7) - 0.5 * bump(a, 0.3) * bump(v - 0.6, 0.2)), shape: (a, v) => 1 + 0.13 * Math.sin(a * 5 + v * 9) - 0.3 * bump(a, 0.32) * bump(v - 0.62, 0.17) });
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU + 0.35;
    const tw = (i % 2 ? 1 : -1) * (0.9 + 0.5 * rand(i, 1));
    root(Array.from({ length: 6 }, (_, j) => { const t = j / 5; const y = wide(t, 0.58, 1.24); const a = a0 + tw * t; const r = wide(Math.sin(t * PI * 0.9), 0.12, 0.19) + 0.012; return { p: [Math.sin(a) * r, y, Math.cos(a) * r * 0.86 - 0.035 * t] as V3, r: 0.026 + 0.016 * Math.sin(t * PI), w: trunk(y) }; }), { seg: 4, div: 7, salt: i });
  }
  // Tim nhựa cây sáng trong hốc ngực.
  p.blob('go', [0, 1.03, 0.085], [0.05, 0.085, 0.03], { color: SAP, glow: 0.95, w: CHEST, detail: 1, ao: 0 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) root([{ p: [s * 0.1, 0.95 + i * 0.075, 0.12], r: 0.02 }, { p: [s * 0.055, 0.965 + i * 0.075, 0.155], r: 0.016 }, { p: [s * 0.005, 0.955 + i * 0.075, 0.15], r: 0.005 }], { seg: 4, div: 4, w: CHEST, salt: i });
  // Bướu rêu trên lưng, mọc nấm và dương xỉ.
  p.blob('reu', [0, 1.19, -0.1], [0.26, 0.15, 0.18], { color: (d) => mix('#2f4a22', '#9cc25a', 0.35 + 0.5 * d.y + 0.35 * noise(d.x * 6, d.z * 6, d.y * 6)), w: CHEST, detail: 1, dent: (d) => 1 + 0.16 * noise(d.x * 4, d.y * 4, d.z * 4), group: 'reu' });
  // Rêu rủ sau lưng, nấm trên bướu và râu rễ đung đưa theo bước đi.
  loose('reu', 'chest', [0, 1.17, -0.27]);
  for (let i = 0; i < 7; i++) { const a = wide(i / 6, -1.2, 1.2) + PI; const s = Math.sin(a); p.tube('reu', [{ p: [s * 0.23, 1.17, -0.1 + Math.cos(a) * 0.14], r: [0.035, 0.012] }, { p: [s * 0.27, 1.07, -0.1 + Math.cos(a) * 0.18], r: [0.03, 0.008] }, { p: [s * 0.26, 0.95 - 0.06 * rand(i, 2), -0.1 + Math.cos(a) * 0.17], r: 0.004 }].map((q, j) => ({ ...q, w: [['reu', [0, 0.6, 1][j]!], ['chest', [1, 0.4, 0][j]!]] })) as Key[], { seg: 4, div: 2, color: (_, v) => mix('#7ba043', '#33521f', v), front: [s, 0, Math.cos(a)] }); }
  for (const [i, [x, z, h, r]] of ([[0.12, -0.12, 0.1, 0.05], [0.04, -0.2, 0.075, 0.037], [-0.13, -0.09, 0.085, 0.042]] as const).entries()) {
    loose(`nam${i}`, 'chest', [x, 1.28, z]);
    const NW: Weights = [[`nam${i}`, 1]];
    p.tube('reu', [{ p: [x, 1.3, z], r: 0.012 }, { p: [x + 0.01, 1.3 + h, z], r: 0.01 }], { seg: 5, div: 1, w: NW, color: '#d9d2b6' });
    p.tube('reu', [{ p: [x + 0.01, 1.29 + h, z], r }, { p: [x + 0.01, 1.3 + h + r * 0.35, z], r: r * 0.8 }, { p: [x + 0.01, 1.3 + h + r * 0.75, z], r: 0.003 }], { seg: 7, div: 3, w: NW, start: 'flat', color: (_, v) => mix('#e0a23c', '#b4482a', v), glow: () => 0.35 });
  }

  // ---------- Đầu: mặt nạ vỏ cây, hốc mắt sâu, miệng rách ----------
  const C = J('head').add(vec(0, 0.1, 0.03));
  const skull = (t: number, y: number) => {
    const [r, z] = curve([[-0.17, 0.035, 0.03], [-0.1, 0.075, 0.025], [0, 0.105, 0], [0.08, 0.118, -0.01], [0.15, 0.09, -0.02], [0.19, 0.03, -0.02]])(y) as [number, number];
    const x = Math.abs(t);
    const eye = bump(x - 0.62, 0.3) * bump(y - 0.035, 0.036);
    const brow = bump(x - 0.6, 0.5) * bump(y - 0.09, 0.022);
    const nose = bump(t, 0.2) * bump(y + 0.01, 0.06);
    const mouth = bump(y + 0.078 - 0.012 * Math.sin(t * 14), 0.013) * smooth(1.0, 0.75, x);
    const m = 1 - 0.32 * eye + 0.2 * brow + 0.22 * nose - 0.4 * mouth + 0.05 * Math.sin(t * 9 + y * 30);
    return { q: vec(C.x + Math.sin(t) * r * m, C.y + y, C.z + Math.cos(t) * r * m * 1.12 + z), d: eye + mouth, e: brow + nose };
  };
  p.grid('go', 22, 15, (u, v) => { const t = u * TAU - PI; const y = wide(v, -0.17, 0.19); const { q, d, e } = skull(t, y); return { p: q, c: mix(bark(Math.sin(t * 9 + y * 30) * 0.6 + e - 0.1), '#0c0805', Math.min(1, d * 1.3)), w: HEAD, uv: [t * 0.1, y] }; }, { group: 'dau', crease: 45, flip: true });
  for (const s of [1, -1]) {
    const E = skull(s * 0.62, 0.036).q;
    p.blob('go', [E.x, E.y, E.z + 0.006], [0.021, 0.017, 0.014], { color: SAP, glow: 1, w: HEAD, detail: 1, ao: 0 });
    // Sừng cành cây chẽ nhánh, còn vài chiếc lá.
    const H = (x: number, y: number, z: number): V3 => [C.x + s * x, C.y + y, C.z + z];
    root([{ p: H(0.05, 0.13, -0.02), r: 0.032 }, { p: H(0.12, 0.21, -0.05), r: 0.024 }, { p: H(0.17, 0.27, -0.04), r: 0.018 }, { p: H(0.2, 0.345, -0.06), r: 0.004 }], { w: HEAD, seg: 4, div: 3, group: 'sung', salt: s });
    root([{ p: H(0.12, 0.21, -0.05), r: 0.018 }, { p: H(0.21, 0.22, -0.02), r: 0.013 }, { p: H(0.27, 0.29, 0.01), r: 0.003 }], { w: HEAD, seg: 4, div: 3, group: 'sung', salt: s + 3 });
    root([{ p: H(0.085, 0.17, -0.04), r: 0.015 }, { p: H(0.08, 0.26, -0.08), r: 0.011 }, { p: H(0.1, 0.33, -0.12), r: 0.003 }], { w: HEAD, seg: 4, div: 3, group: 'sung', salt: s + 6 });
    for (const [x, y, z] of [[0.27, 0.29, 0.01], [0.17, 0.27, -0.04], [0.2, 0.22, -0.02]] as const) { const o = vec(...H(x, y, z)); const V = (a: number, q: number, l: number): Vert => ({ p: o.clone().add(vec(s * a, q, l)), c: mix('#6f8f3a', '#c2b04a', q * 14 + 0.5), w: HEAD }); for (const f of [0, 1]) p.faces('reu', [[V(0, 0, 0), V(0.03, 0.012, 0.022), V(0.07, -0.02, 0)], [V(0, 0, 0), V(0.07, -0.02, 0), V(0.03, 0.012, -0.022)]].map((t) => (f ? [t[0], t[2], t[1]] : t) as [Vert, Vert, Vert]), { ao: 0 }); }
    // Râu rễ dưới cằm.
    const beard = s > 0 ? 'rauL' : 'rauR';
    loose(beard, 'head', H(0.035, -0.12, 0.06));
    for (let i = 0; i < 2; i++) root([{ p: H(0.02 + i * 0.03, -0.13 + i * 0.03, 0.06), r: 0.013 }, { p: H(0.03 + i * 0.035, -0.21 + i * 0.03, 0.08), r: 0.009 }, { p: H(0.02 + i * 0.05, -0.29 + i * 0.05, 0.05), r: 0.002 }], { w: [[beard, 1]], seg: 3, div: 3, group: 'rau', salt: i });
  }
  root([{ p: [0, 1.2, -0.03], r: 0.075 }, { p: [0, 1.3, 0.0], r: 0.055 }, { p: [0, C.y - 0.04, C.z - 0.01], r: 0.06 }], { w: CHEST, seg: 8, group: 'co' });
  p.weigh((v) => { const [lo, hi] = [smooth(1.16, 1.24, v.y), smooth(1.27, 1.34, v.y)]; return [['chest', 1 - lo], ['neck', lo * (1 - hi)], ['head', lo * hi]]; });

  // ---------- Tay dài quá gối, ba thớ rễ bện, vuốt nhọn ----------
  for (const [n, s] of SIDES) {
    const [A, F, H] = [J(`arm${n}`), J(`fore${n}`), J(`hand${n}`)];
    const aw = (y: number): Weights => { const c = smooth(A.y - 0.05, A.y + 0.03, y) * 0.5; const t = smooth(F.y + 0.05, F.y - 0.05, y); return [[`shoulder${n}`, c], [`arm${n}`, (1 - c) * (1 - t)], [`fore${n}`, (1 - c) * t]]; };
    root([{ p: [A.x * 0.45, A.y + 0.02, -0.03], r: 0.075, w: CHEST }, { p: [A.x, A.y + 0.01, 0], r: 0.078, w: aw(A.y) }, { p: [A.x + s * 0.02, A.y - 0.14, 0], r: 0.052, w: aw(A.y - 0.14) }, { p: [A.x, F.y + 0.03, -0.01], r: 0.05, w: aw(F.y + 0.03) }, { p: [A.x, F.y - 0.05, -0.005], r: 0.058, w: aw(F.y - 0.05) }, { p: [A.x, F.y - 0.24, 0], r: 0.05, w: aw(F.y - 0.24) }, { p: [A.x, H.y, 0], r: 0.062, w: aw(H.y) }], { seg: 7, div: 10, group: `tay${n}`, salt: s });
    for (let i = 0; i < 2; i++) root(Array.from({ length: 6 }, (_, j) => { const t = j / 5; const y = wide(t, A.y + 0.02, H.y - 0.01); const a = i * PI + t * 5.2 * s; const r = 0.052 + 0.014 * Math.sin(t * PI); return { p: [A.x + Math.sin(a) * r, y, Math.cos(a) * r] as V3, r: 0.021, w: aw(y) }; }), { seg: 4, div: 7, group: `tay${n}`, salt: i + s });
    for (let i = 0; i < 5; i++) {
      const o = i === 4 ? null : (i - 1.5) * 0.034;
      const HW: Weights = [[`hand${n}`, 1]];
      const q = o === null ? [[-0.03, -0.02, 0.03], [-0.075, -0.09, 0.06], [-0.05, -0.17, 0.07]] : [[0.01, -0.03, o], [0.035, -0.13, o * 1.9], [-0.01, -0.27 + 0.02 * Math.abs(i - 1.5), o * 2.1 + 0.02]];
      p.tube('go', q.map(([x, y, z], j) => ({ p: [H.x + s * x!, H.y + y!, H.z + z!] as V3, r: [0.024, 0.019, 0.002][j]! })), { seg: 4, div: 4, w: HW, color: (a, v) => mix(bark(Math.cos(a * 2) + 0.2), '#e3d3a2', smooth(0.55, 1, v)), shape: (_, v) => 1 + 0.3 * bump(v - 0.45, 0.08), group: `ban${n}`, start: 'round' });
    }
    // Chân rễ tòe ra bám đất.
    const [L, K] = [J(`leg${n}`), J(`shin${n}`)];
    const lw = (y: number): Weights => { const t = smooth(K.y + 0.05, K.y - 0.05, y); const f = smooth(0.15, 0.06, y); return [[`leg${n}`, 1 - t], [`shin${n}`, t * (1 - f)], [`foot${n}`, t * f]]; };
    root([{ p: [L.x * 0.8, L.y + 0.02, 0], r: 0.09, w: [['hips', 0.5], [`leg${n}`, 0.5]] }, { p: [L.x, L.y - 0.14, 0.01], r: 0.075, w: lw(L.y - 0.14) }, { p: [L.x, K.y, 0.02], r: 0.062, w: lw(K.y) }, { p: [L.x, K.y - 0.16, 0], r: 0.055, w: lw(0.15) }, { p: [L.x, 0.05, 0], r: 0.075, w: lw(0.05) }], { seg: 7, div: 7, group: `chan${n}`, salt: s + 2, end: 'flat' });
    for (let i = 0; i < 4; i++) { const a = wide(i / 3, -1.4, 1.4) + s * 0.2; const l = 0.2 - 0.035 * Math.abs(i - 1.5); const [x, z] = [Math.sin(a), Math.cos(a)]; root([{ p: [L.x + x * 0.03, 0.1, z * 0.03], r: 0.036 }, { p: [L.x + x * l * 0.55, 0.05, z * l * 0.55], r: 0.03 }, { p: [L.x + x * l, 0.012, z * l], r: 0.006 }], { seg: 4, div: 3, w: [[`foot${n}`, 1]], group: `chan${n}`, salt: i }); }
  }
  maClips(p, { spine: [0.35, 0, 0], head: [-0.25, 0, 0], armL: [-0.5, 0, 0.2], armR: [-0.5, 0, -0.2], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0] }, b.hip);
  return p;
}

// ---------- Nấm Câm ----------
export function buildNamCam(id: string): Sculpt {
  const p = new Sculpt(id);
  p.bone('root', null, [0, 0, 0]);
  p.bone('eo', 'root', [0, 0.16, 0]);
  p.bone('mu', 'eo', [0, 0.28, 0]);
  const RIM = 6;
  for (let i = 0; i < RIM; i++) { const a = (i / RIM) * TAU; p.bone(`vanh${i}`, 'mu', [Math.sin(a) * 0.28, 0.13, Math.cos(a) * 0.28]); p.loose.add(`vanh${i}`); }
  for (const [n, s] of [['L', 1], ['R', -1]] as const) { p.bone(`tay${n}`, 'eo', [s * 0.17, 0.065, 0.04]); p.bone(`chan${n}`, 'root', [s * 0.11, 0.07, 0.05]); }
  const KIDS = [[-0.2, -0.12, 0.13, 0.065], [-0.27, -0.03, 0.075, 0.042], [0.19, -0.16, 0.1, 0.05]] as const;
  KIDS.forEach(([x, z], i) => { p.bone(`con${i}`, 'root', [x * 0.9, 0.02, z * 0.9]); p.loose.add(`con${i}`); });
  const W: Weights = [['root', 1]];
  const [CAP, CAP_DARK, CAP_LIGHT] = ['#8a4a96', '#3d1d4b', '#d58ac6'];
  const [STEM, STEM_DARK] = ['#eadfc8', '#9c8570'];
  const GLOW = '#c6ff9d';
  const lump = (a: number) => 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5);
  // Mũ nấm: vòm lệch, mép cuộn xuống, phiến nấm bên dưới.
  const dome: [number, number, number][] = [[0, 0.858, 0], [0.12, 0.853, 0.05], [0.24, 0.825, 0.1], [0.35, 0.752, 0.2], [0.43, 0.655, 0.35], [0.468, 0.555, 0.6], [0.462, 0.49, 0.9], [0.43, 0.462, 1]];
  const cap = (a: number, r: number, y: number) => vec(Math.sin(a) * r * lump(a) + 0.02 * (y - 0.46), y + 0.018 * Math.sin(a * 2 + 0.7) * (r / 0.46), Math.cos(a) * r * lump(a));
  p.grid('nam', 24, dome.length - 1, (u, v) => { const [r, y, e] = dome[Math.round(v * (dome.length - 1))]!; const a = u * TAU; return { p: cap(a, r, y), c: mix(mix(CAP_LIGHT, CAP, smooth(0, 0.35, e) + 0.25 * noise(Math.sin(a) * 4, Math.cos(a) * 4, e * 3)), CAP_DARK, 0.8 * smooth(0.45, 1, e)), w: W, uv: [Math.sin(a) * r, Math.cos(a) * r] }; }, { group: 'mu', crease: 70 });
  p.grid('nam', 48, 2, (u, v) => { const a = u * TAU; const i = Math.round(u * 48) % 2; const r = wide(v, 0.43, 0.13); return { p: cap(a, r, wide(v, 0.462, 0.44) + (i ? 0.035 : 0) * Math.sin(Math.min(1, v * 1.5 + 0.1) * PI * 0.7)), c: mix(i ? '#5b3a55' : '#e3b9d2', '#4d2b49', 0.6 * v), w: W, uv: [a * r, r] }; }, { group: 'mu', crease: 20, ao: 0.6 });
  // Đốm phát sáng nổi cộm.
  for (const [a, k, r] of [[0.45, 0.62, 0.075], [-0.6, 0.55, 0.06], [2.2, 0.6, 0.09], [3.9, 0.55, 0.065], [5.1, 0.85, 0.05], [1.4, 0.86, 0.055], [0.0, 0.2, 0.06], [3.1, 0.86, 0.05], [-0.05, 0.9, 0.035], [2.9, 0.25, 0.045]] as const) {
    const R = curve(dome.map(([q, y]) => [q, y]).slice(0, 6));
    const o = cap(a, k * 0.468, R(k * 0.468)[0]!);
    p.blob('nam', arr(o), [r, r * 0.55, r], { color: (d) => mix('#7fd46a', GLOW, 0.5 + 0.5 * d.y), glow: 0.9, w: W, detail: 1, ao: 0, group: 'dom' });
  }
  // Thân mập có vòng váy, hai má phồng, mặt nhăn vì nín.
  const body = (a: number, y: number) => {
    const r = curve([[0, 0.17], [0.05, 0.225], [0.14, 0.245], [0.25, 0.215], [0.36, 0.175], [0.47, 0.155]])(y)[0]!;
    const x = Math.abs(a);
    const cheek = 0.12 * bump(x - 0.62, 0.32) * bump(y - 0.19, 0.055);
    const brow = 0.09 * bump(x - 0.42, 0.34) * bump(y - 0.345 + 0.05 * (0.5 - x), 0.018);
    const eye = -0.08 * bump(x - 0.4, 0.2) * bump(y - 0.29, 0.035);
    const lip = 0.07 * bump(a, 0.45) * (bump(y - 0.212, 0.012) + bump(y - 0.182, 0.012)) - 0.09 * bump(a, 0.45) * bump(y - 0.197, 0.008);
    return vec(Math.sin(a) * r * (1 + cheek + brow + eye + lip), y, Math.cos(a) * r * (1 + cheek + brow + eye + lip));
  };
  const ys = [0, 0.03, 0.07, 0.11, 0.15, 0.172, 0.183, 0.19, 0.197, 0.204, 0.212, 0.225, 0.25, 0.28, 0.31, 0.33, 0.345, 0.36, 0.4, 0.47];
  p.grid('nam', 26, ys.length - 1, (u, v) => { const t = u * 2 - 1; const a = (0.6 * t + 0.4 * t ** 3) * PI; const y = ys[Math.round(v * (ys.length - 1))]!; const x = Math.abs(a); return { p: body(a, y), c: mix(mix(mix(STEM, STEM_DARK, 0.25 + 0.35 * noise(a * 4, y * 5) + 0.5 * smooth(0.1, 0, y)), '#c98a86', 0.6 * bump(x - 0.62, 0.26) * bump(y - 0.2, 0.05)), '#4b2b33', 0.85 * bump(a, 0.42) * bump(y - 0.197, 0.007)), w: W, uv: [a * 0.2, y] }; }, { group: 'than', crease: 60, flip: true });
  // Miệng bị khâu bằng chỉ đen to.
  const onto = (a: number, y: number, o: number) => { const q = body(a, y); return arr(q.add(vec(Math.sin(a) * o, 0, Math.cos(a) * o))); };
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.17; const k = i % 2 ? 0.05 : -0.05; p.tube('nam', [{ p: onto(a + k, 0.166, 0.002), r: 0.004 }, { p: onto(a + k * 0.5, 0.18, 0.01), r: 0.0065 }, { p: onto(a, 0.197, 0.018), r: 0.0065 }, { p: onto(a - k * 0.5, 0.214, 0.01), r: 0.0065 }, { p: onto(a - k, 0.228, 0.002), r: 0.004 }], { seg: 4, div: 5, w: W, color: '#1d1218', ao: 0 }); }
  for (const s of [1, -1]) {
    // Mắt to ướt, ánh nhìn lo lắng.
    const E = vec(...onto(s * 0.4, 0.288, -0.008));
    p.blob('nam', arr(E), [0.042, 0.048, 0.03], { color: '#150c14', w: W, detail: 1, ao: 0 });
    p.blob('nam', [E.x + 0.014, E.y + 0.018, E.z + 0.025], [0.012, 0.013, 0.007], { color: '#ffffff', glow: 1, w: W, detail: 1, ao: 0 });
    p.blob('nam', [E.x - 0.012, E.y - 0.018, E.z + 0.024], [0.006, 0.006, 0.005], { color: '#d8ffd0', glow: 1, w: W, detail: 0, ao: 0 });
    // Bàn chân mũm mĩm.
    p.blob('nam', [s * 0.115, 0.045, 0.1], [0.082, 0.055, 0.1], { color: (d) => mix(STEM_DARK, STEM, 0.4 + 0.5 * d.y), w: W, detail: 1, group: 'chan', dent: (d) => (d.y < -0.6 ? 0.85 : 1) });
    for (let i = 0; i < 3; i++) p.blob('nam', [s * 0.115 + (i - 1) * 0.045, 0.032, 0.185 - 0.014 * Math.abs(i - 1)], [0.025, 0.025, 0.025], { color: STEM, w: W, detail: 0, group: 'chan' });
    // Tay cụt giơ ra.
    p.tube('nam', [{ p: [s * 0.18, 0.225, 0.04], r: 0.05 }, { p: [s * 0.265, 0.2, 0.08], r: 0.04 }, { p: [s * 0.31, 0.22, 0.12], r: 0.036 }], { seg: 7, div: 4, w: W, color: (a) => mix(STEM, STEM_DARK, 0.3 - 0.3 * Math.cos(a)), end: 'round', group: 'tay' });
  }
  // Vòng váy rách quanh cổ nấm.
  for (const f of [0, 1]) p.grid('nam', 32, 3, (u, v) => { const a = u * TAU; const r = wide(v, 0.165, 0.265 + 0.015 * Math.sin(a * 8)); return { p: vec(Math.sin(a) * r, 0.43 - 0.055 * v ** 1.6 - (v === 1 ? 0.022 * Math.abs(Math.sin(a * 8)) : 0) - f * 0.004, Math.cos(a) * r), c: mix(STEM, '#b48ab0', v), w: W, uv: [a * 0.2, r] }; }, { group: 'vay', crease: 60, flip: f === 1 });
  // Nấm con mọc kèm và rêu dưới chân.
  KIDS.forEach(([x, z, h, r], i) => {
    const W: Weights = [[`con${i}`, 1]];
    p.tube('nam', [{ p: [x * 0.85, 0, z * 0.85], r: 0.022 }, { p: [x, h, z], r: 0.016 }], { seg: 6, div: 2, w: W, group: 'con', color: STEM });
    p.tube('nam', [{ p: [x, h - 0.012, z], r }, { p: [x, h + r * 0.3, z], r: r * 0.86 }, { p: [x, h + r * 0.62, z], r: r * 0.5 }, { p: [x, h + r * 0.75, z], r: 0.003 }], { seg: 9, div: 4, w: W, group: 'con', start: 'flat', color: (_, v) => mix(CAP_DARK, CAP_LIGHT, v) });
  });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; p.blob('reu', [Math.sin(a) * 0.19, 0.018, Math.cos(a) * 0.17 - 0.03], [0.06, 0.03, 0.05], { color: (d) => mix('#2c4020', '#86a84a', 0.4 + 0.5 * d.y), w: W, detail: 1, group: 'reu' }); }
  // Đế đứng yên, thân uốn từ eo, mũ gật quanh cổ, vành mũ mềm hơn chóp.
  const rim = (x: number, z: number): Weights => {
    const k = 0.85 * smooth(0.2, 0.45, Math.hypot(x, z));
    const a = ((Math.atan2(x, z) / TAU + 1) % 1) * RIM;
    const [i, f] = [Math.floor(a) % RIM, a % 1];
    return [['mu', 1 - k], [`vanh${i}`, k * (1 - f)], [`vanh${(i + 1) % RIM}`, k * f]];
  };
  p.reweigh((v, g) => {
    const { x, y, z } = v.p;
    if (g === 'con' || g === 'reu') return null;
    if (g === 'mu' || g === 'dom') return rim(x, z);
    if (g === 'chan') return [[x > 0 ? 'chanL' : 'chanR', 1]];
    const e = smooth(0.05, 0.24, y);
    if (g === 'tay') { const k = smooth(0.17, 0.225, Math.abs(x)); return [[x > 0 ? 'tayL' : 'tayR', k], ['eo', (1 - k) * e], ['root', (1 - k) * (1 - e)]]; }
    const m = smooth(0.36, 0.46, y);
    return [['root', 1 - e], ['eo', e * (1 - m)], ['mu', e * m]];
  });
  namClips(p);
  return p;
}

// ---------- Bóng Cáo ----------
export function buildBongCao(id: string): Sculpt {
  const p = new Sculpt(id);
  const [INK, FUR, RIM] = ['#0a1220', '#1d3350', '#5b8fb8'];
  const [CY, CY2] = ['#2fb6f0', '#c9f6ff'];
  p.bone('hips', null, [0, 0.56, -0.32]);
  p.bone('spine', 'hips', [0, 0.03, 0.22]);
  p.bone('chest', 'spine', [0, 0, 0.28]);
  p.bone('neck', 'chest', [0, 0.06, 0.09]);
  p.bone('head', 'neck', [0, 0.11, 0.11]);
  p.bone('tail', 'hips', [0, 0.06, -0.14]);
  p.bone('duoi', 'tail', [0, 0.035, -0.17]);
  p.bone('tip', 'duoi', [0, 0.02, -0.19]);
  for (const [n, par, x, z] of [['FL', 'chest', 0.11, 0.06], ['FR', 'chest', -0.11, 0.06], ['BL', 'hips', 0.11, -0.02], ['BR', 'hips', -0.11, -0.02]] as const) {
    p.bone(`u${n}`, par, [x, -0.05, z]);
    p.bone(`l${n}`, `u${n}`, [0, -0.25, 0]);
    p.bone(`foot${n}`, `l${n}`, [0, n[0] === 'B' ? -0.21 : -0.24, 0]);
  }
  const fur = (n: number): Tone => mix(mix(INK, FUR, smooth(-0.8, 0.3, n)), RIM, 0.7 * smooth(0.45, 1.1, n));
  const bw = (z: number): Weights => { const [a, b] = [smooth(-0.24, -0.02, z), smooth(0.02, 0.22, z)]; return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', a * b]]; };
  // Mình thon, ngực sâu, bụng thót.
  p.tube('long', ([[-0.47, 0.6, 0.03, 0.035], [-0.4, 0.6, 0.095, 0.11], [-0.28, 0.605, 0.122, 0.13], [-0.1, 0.625, 0.084, 0.088], [0.08, 0.595, 0.116, 0.145], [0.2, 0.58, 0.132, 0.18], [0.31, 0.62, 0.105, 0.14], [0.4, 0.7, 0.075, 0.095]] as const).map(([z, y, rx, ry]) => ({ p: [0, y, z] as V3, r: [rx, ry] as [number, number], w: bw(z) })), { seg: 14, div: 15, front: [0, 1, 0], group: 'minh', start: 'round', end: 'round', crease: 60, color: (a, v) => fur(0.6 * Math.cos(a) + 0.5 * Math.sin(a * 6 + v * 16) + 0.3 * noise(a * 3, v * 12)), shape: (a, v) => 1 + 0.035 * Math.sin(a * 6 + v * 16) });
  // Bờm bóng tối dựng ngược dọc sống lưng.
  const spike = (o: V3, d: V3, r: number, w: Weights, c0: Tone, c1: Tone, group = 'bom', flat = 0.5) => p.tube('long', [{ p: o, r: [r, r * flat] }, { p: [o[0] + d[0] * 0.5, o[1] + d[1] * 0.62, o[2] + d[2] * 0.4], r: [r * 0.72, r * flat * 0.7] }, { p: [o[0] + d[0], o[1] + d[1], o[2] + d[2]], r: 0.002 }], { seg: 4, div: 2, w, color: (a, v) => mix(c0, c1, v * 0.9 + 0.1 * Math.cos(a)), group, front: [0, 1, 0] });
  for (let i = 0; i < 13; i++) { const z = wide(i / 12, 0.36, -0.42); const y = curve([[-0.45, 0.66], [-0.28, 0.72], [-0.1, 0.7], [0.1, 0.725], [0.2, 0.745], [0.38, 0.79]])(z)[0]!; const h = 0.13 * Math.sin((0.35 + 0.65 * (1 - i / 12)) * PI * 0.8) + 0.03; for (const s of i % 2 ? [1, -1] : [0]) spike([s * 0.035, y - 0.02, z], [s * 0.03, h, -h * 1.1], 0.042, bw(z), INK, '#3c78a8'); }
  // Lông xơ dọc sườn và bụng cho bóng dáng bớt trơn.
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const z = wide(i / 6, 0.26, -0.36); const [x, y] = [0.1 - 0.025 * bump(z + 0.1, 0.12), 0.56 + 0.03 * (i % 2)]; spike([s * x, y, z], [s * 0.03, -0.075 - 0.03 * rand(i, 6), -0.13], 0.045, bw(z), FUR, RIM, 'suon'); }
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) spike([s * 0.085, 0.74 - i * 0.035, 0.36 - i * 0.045], [s * 0.05, -0.05 - 0.02 * i, -0.13], 0.045, CHEST, INK, '#4d8ab6', 'co');
  // Lông ngực và túm lông khuỷu.
  for (let i = 0; i < 7; i++) { const a = wide(i / 6, -1, 1); spike([a * 0.075, 0.62 - 0.03 * Math.abs(a), 0.33], [a * 0.03, -0.17 + 0.04 * Math.abs(a), 0.03], 0.038, CHEST, FUR, '#9cc8e2', 'nguc'); }

  // ---------- Đầu: mõm dài, tai nhọn, mắt vạch sáng ----------
  const C = p.joint('head').add(vec(0, 0.04, 0.03));
  const cut = curve([[-0.1, 0.004, 0.004, 0.004, 0.01], [-0.07, 0.07, 0.07, 0.06, 0.008], [-0.01, 0.096, 0.09, 0.078, 0], [0.05, 0.082, 0.078, 0.07, -0.008], [0.095, 0.05, 0.05, 0.05, -0.02], [0.15, 0.034, 0.03, 0.036, -0.032], [0.215, 0.022, 0.02, 0.024, -0.038], [0.235, 0.004, 0.004, 0.006, -0.036]]);
  const hd = (z: number, t: number, off = 0) => { const [rx, up, dn, yc] = cut(z) as [number, number, number, number]; const c = Math.cos(t); const m = 1 + 0.18 * bump(z, 0.045) * bump(Math.abs(t) - 1.9, 0.4) + 0.12 * bump(z - 0.055, 0.03) * bump(Math.abs(t) - 0.75, 0.25); return vec(C.x + Math.sin(t) * (rx * m + off), C.y + yc + c * ((c > 0 ? up : dn) * m + off), C.z + z); };
  p.grid('long', 18, 14, (u, v) => { const t = u * TAU - PI; const z = wide(v, -0.1, 0.235); return { p: hd(z, t), c: mix(fur(0.5 * Math.cos(t) + 0.4 * Math.sin(t * 5 + z * 60)), INK, 0.8 * smooth(0.12, 0.23, z)), w: HEAD, uv: [t * 0.07, -z] }; }, { group: 'dau', crease: 70 });
  p.tube('long', [{ p: [0, 0.64, 0.28], r: [0.095, 0.11], w: CHEST }, { p: [0, 0.71, 0.33], r: [0.082, 0.095], w: [['chest', 0.3], ['neck', 0.7]] }, { p: [0, 0.785, 0.375], r: [0.075, 0.08], w: [['neck', 0.4], ['head', 0.6]] }], { seg: 11, div: 4, color: (a, v) => fur(0.4 * Math.cos(a) + 0.5 * Math.sin(a * 6 + v * 5)), group: 'minh', front: [0, 1, 0] });
  for (const s of [1, -1]) {
    const ear = s > 0 ? 'taiL' : 'taiR';
    p.bone(ear, 'head', arr(vec(C.x + s * 0.055, C.y + 0.055, C.z - 0.01).sub(p.joint('head'))));
    p.loose.add(ear);
    // Mắt: vạch xếch sáng, kéo đuôi như vệt lửa.
    const eye = (m: number, off: number, c: Tone, g: number) => { const V = (a: number, q: number): Vert => { const [x, y] = [Math.cos(a) * q, Math.sin(a) * q]; return { p: hd(0.066 - 0.034 * x * m, s * (0.98 - 0.16 * y * m - 0.16 * x * m), off), c, w: HEAD, g }; }; p.faces('long', Array.from({ length: 8 }, (_, i) => { const t: [Vert, Vert, Vert] = [V(0, 0), V((i / 8) * TAU, 1), V(((i + 1) / 8) * TAU, 1)]; return s > 0 ? t : [t[0], t[2], t[1]]; }), { ao: 0, crease: 80 }); };
    eye(1.4, 0.003, '#04070d', 0); eye(1, 0.005, CY, 1); eye(0.5, 0.0065, CY2, 1);
    spike(arr(hd(0.035, s * 0.86, 0)), [s * 0.02, 0.03, -0.11], 0.012, HEAD, CY, '#1a5f8c', 'mat');
    // Tai nhọn cao, lòng tai xanh.
    for (const [m, off, c0, c1, f] of [[1, -0.004, INK, FUR, true], [0.72, 0.006, '#1f6f9c', '#0c2740', false]] as const) p.grid('long', 4, 5, (u, v) => { const t = u * 2 - 1; const w = 0.045 * m * (1 - v) ** 0.75; return { p: vec(C.x + s * (0.055 + 0.045 * v) + t * w, C.y + 0.055 + v * 0.185 * (0.85 + 0.15 * m) - Math.abs(t) * 0.012, C.z - 0.005 - 0.05 * v - (1 - t * t) * 0.022 * (1 - v) + off), c: mix(c0, c1, v), w: [['head', 1 - smooth(0, 0.3, v)], [ear, smooth(0, 0.3, v)]], uv: [t * 0.04, v * 0.18] }; }, { flip: f, crease: 80, group: 'tai', ao: 0.4 });
    // Túm lông má xé gió.
    for (let i = 0; i < 4; i++) { const o = hd(0.0 - i * 0.02, s * (1.45 + i * 0.3), -0.006); spike(arr(o), [s * 0.065, -0.02 - 0.02 * i, -0.09], 0.026, HEAD, FUR, RIM, 'ma'); }
    // Răng nanh hở và mép miệng.
    p.tube('long', [[0.225, 2.5], [0.18, 2.1], [0.13, 1.95], [0.09, 1.75]].map(([z, t]) => ({ p: arr(hd(z!, s * t!, 0.001)), r: 0.0035 })), { seg: 4, div: 5, w: HEAD, color: CY, glow: () => 0.55, ao: 0 });
    for (const [z, l] of [[0.19, 0.035], [0.155, 0.022], [0.13, 0.02]] as const) { const o = hd(z, s * 2.08, 0.001); p.tube('long', [{ p: arr(o), r: 0.007 }, { p: [o.x, o.y - l, o.z + 0.004], r: 0.001 }], { seg: 4, div: 1, w: HEAD, color: '#e6fbff', glow: () => 0.4, ao: 0 }); }
  }
  p.blob('long', [C.x, C.y - 0.03, C.z + 0.232], [0.014, 0.011, 0.01], { color: '#05070b', w: HEAD, detail: 1, ao: 0 });

  // ---------- Chân: khuỷu gập, vuốt sáng ----------
  for (const [n, s, back] of [['FL', 1, 0], ['FR', -1, 0], ['BL', 1, 1], ['BR', -1, 1]] as const) {
    const [U, L] = [p.joint(`u${n}`), p.joint(`l${n}`)];
    const w = (y: number): Weights => { const t = smooth(L.y + 0.04, L.y - 0.04, y); const f = smooth(0.085, 0.045, y); return [[`u${n}`, 1 - t], [`l${n}`, t * (1 - f)], [`foot${n}`, t * f]]; };
    const body: Weights = [[back ? 'hips' : 'chest', 0.55], [`u${n}`, 0.45]];
    const K: Key[] = back
      ? [{ p: [U.x * 0.75, U.y + 0.09, U.z + 0.02], r: [0.05, 0.1], w: body }, { p: [U.x, U.y - 0.02, U.z + 0.03], r: [0.06, 0.1], w: w(U.y) }, { p: [U.x, U.y - 0.15, U.z + 0.045], r: [0.045, 0.062], w: w(U.y - 0.15) }, { p: [U.x, L.y + 0.02, L.z - 0.015], r: [0.032, 0.04], w: w(L.y + 0.02) }, { p: [U.x, L.y - 0.06, L.z - 0.05], r: [0.024, 0.03], w: w(L.y - 0.06) }, { p: [U.x, 0.06, L.z - 0.015], r: [0.022, 0.024], w: w(0.06) }, { p: [U.x, 0.03, L.z + 0.01], r: [0.026, 0.026], w: w(0.03) }]
      : [{ p: [U.x * 0.75, U.y + 0.08, U.z - 0.01], r: [0.05, 0.085], w: body }, { p: [U.x, U.y - 0.04, U.z - 0.02], r: [0.05, 0.07], w: w(U.y) }, { p: [U.x, U.y - 0.17, U.z - 0.025], r: [0.036, 0.045], w: w(U.y - 0.17) }, { p: [U.x, L.y - 0.02, L.z], r: [0.028, 0.03], w: w(L.y - 0.02) }, { p: [U.x, 0.08, L.z + 0.004], r: [0.022, 0.024], w: w(0.08) }, { p: [U.x, 0.03, L.z + 0.015], r: [0.027, 0.027], w: w(0.03) }];
    p.tube('long', K, { seg: 7, div: 11, color: (a, v) => mix(fur(0.3 * Math.cos(a) + 0.4 * Math.sin(a * 4 + v * 12)), INK, smooth(0.45, 0.85, v)), group: `chan${n}`, end: 'round' });
    p.blob('long', [U.x, 0.026, L.z + 0.032], [0.036, 0.026, 0.052], { color: INK, w: [[`foot${n}`, 1]], detail: 1, group: `chan${n}` });
    for (let i = 0; i < 3; i++) p.tube('long', [{ p: [U.x + (i - 1) * 0.02, 0.026, L.z + 0.07], r: 0.007 }, { p: [U.x + (i - 1) * 0.024, 0.006, L.z + 0.105], r: 0.001 }], { seg: 4, div: 1, w: [[`foot${n}`, 1]], color: CY2, glow: () => 0.6, ao: 0 });
    // Khói bóng bay ra sau khuỷu.
    spike([U.x + s * 0.01, L.y + 0.02, L.z - 0.03], [s * 0.015, 0.03, -0.12], 0.022, w(L.y), INK, '#2f6690', 'khuyu');
  }

  // ---------- Đuôi: lông đen bốc thành lửa xanh ----------
  const T = p.joint('tail');
  const [Q1, Q2] = [p.joint('duoi'), p.joint('tip')];
  const tw = (z: number): Weights => { const [a, t] = [smooth(Q1.z + 0.08, Q1.z - 0.05, z), smooth(Q2.z + 0.08, Q2.z - 0.06, z)]; return [['tail', 1 - a], ['duoi', a * (1 - t)], ['tip', a * t]]; };
  const ax = (t: number): V3 => [0, wide(t, T.y, T.y + 0.1) + 0.05 * Math.sin(t * PI * 1.2), T.z + 0.04 - t * 0.72];
  p.tube('long', [0, 0.15, 0.35, 0.55, 0.72, 0.85].map((t, i) => { const q = ax(t); return { p: q, r: [0.035, 0.068, 0.095, 0.088, 0.055, 0.01][i]!, w: tw(q[2]) }; }), { seg: 9, div: 9, front: [0, 1, 0], group: 'duoi', color: (a, v) => mix(fur(0.5 * Math.cos(a) + 0.5 * Math.sin(a * 5 + v * 9)), CY, 0.8 * smooth(0.55, 0.95, v)), glow: (_, v) => 0.6 * smooth(0.55, 0.95, v), shape: (a, v) => 1 + 0.07 * Math.sin(a * 5 + v * 9) });
  const flame = (lo: number, hi: number, r: number, seg: number, div: number, c0: Tone, c1: Tone, dx: number, dy: number, salt: number) => p.grid('lua', seg, div, (u, v) => { const a = u * TAU; const m = ax(wide(v, lo, hi)); const k = r * Math.sin(Math.min(1, v * 1.35 + 0.2) * PI * 0.62) * (1 - v ** 2.2) * (1 + 0.2 * Math.sin(a * 3 + v * 6)) + 0.002; return { p: vec(m[0] + Math.sin(a) * k + dx * v * v, m[1] + Math.cos(a) * k + dy * v * v, m[2]), c: mix(c0, c1, v), w: tw(m[2]), g: 1, uv: [u + salt, 1 - v] }; }, { ao: 0, group: `lua${salt}` });
  flame(0.32, 1.12, 0.125, 8, 9, '#155f94', '#4fd2ff', 0, 0.05, 1);
  flame(0.45, 0.98, 0.06, 5, 5, '#6fdcff', CY2, 0, 0.03, 2);
  for (const s of [1, -1]) flame(0.3, 0.86, 0.055, 5, 5, '#124a78', CY, s * 0.12, 0.09, 3 + s);

  caoClips(p);
  return p;
}

// ---------- Lính Vỏ Ốc ----------
export function buildVoOc(id: string): Sculpt {
  const p = new Sculpt(id);
  const b = { ...HUMAN, hip: 0.7, torso: 0.5, shoulder: 0.28, hipW: 0.13 };
  const f = new Figure(p, b, { fine: true, w: [0.95, 1, 1.2, 1.25, 1.22, 1.15, 1.05, 1, 1, 1.1], d: [1, 1.05, 1.25, 1.35, 1.4, 1.4, 1.35, 1.3, 1.2, 1.2] });
  const [SAND, PINK, UMB, IVORY] = ['#d9b68f', '#c97f6e', '#6d4334', '#f7e8d0'];
  const [SLATE, DEEP, WET] = ['#5a7580', '#1c2b33', '#9fc0c4'];
  const crab = (n: number): Tone => mix(mix(DEEP, SLATE, smooth(-0.7, 0.3, n)), WET, 0.55 * smooth(0.4, 1.1, n));
  const shell = (n: number): Tone => mix(mix(UMB, PINK, smooth(-0.9, -0.1, n)), mix(SAND, IVORY, smooth(0.4, 1.1, n)), smooth(-0.2, 0.5, n));
  // Mình giáp xác: bụng chia đốt, ngực phẳng.
  f.wrap('da-tang', { nu: 14, nv: 10, off: (_, y) => 0.014 * Math.abs(Math.sin(y * 34)) * smooth(1.2, 1.0, y), color: (a, y) => crab(Math.abs(Math.sin(y * 34)) * 1.5 - 0.6 + 0.3 * noise(a * 3, y * 8)), crease: 45 });
  // Yếm vỏ sò xếp ba lớp trước ngực, một mảng sau lưng.
  for (const [a0, y0, y1, w, off] of [[0, 1.0, 1.23, 0.95, 0.03], [0, 0.88, 1.06, 0.8, 0.022], [0, 0.78, 0.94, 0.7, 0.014], [PI, 0.9, 1.24, 1.1, 0.03]] as const) p.grid('vo-so', 10, 3, (u, v) => {
    const t = u * 2 - 1; const y = wide(v, y0 + 0.05 * t * t, y1 - 0.015 * t * t); const a = a0 + t * w * (0.55 + 0.45 * Math.sin((0.25 + v * 0.6) * PI));
    const rib = Math.abs(Math.cos(t * PI * 2.5));
    return { p: f.skin(a, y, (off + 0.022 * rib) * (v === 0 || v === 1 || u === 0 || u === 1 ? 0.35 : 1)), c: shell(rib * 1.4 - 0.7 * (1 - v)), w: f.trunk(y), uv: [t * 0.15, y] };
  }, { flip: true, crease: 45, group: `yem${y0}${a0}` });
  // Váy rong biển: sáu cụm quanh hông, mỗi cụm tự đung đưa.
  const loose = (name: string, from: string, at: V3) => { p.bone(name, from, arr(vec(...at).sub(p.joint(from)))); p.loose.add(name); };
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; loose(`rong${i}`, 'hips', [Math.sin(a) * 0.2, 0.71, Math.cos(a) * 0.17]); }
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; const L = 0.3 + 0.12 * rand(i, 1); const [s, c] = [Math.sin(a), Math.cos(a)]; const q = (v: number) => vec(s * (0.2 + 0.05 * v), 0.73 - v * L, c * (0.17 + 0.05 * v)); p.tube('reu', [0, 0.4, 0.75, 1].map((v, j) => { const o = q(v); const d = [0, 0.75, 1, 1][j]!; const u = (i / 13) * 6; const g = smooth(0.15, 0.85, u % 1); return { p: arr(o), r: [[0.042, 0.05, 0.036, 0.006][j]!, 0.01] as [number, number], w: [['hips', 1 - d], [`rong${Math.floor(u) % 6}`, d * (1 - g)], [`rong${(Math.floor(u) + 1) % 6}`, d * g]] as Weights }; }), { seg: 4, div: 3, front: [s, 0, c], color: (_, v) => mix(i % 3 ? '#2f5a45' : '#7a5a2a', i % 3 ? '#7fb26a' : '#c89a4a', v), group: 'rong' }); }
  p.tube('go', Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return { p: arr(f.skin(a, 0.735, 0.03)), r: 0.018 }; }), { seg: 4, div: 14, w: f.trunk(0.735), front: [0, 1, 0], color: (a, v) => mix('#c8ab78', '#5d4628', 0.5 + 0.5 * Math.sin(v * 110 + a * 2)) });

  // ---------- Đầu: con ốc xoắn khổng lồ, trong miệng ốc là khoảng tối với đôi mắt ----------
  const C = vec(0, f.J['head']!.y + 0.08, 0.02);
  // Trục ốc chếch lên và ra sau; vỏ là ống quấn quanh trục, nhỏ dần về đỉnh.
  const AX = vec(0, 0.86, -0.52).normalize();
  const E1 = vec(1, 0, 0);
  const E2 = AX.clone().cross(E1).normalize();
  const turns = 4.2;
  const sp = (t: number) => { const k = Math.exp(-1.75 * t); const a = -PI * 0.5 + t * turns * TAU; return { c: C.clone().add(vec(0, 0.012, -0.05)).addScaledVector(AX, 0.545 * (1 - k) / (1 - Math.exp(-1.75)) - 0.02).addScaledVector(E1, Math.cos(a) * 0.088 * k).addScaledVector(E2, Math.sin(a) * 0.088 * k), r: 0.126 * k ** 1.12 }; };
  p.tube('vo-so', Array.from({ length: 34 }, (_, i) => { const q = sp(i / 33); return { p: arr(q.c), r: q.r }; }), { seg: 8, div: 42, w: HEAD, front: arr(AX), end: 'round', group: 'oc', crease: 60, color: (a, v) => shell(0.9 * Math.cos(a - 0.4) + 0.35 * Math.sin(v * 190) - 0.1), shape: (a, v) => 1 + 0.05 * Math.sin(v * 190) + 0.12 * bump(a - 0.7, 0.3) });
  // Vành miệng ốc ôm lấy mặt.
  p.tube('vo-so', Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * TAU; return { p: [C.x + Math.sin(t) * 0.128, C.y + 0.005 + Math.cos(t) * 0.128, C.z + 0.098 + 0.02 * Math.cos(t)] as V3, r: [0.03, 0.036] as [number, number] }; }), { seg: 6, div: 16, w: HEAD, front: [0, 0, 1], color: (a) => shell(0.6 + 0.6 * Math.cos(a)), group: 'mieng', shape: (_, v) => 1 + 0.12 * Math.sin(v * 70) });
  p.blob('da-tang', [C.x, C.y, C.z + 0.035], [0.125, 0.125, 0.1], { color: (d) => mix('#060c10', '#1d3038', 0.5 * Math.max(0, -d.z)), w: HEAD, detail: 1, ao: 0 });
  for (const s of [1, -1]) {
    p.blob('da-tang', [C.x + s * 0.048, C.y + 0.012, C.z + 0.127], [0.025, 0.013, 0.012], { color: '#9af4ff', glow: 1, w: HEAD, detail: 1, ao: 0 });
    // Chân cua thò ra dưới miệng ốc như râu.
    const feeler = s > 0 ? 'rauL' : 'rauR';
    loose(feeler, 'head', [C.x + s * 0.045, C.y - 0.09, C.z + 0.08]);
    for (let i = 0; i < 3; i++) p.tube('da-tang', [{ p: [C.x + s * (0.02 + i * 0.03), C.y - 0.09, C.z + 0.08], r: 0.014 }, { p: [C.x + s * (0.035 + i * 0.045), C.y - 0.14, C.z + 0.13 - i * 0.02], r: 0.013 }, { p: [C.x + s * (0.03 + i * 0.04), C.y - 0.21, C.z + 0.1 - i * 0.02], r: 0.002 }], { seg: 4, div: 2, w: [[feeler, 1]], color: (_, v) => mix(crab(0.5), PINK, v) });
    // Gai trên vỏ ốc.
    for (let i = 0; i < 3; i++) { const q = sp(0.1 + i * 0.235 + (s > 0 ? 0 : 0.119)); const d = q.c.clone().sub(C.clone().addScaledVector(AX, q.c.clone().sub(C).dot(AX))).normalize(); p.tube('vo-so', [{ p: arr(q.c.clone().addScaledVector(d, q.r * 0.8)), r: q.r * 0.3 }, { p: arr(q.c.clone().addScaledVector(d, q.r * 1.25).addScaledVector(AX, q.r * 0.25)), r: q.r * 0.18 }, { p: arr(q.c.clone().addScaledVector(d, q.r * 1.6).addScaledVector(AX, q.r * 0.7)), r: 0.002 }], { seg: 4, div: 2, w: HEAD, color: (_, v) => mix(PINK, IVORY, v), group: 'oc' }); }
  }
  f.neck(() => DEEP, 1.3);

  // ---------- Tay chân giáp xác, vai vỏ sò ----------
  const plate: Paint = (a, v) => crab(((v * 4) % 1) * 1.6 - 0.6 + 0.3 * Math.cos(a));
  const step = (_: number, v: number) => 0.92 + 0.16 * ((v * 4 + 0.02) % 1);
  for (const [n, s] of SIDES) {
    const [A, F, H] = [f.J[`arm${n}`]!, f.J[`fore${n}`]!, f.J[`hand${n}`]!];
    p.tube('da-tang', [{ p: [A.x * 0.6, A.y, 0], r: 0.075, w: [['chest', 0.5], [`shoulder${n}`, 0.5]] }, { p: [A.x, A.y - 0.02, 0], r: 0.072, w: f.armW(n, A.y) }, { p: [A.x, A.y - 0.16, 0], r: 0.056, w: f.armW(n, A.y - 0.16) }, { p: [A.x, F.y, 0], r: 0.052, w: f.armW(n, F.y) }, { p: [A.x, F.y - 0.1, 0], r: 0.07, w: f.armW(n, F.y - 0.1) }, { p: [A.x, H.y + 0.01, 0], r: 0.058, w: f.armW(n, H.y) }], { seg: 8, div: 10, color: plate, shape: step, group: `tay${n}`, crease: 40, end: 'round' });
    // Vai: hai vỏ sò úp.
    for (const [k, y] of [[1, 0.03], [0.78, -0.06]] as const) p.grid('vo-so', 10, 4, (u, v) => { const t = u * 2 - 1; const q = v * 1.5; const rib = Math.abs(Math.cos(t * PI * 2.5)); const a = t * 1.9; const r = 0.135 * k * Math.sin(q) * (1 + 0.06 * rib * v); return { p: vec(A.x + s * (Math.cos(a) * r + 0.0), A.y + y + 0.1 * k * Math.cos(q) - (v === 1 ? 0.012 * (1 - rib) : 0), Math.sin(a) * r * 1.05 * s), c: shell(rib * 1.5 - 0.5 + 0.2 * v), w: [[`arm${n}`, 0.7], [`shoulder${n}`, 0.3]], uv: [t * 0.12, q * 0.12] }; }, { group: `vai${n}`, crease: 45 });
    const HW: Weights = [[`hand${n}`, 1]];
    p.blob('da-tang', [H.x, H.y - 0.01, H.z], [0.045, 0.05, 0.055], { color: (d) => crab(d.y), w: HW, detail: 1, group: `ban${n}` });
    for (let i = 0; i < 4; i++) p.tube('da-tang', [0.3, -0.9, -2.1, -3.2].map((t, j) => ({ p: [H.x + s * Math.cos(t) * 0.04, H.y + Math.sin(t) * 0.04, H.z + 0.036 - i * 0.024] as V3, r: j === 3 ? 0.009 : 0.014 })), { seg: 4, div: 3, w: HW, color: (_, v) => crab(1 - v), group: `ban${n}` });
    f.leg('da-tang', n, s, { y1: 0.06, r: [[0.7, 0.095], [0.5, 0.082], [0.37, 0.066], [0.24, 0.075], [0.12, 0.06], [0.06, 0.062]], color: plate, shape: step, seg: 8, div: 10 });
    p.grid('vo-so', 6, 3, (u, v) => { const t = u * 2 - 1; const rib = Math.abs(Math.cos(t * PI * 1.5)); const y = f.J[`shin${n}`]!.y + 0.07 - v * 0.25; const a = t * 1.1 * (1 - 0.45 * v); const r = 0.092 + 0.012 * rib - 0.012 * v; return { p: vec(f.J[`shin${n}`]!.x + Math.sin(a) * r, y, Math.cos(a) * r * 1.08), c: shell(rib * 1.4 - 0.7 * v), w: [[`shin${n}`, 1]], uv: [t * 0.1, y] }; }, { group: `ong${n}`, crease: 45 });
    f.foot(n, s, { mat: 'da-tang', color: (_, v) => crab(((v * 3) % 1) * 1.5 - 0.5), sole: DEEP, k: 1.25 });
  }

  // ---------- Khiên sò điệp và giáo san hô ----------
  const L = f.J['foreL']!;
  // Ở tư thế thủ, cẳng tay trái chĩa thẳng ra trước, nên lúc nghỉ mặt khiên phải úp xuống dưới bàn tay
  // thì khi thủ nó mới dựng đứng che ngực. x ngang, z dọc (dương là cạnh dưới), y là độ phồng ra trước.
  const SH = (x: number, y: number, z: number) => vec(L.x - 0.12 + x, L.y - 0.3 - y, L.z - 0.06 - z);
  const FW: Weights = [['foreL', 1]];
  const scallop = (u: number, v: number, back: number) => { const t = u * 2 - 1; const a = t * 1.32; const n = 6; const rib = Math.abs(Math.cos(t * PI * n * 0.5)); const R = 0.9 * v * (1 - 0.1 * t * t) * (v > 0.97 ? 0.97 + 0.05 * rib : 1); const x = Math.sin(a) * R * 0.62; const z = 0.5 - Math.cos(a) * R; const h = 0.15 * Math.sin(Math.min(1, v * 1.05) * PI * 0.5 + 0.15) * (1 - 0.55 * v * v) * (1 - 0.35 * t * t) + 0.03 * rib * v; return { q: SH(x, back ? h * 0.7 - 0.03 : h, z), rib }; };
  p.grid('vo-so', 24, 6, (u, v) => { const { q, rib } = scallop(u, v, 0); return { p: q, c: shell(rib * 1.7 - 0.5 + 0.35 * Math.sin(v * 9)), w: FW, uv: [u * 0.7, v * 0.12] }; }, { group: 'khien', crease: 40, flip: true });
  p.grid('vo-so', 12, 2, (u, v) => ({ p: scallop(u, v, 1).q, c: mix(IVORY, PINK, 0.3 + 0.5 * v), w: FW, uv: [u * 0.7, v * 0.12] }), { group: 'khien', crease: 60 });
  for (const s of [1, -1]) p.blob('vo-so', arr(SH(s * 0.1, 0.03, 0.5)), [0.09, 0.05, 0.05], { color: shell(0.1), w: FW, detail: 1, group: 'khien' });
  for (const [x, z, r] of [[0.12, -0.05, 0.035], [0.18, 0.02, 0.024], [-0.2, 0.12, 0.03], [0.07, 0.02, 0.02]] as const) { const o = SH(x, 0.15, z); p.tube('da-tang', [{ p: arr(SH(x, 0.1, z)), r }, { p: arr(o), r: r * 0.6 }], { seg: 6, div: 1, w: FW, end: 'flat', color: (_, v) => mix('#cfd6cf', '#223238', smooth(0.9, 1, v)), front: [1, 0, 0] }); }
  const R = f.J['handR']!;
  const HR: Weights = [['handR', 1]];
  p.tube('go', [{ p: [R.x, R.y, R.z - 0.45], r: 0.014 }, { p: [R.x, R.y, R.z + 0.3], r: 0.021 }, { p: [R.x, R.y, R.z + 1.04], r: 0.02 }], { seg: 6, div: 6, w: HR, color: (a, v) => mix('#6d5338', '#3a2a1c', 0.5 + 0.5 * Math.sin(v * 30 + a)), front: [0, 1, 0], start: 'flat', group: 'giao' });
  p.tube('vo-so', [{ p: [R.x, R.y, R.z + 0.98], r: [0.03, 0.03] }, { p: [R.x, R.y, R.z + 1.08], r: [0.075, 0.026] }, { p: [R.x, R.y, R.z + 1.2], r: [0.05, 0.018] }, { p: [R.x, R.y, R.z + 1.345], r: 0.002 }], { seg: 6, div: 7, w: HR, color: (_, v) => mix(PINK, IVORY, smooth(0.2, 0.7, v)), front: [0, 1, 0], group: 'giao', crease: 30 });
  for (const s of [1, -1]) p.tube('vo-so', [{ p: [R.x, R.y, R.z + 1.0], r: 0.018 }, { p: [R.x + s * 0.09, R.y, R.z + 1.0], r: 0.014 }, { p: [R.x + s * 0.12, R.y, R.z + 1.12], r: 0.002 }], { seg: 5, div: 4, w: HR, color: (_, v) => mix(PINK, IVORY, v), front: [0, 1, 0], group: 'giao' });

  const base: Pose = { armL: [-0.95, -0.3, 0], foreL: [-0.6, 0, 0], armR: [-0.2, 0, -0.2], foreR: [-1.0, 0, 0], handR: [0.8, 0, 0], legL: [-0.2, 0, 0], shinL: [0.3, 0, 0], legR: [0.05, 0, 0], shinR: [0.2, 0, 0] };
  vocClips(p, { ...base, $root: [0, -0.02, 0] }, b.hip);
  return p;
}

// ---------- Tượng Đất ----------
export function buildTuongDat(id: string): Sculpt {
  const p = new Sculpt(id);
  const k = 1.5;
  const b = { hip: 0.68, torso: 0.6, neck: 0.02, shoulder: 0.36, arm: 0.36, fore: 0.36, hipW: 0.16 };
  humanBones(p, b, 1, true);
  const J = (n: string) => p.joint(n);
  const [CLAY, CLAY_DARK, CLAY_LIGHT] = ['#a9694a', '#4d2c20', '#dcb08c'];
  const [HOT, HOT2] = ['#ff7a1e', '#ffd98a'];
  const clay = (n: number): Tone => mix(mix(CLAY_DARK, CLAY, smooth(-0.8, 0.1, n)), CLAY_LIGHT, 0.6 * smooth(0.35, 1.1, n));
  // Đất nung già lửa, xám nâu: dùng cho giáp, để tượng không chỉ một màu.
  const ash = (n: number): Tone => mix(mix('#2f2622', '#75665a', smooth(-0.8, 0.1, n)), '#b9b0a0', 0.6 * smooth(0.35, 1.1, n));
  /** Mặt cắt vuông bo góc. */
  const sq = (a: number, q = 5) => 1 / Math.pow(Math.abs(Math.sin(a)) ** q + Math.abs(Math.cos(a)) ** q, 1 / q);
  type Row = [y: number, rx: number, rz: number, cz: number, e: number];
  const block = (o: P3, rows: Row[], w: (y: number) => Weights, seed: number, group: string, seg = 16, q = 5, chip = 0, tint = clay) => {
    p.grid('dat-nung', seg, rows.length + 1, (u, v) => {
      const i = Math.round(v * (rows.length + 1));
      const end = i === 0 || i === rows.length + 1;
      const [y, rx, rz, cz, e] = rows[Math.min(rows.length - 1, Math.max(0, i - 1))]!;
      const a = u * TAU + PI / 4;
      const m = end ? 0 : sq(a, q) * (1 - chip * smooth(0.25, 0.6, noise(Math.sin(a) * 2 + seed, y * 5, Math.cos(a) * 2)));
      return { p: vec(o.x + Math.sin(a) * rx * m, o.y + y, o.z + Math.cos(a) * rz * m + cz), c: tint(e + 0.5 * noise(Math.sin(a) * 3 + seed, y * 6, Math.cos(a) * 3)), w: w(o.y + y), uv: [a * 0.2, y] };
    }, { group, crease: 35, flip: true });
  };
  const O = vec(0, 0, 0);
  const loose = (name: string, from: string, at: V3) => { p.bone(name, from, arr(vec(...at).sub(p.joint(from)))); p.loose.add(name); };
  const trunk = (y: number): Weights => { const s = smooth(0.68, 0.8, y); const c = smooth(0.92, 1.06, y); return [['hips', 1 - s], ['spine', s * (1 - c)], ['chest', s * c]]; };
  // Thân tượng: bệ hông, eo, lồng ngực to nặng như khối đất nện.
  const body: Row[] = [[0.56, 0.19, 0.14, 0, -0.6], [0.6, 0.215, 0.165, 0, 0.2], [0.72, 0.205, 0.155, 0, 0], [0.75, 0.225, 0.175, 0, 0.9], [0.8, 0.225, 0.175, 0, 0.7], [0.82, 0.19, 0.145, 0, -0.5], [0.92, 0.235, 0.175, 0.005, 0], [1.02, 0.29, 0.21, 0.01, 0.1], [1.05, 0.305, 0.225, 0.012, 0.9], [1.2, 0.32, 0.225, 0.008, 0.4], [1.31, 0.3, 0.2, -0.005, 0.7], [1.36, 0.2, 0.15, -0.01, 0.2]];
  block(O, body, trunk, 1, 'than', 24, 4, 0.05);
  const prof = curve(body.map(([y, a, c, d]) => [y, a, c, d]));
  const on = (a: number, y: number, off = 0) => { const [rx, rz, cz] = prof(y) as [number, number, number]; const m = sq(a, 4); return vec(Math.sin(a) * (rx * m + off), y, Math.cos(a) * (rz * m + off) + cz); };
  // Vảy giáp đất nung: hai hàng lá trước bụng và váy giáp.
  const tile = (f: (x: number, y: number, h: number) => { p: P3; w: Weights }, w: number, h: number, th: number, e: number, group: string) => {
    const V = (x: number, y: number, z: number, n: number): Vert => ({ ...f(x * w, y * h, z), c: ash(n), uv: [x * w + e, y * h] });
    const r = [V(-0.5, 0.5, th * 0.4, 0), V(0.5, 0.5, th * 0.4, 0), V(0.5, -0.4, th, 0.8 + e), V(0.32, -0.5, th, 0.9 + e), V(-0.32, -0.5, th, 0.9 + e), V(-0.5, -0.4, th, 0.8 + e)];
    const q = [V(-0.5, 0.5, 0, -0.8), V(0.5, 0.5, 0, -0.8), V(0.5, -0.4, 0, -0.8), V(0.32, -0.5, 0, -0.8), V(-0.32, -0.5, 0, -0.8), V(-0.5, -0.4, 0, -0.8)];
    const out: [Vert, Vert, Vert][] = [[r[0]!, r[5]!, r[4]!], [r[0]!, r[4]!, r[3]!], [r[0]!, r[3]!, r[2]!], [r[0]!, r[2]!, r[1]!]];
    for (let i = 1; i < 6; i++) { const j = (i + 1) % 6; out.push([r[i]!, r[j]!, q[j]!], [r[i]!, q[j]!, q[i]!]); }
    p.faces('dat-nung', out, { crease: 30, group, ao: 0.6 });
  };
  // Mỗi lá giáp váy treo bằng một khớp riêng, lạch cạch theo bước.
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const O2 = on(a, 0.72, 0.012); loose(`la${i}`, 'hips', [O2.x, 0.735, O2.z]); tile((x, y, h) => { const Y = 0.62 + y; const q = on(a + x / 0.21, 0.72, 0.012 + h - 0.12 * y); return { p: vec(q.x, Y, q.z), w: [[`la${i}`, 1]] }; }, 0.155, 0.24, 0.028, 0.3 * (rand(i, 1) - 0.5), 'vay'); }
  // Bia trước ngực: chữ đã bị mài mất, chỉ còn vài nét.
  tile((x, y, h) => ({ p: vec(x, 1.19 + y, on(0, 1.19).z + h), w: CHEST }), 0.25, 0.24, 0.03, 0.1, 'bia');
  for (let i = 0; i < 9; i++) { const [x, y] = [-0.075 + (i % 3) * 0.075, 1.255 - Math.floor(i / 3) * 0.05]; if (i === 4 || i === 6) continue; p.tube('dat-nung', [{ p: [x - 0.02 * rand(i, 2), y, 0.268], r: [0.006, 0.004] }, { p: [x + 0.012, y - 0.004 + 0.02 * (rand(i, 4) - 0.5), 0.268], r: [0.006, 0.004] }], { seg: 4, div: 1, w: CHEST, color: CLAY_DARK, ao: 0, front: [0, 0, 1] }); }

  // ---------- Khe nứt rực lửa ----------
  const crack = (pts: P3[], w: (q: P3) => Weights, r: number, N: (q: P3) => P3) => {
    for (const [m, off, g] of [[1.9, 0.002, 0], [1, 0.005, 1]] as const) p.grid('dat-nung', pts.length - 1, 1, (u, v) => {
      const i = Math.round(u * (pts.length - 1));
      const q = pts[i]!;
      const d = pts[Math.min(pts.length - 1, i + 1)]!.clone().sub(pts[Math.max(0, i - 1)]!).normalize();
      const n = N(q);
      const side = n.clone().cross(d).normalize();
      return { p: q.clone().addScaledVector(n, off).addScaledVector(side, (v * 2 - 1) * r * m * Math.sin((0.12 + 0.76 * u) * PI) * (0.7 + 0.6 * rand(i, 5))), c: g ? mix(HOT, HOT2, Math.sin(u * PI) * 0.8) : '#2a0f07', w: w(q), g };
    }, { ao: 0, crease: 80, flip: true });
  };
  const jag = (list: [number, number][], f: (x: number, y: number) => P3) => list.flatMap(([x, y], i) => { const n = list[i + 1]; return n ? [f(x, y), f((x + n[0]) / 2 + 0.25 * (n[1] - y) * (i % 2 ? 1 : -1), (y + n[1]) / 2)] : [f(x, y)]; });
  const out = (q: P3) => vec(q.x, 0, q.z).normalize();
  const bod = (l: [number, number][], r: number) => crack(jag(l, (x, y) => on(x, y, 0.004)), (q) => trunk(q.y), r, out);
  bod([[0.62, 1.33], [0.7, 1.24], [0.58, 1.14], [0.72, 1.05], [0.5, 0.95], [0.3, 0.86]], 0.014);
  bod([[-0.75, 1.3], [-0.62, 1.2], [-0.78, 1.1], [-0.66, 1.0]], 0.012);
  bod([[-0.66, 1.0], [-0.4, 0.94], [-0.2, 0.84]], 0.01);
  bod([[2.5, 1.32], [2.8, 1.2], [2.6, 1.08], [3.0, 0.95]], 0.016);
  bod([[-2.4, 1.25], [-2.7, 1.12], [-2.5, 0.98]], 0.013);

  // ---------- Đầu: mặt đất nung vuông, mắt rỗng rực lửa, không có miệng ----------
  const C = J('head').add(vec(0, 0.13, 0.03));
  const fy = [-0.14, -0.125, -0.08, -0.04, -0.01, 0.015, 0.03, 0.05, 0.07, 0.085, 0.11, 0.13];
  const fc = (t: number, y: number) => {
    const x = Math.abs(t);
    const r = curve([[-0.14, 0.085], [-0.1, 0.112], [0, 0.125], [0.13, 0.122]])(y)[0]! * sq(t, 4);
    const eye = bump(x - 0.45, 0.2) * bump(y - 0.03, 0.02);
    const brow = bump(x - 0.42, 0.42) * bump(y - 0.078 + 0.03 * (0.45 - x), 0.018);
    const nose = bump(t, 0.15) * smooth(-0.065, -0.045, y) * smooth(0.075, 0.03, y);
    const m = 1 - 0.2 * eye + 0.16 * brow + 0.2 * nose;
    return { q: vec(C.x + Math.sin(t) * r * m, C.y + y, C.z + Math.cos(t) * r * m), eye, e: brow + nose };
  };
  p.grid('dat-nung', 24, fy.length - 1, (u, v) => { const t = (u * 2 - 1) * PI; const y = fy[Math.round(v * (fy.length - 1))]!; const { q, eye, e } = fc(t, y); return { p: q, c: mix(clay(0.15 + e * 0.8 + 0.4 * noise(t * 2, y * 14)), '#1c0a05', eye), w: HEAD, uv: [t * 0.12, y] }; }, { flip: true, crease: 40, group: 'dau' });
  for (const s of [1, -1]) p.grid('dat-nung', 5, 2, (u, v) => { const t = u * 2 - 1; const o = fc(s * (0.45 + t * 0.21), 0.028 + 0.012 * t + (v - 0.5) * 0.03 * (1 - t * t) ** 0.5); return { p: o.q.add(vec(0, 0, 0.006)), c: mix(HOT, HOT2, 1 - Math.abs(t)), w: HEAD, g: 1 }; }, { ao: 0, flip: s > 0 });
  crack([[0.06, 0.12], [0.09, 0.08], [0.055, 0.05]].map(([x, y]) => fc(x! / 0.12, y!).q), () => HEAD, 0.006, out);
  crack([[-0.05, 0.0], [-0.07, -0.05], [-0.04, -0.08], [-0.06, -0.12]].map(([x, y]) => fc(x! / 0.12, y!).q), () => HEAD, 0.007, out);
  // Mũ quan võ: vành dày, chỏm tròn, búi tó.
  block(vec(C.x, C.y, C.z - 0.005), [[0.1, 0.13, 0.13, 0, -0.6], [0.105, 0.158, 0.158, 0, 0.6], [0.14, 0.162, 0.162, 0, 0.9], [0.15, 0.13, 0.13, 0, -0.3], [0.19, 0.115, 0.115, 0, 0.3], [0.2, 0.06, 0.06, 0, -0.4], [0.215, 0.065, 0.065, 0, 0.6], [0.24, 0.045, 0.045, 0, 0.5]], () => HEAD, 4, 'mu', 14, 3, 0, ash);
  for (const [n, s] of SIDES) loose(`tai${n}`, 'head', [C.x + s * 0.13, C.y + 0.1, C.z - 0.03]);
  for (const s of [1, -1]) tile((x, y, h) => ({ p: vec(C.x + s * (0.128 + h), C.y - 0.01 + y, C.z - 0.03 - s * x), w: [[s > 0 ? 'taiL' : 'taiR', 1]] }), 0.13, 0.22, 0.022, 0, 'tai');

  // ---------- Tay khối, nắm đấm lớn như chày ----------
  for (const [n, s] of SIDES) {
    const [A, F, H, K] = [J(`arm${n}`), J(`fore${n}`), J(`hand${n}`), J(`shin${n}`)];
    const aw: Weights = [[`arm${n}`, 1]];
    // Miếng vai có khớp riêng; bắp tay có đầu tròn nằm trong miếng vai, giơ quá đầu cũng không rời nhau.
    p.bone(`vai${n}`, `shoulder${n}`, arr(A.clone().sub(J(`shoulder${n}`))));
    const sw: Weights = [[`vai${n}`, 1]];
    const fw: Weights = [[`fore${n}`, 1]];
    block(vec(A.x + s * 0.02, A.y, 0), [[-0.13, 0.1, 0.11, 0, -0.5], [-0.12, 0.13, 0.14, 0, 0.7], [-0.02, 0.135, 0.148, 0, 0.2], [0.05, 0.12, 0.135, 0, 0.8], [0.1, 0.07, 0.085, 0, 0.4]], () => sw, 7 + s, `vai${n}`, 14, 4, 0.07, ash);
    block(A, [[-0.36, 0.07, 0.07, 0, -0.5], [-0.33, 0.085, 0.085, 0, 0], [-0.1, 0.09, 0.09, 0, 0], [0.03, 0.09, 0.09, 0, -0.3], [0.075, 0.055, 0.055, 0, -0.5]], () => aw, 3, `tay${n}`, 10, 3);
    block(F, [[-0.35, 0.115, 0.115, 0, 0.6], [-0.3, 0.125, 0.125, 0, 0.8], [-0.29, 0.108, 0.108, 0, -0.4], [-0.08, 0.1, 0.1, 0, 0.1], [-0.07, 0.115, 0.115, 0, 0.8], [0.0, 0.11, 0.11, 0, 0.6], [0.02, 0.07, 0.07, 0, -0.4]], () => fw, 5 + s, `ong${n}`, 14, 4, 0.04, ash);
    crack([[0.3, -0.03], [0.6, -0.12], [0.25, -0.18], [0.55, -0.28]].map(([a, y]) => vec(F.x + s * Math.sin(a!) * 0.108 * sq(a!, 4), F.y + y!, Math.cos(a!) * 0.108 * sq(a!, 4) + 0.006)), () => fw, 0.01, () => vec(s * 0.35, 0, 1).normalize());
    const hw: Weights = [[`hand${n}`, 1]];
    block(H, [[-0.17, 0.09, 0.1, 0.01, -0.3], [-0.155, 0.115, 0.13, 0.01, 0.5], [-0.05, 0.122, 0.138, 0.01, 0.2], [0.03, 0.09, 0.1, 0, -0.2]], () => hw, 9 + s, `ban${n}`, 12, 4);
    for (let i = 0; i < 4; i++) p.tube('dat-nung', [{ p: [H.x + s * 0.12, H.y - 0.05, H.z + 0.11 - i * 0.065], r: 0.03 }, { p: [H.x + s * 0.1, H.y - 0.155, H.z + 0.11 - i * 0.065], r: 0.034 }, { p: [H.x + s * 0.0, H.y - 0.175, H.z + 0.11 - i * 0.065], r: 0.028 }], { seg: 5, div: 4, w: hw, color: (_, v) => clay(0.9 - v), start: 'round', end: 'round', front: [0, 0, 1], group: `ban${n}`, crease: 40 });
    // Chân cột, bàn chân tảng.
    const L = J(`leg${n}`);
    const lw = (y: number): Weights => { const t = smooth(K.y + 0.05, K.y - 0.04, y); return [[`leg${n}`, 1 - t], [`shin${n}`, t]]; };
    block(vec(L.x, 0, 0), [[K.y - 0.02, 0.095, 0.095, 0, -0.5], [K.y + 0.03, 0.115, 0.12, 0, 0.2], [L.y - 0.05, 0.12, 0.125, 0, 0], [L.y + 0.03, 0.09, 0.1, 0, -0.3]], lw, 11 + s, `chan${n}`, 12, 4);
    block(vec(L.x, 0, 0), [[0.07, 0.115, 0.12, 0, 0.6], [0.11, 0.122, 0.128, 0, 0.8], [0.12, 0.108, 0.112, 0, -0.4], [K.y - 0.06, 0.115, 0.12, 0, 0.1], [K.y - 0.05, 0.13, 0.135, 0, 0.8], [K.y + 0.02, 0.125, 0.13, 0, 0.7], [K.y + 0.035, 0.08, 0.08, 0, -0.4]], () => [[`shin${n}`, 1]], 13 + s, `ongchan${n}`, 14, 4, 0.05, ash);
    block(vec(L.x + s * 0.008, 0, 0.045), [[0, 0.125, 0.175, 0, -0.6], [0.05, 0.128, 0.18, 0, 0.4], [0.085, 0.11, 0.15, -0.01, 0.8]], () => [[`foot${n}`, 1]], 15 + s, `giay${n}`, 14, 4, 0.05);
    crack([[0.2, 0.25], [0.5, 0.2], [0.2, 0.15], [0.4, 0.09]].map(([a, y]) => vec(L.x + s * Math.sin(a!) * 0.12 * sq(a!, 4), y!, Math.cos(a!) * 0.125 * sq(a!, 4) + 0.006)), () => [[`shin${n}`, 1]], 0.01, () => vec(s * 0.3, 0, 1).normalize());
  }
  // Mảng vai trái vỡ: lõi than hồng lộ ra.
  const A = J('armL');
  p.blob('dat-nung', [A.x + 0.1, A.y + 0.06, 0.075], [0.06, 0.055, 0.075], { color: (d) => mix(HOT, HOT2, 0.5 + 0.5 * noise(d.x * 5, d.y * 5, d.z * 5)), glow: 0.95, w: [['vaiL', 1]], detail: 1, ao: 0, dent: (d) => 1 + 0.15 * noise(d.x * 7, d.y * 7) });

  p.resize(k);
  tuongClips(p, { spine: [0.12, 0, 0], armL: [-0.15, 0, 0.18], armR: [-0.15, 0, -0.18], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] }, b.hip * k);
  return p;
}
