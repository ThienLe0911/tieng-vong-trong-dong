import { at, expect, test, type Game } from '../base.ts';

interface Seen { px: number; gain: number; onAn: number; on: number }

/** Đặt An giữa bãi nối với ngách, quay máy về phía Tiếng Vọng. `play` hạ quái trong bãi theo luật chơi thật. */
const SETUP = `
  const s = g.session, st = g.stage;
  const echo = s.def.echo.node;
  const link = s.def.links.find((l) => l.a === echo || l.b === echo);
  const field = link.a === echo ? link.b : link.a;
  const [n, e] = [s.geo.node(field), s.geo.node(echo)];
  const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const to = Math.atan2(e.x - n.x, e.z - n.z);
  const roll = (sec) => { for (let i = 0; i < sec * 60; i++) { g.tick(); st.rig.yaw = to; st.rig.pitch = 0.3; if (i % 3 === 0) st.update(s, 1 / 20, false); } };
  const center = () => Object.assign(s.world.player, { x: n.x, z: n.z });
`;
const clearField = async (game: Game) => {
  await game.run("s.phase === 'play'");
  await game.hook('h.stop(); h.bot({}, 0)');
  return game.hook<boolean>(`${SETUP}
    const k = s.def.zones.findIndex((z) => z.node === field);
    for (let i = 0; i < k; i++) s.cleared.add(i);
    center();
    for (let i = 0; i < 9000 && !s.cleared.has(k); i++) {
      for (const q of [...s.world.enemies]) if (q.spawn <= 0) s.world.hurtEnemy(q, { dmg: 9999, kind: 'f', from: s.world.player });
      g.tick();
    }
    for (let i = 0; i < 9000 && s.phase === 'scene'; i++) g.tick();
    h.idle(0);
    center();
    return s.cleared.has(k) && s.phase === 'play';`);
};

// Khung nhỏ cho nhanh: ca này chỉ đo tỉ lệ sáng tối.
test.use({ viewport: { width: 640, height: 360 } });

for (const L of [1, 2, 3, 4]) {
  test(`[TH-13][TH-14] ải ${L}: vừa sạch bãi, Đốm bay về phía ngách rồi trở lại đường chính; cột sáng thấy được từ giữa bãi`, async ({ game }) => {
    await game.open(at(L));
    await game.button(/Chơi tiếp/).click();
    expect(await clearField(game)).toBe(true);
    const dom = await game.hook<{ first: number; later: number; show: boolean }>(`${SETUP}
      const off = (yaw) => turn(Math.atan2(st.domPos.x - s.world.player.x, st.domPos.z - s.world.player.z), yaw);
      roll(1.5);
      const first = off(to);
      roll(7);
      const w = s.geo.waypoint(s.world.player, s.goal);
      return { first, later: off(Math.atan2(w.x - n.x, w.z - n.z)), show: st.domGlow.visible };`);
    expect(dom.show).toBe(true);
    expect(dom.first, 'lệch so với ngách (radian)').toBeLessThan(0.25);
    expect(dom.later, 'lệch so với đường chính (radian)').toBeLessThan(0.25);

    const seen = await game.hook<Seen>(`${SETUP}
      roll(0.5);
      const c = document.createElement('canvas');
      const gl = st.renderer.domElement;
      c.width = 640; c.height = 360;
      const x = c.getContext('2d', { willReadFrequently: true });
      const shot = () => { st.render(); x.drawImage(gl, 0, 0, 640, 360); return x.getImageData(0, 0, 640, 360).data; };
      const beam = st.view.beam;
      const on = beam.uniforms.uK.value;
      const a = shot();
      beam.group.visible = false;
      const b = shot();
      beam.group.visible = true;
      // Vùng An đứng: giữa khung hình, từ đầu xuống chân.
      let px = 0, gain = 0, onAn = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = (a[i] + a[i + 1] + a[i + 2] - b[i] - b[i + 1] - b[i + 2]) / 3;
        const [X, Y] = [(i / 4) % 640, Math.floor(i / 4 / 640)];
        if (d > 16) { px++; gain += d; }
        if (Y > 170 && Math.abs(X - 320) < 40 && d > 4) onAn++;
      }
      return { px, gain: px ? gain / px : 0, onAn, on };`);
    expect(seen.on).toBeGreaterThan(0.9);
    // Trên khung 640 x 360: một dải sáng rõ, nhưng dịu.
    expect(seen.px, 'số điểm ảnh sáng lên').toBeGreaterThan(1000);
    expect(seen.gain, 'sáng thêm trung bình').toBeLessThan(90);
    expect(seen.onAn, 'cột sáng không đè lên An').toBe(0);
  });
}
