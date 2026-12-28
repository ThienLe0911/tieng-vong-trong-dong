import { ENEMIES, PLAYER } from '../core/data/balance.ts';
import { noInput, type Input } from '../core/input.ts';
import { TAU, along, angleDiff, clamp, dist, yawTo, type Vec } from '../core/math.ts';
import type { Session } from '../core/session.ts';
import { World, type Hazard } from '../core/world.ts';

export interface BotOptions {
  /** Có rẽ đi nhặt Tiếng Vọng không. */
  echoes: boolean;
  /** Bấm qua thoại ngay thay vì chờ đọc. */
  hurry: boolean;
  /** Đọc đòn chậm bao nhiêu giây, để giống người. */
  react: number;
  /** Vừa đi vừa đánh: vòng quanh mục tiêu thay vì đứng lại (CHG-07). */
  strafe: boolean;
}

/** Người chơi máy: chỉ đọc trạng thái và bấm nút, không chạm vào luật chơi. */
export class Bot {
  readonly opt: BotOptions;
  private n = 0;
  constructor(opt: Partial<BotOptions> = {}) {
    this.opt = { echoes: false, hurry: true, react: 0.28, strafe: false, ...opt };
  }

  decide(s: Session): Input {
    const i = noInput();
    this.n++;
    if (s.phase === 'scene') {
      i.fHeld = true;
      i.confirm = this.opt.hurry && this.n % 4 === 0;
      return i;
    }
    if (s.phase === 'clear') {
      i.confirm = this.n % 40 === 0;
      return i;
    }
    if (s.phase !== 'play') return i;
    const w = s.world;
    const p = w.player;
    const move = (to: Vec) => {
      const y = yawTo(p, to);
      i.mx = Math.sin(y);
      i.mz = Math.cos(y);
      i.aim = y;
    };

    if (this.evade(w, i)) {
      // Đang rời vùng đỏ mà quái còn trong tầm thì vẫn vung dùi.
      if (this.opt.strafe && !i.dodge && !i.r) this.swing(w, i);
      return i;
    }

    if (s.tutorial >= 0) {
      if (s.tutorialMark) move(s.tutorialMark);
      else if (s.tutorial === 1 && w.enemies[0]) this.fight(w, w.enemies[0], 0.5, i, move);
      else if (s.tutorial === 2) i.dodge = this.n % 20 === 0;
      else if (s.tutorial === 3) i.q = this.n % 20 === 0;
      return i;
    }

    const b = w.boss;
    const foes = w.enemies.filter((e) => e.spawn <= 0);
    const near = foes.sort((a, c) => dist(a, p) - dist(c, p))[0];
    if (near && (!b || dist(near, p) < 6)) {
      this.fight(w, near, ENEMIES[near.kind].radius, i, move, near.kind === 'linh-vo-oc' && near.broken <= 0 ? near.yaw : null);
      return i;
    }
    if (b && b.hp > 0) {
      if (b.targetable) this.fight(w, b, b.radius, i, move);
      return i;
    }
    if (s.zoneActive) return i;

    // Đi tiếp, hoặc rẽ vào ngách tìm Tiếng Vọng khi đã sạch khoảng cạnh đó.
    let goal = s.goal;
    if (this.opt.echoes && s.echoPending && !s.def.zones.some((_, k) => !s.cleared.has(k))) goal = s.def.echo!.node;
    if (goal) move(this.steer(w, s.geo.waypoint(p, goal)));
    return i;
  }

