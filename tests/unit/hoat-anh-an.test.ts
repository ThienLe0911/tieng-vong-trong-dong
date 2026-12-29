import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COMBO } from '../../src/core/data/balance.ts';
import { HeroBody } from '../../src/render/hero.ts';
import { gaps, puppet, type Frame } from './do-quai.ts';
import { apron, buried, DT, jumps, LOOSE, rig, slip, strike, type Rig } from './do-dong-tac.ts';

const AN = 'public/models/an.glb';
const make = () => rig(AN, (root, find) => new HeroBody(root, find));
const WAYS = [0, 45, 90, 135, 180, -135, -90, -45];
/** Động tác một lần, đúng thời gian của luật chơi. */
const ACTS: [string, number][] = [['dodge', 0.38], ['q', 0.58], ['e', 0.55], ['r', 0.28], ['f', 0.55], ['hit', 0.26]];
const lowest = (r: Rig) => Math.min(...r.feet().flat().map((p) => p.y));
const still = (r: Rig, s = 0.5) => {
  r.head(0, 0);
  r.body.play('idle', 0, 0.13);
  r.run(s);
};

describe('Bộ xương của An', () => {
  it('[HA-21] có cổ, hai vai, hai bàn chân và xương phụ cho tóc, khăn, thắt lưng, tạp dề', async () => {
    const r = await make();
    for (const n of ['neck', 'shoulderL', 'shoulderR', 'footL', 'footR', 'hair', 'nape', 'lockL', 'lockR', 'bandL1', 'bandL2', 'bandR1', 'bandR2', 'sashL1', 'sashL2', 'sashR1', 'sashR2', 'apronL', 'apronR']) expect(r.names, n).toContain(n);
    // Xương phụ do lò xo điều khiển, không được có sẵn chuyển động trong file.
    for (const c of r.g.animations) for (const t of c.tracks) expect(LOOSE.test(t.name), `${c.name} ${t.name}`).toBe(false);
  });
});

describe('Bàn chân bám đất', () => {
  it.each(WAYS)('[HA-22] chạy và vừa đi vừa đánh hướng %i°: chân chạm đất không trượt', async (deg) => {
    const run = slip(await make(), deg, 1);
    expect(run.touch).toBeGreaterThan(40);
    expect(run.slip).toBeLessThan(0.03);
    const atk = slip(await make(), deg, COMBO.hits[0]!.move, 'swing');
    expect(atk.touch).toBeGreaterThan(40);
    expect(atk.slip).toBeLessThan(0.08);
  });
  it('[HA-22] đi chậm cũng không trượt', async () => {
    for (const deg of [0, 90, 180]) expect(slip(await make(), deg, 0.4).slip).toBeLessThan(0.03);
  });
  it('[HA-22] đế giày không lún ở mọi động tác và mọi hướng đi', async () => {
    const r = await make();
    let low = 9;
    const look = () => { low = Math.min(low, lowest(r)); };
    for (const deg of WAYS) {
      r.head(deg, 1);
      r.body.play('run', 0, 0.13);
      r.run(0.6, look);
      COMBO.hits.forEach((h, i) => {
        r.head(deg, h.move);
        r.body.play(`atk${i + 1}`, h.dur, 0.13);
        r.run(h.dur, look);
      });
    }
    r.head(0, 0);
    COMBO.hits.forEach((h, i) => {
      r.body.play(`atk${i + 1}`, h.dur, 0.13);
      r.run(h.dur, look);
    });
    expect(low).toBeGreaterThan(-0.01);
    for (const [n, dur] of ACTS) {
      still(r);
      low = 9;
      r.body.play(n, dur, 0.13);
      r.run(dur + 0.3, look);
      expect(low, n).toBeGreaterThan(n === 'dodge' || n === 'q' ? -0.04 : -0.01);
    }
  });
  it('[HA-22] bị tường chặn thì chân vẫn bước tại chỗ, người không lệch khỏi chân', async () => {
    const r = await make();
    r.body.stride({ x: 0, z: 6.2 });
    r.body.play('run', 0, 0.13);
    const z: number[] = [];
    for (let i = 0; i < 180; i++) {
      r.body.update(DT);
      r.world.updateMatrixWorld(true);
      if (i > 60) z.push(r.feet()[0]![4]!.z);
    }
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(0.4);
    expect(Math.max(...z.map(Math.abs))).toBeLessThan(0.9);
  });
});

