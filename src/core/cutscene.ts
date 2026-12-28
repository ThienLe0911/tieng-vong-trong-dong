import { CALL_NAME_HOLD, SKIP_HOLD, STEP } from './data/balance.ts';
import type { ActorId, LineLook, Look, Mood, Spot, Step } from './data/script.ts';
import type { Input } from './input.ts';
import type { LevelGeo } from './level.ts';
import { mouthAt, readTime, speechTime } from './speech.ts';
import { lerp, yawTo, type Vec } from './math.ts';
import type { Anim } from './world.ts';

export interface Actor extends Vec {
  id: ActorId;
  yaw: number;
  /** Cao hơn mặt đất. */
  y: number;
  ghost: boolean;
  anim: Anim;
  move: { from: Vec; to: Vec; t: number; dur: number } | null;
}

export type Caption = { kind: 'line'; who: ActorId; text: string; note?: string } | { kind: 'narr' | 'quote' | 'letter' | 'call' | 'end'; text: string };

export interface Shot extends Vec {
  yaw: number;
  dist: number;
  h: number;
}

/** Móc ra ngoài: đổi bối cảnh và phát hiệu ứng. */
export interface Hooks {
  geo(): LevelGeo;
  scene(level: number, mood: Mood): void;
  fx(name: string): void;
  fade(): void;
}

export { readTime };

/** Chạy một danh sách bước truyện theo thời gian và phím bấm. */
export class Cutscene {
  readonly steps: Step[];
  actors = new Map<ActorId, Actor>();
  caption: Caption | null = null;
  shot: Shot | null = null;
  /** Tiến độ giữ F, 0..1. */
  call = 0;
  /** Tiến độ giữ Enter để bỏ qua, 0..1. */
  skip = 0;
  done = false;
  /** Sắc mặt của từng người, giữ nguyên tới khi có câu hoặc bước khác đổi. */
  private looks = new Map<ActorId, LineLook>();
  private i = -1;
  private t = 0;
  private wait = 0;
  private hooks: Hooks;
  private held = false;
  private seq = 1;

  constructor(steps: Step[], hooks: Hooks) {
    this.steps = steps;
    this.hooks = hooks;
    this.next(false);
  }

  /** Câu đang được nói thành tiếng: của ai và đã nói được bao lâu. */
  get speech(): { who: ActorId; text: string; t: number } | null {
    const s = this.steps[this.i];
    return !this.done && (s?.k === 'line' || s?.k === 'quote') && s.who ? { who: s.who, text: s.text, t: this.t } : null;
  }
  /** Sắc mặt lúc này; câu có hai sắc mặt thì đổi khi nói được nửa câu. */
  lookOf(id: ActorId): Look {
    const l = this.looks.get(id) ?? 'thuong';
    if (typeof l === 'string') return l;
    const s = this.speech;
    return s?.who === id && s.t < speechTime(s.text) / 2 ? l[0] : l[1];
  }
  /** Miệng mở bao nhiêu, 0..1. Chỉ người đang nói mới mở miệng. */
  mouthOf(id: ActorId): number {
    const s = this.speech;
    return s?.who === id ? mouthAt(s.text, s.t) : 0;
  }

  private at(s: Spot): Vec {
    const n = this.hooks.geo().node(s[0]);
    return { x: n.x + s[1], z: n.z + s[2] };
  }

  private next(fast: boolean) {
    this.caption = null;
    this.call = 0;
    while (++this.i < this.steps.length) {
      this.t = 0;
      if (this.run(this.steps[this.i]!, fast)) return;
    }
    this.done = true;
  }

