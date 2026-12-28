import { BOSSES, BOSS_RULES, PLAYER, SKILLS, STEP, type BossId } from './data/balance.ts';
import type { Node } from './level.ts';
import { TAU, along, angleDiff, clamp, dist, turn, yawTo, type Vec } from './math.ts';
import type { Anim, World } from './world.ts';

export type BossState = 'intro' | 'idle' | 'attack' | 'stun' | 'phase' | 'down';

export interface Boss extends Vec {
  id: BossId;
  name: string;
  yaw: number;
  radius: number;
  hp: number;
  maxHp: number;
  thresholds: readonly number[];
  phase: number;
  state: BossState;
  t: number;
  attack: Attack | null;
  /** Số bước của đòn hiện tại đã chạy. */
  ran: number;
  last: string;
  cds: Record<string, number>;
  targetable: boolean;
  visible: boolean;
  /** Hốc ngực Mộc Tinh đang sáng. */
  weak: number;
  shield: number;
  burn: number;
  silent: boolean;
  /** Boss có rẽ nhánh ở 10% máu. */
  fork: boolean;
  forked: boolean;
  clones: (Vec & { yaw: number })[];
  splitHits: number;
  wantPhase: boolean;
  wantStun: number;
  /** Trượt tới một điểm trong `t` giây. */
  slide: { x: number; z: number; t: number } | null;
  home: Node;
  anim: Anim;
}

export interface Attack {
  id: string;
  /** Giai đoạn được dùng (0 là giai đoạn 1). */
  phases: number[];
  anim: string;
  dur: number;
  /** Hồi riêng của đòn. */
  cd?: number;
  /** Số nhịp cụ Trầm gõ báo trước. */
  beats?: number;
  when?: (w: World, b: Boss) => boolean;
  steps: [at: number, run: (w: World, b: Boss) => void][];
}

const play = (b: Boss, name: string, dur = 0) => {
  if (dur === 0 && b.anim.name === name) return;
  b.anim = { name, seq: b.anim.seq + 1, dur };
};

type HazardOpts = Omit<Parameters<World['hazard']>[0], 'owner'>;
const cast = (w: World, o: HazardOpts) => w.hazard({ owner: 0, ...o });
const circle = (w: World, p: Vec, r: number, delay: number, dmg: number, kind: string, knock = 5) => cast(w, { x: p.x, z: p.z, shape: { type: 'circle', r }, delay, dmg, kind, knock });
const line = (w: World, p: Vec, yaw: number, len: number, wide: number, delay: number, dmg: number, kind: string, active?: number) =>
  cast(w, { x: p.x, z: p.z, shape: { type: 'line', len, w: wide, yaw }, delay, dmg, kind, ...(active ? { active } : {}) });
const aimed = (w: World, p: Vec, yaw: number, len: number, wide: number, delay: number, kind: string) =>
  cast(w, { x: p.x, z: p.z, shape: { type: 'line', len, w: wide, yaw }, delay, dmg: 0, kind, aim: true });
const face = (w: World, b: Boss) => {
  b.yaw = yawTo(b, w.player);
};
/** Giữ một điểm trong đấu trường. */
const inside = (w: World, p: Vec, pad: number): Vec => {
  const c = w.confine!;
  const d = dist(p, c);
  return d <= c.r - pad ? p : along(c, yawTo(c, p), c.r - pad);
};

// ---------- Mộc Tinh ----------
const mocTinh: Attack[] = [
  {
    id: 'quat-tay',
    phases: [0, 1],
    anim: 'atk1',
    dur: 2.6,
    steps: [
      [0, (w, b) => { face(w, b); line(w, b, b.yaw, 14, 3.4, 1.05, 16, 'quat-tay'); }],
      [1.1, (w, b) => { face(w, b); play(b, 'atk2', 1.5); line(w, b, b.yaw, 14, 3.4, 0.95, 16, 'quat-tay'); }],
    ],
  },
  {
    id: 'dam-re',
    phases: [0, 1],
    anim: 'e',
    dur: 3.0,
    steps: [0, 0.5, 1.0, 1.5].map((t, i) => [t, (w: World) => {
      circle(w, w.player, 1.9, 1.0, 11, 're-dam', 2);
      for (let k = 0; k < i; k++) circle(w, inside(w, along(w.player, w.rng.range(0, TAU), w.rng.range(4, 7)), 2), 1.7, 1.05, 11, 're-dam', 2);
    }] as Attack['steps'][number]),
  },
  {
    id: 'goi-nam',
    phases: [1],
    anim: 'f',
    dur: 1.4,
    cd: 16,
    when: (w) => w.enemies.length < 2,
    steps: [[0.6, (w, b) => {
      for (let k = 0; k < 3; k++) {
        const p = inside(w, along(b, b.yaw + (k - 1) * 1.5 + 0.3, 8), 2);
        w.spawnEnemy('nam-cam', p.x, p.z);
      }
      w.emit({ type: 'bossFx', fx: 'goi-nam', x: b.x, z: b.z });
    }]],
  },
  {
    id: 'dam-dat',
    phases: [1],
    anim: 'e',
    dur: 5.0,
    cd: 9,
    steps: [
      [0, (w, b) => cast(w, { x: b.x, z: b.z, shape: { type: 'ring', r0: 2, r1: 26, speed: 10, thick: 1.4 }, delay: 1.1, dmg: 18, kind: 'song-dat', knock: 6 })],
      [1.3, (w, b) => { b.weak = 3.7; play(b, 'open', 3.7); w.emit({ type: 'bossFx', fx: 'weak', x: b.x, z: b.z }); }],
    ],
  },
];

