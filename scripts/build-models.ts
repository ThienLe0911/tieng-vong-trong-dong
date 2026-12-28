/** Dựng bộ nhân vật chính thức thành GLB. Chạy: npm run models */
import { mkdirSync, statSync } from 'node:fs';
import { buildAn } from './models/an.ts';
import { buildHangXom, buildLangNam, buildLangNu } from './models/dan-lang.ts';
import { buildHoTinh } from './models/ho-tinh.ts';
import { buildMocTinh } from './models/moc-tinh.ts';
import { buildNgan, buildTram } from './models/tram-ngan.ts';
import { HUMAN, humanBones, humanClips, type Build } from './models/human.ts';
import { buildVoThanh } from './models/vo-thanh.ts';
import { Sculpt } from './models/sculpt.ts';
import { Puppet, ball, box, cone, cyl, keys, ring, sin, type Pose, type V3 } from './models/rig.ts';

const OUT = new URL('../public/models/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SKIN = '#c98f62';
const HAIR = '#1b1512';
const BRONZE = '#a8752f';
const PI = Math.PI;
const PEOPLE = ['idle', 'walk', 'sit', 'knock', 'knock-sit', 'work', 'kneel', 'atk1'];

const done: string[] = [];
/** `npm run models -- an tram` chỉ ghi các model được nêu tên. */
const only = process.argv.slice(2);
async function save(p: Puppet) {
  if (process.env['REPORT'] && p instanceof Sculpt && only.includes(p.name)) console.log(p.report());
  if (only.length && !only.includes(p.name)) return;
  await p.write(`${OUT}${p.name}.glb`);
  done.push(`${p.name} ${p instanceof Sculpt ? `${p.tris} tam giác, ` : ''}${(statSync(`${OUT}${p.name}.glb`).size / 1024).toFixed(0)} KB`);
}


// ---------- Cụ Trầm, Giáp Đồng ----------
async function giap() {
  const p = new Puppet('cu-tram');
  const k = 2.05;
  const b = { hip: 0.8, torso: 0.6, neck: 0.04, shoulder: 0.36, arm: 0.32, fore: 0.34, hipW: 0.15 };
  humanBones(p, b, k);
  const A = '#c0913f';
  const D = '#3f6a60';
  const G = '#f0c264';
  const PAT = '#6fb39c';
  p.add('hips', cyl(0.2, 0.27, 0.22, 9), D, { p: [0, 0, 0], s: k });
  p.add('spine', cyl(0.24, 0.2, 0.34, 9), D, { p: [0, 0.14 * k, 0], s: k });
  p.add('chest', cyl(0.27, 0.27, 0.4, 9), A, { p: [0, 0.12 * k, 0], s: [k * 1.15, k, k * 0.92] });
  // Mảnh trống trên ngực.
  p.add('chest', cyl(0.2, 0.2, 0.05, 14), G, { p: [0, 0.14 * k, 0.25 * k], r: [PI / 2, 0, 0], s: k });
  p.add('chest', cyl(0.06, 0.06, 0.065, 8), '#ffb347', { p: [0, 0.14 * k, 0.255 * k], r: [PI / 2, 0, 0], s: k }, { glow: true });
  p.add('chest', ring(0.13, 0.012, 14), D, { p: [0, 0.14 * k, 0.28 * k], s: k });
  // Mũ trụ.
  p.add('head', cyl(0.12, 0.16, 0.26, 8), A, { p: [0, 0.12 * k, 0], s: k });
  p.add('head', cone(0.14, 0.16, 8), D, { p: [0, 0.32 * k, 0], s: k });
  p.add('head', box(0.02, 0.24, 0.3), PAT, { p: [0, 0.32 * k, -0.02 * k], s: k });
  p.add('head', box(0.2, 0.06, 0.04), '#2a1c10', { p: [0, 0.13 * k, 0.135 * k], s: k });
  for (const x of [1, -1]) p.add('head', box(0.055, 0.025, 0.03), '#ffffff', { p: [0.05 * x * k, 0.13 * k, 0.15 * k], s: k }, { glow: true });
  p.add('head', cone(0.05, 0.16, 5), '#e2dfd7', { p: [0, -0.02 * k, 0.12 * k], r: [PI - 0.3, 0, 0], s: k });
  for (const [n, x] of [['L', 1], ['R', -1]] as const) {
    p.add(`arm${n}`, ball(0.17, 1), G, { p: [0.03 * x * k, 0.03 * k, 0], s: [k, k * 0.85, k] });
    p.add(`arm${n}`, cone(0.05, 0.16, 5), PAT, { p: [0.09 * x * k, 0.16 * k, 0], r: [0, 0, -0.5 * x], s: k });
    p.add(`arm${n}`, cyl(0.09, 0.08, b.arm, 7), D, { p: [0, -b.arm * 0.5 * k, 0], s: k });
    p.add(`fore${n}`, cyl(0.1, 0.13, b.fore * 0.9, 8), A, { p: [0, -b.fore * 0.5 * k, 0], s: k });
    p.add(`hand${n}`, ball(0.1, 0), D, { p: [0, -0.02 * k, 0], s: k });
    p.add(`leg${n}`, cyl(0.12, 0.1, b.hip * 0.5, 8), D, { p: [0, -b.hip * 0.24 * k, 0], s: k });
    p.add(`hips`, box(0.17, 0.28, 0.05), A, { p: [0.12 * x * k, -0.12 * k, 0.2 * k], r: [-0.12, 0.2 * x, 0], s: k });
    p.add(`shin${n}`, cyl(0.11, 0.14, b.hip * 0.46, 8), A, { p: [0, -b.hip * 0.22 * k, 0], s: k });
    p.add(`shin${n}`, box(0.2, 0.1, 0.34), D, { p: [0, (-b.hip * 0.52 + 0.05) * k, 0.06 * k], s: k });
  }
  // Búa là một chiếc trống đồng gắn cán.
  p.add('handR', cyl(0.035, 0.035, 1.1, 6), '#3d2a18', { p: [0, 0, 0.25 * k], r: [PI / 2, 0, 0], s: k });
  p.add('handR', cyl(0.17, 0.21, 0.36, 10), A, { p: [0, 0, 0.78 * k], r: [0, 0, 0], s: k });
  p.add('handR', cyl(0.215, 0.215, 0.04, 10), G, { p: [0, 0.18 * k, 0.78 * k], s: k });
  p.add('handR', cyl(0.225, 0.225, 0.04, 10), G, { p: [0, -0.18 * k, 0.78 * k], s: k });
  humanClips(p, { base: { spine: [0.12, 0, 0], armL: [-0.2, 0, 0.22], armR: [-0.35, 0, -0.22], foreL: [-0.5, 0, 0], foreR: [-0.35, 0, 0], handR: [1.25, 0, 0], legL: [-0.12, 0, 0.06], shinL: [0.2, 0, 0], legR: [-0.12, 0, -0.06], shinR: [0.2, 0, 0], $root: [0, -0.015, 0] }, stride: 0.45, breath: 0.04 },
    ['idle', 'run', 'atk1', 'atk2', 'atk3', 'knock', 'hit', 'phase', 'kneel', 'stun', 'die'], b.hip * k);
  // Khi đi thì nhấc búa lên, không kéo lê dưới đất.
  const run = p.clips.find((c) => c.name === 'run')!;
  const stride = run.pose;
  run.pose = (t) => {
    const q = stride(t);
    const [x, y, z] = q['foreR']!;
    return { ...q, foreR: [x - 0.5, y, z] };
  };
  // Búa nện và quật đều là đòn bổ xuống.
  const slam = p.clips.find((c) => c.name === 'atk3')!;
  for (const n of ['atk1', 'atk2']) p.clips.find((c) => c.name === n)!.pose = slam.pose;
  await save(p);
}

// ---------- Quái dạng người ----------
async function maRe() {
  const p = new Puppet('ma-re');
  const b = { hip: 0.6, torso: 0.56, neck: 0.06, shoulder: 0.25, arm: 0.4, fore: 0.42, hipW: 0.12 };
  humanBones(p, b);
  const R = '#6b4d33';
  const D = '#432f20';
  p.add('hips', cyl(0.15, 0.17, 0.2, 6), R, { p: [0, 0.03, 0] });
  p.add('spine', cyl(0.19, 0.14, 0.32, 6), R, { p: [0, 0.14, 0] });
  p.add('chest', cyl(0.2, 0.2, 0.3, 6), D, { p: [0, 0.13, -0.01] });
  p.add('chest', ball(0.16, 0), '#6f8f45', { p: [0, 0.27, -0.08], s: [1.3, 0.6, 1] }, { vary: 0.09 });
  p.add('head', cyl(0.1, 0.13, 0.24, 6), R, { p: [0, 0.08, 0.03] });
  for (const x of [1, -1]) {
    p.add('head', ball(0.03, 0), '#c9ff7a', { p: [0.052 * x, 0.1, 0.135] }, { glow: true });
    p.add('head', cyl(0.008, 0.03, 0.3, 4), D, { p: [0.08 * x, 0.28, -0.02], r: [-0.2, 0, -0.5 * x] });
    p.add('head', cyl(0.006, 0.02, 0.18, 4), D, { p: [0.18 * x, 0.36, -0.03], r: [0, 0, 0.5 * x] });
  }
  p.add('head', box(0.1, 0.03, 0.03), '#1c130d', { p: [0, 0.015, 0.13] });
  for (const [n, x] of [['L', 1], ['R', -1]] as const) {
    p.add(`arm${n}`, cyl(0.07, 0.05, b.arm, 5), R, { p: [0, -b.arm / 2, 0] });
    p.add(`fore${n}`, cyl(0.05, 0.075, b.fore, 5), R, { p: [0, -b.fore / 2, 0] });
    for (const a of [-0.45, 0, 0.45]) p.add(`hand${n}`, cone(0.03, 0.26, 4), D, { p: [a * 0.12, -0.1, 0.02], r: [PI - 0.25, 0, a] });
    p.add(`leg${n}`, cyl(0.08, 0.06, b.hip * 0.5, 5), R, { p: [0, -b.hip * 0.24, 0] });
    p.add(`shin${n}`, cyl(0.06, 0.09, b.hip * 0.48, 5), D, { p: [0, -b.hip * 0.24, 0] });
    for (const a of [-0.8, 0.1, 1]) p.add(`shin${n}`, cone(0.035, 0.2, 4), D, { p: [Math.sin(a) * 0.1, -b.hip * 0.48, Math.cos(a) * 0.1], r: [PI / 2, 0, -a * x] });
  }
  humanClips(p, { base: { spine: [0.35, 0, 0], head: [-0.25, 0, 0], armL: [-0.5, 0, 0.2], armR: [-0.5, 0, -0.2], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0] }, stride: 0.45, breath: 0.07 }, ['idle', 'run', 'attack', 'hit', 'spawn'], b.hip);
  await save(p);
}
async function voOc() {
  const p = new Puppet('linh-vo-oc');
  const b = { ...HUMAN, hip: 0.7, torso: 0.5, shoulder: 0.28, hipW: 0.13 };
  humanBones(p, b);
  const S = '#7d8a93';
  const D = '#48545d';
  const SHELL = '#c9a98a';
  p.add('hips', cyl(0.18, 0.2, 0.2, 7), D, { p: [0, 0.02, 0] });
  p.add('spine', cyl(0.2, 0.17, 0.3, 7), S, { p: [0, 0.13, 0] });
  p.add('chest', cyl(0.22, 0.23, 0.28, 7), S, { p: [0, 0.12, 0] });
  // Mũ ốc xoắn.
  for (let i = 0; i < 5; i++) p.add('head', ball(0.17 - i * 0.03, 0), i % 2 ? '#a98468' : SHELL, { p: [Math.sin(i * 1.4) * 0.04, 0.12 + i * 0.105, -0.03 - i * 0.03], s: [1, 0.72, 1] });
  p.add('head', box(0.2, 0.09, 0.06), '#12181c', { p: [0, 0.08, 0.13] });
  for (const x of [1, -1]) p.add('head', ball(0.022, 0), '#8ff0ff', { p: [0.05 * x, 0.085, 0.165] }, { glow: true });
  for (const [n, x] of [['L', 1], ['R', -1]] as const) {
    p.add(`arm${n}`, ball(0.12, 0), SHELL, { p: [0.03 * x, 0.02, 0], s: [1.1, 0.8, 1.1] });
    p.add(`arm${n}`, cyl(0.06, 0.055, b.arm, 6), D, { p: [0, -b.arm / 2, 0] });
    p.add(`fore${n}`, cyl(0.06, 0.07, b.fore, 6), S, { p: [0, -b.fore / 2, 0] });
    p.add(`leg${n}`, cyl(0.09, 0.07, b.hip * 0.5, 6), D, { p: [0, -b.hip * 0.24, 0] });
    p.add(`shin${n}`, cyl(0.075, 0.09, b.hip * 0.48, 6), S, { p: [0, -b.hip * 0.24, 0] });
    p.add(`shin${n}`, box(0.14, 0.08, 0.24), D, { p: [0, -b.hip * 0.48, 0.04] });
  }
  // Khiên vỏ sò trước ngực, giáo đá.
  p.add('foreL', ball(0.44, 1), SHELL, { p: [-0.1, -0.24, 0.17], r: [1.2, 0, 0], s: [1, 0.24, 1.2] });
  for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) p.add('foreL', box(0.035, 0.05, 0.86), '#a98468', { p: [-0.1 + a * 0.55, -0.3, 0.27], r: [1.2, 0, 0], s: [1, 1, 1 - Math.abs(a) * 0.5] });
  p.add('handR', cyl(0.022, 0.022, 1.5, 5), '#5a4632', { p: [0, 0, 0.3], r: [PI / 2, 0, 0] });
  p.add('handR', cone(0.07, 0.3, 5), '#dfe7ea', { p: [0, 0, 1.18], r: [PI / 2, 0, 0] });
  humanClips(p, { base: { armL: [-0.95, -0.3, 0], foreL: [-0.6, 0, 0], armR: [-0.2, 0, -0.2], foreR: [-1.0, 0, 0], handR: [0.8, 0, 0], legL: [-0.2, 0, 0], shinL: [0.3, 0, 0], legR: [0.05, 0, 0], shinR: [0.2, 0, 0], $root: [0, -0.02, 0] }, stride: 0.55 }, ['idle', 'run', 'hit', 'spawn'], b.hip);
  // Đâm giáo sau khiên.
  const base: Pose = { armL: [-0.95, -0.3, 0], foreL: [-0.6, 0, 0], armR: [-0.2, 0, -0.2], foreR: [-1.0, 0, 0], handR: [0.8, 0, 0], legL: [-0.2, 0, 0], shinL: [0.3, 0, 0], legR: [0.05, 0, 0], shinR: [0.2, 0, 0] };
  p.clip('attack', 0.95, keys(base, [[0, {}], [0.45, { chest: [0, -0.6, 0], armR: [0.7, 0, -0.2], foreR: [-1.7, 0, 0], handR: [0.9, 0, 0] }], [0.65, { chest: [0.1, 0.5, 0], spine: [0.2, 0, 0], armR: [-1.35, 0, 0], foreR: [-0.15, 0, 0], handR: [1.45, 0, 0], legL: [-0.6, 0, 0], shinL: [0.6, 0, 0], $root: [0, -0.06, 0.1] }], [0.8, { chest: [0.1, 0.5, 0], armR: [-1.3, 0, 0], foreR: [-0.15, 0, 0], handR: [1.4, 0, 0] }], [1, {}]]));
  await save(p);
}
async function tuongDat() {
  const p = new Puppet('tuong-dat');
  const k = 1.5;
  const b = { hip: 0.68, torso: 0.6, neck: 0.02, shoulder: 0.36, arm: 0.36, fore: 0.36, hipW: 0.16 };
  humanBones(p, b, k);
  const C = '#a5623c';
  const D = '#7a452a';
  const HOT = '#ff8a30';
  p.add('hips', box(0.42, 0.24, 0.3), D, { p: [0, 0.02 * k, 0], s: k });
  p.add('spine', box(0.46, 0.34, 0.32), C, { p: [0, 0.15 * k, 0], s: k });
  p.add('chest', box(0.62, 0.4, 0.4), C, { p: [0, 0.14 * k, 0], s: k });
  p.add('chest', box(0.03, 0.3, 0.02), HOT, { p: [0.08 * k, 0.14 * k, 0.205 * k], r: [0, 0, 0.5], s: k }, { glow: true });
  p.add('chest', box(0.03, 0.18, 0.02), HOT, { p: [-0.02 * k, 0.05 * k, 0.205 * k], r: [0, 0, -0.7], s: k }, { glow: true });
  p.add('spine', box(0.03, 0.2, 0.02), HOT, { p: [-0.1 * k, 0.15 * k, 0.165 * k], r: [0, 0, 0.3], s: k }, { glow: true });
  p.add('head', box(0.25, 0.25, 0.25), C, { p: [0, 0.12 * k, 0.03 * k], s: k });
  p.add('head', box(0.29, 0.07, 0.29), D, { p: [0, 0.25 * k, 0.03 * k], s: k });
  p.add('head', cyl(0.05, 0.07, 0.1, 6), D, { p: [0, 0.32 * k, 0.02 * k], s: k });
  for (const x of [1, -1]) p.add('head', box(0.06, 0.028, 0.02), HOT, { p: [0.06 * x * k, 0.14 * k, 0.16 * k], s: k }, { glow: true });
  for (const n of ['L', 'R']) {
    p.add(`arm${n}`, box(0.2, 0.2, 0.24), D, { s: k });
    p.add(`arm${n}`, cyl(0.09, 0.1, b.arm, 6), C, { p: [0, -b.arm * 0.5 * k, 0], s: k });
    p.add(`fore${n}`, box(0.2, b.fore, 0.2), C, { p: [0, -b.fore * 0.5 * k, 0], s: k });
    p.add(`hand${n}`, box(0.24, 0.2, 0.25), D, { p: [0, -0.06 * k, 0.01 * k], s: k });
    p.add(`leg${n}`, cyl(0.12, 0.12, b.hip * 0.5, 6), C, { p: [0, -b.hip * 0.24 * k, 0], s: k });
    p.add(`shin${n}`, box(0.23, b.hip * 0.48, 0.25), D, { p: [0, -b.hip * 0.26 * k, 0.01 * k], s: k });
  }
  humanClips(p, { base: { spine: [0.12, 0, 0], armL: [-0.15, 0, 0.18], armR: [-0.15, 0, -0.18], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] }, stride: 0.4, breath: 0.03 }, ['idle', 'run', 'atk3', 'hit', 'spawn'], b.hip * k);
  // Nện hai tay xuống đất.
  p.clips.find((c) => c.name === 'atk3')!.name = 'attack';
  await save(p);
}

