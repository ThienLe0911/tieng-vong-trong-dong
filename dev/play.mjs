// Chụp game đang chạy: node dev/play.mjs <thư mục ra> <kịch bản.mjs>. Cần "vite --mode e2e --port 5201".
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
const [out, file, ...args] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: +(process.env.W ?? 960), height: +(process.env.H ?? 540) } });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && console.log('[console]', m.text()));
p.on('pageerror', (e) => console.log('[LỖI]', e.message, e.stack));
const url = process.env.GAME_URL ?? 'http://localhost:5201/tieng-vong-trong-dong/';
const T = {
  p,
  args,
  async open(progress) {
    await p.goto(url);
    await p.evaluate((x) => (x ? localStorage.setItem('tvtd.save', JSON.stringify(x)) : localStorage.removeItem('tvtd.save')), progress ?? null);
    await p.reload();
    await p.waitForFunction(() => window.__TVTD__, null, { timeout: 90000 });
  },
  at: (level, cp = 'start', echoes = []) => ({ v: 1, cleared: Array.from({ length: level }, (_, i) => i), echoes, endings: [], at: { level, cp } }),
  play: (label = 'Chơi tiếp') => p.getByRole('button', { name: label }).click(),
  shot: async (name) => { await p.screenshot({ path: `${out}/${name}.png` }); console.log('ảnh', name); },
  wait: (ms) => p.waitForTimeout(ms),
  bot: (o, speed) => p.evaluate(([o, s]) => window.__TVTD__.bot(o, s), [o, speed]),
  stop: () => p.evaluate(() => window.__TVTD__.stop()),
  state: () => p.evaluate(() => window.__TVTD__.state()),
  until: (fn, arg, timeout = 240000) => p.waitForFunction(fn, arg, { timeout, polling: 'raf' }),
  eval: (fn, a) => p.evaluate(fn, a),
};
await (await import(resolve(file))).default(T);
await b.close();