describe('Chuyển động liền mạch', () => {
  let all: ReturnType<typeof jumps>;
  beforeAll(async () => { all = jumps(await make()); });
  const cap = (n: string, swing: boolean) => {
    if (LOOSE.test(n) || n.startsWith('apron')) return 0.5;
    if (n === 'handR') return swing ? 0.9 : 1;
    if (/^(leg|shin|foot)/.test(n)) return swing ? 0.5 : 0.65;
    if (/^(arm|fore|hand)/.test(n)) return swing ? 0.6 : 0.75;
    return swing ? 0.3 : 0.35;
  };
  it('[HA-23] không khớp nào nhảy góc khi chạy, đánh, đổi hướng, dừng, lướt, dùng chiêu, trúng đòn', () => {
    for (const [n, [a, at]] of Object.entries(all.calm)) expect(a, `${n} lúc ${at}`).toBeLessThan(cap(n, false));
  });
  it('[HA-23] pha vung nhanh nhưng có trần riêng', () => {
    for (const [n, [a, at]] of Object.entries(all.swing)) expect(a, `${n} lúc ${at}`).toBeLessThan(cap(n, true));
  });
  it('[HA-23] xoay người tại chỗ và rẽ gấp lúc chạy: chân không giật, hông nghiêng vào trong', async () => {
    const r = await make();
    r.head(0, 1);
    r.body.play('run', 0, 0.13);
    r.run(0.6);
    let last = r.names.map((n) => r.bone(n).quaternion.clone());
    let lean = 0;
    r.run(0.5, () => {
      const now = r.names.map((n) => r.bone(n).quaternion.clone());
      now.forEach((q, i) => { if (/^(hips|leg|shin|foot)/.test(r.names[i]!)) expect(q.angleTo(last[i]!), r.names[i]).toBeLessThan(0.65); });
      last = now;
      r.world.rotation.y += 5 * DT;
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(r.bone('hips').quaternion);
      lean += up.x / 30;
    });
    // Rẽ trái thì người nghiêng sang trái (+x là bên trái của An).
    expect(lean).toBeGreaterThan(0.03);
  });
});

describe('Đòn đánh', () => {
  it.each([null, 0, 90, 180, -90])('[HA-24] đi hướng %s: lúc tính trúng, đầu dùi ở trước mặt', async (deg) => {
    for (let i = 0; i < 3; i++) {
      const s = strike(await make(), i, deg);
      const name = `đòn ${i + 1}`;
      expect(s.at.z, name).toBeGreaterThan(1);
      expect(Math.abs(s.at.x), name).toBeLessThan(0.6);
      expect(s.at.y, name).toBeLessThan(1.5);
      if (i < 2) {
        expect(s.from, name).toBeLessThan(0);
        expect(s.to, name).toBeGreaterThan(0);
      } else expect(s.at.y, name).toBeLessThan(0.4);
    }
  });
  it('[HA-24] đầu dùi không chìm dưới đất ở đòn 3 và Nhịp Lửa', async () => {
    for (const [n, dur] of [['atk3', 0.62], ['q', 0.58]] as const) {
      const r = await make();
      still(r);
      let low = 9;
      r.body.play(n, dur, 0.13);
      r.run(dur, () => { low = Math.min(low, r.mallet().y); });
      expect(low, n).toBeGreaterThan(0);
      expect(low, n).toBeLessThan(0.3);
    }
  });
  it('[HA-24] cuối đòn này là đầu đòn sau', async () => {
    const r = await make();
    const at = (name: string, end: boolean) => {
      const c = r.g.animations.find((x) => x.name === name)!;
      const m = new THREE.AnimationMixer(r.g.scene);
      const a = m.clipAction(c);
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
      a.play();
      m.update(end ? c.duration : 0);
      const out = new Map(r.names.map((n) => [n, r.bone(n).quaternion.clone()]));
      m.stopAllAction();
      return out;
    };
    for (const [a, b] of [['atk1', 'atk2'], ['atk2', 'atk3']] as const) {
      const [x, y] = [at(a, true), at(b, false)];
      for (const n of r.names) expect(x.get(n)!.angleTo(y.get(n)!), `${a} ${b} ${n}`).toBeLessThan(0.03);
    }
  });
});

