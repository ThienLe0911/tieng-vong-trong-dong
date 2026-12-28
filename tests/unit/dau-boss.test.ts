import { describe, expect, it } from 'vitest';
import { ATTACKS, beginAttack } from '../../src/core/bosses.ts';
import { BOSSES, BOSS_RULES, MIN_TELL, PLAYER, STEP, type BossId } from '../../src/core/data/balance.ts';
import { LEVELS } from '../../src/core/data/levels.ts';
import { noInput } from '../../src/core/input.ts';
import { TAU, along, angleDiff, dist, yawTo } from '../../src/core/math.ts';
import { newProgress, type Progress } from '../../src/core/progress.ts';
import { Session } from '../../src/core/session.ts';
import { World, type GameEvent, type Hazard } from '../../src/core/world.ts';
import { ALL, makeWorld, run } from './helpers.ts';

const LEVEL_OF: Record<BossId, number> = { 'moc-tinh': 1, 'ho-tinh': 2, 'ngu-tinh': 3, 'cu-tram': 4, 'vo-thanh': 5, 'man-cam': 5 };

function arena(id: BossId, phase = 0, seed = 5) {
  const w = makeWorld(LEVEL_OF[id], ALL, seed);
  const n = w.geo.node('boss');
  w.player.x = n.x;
  w.player.z = n.z + 5;
  w.player.hp = w.player.maxHp = 1e6;
  const b = w.startBoss(id);
  b.state = 'idle';
  b.phase = phase;
  b.silent = id === 'vo-thanh' && phase >= 1;
  if (phase) b.hp = b.maxHp * (b.thresholds[phase - 1]! - 0.001);
  return { w, b };
}
/** Chạy trọn một đòn, trả về sự kiện và mọi vùng nguy hiểm đã sinh ra. */
function perform(id: BossId, attack: string, phase: number, seed = 5) {
  const { w, b } = arena(id, phase, seed);
  const a = ATTACKS[id].find((x) => x.id === attack)!;
  beginAttack(w, b, a);
  const events: { t: number; e: GameEvent }[] = w.drain().map((e) => ({ t: 0, e }));
  const hazards = new Map<number, Hazard>();
  let t = 0;
  while (b.attack === a && t < 15) {
    w.step(noInput());
    t += STEP;
    for (const h of w.hazards) hazards.set(h.id, h);
    for (const e of w.drain()) events.push({ t, e });
  }
  return { w, b, events, hazards: [...hazards.values()] };
}
const every = Object.entries(ATTACKS).flatMap(([id, list]) => list.flatMap((a) => a.phases.map((p) => [id as BossId, a.id, p] as const)));

describe('Báo đòn', () => {
  it.each(every)('[DB-01] %s, đòn %s, giai đoạn %i: báo trước đủ lâu bằng vùng đỏ và tiếng trống', (id, attack, phase) => {
    const { hazards, events } = perform(id, attack, phase);
    for (const h of hazards) if (!h.aim) expect(h.delay).toBeGreaterThanOrEqual(MIN_TELL);
    const tells = events.filter((x) => x.e.type === 'telegraph');
    // Đạn phải có vạch ngắm hiện ra trước khi bắn.
    for (const s of events.filter((x) => x.e.type === 'shoot')) expect(tells.some((x) => s.t - x.t >= MIN_TELL - 0.02)).toBe(true);
    const silent = id === 'vo-thanh' && phase >= 1;
    for (const x of tells) expect(x.e.type === 'telegraph' && x.e.silent).toBe(silent);
    if (hazards.some((h) => !h.aim)) expect(tells.length).toBeGreaterThan(0);
  });
  it('[DB-01] mỗi giai đoạn đều có đòn để đánh', () => {
    for (const [id, d] of Object.entries(BOSSES)) for (let p = 0; p <= d.phases.length; p++) expect(ATTACKS[id as BossId].some((a) => a.phases.includes(p) && !a.cd), `${id} giai đoạn ${p}`).toBe(true);
  });
});

describe('Giai đoạn', () => {
  it.each(Object.keys(BOSSES) as BossId[])('[DB-02] %s: một đòn cực mạnh cũng chỉ đưa về ngưỡng kế tiếp', (id) => {
    const { w, b } = arena(id);
    for (const [k, th] of BOSSES[id].phases.entries()) {
      w.hurtBoss({ dmg: 1e6, kind: 'f', from: w.player });
      expect(b.hp).toBeCloseTo(b.maxHp * th);
      run(w, STEP * 2);
      expect(b.phase).toBe(k + 1);
      expect(b.state).toBe('phase');
      w.hurtBoss({ dmg: 1e6, kind: 'f', from: w.player });
      expect(b.hp).toBeCloseTo(b.maxHp * th);
      run(w, BOSS_RULES.phaseTime + 0.1);
      b.targetable = true;
      b.state = 'idle';
    }
  });
});

