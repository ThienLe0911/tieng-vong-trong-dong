import { type Vec, clamp, dist, lerp } from './math.ts';
import type { BossId, EnemyKind } from './data/balance.ts';

export interface Node extends Vec {
  r: number;
  y: number;
}
export interface Link {
  a: string;
  b: string;
  /** Nửa bề rộng lối đi. */
  w: number;
}
/** Vật cản hình trụ: chặn người khi `solid`, luôn chặn camera. */
export interface Blocker extends Vec {
  r: number;
  y0: number;
  y1: number;
  solid: boolean;
}
export interface Prop extends Vec {
  kind: string;
  s: number;
  yaw: number;
  y: number;
  /** Số ngẫu nhiên 0..1 để phần vẽ chọn biến thể. */
  v: number;
}
export interface Zone {
  node: string;
  groups: EnemyKind[][];
}
export type Theme = 'lang' | 'rung' | 'dam' | 'ghenh' | 'lo' | 'dai';

export interface LevelDef {
  id: number;
  theme: Theme;
  name: string;
  nodes: Record<string, Node>;
  links: Link[];
  spawn: { node: string; yaw: number };
  zones: Zone[];
  echo?: { node: string; letter: string };
  checkpoint?: string;
  boss?: { node: string; id: BossId };
  blockers: Blocker[];
  props: Prop[];
}

/** Hình học vùng đi được: hợp của các hình tròn (khoảng đất) và dải (lối đi). */
export class LevelGeo {
  readonly def: LevelDef;
  constructor(def: LevelDef) {
    this.def = def;
  }

  node(id: string): Node {
    const n = this.def.nodes[id];
    if (!n) throw new Error(`Không có khoảng đất ${id} ở ải ${this.def.id}`);
    return n;
  }

  /** Khoảng cách tới vùng đi được; âm là ở trong. */
  edge(p: Vec): number {
    let best = Infinity;
    for (const n of Object.values(this.def.nodes)) best = Math.min(best, dist(p, n) - n.r);
    for (const l of this.def.links) {
      const q = this.onLink(l, p);
      best = Math.min(best, Math.hypot(p.x - q.x, p.z - q.z) - l.w);
    }
    return best;
  }

  private onLink(l: Link, p: Vec): Vec & { t: number } {
    const a = this.node(l.a);
    const b = this.node(l.b);
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    return { x: a.x + dx * t, z: a.z + dz * t, t };
  }

  /** Kéo một điểm về trong vùng đi được, chừa lề `pad`. */
  project(p: Vec, pad: number): Vec {
    let best = Infinity;
    let out: Vec = p;
    const tryShape = (cx: number, cz: number, r: number) => {
      const lim = Math.max(0.05, r - pad);
      const d = Math.hypot(p.x - cx, p.z - cz);
      if (d - lim < best) {
        best = d - lim;
        out = d <= lim ? p : { x: cx + ((p.x - cx) / d) * lim, z: cz + ((p.z - cz) / d) * lim };
      }
    };
    for (const n of Object.values(this.def.nodes)) {
      tryShape(n.x, n.z, n.r);
      if (best <= 0) return p;
    }
    for (const l of this.def.links) {
      const q = this.onLink(l, p);
      tryShape(q.x, q.z, l.w);
      if (best <= 0) return p;
    }
    return out;
  }

  /** Độ cao mặt đất: khoảng đất phẳng, lối đi dốc đều giữa hai mép. */
  height(p: Vec): number {
    let best = Infinity;
    let y = 0;
    for (const n of Object.values(this.def.nodes)) {
      const d = dist(p, n) - n.r;
      if (d <= 0) return n.y;
      if (d < best) {
        best = d;
        y = n.y;
      }
    }
    for (const l of this.def.links) {
      const q = this.onLink(l, p);
      const d = Math.hypot(p.x - q.x, p.z - q.z) - l.w;
      if (d < best) {
        best = d;
        const a = this.node(l.a);
        const b = this.node(l.b);
        const len = dist(a, b);
        const t0 = a.r / len;
        const t1 = 1 - b.r / len;
        y = lerp(a.y, b.y, clamp((q.t - t0) / Math.max(0.001, t1 - t0), 0, 1));
      }
    }
    return y;
  }

