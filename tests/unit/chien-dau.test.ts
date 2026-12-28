import { describe, expect, it } from 'vitest';
import { COMBO, ENEMIES, MASTER, PLAYER, SKILLS, STEP } from '../../src/core/data/balance.ts';
import { castBlockers } from '../../src/core/level.ts';
import { TAU, angleDiff, dist, yawTo } from '../../src/core/math.ts';
import { ALL, NONE, makeWorld, run, tap } from './helpers.ts';

/** Hình nộm đứng yên ngay trước mặt An (An nhìn về -z). */
function dummyAhead(d = 1.6, unlocks = ALL) {
  const w = makeWorld(1, unlocks);
  const e = w.spawnEnemy('hinh-nom', w.player.x, w.player.z - d);
  e.hp = e.maxHp = 10_000;
  return { w, e };
}

describe('Di chuyển', () => {
  it('[CD-01] đi theo hướng bấm với đúng tốc độ', () => {
    const w = makeWorld();
    const z = w.player.z;
    run(w, 0.5, { mz: -1 });
    expect(z - w.player.z).toBeGreaterThan(PLAYER.speed * 0.4);
    expect(z - w.player.z).toBeLessThanOrEqual(PLAYER.speed * 0.5 + 0.01);
    expect(Math.abs(w.player.x)).toBeLessThan(0.01);
  });
  it('[CD-01] đi chéo không nhanh hơn đi thẳng', () => {
    const w = makeWorld();
    const p = { x: w.player.x, z: w.player.z };
    run(w, 0.5, { mx: 1, mz: -1 });
    expect(dist(p, w.player)).toBeLessThanOrEqual(PLAYER.speed * 0.5 + 0.01);
  });
  it('[CD-01] không ra khỏi vùng đi được ở mọi hướng', () => {
    for (let k = 0; k < 16; k++) {
      const w = makeWorld();
      const a = (k / 16) * Math.PI * 2;
      for (let i = 0; i < 300; i++) {
        run(w, 1 / 60, { mx: Math.sin(a), mz: Math.cos(a) });
        expect(w.geo.edge(w.player)).toBeLessThanOrEqual(0.001);
      }
    }
  });
  it('[CD-01] không xuyên vật cản', () => {
    const w = makeWorld();
    const tree = w.geo.def.blockers.find((b) => b.solid && w.geo.edge(b) < -3)!;
    w.player.x = tree.x;
    w.player.z = tree.z + tree.r + 3;
    for (let i = 0; i < 120; i++) {
      run(w, 1 / 60, { mz: -1 });
      expect(dist(w.player, tree)).toBeGreaterThanOrEqual(tree.r + PLAYER.radius - 0.01);
    }
  });
});

describe('Đánh thường', () => {
  it('[CD-02] ba lần bấm ra đủ ba đòn, đòn cuối mạnh hơn và hất lùi', () => {
    const { w, e } = dummyAhead();
    e.kind = 'ma-re'; // hình nộm không bị đẩy, dùng quái thường
    e.stun = 99;
    const hits = [];
    for (let i = 0; i < 200; i++) hits.push(...run(w, 1 / 60, { attack: true }).filter((x) => x.type === 'hit'));
    expect(hits.slice(0, 3).map((h) => h.type === 'hit' && h.stage)).toEqual([0, 1, 2]);
    expect(hits[2]!.type === 'hit' && hits[2]!.dmg).toBeGreaterThan(COMBO.hits[1]!.dmg);
    // Đòn 3 đẩy quái đi xa hơn hẳn đòn 1.
    const push = (stage: number) => {
      const d = dummyAhead(1.4);
      d.e.kind = 'ma-re';
      d.e.stun = 99;
      d.w.player.stage = stage;
      d.w.player.chain = 1;
      const z = d.e.z;
      tap(d.w, { attack: true }, 1.2);
      return z - d.e.z;
    };
    expect(push(2)).toBeGreaterThan(1.2);
    expect(push(2)).toBeGreaterThan(push(0) * 2);
  });
  it('[CD-02] ngừng quá lâu thì quay về đòn 1', () => {
    const { w } = dummyAhead();
    tap(w, { attack: true }, COMBO.hits[0]!.dur + COMBO.window + 0.1);
    const ev = tap(w, { attack: true }, 0.3);
    const swing = ev.find((x) => x.type === 'swing');
    expect(swing?.type === 'swing' && swing.stage).toBe(0);
  });
  it('[CD-02] đánh vào khoảng không thì không trúng ai', () => {
    const { w, e } = dummyAhead(6);
    tap(w, { attack: true }, 0.5);
    expect(e.hp).toBe(e.maxHp);
  });
});

