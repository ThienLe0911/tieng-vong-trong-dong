import { ALLY, BOSS_RULES, COMBO, ENEMIES, MASTER, MAX_ATTACKERS, PLAYER, SKILLS, STEP, type BossId, type EnemyKind } from './data/balance.ts';
import type { Input } from './input.ts';
import { LevelGeo, type LevelDef } from './level.ts';
import { Rng, TAU, along, angleDiff, clamp, dir, dist, turn, yawTo, type Vec } from './math.ts';
import type { SkillId } from './progress.ts';
import { createBoss, stepBoss, type Boss } from './bosses.ts';

export interface Unlocks {
  e: boolean;
  r: boolean;
  f: boolean;
  master: boolean;
}

/** Tên động tác đang chạy. `seq` tăng mỗi lần bắt đầu lại; `dur` = 0 là lặp. */
export interface Anim {
  name: string;
  seq: number;
  dur: number;
}

export type PlayerState = 'free' | 'attack' | 'dodge' | 'q' | 'e' | 'r' | 'f' | 'hit' | 'dead';
export type CdKey = SkillId | 'dodge';

export interface Player extends Vec {
  yaw: number;
  hp: number;
  maxHp: number;
  state: PlayerState;
  t: number;
  stage: number;
  /** Thời gian còn lại để nối đòn kế. */
  chain: number;
  /** Còn bao lâu mới được ra đòn kế (tính từ lúc ra đòn trước). */
  rest: number;
  cds: Record<CdKey, number>;
  guard: number;
  shield: number;
  moving: boolean;
  vx: number;
  vz: number;
  /** Vận tốc bước chân do người chơi bấm (m/giây), để phần vẽ biết chân chạy hướng nào. */
  gx: number;
  gz: number;
  done: boolean;
  anim: Anim;
}

export type EnemyState = 'chase' | 'windup' | 'recover' | 'retreat';
export interface Enemy extends Vec {
  id: number;
  kind: EnemyKind;
  yaw: number;
  hp: number;
  maxHp: number;
  state: EnemyState;
  t: number;
  cd: number;
  /** Thời gian hiện hình, chưa đánh và chưa bị đánh. */
  spawn: number;
  stun: number;
  burn: number;
  /** Khiên Lính Vỏ Ốc đang bật ra. */
  broken: number;
  vx: number;
  vz: number;
  anim: Anim;
}

export type Shape =
  | { type: 'circle'; r: number }
  | { type: 'line'; len: number; w: number; yaw: number }
  | { type: 'cone'; r: number; half: number; yaw: number }
  /** Sóng tròn lan ra sau khi hết báo trước. */
  | { type: 'ring'; r0: number; r1: number; speed: number; thick: number }
  /** Quét cả vòng, chừa các khe hở. */
  | { type: 'sweep'; r: number; gaps: { yaw: number; half: number }[] };

export interface Hazard extends Vec {
  id: number;
  shape: Shape;
  /** Thời gian đã trôi; gây sát thương khi t >= delay. */
  t: number;
  delay: number;
  active: number;
  dmg: number;
  knock: number;
  kind: string;
  owner: number;
  hit: boolean;
  /** Chỉ báo hướng, không gây sát thương. */
  aim: boolean;
}

export interface Projectile extends Vec {
  id: number;
  yaw: number;
  speed: number;
  r: number;
  dmg: number;
  kind: string;
  life: number;
  friendly: boolean;
}

export interface Orb extends Vec {
  id: number;
  t: number;
  heal: number;
}

export interface Strike extends Vec {
  t: number;
}

export interface Ally extends Vec {
  yaw: number;
  cd: number;
  anim: Anim;
}

export type HitKind = 'atk' | 'q' | 'e' | 'f' | 'burn' | 'reflect' | 'ally';
export type GameEvent =
  | { type: 'swing'; stage: number }
  | { type: 'hit'; x: number; z: number; dmg: number; stage: number; kind: HitKind; target: 'enemy' | 'boss' }
  | { type: 'guarded'; x: number; z: number; by: 'enemy' | 'boss' }
  | { type: 'skill'; id: SkillId; x: number; z: number; yaw: number }
  | { type: 'slam'; id: SkillId; x: number; z: number; r: number }
  | { type: 'dodge' }
  | { type: 'dodged' }
  | { type: 'denied'; id: CdKey; why: 'locked' | 'cooldown' }
  | { type: 'hurt'; dmg: number }
  | { type: 'blocked'; x: number; z: number }
  | { type: 'reflect'; x: number; z: number }
  | { type: 'playerDown' }
  | { type: 'heal'; amount: number }
  | { type: 'enemySpawn'; kind: EnemyKind; x: number; z: number }
  | { type: 'enemyDown'; kind: EnemyKind; x: number; z: number }
  | { type: 'enemyAttack'; kind: EnemyKind; x: number; z: number }
  | { type: 'telegraph'; kind: string; silent: boolean; delay: number; boss: boolean }
  | { type: 'impact'; kind: string; x: number; z: number; r: number; silent: boolean }
  | { type: 'shoot'; kind: string; x: number; z: number; silent: boolean }
  | { type: 'knock'; n: number }
  | { type: 'phase'; boss: BossId; phase: number }
  | { type: 'bossFx'; fx: string; x: number; z: number }
  | { type: 'cloneHit'; x: number; z: number }
  | { type: 'bossStun'; time: number }
  | { type: 'fork' }
  | { type: 'bossDown'; boss: BossId; x: number; z: number };