// ---------- Hồ Tinh ----------
const fireballs = (w: World, from: Vec, n: number, delay: number, spread: number): number[] => {
  const yaw = yawTo(from, w.player);
  const out = Array.from({ length: n }, (_, k) => yaw + (k - (n - 1) / 2) * spread);
  for (const y of out) aimed(w, along(from, y, 0.8), y, 18, 0.9, delay, 'ngam-lua');
  return out;
};
const lines = new WeakMap<Boss, { from: Vec; yaw: number }[]>();
const fire = (w: World, b: Boss, speed = 12.5) => {
  for (const l of lines.get(b) ?? []) w.shoot({ x: l.from.x, z: l.from.z, yaw: l.yaw, speed, r: 0.45, dmg: 12, kind: 'lua-xanh' });
};
const splitShot = (at: number): Attack['steps'] => [
  [at, (w, b) => {
    if (!b.clones.length && at > 1) return void lines.set(b, []);
    const all = [b, ...b.clones].map((c) => {
      c.yaw = yawTo(c, w.player);
      return fireballs(w, c, 1, 0.85, 0).map((yaw) => ({ from: { x: c.x, z: c.z }, yaw }));
    });
    lines.set(b, all.flat());
  }],
  [at + 0.85, (w, b) => { fire(w, b, 10); play(b, 'atk2', 0.7); }],
];
const nineTails = (w: World, b: Boss) => {
  const y = yawTo(b, w.player) + w.rng.range(0.35, 0.95) * (w.rng.next() < 0.5 ? 1 : -1);
  cast(w, { x: b.x, z: b.z, shape: { type: 'sweep', r: 16, gaps: [0, 1, 2].map((k) => ({ yaw: y + (k * TAU) / 3, half: 0.36 })) }, delay: 1.6, dmg: 24, kind: 'chin-duoi', knock: 6 });
};
const hoTinh: Attack[] = [
  {
    id: 'luot-cao',
    phases: [0, 1, 2],
    anim: 'atk1',
    dur: 2.1,
    steps: [
      [0, (w, b) => { face(w, b); line(w, b, b.yaw, 12, 2.4, 0.75, 16, 'luot'); }],
      [0.75, (w, b) => { const p = inside(w, along(b, b.yaw, 11), 1.5); b.slide = { ...p, t: 0.22 }; }],
      [1.0, (w, b) => { face(w, b); play(b, 'atk2', 0.95); circle(w, along(b, b.yaw, 1.2), 3, 0.65, 14, 'cao'); }],
    ],
  },
  {
    id: 'cau-lua',
    phases: [0, 1, 2],
    anim: 'q',
    dur: 1.9,
    steps: [
      [0, (w, b) => { face(w, b); lines.set(b, fireballs(w, b, b.phase === 0 ? 3 : 5, 0.75, 0.3).map((yaw) => ({ from: { x: b.x, z: b.z }, yaw }))); }],
      [0.75, (w, b) => fire(w, b)],
    ],
  },
  {
    id: 'phan-than',
    phases: [1],
    anim: 'f',
    dur: 9.4,
    cd: 13,
    steps: [
      [0, (w, b) => {
        const c = w.confine!;
        const y = w.rng.range(0, TAU);
        const spots = [0, 1, 2].map((k) => along(c, y + (k * TAU) / 3, c.r * 0.5));
        const real = spots.splice(w.rng.int(3), 1)[0]!;
        b.x = real.x;
        b.z = real.z;
        b.clones = spots.map((s) => ({ ...s, yaw: yawTo(s, w.player) }));
        b.splitHits = 0;
        face(w, b);
        w.emit({ type: 'bossFx', fx: 'phan-than', x: c.x, z: c.z });
      }],
      ...splitShot(1.0),
      ...splitShot(3.8),
      ...splitShot(6.6),
      [9.2, (_w, b) => { b.clones = []; }],
    ],
  },
  {
    id: 'chin-duoi',
    phases: [2],
    anim: 'spin',
    dur: 4.0,
    cd: 7,
    steps: [[0, nineTails], [1.75, (w, b) => { play(b, 'spin', 2.2); nineTails(w, b); }]],
  },
];