describe('Mộc Tinh', () => {
  it('[DB-03] giai đoạn 2 gọi Nấm Câm', () => {
    const { w } = perform('moc-tinh', 'goi-nam', 1);
    expect(w.enemies.filter((e) => e.kind === 'nam-cam').length).toBe(3);
  });
  it('[DB-03] hốc ngực sáng: đánh từ trước thêm sát thương, từ sau thì không', () => {
    const hit = (weak: number, side: 1 | -1) => {
      const { w, b } = arena('moc-tinh', 1);
      b.weak = weak;
      const hp = b.hp;
      w.hurtBoss({ dmg: 10, kind: 'atk', from: along(b, b.yaw, 3 * side) });
      return hp - b.hp;
    };
    expect(hit(1, 1)).toBeCloseTo(10 * BOSS_RULES.mocWeakMul);
    expect(hit(1, -1)).toBeCloseTo(10);
    expect(hit(0, 1)).toBeCloseTo(10);
  });
  it('[DB-03] dậm đất tạo sóng tròn rồi mới lộ hốc ngực', () => {
    const { hazards, events } = perform('moc-tinh', 'dam-dat', 1);
    expect(hazards.some((h) => h.shape.type === 'ring')).toBe(true);
    expect(events.some((x) => x.e.type === 'bossFx' && x.e.fx === 'weak')).toBe(true);
  });
});

describe('Hồ Tinh', () => {
  it('[DB-04] phân thân làm ba; đánh bóng giả không mất máu, đánh bản thật thì mất', () => {
    const { w, b } = arena('ho-tinh', 1);
    beginAttack(w, b, ATTACKS['ho-tinh'].find((a) => a.id === 'phan-than')!);
    run(w, 0.1);
    expect(b.clones.length).toBe(2);
    const hp = b.hp;
    const c = b.clones[0]!;
    w.blast(c, 1, { dmg: 50, kind: 'q', from: c });
    expect(b.clones.length).toBe(1);
    expect(b.hp).toBe(hp);
    w.blast(b, 1, { dmg: 50, kind: 'q', from: c });
    expect(b.hp).toBe(hp - 50);
  });
  it('[DB-04] chín đuôi: đứng trong khe hở thì an toàn, ngoài khe thì trúng, và khe nằm trong tầm chạy', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { w, b } = arena('ho-tinh', 2, seed);
      beginAttack(w, b, ATTACKS['ho-tinh'].find((a) => a.id === 'chin-duoi')!);
      run(w, STEP);
      const h = w.hazards.find((x) => x.shape.type === 'sweep')!;
      if (h.shape.type !== 'sweep') throw new Error();
      const me = yawTo(h, w.player);
      const d = dist(h, w.player);
      const need = Math.min(...h.shape.gaps.map((g) => Math.max(0, Math.abs(angleDiff(me, g.yaw)) - g.half) * d));
      expect(need / PLAYER.speed).toBeLessThan(h.delay);
      const g = h.shape.gaps[0]!;
      expect(World.inHazard(h, along(h, g.yaw, 6))).toBe(false);
      expect(World.inHazard(h, along(h, g.yaw + TAU / 6, 6))).toBe(true);
    }
  });
});

describe('Ngư Tinh', () => {
  it('[DB-05] phản cột nước bằng Vòng Đồng thì choáng và mất máu', () => {
    const { w, b } = arena('ngu-tinh');
    beginAttack(w, b, ATTACKS['ngu-tinh'].find((a) => a.id === 'phun-nuoc')!);
    const hp = b.hp;
    let stunned = false;
    for (let i = 0; i < 60 * 5 && !stunned; i++) stunned = run(w, STEP, { r: b.t > 2.1 }).some((e) => e.type === 'bossStun');
    expect(stunned).toBe(true);
    expect(b.state).toBe('stun');
    expect(b.hp).toBe(hp - BOSS_RULES.waterReflectDmg);
  });
  it('[DB-05] không phản thì trúng nước và boss không choáng', () => {
    const { w, events } = perform('ngu-tinh', 'phun-nuoc', 0);
    expect(events.some((x) => x.e.type === 'bossStun')).toBe(false);
    expect(w.player.hp).toBeLessThan(w.player.maxHp);
  });
  it('[DB-05] quật đuôi làm vỡ đá, thu hẹp dần nhưng luôn còn chỗ đứng', () => {
    const { w, b } = arena('ngu-tinh', 1);
    const r0 = w.confine!.r;
    const a = ATTACKS['ngu-tinh'].find((x) => x.id === 'quat-duoi')!;
    for (let k = 0; k < 8; k++) {
      beginAttack(w, b, a);
      run(w, a.dur + 0.1);
      expect(w.confine!.r).toBeGreaterThanOrEqual(BOSS_RULES.tideMin);
      let free = 0;
      for (let x = -15; x <= 15; x++)
        for (let z = -15; z <= 15; z++) {
          const q = { x: w.confine!.x + x, z: w.confine!.z + z };
          if (dist(q, w.confine!) < w.confine!.r - 0.5 && w.holes.every((h) => dist(h, q) > h.r + 0.5)) free++;
        }
      expect(free).toBeGreaterThan(120);
    }
    expect(w.confine!.r).toBeLessThan(r0);
    expect(w.holes.length).toBeGreaterThan(0);
  });
  it('[DB-05] đang lặn thì không đánh trúng được', () => {
    const { w, b } = arena('ngu-tinh');
    b.targetable = false;
    w.hurtBoss({ dmg: 50, kind: 'atk', from: w.player });
    expect(b.hp).toBe(b.maxHp);
  });
});