// ---------- Bóng Cáo ----------
async function bongCao() {
  const p = new Puppet('bong-cao');
  const F = '#2f4a66';
  const D = '#1c2c40';
  const GL = '#58d4ff';
  p.bone('hips', null, [0, 0.56, -0.32]);
  p.bone('chest', 'hips', [0, 0.03, 0.5]);
  p.bone('head', 'chest', [0, 0.17, 0.2]);
  p.bone('tail', 'hips', [0, 0.06, -0.14]);
  p.bone('tip', 'tail', [0, 0.05, -0.36]);
  for (const [n, par, x, z] of [['FL', 'chest', 0.11, 0.06], ['FR', 'chest', -0.11, 0.06], ['BL', 'hips', 0.11, -0.02], ['BR', 'hips', -0.11, -0.02]] as const) {
    p.bone(`u${n}`, par, [x, -0.05, z]);
    p.bone(`l${n}`, `u${n}`, [0, -0.25, 0]);
    p.add(`u${n}`, cyl(0.065, 0.042, 0.28, 5), F, { p: [0, -0.12, 0] });
    p.add(`l${n}`, cyl(0.038, 0.028, 0.26, 5), D, { p: [0, -0.13, 0] });
    p.add(`l${n}`, box(0.06, 0.04, 0.1), D, { p: [0, -0.255, 0.02] });
  }
  p.add('hips', cyl(0.15, 0.13, 0.52, 7), F, { p: [0, 0.02, 0.22], r: [PI / 2, 0, 0] });
  p.add('chest', ball(0.18, 1), F, { p: [0, 0, 0.02], s: [0.95, 1, 1.15] });
  p.add('chest', cone(0.12, 0.26, 6), '#8fb6cf', { p: [0, -0.02, 0.17], r: [2.3, 0, 0] });
  p.add('head', ball(0.125, 1), F, { p: [0, 0.05, 0.05] });
  p.add('head', cone(0.07, 0.22, 6), D, { p: [0, 0.01, 0.2], r: [PI / 2 + 0.1, 0, 0] });
  for (const x of [1, -1]) {
    p.add('head', cone(0.05, 0.16, 4), D, { p: [0.075 * x, 0.19, 0.02], r: [-0.1, 0, -0.2 * x] });
    p.add('head', box(0.04, 0.018, 0.02), GL, { p: [0.055 * x, 0.08, 0.158], r: [0, 0.3 * x, 0.3 * x] }, { glow: true });
  }
  p.add('tail', cyl(0.12, 0.05, 0.38, 6), F, { p: [0, 0.03, -0.18], r: [-PI / 2 - 0.1, 0, 0] });
  p.add('tip', cone(0.12, 0.34, 6), GL, { p: [0, 0.02, -0.13], r: [-PI / 2 - 0.1, 0, 0] }, { glow: true });
  const leg = (f: number, b: number, kf = 0, kb = 0): Pose => ({ uFL: [f, 0, 0], uFR: [f, 0, 0], uBL: [b, 0, 0], uBR: [b, 0, 0], lFL: [kf, 0, 0], lFR: [kf, 0, 0], lBL: [kb, 0, 0], lBR: [kb, 0, 0] });
  p.clip('idle', 1.8, (t) => ({ chest: [0.03 * sin(t), 0, 0], head: [-0.05 * sin(t), 0.15 * sin(t, 1, 0.2), 0], tail: [0.3, 0.35 * sin(t), 0], tip: [0.2, 0.3 * sin(t, 1, -0.15), 0], $root: [0, 0.008 * sin(t), 0] }));
  // Phi sát đất: lúc cả bốn chân rời đất cũng không cao quá 18 cm.
  p.clip('run', 0.42, (t) => {
    const s = sin(t);
    return { ...leg(-0.85 * s, 0.85 * sin(t, 1, 0.1), 0.6 + 0.5 * sin(t, 1, 0.25), -0.5 + 0.4 * sin(t, 1, 0.35)), hips: [0.16 * s, 0, 0], chest: [-0.25 * s, 0, 0], head: [0.1 * s, 0, 0], tail: [0.15 + 0.2 * s, 0, 0], tip: [0.2 * sin(t, 1, -0.2), 0, 0], $root: [0, 0.04 * sin(t, 1, 0.1) - 0.01 - 0.05 * Math.max(0, sin(t, 1, -0.45)) ** 4, 0] };
  });
  p.clip('attack', 0.77, keys({ tail: [0.3, 0, 0] }, [[0, {}], [0.32, { ...leg(-0.5, -0.9, 0.9, 1.1), hips: [0.12, 0, 0], head: [-0.2, 0, 0], tail: [0.8, 0, 0], $root: [0, -0.16, -0.1] }], [0.55, { ...leg(-1.4, 0.9, 0.2, -0.2), hips: [-0.25, 0, 0], head: [-0.3, 0, 0], $root: [0, 0.18, 0.1] }], [0.75, { ...leg(-0.4, 0.2, 0.4), head: [0.4, 0, 0] }], [1, {}]]));
  p.clip('hit', 0.3, keys({}, [[0, {}], [0.35, { hips: [-0.25, 0.3, 0], head: [-0.4, 0.4, 0], tail: [-0.4, 0, 0] }], [1, {}]]));
  p.clip('spawn', 0.8, keys({}, [[0, { ...leg(-1.2, -1.2, 1.8, 1.6), head: [0.6, 0, 0], $root: [0, -0.36, 0] }], [0.8, { head: [-0.5, 0, 0] }], [1, {}]]));
  await save(p);
}