  /** Thực hiện một bước; trả về true nếu phải dừng chờ. */
  private run(s: Step, fast: boolean): boolean {
    switch (s.k) {
      case 'line':
        this.caption = s.note ? { kind: 'line', who: s.who, text: s.text, note: s.note } : { kind: 'line', who: s.who, text: s.text };
        this.wait = readTime(s.text);
        this.looks.set(s.who, s.look);
        return !fast;
      case 'narr':
      case 'quote':
        this.caption = { kind: s.k, text: s.text };
        this.wait = readTime(s.text) + 0.4;
        return !fast;
      case 'letter':
        this.caption = { kind: 'letter', text: s.ch };
        this.wait = 3;
        if (!fast) this.hooks.fx('chu-cai');
        return !fast;
      case 'end':
        this.caption = { kind: 'end', text: 'HẾT' };
        this.wait = 6;
        return !fast;
      case 'callName':
        // Gọi tên không bỏ qua được.
        this.caption = { kind: 'call', text: 'Giữ F để Gọi tên' };
        this.wait = Infinity;
        return true;
      case 'wait':
        this.wait = s.t;
        return !fast;
      case 'put': {
        const p = this.at(s.at);
        const old = this.actors.get(s.id);
        const f = s.face;
        const other = typeof f === 'string' ? this.actors.get(f) : undefined;
        const yaw = typeof f === 'number' ? f : other ? yawTo(p, other) : (old?.yaw ?? 0);
        this.actors.set(s.id, { id: s.id, ...p, yaw, y: s.y ?? 0, ghost: s.ghost ?? false, anim: { name: s.anim ?? 'idle', seq: this.seq++, dur: 0 }, move: null });
        if (s.look) this.looks.set(s.id, s.look);
        return false;
      }
      case 'look':
        this.looks.set(s.id, s.look);
        return false;
      case 'go': {
        const a = this.actors.get(s.id);
        if (!a) return false;
        const to = this.at(s.to);
        if (fast) {
          a.x = to.x;
          a.z = to.z;
        } else {
          a.move = { from: { x: a.x, z: a.z }, to, t: 0, dur: s.dur };
          a.yaw = yawTo(a, to);
          a.anim = { name: 'walk', seq: this.seq++, dur: 0 };
        }
        return false;
      }
      case 'anim': {
        const a = this.actors.get(s.id);
        if (a) a.anim = { name: s.anim, seq: this.seq++, dur: s.dur ?? 0 };
        return false;
      }
      case 'hide':
        this.actors.delete(s.id);
        this.looks.delete(s.id);
        return false;
      case 'cam':
        this.shot = s.on ? { ...this.at(s.on), yaw: s.yaw ?? 0, dist: s.dist ?? 8, h: s.h ?? 3 } : null;
        return false;
      case 'fx':
        // Khi bỏ qua, chỉ giữ những hiệu ứng đổi trạng thái lâu dài.
        if (!fast || LASTING.has(s.fx)) this.hooks.fx(s.fx);
        return false;
      case 'fade':
        if (!fast) this.hooks.fade();
        return false;
      case 'scene':
        this.actors.clear();
        this.looks.clear();
        this.hooks.scene(s.level, s.mood);
        return false;
    }
  }

  step(i: Input) {
    if (this.done) return;
    this.t += STEP;
    for (const a of this.actors.values()) {
      const m = a.move;
      if (!m) continue;
      m.t += STEP;
      const k = Math.min(1, m.t / m.dur);
      a.x = lerp(m.from.x, m.to.x, k);
      a.z = lerp(m.from.z, m.to.z, k);
      if (k >= 1) {
        a.move = null;
        a.anim = { name: 'idle', seq: this.seq++, dur: 0 };
      }
    }
    const cur = this.steps[this.i];
    if (cur?.k === 'callName') {
      // Phải thả phím rồi giữ lại từ đầu nếu buông sớm.
      this.call = i.fHeld ? Math.min(1, this.call + STEP / CALL_NAME_HOLD) : 0;
      if (this.call >= 1) this.next(false);
      return;
    }
    this.skip = i.skipHeld ? Math.min(1, this.skip + STEP / SKIP_HOLD) : 0;
    if (this.skip >= 1) {
      this.skip = 0;
      this.next(true);
      return;
    }
    // Một lần bấm chỉ sang một câu, và không ăn phím bấm từ trước khi câu hiện.
    if (i.confirm && !this.held && this.t > 0.2 && cur?.k !== 'wait') this.next(false);
    else if (this.t >= this.wait) this.next(false);
    this.held = i.confirm;
  }
}

const LASTING = new Set(['im', 'co-tieng', 've', 'nha-tan', 'la-xanh', 'lua-am', 'song-ve']);
