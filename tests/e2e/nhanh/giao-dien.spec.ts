import { at, expect, test } from '../base.ts';

test('[ML-02] tạm dừng thì luật chơi đứng yên, tiếp tục thì chạy lại', async ({ game, page }) => {
  await game.open(at(1));
  await game.button(/Chơi tiếp/).click();
  await game.run("s.phase === 'play'");
  await game.hook('h.idle(1)');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Tạm dừng' })).toBeVisible();
  const t = (await game.state()).time;
  await page.waitForTimeout(500);
  expect((await game.state()).time).toBe(t);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Tạm dừng' })).toBeHidden();
  await expect.poll(async () => (await game.state()).time).toBeGreaterThan(t);
});

test('[ML-04] HUD hiện máu, hồi chiêu, chiêu khóa và máu boss đúng với luật chơi', async ({ game, page }) => {
  await game.open(at(2, 'cp'));
  await game.button(/Chơi tiếp/).click();
  await game.run('s.boss && s.boss.hp < 0.7 && s.player.hp > 0');
  await game.hook('h.stop(); g.pause(); g.ui.show("none"); g.ui.update(g.session, 1, true)');
  const s = await game.state();
  await expect(page.locator('.life')).toContainText(String(Math.ceil(s.player.hp)));
  await expect(page.locator('.boss-name')).toHaveText('Hồ Tinh');
  // Đã xong ải 1: E mở, R và F còn khóa và ghi rõ mở ở ải nào.
  await expect(page.locator('.skill.locked')).toHaveCount(2);
  await expect(page.locator('.skill.locked').first()).toContainText('Ải 2');
  await expect(page.locator('.skill.locked').last()).toContainText('Ải 3');
});

test('[ML-05][CT-07] mọi phụ đề nằm gọn trong khung hình, cả ở cửa sổ nhỏ', async ({ game, page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await game.open();
  const r = await page.evaluate(async () => {
    const h = (window as never as { __TVTD__: { game: { play(p: unknown): void; tick(): void; playing: boolean; ui: { update(s: unknown, d: number, p: boolean): void }; session: { phase: string; levelId: number; cut: { caption: { text: string; kind: string } | null } | null } } } }).__TVTD__;
    const g = h.game;
    const { bot } = h as never as { bot(o: object, s: number): void };
    const bad: string[] = [];
    const seen = new Set<string>();
    const float = new Set<string>();
    for (const [lv, echoes] of [[0, []], [1, []], [5, [1, 2, 3, 4]]] as const) {
      g.play({ v: 1, cleared: Array.from({ length: lv }, (_, i) => i), echoes, endings: [], at: { level: lv, cp: lv === 5 ? 'cp' : 'start' } });
      bot({ echoes: true, hurry: true }, 0);
      for (let i = 0; i < 90_000 && g.playing && g.session.levelId === lv; i++) {
        g.tick();
        const c = g.session.cut?.caption;
        if (!c || seen.has(c.text)) continue;
        seen.add(c.text);
        g.ui.update(g.session, 1 / 60, true);
        const el = [...document.querySelectorAll<HTMLElement>('#ui *')].filter((e) => e.children.length <= 40 && e.offsetParent && e.textContent!.replace(/\s+/g, '').includes(c.text.replace(/\s+/g, '').slice(0, 12))).pop();
        if (!el) { bad.push(`không thấy: ${c.text}`); continue; }
        if (el.closest('.float')) float.add(c.text);
        const b = el.getBoundingClientRect();
        if (b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight) bad.push(`tràn: ${c.text}`);
      }
    }
    return { bad, n: seen.size, float: [...float] };
  });
  expect(r.bad).toEqual([]);
  expect(r.n).toBeGreaterThan(40);
  expect(r.float.length).toBeGreaterThanOrEqual(3);
});

test('[ML-06][TH-09] chạm điểm lưu, tải lại trang rồi Chơi tiếp thì về đúng chỗ', async ({ game, page }) => {
  await game.open(at(1));
  await game.button(/Chơi tiếp/).click();
  await game.run("s.progress.at.cp === 'cp'", { echoes: true });
  await page.reload();
  await game.menu();
  await expect(game.button(/Chơi tiếp/)).toContainText('điểm lưu trước boss');
  await game.button(/Chơi tiếp/).click();
  const s = await game.state();
  expect(s.progress).toMatchObject({ cleared: [0], echoes: [1], at: { level: 1, cp: 'cp' } });
});

test('[ML-01] máy yếu: menu tự hạ độ phân giải để nút bấm không ì', async ({ game, page }) => {
  await game.open();
  // Giả máy yếu: mỗi khung hình tốn thêm 40 ms.
  await page.evaluate(() => {
    const slow = () => {
      const end = performance.now() + 40;
      while (performance.now() < end);
      requestAnimationFrame(slow);
    };
    slow();
  });
  await expect.poll(() => game.hook<number>('return g.stage.info.scale'), { timeout: 30_000 }).toBeLessThanOrEqual(0.76);
  expect((await game.state()).inMenu).toBe(true);
});
