import { readFileSync, readdirSync } from 'node:fs';
import { at, expect, test } from '../base.ts';

test('[ML-01][CT-02][CD-01] Chơi mới, bấm phím thật qua cảnh mở đầu và bước tập đi', async ({ game, page }) => {
  await game.open();
  await expect(game.button('Chơi tiếp')).toHaveCount(0);
  await expect(game.button('Chọn ải')).toHaveCount(0);
  await game.button('Chơi mới').click();
  await expect(page.getByText(/Chạng vạng/)).toBeVisible();
  const objective = page.locator('.objective');
  // Giữ Enter để bỏ qua các cảnh.
  await page.keyboard.down('Enter');
  await expect(objective).toBeVisible({ timeout: 60_000 });
  await page.keyboard.up('Enter');
  const first = await objective.textContent();
  await page.keyboard.down('KeyW');
  await expect(objective).not.toHaveText(first!, { timeout: 60_000 });
  await page.keyboard.up('KeyW');
});

test('[CD-03][CD-04][ML-04] bấm Q và Space thì chiêu vào hồi trên HUD', async ({ game, page }) => {
  await game.open(at(1));
  await game.button(/Chơi tiếp/).click();
  await page.keyboard.down('Enter');
  await expect(page.locator('.objective')).toBeVisible({ timeout: 60_000 });
  await page.keyboard.up('Enter');
  const skill = (k: string) => page.locator('.skill', { has: page.locator('kbd', { hasText: new RegExp(`^${k}$`) }) });
  await expect(skill('Q')).toHaveClass(/ready/);
  await page.keyboard.press('KeyQ');
  await expect(skill('Q')).not.toHaveClass(/ready/);
  await expect(skill('E')).toHaveClass(/locked/);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Space');
  await expect(skill('Space')).not.toHaveClass(/ready/);
});

test('[ML-03] đổi âm lượng còn nguyên sau khi tải lại trang', async ({ game, page }) => {
  await game.open();
  await game.button('Cài đặt').click();
  await page.getByLabel('Nhạc').fill('25');
  await page.getByLabel('Rung màn hình').uncheck();
  await expect(page.getByText('25%')).toBeVisible();
  await page.reload();
  await game.menu();
  await game.button('Cài đặt').click();
  await expect(page.getByLabel('Nhạc')).toHaveValue('25');
  await expect(page.getByLabel('Rung màn hình')).not.toBeChecked();
});

for (const [name, raw] of [['chữ rác', '{{{'], ['sai phiên bản', '{"v":9}'], ['ải chưa mở', '{"v":1,"cleared":[],"echoes":[],"endings":[],"at":{"level":4,"cp":"start"}}']] as const) {
  test(`[ML-07] dữ liệu lưu hỏng (${name}) thì vẫn mở được và bắt đầu mới`, async ({ game }) => {
    await game.open(raw, 'hỏng');
    await expect(game.button('Chơi tiếp')).toHaveCount(0);
    await expect(game.button('Chơi mới')).toBeEnabled();
  });
}

test('[ML-08] chọn ải chỉ mở ải đã tới', async ({ game }) => {
  await game.open(at(2, 'start', [1]));
  await game.button('Chọn ải').click();
  await expect(game.button(/Rừng Chiên Đàn/)).toBeEnabled();
  await expect(game.button(/Đầm Xác Cáo/)).toBeEnabled();
  await expect(game.button(/Ải 3/)).toBeDisabled();
  await expect(game.button(/Ải 5/)).toBeDisabled();
});

test('[ML-10] Chơi mới khi đang có tiến trình thì hỏi lại, chọn Giữ lại thì không mất gì', async ({ game, page }) => {
  await game.open(at(3, 'cp', [2]));
  await game.button('Chơi mới').click();
  await expect(page.getByRole('heading', { name: 'Chơi mới?' })).toBeVisible();
  await game.button('Giữ lại').click();
  await expect(game.button(/Chơi tiếp/)).toContainText('Ải 3');
  await game.button('Chơi mới').click();
  await game.button('Xóa và chơi mới').click();
  await expect(page.getByText(/Chạng vạng/)).toBeVisible();
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem('tvtd.save')!));
  expect(p).toMatchObject({ cleared: [], echoes: [] });
});

test('[ML-09][GM-05] bản phát hành chạy ở đường dẫn con và không có móc kiểm thử', async ({ game, page }) => {
  const bad: string[] = [];
  page.on('response', (r) => r.status() >= 400 && bad.push(r.url()));
  await game.open();
  expect(new URL(page.url()).pathname).toBe('/tieng-vong-trong-dong/');
  expect(await page.evaluate(() => '__TVTD__' in window)).toBe(false);
  expect(bad).toEqual([]);
  for (const f of readdirSync('dist/assets').filter((x) => x.endsWith('.js'))) expect(readFileSync(`dist/assets/${f}`, 'utf8')).not.toContain('__TVTD__');
});

test('[ML-11] chữ dùng font đi kèm và font có đủ dấu tiếng Việt', async ({ game, page }) => {
  await game.open();
  const r = await page.evaluate(async () => {
    const all = 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐÂĂƠƯÔÊ';
    const out: string[] = [];
    for (const f of ['Phudu', 'Be Vietnam Pro']) {
      const faces = await document.fonts.load(`600 20px "${f}"`, all);
      if (!faces.length) out.push(`${f}: không nạp`);
      // Khác bề ngang với font dự phòng nghĩa là chữ có trong font.
      const c = document.createElement('canvas').getContext('2d')!;
      for (const ch of all) {
        c.font = `600 200px "${f}", monospace`;
        const a = c.measureText(ch).width;
        c.font = '600 200px monospace';
        if (a === c.measureText(ch).width) out.push(`${f}: ${ch}`);
      }
    }
    return out;
  });
  expect(r).toEqual([]);
});

test('[HA-09] menu không còn báo là bản dựng thử', async ({ game, page }) => {
  await game.open();
  await expect(page.locator('.foot')).toBeEmpty();
  await expect(page.getByText(/dựng thử|model tạm/i)).toHaveCount(0);
});

test('[ML-01] cửa sổ thấp: mọi nút ở menu và các bảng đều nằm trong khung và bấm được', async ({ game, page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await game.open(at(4, 'start', [1]));
  for (const name of ['Chọn ải', 'Hướng dẫn', 'Cài đặt']) {
    // Nút bị che thì bấm không bao giờ xong; mốc này đủ rộng để không đo tốc độ máy chạy test.
    await game.button(name).click({ timeout: 30_000 });
    const h = await page.getByRole('heading', { level: 2 }).boundingBox();
    const b = await game.button('Quay lại').boundingBox();
    expect(h!.y).toBeGreaterThanOrEqual(0);
    expect(b!.y + b!.height).toBeLessThanOrEqual(540);
    await game.button('Quay lại').click();
  }
});
