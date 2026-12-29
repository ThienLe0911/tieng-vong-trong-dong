import { describe, expect, it } from 'vitest';
import { ECHO_HINT, ENEMIES, PLAYER, SKILLS, STEP } from '../../src/core/data/balance.ts';
import { LEVELS } from '../../src/core/data/levels.ts';
import { SCRIPTS } from '../../src/core/data/script.ts';
import { noInput, type Input } from '../../src/core/input.ts';
import { LevelGeo } from '../../src/core/level.ts';
import { dist } from '../../src/core/math.ts';
import { newProgress, type Progress } from '../../src/core/progress.ts';
import { Session, type SessionEvent } from '../../src/core/session.ts';
import { makeWorld, run, tap } from './helpers.ts';

const upTo = (level: number, over: Partial<Progress> = {}): Progress => ({ ...newProgress(), cleared: Array.from({ length: level }, (_, i) => i), at: { level, cp: 'start' }, ...over });

function advance(s: Session, seconds: number, input: Partial<Input> = {}): SessionEvent[] {
  const out: SessionEvent[] = [];
  for (let i = 0; i < seconds / STEP; i++) {
    s.step({ ...noInput(), ...input });
    out.push(...s.drain());
  }
  return out;
}
const skipScene = (s: Session) => {
  for (let i = 0; i < 600 && s.phase === 'scene'; i++) s.step({ ...noInput(), skipHeld: true });
  expect(s.phase).not.toBe('scene');
};
const teleport = (s: Session, node: string) => {
  const n = s.geo.node(node);
  s.world.player.x = n.x;
  s.world.player.z = n.z;
};
/** Vào khoảng quái và hạ hết bằng cách rút máu quái xuống 1 rồi đánh. */
function clearZone(s: Session, node: string) {
  teleport(s, node);
  for (let i = 0; i < 6000; i++) {
    if (s.phase === 'scene') skipScene(s);
    for (const e of [...s.world.enemies]) if (e.spawn <= 0) s.world.hurtEnemy(e, { dmg: 9999, kind: 'f', from: s.world.player });
    s.step(noInput());
    if (!s.zoneActive && i > 5) return;
  }
  throw new Error('không dọn được khoảng quái');
}

describe('Bố cục ải', () => {
  it('[TH-01] ải 1–4 đủ 3 đợt quái, Tiếng Vọng, điểm lưu, boss; ải 5 không có Tiếng Vọng', () => {
    for (const l of LEVELS.slice(1)) {
      expect(l.zones.length).toBe(3);
      expect(l.checkpoint).toBeTruthy();
      expect(l.boss).toBeTruthy();
      expect(!!l.echo).toBe(l.id !== 5);
    }
    expect(LEVELS.map((l) => l.boss?.id)).toEqual([undefined, 'moc-tinh', 'ho-tinh', 'ngu-tinh', 'cu-tram', 'vo-thanh']);
  });
  it('[TH-01] quái xuất hiện đúng ải theo kịch bản', () => {
    const kinds = LEVELS.map((l) => [...new Set(l.zones.flatMap((z) => z.groups.flat()))].sort());
    expect(kinds).toEqual([[], ['ma-re', 'nam-cam'], ['bong-cao'], ['linh-vo-oc'], ['tuong-dat'], ['bong-cao', 'ma-re', 'tuong-dat']]);
  });
  it('[TH-01] mọi khoảng đất nối được với nhau và không bị vật cản bịt lối', () => {
    for (const l of LEVELS) {
      const g = new LevelGeo(l);
      for (const k of Object.keys(l.nodes)) expect(g.route('start', k).length, `ải ${l.id} tới ${k}`).toBeGreaterThan(0);
      for (const k of l.links) {
        const a = g.node(k.a);
        const b = g.node(k.b);
        for (let t = 0; t <= 1; t += 0.02) {
          const c = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
          if (g.edge(c) > -1) continue;
          // Tại mỗi lát cắt ngang lối đi phải còn chỗ lọt người.
          const nx = -(b.z - a.z) / dist(a, b);
          const nz = (b.x - a.x) / dist(a, b);
          let room = false;
          for (let o = -k.w + 0.5; o <= k.w - 0.5; o += 0.1) {
            const q = { x: c.x + nx * o, z: c.z + nz * o };
            if (l.blockers.every((v) => !v.solid || dist(v, q) > v.r + PLAYER.radius)) room = true;
          }
          expect(room, `ải ${l.id}, lối ${k.a}-${k.b}, t=${t.toFixed(2)}`).toBe(true);
        }
      }
    }
  });
});

