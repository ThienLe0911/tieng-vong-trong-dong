import { at, expect, test } from '../base.ts';

interface Look {
  camera: { y: number; ground: number; clear: number };
  actors: { key: string; model: string; anim: string; bottom: number; top: number; floor: number }[];
}
/** Model đứng bằng chân; loài bay, bơi và sương không xét. */
const FEET = ['an', 'moc-tinh', 'ho-tinh', 'cu-tram', 'vo-thanh', 'ngan', 'ma-re', 'bong-cao', 'linh-vo-oc', 'tuong-dat', 'tram', 'dan-lang'];

for (const L of [1, 2, 3, 4, 5]) {
  test(`[HA-03][HA-04] ải ${L}: chân chạm đất, có động tác, camera không xuyên vật cản`, async ({ game }) => {
    await game.open(at(L));
    await game.button(/Chơi tiếp/).click();
    // Mỗi lần đo đều vẽ tiếp 0,5 giây, để các động tác kịp hòa vào nhau như lúc chơi thật.
    let seen = 0;
    let views = 0;
    let hidden = 0;
    const models = new Set<string>();
    await game.hook('h.bot({ echoes: true }, 0)');
    for (let i = 0; i < 28; i++) {
      const s = await game.hook<{ phase: string; look: Look }>(`h.advance(216); for (let i = 0; i < 30; i++) { g.tick(); g.stage.update(g.session, 1 / 60, false); } const s = h.state(); return { phase: s.phase, state: s.player.state, look: h.inspect() };`);
      if (s.phase === 'clear' || s.phase === 'ending') break;
      if (s.phase !== 'play') continue;
      expect(s.look.camera.y, 'camera trên mặt đất').toBeGreaterThan(s.look.camera.ground + 0.1);
      views++;
      if (s.look.camera.clear < 0.97) hidden++;
      for (const a of s.look.actors) {
        // Đốm, Ngư Tinh, Nấm Câm và Màn Câm chuyển động bằng code nên không có clip.
        if (!FEET.includes(a.model)) continue;
        expect(a.anim, `${a.key} đứng chữ T`).not.toBe('');
        if (!['idle', 'walk', 'run'].includes(a.anim)) continue;
        models.add(a.model);
        seen++;
        // Cho phép lệch theo vóc người: rễ của Mộc Tinh cao 5 m vẫn cắm nhẹ xuống đất.
        expect(a.bottom - a.floor, `${a.key} lún đất`).toBeGreaterThan(-0.04 - 0.05 * (a.top - a.bottom));
        expect(a.bottom - a.floor, `${a.key} lơ lửng`).toBeLessThan(0.2);
      }
    }
    // Khi An lao nhanh sát cột, camera có thể trễ đúng một nhịp; không được thành thường xuyên.
    expect(hidden, 'số lần có vật cản giữa camera và An').toBeLessThanOrEqual(1);
    expect(views).toBeGreaterThan(8);
    expect(seen).toBeGreaterThan(5);
    expect(models.size).toBeGreaterThan(0);
  });
}

test('[HA-06] ải 1 có nhạc; ải 5 chỉ có tiếng thở và bước chân', async ({ game }) => {
  await game.open(at(1));
  await game.button(/Chơi tiếp/).click();
  await game.run("s.phase === 'play'");
  await game.hook('h.idle(1)');
  await expect.poll(async () => (await game.state()).audio.music).toBe(true);
  await expect.poll(async () => (await game.state()).audio.rms).toBeGreaterThan(0.0005);
  await game.page.keyboard.press('Escape');
  await game.button('Về menu').click();
  await game.hook('g.play({ v: 1, cleared: [0, 1, 2, 3, 4], echoes: [], endings: [], at: { level: 5, cp: "start" } })');
  await game.run("s.phase === 'play'");
  await game.hook('h.idle(1)');
  await expect.poll(async () => (await game.state()).audio.beds).toEqual(['tho']);
  expect((await game.state()).audio.music).toBe(false);
});

test('[HA-06][DB-07] giai đoạn im lặng của Vô Thanh tắt hẳn tiếng, vùng báo trước vẫn hiện', async ({ game }) => {
  await game.open(at(5, 'cp'));
  await game.button(/Chơi tiếp/).click();
  await game.run('s.boss && s.boss.silent');
  await game.hook('h.idle(1); g.session.world.player.hp = 100');
  await expect.poll(async () => (await game.state()).audio.hushed).toBe(true);
  await game.page.waitForTimeout(900);
  for (let i = 0; i < 6; i++) {
    const s = await game.state();
    if (s.boss?.silent) expect(s.audio.rms).toBeLessThan(1e-4);
    await game.page.waitForTimeout(120);
  }
});

test.describe('thiếu model', () => {
  test.use({ expectErrors: /ma-re|404|Failed to load/ });
  test('[HA-02] hỏng một file model thì game vẫn chơi được với khối thay thế', async ({ game, page }) => {
    await page.route('**/ma-re*.glb', (r) => r.fulfill({ status: 404, body: '' }));
    await game.open(at(1));
    await game.button(/Chơi tiếp/).click();
    await game.run("s.phase === 'play' && s.enemies > 0");
    expect(await game.hook('return g.lib.missing')).toEqual(['ma-re']);
    const t = (await game.state()).time;
    await game.run(`s.time > ${t + 5}`);
  });
});