export type HurtResult = 'hurt' | 'blocked' | 'dodged' | 'none';

export interface Confine extends Vec {
  r: number;
}

interface Hit {
  dmg: number;
  kind: HitKind;
  from: Vec;
  stage?: number;
  knock?: number;
  stun?: number;
  burn?: number;
  breakShell?: boolean;
}

export class World {
  readonly geo: LevelGeo;
  readonly rng: Rng;
  unlocks: Unlocks;
  player: Player;
  enemies: Enemy[] = [];
  boss: Boss | null = null;
  ally: Ally | null = null;
  hazards: Hazard[] = [];
  projectiles: Projectile[] = [];
  orbs: Orb[] = [];
  strikes: Strike[] = [];
  /** Vòng vây: không ai ra khỏi. */
  confine: Confine | null = null;
  /** Lỗ thủng trên mỏm đá của Ngư Tinh. */
  holes: Confine[] = [];
  time = 0;
  private events: GameEvent[] = [];
  private ids = 1;
  private pending: { key: CdKey | 'attack'; t: number } | null = null;

  constructor(def: LevelDef, unlocks: Unlocks, seed = 1) {
    this.geo = new LevelGeo(def);
    this.unlocks = unlocks;
    this.rng = new Rng(seed);
    const s = this.geo.node(def.spawn.node);
    this.player = {
      x: s.x,
      z: s.z,
      yaw: def.spawn.yaw,
      hp: PLAYER.hp,
      maxHp: PLAYER.hp,
      state: 'free',
      t: 0,
      stage: 0,
      chain: 0,
      rest: 0,
      cds: { dodge: 0, q: 0, e: 0, r: 0, f: 0 },
      guard: 0,
      shield: 0,
      moving: false,
      vx: 0,
      vz: 0,
      gx: 0,
      gz: 0,
      done: false,
      anim: { name: 'idle', seq: 0, dur: 0 },
    };
  }

