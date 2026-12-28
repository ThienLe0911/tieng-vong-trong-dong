// Chụp trang xem thử model: node dev/shot.mjs <thư mục ra> <tên> "<query>" ...
import { chromium } from '@playwright/test';
const [out, ...jobs] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
const p = await b.newPage({ viewport: { width: 1400, height: 620 } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log(m.text()));
p.on('pageerror', (e) => console.log('LỖI', e.message));
for (const j of jobs) {
  const [name, query] = j.split('|');
  await p.goto(`http://localhost:5199/tieng-vong-trong-dong/dev/models.html?${query}`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  await p.screenshot({ path: `${out}/${name}.png` });
}
await b.close();