// ---------- Không xương: chuyển động bằng code trong game ----------
async function dom() {
  const p = new Puppet('dom');
  p.bone('root', null, [0, 0, 0]);
  const G = '#c08a38';
  const D = '#7d5424';
  p.add('root', ball(0.13, 1), G, { p: [0, 0, 0], s: [0.85, 0.85, 1.55] });
  p.add('root', cyl(0.035, 0.07, 0.2, 6), G, { p: [0, 0.1, 0.2], r: [0.7, 0, 0] });
  p.add('root', ball(0.062, 1), G, { p: [0, 0.18, 0.28] });
  p.add('root', cone(0.026, 0.3, 5), D, { p: [0, 0.175, 0.46], r: [PI / 2 + 0.06, 0, 0] });
  for (const a of [0, 0.35, 0.7]) p.add('root', box(0.012, 0.15, 0.03), '#e3b45c', { p: [0, 0.26 - a * 0.06, 0.24 - a * 0.13], r: [-0.7 - a, 0, 0] });
  for (const x of [1, -1]) p.add('root', ball(0.014, 0), '#8ffcff', { p: [0.052 * x, 0.195, 0.305] }, { glow: true });
  for (const [x, l] of [[-0.05, 0.42], [0, 0.5], [0.05, 0.42]] as const) p.add('root', box(0.045, 0.012, l), D, { p: [x * 1.4, 0.01, -0.34], r: [0.12, -x * 3, 0] });
  // Cánh trái (x dương) lành, cánh phải sứt.
  const feathers: [number, number, number][] = [[0.16, 0.34, 0.02], [0.27, 0.32, 0], [0.38, 0.27, -0.03], [0.48, 0.2, -0.06]];
  for (const x of [1, -1]) for (const [i, [fx, len, z]] of feathers.entries()) {
    if (x < 0 && i > 1) continue;
    p.add('root', box(0.115, 0.016, len), i % 2 ? D : G, { p: [fx * x, 0.05, z - 0.03], r: [0, -0.12 * i * x, 0] });
    p.add('root', box(0.02, 0.02, len * 0.7), '#66e6e0', { p: [fx * x, 0.052, z - 0.03], r: [0, -0.12 * i * x, 0] }, { glow: true });
  }
  p.add('root', box(0.07, 0.016, 0.1), D, { p: [-0.36, 0.05, 0.02], r: [0, 0.5, 0] });
  await save(p);
}
async function namCam() {
  const p = new Puppet('nam-cam');
  p.bone('root', null, [0, 0, 0]);
  p.add('root', cyl(0.17, 0.24, 0.45, 8), '#d8cdb8', { p: [0, 0.22, 0] });
  p.add('root', ball(0.46, 1), '#7b4a86', { p: [0, 0.56, 0], s: [1, 0.66, 1] }, { vary: 0.07 });
  p.add('root', cyl(0.44, 0.3, 0.1, 10), '#b99cc0', { p: [0, 0.46, 0] });
  for (const [a, y, r] of [[0.5, 0.74, 0.08], [2.2, 0.7, 0.1], [3.9, 0.74, 0.07], [5.2, 0.66, 0.09], [1.4, 0.84, 0.05]] as const) p.add('root', ball(r, 0), '#b8ff9a', { p: [Math.sin(a) * 0.32 * (1.3 - (y - 0.6)), y, Math.cos(a) * 0.32 * (1.3 - (y - 0.6))] }, { glow: true });
  for (const x of [1, -1]) {
    p.add('root', ball(0.036, 0), '#1a1118', { p: [0.075 * x, 0.3, 0.185] });
    p.add('root', cyl(0.07, 0.09, 0.09, 6), '#b8ab93', { p: [0.1 * x, 0.04, 0.1] });
  }
  // Miệng bị khâu kín.
  p.add('root', box(0.12, 0.012, 0.02), '#4a3040', { p: [0, 0.2, 0.21] });
  for (const x of [-0.04, 0, 0.04]) p.add('root', box(0.01, 0.045, 0.024), '#4a3040', { p: [x, 0.2, 0.21] });
  await save(p);
}
async function nguTinh() {
  const p = new Puppet('ngu-tinh');
  p.bone('root', null, [0, 0, 0]);
  const S = '#4d5a63';
  const D = '#2f3a42';
  const B = '#8fa0a3';
  // Thân nằm dọc trục z, đầu hướng +z, gốc toạ độ ở mặt nước dưới đầu.
  const seg: [number, number, number][] = [[1.6, 1.7, 0.9], [0.4, 2.1, 0.8], [-1.0, 2.2, 0.6], [-2.6, 1.9, 0.3], [-4.0, 1.4, 0], [-5.2, 0.9, -0.3]];
  for (const [z, r, y] of seg) p.add('root', ball(r, 1), S, { p: [0, y, z], s: [1, 0.95, 0.95] }, { vary: 0.07 });
  for (const [z, r, y] of seg.slice(0, 5)) p.add('root', ball(r * 0.92, 1), B, { p: [0, y - r * 0.28, z + 0.1], s: [0.95, 0.85, 0.95] });
  // Vảy đá.
  for (let i = 0; i < 34; i++) {
    const s = seg[1 + (i % 4)]!;
    const a = -1.35 + ((i * 0.618) % 1) * 2.7;
    p.add('root', box(0.75, 0.16, 0.85), i % 3 ? D : '#5f6d74', { p: [Math.sin(a) * s[1] * 0.97, s[2] + Math.cos(a) * s[1] * 0.93, s[0] + ((i * 0.37) % 1) - 0.5], r: [-0.25, 0, -a] });
  }
  // Hàm trên, hàm dưới, răng.
  p.add('root', box(2.3, 0.75, 2.0), S, { p: [0, 1.25, 2.7], r: [0.12, 0, 0] });
  p.add('root', box(2.0, 0.45, 2.1), D, { p: [0, 0.0, 2.6], r: [0.28, 0, 0] });
  p.add('root', box(1.9, 0.5, 1.5), '#6e2a2a', { p: [0, 0.55, 2.4], r: [0.2, 0, 0] });
  for (const x of [-0.95, -0.55, -0.18, 0.18, 0.55, 0.95]) {
    p.add('root', cone(0.14, 0.5, 5), '#e8e3d2', { p: [x, 0.68, 3.5 - Math.abs(x) * 0.35], r: [PI, 0, 0] });
    p.add('root', cone(0.12, 0.42, 5), '#e8e3d2', { p: [x, 0.08, 3.45 - Math.abs(x) * 0.35] });
  }
  for (const x of [1, -1]) {
    p.add('root', ball(0.3, 1), '#ffe27a', { p: [1.12 * x, 1.75, 2.35] }, { glow: true });
    p.add('root', ball(0.13, 0), '#141414', { p: [1.3 * x, 1.8, 2.5] });
    p.add('root', box(0.5, 0.2, 0.9), D, { p: [1.1 * x, 2.05, 2.25], r: [0.2, 0, -0.35 * x] });
    // Râu và vây.
    p.add('root', cyl(0.03, 0.1, 2.2, 5), B, { p: [1.5 * x, 0.6, 3.1], r: [1.0, 0, -0.9 * x] });
    p.add('root', box(0.14, 1.5, 1.9), D, { p: [2.35 * x, 0.35, -0.6], r: [0.5, 0, -1.0 * x] });
  }
  for (const [z, h] of [[0.8, 1.0], [-0.3, 1.5], [-1.5, 1.7], [-2.7, 1.4], [-3.8, 1.0]] as const) p.add('root', cone(0.42, h, 4), D, { p: [0, 2.7 + (z > -2 ? 0.2 : -0.5), z], r: [-0.5, 0, 0], s: [0.4, 1, 1.3] });
  p.add('root', box(0.16, 2.6, 1.3), D, { p: [0, 0.2, -6.3], r: [0.3, 0, 0] });
  // Mảnh trống trên trán.
  p.add('root', cyl(0.5, 0.5, 0.12, 7), BRONZE, { p: [0, 2.35, 2.1], r: [0.5, 0, 0.2] });
  p.add('root', cyl(0.18, 0.18, 0.14, 7), '#ffb347', { p: [0, 2.37, 2.11], r: [0.5, 0, 0.2] }, { glow: true });
  await save(p);
}
async function manCam() {
  const p = new Puppet('man-cam');
  p.bone('root', null, [0, 0, 0]);
  const W = '#a9bccb';
  const M = '#8398aa';
  const S = '#5d7185';
  // Thân là những lớp màn sương buông xuống, loe dần ra chân.
  for (const [y, rt, rb, h, c] of [[1.0, 1.9, 3.1, 2.2, S], [2.4, 1.6, 2.4, 2.0, M], [3.9, 1.25, 1.85, 2.0, W], [5.2, 0.75, 1.5, 1.3, M]] as const) p.add('root', cyl(rt, rb, h, 11), c, { p: [0, y, 0], r: [0, y * 0.7, 0], s: [1, 1, 0.82] }, { vary: 0.04 });
  // Những dải màn rách quanh thân.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    const l = 2.6 + ((i * 0.618) % 1) * 2.4;
    p.add('root', box(0.7, l, 0.08), i % 2 ? W : M, { p: [Math.sin(a) * 2.5, l / 2 - 0.1, Math.cos(a) * 2.1], r: [Math.cos(a) * -0.24, a, Math.sin(a) * 0.05] }, { vary: 0.04 });
  }
  // Mũ trùm rỗng: bên trong tối, chỉ có hai đốm mắt.
  p.add('root', ball(1.15, 1), W, { p: [0, 6.3, -0.15], s: [0.95, 1.2, 1] }, { vary: 0.04 });
  // Vành trống vỡ bằng sương sau đầu.
  p.add('root', ring(2.1, 0.2, 14, PI * 1.25), S, { p: [0, 6.3, -0.9], r: [0, 0, -0.35] });
  p.add('root', ring(1.6, 0.1, 12, PI * 0.8), W, { p: [0, 6.3, -0.85], r: [0, 0, 0.7] });
  for (let i = 0; i < 9; i++) p.add('root', cone(0.14, 0.75, 4), M, { p: [Math.sin(i * 0.48 - 1.9) * 2.35, 6.3 + Math.cos(i * 0.48 - 1.9) * 2.35, -0.9], r: [0, 0, -(i * 0.48 - 1.9)] });
  p.add('root', ball(0.82, 1), '#1d2630', { p: [0, 6.15, 0.42], s: [0.85, 1.15, 0.75] }, { vary: 0.01 });
  for (const x of [1, -1]) {
    p.add('root', ball(0.13, 1), '#ffffff', { p: [0.27 * x, 6.3, 0.98], s: [1.5, 0.55, 0.5] }, { glow: true });
    // Tay dài buông tới đất, ngón nhọn.
    p.add('root', cyl(0.5, 0.36, 2.4, 7), M, { p: [1.95 * x, 4.3, 0.35], r: [-0.3, 0, 0.75 * x] });
    p.add('root', cyl(0.36, 0.62, 2.9, 7), W, { p: [2.95 * x, 2.35, 1.2], r: [-0.5, 0, 0.12 * x] });
    for (const a of [-0.45, -0.15, 0.15, 0.45]) p.add('root', cone(0.12, 1.3, 5), S, { p: [(3.05 + a * 0.9) * x, 0.75, 2.1], r: [PI - 0.7, 0, a * 0.5 * x] });
  }
  await save(p);
}
async function hinhNom() {
  const p = new Puppet('hinh-nom');
  p.bone('root', null, [0, 0, 0]);
  const R = '#d1a95a';
  p.add('root', cyl(0.05, 0.06, 1.2, 6), '#6b4a2c', { p: [0, 0.6, 0] });
  p.add('root', cyl(0.24, 0.3, 0.72, 8), R, { p: [0, 1.0, 0] }, { vary: 0.09 });
  p.add('root', cyl(0.09, 0.09, 1.25, 6), R, { p: [0, 1.2, 0], r: [0, 0, PI / 2] }, { vary: 0.09 });
  p.add('root', ball(0.19, 1), '#dcb96c', { p: [0, 1.56, 0] }, { vary: 0.08 });
  p.add('root', cone(0.36, 0.22, 10), '#b98f45', { p: [0, 1.76, 0] });
  p.add('root', cyl(0.255, 0.27, 0.07, 8), '#a3412c', { p: [0, 0.86, 0] });
  for (const x of [1, -1]) p.add('root', cone(0.12, 0.24, 6), R, { p: [0.68 * x, 1.2, 0], r: [0, 0, (PI / 2) * x] }, { vary: 0.09 });
  p.add('root', cone(0.33, 0.3, 8), R, { p: [0, 0.55, 0] }, { vary: 0.09 });
  await save(p);
}

await save(buildAn('an'));
await save(buildTram('tram'));
await save(buildHangXom('hang-xom'));
await save(buildLangNu('lang-nu'));
await save(buildLangNam('lang-nam'));
await save(buildVoThanh('vo-thanh'));
await save(buildNgan('ngan'));
await save(buildHoTinh('ho-tinh'));
await save(buildMocTinh('moc-tinh'));
await giap();
await maRe();
await voOc();
await tuongDat();
await bongCao();
await dom();
await namCam();
await nguTinh();
await manCam();
await hinhNom();
console.log(done.join('\n'));