  emit(e: GameEvent) {
    this.events.push(e);
  }
  drain(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
  nextId() {
    return this.ids++;
  }

  // ---------- Hình học ----------

  /** Đẩy một vật thể tròn ra khỏi vật cản và về trong vùng đi được. */
  settle(p: Vec, r: number) {
    for (let i = 0; i < 3; i++) {
      let moved = false;
      for (const b of this.geo.def.blockers) {
        if (!b.solid) continue;
        const d = dist(p, b);
        const min = b.r + r;
        if (d < min) {
          const a = d < 1e-4 ? 0 : yawTo(b, p);
          p.x = b.x + Math.sin(a) * min;
          p.z = b.z + Math.cos(a) * min;
          moved = true;
        }
      }
      for (const h of this.holes) {
        const d = dist(p, h);
        if (d < h.r + r) {
          const a = d < 1e-4 ? 0 : yawTo(h, p);
          p.x = h.x + Math.sin(a) * (h.r + r);
          p.z = h.z + Math.cos(a) * (h.r + r);
          moved = true;
        }
      }
      const c = this.confine;
      if (c) {
        const d = dist(p, c);
        const max = c.r - r;
        if (d > max) {
          p.x = c.x + ((p.x - c.x) / d) * max;
          p.z = c.z + ((p.z - c.z) / d) * max;
          moved = true;
        }
      }
      const q = this.geo.project(p, r);
      if (q !== p) {
        p.x = q.x;
        p.z = q.z;
        moved = true;
      }
      if (!moved) return;
    }
  }

  // ---------- Bước mô phỏng ----------

  step(input: Input) {
    this.time += STEP;
    this.stepPlayer(input);
    this.stepEnemies();
    if (this.boss) stepBoss(this, this.boss);
    if (this.ally) this.stepAlly(this.ally);
    this.stepHazards();
    this.stepProjectiles();
    this.stepStrikes();
    this.stepOrbs();
  }

  /** Dọn đòn đang chờ, dùng khi chuyển giai đoạn hoặc vào cảnh truyện. */
  clearThreats() {
    this.hazards = [];
    this.projectiles = this.projectiles.filter((p) => p.friendly);
  }

  // ---------- An ----------

  get dmgMul() {
    return this.unlocks.master ? MASTER.dmg : 1;
  }
  cooldown(k: CdKey) {
    return SKILLS[k].cd * (this.unlocks.master ? MASTER.cd : 1);
  }
  private setAnim(who: { anim: Anim }, name: string, dur = 0) {
    if (dur === 0 && who.anim.name === name) return;
    who.anim = { name, seq: who.anim.seq + 1, dur };
  }

  private enter(state: PlayerState, anim: string, dur: number) {
    const p = this.player;
    p.state = state;
    p.t = 0;
    p.done = false;
    p.vx = p.vz = 0;
    p.gx = p.gz = 0;
    p.rest = 0;
    this.setAnim(p, anim, dur);
  }

  private stepPlayer(i: Input) {
    const p = this.player;
    for (const k of Object.keys(p.cds) as CdKey[]) p.cds[k] = Math.max(0, p.cds[k] - STEP);
    p.guard = Math.max(0, p.guard - STEP);
    p.shield = Math.max(0, p.shield - STEP);
    if (p.state === 'dead') return;
    p.t += STEP;
    p.chain = Math.max(0, p.chain - STEP);
    p.rest = Math.max(0, p.rest - STEP);

    const len = Math.hypot(i.mx, i.mz);
    const mx = len > 1 ? i.mx / len : i.mx;
    const mz = len > 1 ? i.mz / len : i.mz;
    const moving = len > 0.1;
    const want = moving ? Math.atan2(mx, mz) : i.aim;

    const pressed: CdKey | 'attack' | null = i.dodge ? 'dodge' : i.q ? 'q' : i.e ? 'e' : i.r ? 'r' : i.f ? 'f' : i.attack ? 'attack' : null;
    if (pressed && pressed !== 'attack') {
      const locked = pressed !== 'dodge' && pressed !== 'q' && !this.unlocks[pressed];
      if (locked || p.cds[pressed] > PLAYER.buffer) this.emit({ type: 'denied', id: pressed, why: locked ? 'locked' : 'cooldown' });
      else this.pending = { key: pressed, t: PLAYER.buffer };
    } else if (pressed) this.pending = { key: pressed, t: PLAYER.buffer };

    if (this.pending) {
      this.tryAct(this.pending.key, want, moving, i.aim);
      if (this.pending) {
        this.pending.t -= STEP;
        if (this.pending.t <= 0) this.pending = null;
      }
    }

    p.moving = false;
    p.gx = p.gz = 0;
    switch (p.state) {
      case 'free': {
        if (moving) {
          p.yaw = turn(p.yaw, want, 14 * STEP);
          this.walk(mx * PLAYER.speed, mz * PLAYER.speed);
        }
        this.setAnim(p, moving ? 'run' : 'idle');
        break;
      }
      case 'attack': {
        const h = COMBO.hits[p.stage]!;
        if (moving) {
          // Hướng bấm thắng cú lao: chỉ mượn phần cú lao cùng chiều với hướng bấm.
          const v = Math.max(PLAYER.speed * h.move * Math.min(1, len), (p.vx * mx + p.vz * mz) / Math.hypot(mx, mz));
          const k = v / Math.hypot(mx, mz);
          this.walk(mx * k, mz * k);
          const t = this.aimTarget([p.yaw]);
          p.yaw = turn(p.yaw, t ? yawTo(p, t) : want, 14 * STEP);
        } else {
          p.x += p.vx * STEP;
          p.z += p.vz * STEP;
        }
        if (p.t >= h.at) p.vx = p.vz = 0;
        if (!p.done && p.t >= h.at) {
          p.done = true;
          this.strikeArc(p, p.yaw, h.range, h.half, { dmg: h.dmg * this.dmgMul, kind: 'atk', from: p, stage: p.stage, knock: h.knock });
        }
        // Đã chạm rồi mà chỉ muốn đi thì bỏ phần thu đòn; `rest` giữ nhịp ra đòn như cũ.
        const leave = p.done && moving && !i.attackHeld && this.pending?.key !== 'attack';
        if (p.t >= h.dur || leave) {
          p.chain = COMBO.window + Math.max(0, h.dur - p.t);
          p.stage = (p.stage + 1) % COMBO.hits.length;
          this.free();
        }
        break;
      }
      case 'dodge': {
        p.x += p.vx * STEP;
        p.z += p.vz * STEP;
        if (p.t >= SKILLS.dodge.dur) this.free();
        break;
      }
      case 'q': {
        const s = SKILLS.q;
        if (p.t < s.at) {
          p.x += p.vx * STEP;
          p.z += p.vz * STEP;
        } else if (!p.done) {
          p.done = true;
          const c = along(p, p.yaw, 0.9);
          this.blast(c, s.radius, { dmg: s.dmg * this.dmgMul, kind: 'q', from: p, knock: s.knock, burn: s.burnTime });
          this.emit({ type: 'slam', id: 'q', x: c.x, z: c.z, r: s.radius });
        }
        if (p.t >= s.dur) this.free();
        break;
      }
      case 'e': {
        const s = SKILLS.e;
        if (!p.done && p.t >= s.at) {
          p.done = true;
          this.blast(p, s.radius, { dmg: s.dmg * this.dmgMul, kind: 'e', from: p, knock: s.knock, stun: s.stun, breakShell: true });
          this.emit({ type: 'slam', id: 'e', x: p.x, z: p.z, r: s.radius });
        }
        if (p.t >= s.dur) this.free();
        break;
      }
      case 'r':
      case 'f':
        if (p.t >= SKILLS[p.state].dur) this.free();
        break;
      case 'hit':
        p.x += p.vx * STEP;
        p.z += p.vz * STEP;
        p.vx *= 0.88;
        p.vz *= 0.88;
        if (p.t >= PLAYER.hurtStun) this.free();
        break;
    }
    this.settle(p, PLAYER.radius);
  }

  private walk(gx: number, gz: number) {
    const p = this.player;
    p.x += gx * STEP;
    p.z += gz * STEP;
    p.gx = gx;
    p.gz = gz;
    p.moving = true;
  }

  private free() {
    const p = this.player;
    p.state = 'free';
    p.t = 0;
    p.vx = p.vz = 0;
  }

  private tryAct(key: CdKey | 'attack', want: number, moving: boolean, aim: number) {
    const p = this.player;
    const attacking = p.state === 'attack';
    if (key === 'attack') {
      if (p.state !== 'free' || p.rest > 0) return;
      // Đang đi thì tìm mục tiêu cả theo hướng camera và hướng đang đánh, để lùi hay đi ngang vẫn đánh được.
      const t = this.aimTarget(moving ? (p.chain > 0 ? [want, aim, p.yaw] : [want, aim]) : [want]);
      if (p.chain <= 0) p.stage = 0;
      const h = COMBO.hits[p.stage]!;
      this.enter('attack', `atk${p.stage + 1}`, h.dur);
      // Cộng một bước để nhịp ra đòn bằng đúng lúc chờ hết đòn trước.
      p.rest = h.dur + STEP;
      p.yaw = t ? yawTo(p, t) : want;
      const gap = t ? Math.max(0, dist(p, t) - t.r - 1.1) : h.lunge * 0.5;
      const v = Math.min(h.lunge, gap) / h.at;
      p.vx = Math.sin(p.yaw) * v;
      p.vz = Math.cos(p.yaw) * v;
      this.pending = null;
      this.emit({ type: 'swing', stage: p.stage });
      return;
    }
    if (p.cds[key] > 0) return;
    // Né cắt được đòn đánh ở mọi lúc; chiêu cắt được sau khi đòn đã chạm.
    if (!(p.state === 'free' || (attacking && (key === 'dodge' || p.done)))) return;
    this.pending = null;
    p.cds[key] = this.cooldown(key);
    if (key === 'dodge') {
      const s = SKILLS.dodge;
      const yaw = moving ? want : p.yaw;
      this.enter('dodge', 'dodge', s.dur);
      p.yaw = yaw;
      p.guard = Math.max(p.guard, s.guard);
      p.vx = (Math.sin(yaw) * s.dist) / s.dur;
      p.vz = (Math.cos(yaw) * s.dist) / s.dur;
      this.emit({ type: 'dodge' });
      return;
    }
    const target = this.aimTarget([want], key === 'f' ? SKILLS.f.range : 7);
    p.yaw = target ? yawTo(p, target) : want;
    this.enter(key, key, SKILLS[key].dur);
    this.emit({ type: 'skill', id: key, x: p.x, z: p.z, yaw: p.yaw });
    if (key === 'q') {
      const s = SKILLS.q;
      const d = target ? clamp(dist(p, target) - target.r - 0.9, 0, s.dash) : s.dash;
      p.vx = (Math.sin(p.yaw) * d) / s.at;
      p.vz = (Math.cos(p.yaw) * d) / s.at;
    } else if (key === 'r') p.shield = SKILLS.r.time;
    else if (key === 'f') {
      const c = target ?? along(p, p.yaw, 5);
      this.strikes.push({ x: c.x, z: c.z, t: SKILLS.f.delay });
    }
  }

  /** Mục tiêu gần nhất trong tầm và gần một trong các hướng muốn đánh. */
  private aimTarget(wants: number[], range = PLAYER.aimRange): (Vec & { r: number }) | null {
    const p = this.player;
    let best = Infinity;
    let out: (Vec & { r: number }) | null = null;
    for (const t of this.targets()) {
      const d = dist(p, t) - t.r;
      const a = Math.min(...wants.map((w) => Math.abs(angleDiff(w, yawTo(p, t)))));
      if (d > range || (a > PLAYER.aimHalf && d > 1.4)) continue;
      const score = d + a * 1.6;
      if (score < best) {
        best = score;
        out = t;
      }
    }
    return out;
  }

  targets(): (Vec & { r: number })[] {
    const out: (Vec & { r: number })[] = this.enemies.filter((e) => e.spawn <= 0).map((e) => ({ x: e.x, z: e.z, r: ENEMIES[e.kind].radius }));
    const b = this.boss;
    if (b && b.targetable && b.hp > 0) {
      out.push({ x: b.x, z: b.z, r: b.radius });
      for (const c of b.clones) out.push({ x: c.x, z: c.z, r: b.radius });
    }
    return out;
  }

  hurtPlayer(dmg: number, from: Vec, knock = 3): HurtResult {
    const p = this.player;
    if (p.state === 'dead') return 'none';
    if (p.state === 'dodge' && p.guard > 0) {
      this.emit({ type: 'dodged' });
      return 'dodged';
    }
    if (p.shield > 0) {
      this.emit({ type: 'blocked', x: p.x, z: p.z });
      return 'blocked';
    }
    if (p.guard > 0) return 'none';
    p.hp = Math.max(0, p.hp - dmg);
    this.emit({ type: 'hurt', dmg });
    if (p.hp <= 0) {
      this.enter('dead', 'die', 1.4);
      this.pending = null;
      this.emit({ type: 'playerDown' });
      return 'hurt';
    }
    p.guard = PLAYER.hurtGuard;
    this.enter('hit', 'hit', PLAYER.hurtStun);
    const a = yawTo(from, p);
    p.vx = Math.sin(a) * knock;
    p.vz = Math.cos(a) * knock;
    return 'hurt';
  }

  heal(amount: number) {
    const p = this.player;
    if (p.state === 'dead') return;
    const v = Math.min(amount, p.maxHp - p.hp);
    p.hp += v;
    this.emit({ type: 'heal', amount: v });
  }

  // ---------- Đánh trúng ----------

  private strikeArc(c: Vec, yaw: number, range: number, half: number, hit: Hit) {
    const inArc = (t: Vec, r: number) => {
      const d = dist(c, t);
      return d - r <= range && (d < r + 0.6 || Math.abs(angleDiff(yaw, yawTo(c, t))) <= half);
    };
    for (const e of [...this.enemies]) if (inArc(e, ENEMIES[e.kind].radius)) this.hurtEnemy(e, hit);
    this.hitBossWhere(inArc, hit);
  }

  blast(c: Vec, r: number, hit: Hit) {
    const near = (t: Vec, tr: number) => dist(c, t) - tr <= r;
    for (const e of [...this.enemies]) if (near(e, ENEMIES[e.kind].radius)) this.hurtEnemy(e, hit);
    this.hitBossWhere(near, hit);
  }

  private hitBossWhere(test: (t: Vec, r: number) => boolean, hit: Hit) {
    const b = this.boss;
    if (!b || !b.targetable || b.hp <= 0) return;
    for (const c of [...b.clones]) {
      if (!test(c, b.radius)) continue;
      b.clones.splice(b.clones.indexOf(c), 1);
      this.emit({ type: 'cloneHit', x: c.x, z: c.z });
    }
    if (test(b, b.radius)) this.hurtBoss(hit);
  }

  hurtEnemy(e: Enemy, hit: Hit): boolean {
    if (e.spawn > 0 || e.hp <= 0) return false;
    if (e.kind === 'linh-vo-oc' && e.broken <= 0 && e.stun <= 0 && (hit.kind === 'atk' || hit.kind === 'q')) {
      if (Math.abs(angleDiff(e.yaw, yawTo(e, hit.from))) < ENEMIES['linh-vo-oc'].guardHalf) {
        this.emit({ type: 'guarded', x: e.x, z: e.z, by: 'enemy' });
        return false;
      }
    }
    e.hp -= hit.dmg;
    if (hit.kind !== 'burn') this.emit({ type: 'hit', x: e.x, z: e.z, dmg: hit.dmg, stage: hit.stage ?? -1, kind: hit.kind, target: 'enemy' });
    if (hit.burn) e.burn = hit.burn;
    if (hit.breakShell && e.kind === 'linh-vo-oc') e.broken = ENEMIES['linh-vo-oc'].broken;
    if (hit.stun) e.stun = Math.max(e.stun, hit.stun);
    if (hit.knock && e.kind !== 'hinh-nom') {
      const k = hit.knock * (e.kind === 'tuong-dat' ? 0.45 : 1);
      const a = yawTo(hit.from, e);
      e.vx = Math.sin(a) * k;
      e.vz = Math.cos(a) * k;
      // Đòn hất và chiêu làm ngắt đòn đang vung, trừ Tượng Đất.
      if ((hit.stage === 2 || hit.stun) && e.state === 'windup' && (e.kind !== 'tuong-dat' || hit.stun)) {
        e.state = 'recover';
        e.t = 0;
        this.cancelOwner(e.id);
      }
    }
    if (hit.kind !== 'burn' && e.state !== 'windup') this.setAnim(e, 'hit', 0.3);
    if (e.hp <= 0) this.downEnemy(e);
    return true;
  }

  private cancelOwner(id: number) {
    this.hazards = this.hazards.filter((h) => h.owner !== id);
  }

  private downEnemy(e: Enemy) {
    this.enemies = this.enemies.filter((o) => o !== e);
    this.cancelOwner(e.id);
    this.emit({ type: 'enemyDown', kind: e.kind, x: e.x, z: e.z });
    const heal = ENEMIES[e.kind].heal;
    if (heal > 0) this.orbs.push({ id: this.nextId(), x: e.x, z: e.z, t: 0, heal });
  }

  hurtBoss(hit: Hit) {
    const b = this.boss;
    if (!b || !b.targetable || b.hp <= 0 || b.state === 'phase' || b.state === 'intro') return;
    if (b.shield > 0) {
      this.emit({ type: 'guarded', x: b.x, z: b.z, by: 'boss' });
      return;
    }
    let dmg = hit.dmg;
    if (b.id === 'moc-tinh' && b.weak > 0 && hit.kind !== 'burn' && Math.abs(angleDiff(b.yaw, yawTo(b, hit.from))) < BOSS_RULES.mocWeakHalf) {
      dmg *= BOSS_RULES.mocWeakMul;
      this.emit({ type: 'bossFx', fx: 'weak-hit', x: b.x, z: b.z });
    }
    if (b.state === 'stun') dmg *= 1.25;
    // Dừng ở ngưỡng kế tiếp để không nhảy qua giai đoạn nào.
    const next = b.thresholds[b.phase];
    const floor = next === undefined ? (b.fork && !b.forked ? BOSS_RULES.fork * b.maxHp : 0) : next * b.maxHp;
    const before = b.hp;
    b.hp = Math.max(floor, b.hp - dmg);
    if (hit.kind !== 'burn') this.emit({ type: 'hit', x: b.x, z: b.z, dmg: before - b.hp, stage: hit.stage ?? -1, kind: hit.kind, target: 'boss' });
    if (hit.burn) b.burn = hit.burn;
    b.splitHits += before - b.hp;
    if (b.hp > floor) return;
    if (next !== undefined) b.wantPhase = true;
    else if (b.fork && !b.forked) {
      b.forked = true;
      this.clearThreats();
      this.emit({ type: 'fork' });
    } else {
      this.clearThreats();
      this.enemies = this.enemies.filter((e) => e.kind === 'hinh-nom');
      b.state = 'down';
      b.anim = { name: 'die', seq: b.anim.seq + 1, dur: 2 };
      b.clones = [];
      this.emit({ type: 'bossDown', boss: b.id, x: b.x, z: b.z });
    }
  }

  // ---------- Quái ----------

  spawnEnemy(kind: EnemyKind, x: number, z: number): Enemy {
    const d = ENEMIES[kind];
    const e: Enemy = {
      id: this.nextId(),
      kind,
      x,
      z,
      yaw: yawTo({ x, z }, this.player),
      hp: d.hp,
      maxHp: d.hp,
      state: 'chase',
      t: 0,
      cd: this.rng.range(0.3, 1.2),
      spawn: kind === 'hinh-nom' ? 0 : 0.8,
      stun: 0,
      burn: 0,
      broken: 0,
      vx: 0,
      vz: 0,
      anim: { name: kind === 'hinh-nom' ? 'idle' : 'spawn', seq: 0, dur: kind === 'hinh-nom' ? 0 : 0.8 },
    };
    this.enemies.push(e);
    this.emit({ type: 'enemySpawn', kind, x, z });
    return e;
  }

  private stepEnemies() {
    const p = this.player;
    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      const d = ENEMIES[e.kind];
      if (e.spawn > 0) {
        e.spawn -= STEP;
        continue;
      }
      if (e.burn > 0) {
        e.burn -= STEP;
        this.hurtEnemy(e, { dmg: SKILLS.q.burnDps * this.dmgMul * STEP, kind: 'burn', from: e });
        if (e.hp <= 0) continue;
      }
      e.t += STEP;
      e.cd = Math.max(0, e.cd - STEP);
      e.broken = Math.max(0, e.broken - STEP);
      const hitting = e.anim.name === 'hit' && e.t < 0.2 && e.state !== 'windup';
      e.x += e.vx * STEP;
      e.z += e.vz * STEP;
      e.vx *= 0.92;
      e.vz *= 0.92;
      if (e.kind === 'hinh-nom') continue;
      if (e.stun > 0) {
        e.stun -= STEP;
        this.setAnim(e, 'idle');
        this.settle(e, d.radius);
        continue;
      }
      const gap = dist(e, p) - PLAYER.radius - d.radius;
      const to = yawTo(e, p);
      switch (e.state) {
        case 'chase': {
          e.yaw = turn(e.yaw, to, d.turn * STEP);
          const facing = Math.abs(angleDiff(e.yaw, to)) < 0.5;
          const inRange = gap < d.range - (e.kind === 'bong-cao' ? 0 : 0.7);
          if (inRange && facing && e.cd <= 0 && p.state !== 'dead' && this.attackers() < MAX_ATTACKERS + (e.kind === 'nam-cam' ? 2 : 0)) {
            this.windup(e);
            break;
          }
          if (gap > d.range * 0.55 || e.kind === 'nam-cam') {
            // Đi vòng nhẹ khi đang chờ lượt để cả bầy không dồn một chỗ.
            const side = e.cd > 0 && gap < 4 && e.kind !== 'nam-cam' ? (e.id % 2 ? 0.9 : -0.9) : 0;
            const v = d.speed * (side ? 0.6 : 1);
            const go = dir(to + side);
            if (!hitting) {
              e.x += go.x * v * STEP;
              e.z += go.z * v * STEP;
            }
            if (!(e.anim.name === 'hit' && e.t < 0.3)) this.setAnim(e, 'run');
          } else if (!(e.anim.name === 'hit' && e.t < 0.3)) this.setAnim(e, 'idle');
          break;
        }
        case 'windup':
          this.stepWindup(e, gap, to);
          break;
        case 'recover':
          if (e.t >= d.recover) this.toChase(e, d.cd);
          break;
        case 'retreat': {
          const back = dir(to + Math.PI + (e.id % 2 ? 0.5 : -0.5));
          e.x += back.x * d.speed * 0.85 * STEP;
          e.z += back.z * d.speed * 0.85 * STEP;
          e.yaw = turn(e.yaw, to, d.turn * STEP);
          this.setAnim(e, 'run');
          if (e.t >= ENEMIES['bong-cao'].retreat) this.toChase(e, d.cd);
          break;
        }
      }
      this.settle(e, d.radius);
    }
    this.separate();
  }

