/** Dựng bộ nhân vật chính thức thành GLB. Chạy: npm run models */
import { mkdirSync, statSync } from 'node:fs';
import { buildAn } from './models/an.ts';
import { buildHangXom, buildLangNam, buildLangNu } from './models/dan-lang.ts';
import { buildGiap } from './models/giap-dong.ts';
import { buildHoTinh } from './models/ho-tinh.ts';
import { buildManCam } from './models/man-cam.ts';
import { buildMocTinh } from './models/moc-tinh.ts';
import { buildNguTinh } from './models/ngu-tinh.ts';
import { buildBongCao, buildMaRe, buildNamCam, buildTuongDat, buildVoOc } from './models/quai.ts';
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
  done.push(`${p.name} ${p instanceof Sculpt ? `${p.tris} tam giác, cao ${p.top.toFixed(3)}, ` : ''}${(statSync(`${OUT}${p.name}.glb`).size / 1024).toFixed(0)} KB`);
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
await save(buildGiap('cu-tram'));
await save(buildMaRe('ma-re'));
await save(buildVoOc('linh-vo-oc'));
await save(buildTuongDat('tuong-dat'));
await save(buildBongCao('bong-cao'));
await dom();
await save(buildNamCam('nam-cam'));
await save(buildNguTinh('ngu-tinh'));
await save(buildManCam('man-cam'));
await hinhNom();
console.log(done.join('\n'));