describe('Cụ Trầm', () => {
  it('[DB-06] giai đoạn 2 gõ nhịp trước vùng đỏ, số nhịp khác nhau theo đòn', () => {
    const beats = new Set<number>();
    for (const a of ATTACKS['cu-tram'].filter((x) => x.phases.includes(1))) {
      const { events } = perform('cu-tram', a.id, 1);
      const knock = events.find((x) => x.e.type === 'knock')!;
      const tell = events.find((x) => x.e.type === 'telegraph')!;
      expect(tell.t - knock.t).toBeGreaterThanOrEqual(0.9);
      if (knock.e.type === 'knock') beats.add(knock.e.n);
    }
    expect(beats.size).toBe(ATTACKS['cu-tram'].filter((x) => x.phases.includes(1)).length);
  });
  it('[DB-06] giai đoạn 1 chưa gõ nhịp', () => {
    for (const a of ATTACKS['cu-tram'].filter((x) => x.phases.includes(0))) expect(perform('cu-tram', a.id, 0).events.some((x) => x.e.type === 'knock')).toBe(false);
  });
});

describe('Vô Thanh', () => {
  it('[DB-07] dịch chuyển ra sau lưng An', () => {
    const { w, b } = arena('vo-thanh');
    beginAttack(w, b, ATTACKS['vo-thanh'].find((a) => a.id === 'sau-lung')!);
    run(w, 0.3);
    expect(b.visible).toBe(false);
    const back = w.player.yaw + Math.PI;
    run(w, 0.25);
    expect(b.visible).toBe(true);
    expect(Math.abs(angleDiff(back, yawTo(w.player, b)))).toBeLessThan(0.3);
    expect(dist(w.player, b)).toBeLessThan(3.5);
  });
  it('[DB-07] giai đoạn 2 im lặng, giai đoạn 3 dùng đủ bốn chiêu của An', () => {
    const { w, b } = arena('vo-thanh');
    expect(b.silent).toBe(false);
    w.hurtBoss({ dmg: 1e6, kind: 'f', from: w.player });
    run(w, 0.1);
    expect(b.silent).toBe(true);
    const ids = ATTACKS['vo-thanh'].filter((a) => a.phases.includes(2)).map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['nhip-lua', 'song-trong', 'vong-dong', 'chim-lac']));
    const before = ATTACKS['vo-thanh'].filter((a) => a.phases.includes(1)).map((a) => a.id);
    for (const x of ['nhip-lua', 'song-trong', 'vong-dong', 'chim-lac']) expect(before).not.toContain(x);
  });
  it('[DB-07] Vòng Đồng của Vô Thanh chặn đòn của An', () => {
    const { w, b } = arena('vo-thanh', 2);
    b.shield = 1;
    const hp = b.hp;
    w.hurtBoss({ dmg: 40, kind: 'atk', from: w.player });
    expect(b.hp).toBe(hp);
  });
});

const last = (echoes: number[], over: Partial<Progress> = {}): Progress => ({ ...newProgress(), cleared: [0, 1, 2, 3, 4], echoes, at: { level: 5, cp: 'cp' }, ...over });
/** Đưa phiên chơi tới lúc đánh boss. */
function toBoss(p: Progress) {
  const s = new Session(p, 2);
  const n = s.geo.node('boss');
  s.world.player.x = n.x;
  s.world.player.z = n.z + 6;
  for (let i = 0; i < 600 && !s.world.boss; i++) s.step({ ...noInput(), skipHeld: true });
  expect(s.world.boss).toBeTruthy();
  return s;
}
const pump = (s: Session, seconds: number, input = {}) => {
  const out = [];
  for (let i = 0; i < seconds / STEP; i++) {
    s.world.player.guard = 1;
    s.step({ ...noInput(), ...input });
    out.push(...s.drain());
  }
  return out;
};
const drainBoss = (s: Session) => {
  const b = s.world.boss!;
  for (let i = 0; i < 40 && s.world.boss === b && b.hp > 0 && !b.forked; i++) {
    b.targetable = true;
    b.shield = 0;
    s.world.hurtBoss({ dmg: 1e6, kind: 'f', from: s.world.player });
    pump(s, 0.5);
  }
};