// ---------- Ngư Tinh ----------
const rim = (w: World, b: Boss, yaw: number, out: number) => {
  const c = w.confine!;
  const p = along(c, yaw, c.r + out);
  b.x = p.x;
  b.z = p.z;
  b.yaw = yaw + Math.PI;
};
/** Lặn rồi trồi lên ở rìa gần An. */
const surface: Attack['steps'] = [
  [0, (_w, b) => { b.targetable = false; play(b, 'dive', 0.7); }],
  [0.7, (w, b) => {
    rim(w, b, yawTo(w.confine!, w.player) + w.rng.range(-0.5, 0.5), 1.2);
    b.targetable = true;
    play(b, 'rise', 0.6);
    w.emit({ type: 'bossFx', fx: 'troi-len', x: b.x, z: b.z });
  }],
];
const spit = (at: number): Attack['steps'] => [
  [at, (w, b) => { face(w, b); play(b, 'charge', 0.95); aimed(w, b, b.yaw, 26, 2.2, 0.95, 'ngam-nuoc'); }],
  [at + 0.95, (w, b) => { play(b, 'atk2', 0.5); const p = along(b, b.yaw, 2.4); w.shoot({ ...p, yaw: b.yaw, speed: 14, r: 1.1, dmg: 20, kind: 'cot-nuoc' }); }],
];
const nguTinh: Attack[] = [
  {
    id: 'dop-da',
    phases: [0, 1],
    anim: 'dive',
    dur: 5.4,
    steps: [
      ...surface,
      [1.4, (w, b) => {
        const c = w.confine!;
        // Cắn tới chỗ An đứng nhưng không vượt quá nửa mỏm đá.
        const p = along(c, yawTo(c, w.player), Math.max(c.r * 0.35, Math.min(c.r - 2.4, dist(c, w.player))));
        b.slide = null;
        b.yaw = yawTo(b, p);
        circle(w, p, 3.7, 1.0, 22, 'dop', 7);
        lines.set(b, [{ from: p, yaw: 0 }]);
        play(b, 'charge', 1.0);
      }],
      [2.4, (_w, b) => { const p = lines.get(b)?.[0]?.from; if (p) b.slide = { x: p.x, z: p.z, t: 0.14 }; play(b, 'atk1', 0.4); }],
      // Đầu mắc trên đá: lúc đánh trả tốt nhất.
      [4.8, (w, b) => { const c = w.confine!; const y = yawTo(c, b); const p = along(c, y, c.r + 1.2); b.slide = { ...p, t: 0.5 }; }],
    ],
  },
  { id: 'phun-nuoc', phases: [0], anim: 'dive', dur: 4.4, steps: [...surface, ...spit(1.4), [3.2, () => {}]] },
  { id: 'phun-nuoc-3', phases: [1], anim: 'dive', dur: 5.4, steps: [...surface, ...spit(1.4), ...spit(2.6), ...spit(3.8)] },
  {
    id: 'quat-duoi',
    phases: [1],
    anim: 'dive',
    dur: 4.6,
    cd: 11,
    steps: [
      ...surface,
      [1.4, (w, b) => {
        const c = w.confine!;
        const p = along(c, yawTo(c, w.player) + w.rng.range(-0.25, 0.25), c.r - 2.6);
        circle(w, p, 4, 1.25, 24, 'quat-duoi', 8);
        lines.set(b, [{ from: p, yaw: 0 }]);
        play(b, 'charge', 1.25);
      }],
      [2.7, (w, b) => {
        const c = w.confine!;
        const p = lines.get(b)?.[0]?.from;
        play(b, 'atk3', 0.7);
        // Mỗi cú quật làm vỡ đá và nước dâng thêm một nấc, tới mức tối thiểu.
        if (p && w.holes.length < 2) w.holes.push({ ...p, r: 2.4 });
        c.r = Math.max(BOSS_RULES.tideMin, c.r - BOSS_RULES.tideStep);
        w.emit({ type: 'bossFx', fx: 'vo-da', x: p?.x ?? b.x, z: p?.z ?? b.z });
      }],
    ],
  },
];