describe('Né', () => {
  it('[CD-03] bất tử trong lúc lướt và mất máu nếu không né', () => {
    const w = makeWorld();
    tap(w, { dodge: true }, 0.05);
    expect(w.hurtPlayer(30, { x: 0, z: 5 })).toBe('dodged');
    expect(w.player.hp).toBe(PLAYER.hp);
    run(w, SKILLS.dodge.guard + 0.05);
    expect(w.hurtPlayer(30, { x: 0, z: 5 })).toBe('hurt');
    expect(w.player.hp).toBe(PLAYER.hp - 30);
  });
  it('[CD-03] đang hồi thì bấm không có tác dụng, đủ 1,5 giây thì né lại được', () => {
    const w = makeWorld();
    expect(SKILLS.dodge.cd).toBe(1.5);
    tap(w, { dodge: true }, 1.0);
    expect(tap(w, { dodge: true }, 0.1).some((e) => e.type === 'dodge')).toBe(false);
    run(w, 0.45);
    expect(tap(w, { dodge: true }, 0.1).some((e) => e.type === 'dodge')).toBe(true);
  });
  it('[CD-03] né cắt ngang được đòn đánh', () => {
    const { w } = dummyAhead();
    tap(w, { attack: true }, 0.05);
    expect(tap(w, { dodge: true }, 0.05).some((e) => e.type === 'dodge')).toBe(true);
  });
});