describe('Tay, tạp dề, tóc và khăn', () => {
  it('[HA-25] tay không cắm vào thân ở mọi động tác, mọi hướng đi', async () => {
    const r = await make();
    const look = (at: string) => () => { expect(buried(r), at).toBeLessThan(0.01); };
    for (const deg of WAYS) {
      r.head(deg, 1);
      r.body.play('run', 0, 0.13);
      r.run(0.6, look(`chạy ${deg}`));
      COMBO.hits.forEach((h, i) => {
        r.head(deg, h.move);
        r.body.play(`atk${i + 1}`, h.dur, 0.13);
        r.run(h.dur, look(`atk${i + 1} ${deg}`));
      });
    }
    for (const [n, dur] of ACTS) {
      still(r);
      r.body.play(n, dur, 0.13);
      r.run(dur + 0.3, look(n));
    }
  });
  it('[HA-25] đùi và gối không lòi ra trước mặt vải tạp dề: chạy tám hướng, vừa đi vừa đánh, né, ba đòn, bốn chiêu', async () => {
    const r = await make();
    const count = apron(r);
    const bad = new Map<string, number>();
    // Mỗi khung hình 1/60 giây đều đo; một động tác chỉ ghi chỗ tệ nhất.
    const look = (at: string) => () => {
      const c = count();
      if (c.count) bad.set(at, Math.max(bad.get(at) ?? 0, c.count));
    };
    still(r);
    look('đứng')();
    for (const deg of WAYS) {
      r.head(deg, 1);
      r.body.play('run', 0, 0.13);
      r.run(0.8, look(`chạy ${deg}`));
      COMBO.hits.forEach((h, i) => {
        r.head(deg, h.move);
        r.body.play(`atk${i + 1}`, h.dur, 0.13);
        r.run(h.dur, look(`atk${i + 1} ${deg}`));
      });
    }
    for (const [n, dur] of ACTS) {
      still(r);
      r.body.play(n, dur, 0.13);
      r.run(dur + 0.3, look(n));
    }
    expect(Object.fromEntries(bad)).toEqual({});
  });
  it('[HA-26] chạy thì đuôi thắt lưng và dải khăn bay về sau, dừng thì rủ xuống và lắng', async () => {
    const r = await make();
    const back = (n: string) => {
      const d = new THREE.Vector3(0, -1, 0).applyQuaternion(r.bone(n).getWorldQuaternion(new THREE.Quaternion()));
      return Math.atan2(-d.z, -d.y);
    };
    still(r, 2);
    const rest = ['sashL1', 'sashR1', 'bandL1'].map(back);
    r.head(0, 1);
    r.body.play('run', 0, 0.13);
    r.run(1);
    ['sashL1', 'sashR1', 'bandL1'].forEach((n, i) => expect(back(n), n).toBeGreaterThan(rest[i]! + 0.25));
    still(r, 2);
    let last = r.names.filter((n) => LOOSE.test(n)).map((n) => r.bone(n).getWorldQuaternion(new THREE.Quaternion()));
    r.run(0.5, () => {
      const now = r.names.filter((n) => LOOSE.test(n)).map((n) => r.bone(n).getWorldQuaternion(new THREE.Quaternion()));
      now.forEach((q, i) => expect(q.angleTo(last[i]!)).toBeLessThan(0.01));
      last = now;
    });
  });
  it('[HA-26] khung hình tụt, tạm dừng, hồi sinh ở chỗ khác: không khớp nào hỏng, xương phụ vẫn trong giới hạn', async () => {
    const r = await make();
    const loose = r.names.filter((n) => LOOSE.test(n));
    const ok = () => {
      for (const n of r.names) expect(r.bone(n).quaternion.toArray().every(Number.isFinite), n).toBe(true);
      expect(r.bone('hips').position.toArray().every(Number.isFinite)).toBe(true);
      for (const n of loose) expect(2 * Math.acos(Math.min(1, Math.abs(r.bone(n).quaternion.w))), n).toBeLessThan(2.4);
    };
    for (const dt of [0.1, 0.2, 1 / 15, 0.0001, 1 / 144]) {
      for (const [n, deg] of [['run', 0], ['atk1', 180], ['atk2', 90], ['dodge', 0], ['q', 0], ['hit', 0], ['idle', 0]] as const) {
        r.head(deg, n === 'run' ? 1 : n.startsWith('atk') ? 0.7 : 0);
        r.body.play(n, n === 'run' || n === 'idle' ? 0 : 0.4, 0.13);
        r.run(dt * 12, ok, dt);
      }
    }
    // Hồi sinh ở xa: tóc và khăn về chỗ nghỉ ngay, không quật một vòng.
    still(r, 1);
    const was = loose.map((n) => r.bone(n).quaternion.clone());
    r.warp(40, -25);
    r.body.play('idle', 0, 0.13);
    r.run(DT, ok);
    loose.forEach((n, i) => expect(r.bone(n).quaternion.angleTo(was[i]!), n).toBeLessThan(0.25));
    expect(lowest(r)).toBeGreaterThan(-0.01);
    r.run(0.3, ok);
    expect(Math.hypot(r.feet()[0]![2]!.x - 40, r.feet()[0]![2]!.z + 25)).toBeLessThan(0.6);
  });
});

describe('Khớp liền', () => {
  it('[HA-33] khối rời úp lên nhau ở khớp thì không hở ra: chạy, ba đòn, né, bốn chiêu, trúng đòn, gục', async () => {
    const p = await puppet(AN, (root, find) => new HeroBody(root, find), false);
    const g = gaps(p, LOOSE);
    expect(g.count).toBeGreaterThan(20);
    const acts: [string, number, number][] = [['run', 0, 0.8], ...COMBO.hits.map((h, i): [string, number, number] => [`atk${i + 1}`, h.dur, h.dur]), ...ACTS.map(([n, d]): [string, number, number] => [n, d, d + 0.2]), ['die', 1.6, 2]];
    const frames: Frame[] = [];
    let [t, z] = [0, 0];
    acts.forEach(([name, dur, s], seq) => {
      for (let i = 0; i < Math.round(s / DT); i++) {
        if (name === 'run') z += 6 * DT;
        frames.push({ t: (t += DT), x: 0, z, yaw: 0, slide: false, scale: 1, anim: { name, seq, dur } });
      }
    });
    let worst = [0, ''] as [number, string];
    p.roll({ name: 'An', hits: [], frames }, (f, i) => {
      if (i % 3) return;
      const [v, at] = g.worst();
      if (v > worst[0]) worst = [v, `${at} ở ${f.anim.name} ${f.t.toFixed(2)}`];
    });
    expect(worst[0], worst[1]).toBeLessThan(0.25);
  }, 60_000);
});
