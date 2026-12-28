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

test('[CD-11][CD-15][CD-16] giữ phím D và giữ chuột thật: An vừa đi vừa đánh, thả chuột thì chạy tiếp ngay', async ({ game, page }) => {
  await game.open(at(1));
  await game.button(/Chơi tiếp/).click();
  await game.run("s.phase === 'play'");
  await game.hook(`h.stop(); g.session.world.enemies = [];
    const w = g.session.world, log = (window.__log = []);
    const step = w.step.bind(w);
    w.step = (i) => { const p = w.player; step(i); log.push({ state: p.state, x: p.x, z: p.z, v: Math.hypot(p.gx, p.gz), legs: g.stage.slots.get('an')?.view.legs }); };`);
  const log = () => game.hook<{ state: string; x: number; z: number; v: number; legs: string }[]>('return window.__log');
  await page.keyboard.down('KeyD');
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await expect.poll(async () => (await log()).filter((l) => l.state === 'attack').length, { timeout: 60_000 }).toBeGreaterThan(80);
  const held = await log();
  await page.mouse.up();
  await game.hook('window.__log.length = 0');
  await expect.poll(async () => (await log()).filter((l) => l.state === 'free' && l.v > 6).length, { timeout: 60_000 }).toBeGreaterThan(10);
  await page.keyboard.up('KeyD');
  const from = held.findIndex((l) => l.state === 'attack');
  const fight = held.slice(from + 2);
  expect(fight.every((l) => l.state === 'attack' || l.state === 'free')).toBe(true);
  expect(Math.min(...fight.map((l) => l.v)), 'không lúc nào khựng lại').toBeGreaterThan(2.5);
  // An chạy sát rìa đường nên chỉ đòi rời chỗ thật, không đòi đủ quãng đường.
  expect(Math.hypot(fight.at(-1)!.x - fight[0]!.x, fight.at(-1)!.z - fight[0]!.z)).toBeGreaterThan(1);
  expect(fight.filter((l) => l.state === 'attack').length / fight.length).toBeGreaterThan(0.9);
  expect(new Set(fight.slice(10).map((l) => l.legs))).toEqual(new Set(['run']));
});