describe('Quái', () => {
  const lone = (kind: keyof typeof ENEMIES, z = -5) => {
    const w = makeWorld(1);
    const e = w.spawnEnemy(kind, 0, z);
    e.spawn = 0;
    e.cd = 0;
    return { w, e };
  };
  it('[TH-02] vào khoảng có quái thì không ra được tới khi sạch', () => {
    const s = new Session(upTo(1));
    skipScene(s);
    teleport(s, 'a');
    s.step(noInput());
    expect(s.zoneActive).toBe(true);
    const n = s.geo.node('a');
    s.world.player.hp = s.world.player.maxHp = 1e6;
    for (let i = 0; i < 400; i++) {
      s.step({ ...noInput(), mz: 1, mx: 0 });
      expect(dist(s.world.player, n)).toBeLessThanOrEqual(n.r);
    }
    clearZone(s, 'a');
    if (s.phase === 'scene') skipScene(s);
    expect(s.world.confine).toBeNull();
    expect(s.cleared.has(0)).toBe(true);
  });
  it('[TH-03] Ma Rễ đi chậm hơn An, đánh trúng khi An đứng yên và trượt khi An lùi ra', () => {
    expect(ENEMIES['ma-re'].speed).toBeLessThan(PLAYER.speed / 2);
    const a = lone('ma-re');
    run(a.w, 6);
    expect(a.w.player.hp).toBeLessThan(PLAYER.hp);
    const b = lone('ma-re');
    for (let i = 0; i < 360; i++) run(b.w, STEP, b.e.state === 'windup' ? { mz: 1 } : {});
    expect(b.w.player.hp).toBe(PLAYER.hp);
  });
  it('[TH-04] Nấm Câm phình rồi nổ gần An', () => {
    const { w } = lone('nam-cam');
    const ev = run(w, 5);
    const tell = ev.findIndex((e) => e.type === 'telegraph');
    const boom = ev.findIndex((e) => e.type === 'impact');
    expect(tell).toBeGreaterThanOrEqual(0);
    expect(boom).toBeGreaterThan(tell);
    expect(w.player.hp).toBe(PLAYER.hp - ENEMIES['nam-cam'].dmg);
    expect(w.enemies.length).toBe(0);
  });
  it('[TH-04] hạ Nấm Câm trước khi nổ thì không mất máu', () => {
    const { w, e } = lone('nam-cam');
    while (e.state !== 'windup') run(w, STEP);
    w.hurtEnemy(e, { dmg: 999, kind: 'atk', from: w.player });
    run(w, 2);
    expect(w.player.hp).toBe(PLAYER.hp);
    expect(w.hazards.length).toBe(0);
  });
  it('[TH-05] Bóng Cáo nhanh, cắn xong thì lùi ra', () => {
    const { w, e } = lone('bong-cao');
    let bit = -1;
    for (let i = 0; i < 400 && bit < 0; i++) if (run(w, STEP).some((x) => x.type === 'enemyAttack')) bit = dist(e, w.player);
    expect(bit).toBeGreaterThan(0);
    expect(e.state).toBe('retreat');
    run(w, 0.8);
    expect(dist(e, w.player)).toBeGreaterThan(bit + 1.5);
  });
  it('[TH-06] Lính Vỏ Ốc chặn đòn từ trước, mất máu khi bị đánh từ sau', () => {
    const { w, e } = lone('linh-vo-oc', -1.8);
    e.yaw = 0; // quay mặt về An
    tap(w, { attack: true }, 0.2);
    expect(e.hp).toBe(e.maxHp);
    w.hurtEnemy(e, { dmg: 10, kind: 'atk', from: { x: e.x, z: e.z - 2 } });
    expect(e.hp).toBe(e.maxHp - 10);
  });
  it('[TH-06] Sóng Trống bật khiên, sau đó đánh từ trước cũng trúng', () => {
    const { w, e } = lone('linh-vo-oc', -2.4);
    e.yaw = 0;
    tap(w, { e: true }, 0.4);
    const hp = e.hp;
    expect(hp).toBe(e.maxHp - SKILLS.e.dmg);
    expect(e.broken).toBeGreaterThan(0);
    w.hurtEnemy(e, { dmg: 10, kind: 'atk', from: w.player });
    expect(e.hp).toBe(hp - 10);
    // Hết thời gian bật khiên thì lại chặn được.
    e.broken = 0;
    e.stun = 0;
    e.yaw = 0;
    w.hurtEnemy(e, { dmg: 10, kind: 'atk', from: { x: e.x, z: e.z + 2 } });
    expect(e.hp).toBe(hp - 10);
  });
  it('[TH-07] Tượng Đất trâu nhất, đòn rộng và báo trước trên mặt đất', () => {
    const others = Object.entries(ENEMIES).filter(([k]) => k !== 'tuong-dat');
    for (const [, d] of others) expect(ENEMIES['tuong-dat'].hp).toBeGreaterThan(d.hp);
    const { w } = lone('tuong-dat', -4);
    const ev: SessionEvent[] = [];
    while (!ev.some((e) => e.type === 'impact') && w.time < 10) ev.push(...run(w, STEP));
    const tell = ev.find((e) => e.type === 'telegraph');
    expect(tell?.type === 'telegraph' && tell.delay).toBeGreaterThanOrEqual(1);
    expect(ENEMIES['tuong-dat'].blast).toBeGreaterThan(3);
    expect(w.player.hp).toBe(PLAYER.hp - ENEMIES['tuong-dat'].dmg);
  });
  it('[TH-08] hạ quái thì trả lại tiếng, đốm sáng hồi máu nhưng không vượt tối đa', () => {
    const { w, e } = lone('ma-re');
    w.player.hp = 50;
    w.hurtEnemy(e, { dmg: 999, kind: 'atk', from: w.player });
    const ev = run(w, 3);
    expect(ev.some((x) => x.type === 'enemyDown')).toBe(true);
    expect(w.player.hp).toBe(50 + ENEMIES['ma-re'].heal);
    w.player.hp = w.player.maxHp - 1;
    w.heal(50);
    expect(w.player.hp).toBe(w.player.maxHp);
  });
});