describe('Rẽ nhánh, Màn Câm, phần thưởng', () => {
  it('[DB-08] thiếu Tiếng Vọng: qua mốc 10% vẫn đánh tiếp tới Kết 1', () => {
    const s = toBoss(last([1, 2, 3]));
    drainBoss(s);
    const b = s.world.boss!;
    expect(b.hp).toBeCloseTo(b.maxHp * BOSS_RULES.fork);
    pump(s, 1.5);
    expect(s.phase).toBe('play');
    expect(s.world.boss?.id).toBe('vo-thanh');
    b.targetable = true;
    b.shield = 0;
    if (b.state === 'phase' || b.state === 'intro') b.state = 'idle';
    s.world.hurtBoss({ dmg: 1e6, kind: 'f', from: s.world.player });
    expect(b.hp).toBe(0);
    pump(s, 3);
    expect(s.ending).toBe(1);
  });
  it('[DB-08] đủ bốn Tiếng Vọng: ở mốc 10% chuyển sang Gọi tên', () => {
    const s = toBoss(last([1, 2, 3, 4]));
    drainBoss(s);
    pump(s, 1.5);
    expect(s.phase).toBe('scene');
    pump(s, 3, { skipHeld: true });
    expect(s.cut!.caption?.kind).toBe('call');
  });
  it('[DB-09] Màn Câm có bốn nấc, có Ngân đánh cùng; thua thì đánh lại từ Màn Câm', () => {
    expect(BOSSES['man-cam'].phases.length).toBe(4);
    const s = new Session(last([1, 2, 3, 4], { at: { level: 5, cp: 'man-cam' } }));
    expect(s.world.boss?.id).toBe('man-cam');
    const hp = s.world.boss!.hp;
    const ev = pump(s, 12);
    expect(ev.some((e) => e.type === 'hit' && e.kind === 'ally')).toBe(true);
    expect(s.world.boss!.hp).toBeLessThan(hp);
    s.world.player.guard = 0;
    s.world.player.shield = 0;
    s.world.hurtPlayer(9999, { x: 0, z: 0 });
    for (let i = 0; i < 200; i++) s.step(noInput());
    expect(s.world.boss?.id).toBe('man-cam');
    expect(s.world.boss!.hp).toBe(hp);
    expect(s.world.ally).toBeTruthy();
  });
  it('[DB-10] hạ boss ải 1–4 thì mở đúng phần thưởng', () => {
    const got: Record<number, string> = {};
    for (const l of [1, 2, 3, 4]) {
      const p: Progress = { ...newProgress(), cleared: Array.from({ length: l }, (_, i) => i), at: { level: l, cp: 'cp' } };
      const s = toBoss(p);
      const before = { ...s.world.unlocks };
      drainBoss(s);
      pump(s, 3);
      pump(s, 2, { skipHeld: true });
      expect(s.phase).toBe('clear');
      const now = s.world.unlocks;
      got[l] = (['e', 'r', 'f', 'master'] as const).filter((k) => now[k] && !before[k]).join();
      expect(s.progress.at).toEqual({ level: l + 1, cp: 'start' });
    }
    expect(got).toEqual({ 1: 'e', 2: 'r', 3: 'f', 4: 'master' });
  });
  it('[DB-11] thua rồi đánh lại thì boss đầy máu, về giai đoạn 1, mỏm đá nguyên vẹn', () => {
    const s = toBoss({ ...newProgress(), cleared: [0, 1, 2], at: { level: 3, cp: 'cp' } });
    s.world.hurtBoss({ dmg: 1e6, kind: 'f', from: s.world.player });
    pump(s, 2);
    s.world.holes.push({ x: 0, z: 0, r: 2 });
    s.world.confine!.r = 10;
    s.world.player.guard = 0;
    s.world.hurtPlayer(9999, { x: 0, z: 0 });
    for (let i = 0; i < 180; i++) s.step(noInput());
    expect(s.world.boss).toBeNull();
    const n = s.geo.node('boss');
    s.world.player.x = n.x;
    s.world.player.z = n.z + 6;
    for (let i = 0; i < 30; i++) s.step(noInput());
    const b = s.world.boss!;
    expect(b.hp).toBe(b.maxHp);
    expect(b.phase).toBe(0);
    expect(s.world.holes.length).toBe(0);
    expect(s.world.confine!.r).toBe(LEVELS[3]!.nodes['boss']!.r);
  });
});