// ---------- Cụ Trầm, Giáp Đồng ----------
const hammer = (at: number, delay: number, anim: string): Attack['steps'][number] => [at, (w, b) => { face(w, b); play(b, anim, delay + 0.6); circle(w, along(b, b.yaw, 3.1), 3.9, delay, 24, 'bua-nen', 7); }];
const molten = (at: number, n: number, delay: number): Attack['steps'][number] => [at, (w, b) => {
  face(w, b);
  play(b, 'atk3', delay + 0.6);
  for (let k = 0; k < n; k++) line(w, b, b.yaw + (k - (n - 1) / 2) * 0.55, 20, 2.4, delay, 20, 'dong-nong', 0.9);
}];
const cuTram: Attack[] = [
  { id: 'bua-nen', phases: [0], anim: 'atk1', dur: 2.0, steps: [hammer(0, 1.0, 'atk1')] },
  { id: 'song-dong', phases: [0], anim: 'atk3', dur: 2.6, steps: [molten(0, 1, 1.05)] },
  { id: 'bua-doi', phases: [1], anim: 'knock', dur: 3.7, beats: 2, steps: [hammer(1.0, 0.85, 'atk1'), hammer(2.2, 0.8, 'atk2')] },
  { id: 'dong-quat', phases: [1], anim: 'knock', dur: 3.6, beats: 3, steps: [molten(1.3, 3, 0.95)] },
];

// ---------- Vô Thanh ----------
const vanish: Attack['steps'][number] = [0, (w, b) => { b.targetable = false; b.visible = false; w.emit({ type: 'bossFx', fx: 'tan-bien', x: b.x, z: b.z }); }];
const voThanh: Attack[] = [
  {
    id: 'khan-quat',
    phases: [0, 1, 2],
    anim: 'atk1',
    dur: 2.0,
    steps: [[0, (w, b) => { face(w, b); cast(w, { x: b.x, z: b.z, shape: { type: 'cone', r: 11, half: 0.55, yaw: b.yaw }, delay: 0.85, dmg: 18, kind: 'khan', knock: 5 }); }]],
  },
  {
    id: 'khan-cheo',
    phases: [1, 2],
    anim: 'atk2',
    dur: 2.4,
    steps: [
      [0, (w, b) => { face(w, b); line(w, along(b, b.yaw + 1.57, 4), b.yaw - 0.42, 17, 2.4, 0.9, 16, 'khan-dai'); }],
      [0.45, (w, b) => line(w, along(b, b.yaw - 1.57, 4), b.yaw + 0.42, 17, 2.4, 0.9, 16, 'khan-dai')],
    ],
  },
  {
    id: 'sau-lung',
    phases: [0, 1, 2],
    anim: 'atk3',
    dur: 2.3,
    cd: 5,
    steps: [
      vanish,
      [0.5, (w, b) => {
        const p = inside(w, along(w.player, w.player.yaw + Math.PI, 2.3), 0.8);
        b.x = p.x;
        b.z = p.z;
        b.targetable = b.visible = true;
        face(w, b);
        play(b, 'atk3', 1.3);
        circle(w, b, 3.4, 0.75, 20, 'sau-lung', 6);
        w.emit({ type: 'bossFx', fx: 'hien-ra', x: b.x, z: b.z });
      }],
    ],
  },
  {
    id: 'nhip-lua',
    phases: [2],
    anim: 'q',
    dur: 1.9,
    steps: [
      [0, (w, b) => { face(w, b); line(w, b, b.yaw, 10, 2.6, 0.75, 18, 'nhip-lua'); }],
      [0.75, (w, b) => { const p = inside(w, along(b, b.yaw, 9), 1); b.slide = { ...p, t: 0.2 }; }],
    ],
  },
  { id: 'song-trong', phases: [2], anim: 'e', dur: 1.9, when: (w, b) => dist(w.player, b) < 7, steps: [[0, (w, b) => circle(w, b, SKILLS.e.radius, 0.9, 16, 'song-trong', 11)]] },
  { id: 'vong-dong', phases: [2], anim: 'r', dur: 0.8, cd: 15, steps: [[0, (w, b) => { b.shield = SKILLS.r.time; w.emit({ type: 'bossFx', fx: 'vong-dong', x: b.x, z: b.z }); }]] },
  { id: 'chim-lac', phases: [2], anim: 'f', dur: 2.0, cd: 11, steps: [[0, (w) => circle(w, w.player, SKILLS.f.radius, 1.35, 28, 'chim-lac', 8)]] },
];

