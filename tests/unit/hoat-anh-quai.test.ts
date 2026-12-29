/** Hoạt ảnh 6 boss và 5 quái (CHG-09): đo trên lưới đã biến dạng, trong trận do luật chơi thật chạy ra. */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYS } from '../../src/render/beat.ts';
import { FRAMES, bodyOf } from '../../src/render/beasts.ts';
import { STEP, type BossId, type EnemyKind } from '../../src/core/data/balance.ts';
import { BOSS_IDS, bare, bossStory, bossTakes, bossWalk, enemyTake, gaps, grounded, inside, jolts, landing, lowest, points, puppet, type Puppet, type Take } from './do-quai.ts';

const DIR = 'public/models/';
const KINDS: EnemyKind[] = ['ma-re', 'nam-cam', 'bong-cao', 'linh-vo-oc', 'tuong-dat'];
const ALL = [...BOSS_IDS, ...KINDS];
const isBoss = (id: string): id is BossId => (BOSS_IDS as string[]).includes(id);

interface Beast {
  /** Điểm chạm của đòn: xương và chỗ trên xương đó. */
  tips: [string, [number, number, number]][];
  /** Đòn có cú vung phải khớp, theo tên vùng đỏ hoặc đạn. */
  blows: RegExp;
  /** Thân, và các phần không được cắm vào thân. */
  torso: string[];
  limbs: RegExp;
  /** Khớp không đo khe hở. */
  sewn?: RegExp;
  /** Sống dưới nước: ngập nửa mình, lặn hẳn được, nên không có mặt đất để chìm. */
  swims?: boolean;
}
const both = (bone: string, x: number, y: number, z: number): Beast['tips'] => [[`${bone}L`, [x, y, z]], [`${bone}R`, [-x, y, z]]];
const TRUNK = ['hips', 'spine', 'chest'];
const B: Record<string, Beast> = {
  'moc-tinh': { tips: both('hand', 0, -1, 0.3), blows: /./, torso: TRUNK, limbs: /^(fore|hand|f\d)/ },
  // Chân ở trong váy, đo ở ca riêng.
  'ho-tinh': { tips: both('hand', 0, -0.2, 0), blows: /^(luot|cao|lua-xanh|chin-duoi)$/, torso: TRUNK, limbs: /^(fore|hand)/, sewn: /^(shin|foot)/ },
  // Đầu búa.
  'cu-tram': { tips: [['handR', [0, 0, 1.6]]], blows: /./, torso: TRUNK, limbs: /^(fore|hand)/ },
  // Hàm dưới và vây đuôi.
  'ngu-tinh': { tips: [['ham', [0, -0.6, 2.2]], ['duoi', [0, 0, -1.7]]], blows: /./, torso: ['co', 'than', 'd0'], limbs: /^(d3|duoi|vi|vay|mep)/, swims: true },
  // Hai bàn tay dài.
  // Khuỷu là một ống sương liền.
  'man-cam': { tips: both('tay', 0, -1, 0.6), blows: /./, torso: ['than', 'nguc'], limbs: /^(tay|ngon)/, sewn: /^khuyu/ },
  'ma-re': { tips: both('hand', 0, -0.25, 0), blows: /./, torso: TRUNK, limbs: /^(fore|hand)/ },
  // Mõm và hai chân trước.
  'bong-cao': { tips: [['head', [0, 0, 0.3]], ['footFL', [0, 0, 0.05]], ['footFR', [0, 0, 0.05]]], blows: /./, torso: ['hips', 'spine', 'chest'], limbs: /^(l[FB]|foot|tip)/ },
  // Nổ tại chỗ, không có cú vung; nhịp phồng đo ở ca riêng.
  'nam-cam': { tips: [['mu', [0, 0.4, 0]]], blows: /^$/, torso: ['root', 'eo'], limbs: /^(tay|vanh|con)/ },
  // Mũi giáo.
  'linh-vo-oc': { tips: [['handR', [0, 0, 1.3]]], blows: /./, torso: TRUNK, limbs: /^(foreR|handR)/ },
  'tuong-dat': { tips: both('hand', 0, -0.25, 0), blows: /./, torso: TRUNK, limbs: /^(fore|hand)/ },
  // Chân ở trong váy, đo ở ca riêng.
  'vo-thanh': { tips: both('hand', 0, -0.2, 0), blows: /./, torso: TRUNK, limbs: /^(fore|hand)/, sewn: /^(shin|foot)/ },
};