interface Beat { text: string; who: string; seen: Record<string, { noi: number; cuoi: number; buon: number; ngac: number }>; far: number; aside: number }
test('[HA-19][HA-20] cảnh mở đầu: người nói mở miệng, người nghe ngậm miệng, sắc mặt đúng câu, máy quay đứng gần trước mặt', async ({ game }) => {
  await game.open();
  await game.button('Chơi mới').click();
  // Vẽ như lúc chơi thật, đọc hết từng câu; ghi mức lớn nhất của từng người trong mỗi câu.
  const out = await game.hook<Beat[]>(`
    h.idle(1);
    const out = [];
    for (let i = 0; i < 60 * 60 && h.state().phase === 'scene'; i++) {
      g.tick(); g.stage.update(g.session, 1 / 60, false);
      const c = h.state().caption;
      if (!c || i % 3) continue;
      const k = h.inspect();
      let b = out[out.length - 1];
      if (!b || b.text !== c.text) out.push(b = { text: c.text, who: c.who || '', seen: {}, far: 99, aside: 0 });
      for (const a of k.actors) if (a.face) {
        const id = a.key.replace('u:', '');
        const s = b.seen[id] = b.seen[id] || { noi: 0, cuoi: 0, buon: 0, ngac: 0 };
        for (const m in s) s[m] = Math.max(s[m], a.face[m]);
        if (id === b.who) { b.far = Math.min(b.far, a.face.far); b.aside = a.face.aside; }
      }
    }
    return out;`);
  const said = out.filter((b) => b.who);
  expect(said.length).toBe(5);
  for (const b of said) {
    expect(b.seen[b.who]!.noi, `${b.who} nói: ${b.text}`).toBeGreaterThan(0.35);
    for (const [id, s] of Object.entries(b.seen)) if (id !== b.who) expect(s.noi, `${id} nghe: ${b.text}`).toBeLessThan(0.3);
    expect(b.far, `máy quay gần ${b.who}`).toBeLessThan(2.2);
    expect(b.aside, `máy quay trước mặt ${b.who}`).toBeLessThan(65);
  }
  for (const b of out.filter((x) => !x.who)) for (const s of Object.values(b.seen)) expect(s.noi, b.text).toBeLessThan(0.05);
  const find = (t: string) => said.find((b) => b.text.startsWith(t))!;
  expect(find('Cụ Trầm!').seen['an']!.ngac).toBeGreaterThan(0.9);
  expect(find('Thầy xem').seen['an']!.cuoi).toBeGreaterThan(0.9);
  expect(find('…Ừ. Đãng').seen['tram']!.buon).toBeGreaterThan(0.9);
});

for (const [L, id] of [[1, 'moc-tinh'], [3, 'ngu-tinh']] as const) {
  test(`[HA-19][HA-20] ${id} mở miệng theo lời, đổi sắc mặt, máy quay lại gần`, async ({ game }) => {
    await game.open(at(L, 'cp'));
    await game.button(/Chơi tiếp/).click();
    await game.run(`s.phase === 'scene' && s.actors.includes('${id}')`);
    const rows = await game.hook<{ text: string; who: string; low: number; high: number; mood: number; far: number; aside: number }[]>(`
      h.idle(1);
      const out = [];
      for (let i = 0; i < 60 * 30 && h.state().phase === 'scene'; i++) {
        g.tick(); g.stage.update(g.session, 1 / 60, false);
        const c = h.state().caption;
        if (!c || i % 2) continue;
        const k = h.inspect();
        const a = k.actors.find((x) => x.model === '${id}');
        if (!a) continue;
        let b = out[out.length - 1];
        if (!b || b.text !== c.text) out.push(b = { text: c.text, who: c.who || '', low: 9, high: 0, mood: 0, far: 99, aside: 0 });
        b.low = Math.min(b.low, a.face.noi); b.high = Math.max(b.high, a.face.noi); b.mood = Math.max(b.mood, a.face.gian);
        b.far = Math.min(b.far, a.face.far); b.aside = a.face.aside;
      }
      return out;`);
    const said = rows.filter((r) => r.who === id);
    expect(said.length, JSON.stringify(rows.map((r) => r.text))).toBe(1);
    for (const r of said) {
      expect(r.high, r.text).toBeGreaterThan(0.6);
      expect(r.low, 'ngậm lại giữa các tiếng').toBeLessThan(0.25);
      expect(r.mood, 'giận').toBeGreaterThan(0.9);
      expect(r.far, 'máy quay gần mặt').toBeLessThan(9);
      expect(r.aside, 'máy quay trước mặt').toBeLessThan(65);
    }
    for (const r of rows.filter((x) => x.who !== id)) expect(r.high, r.text).toBeLessThan(0.05);
  });
}