// ---------- Màn Câm ----------
const manCam: Attack[] = [
  { id: 'vuon-tay', phases: [0, 1, 2, 3, 4], anim: 'atk1', dur: 2.3, steps: [[0, (w, b) => { face(w, b); for (const k of [-1, 0, 1]) line(w, b, b.yaw + k * 0.6, 20, 2.8, 1.0, 18, 'tay-suong'); }]] },
  {
    id: 'suong-roi',
    phases: [0, 1, 2, 3, 4],
    anim: 'atk2',
    dur: 3.0,
    steps: [0, 0.4, 0.8, 1.2, 1.6].map((t) => [t, (w: World) => {
      circle(w, w.player, 2.2, 0.95, 14, 'suong-roi', 3);
      circle(w, inside(w, along(w.player, w.rng.range(0, TAU), w.rng.range(4, 9)), 2), 2.2, 1.05, 14, 'suong-roi', 3);
    }] as Attack['steps'][number]),
  },
  { id: 'song-suong', phases: [1, 2, 3, 4], anim: 'e', dur: 3.4, cd: 7, steps: [[0, (w, b) => cast(w, { x: b.x, z: b.z, shape: { type: 'ring', r0: 3, r1: 30, speed: 10, thick: 1.5 }, delay: 1.1, dmg: 16, kind: 'song-suong', knock: 6 })]] },
  {
    id: 'nuot-chung',
    phases: [2, 3, 4],
    anim: 'spin',
    dur: 2.8,
    cd: 9,
    steps: [[0, (w, b) => {
      const y = yawTo(b, w.player) + w.rng.range(-0.8, 0.8);
      cast(w, { x: b.x, z: b.z, shape: { type: 'sweep', r: 20, gaps: [0, 1, 2, 3].map((k) => ({ yaw: y + (k * TAU) / 4, half: 0.34 })) }, delay: 1.7, dmg: 22, kind: 'nuot', knock: 6 });
    }]],
  },
];

export const ATTACKS: Record<BossId, Attack[]> = {
  'moc-tinh': mocTinh,
  'ho-tinh': hoTinh,
  'ngu-tinh': nguTinh,
  'cu-tram': cuTram,
  'vo-thanh': voThanh,
  'man-cam': manCam,
};

export function createBoss(id: BossId, home: Node): Boss {
  const d = BOSSES[id];
  const far = along(home, Math.PI, id === 'ngu-tinh' ? home.r + 1.2 : home.r * 0.42);
  return {
    id,
    name: d.name,
    x: far.x,
    z: far.z,
    yaw: 0,
    radius: d.radius,
    hp: d.hp,
    maxHp: d.hp,
    thresholds: d.phases,
    phase: 0,
    state: 'intro',
    t: 0,
    attack: null,
    ran: 0,
    last: '',
    cds: {},
    targetable: true,
    visible: true,
    weak: 0,
    shield: 0,
    burn: 0,
    silent: false,
    fork: id === 'vo-thanh',
    forked: false,
    clones: [],
    splitHits: 0,
    wantPhase: false,
    wantStun: 0,
    slide: null,
    home,
    anim: { name: 'idle', seq: 0, dur: 0 },
  };
}

export function beginAttack(w: World, b: Boss, a: Attack) {
  b.attack = a;
  b.state = 'attack';
  b.t = 0;
  b.ran = 0;
  b.last = a.id;
  if (a.cd) b.cds[a.id] = a.cd;
  play(b, a.anim, a.anim === 'dive' ? 0.7 : a.beats ? 0.9 : a.dur);
  if (a.beats) w.emit({ type: 'knock', n: a.beats });
}

function pick(w: World, b: Boss): Attack {
  const ok = ATTACKS[b.id].filter((a) => a.phases.includes(b.phase) && !(b.cds[a.id]! > 0) && (a.when?.(w, b) ?? true));
  // Đòn đặc trưng (có hồi riêng) được ưu tiên, còn lại không lặp đòn vừa dùng.
  const special = ok.filter((a) => a.cd && a.id !== b.last);
  if (special.length && w.rng.next() < 0.7) return w.rng.pick(special);
  const fresh = ok.filter((a) => a.id !== b.last);
  return w.rng.pick(fresh.length ? fresh : ok);
}