  private attackers() {
    return this.enemies.filter((e) => e.state === 'windup').length;
  }

  private toChase(e: Enemy, cd: number) {
    e.state = 'chase';
    e.t = 0;
    e.cd = cd * this.rng.range(0.8, 1.3);
  }

  private windup(e: Enemy) {
    const d = ENEMIES[e.kind];
    e.state = 'windup';
    e.t = 0;
    this.setAnim(e, 'attack', d.windup + 0.35);
    if (e.kind === 'nam-cam') this.hazard({ x: e.x, z: e.z, shape: { type: 'circle', r: ENEMIES['nam-cam'].blast }, delay: d.windup, dmg: d.dmg, kind: 'no-nam', owner: e.id, knock: 6 });
    if (e.kind === 'tuong-dat') {
      const c = along(e, e.yaw, 1.6);
      this.hazard({ x: c.x, z: c.z, shape: { type: 'circle', r: ENEMIES['tuong-dat'].blast }, delay: d.windup, dmg: d.dmg, kind: 'dat-nen', owner: e.id, knock: 7 });
    }
  }

  private stepWindup(e: Enemy, gap: number, to: number) {
    const d = ENEMIES[e.kind];
    if (e.kind === 'ma-re' || e.kind === 'linh-vo-oc') e.yaw = turn(e.yaw, to, d.turn * 0.35 * STEP);
    if (e.kind === 'bong-cao') {
      // Chồm tới ở nửa sau của đòn.
      if (e.t > d.windup * 0.5 && gap > 0.1) {
        const v = dir(e.yaw);
        e.x += v.x * 13 * STEP;
        e.z += v.z * 13 * STEP;
      } else e.yaw = turn(e.yaw, to, d.turn * STEP);
    }
    if (e.t < d.windup) return;
    this.emit({ type: 'enemyAttack', kind: e.kind, x: e.x, z: e.z });
    e.state = 'recover';
    e.t = 0;
    if (e.kind === 'nam-cam') {
      // Vùng nổ tự gây sát thương; nấm tan mà không để lại đốm sáng.
      this.enemies = this.enemies.filter((o) => o !== e);
      for (const h of this.hazards) if (h.owner === e.id) h.owner = -1;
      this.emit({ type: 'enemyDown', kind: e.kind, x: e.x, z: e.z });
      return;
    }
    if (e.kind === 'tuong-dat') return;
    const reach = e.kind === 'bong-cao' ? 1.0 : d.range;
    const half = e.kind === 'bong-cao' ? 1.2 : 0.95;
    if (gap <= reach && Math.abs(angleDiff(e.yaw, to)) <= half) this.hurtPlayer(d.dmg, e);
    if (e.kind === 'bong-cao') e.state = 'retreat';
  }