describe('Bốn chiêu', () => {
  it('[CD-04] Nhịp Lửa lao tới, gây sát thương rồi cháy tiếp, hồi 5 giây', () => {
    const { w, e } = dummyAhead(5);
    const z = w.player.z;
    tap(w, { q: true }, 0.7);
    expect(z - w.player.z).toBeGreaterThan(2);
    const afterHit = e.hp;
    expect(e.maxHp - afterHit).toBeGreaterThanOrEqual(SKILLS.q.dmg);
    run(w, SKILLS.q.burnTime);
    expect(e.hp).toBeLessThan(afterHit - 10);
    expect(tap(w, { q: true }, 0.1).some((x) => x.type === 'skill')).toBe(false);
    run(w, 5 - 0.7 - 3 - 0.1);
    expect(tap(w, { q: true }, 0.1).some((x) => x.type === 'skill')).toBe(true);
  });
  it.each([
    ['CD-05', 'e'],
    ['CD-06', 'r'],
    ['CD-07', 'f'],
  ] as const)('[%s] chiêu %s còn khóa thì bấm không có tác dụng', (_id, k) => {
    const { w, e } = dummyAhead(1.6, NONE);
    const ev = tap(w, { [k]: true }, 1.5);
    expect(ev.some((x) => x.type === 'skill')).toBe(false);
    expect(w.player.cds[k]).toBe(0);
    expect(e.hp).toBe(e.maxHp);
  });
  it('[CD-05] Sóng Trống đẩy lùi quái ở mọi phía, không với tới quái ở xa, hồi 9 giây', () => {
    const w = makeWorld();
    const near = [0, 1, 2, 3].map((k) => w.spawnEnemy('ma-re', Math.sin(k * 1.57) * 2.2, Math.cos(k * 1.57) * 2.2));
    const far = w.spawnEnemy('ma-re', 0, -SKILLS.e.radius - 5);
    for (const e of [...near, far]) e.spawn = 0;
    const d0 = near.map((e) => dist(e, w.player));
    tap(w, { e: true }, 0.8);
    near.forEach((e, i) => {
      expect(dist(e, w.player)).toBeGreaterThan(d0[i]! + 1);
      expect(e.stun).toBeGreaterThan(0);
    });
    expect(far.hp).toBe(far.maxHp);
    expect(w.player.cds.e).toBeCloseTo(9 - 0.8, 1);
  });
  it('[CD-06] Vòng Đồng chặn sát thương đúng 3 giây, hồi 14 giây', () => {
    const w = makeWorld();
    tap(w, { r: true }, 0.1);
    expect(w.hurtPlayer(30, { x: 0, z: 5 })).toBe('blocked');
    run(w, 2.8);
    expect(w.hurtPlayer(30, { x: 0, z: 5 })).toBe('blocked');
    run(w, 0.2);
    expect(w.hurtPlayer(30, { x: 0, z: 5 })).toBe('hurt');
    expect(w.player.cds.r).toBeCloseTo(14 - 3.1, 1);
  });
  it('[CD-06] Vòng Đồng phản đạn về phía kẻ bắn', () => {
    const w = makeWorld();
    const e = w.spawnEnemy('ma-re', 0, -6);
    e.spawn = 0;
    e.stun = 9;
    tap(w, { r: true }, 0.05);
    w.shoot({ x: 0, z: -5, yaw: 0, speed: 12, r: 0.4, dmg: 12, kind: 'lua-xanh' });
    const ev = run(w, 1);
    expect(ev.some((x) => x.type === 'reflect')).toBe(true);
    expect(w.player.hp).toBe(PLAYER.hp);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it('[CD-07] Chim Lạc Giáng trúng cả vùng, hồi 35 giây', () => {
    const w = makeWorld();
    const es = [-2, 0, 2].map((x) => w.spawnEnemy('hinh-nom', x, -5));
    for (const e of es) e.hp = e.maxHp = 1000;
    tap(w, { f: true }, 2);
    for (const e of es) expect(e.hp).toBe(1000 - SKILLS.f.dmg);
    expect(w.player.cds.f).toBeCloseTo(33, 1);
  });
});

describe('Dùi của thầy, trúng đòn và gục', () => {
  it('[CD-08] tăng sát thương và giảm đúng 20% mọi thời gian hồi', () => {
    const w = makeWorld(1, { ...ALL, master: true });
    const e = w.spawnEnemy('hinh-nom', 0, -1.6);
    e.hp = e.maxHp = 10_000;
    tap(w, { attack: true }, 0.4);
    expect(e.maxHp - e.hp).toBeCloseTo(COMBO.hits[0]!.dmg * MASTER.dmg);
    for (const [k, s] of Object.entries(SKILLS) as [keyof typeof SKILLS, { cd: number }][]) {
      const v = makeWorld(1, { ...ALL, master: true });
      v.step({ ...{ mx: 0, mz: 0, aim: 0, attack: false, attackHeld: false, dodge: false, q: false, e: false, r: false, f: false, fHeld: false, confirm: false, skipHeld: false }, [k]: true });
      expect(v.player.cds[k]).toBeCloseTo(s.cd * 0.8, 1);
    }
  });
  it('[CD-09] máu không âm, gục rồi thì không nhận lệnh', () => {
    const w = makeWorld();
    w.hurtPlayer(9999, { x: 0, z: 5 });
    expect(w.player.hp).toBe(0);
    expect(w.player.state).toBe('dead');
    const p = { x: w.player.x, z: w.player.z };
    const ev = run(w, 1, { mx: 1, attack: true, q: true, dodge: true });
    expect(dist(p, w.player)).toBeLessThan(0.01);
    expect(ev.some((e) => e.type === 'swing' || e.type === 'skill' || e.type === 'dodge')).toBe(false);
    expect(w.hurtPlayer(5, { x: 0, z: 5 })).toBe('none');
  });
  it('[CD-10] không bị trúng dồn trong khoảng bất tử ngắn', () => {
    const w = makeWorld();
    expect(w.hurtPlayer(10, { x: 0, z: 5 })).toBe('hurt');
    expect(w.hurtPlayer(10, { x: 0, z: 5 })).toBe('none');
    expect(w.player.hp).toBe(PLAYER.hp - 10);
    run(w, PLAYER.hurtGuard + 0.05);
    expect(w.hurtPlayer(10, { x: 0, z: 5 })).toBe('hurt');
  });
});

describe('Camera', () => {
  const wall = [{ x: 0, z: 5, r: 1, y0: 0, y1: 4, solid: true }];
  it('[HA-04] dừng trước vật cản thấp hơn tầm nhìn, bỏ qua vật ở ngoài tầm cao', () => {
    const t = castBlockers({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 2, z: 8 }, wall);
    expect(t * 8).toBeLessThanOrEqual(4);
    expect(castBlockers({ x: 0, y: 8, z: 0 }, { x: 0, y: 9, z: 8 }, wall)).toBe(1);
    expect(castBlockers({ x: 5, y: 1, z: 0 }, { x: 5, y: 1, z: 8 }, wall)).toBe(1);
  });
});

it('[CD-04] cháy hạ được quái yếu và vẫn trả lại tiếng', () => {
  const w = makeWorld();
  const e = w.spawnEnemy('ma-re', 0, -4);
  e.spawn = 0;
  e.stun = 9;
  e.hp = SKILLS.q.dmg + 2;
  const ev = tap(w, { q: true }, 3);
  expect(ev.some((x) => x.type === 'enemyDown' && x.kind === 'ma-re')).toBe(true);
  expect(w.enemies.length).toBe(0);
  expect(ENEMIES['ma-re'].heal).toBeGreaterThan(0);
});

describe('Vừa di chuyển vừa đánh', () => {
  const speedOf = (w: ReturnType<typeof makeWorld>, input: Parameters<typeof run>[2]) => {
    const a = { x: w.player.x, z: w.player.z };
    run(w, STEP, input);
    return { v: dist(a, w.player) / STEP, dx: w.player.x - a.x, dz: w.player.z - a.z };
  };
  /** Bắt đầu đúng đòn thứ `stage` rồi đứng ở bước kế tiếp. */
  const start = (stage: number, d = 6, input: Parameters<typeof run>[2] = {}) => {
    const { w, e } = dummyAhead(d);
    w.player.stage = stage;
    w.player.chain = 1;
    run(w, STEP, { ...input, attack: true });
    expect(w.player.state).toBe('attack');
    return { w, e };
  };

  it.each([0, 1, 2])('[CD-11] đòn %i: giữ phím thì đi theo hướng bấm, chậm hơn lúc chạy', (stage) => {
    const h = COMBO.hits[stage]!;
    expect(h.move).toBeGreaterThan(0.3);
    expect(h.move).toBeLessThan(1);
    for (const [mx, mz] of [[1, 0], [-1, 0], [0, 1]] as const) {
      const { w } = start(stage, 1.6, { mx, mz });
      for (let i = 0; i < 12; i++) {
        const s = speedOf(w, { mx, mz, attackHeld: true });
        expect(s.v).toBeCloseTo(PLAYER.speed * h.move, 1);
        expect((s.dx * mx + s.dz * mz) / STEP).toBeCloseTo(PLAYER.speed * h.move, 1);
      }
    }
    expect(COMBO.hits[2]!.move).toBeLessThan(COMBO.hits[0]!.move);
  });
  it('[CD-11] bấm lùi thì không bị cú lao kéo về phía quái; bấm tới thì không chậm hơn cú lao', () => {
    const back = start(0, 3.2, { mz: 1 });
    const z = back.w.player.z;
    run(back.w, COMBO.hits[0]!.at, { mz: 1 });
    expect(back.w.player.z).toBeGreaterThan(z + 0.4);
    const still = start(0, 3.2);
    const fwd = start(0, 3.2, { mz: -1 });
    run(still.w, 0.1);
    run(fwd.w, 0.1, { mz: -1 });
    expect(fwd.w.player.z).toBeLessThanOrEqual(still.w.player.z + 0.001);
  });
  it('[CD-11] không bấm di chuyển thì vẫn lao tới như cũ và dừng khi đòn chạm', () => {
    const { w } = start(0, 3.2);
    const z = w.player.z;
    run(w, COMBO.hits[0]!.at + STEP);
    expect(z - w.player.z).toBeGreaterThan(0.8);
    expect(z - w.player.z).toBeLessThan(COMBO.hits[0]!.lunge + 0.15);
    expect(speedOf(w, {}).v).toBe(0);
  });

  it('[CD-12] vừa lùi hoặc đi ngang vừa đánh: mặt hướng vào quái, đòn trúng', () => {
    for (const [mx, mz] of [[0, 1], [1, 0], [-1, 0], [0.7, 0.7]] as const) {
      const { w, e } = dummyAhead(1.6);
      const ev = run(w, STEP, { mx, mz, attack: true });
      ev.push(...run(w, COMBO.hits[0]!.at + STEP, { mx, mz }));
      expect(ev.filter((x) => x.type === 'hit'), `${mx},${mz}`).toHaveLength(1);
      expect(Math.abs(angleDiff(w.player.yaw, yawTo(w.player, e)))).toBeLessThan(0.5);
    }
  });
  it('[CD-12] vòng quanh quái cả vòng mà camera đứng yên: mọi đòn đều trúng', () => {
    const { w, e } = dummyAhead(1.8);
    let hits = 0;
    let swings = 0;
    let turned = 0;
    let was = yawTo(e, w.player);
    for (let i = 0; i < 60 * 6; i++) {
      const a = yawTo(e, w.player);
      turned += Math.abs(angleDiff(was, a));
      was = a;
      const pull = dist(e, w.player) > 1.9 ? 0.35 : 0;
      const ev = run(w, STEP, { mx: Math.sin(a + Math.PI / 2 + pull), mz: Math.cos(a + Math.PI / 2 + pull), attackHeld: true, attack: i % 13 === 0 });
      hits += ev.filter((x) => x.type === 'hit').length;
      swings += ev.filter((x) => x.type === 'swing').length;
      if (i > 5 && w.player.state === 'attack') expect(Math.abs(angleDiff(w.player.yaw, yawTo(w.player, e)))).toBeLessThan(0.6);
    }
    expect(turned).toBeGreaterThan(TAU);
    expect(swings).toBeGreaterThan(9);
    expect(hits).toBeGreaterThanOrEqual(swings - 1);
  });
  it('[CD-12] chạy khỏi quái ở sau lưng, camera cũng nhìn đi chỗ khác, thì đánh theo hướng chạy', () => {
    const { w, e } = dummyAhead(3);
    w.player.yaw = 0;
    run(w, 0.3, { mz: 1, aim: 0 });
    run(w, 0.2, { mz: 1, aim: 0, attack: true });
    expect(Math.abs(angleDiff(w.player.yaw, 0))).toBeLessThan(0.1);
    expect(e.hp).toBe(e.maxHp);
  });

  it.each([0, 1, 2])('[CD-13] đòn %i đã chạm rồi chỉ di chuyển thì chạy đủ tốc độ ngay; đòn chưa chạm thì không hủy', (stage) => {
    const h = COMBO.hits[stage]!;
    const { w } = start(stage, 1.6, { mx: 1 });
    const n = Math.ceil(h.at / STEP - 1e-6);
    for (let i = 1; i < n; i++) {
      run(w, STEP, { mx: 1 });
      expect(w.player.state, `bước ${i}`).toBe('attack');
    }
    const ev = run(w, STEP, { mx: 1 });
    expect(ev.some((x) => x.type === 'hit')).toBe(true);
    expect(speedOf(w, { mx: 1 }).v).toBeCloseTo(PLAYER.speed, 1);
    expect(w.player.state).toBe('free');
  });
  it('[CD-13] đứng yên thì phần thu đòn vẫn chạy hết', () => {
    const { w } = start(2, 1.6);
    run(w, COMBO.hits[2]!.dur - 0.05);
    expect(w.player.state).toBe('attack');
  });
  it('[CD-13] cắt thu đòn thì chuỗi vẫn giữ đúng cửa sổ cũ, quá lâu thì về đòn 1', () => {
    const next = (wait: number) => {
      const { w } = start(0, 1.6, { mx: 1 });
      run(w, wait, { mx: 1 });
      const ev = run(w, 0.3, { mx: 1, attack: true }).find((x) => x.type === 'swing');
      return ev?.type === 'swing' ? ev.stage : -1;
    };
    const end = COMBO.hits[0]!.dur + COMBO.window;
    expect(next(0.4)).toBe(1);
    expect(next(end - 0.08)).toBe(1);
    expect(next(end + 0.08)).toBe(0);
  });

  it('[CD-14] mẹo chạy cắt thu đòn rồi đánh liên tục không nhanh hơn đứng đánh', () => {
    const gaps = (mode: (i: number) => Parameters<typeof run>[2]) => {
      const { w } = dummyAhead(1.6);
      const at: { n: number; stage: number }[] = [];
      for (let i = 0; i < 60 * 8; i++) for (const e of run(w, STEP, mode(i))) if (e.type === 'swing') at.push({ n: i, stage: e.stage });
      return at.slice(1).map((s, k) => ({ stage: at[k]!.stage, t: s.n - at[k]!.n }));
    };
    const still = gaps(() => ({ attack: true }));
    const tricks = [
      gaps(() => ({ mx: 1, attack: true })),
      gaps((i) => ({ mx: i % 2 ? 1 : -1, attack: i % 2 === 0 })),
      gaps((i) => (i % 3 ? { mz: 1 } : { attack: true })),
      gaps((i) => ({ mx: Math.sin(i), mz: Math.cos(i), attack: i % 5 === 0, attackHeld: i % 7 < 3 })),
    ];
    for (const g of tricks) {
      expect(g.length).toBeGreaterThan(8);
      expect(g.length).toBeLessThanOrEqual(still.length);
      for (const { stage, t } of g) {
        expect(t * STEP).toBeGreaterThanOrEqual(COMBO.hits[stage]!.dur);
        expect(t).toBeGreaterThanOrEqual(still.find((s) => s.stage === stage)!.t);
      }
    }
  });

  it('[CD-15] giữ chuột vừa chạy: đòn ra đều như đứng yên, không lẫn động tác chạy cả người', () => {
    // Đúng nhịp của `Controls`: giữ chuột thì cứ hơn 0,2 giây lại có một lần bấm.
    const hold = (mx: number) => {
      const w = makeWorld();
      const at: number[] = [];
      const anims = new Set<string>();
      let slow = 99;
      for (let i = 0; i < 60 * 4; i++) {
        const x = w.player.x;
        const z = w.player.z;
        const a = i * 0.02;
        const ev = run(w, STEP, { mx: Math.sin(a) * mx, mz: Math.cos(a) * mx, attack: i % 13 === 0, attackHeld: true });
        if (ev.some((e) => e.type === 'swing')) at.push(i);
        if (i > 1) anims.add(w.player.anim.name);
        if (i > 1) slow = Math.min(slow, Math.hypot(w.player.x - x, w.player.z - z) / STEP);
      }
      return { at, anims, slow };
    };
    const run1 = hold(1);
    expect(run1.at).toEqual(hold(0).at);
    expect([...run1.anims].sort()).toEqual(['atk1', 'atk2', 'atk3']);
    expect(run1.slow).toBeGreaterThan(PLAYER.speed * COMBO.hits[2]!.move - 0.05);
  });

  it('[CD-03] vừa đi vừa đánh thì né và chiêu vẫn cắt đòn như cũ', () => {
    const { w } = start(0, 1.6, { mx: 1 });
    expect(run(w, STEP, { mx: 1, dodge: true }).some((e) => e.type === 'dodge')).toBe(true);
    const s = start(0, 1.6, { mx: 1 });
    expect(run(s.w, 0.1, { mx: 1, q: true }).some((e) => e.type === 'skill')).toBe(false);
    expect(run(s.w, 0.1, { mx: 1 }).some((e) => e.type === 'skill')).toBe(true);
  });
});