function toIdle(b: Boss) {
  b.state = 'idle';
  b.t = 0;
  b.attack = null;
  b.targetable = true;
  b.visible = true;
}

export function stepBoss(w: World, b: Boss) {
  const d = BOSSES[b.id];
  b.t += STEP;
  if (b.state === 'down') return;
  for (const k of Object.keys(b.cds)) b.cds[k] = Math.max(0, b.cds[k]! - STEP);
  b.weak = Math.max(0, b.weak - STEP);
  b.shield = Math.max(0, b.shield - STEP);
  if (b.burn > 0 && b.state !== 'phase') {
    b.burn -= STEP;
    if (b.shield <= 0) w.hurtBoss({ dmg: SKILLS.q.burnDps * w.dmgMul * STEP, kind: 'burn', from: b });
  }
  if (b.slide) {
    const s = b.slide;
    const k = Math.min(1, STEP / Math.max(STEP, s.t));
    b.x += (s.x - b.x) * k;
    b.z += (s.z - b.z) * k;
    s.t -= STEP;
    if (s.t <= 0) b.slide = null;
  }

  if (b.wantPhase) {
    b.wantPhase = false;
    b.wantStun = 0;
    b.phase++;
    b.clones = [];
    b.weak = 0;
    b.slide = null;
    b.targetable = true;
    b.visible = true;
    b.cds = {};
    b.state = 'phase';
    b.t = 0;
    if (b.id === 'vo-thanh' && b.phase >= 1) b.silent = true;
    w.clearThreats();
    play(b, 'phase', BOSS_RULES.phaseTime);
    w.emit({ type: 'phase', boss: b.id, phase: b.phase });
    return;
  }
  if (b.wantStun > 0) {
    b.state = 'stun';
    b.t = -b.wantStun;
    w.emit({ type: 'bossStun', time: b.wantStun });
    b.wantStun = 0;
    b.attack = null;
    w.hazards = w.hazards.filter((h) => h.owner !== 0);
    play(b, 'stun', 4);
    if (b.id === 'ngu-tinh') {
      const c = w.confine!;
      b.slide = { ...along(c, yawTo(c, b), c.r - 1.2), t: 0.4 };
    }
  }

  switch (b.state) {
    case 'intro':
      if (b.t > 0.8) toIdle(b);
      break;
    case 'phase':
      if (b.t > BOSS_RULES.phaseTime) toIdle(b);
      break;
    case 'stun':
      if (b.t >= 0) {
        toIdle(b);
        if (b.id === 'ngu-tinh') b.slide = { ...along(w.confine!, yawTo(w.confine!, b), w.confine!.r + 1.2), t: 0.4 };
      }
      break;
    case 'idle': {
      const to = yawTo(b, w.player);
      b.yaw = turn(b.yaw, to, d.turn * STEP);
      const gap = dist(b, w.player) - b.radius - PLAYER.radius;
      const near = b.id === 'cu-tram' || b.id === 'moc-tinh' ? 1.8 : 3;
      if (d.speed > 0 && gap > near) {
        const v = d.speed * clamp(gap - near, 0.3, 1) * STEP;
        b.x += Math.sin(to) * v;
        b.z += Math.cos(to) * v;
        w.settle(b, Math.min(1.2, b.radius));
        play(b, 'run');
      } else play(b, 'idle');
      const wait = d.gaps[b.phase] ?? 1;
      if (b.t > wait && w.player.state !== 'dead') beginAttack(w, b, pick(w, b));
      break;
    }
    case 'attack': {
      const a = b.attack!;
      while (b.ran < a.steps.length && b.t >= a.steps[b.ran]![0]) {
        a.steps[b.ran]![1](w, b);
        b.ran++;
      }
      // Đánh trúng bản thật đủ đau thì phân thân tan.
      if (a.id === 'phan-than' && b.splitHits > 70) {
        b.clones = [];
        w.clearThreats();
        b.wantStun = 1.4;
      }
      if (b.t >= a.dur) toIdle(b);
      break;
    }
  }
  if (b.id !== 'ngu-tinh' && !b.slide) w.settle(b, Math.min(1.2, b.radius));
}

/** Đòn này có quay mặt về An không; dùng cho phần vẽ. */
export const facesPlayer = (b: Boss, p: Vec) => Math.abs(angleDiff(b.yaw, yawTo(b, p))) < 0.6;