const takes = (id: string): Take[] => (isBoss(id) ? [bossWalk(id), ...bossTakes(id), bossStory(id)] : [enemyTake(id as EnemyKind)]);

describe.each(Object.keys(B))('%s', (id) => {
  const beast = B[id]!;
  const F = FRAMES[id]!;
  let p: Puppet;
  let list: Take[];
  beforeAll(async () => {
    p = await puppet(`${DIR}${id}.glb`, (r, f) => bodyOf(id, r, f), isBoss(id));
    list = takes(id);
  });

  it.runIf(F.legs.length > 0)('[HA-27] bàn chân bám đất lúc đi và lúc ra đòn', () => {
    const ground = grounded(p, F.legs.map((l) => new RegExp(`^(${l.bones[1]}|${l.bones[2]})$`)), 0.012 * F.k);
    const walk = [0, 0] as [number, number];
    const still = [0, 0] as [number, number];
    for (const take of list) {
      ground.reset();
      let last: THREE.Vector3 | null = null;
      p.roll(take, (f) => {
        const slid = ground.look();
        const at = p.world.position.clone();
        const gone = last ? at.distanceTo(last) : 0;
        last = at;
        if (f.scale < 1 || f.slide || f.anim.name === 'die') return;
        for (const s of slid) {
          if (s === null) continue;
          if (f.anim.name === 'run' || f.anim.name === 'walk') {
            if (gone > 0.004) [walk[0], walk[1]] = [walk[0] + s, walk[1] + gone];
          } else if (gone < 0.002) [still[0], still[1]] = [still[0] + s, still[1] + 1 / 60];
        }
      });
    }
    expect(walk[1], 'có đi').toBeGreaterThan(3);
    expect(walk[0] / walk[1], 'trượt lúc đi').toBeLessThan(0.08);
    expect(still[0] / still[1], 'trôi lúc đứng (m/giây)').toBeLessThan(0.02 * Math.max(1, F.k));
  });

  it('[HA-28] đổi động tác giữ đà, không khớp nào giật', () => {
    const loose = new RegExp(`^(${F.strands.map((s) => s.bone).join('|')}|-)$`);
    const j = jolts(p, loose);
    for (const take of list) {
      j.reset();
      let at: THREE.Vector3 | null = null;
      let dash = -1;
      // Pha vung quanh lúc trúng đòn thì được phép nhanh. Boss bị luật chơi dời sang chỗ khác tức thì (trên 18 m/giây) thì không có đà để giữ.
      p.roll(take, (f) => {
        const gone = at ? at.distanceTo(p.world.position) > 0.3 : false;
        at = p.world.position.clone();
        // Hãm lại sau cú lao cũng là một phần của cú vung.
        if (gone || f.slide) dash = f.t;
        if (f.t < dash + 0.1 || take.hits.some((h) => f.t > h.t - 0.4 && f.t < h.t + 0.12)) j.reset();
        else j.look(`${take.name} ${f.anim.name} ${f.t.toFixed(2)}`);
      });
    }
    // Thú bốn chân phi nước đại 0,42 giây một vòng: riêng khớp chân, mức đổi tốc tự nhiên tăng theo bình phương nhịp chân so với nhịp 0,6 giây.
    const legs = new Set(F.legs.flatMap((l) => l.bones));
    const quick = F.legs.length > 2 ? (0.6 / F.steps.cycle[1]) ** 2 : 1;
    for (const [bone, [v, at]] of Object.entries(j.jerk)) expect(v, `${bone} ở ${at}`).toBeLessThan(0.25 * (legs.has(bone) ? quick : 1));
  });

  it('[HA-29] cú vung chạm đích đúng lúc luật chơi tính trúng', () => {
    let seen = 0;
    for (const take of list) {
      const paths = beast.tips.map(() => [] as { t: number; p: THREE.Vector3 }[]);
      p.roll(take, (f) => beast.tips.forEach(([b, o], i) => paths[i]!.push({ t: f.t, p: p.world.worldToLocal(p.bone(b).localToWorld(new THREE.Vector3(...o))) })));
      for (const [n, h] of take.hits.entries()) {
        // Nhiều vùng đỏ nổ liền nhau là của cùng một nhịp.
        if (!beast.blows.test(h.kind) || h.t - (take.hits[n - 1]?.t ?? 0) < 0.12) continue;
        const best = paths.map((q, i) => ({ i, ...landing(q, h.t, 0.35, 0.02) })).reduce((a, b) => (b.speed > a.speed ? b : a));
        expect(best.speed, `${take.name} ${h.kind} ${h.t.toFixed(2)} có cú vung`).toBeGreaterThan(3);
        expect(Math.abs(best.off), `${take.name} ${h.kind} ${h.t.toFixed(2)} lệch nhịp, tốc độ ${best.speed.toFixed(0)}, điểm ${best.i}`).toBeLessThan(0.08);
        seen++;
      }
    }
    if (id !== 'nam-cam') expect(seen).toBeGreaterThan(0);
  });

  it('[HA-29] bảng mốc giờ của phần vẽ khớp với luật chơi', () => {
    for (const take of list) for (const h of take.hits) {
      if (!beast.blows.test(h.kind)) continue;
      const now = take.frames.findLast((f) => f.t < h.t + STEP / 2)!.anim;
      const begun = take.frames.find((f) => f.anim.seq === now.seq && f.anim.name === now.name)!.t - STEP;
      const play = PLAYS[id]?.[now.name];
      const at = (typeof play?.at === 'function' ? play.at(now.dur) : play?.at) ?? [];
      expect(Math.min(...at.map((t) => Math.abs(t - (h.t - begun)))), `${take.name} ${h.kind}: trúng sau ${(h.t - begun).toFixed(2)} giây của ${now.name}`).toBeLessThan(0.07);
    }
  });

  it('[HA-29] lấy đà thấy rõ từ 60% đầu của thời gian báo trước', () => {
    const loose = new Set(F.strands.map((s) => s.bone));
    const main = p.names.filter((n) => !loose.has(n));
    const pose = () => main.map((n) => p.world.worldToLocal(p.bone(n).getWorldPosition(new THREE.Vector3())));
    let seen = 0;
    for (const take of list) {
      const h = take.hits[0];
      if (!h) continue;
      const now = take.frames.findLast((f) => f.t < h.t + STEP / 2)!.anim;
      const begun = take.frames.find((f) => f.anim.seq === now.seq && f.anim.name === now.name)!.t;
      // Đòn nối ngay sau một động tác lấy đà khác thì đo ở động tác đó.
      if (h.t - begun < 0.3) continue;
      // Dáng đứng thở trước đó một giây làm mốc.
      let rest: THREE.Vector3[] | null = null;
      let far = 0;
      p.roll(take, (f) => {
        if (f.anim.name === 'idle' || f.anim.name === 'run' || !rest) rest = f.t < begun ? pose() : rest;
        if (rest && f.t >= begun && f.t <= begun + 0.6 * (h.t - begun)) far = Math.max(...pose().map((q, i) => q.distanceTo(rest![i]!)));
      });
      expect(far / p.height, `${take.name} ${now.name}`).toBeGreaterThan(0.12);
      seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('[HA-31] phần mềm có góc tối đa, dừng thì lắng, khung hình tụt cũng không vỡ', () => {
    expect(F.strands.length).toBeGreaterThan(0);
    for (const s of F.strands) expect(p.names, s.bone).toContain(s.bone);
    const still: Take = { name: 'đứng yên', hits: [], frames: Array.from({ length: 420 }, (_, i) => ({ t: (i + 1) * STEP, x: i < 60 ? i * 0.08 : 4.8, z: 0, yaw: i < 60 ? 1.2 : 0, slide: false, scale: 1, anim: { name: 'idle', seq: 0, dur: 0 } })) };
    const spin = new Map<string, number>();
    for (const dt of [1 / 60, 1 / 9]) {
      const last = new Map<string, THREE.Quaternion>();
      p.roll(still, (f) => {
        for (const s of F.strands) {
          const q = p.bone(s.bone).quaternion.clone();
          expect(Number.isFinite(q.x + q.y + q.z + q.w), s.bone).toBe(true);
          if (dt < 0.02 && f.t > 6) spin.set(s.bone, Math.max(spin.get(s.bone) ?? 0, last.get(s.bone)?.angleTo(q) ?? 0));
          last.set(s.bone, q);
        }
      }, dt);
    }
    for (const [bone, v] of spin) expect(v * 60, `${bone} còn rung (radian/giây)`).toBeLessThan(0.6);
  });

  it('[HA-33] khối rời úp lên nhau ở khớp thì không hở ra ở mọi động tác', () => {
    const soft = new RegExp(`^(${F.strands.filter((x) => !/^(trong|d\d|duoi)/.test(x.bone)).map((x) => x.bone).join('|')})$`);
    const g = gaps(p, beast.sewn ? new RegExp(`${soft.source}|${beast.sewn.source}`) : soft);
    expect(g.count).toBeGreaterThan(5);
    let worst = [0, ''] as [number, string];
    for (const take of list) p.roll(take, (f, i) => {
      if (i % 8 || f.scale < 1 || (id === 'man-cam' && f.anim.name === 'die')) return;
      // Dáng đi và đứng đã đo ở cảnh đầu.
      if (isBoss(id) && take !== list[0] && /^(run|idle)$/.test(f.anim.name)) return;
      const [v, at] = g.worst();
      if (v > worst[0]) worst = [v, `${at} ở ${take.name} ${f.anim.name} ${f.t.toFixed(2)}`];
    });
    // Phần tư số hướng nhìn từ trong khớp ra mà không gặp vỏ thì mắt thấy khe.
    expect(worst[0], worst[1]).toBeLessThan(0.25);
  }, 120_000);

  it('[HA-32] không chìm xuống đất', () => {
    // Cùng mốc với HA-03.
    const h = p.height;
    if (beast.swims) {
      // Lúc lấy đà thì phải thấy được: đầu hoặc đuôi nhô cao khỏi mặt nước trước khi trúng đòn ít nhất nửa giây.
      for (const take of list) for (const hit of take.hits) {
        let top = -9;
        p.roll(take, (f) => { if (f.t > hit.t - 0.6 && f.t < hit.t - 0.5) top = Math.max(top, ...beast.tips.map(([b, o]) => p.bone(b).localToWorld(new THREE.Vector3(...o)).y)); });
        expect(top, `${take.name} ${hit.kind}`).toBeGreaterThan(1);
      }
      return;
    }
    for (const take of list) p.roll(take, (f, i) => {
      if (i % 6 || f.scale < 1) return;
      expect(lowest(p, /lua|bong/), `${take.name} ${f.anim.name} ${f.t.toFixed(2)}`).toBeGreaterThan(-0.04 - 0.05 * h);
    });
  });
  it('[HA-31] đốt lò xo có góc đích đều được đặt lại mỗi khung hình, không cộng dồn', () => {
    const posed = new Set(p.find('idle')!.tracks.map((t) => t.name.split('.')[0]));
    expect(FRAMES[id]!.strands.filter((s) => s.led && !posed.has(s.bone)).map((s) => s.bone)).toEqual([]);
  });

  it('[HA-32] tay, vũ khí và đuôi không cắm vào thân', () => {
    const body = inside(p, beast.torso, p.height * 0.02);
    const skin = points(p, beast.limbs, 0.8, 3);
    expect(skin.count).toBeGreaterThan(30);
    body.pose();
    const rest = skin.at().map(body.deep);
    let worst = [0, ''] as [number, string];
    for (const take of list) p.roll(take, (f, i) => {
      if (i % 4 || f.scale < 1) return;
      body.pose();
      skin.at().forEach((q, n) => {
        const d = body.deep(q) - rest[n]!;
        if (d > worst[0]) worst = [d, `${take.name} ${f.anim.name} ${f.t.toFixed(2)}`];
      });
    });
    expect(worst[0], worst[1]).toBeLessThan(0.06 * p.height);
  });
});

describe.each(['ngu-tinh', 'man-cam'])('%s', (id) => {
  it('[HA-30] thân uốn liền mạch: sóng chạy từ đốt trước ra đốt sau, đốt nào cũng uốn, không gãy khúc', async () => {
    const p = await puppet(`${DIR}${id}.glb`, (r, f) => bodyOf(id, r, f), true);
    const chain = FRAMES[id]!.wave![0]!.bones;
    const take: Take = { name: 'đi', hits: [], frames: Array.from({ length: 900 }, (_, i) => ({ t: (i + 1) * STEP, x: 0, z: i * 0.04, yaw: 0, slide: false, scale: 1, anim: { name: 'run', seq: 0, dur: 0 } })) };
    const turn = chain.map(() => [] as number[]);
    p.roll(take, (f) => { if (f.t > 3) chain.forEach((n, i) => { const e = new THREE.Euler().setFromQuaternion(p.bone(n).quaternion, 'YXZ'); turn[i]!.push(e.y); }); });
    const flat = turn.map((v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return v.map((x) => x - m); });
    flat.forEach((v, i) => {
      const top = Math.max(...v.map(Math.abs));
      expect(top, `${chain[i]} có uốn`).toBeGreaterThan(0.012);
      expect(top, `${chain[i]} không gãy khúc`).toBeLessThan(0.45);
      if (!i) return;
      // Đốt sau lặp lại đốt trước, trễ một đoạn ngắn: khớp nhau nhất ở độ trễ dương.
      const w = flat[i - 1]!;
      const match = (d: number) => v.slice(120, -120).reduce((a, x, n) => a + x * w[n + 120 - d]!, 0);
      const lag = Array.from({ length: 121 }, (_, d) => d - 60).reduce((a, d) => (match(d) > match(a) ? d : a), 0);
      expect(lag, `${chain[i]} tới sau ${chain[i - 1]}`).toBeGreaterThan(0);
      expect(lag).toBeLessThan(60);
    });
  });
});

describe('nam-cam', () => {
  it('[HA-27] nảy có nén và giãn, lúc chạm đất thì đế đứng yên', async () => {
    const p = await puppet(`${DIR}nam-cam.glb`, (r, f) => bodyOf('nam-cam', r, f), false);
    // Nén thì mép đế loang đều ra mọi phía, nên đo tâm đế.
    const base = () => p.bone('root').getWorldPosition(new THREE.Vector3());
    let was: THREE.Vector3 | null = null;
    const sum = [0, 0, 0];
    const tall: number[] = [];
    let last: THREE.Vector3 | null = null;
    p.roll(enemyTake('nam-cam'), (f) => {
      const now = base();
      const slid = was && Math.max(now.y, was.y) < 0.012 ? Math.hypot(now.x - was.x, now.z - was.z) : null;
      was = now;
      const at = p.world.position.clone();
      const gone = last ? at.distanceTo(last) : 0;
      last = at;
      if (f.scale < 1 || f.anim.name !== 'run') return;
      tall.push(p.bone('root').scale.y);
      if (gone < 0.004) return;
      sum[2]! += gone;
      if (slid !== null) [sum[0], sum[1]] = [sum[0]! + slid, sum[1]! + gone];
    });
    expect(sum[2], 'có đi').toBeGreaterThan(2);
    expect(sum[1]! / sum[2]!, 'phần đường đi lúc chạm đất').toBeGreaterThan(0.15);
    expect(sum[0]! / sum[1]!, 'đế trượt').toBeLessThan(0.08);
    expect(Math.min(...tall), 'nén').toBeLessThan(0.8);
    expect(Math.max(...tall), 'giãn').toBeGreaterThan(1.1);
  });
  it('[HA-30] nảy thì thể tích gần như giữ nguyên', async () => {
    const p = await puppet(`${DIR}nam-cam.glb`, (r, f) => bodyOf('nam-cam', r, f), false);
    p.roll(enemyTake('nam-cam'), (f) => {
      if (f.scale < 1 || f.anim.name !== 'run') return;
      const { x, y, z } = p.bone('root').scale;
      expect(Math.abs(x * y * z - 1), f.t.toFixed(2)).toBeLessThan(0.15);
    });
  });
  it('[HA-29] trước khi nổ thì phồng to dần thấy rõ, to nhất đúng lúc nổ', async () => {
    const p = await puppet(`${DIR}nam-cam.glb`, (r, f) => bodyOf('nam-cam', r, f), false);
    const take = enemyTake('nam-cam');
    const end = take.hits[0]!.t;
    const size: { t: number; w: number }[] = [];
    p.roll(take, (f) => { if (f.anim.name === 'attack') size.push({ t: f.t - end, w: p.bone('root').scale.x }); });
    const at = (t: number) => size.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)).w;
    expect(at(-0.7)).toBeGreaterThan(1.15);
    expect(at(-0.35)).toBeGreaterThan(at(-0.7) + 0.1);
    expect(at(0)).toBeGreaterThan(1.7);
    expect(Math.max(...size.filter((q) => q.t < 0.01).map((q) => q.w)) - at(0)).toBeLessThan(0.05);
  });
});

it('[HA-27] đủ 11 con được đo', () => {
  expect(Object.keys(B).sort()).toEqual([...ALL].sort());
  expect(Object.keys(FRAMES).sort()).toEqual([...ALL].sort());
});

describe.each([['ho-tinh', /nc-vai/], ['vo-thanh', /nc-voan/]] as const)('%s', (id, cloth) => {
  it('[HA-32] ống chân nằm trong lòng váy lúc đi và ra đòn, không thò ra ngoài mặt vải', async () => {
    const p = await puppet(`${DIR}${id}.glb`, (r, f) => bodyOf(id, r, f), true);
    const open = bare(p, cloth);
    let seen = 0;
    const out: string[] = [];
    for (const take of [bossWalk(id), ...bossTakes(id), bossStory(id)]) p.roll(take, (f, i) => {
      // Gục xuống đất thì váy xòe ra, không tính.
      if (i % 4 || f.anim.name === 'die') return;
      seen++;
      if (open() > 2) out.push(`${take.name} ${f.anim.name} ${f.t.toFixed(2)}`);
    });
    // Còn chừa vài khung hình lúc vọt đi: vải chậm hơn chân một nhịp.
    expect(out.length / seen, out.slice(0, 9).join('; ')).toBeLessThan(0.01);
  });
});

it('[HA-31] khăn Vô Thanh cong đều và rủ xuống sau đòn: không gãy khúc, không dựng trên đầu quá lâu', async () => {
  const p = await puppet(`${DIR}vo-thanh.glb`, (r, f) => bodyOf('vo-thanh', r, f), true);
  const at = (bone: string) => p.bone(bone).getWorldPosition(new THREE.Vector3());
  for (const take of bossTakes('vo-thanh')) {
    const up = [0, 0, 0, 0];
    p.roll(take, (f) => up.forEach((_, i) => {
      const [a, b, c] = [at(`sash${i}`), at(`tail${i}`), at(`mut${i}`)] as const;
      const d = p.bone(`mut${i}`).localToWorld(new THREE.Vector3(0, -0.47, -0.04));
      const [u, v, w] = [b.clone().sub(a), c.clone().sub(b), d.clone().sub(c)] as const;
      expect(Math.max(u.angleTo(v), v.angleTo(w)), `${take.name} khăn ${i} ${f.t.toFixed(2)}`).toBeLessThan(1);
      if (d.y > at('head').y + 0.25) up[i]! += 1 / 60;
    }));
    expect(Math.max(...up), `${take.name} dựng trên đầu (giây)`).toBeLessThan(0.5);
  }
});
