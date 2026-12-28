/** Dựng bộ nhân vật chính thức thành GLB. Chạy: npm run models */
import { mkdirSync, statSync } from 'node:fs';
import { buildAn } from './models/an.ts';
import { buildHangXom, buildLangNam, buildLangNu } from './models/dan-lang.ts';
import { buildDom, buildHinhNom } from './models/dom-nom.ts';
import { buildGiap } from './models/giap-dong.ts';
import { buildHoTinh } from './models/ho-tinh.ts';
import { buildManCam } from './models/man-cam.ts';
import { buildMocTinh } from './models/moc-tinh.ts';
import { buildNguTinh } from './models/ngu-tinh.ts';
import { buildBongCao, buildMaRe, buildNamCam, buildTuongDat, buildVoOc } from './models/quai.ts';
import { buildNgan, buildTram } from './models/tram-ngan.ts';
import { buildVoThanh } from './models/vo-thanh.ts';
import { Sculpt } from './models/sculpt.ts';

const OUT = new URL('../public/models/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const done: string[] = [];
/** `npm run models -- an tram` chỉ ghi các model được nêu tên. */
const only = process.argv.slice(2);
async function save(p: Sculpt) {
  if (process.env['REPORT'] && only.includes(p.name)) console.log(p.report());
  if (only.length && !only.includes(p.name)) return;
  await p.write(`${OUT}${p.name}.glb`);
  done.push(`${p.name} ${p.tris} tam giác, cao ${p.top.toFixed(3)}, ${(statSync(`${OUT}${p.name}.glb`).size / 1024).toFixed(0)} KB`);
}


await save(buildAn('an'));
await save(buildTram('tram'));
await save(buildHangXom('hang-xom'));
await save(buildLangNu('lang-nu'));
await save(buildLangNu('lang-ba', true));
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
await save(buildDom('dom'));
await save(buildNamCam('nam-cam'));
await save(buildNguTinh('ngu-tinh'));
await save(buildManCam('man-cam'));
await save(buildHinhNom('hinh-nom'));
console.log(done.join('\n'));