  /** Vòng qua vật cản nằm trên đường. */
  private steer(w: World, to: Vec): Vec {
    const p = w.player;
    const y = yawTo(p, to);
    const d = dist(p, to);
    for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const q = along(p, y + off, Math.min(2.6, d));
      const hit = w.geo.def.blockers.some((k) => k.solid && dist(k, q) < k.r + PLAYER.radius + 0.1) || w.geo.edge(q) > -0.2;
      if (!hit) return q;
    }
    return to;
  }

  private fight(w: World, t: Vec, r: number, i: Input, move: (v: Vec) => void, guardYaw: number | null = null) {
    const p = w.player;
    const gap = dist(p, t) - r;
    const to = yawTo(p, t);
    i.aim = to;
    if (guardYaw !== null) {
      // Lính Vỏ Ốc: dùng Sóng Trống, không thì vòng ra sau.
      if (w.unlocks.e && p.cds.e <= 0 && gap < 4) return void (i.e = true);
      if (Math.abs(angleDiff(guardYaw, yawTo(t, p))) < ENEMIES['linh-vo-oc'].guardHalf + 0.15) {
        const side = angleDiff(guardYaw, yawTo(t, p)) >= 0 ? 1 : -1;
        return move(along(t, yawTo(t, p) + side * 0.8, r + 1.7));
      }
    }
    if (w.unlocks.f && p.cds.f <= 0 && gap < 7 && w.boss) return void (i.f = true);
    if (gap > 1.9) {
      move(this.steer(w, t));
      if (p.cds.q <= 0 && gap < 5 && this.n % 5 === 0) i.q = true;
      return;
    }
    if (p.cds.q <= 0 && this.n % 30 === 0) i.q = true;
    else if (w.unlocks.e && p.cds.e <= 0 && w.enemies.length > 2) i.e = true;
    else i.attack = this.n % 8 === 0;
    if (this.opt.strafe) {
      // Giữ khoảng cách vừa tầm dùi, thỉnh thoảng đổi chiều vòng.
      const side = Math.floor(this.n / 150) % 2 ? 1 : -1;
      const y = to + side * (Math.PI / 2 - clamp((gap - 1.1) * 0.9, -0.9, 0.9));
      i.mx = Math.sin(y);
      i.mz = Math.cos(y);
      i.attackHeld = true;
    }
  }

  private swing(w: World, i: Input) {
    const p = w.player;
    const t = w.targets().sort((a, b) => dist(a, p) - a.r - dist(b, p) + b.r)[0];
    if (!t || dist(t, p) - t.r > 2.3) return;
    i.aim = yawTo(p, t);
    i.attackHeld = true;
    i.attack = this.n % 8 === 0;
  }

  /** Rời khỏi vùng đỏ; hết đường thì né hoặc bật khiên. */
  private evade(w: World, i: Input): boolean {
    const p = w.player;
    const danger = w.hazards.filter((h) => (!h.aim || h.kind === 'ngam-nuoc') && !h.hit && h.t > this.opt.react);
    const jet = danger.find((h) => h.kind === 'ngam-nuoc' && h.delay - h.t < 0.16 && World.inHazard(h, p, 0.8));
    if (jet && w.unlocks.r && (p.cds.r <= 0 || p.shield > 0)) {
      i.r = p.shield <= 0;
      return true;
    }
    const threat = danger.filter((h) => this.willHit(h, p));
    const shots = w.projectiles.filter((o) => !o.friendly && dist(o, p) < 3.6 && Math.abs(angleDiff(o.yaw, yawTo(o, p))) < 0.5);
    const biters = w.enemies.filter((e) => e.state === 'windup' && e.kind !== 'nam-cam' && e.kind !== 'tuong-dat' && dist(e, p) < 4 && e.t > ENEMIES[e.kind].windup - 0.16);
    if (!threat.length && !shots.length && !biters.length) return false;

    const urgent = threat.some((h) => h.delay - h.t < 0.14 || h.shape.type === 'ring') || shots.length > 0 || biters.length > 0;
    const free = this.escape(w, danger);
    if (free) {
      const y = yawTo(p, free);
      i.mx = Math.sin(y);
      i.mz = Math.cos(y);
    }
    i.aim = yawTo(p, w.boss ?? p);
    if (urgent) {
      const wantShield = w.unlocks.r && p.cds.r <= 0 && (shots.length > 0 || p.cds.dodge > 0);
      if (wantShield) i.r = true;
      else if (p.cds.dodge <= 0) i.dodge = true;
      else if (!threat.length) return false;
    }
    return true;
  }

  private willHit(h: Hazard, p: Vec): boolean {
    if (h.shape.type !== 'ring') return World.inHazard(h, p, 0.5);
    const r = h.shape.r0 + Math.max(0, h.t - h.delay) * h.shape.speed;
    const gap = dist(h, p) - r;
    return h.t > h.delay && gap > -0.3 && gap < h.shape.speed * 0.2;
  }

  private escape(w: World, danger: Hazard[]): Vec | null {
    const p = w.player;
    const c = w.confine;
    for (const d of [1.2, 2.4, 3.6, 5, 7]) {
      let best: Vec | null = null;
      let score = Infinity;
      for (let k = 0; k < 16; k++) {
        const q = along(p, (k / 16) * TAU, d);
        if (w.geo.edge(q) > -0.6 || (c && dist(q, c) > c.r - 0.8)) continue;
        if (w.holes.some((h) => dist(h, q) < h.r + 0.6)) continue;
        if (danger.some((h) => h.shape.type !== 'ring' && World.inHazard(h, q, 0.5))) continue;
        const cost = w.boss ? dist(q, w.boss) : 0;
        if (cost < score) {
          score = cost;
          best = q;
        }
      }
      if (best) return best;
    }
    return null;
  }
}