describe('Điểm lưu, hồi sinh, Tiếng Vọng', () => {
  it('[TH-09] chạm điểm lưu thì hồi đầy máu và ghi lại; chưa sạch quái thì chưa lưu', () => {
    const s = new Session(upTo(1));
    skipScene(s);
    teleport(s, 'cp');
    advance(s, 0.2);
    expect(s.progress.at.cp).toBe('start');
    for (const n of ['a', 'b', 'c']) clearZone(s, n);
    s.world.player.hp = 20;
    teleport(s, 'cp');
    const ev = advance(s, 0.2);
    expect(ev.some((e) => e.type === 'checkpoint')).toBe(true);
    expect(s.world.player.hp).toBe(PLAYER.hp);
    expect(s.progress.at).toEqual({ level: 1, cp: 'cp' });
  });
  it('[TH-10] gục trước điểm lưu: về đầu ải, đợt đã sạch vẫn sạch, giữ Tiếng Vọng và chiêu', () => {
    const s = new Session(upTo(2));
    clearZone(s, 'a');
    clearZone(s, 'b');
    teleport(s, 'echo');
    advance(s, 0.1);
    skipScene(s);
    expect(s.progress.echoes).toEqual([2]);
    s.world.hurtPlayer(9999, { x: 0, z: 0 });
    advance(s, 3);
    expect(s.phase).toBe('play');
    expect(s.world.player.hp).toBe(PLAYER.hp);
    expect(dist(s.world.player, s.geo.node('start'))).toBeLessThan(1);
    expect([...s.cleared]).toEqual([0, 1]);
    expect(s.progress.echoes).toEqual([2]);
    expect(s.world.unlocks.e).toBe(true);
    teleport(s, 'a');
    advance(s, 0.5);
    expect(s.zoneActive).toBe(false);
  });
  it('[TH-10] gục sau điểm lưu thì hồi sinh ở điểm lưu', () => {
    const s = new Session(upTo(1, { at: { level: 1, cp: 'cp' } }));
    expect(dist(s.world.player, s.geo.node('cp'))).toBeLessThan(0.1);
    s.world.hurtPlayer(9999, { x: 0, z: 0 });
    advance(s, 3);
    expect(dist(s.world.player, s.geo.node('cp'))).toBeLessThan(0.1);
    expect(s.world.player.state).toBe('free');
  });
  it('[TH-11] Tiếng Vọng đúng chữ theo ải và chỉ tính một lần', () => {
    expect(LEVELS.filter((l) => l.echo).map((l) => l.echo!.letter)).toEqual(['N', 'G', 'Â', 'N']);
    for (const l of [1, 2, 3, 4]) expect(SCRIPTS[l]!.echo.find((x) => x.k === 'letter')).toEqual({ k: 'letter', ch: LEVELS[l]!.echo!.letter });
    const s = new Session(upTo(1));
    skipScene(s);
    teleport(s, 'echo');
    expect(advance(s, 0.1).filter((e) => e.type === 'echo').length).toBe(1);
    skipScene(s);
    expect(advance(s, 1).filter((e) => e.type === 'echo').length).toBe(0);
    expect(s.progress.echoes).toEqual([1]);
  });
  it('[TH-12] Đốm chỉ về mục tiêu kế tiếp, im khi đang đánh', () => {
    const s = new Session(upTo(1));
    skipScene(s);
    expect(s.goal).toBe('a');
    expect(dist(s.guide!, s.geo.node('a'))).toBeLessThan(dist(s.world.player, s.geo.node('a')));
    teleport(s, 'a');
    advance(s, 0.1);
    expect(s.guide).toBeNull();
    clearZone(s, 'a');
    if (s.phase === 'scene') skipScene(s);
    expect(s.goal).toBe('b');
    for (const n of ['b', 'c']) clearZone(s, n);
    expect(s.goal).toBe('cp');
    teleport(s, 'cp');
    advance(s, 0.1);
    expect(s.goal).toBe('boss');
  });
});