  /** Khoảng đất nối thẳng với `id`. */
  beside(id: string): string[] {
    return this.def.links.flatMap((l) => (l.a === id ? [l.b] : l.b === id ? [l.a] : []));
  }

  /** Đang ở trong ngách cụt `id`: khoảng đất đó hoặc lối vào nó, không tính bãi ở đầu lối. */
  inNook(p: Vec, id: string): boolean {
    if (dist(p, this.node(id)) <= this.node(id).r) return true;
    return this.def.links.some((l) => {
      if (l.a !== id && l.b !== id) return false;
      const mouth = this.node(l.a === id ? l.b : l.a);
      const q = this.onLink(l, p);
      return dist(p, mouth) > mouth.r && dist(p, q) <= l.w;
    });
  }

  nearest(p: Vec): string {
    let best = Infinity;
    let id = '';
    for (const [k, n] of Object.entries(this.def.nodes)) {
      const d = Math.max(0, dist(p, n) - n.r);
      if (d < best) {
        best = d;
        id = k;
      }
    }
    return id;
  }

  /** Dãy khoảng đất từ `from` tới `to` theo các lối đi. */
  route(from: string, to: string): string[] {
    const prev = new Map<string, string>([[from, '']]);
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift()!;
      if (cur === to) {
        const out = [to];
        let k = to;
        while (prev.get(k)) out.unshift((k = prev.get(k)!));
        return out;
      }
      for (const l of this.def.links) {
        const nx = l.a === cur ? l.b : l.b === cur ? l.a : null;
        if (nx && !prev.has(nx)) {
          prev.set(nx, cur);
          queue.push(nx);
        }
      }
    }
    return [];
  }

  /** Điểm kế tiếp cần đi tới để đến `to`. */
  waypoint(p: Vec, to: string): Vec {
    const here = this.nearest(p);
    const path = this.route(here, to);
    const next = path[1];
    if (!next) return this.node(to);
    const a = this.node(here);
    const b = this.node(next);
    const len = dist(a, b);
    // Trên lối đi thì đi tiếp; còn trong khoảng đất thì nhắm miệng lối đi trước.
    const mouth = { x: lerp(a.x, b.x, Math.min(1, (a.r + 0.5) / len)), z: lerp(a.z, b.z, Math.min(1, (a.r + 0.5) / len)) };
    return dist(p, a) < a.r - 0.6 && dist(p, mouth) > 1.5 ? mouth : b;
  }
}

/** Đoạn thẳng a→b gặp vật cản đầu tiên ở tỉ lệ nào (1 nếu không gặp). Dùng cho camera. */
export function castBlockers(a: Vec & { y: number }, b: Vec & { y: number }, blockers: readonly Blocker[], pad = 0.35): number {
  let best = 1;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dy = b.y - a.y;
  const A = dx * dx + dz * dz;
  for (const k of blockers) {
    const r = k.r + pad;
    const fx = a.x - k.x;
    const fz = a.z - k.z;
    const C = fx * fx + fz * fz - r * r;
    let t0 = 0;
    let t1 = 1;
    if (A > 1e-9) {
      const B = 2 * (fx * dx + fz * dz);
      const D = B * B - 4 * A * C;
      if (D <= 0) continue;
      const s = Math.sqrt(D);
      t0 = Math.max(0, (-B - s) / (2 * A));
      t1 = Math.min(1, (-B + s) / (2 * A));
    } else if (C > 0) continue;
    if (t0 >= t1) continue;
    // Giới hạn theo chiều cao của khối trụ.
    if (Math.abs(dy) > 1e-9) {
      const u0 = (k.y0 - pad - a.y) / dy;
      const u1 = (k.y1 + pad - a.y) / dy;
      t0 = Math.max(t0, Math.min(u0, u1));
      t1 = Math.min(t1, Math.max(u0, u1));
      if (t0 >= t1) continue;
    } else if (a.y < k.y0 - pad || a.y > k.y1 + pad) continue;
    if (t0 < best) best = t0;
  }
  return best;
}
