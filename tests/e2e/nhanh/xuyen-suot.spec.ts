import { at, expect, test } from '../base.ts';

test('[GM-01][CT-04] từ mở đầu tới Kết 1 khi không nhặt Tiếng Vọng', async ({ game, page }) => {
  await game.open();
  await game.button('Chơi mới').click();
  await game.run("s.phase === 'ending'");
  const s = await game.state();
  expect(s.ending).toBe(1);
  expect(s.progress.cleared).toEqual([0, 1, 2, 3, 4, 5]);
  await expect(page.getByText('Người đánh trống')).toBeVisible();
  await expect(page.getByText('Còn thiếu 4 trên 4 Tiếng Vọng.')).toBeVisible();
  await expect(game.button('Chơi lại ải 1')).toBeVisible();
  const seen = await game.hook<Record<string, number>>('return h.seen');
  for (const b of ['moc-tinh', 'ho-tinh', 'ngu-tinh', 'cu-tram']) expect(seen[`bossDown:${b}`], b).toBe(1);
});

test('[GM-02] từ mở đầu tới Kết 2 khi nhặt đủ Tiếng Vọng', async ({ game, page }) => {
  await game.open();
  await game.button('Chơi mới').click();
  await game.run("s.phase === 'ending'", { echoes: true });
  const s = await game.state();
  expect(s.ending).toBe(2);
  expect(s.progress.echoes).toEqual([1, 2, 3, 4]);
  await expect(page.getByText('N G Â N')).toBeVisible();
  const seen = await game.hook<Record<string, number>>('return h.seen');
  expect(seen['bossDown:man-cam']).toBe(1);
  expect(seen['phase:man-cam']).toBe(4);
});

test('[CT-06] sau Kết 1, nhặt nốt Tiếng Vọng còn thiếu rồi lên lại ải 5 thì tới Kết 2', async ({ game, page }) => {
  await game.open({ cleared: [0, 1, 2, 3, 4], echoes: [1, 2, 3], at: { level: 5, cp: 'cp' } });
  await game.button(/Chơi tiếp/).click();
  await game.run("s.phase === 'ending'");
  await expect(page.getByText('Còn thiếu 1 trên 4 Tiếng Vọng.')).toBeVisible();
  await game.button('Chơi lại ải 4').click();
  await game.run('s.progress.echoes.length === 4', { echoes: true });
  // Về menu giữa chừng: Tiếng Vọng đã nhặt vẫn còn.
  await page.keyboard.press('Escape');
  await game.button('Về menu').click();
  await game.button('Chọn ải').click();
  await game.button(/Đài Im Lặng/).click();
  await game.run("s.phase === 'ending'");
  expect((await game.state()).ending).toBe(2);
});

test('[TH-10][DB-11] gục trước boss thì hồi sinh ở điểm lưu, boss đầy máu, giữ nguyên chiêu', async ({ game }) => {
  await game.open(at(3, 'cp', [1, 2]));
  await game.button(/Chơi tiếp/).click();
  await game.run('s.boss && s.boss.hp < 0.8');
  await game.hook('h.idle(0); h.advance(60000, "s.player.hp <= 0")');
  expect((await game.state()).player.hp).toBe(0);
  await game.hook('h.advance(900, "s.player.hp > 0")');
  const s = await game.state();
  expect(s.player.hp).toBeGreaterThan(0);
  expect(s.level).toBe(3);
  expect(s.progress.at).toEqual({ level: 3, cp: 'cp' });
  expect(s.progress.echoes).toEqual([1, 2]);
  await game.run('s.boss');
  const b = (await game.state()).boss!;
  expect([b.hp, b.phase]).toEqual([1, 0]);
});