describe('Đốm chỉ ngách và cột sáng (CHG-10)', () => {
  const nook = (s: Session) => {
    const echo = s.def.echo!.node;
    const link = s.def.links.find((l) => l.a === echo || l.b === echo)!;
    return { echo, field: link.a === echo ? link.b : link.a };
  };
  /** Đi từ đầu ải tới khi vừa sạch bãi nối với ngách, An đứng giữa bãi. */
  const atNook = (level: number, over: Partial<Progress> = {}) => {
    const s = new Session(upTo(level, over));
    skipScene(s);
    const n = nook(s);
    for (const z of s.def.zones) {
      clearZone(s, z.node);
      if (s.phase === 'scene') skipScene(s);
      if (z.node === n.field) break;
    }
    teleport(s, n.field);
    return { s, ...n };
  };
  /** Đốm đang chỉ về ngách hay về đường chính. */
  const points = (s: Session, to: string) => {
    const g = s.guide!;
    const w = s.geo.waypoint(s.world.player, to);
    return dist(g, w) < 1e-6;
  };

  it.each([1, 2, 3, 4])('[TH-13] ải %i: vừa sạch bãi thì Đốm chỉ miệng ngách vài giây rồi trở lại đường chính', (level) => {
    const { s, echo } = atNook(level);
    expect(s.zoneActive).toBe(false);
    expect(points(s, echo)).toBe(true);
    advance(s, ECHO_HINT / 2);
    expect(points(s, echo)).toBe(true);
    advance(s, ECHO_HINT / 2 + 0.1);
    expect(points(s, echo)).toBe(false);
    expect(points(s, s.goal!)).toBe(true);
    advance(s, 20);
    expect(points(s, s.goal!)).toBe(true);
    // Mục tiêu và chữ trên màn hình không nhắc tới ngách.
    expect(s.goal).not.toBe(echo);
  });
  it.each([1, 2, 3, 4])('[TH-13] ải %i: hết giờ chỉ rồi, An vào ngách thì Đốm vẫn đi cùng tới nơi; quay ra thì chỉ đường chính', (level) => {
    const { s, echo, field } = atNook(level);
    advance(s, ECHO_HINT + 0.1);
    const [a, b] = [s.geo.node(field), s.geo.node(echo)];
    const len = dist(a, b);
    for (const d of [a.r + 1, (a.r + len - b.r) / 2, len - b.r + 0.5]) {
      Object.assign(s.world.player, { x: a.x + ((b.x - a.x) * d) / len, z: a.z + ((b.z - a.z) * d) / len });
      expect(dist(s.guide!, b), `cách bãi ${d.toFixed(1)}`).toBeLessThan(1e-6);
    }
    teleport(s, field);
    expect(points(s, s.goal!)).toBe(true);
  });
  it('[TH-13] sạch bãi khác, hoặc đã nhặt Tiếng Vọng rồi thì Đốm chạy như cũ', () => {
    const s = new Session(upTo(1));
    skipScene(s);
    clearZone(s, 'a');
    if (s.phase === 'scene') skipScene(s);
    expect(points(s, 'b')).toBe(true);
    for (const level of [1, 2, 3, 4]) {
      const { s, echo } = atNook(level, { echoes: [level] });
      expect(points(s, s.goal!)).toBe(true);
      const [a, b] = [s.geo.node(nook(s).field), s.geo.node(echo)];
      Object.assign(s.world.player, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      expect(points(s, s.goal!)).toBe(true);
    }
  });
  it('[TH-13] nhặt ngay trong lúc Đốm đang chỉ thì Đốm dẫn về đường chính', () => {
    const { s, echo } = atNook(3);
    teleport(s, echo);
    advance(s, 0.1);
    skipScene(s);
    expect(s.echoPending).toBe(false);
    expect(points(s, s.goal!)).toBe(true);
  });
  it('[TH-13] bỏ qua ngách, vào bãi kế: đang đánh thì Đốm im, đánh xong không chỉ lại ngách', () => {
    const { s, echo } = atNook(1);
    teleport(s, 'c');
    advance(s, 0.1);
    if (s.phase === 'scene') skipScene(s);
    advance(s, 0.1);
    expect(s.zoneActive).toBe(true);
    expect(s.guide).toBeNull();
    clearZone(s, 'c');
    if (s.phase === 'scene') skipScene(s);
    expect(points(s, echo)).toBe(false);
    expect(points(s, 'cp')).toBe(true);
  });
  it('[TH-13] hồi sinh thì Đốm chỉ đường chính; chơi lại ải mà chưa nhặt thì chỉ lại', () => {
    const { s, echo, field } = atNook(2);
    expect(points(s, echo)).toBe(true);
    s.world.hurtPlayer(9999, { x: 0, z: 0 });
    advance(s, 3);
    expect(s.world.player.state).toBe('free');
    expect(points(s, s.goal!)).toBe(true);
    teleport(s, field);
    expect(points(s, s.goal!)).toBe(true);
    s.enterLevel(2);
    skipScene(s);
    for (const z of ['a', 'b', 'c']) clearZone(s, z);
    if (s.phase === 'scene') skipScene(s);
    teleport(s, field);
    expect(points(s, echo)).toBe(true);
  });
  it('[TH-14] cột sáng: rõ khi thám hiểm, mờ khi đang đánh, tắt khi đánh boss, trong cảnh truyện và sau khi nhặt', () => {
    for (const level of [1, 2, 3, 4]) {
      const s = new Session(upTo(level));
      if (s.phase === 'scene') expect(s.echoBeam).toBe(0);
      skipScene(s);
      expect(s.echoBeam).toBe(1);
      teleport(s, 'a');
      advance(s, 0.1);
      if (s.phase === 'scene') skipScene(s);
      advance(s, 0.1);
      expect(s.zoneActive).toBe(true);
      expect(s.echoBeam).toBeGreaterThan(0);
      expect(s.echoBeam).toBeLessThan(0.5);
      clearZone(s, 'a');
      if (s.phase === 'scene') skipScene(s);
      teleport(s, 'echo');
      advance(s, 0.1);
      expect(s.phase).toBe('scene');
      expect(s.echoBeam).toBe(0);
      skipScene(s);
      expect(s.echoBeam).toBe(0);
    }
    const s = new Session(upTo(1, { at: { level: 1, cp: 'cp' } }));
    teleport(s, 'boss');
    advance(s, 0.1);
    if (s.phase === 'scene') skipScene(s);
    expect(s.world.boss).toBeTruthy();
    expect(s.echoPending).toBe(true);
    expect(s.echoBeam).toBe(0);
    for (const level of [0, 5]) expect(new Session(upTo(level)).echoBeam).toBe(0);
  });
});