  private separate() {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) {
      const a = es[i]!;
      for (let j = i + 1; j < es.length; j++) this.push(a, es[j]!, ENEMIES[a.kind].radius + ENEMIES[es[j]!.kind].radius, 0.5);
      if (this.player.state !== 'dodge' && this.player.state !== 'dead') this.push(this.player, a, PLAYER.radius + ENEMIES[a.kind].radius, a.kind === 'hinh-nom' || a.kind === 'tuong-dat' ? 0 : 0.7);
    }
    const b = this.boss;
    if (b && b.targetable && b.hp > 0 && this.player.state !== 'dodge') this.push(this.player, b, PLAYER.radius + b.radius * 0.85, 0);
  }

  /** Tách hai vật chồng nhau; `share` là phần đẩy dành cho b. */
  private push(a: Vec, b: Vec, min: number, share: number) {
    const d = dist(a, b);
    if (d >= min) return;
    const yaw = d < 1e-4 ? 0 : yawTo(a, b);
    const m = min - d;
    b.x += Math.sin(yaw) * m * share;
    b.z += Math.cos(yaw) * m * share;
    a.x -= Math.sin(yaw) * m * (1 - share);
    a.z -= Math.cos(yaw) * m * (1 - share);
  }

  // ---------- Vùng nguy hiểm, đạn ----------

  hazard(h: { x: number; z: number; shape: Shape; delay: number; dmg: number; kind: string; owner: number; knock?: number; active?: number; aim?: boolean; quiet?: boolean }): Hazard {
    const s = h.shape;
    const active = h.active ?? (s.type === 'ring' ? (s.r1 - s.r0) / s.speed : 0.12);
    const out: Hazard = { id: this.nextId(), x: h.x, z: h.z, shape: s, t: 0, delay: h.delay, active, dmg: h.dmg, knock: h.knock ?? 4, kind: h.kind, owner: h.owner, hit: false, aim: h.aim ?? false };
    this.hazards.push(out);
    if (!h.quiet) this.emit({ type: 'telegraph', kind: h.kind, silent: this.boss?.silent ?? false, delay: h.delay, boss: h.owner === 0 });
    return out;
  }

  /** Điểm `p` có nằm trong vùng nguy hiểm không (sóng tròn tính theo bán kính hiện tại). */
  static inHazard(h: Hazard, p: Vec, pad = PLAYER.radius * 0.6): boolean {
    const s = h.shape;
    const d = dist(h, p);
    switch (s.type) {
      case 'circle':
        return d <= s.r + pad;
      case 'cone':
        return d <= s.r + pad && (d < 1 || Math.abs(angleDiff(s.yaw, yawTo(h, p))) <= s.half + pad / Math.max(1, d));
      case 'line': {
        const a = angleDiff(s.yaw, yawTo(h, p));
        const f = Math.cos(a) * d;
        return f >= -pad && f <= s.len + pad && Math.abs(Math.sin(a) * d) <= s.w / 2 + pad;
      }
      case 'ring': {
        const r = s.r0 + Math.max(0, h.t - h.delay) * s.speed;
        return Math.abs(d - r) <= s.thick / 2 + pad * 0.5;
      }
      case 'sweep':
        return d <= s.r && !s.gaps.some((g) => Math.abs(angleDiff(g.yaw, yawTo(h, p))) <= g.half);
    }
  }

  private stepHazards() {
    const silent = this.boss?.silent ?? false;
    for (const h of [...this.hazards]) {
      const was = h.t;
      h.t += STEP;
      if (h.t < h.delay) continue;
      if (was < h.delay && !h.aim) {
        const s = h.shape;
        const c = s.type === 'line' ? along(h, s.yaw, s.len / 2) : h;
        this.emit({ type: 'impact', kind: h.kind, x: c.x, z: c.z, r: s.type === 'line' ? s.w : s.type === 'ring' ? s.r0 : s.r, silent });
      }
      if (!h.aim && !h.hit && World.inHazard(h, this.player)) {
        const res = this.hurtPlayer(h.dmg, h, h.knock);
        if (res !== 'none') h.hit = true;
      }
      if (h.t >= h.delay + h.active) this.hazards = this.hazards.filter((o) => o !== h);
    }
  }

  shoot(o: { x: number; z: number; yaw: number; speed: number; r: number; dmg: number; kind: string }) {
    this.projectiles.push({ id: this.nextId(), life: 4, friendly: false, ...o });
    this.emit({ type: 'shoot', kind: o.kind, x: o.x, z: o.z, silent: this.boss?.silent ?? false });
  }

  private stepProjectiles() {
    const p = this.player;
    for (const o of [...this.projectiles]) {
      o.life -= STEP;
      o.x += Math.sin(o.yaw) * o.speed * STEP;
      o.z += Math.cos(o.yaw) * o.speed * STEP;
      let gone = o.life <= 0;
      if (o.friendly) {
        const b = this.boss;
        if (b && b.targetable && b.hp > 0 && dist(o, b) < o.r + b.radius) {
          gone = true;
          if (o.kind === 'cot-nuoc' && b.id === 'ngu-tinh') {
            this.hurtBoss({ dmg: BOSS_RULES.waterReflectDmg, kind: 'reflect', from: o });
            b.wantStun = BOSS_RULES.waterStun;
          } else this.hurtBoss({ dmg: o.dmg * 1.5, kind: 'reflect', from: o });
        }
        for (const e of [...this.enemies])
          if (!gone && e.spawn <= 0 && dist(o, e) < o.r + ENEMIES[e.kind].radius) {
            this.hurtEnemy(e, { dmg: o.dmg * 1.5, kind: 'reflect', from: o });
            gone = true;
          }
      } else if (dist(o, p) < o.r + PLAYER.radius + (p.shield > 0 ? 0.7 : 0)) {
        if (p.shield > 0 && p.state !== 'dead') {
          o.friendly = true;
          o.life = 4;
          o.speed *= 1.3;
          const b = this.boss;
          o.yaw = b && b.targetable ? yawTo(o, b) : o.yaw + Math.PI;
          this.emit({ type: 'reflect', x: o.x, z: o.z });
        } else if (this.hurtPlayer(o.dmg, { x: o.x - Math.sin(o.yaw), z: o.z - Math.cos(o.yaw) }) !== 'dodged') gone = true;
      }
      if (gone) this.projectiles = this.projectiles.filter((q) => q !== o);
    }
  }

  private stepStrikes() {
    const s = SKILLS.f;
    for (const k of [...this.strikes]) {
      k.t -= STEP;
      if (k.t > 0) continue;
      this.strikes = this.strikes.filter((o) => o !== k);
      this.blast(k, s.radius, { dmg: s.dmg * this.dmgMul, kind: 'f', from: k, knock: s.knock, stun: s.stun });
      this.emit({ type: 'slam', id: 'f', x: k.x, z: k.z, r: s.radius });
    }
  }

  private stepOrbs() {
    for (const o of [...this.orbs]) {
      o.t += STEP;
      if (o.t < 0.6) continue;
      const p = this.player;
      const a = yawTo(o, p);
      const v = Math.min(dist(o, p), (5 + o.t * 9) * STEP);
      o.x += Math.sin(a) * v;
      o.z += Math.cos(a) * v;
      if (dist(o, p) < 0.5) {
        this.heal(o.heal);
        this.orbs = this.orbs.filter((q) => q !== o);
      }
    }
  }

  // ---------- Ngân ----------

  joinAlly(x: number, z: number) {
    this.ally = { x, z, yaw: 0, cd: 1.5, anim: { name: 'idle', seq: 0, dur: 0 } };
  }

  private stepAlly(a: Ally) {
    const b = this.boss;
    a.cd -= STEP;
    if (!b || b.hp <= 0) return this.setAnim(a, 'idle');
    // Đứng bên kia boss so với An để hai người kẹp Màn Câm.
    const side = yawTo(this.player, b) + 0.7;
    const spot = along(b, side, b.radius + 1.6);
    a.yaw = turn(a.yaw, yawTo(a, b), 8 * STEP);
    const swinging = a.anim.name === 'atk1' && a.cd > ALLY.every - 0.6;
    if (dist(a, spot) > 1.2 && !swinging) {
      const y = yawTo(a, spot);
      a.x += Math.sin(y) * ALLY.speed * STEP;
      a.z += Math.cos(y) * ALLY.speed * STEP;
      this.setAnim(a, 'run');
    } else if (!swinging) this.setAnim(a, 'idle');
    this.settle(a, PLAYER.radius);
    if (a.cd <= 0 && dist(a, b) < b.radius + 3.4) {
      a.cd = ALLY.every;
      this.setAnim(a, 'atk1', 0.6);
      this.hurtBoss({ dmg: ALLY.dmg, kind: 'ally', from: a });
    }
  }

  // ---------- Boss ----------

  startBoss(id: BossId) {
    const node = this.geo.node(this.geo.def.boss!.node);
    this.confine = { x: node.x, z: node.z, r: node.r };
    this.holes = [];
    this.boss = createBoss(id, node);
    this.boss.yaw = yawTo(this.boss, this.player);
    return this.boss;
  }
}

export const fullTurn = TAU;
