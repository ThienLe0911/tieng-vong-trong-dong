import * as THREE from 'three';
import { PLAYER } from '../core/data/balance.ts';
import { HOLD, rateOf, type Find, type Rig } from './body.ts';
import { ankleOf, centre, gait, legPose, lift, pitchDown, pitchUp, solveLeg, swing, type LegSize } from './leg.ts';
import { Sway, type Strand } from './sway.ts';

/** Đòn đánh thường: chân được đi riêng. */
const SWING = /^atk\d$/;
const WALK = /^(run|walk)$/;
/** Động tác mà chân bay, quỳ hoặc nằm: lấy nguyên góc trong động tác, không giữ bàn chân trên đất. */
const FREE = new Set(['dodge', 'q', 'die', 'kneel', 'sit']);
/** Đi ngang thì hông xoay về hướng đi nhiều nhất chừng này (radian). */
const HIP_TURN = 0.85;
/** Cỡ các khớp chân lúc nghỉ, khớp với `scripts/models/human.ts`. */
const SOLE = { ankle: 0.08, toe: 0.135 };
const TORSO = ['hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'armL', 'foreL', 'handL', 'shoulderR', 'armR', 'foreR', 'handR'] as const;
const LEGS = ['legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'] as const;
const ALL = [...TORSO, ...LEGS];
type Name = (typeof ALL)[number];

const STRANDS: Strand[] = [
  ...(['L', 'R'] as const).flatMap((s): Strand[] => {
    const [sash, band] = s === 'L' ? [0.43, 0.2] : [0.35, 0.16];
    return [
      { bone: `sash${s}1`, tip: [0, -sash * 0.5, -0.02], k: 90, c: 5, wind: 3.2, hang: 0.55, max: 0.95 },
      { bone: `sash${s}2`, tip: [0, -sash * 0.5, -0.01], k: 60, c: 4, wind: 3.6, hang: 0.45, max: 0.75 },
      { bone: `band${s}1`, tip: [0, -band * 0.5, -0.035], k: 110, c: 5, wind: 3.4, hang: 0.5, max: 1.0 },
      { bone: `band${s}2`, tip: [0, -band * 0.5, 0.01], k: 80, c: 4, wind: 4, hang: 0.4, max: 0.8 },
      { bone: `lock${s}`, tip: [0, -0.16, 0], k: 170, c: 9, wind: 1.6, hang: 0.4, max: 0.3 },
    ];
  }),
  { bone: 'hair', tip: [0, 0.1, -0.05], k: 420, c: 14, wind: 1, hang: 0, max: 0.14 },
  { bone: 'nape', tip: [0, -0.12, -0.01], k: 190, c: 9, wind: 1.6, hang: 0.3, max: 0.3 },
];

const UP = new THREE.Vector3(0, 1, 0);
const RIGHT = new THREE.Vector3(1, 0, 0);
const FRONT = new THREE.Vector3(0, 0, 1);
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const quats = () => Object.fromEntries(ALL.map((n) => [n, new THREE.Quaternion()])) as Record<Name, THREE.Quaternion>;

interface Pose {
  q: Record<Name, THREE.Quaternion>;
  /** Chỗ của hông so với gốc nhân vật. */
  at: THREE.Vector3;
}
const pose = (): Pose => ({ q: quats(), at: new THREE.Vector3() });

/** Lấy tư thế của một động tác ở thời điểm bất kỳ. */
class Sampler {
  readonly clip: THREE.AnimationClip;
  private turns: [Name, THREE.Interpolant][] = [];
  private move: THREE.Interpolant | null = null;
  constructor(clip: THREE.AnimationClip) {
    this.clip = clip;
    for (const t of clip.tracks) {
      const [bone, prop] = t.name.split('.') as [Name, string];
      const get = (t as unknown as { createInterpolant(r?: Float32Array): THREE.Interpolant }).createInterpolant();
      if (prop === 'quaternion' && ALL.includes(bone)) this.turns.push([bone, get]);
      if (prop === 'position' && bone === 'hips') this.move = get;
    }
  }
  read(t: number, out: Pose) {
    for (const [n, i] of this.turns) out.q[n].fromArray(i.evaluate(t) as unknown as number[]).normalize();
    if (this.move) out.at.fromArray(this.move.evaluate(t) as unknown as number[]);
  }
}

/** Phần lệch so với động tác mới, tắt dần theo lò xo tới hạn: nối cả góc lẫn vận tốc nên không khựng, không giật. */
class Ease {
  private x = new THREE.Vector3();
  private v = new THREE.Vector3();
  private rate = 30;
  private t = 9;
  start(x: THREE.Vector3, v: THREE.Vector3, rate: number) {
    this.x.copy(x);
    this.v.copy(v).clampLength(0, x.length() * rate + 3);
    this.rate = rate;
    this.t = 0;
  }
  get live() {
    return this.t * this.rate < 12;
  }
  next(dt: number, out: THREE.Vector3) {
    this.t += dt;
    const { rate: r, t } = this;
    return out.copy(this.v).addScaledVector(this.x, r).multiplyScalar(t).add(this.x).multiplyScalar(Math.exp(-r * t));
  }
}

interface Foot {
  side: 1 | -1;
  key: 'L' | 'R';
  /** Mũi giày trong thế giới. */
  at: THREE.Vector3;
  yaw: number;
  pitch: number;
  /** `down`: đang tì đất. `run`: đang vung theo nhịp chạy. `step`: bước đặt lại chân. `clip`: bay theo động tác. */
  mode: 'down' | 'run' | 'step' | 'clip';
  /** Lúc rời đất: chỗ so với người, nhịp, độ chúc. */
  from: THREE.Vector3;
  u0: number;
  pitch0: number;
  yaw0: number;
  t: number;
}

const V = () => new THREE.Vector3();
const [a0, a1, a2, a3, a4, a5] = [V(), V(), V(), V(), V(), V()];
const [q0, q1, q2, q3, q4, q5, q6] = Array.from({ length: 7 }, () => new THREE.Quaternion()) as THREE.Quaternion[] & { length: 7 };
const toVec = (q: THREE.Quaternion, out: THREE.Vector3) => {
  const s = q.w < 0 ? -1 : 1;
  const w = clamp(q.w * s, -1, 1);
  const n = Math.hypot(q.x, q.y, q.z);
  return n < 1e-7 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar((s * 2 * Math.acos(w)) / n);
};
const fromVec = (v: THREE.Vector3, out: THREE.Quaternion) => {
  const a = v.length();
  return a < 1e-7 ? out.identity() : out.setFromAxisAngle(a5.copy(v).divideScalar(a), a);
};

/**
 * Bộ phát động tác của An. Mỗi khung hình: lấy tư thế thân trên từ động tác đang phát, chân đi theo nhịp riêng
 * và bàn chân đứng yên tại chỗ đã đặt trên mặt đất, rồi tóc, khăn, tạp dề đung đưa theo.
 */
export class HeroBody implements Rig {
  private root: THREE.Object3D;
  private find: Find;
  private bones: Record<Name, THREE.Object3D>;
  private aprons: Record<'L' | 'R', THREE.Object3D | null>;
  private samplers = new Map<THREE.AnimationClip, Sampler>();
  private name = 'idle';
  private main: Sampler | null = null;
  private t = 0;
  private rate = 1;
  private once = false;
  private go: THREE.Vector2 | null = null;

  private clip = pose();
  private gaitPose = pose();
  private out = pose();
  private last = pose();
  /** Vận tốc góc của từng khớp ở khung hình trước (radian/giây). */
  private lastRate = Object.fromEntries(ALL.map((n) => [n, V()])) as Record<Name, THREE.Vector3>;
  private speedAt = V();
  private easing = Object.fromEntries(ALL.map((n) => [n, new Ease()])) as Record<Name, Ease>;
  private easingAt = new Ease();
  private jolt = 0.13;
  private started = false;
  private wasFree = false;
  private wasWalk = false;

  /** Nhịp chạy 0..1, đầu vòng là lúc chân trái chạm đất. */
  private phase = 0;
  /** Vận tốc đã làm mượt trong thế giới. */
  private flow = V();
  /** Phần đi tại chỗ: muốn đi mà người không dời (bị chặn). */
  private tread = V();
  /** Vận tốc người thật sự dời đi. */
  private real = V();
  private pos = V();
  private yaw = 0;
  private turnRate = 0;
  private lean = V();
  private feet: [Foot, Foot];
  private size: LegSize;
  private sway: Sway;
  private flap = { L: { a: 0, v: 0, b: 0 }, R: { a: 0, v: 0, b: 0 } };
  private restY: number;

  constructor(root: THREE.Object3D, find: Find) {
    this.root = root;
    this.find = find;
    this.bones = Object.fromEntries(ALL.map((n) => [n, root.getObjectByName(n)!])) as Record<Name, THREE.Object3D>;
    this.aprons = { L: root.getObjectByName('apronL') ?? null, R: root.getObjectByName('apronR') ?? null };
    this.size = { thigh: -this.bones.shinL.position.y, shin: -this.bones.footL.position.y, ...SOLE };
    this.feet = (['L', 'R'] as const).map((key) => ({ side: key === 'L' ? 1 : -1, key, at: V(), yaw: 0, pitch: 0, mode: 'down', from: V(), u0: 0, pitch0: 0, yaw0: 0, t: 0 })) as [Foot, Foot];
    this.sway = new Sway(root, STRANDS);
    this.restY = this.bones.hips.position.y;
    this.clip.at.copy(this.bones.hips.position);
    this.gaitPose.at.copy(this.bones.hips.position);
    this.play('idle', 0, 0);
  }

  get legs() {
    return this.walking && SWING.test(this.name) ? 'run' : this.name;
  }

  private sampler(name: string) {
    const c = this.find(name);
    if (!c) return null;
    let s = this.samplers.get(c);
    if (!s) this.samplers.set(c, (s = new Sampler(c)));
    return s;
  }

  play(name: string, dur: number, fade: number) {
    const s = this.sampler(name);
    if (!s) return;
    this.main = s;
    this.name = name;
    this.t = 0;
    this.rate = rateOf(s.clip, dur);
    this.once = dur > 0 || name === 'die';
    this.jolt = Math.max(0.05, fade);
  }

  stride(go: { x: number; z: number } | null) {
    this.go = go && (this.go ?? new THREE.Vector2()).set(go.x, go.z);
  }

  /** Chân đang đi hay chạy: do phím di chuyển, hoặc do cảnh truyện. */
  private get walking() {
    if (WALK.test(this.name)) return true;
    return SWING.test(this.name) && !!this.go && this.go.length() > 0.1;
  }

  update(dt: number) {
    if (!this.main || dt <= 0) return;
    this.t += dt * this.rate;
    const len = this.main.clip.duration;
    let cut = this.jolt;
    if (this.once && this.t >= len) {
      if (HOLD.has(this.name)) this.t = len;
      // Chờ vài khung hình xem luật chơi có nối sang động tác khác không, để chân không dừng rồi lại chạy.
      else if (this.t >= len + 0.1 * this.rate) {
        this.play('idle', 0, 0.2);
        cut = 0.2;
      }
    }
    this.main.read(this.once ? Math.min(this.t, len) : this.t % len, this.clip);

    const jumped = this.follow(dt);
    const walk = this.walking;
    const free = !walk && FREE.has(this.name);
    this.pace(dt, walk);
    this.compose(walk, dt);
    if (free) for (const n of LEGS) this.out.q[n].copy(this.clip.q[n]);
    if (walk !== this.wasWalk && !cut) cut = 0.13;
    if (this.started && !jumped) this.ease(dt, cut, free);
    this.jolt = 0;

    this.bones.hips.position.copy(this.out.at);
    for (const n of TORSO) this.bones[n].quaternion.copy(this.out.q[n]);
    this.stand(dt, walk, free, jumped || !this.started);
    if (free) for (const n of LEGS) this.bones[n].quaternion.copy(this.out.q[n]);
    this.remember(dt);
    this.hangApron(dt, jumped || !this.started);
    this.root.updateMatrixWorld(true);
    if (jumped || !this.started) this.sway.reset();
    this.sway.update(dt, this.keep);
    this.wasFree = free;
    this.wasWalk = walk;
    this.started = true;
  }

  /** Người đã dời đi đâu, xoay bao nhiêu từ khung hình trước. Trả về true nếu vừa nhảy sang chỗ khác. */
  private follow(dt: number) {
    this.root.updateWorldMatrix(true, false);
    const m = this.root.matrixWorld;
    const at = a0.setFromMatrixPosition(m);
    const f = a1.set(0, 0, 1).transformDirection(m);
    const yaw = Math.atan2(f.x, f.z);
    const moved = a2.copy(at).sub(this.pos);
    const jumped = this.started && (moved.length() > 1.6 || dt > 0.5);
    if (this.started && !jumped && dt > 1e-3) this.real.lerp(a4.copy(moved).setY(0).divideScalar(dt), 1 - Math.exp(-14 * dt));
    if (jumped) this.real.set(0, 0, 0);
    // Bị tường chặn thì chân vẫn bước, bàn chân trôi lùi đúng phần không đi được. Lệch ít thì bỏ qua.
    const want = this.goWorld(yaw, a3);
    const miss = a4.copy(want).sub(this.real);
    const lost = this.walking && !jumped && miss.length() > 0.55 * want.length() ? 1 : 0;
    this.tread.lerp(miss.multiplyScalar(lost), 1 - Math.exp(-6 * dt));
    this.turnRate = this.started && !jumped ? damp(this.turnRate, wrap(yaw - this.yaw) / dt, 12, dt) : 0;
    if (jumped) for (const p of this.feet) p.at.add(moved);
    const slope = at.y - this.pos.y;
    if (!jumped && this.started) for (const p of this.feet) p.at.y += slope;
    this.pos.copy(at);
    this.yaw = yaw;
    return jumped;
  }

  /** Vận tốc muốn đi, trong thế giới. Cảnh truyện không có phím bấm thì lấy vận tốc người đang dời đi. */
  private goWorld(yaw: number, out: THREE.Vector3) {
    if (!this.go && this.walking && this.real.length() > 0.3) return out.copy(this.real);
    const v = this.name === 'walk' ? 1.4 : PLAYER.speed;
    const [x, z] = this.go ? [this.go.x, this.go.y] : this.walking ? [0, v] : [0, 0];
    return out.set(x * Math.cos(yaw) + z * Math.sin(yaw), 0, z * Math.cos(yaw) - x * Math.sin(yaw));
  }

  private pace(dt: number, walk: boolean) {
    const want = this.goWorld(this.yaw, a0);
    if (!walk) want.set(0, 0, 0);
    // Nghiêng người theo gia tốc: bắt đầu chạy thì chúi, dừng thì ngả, rẽ thì nghiêng vào trong.
    a1.copy(want).sub(this.flow).multiplyScalar(0.035);
    a1.x += Math.cos(this.yaw) * this.turnRate * this.flow.length() * 0.004;
    a1.z -= Math.sin(this.yaw) * this.turnRate * this.flow.length() * 0.004;
    a1.clampLength(0, 0.24);
    this.lean.lerp(a1, 1 - Math.exp(-11 * dt));
    this.flow.lerp(want, 1 - Math.exp(-13 * dt));
  }

  /** Hướng chân đang đi so với hướng mặt, phần hông xoay theo, và bước đang tiến (1) hay lùi (-1) so với mũi giày. */
  private heading() {
    const speed = this.flow.length();
    const to = speed > 0.05 ? Math.atan2(this.flow.x, this.flow.z) - this.yaw : 0;
    const hip = HIP_TURN * Math.sin(to) * Math.min(1, speed / 2);
    return { to, hip, ahead: Math.cos(to - hip), speed };
  }

  /** Ghép thân trên và hông; góc chân tính sau. */
  private compose(walk: boolean, dt: number) {
    const { q } = this.out;
    for (const n of TORSO) q[n].copy(this.clip.q[n]);
    this.out.at.copy(this.clip.at);
    if (walk) {
      if (!this.wasWalk) this.startGait();
      const { hip: h, ahead, speed } = this.heading();
      const g = gait(speed, ahead);
      this.phase = (this.phase + dt / g.cycle) % 1;
      const s = this.sampler(this.name === 'walk' ? 'walk' : 'run');
      s?.read(this.phase * s.clip.duration, this.gaitPose);
      const G = this.gaitPose;
      const swinging = SWING.test(this.name);
      if (!swinging) for (const n of TORSO) q[n].copy(G.q[n]);
      const k = Math.min(1, speed / 2);
      // Thân trên giữ hướng của nó, hông xoay một phần về hướng đi, cột sống và ngực chia nhau phần vặn.
      const belly = q0.copy(q.hips).multiply(q.spine);
      const chest = q1.copy(belly).multiply(q.chest);
      const hips = q2.setFromAxisAngle(UP, h).multiply(G.q.hips);
      belly.slerp(q3.copy(hips).multiply(G.q.spine), swinging ? 0.4 : 0);
      if (!swinging) belly.premultiply(q3.setFromAxisAngle(UP, h * 0.5));
      q.hips.copy(hips);
      q.spine.copy(q3.copy(hips).invert()).multiply(belly);
      q.chest.copy(q3.copy(belly).invert()).multiply(chest);
      // Bước chậm thì người nhún ít hơn.
      const rest = this.restY;
      this.out.at.copy(G.at);
      this.out.at.y = rest + (G.at.y - rest) * (0.6 + 0.4 * k);
      // Đi ngang và lùi thì hạ thấp trọng tâm.
      this.out.at.y -= 0.03 * (1 - ahead) * k;
      if (swinging) this.out.at.y += Math.min(0, this.clip.at.y - rest) * 0.35;
    }
    // Nghiêng cả người quanh bàn chân.
    const c = Math.cos(this.yaw);
    const n = Math.sin(this.yaw);
    const lx = this.lean.x * c - this.lean.z * n;
    const lz = this.lean.x * n + this.lean.z * c;
    const a = Math.hypot(lx, lz);
    if (a > 1e-4) {
      q4.setFromAxisAngle(a0.set(lz / a, 0, -lx / a), a);
      q.hips.premultiply(q4);
      this.out.at.x += lx * 0.25;
      this.out.at.z += lz * 0.25;
    }
  }

  /** Đổi động tác: phần lệch so với tư thế vừa rồi tắt dần, giữ nguyên đà đang có. */
  private ease(dt: number, cut: number, free: boolean) {
    const change = cut > 0;
    const freed = free !== this.wasFree;
    const list = free || this.wasFree ? ALL : TORSO;
    const rate = 4.4 / Math.max(0.05, cut || 0.13);
    for (const n of list) {
      const leg = (LEGS as readonly string[]).includes(n);
      if (leg && !free) continue;
      const e = this.easing[n];
      const q = this.out.q[n];
      if (change || (leg && freed)) {
        toVec(q0.copy(q).invert().premultiply(this.last.q[n]), a0);
        // Khung hình này đã đi thêm một đoạn theo đà cũ.
        e.start(a0, this.lastRate[n], rate);
      }
      if (e.live) q.premultiply(fromVec(e.next(dt, a2), q5));
    }
    if (change) this.easingAt.start(a0.copy(this.last.at).sub(this.out.at), this.speedAt, rate);
    if (this.easingAt.live) this.out.at.add(this.easingAt.next(dt, a2));
  }

  private remember(dt: number) {
    for (const n of ALL) {
      const q = this.bones[n].quaternion;
      if (this.started) {
        toVec(q0.copy(this.last.q[n]).invert().premultiply(q), this.lastRate[n]).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 25);
      }
      this.last.q[n].copy(q);
    }
    // Phần hông hạ thêm cho chân với tới được tính riêng, không để cộng hai lần.
    a0.copy(this.bones.hips.position).setY(this.bones.hips.position.y + Math.min(0.14, this.sink));
    if (this.started) this.speedAt.copy(a0).sub(this.last.at).divideScalar(dt).clampLength(0, 3);
    this.last.at.copy(a0);
  }

  // ---------- Bàn chân ----------

  private startGait() {
    // Chân ở phía sau hơn (theo hướng đi) bước trước.
    const want = this.goWorld(this.yaw, a0);
    const back = (f: Foot) => (f.at.x - this.pos.x) * want.x + (f.at.z - this.pos.z) * want.z;
    const [l, r] = this.feet;
    const first = back(l) <= back(r) ? 0 : 0.5;
    this.phase = (0.62 + first) % 1;
    this.flow.copy(want).multiplyScalar(0.35);
  }

  /** Khớp háng của một chân trong thế giới, theo tư thế vừa ghép. */
  private hip(side: 1 | -1, p: Pose, out: THREE.Vector3) {
    return out.set(this.bones.legL.position.x * side, 0, 0).applyQuaternion(p.q.hips).add(p.at).applyAxisAngle(UP, this.yaw).add(this.pos);
  }

  private stand(dt: number, walk: boolean, free: boolean, snap: boolean) {
    const facing = q6.setFromAxisAngle(UP, this.yaw);
    const { to: head, hip, ahead, speed } = this.heading();
    const g = gait(speed, ahead);
    const push = 0.6 + 0.35 * Math.min(1, speed / PLAYER.speed);
    const hipYaw = this.yaw + (walk ? hip : 0);
    const ground = this.pos.y;

    for (const f of this.feet) {
      const other = this.feet[f.side === 1 ? 1 : 0];
      if (walk) {
        const ph = (this.phase + (f.side === 1 ? 0 : 0.5)) % 1;
        const toward = a0.set(Math.sin(this.yaw + head), 0, Math.cos(this.yaw + head));
        // Chỗ chân sẽ đáp, so với người.
        const land = a1.set(Math.cos(hipYaw), 0, -Math.sin(hipYaw)).multiplyScalar(0.075 * f.side).addScaledVector(toward, g.step / 2);
        land.x += Math.sin(hipYaw) * centre(ahead) + (this.out.at.x * Math.cos(this.yaw) + this.out.at.z * Math.sin(this.yaw));
        land.z += Math.cos(hipYaw) * centre(ahead) + (this.out.at.z * Math.cos(this.yaw) - this.out.at.x * Math.sin(this.yaw));
        if (f.mode === 'down') {
          f.at.addScaledVector(this.tread, -dt);
          const s = Math.min(1, ph / g.duty);
          f.pitch = damp(f.pitch, ph < g.duty ? pitchDown(s, ahead, push) : f.pitch, 40, dt);
          const far = ankleOf(f.at, f.yaw, Math.min(1.15, f.pitch + 0.5), this.size, a2).distanceTo(this.hip(f.side, this.out, a3)) > (this.size.thigh + this.size.shin) * 0.995;
          if ((ph >= g.duty && ph < 0.97) || (far && ph > 0.04)) this.liftOff(f, 'run', ph);
        } else if (f.mode !== 'run') this.liftOff(f, 'run', Math.max(ph, g.duty));
        if (f.mode === 'run') {
          if (ph < f.u0 - 0.02) {
            f.mode = 'down';
            f.at.copy(land).add(this.pos).setY(ground);
            f.yaw = hipYaw;
            f.pitch = pitchDown(0, ahead, push);
          } else {
            const u = clamp((ph - f.u0) / Math.max(0.05, 1 - f.u0), 0, 1);
            const back = -speed * g.cycle * (1 - f.u0) * 0.3;
            const end = back * (1 + 0.7 * (1 - ahead));
            f.at.set(swing(u, f.from.x, land.x, back * toward.x, end * toward.x), 0, swing(u, f.from.z, land.z, back * toward.z, end * toward.z)).add(this.pos);
            const high = 0.05 + 0.15 * Math.min(1, speed / PLAYER.speed) * (0.6 + 0.4 * Math.max(0, ahead));
            f.pitch = pitchUp(u, f.pitch0, ahead, push);
            f.at.y = ground + lift(u, high, ahead) + f.from.y * (1 - THREE.MathUtils.smoothstep(u, 0, 0.6)) + Math.max(0, Math.sin(-f.pitch)) * 0.19;
            f.yaw = f.yaw0 + wrap(hipYaw - f.yaw0) * THREE.MathUtils.smoothstep(u, 0, 0.8);
          }
        }
      } else {
        // Chỗ chân trong động tác.
        const C = this.clip;
        const leg = q0.copy(C.q.hips).multiply(C.q[`leg${f.key}`]);
        const knee = a0.set(0, -this.size.thigh, 0).applyQuaternion(leg).add(a1.set(this.bones.legL.position.x * f.side, 0, 0).applyQuaternion(C.q.hips)).add(C.at);
        const shin = leg.multiply(C.q[`shin${f.key}`]);
        const ankle = knee.add(a1.set(0, -this.size.shin, 0).applyQuaternion(shin));
        const foot = shin.multiply(C.q[`foot${f.key}`]);
        const target = ankle.add(a1.set(0, -this.size.ankle, this.size.toe).applyQuaternion(foot)).applyQuaternion(facing).add(this.pos);
        this.goal.copy(target).sub(this.pos);
        const nose = a2.copy(FRONT).applyQuaternion(foot);
        const pitch = Math.asin(clamp(-nose.y, -1, 1));
        const yaw = this.yaw + Math.atan2(nose.x, nose.z);
        if (snap) {
          f.mode = 'down';
          f.at.copy(target);
          f.pitch = pitch;
          f.yaw = yaw;
        } else if (free) {
          f.at.copy(target);
          f.pitch = pitch;
          f.yaw = yaw;
          f.mode = 'clip';
          f.from.set(0, 0, 0);
        } else {
          const high = target.y - ground;
          if (f.mode === 'run' || (this.wasFree && f.mode === 'clip')) this.liftOff(f, 'step', 0);
          if (f.mode === 'down') {
            const off = Math.hypot(target.x - f.at.x, target.z - f.at.z);
            const far = ankleOf(f.at, f.yaw, Math.min(1.15, f.pitch + 0.6), this.size, a3).distanceTo(this.hip(f.side, this.out, a4)) > (this.size.thigh + this.size.shin) * 0.995;
            if (high > 0.012) this.liftOff(f, 'clip', 0);
            else if ((off > 0.07 || Math.abs(wrap(yaw - f.yaw)) > 0.45) && (other.mode === 'down' || far || off > 0.5)) this.liftOff(f, 'step', 0);
            else f.pitch = damp(f.pitch, pitch, 22, dt);
          }
          if (f.mode === 'clip') {
            // Bay theo động tác, phần lệch ban đầu tắt dần.
            f.from.multiplyScalar(Math.exp(-20 * dt));
            f.at.copy(target).add(f.from);
            f.at.y = Math.max(ground, f.at.y);
            f.pitch = damp(f.pitch, pitch, 30, dt);
            f.yaw += wrap(yaw - f.yaw) * (1 - Math.exp(-25 * dt));
            if (high < 0.004 && f.from.length() < 0.05) {
              f.mode = 'down';
              f.at.y = ground;
            }
          } else if (f.mode === 'step') {
            f.t += dt / (SWING.test(this.name) ? 0.13 : 0.19);
            const u = Math.min(1, f.t);
            const e = u * u * (3 - 2 * u);
            f.at.set(f.from.x + this.pos.x, 0, f.from.z + this.pos.z).lerp(target, e);
            f.at.y = ground + f.from.y * (1 - e) + high * e + 0.07 * Math.sin(Math.PI * u);
            f.pitch = f.pitch0 + (pitch - f.pitch0) * e;
            f.yaw = f.yaw0 + wrap(yaw - f.yaw0) * e;
            if (u >= 1) f.mode = high > 0.012 ? 'clip' : 'down';
            if (f.mode === 'clip') f.from.set(0, 0, 0);
          }
        }
      }
    }
    if (free) {
      this.sink = 0;
      return;
    }
    // Chân đang tì đất mà với không tới thì hạ hông xuống, chứ không kéo lê bàn chân.
    let need = 0;
    for (const f of this.feet) {
      if (f.mode !== 'down') continue;
      const hip = this.hip(f.side, this.out, a3);
      const ankle = ankleOf(f.at, f.yaw, f.pitch, this.size, a2);
      const across = Math.hypot(ankle.x - hip.x, ankle.z - hip.z);
      const far = (this.size.thigh + this.size.shin) * 0.98;
      // Chân sau còn nhấc gót được.
      const behind = (ankle.x - hip.x) * Math.sin(f.yaw) + (ankle.z - hip.z) * Math.cos(f.yaw) < 0;
      if (!behind && across < far) need = Math.max(need, hip.y - ankle.y - Math.sqrt(far * far - across * across));
    }
    this.sink = need > this.sink ? Math.min(need, this.sink + 1.6 * dt) : damp(this.sink, need, 9, dt);
    this.out.at.y -= Math.min(0.14, this.sink);
    this.bones.hips.position.y = this.out.at.y;
    for (const f of this.feet) {
      const hips = q1.copy(facing).multiply(this.out.q.hips);
      const legs = this.legOut;
      solveLeg(this.hip(f.side, this.out, a3), hips, f.at, f.yaw, f.pitch, this.size, legs, f.mode !== 'down');
      this.bones[`leg${f.key}`].quaternion.copy(legs.leg);
      this.bones[`shin${f.key}`].quaternion.copy(legs.shin);
      this.bones[`foot${f.key}`].quaternion.copy(legs.foot);
    }
  }
  /** Hông đang hạ thêm bao nhiêu để chân trụ với tới. */
  private sink = 0;
  private legOut = legPose();
  /** Chỗ chân trong động tác, so với người. */
  private goal = V();

  private liftOff(f: Foot, mode: 'run' | 'step' | 'clip', ph: number) {
    f.mode = mode;
    f.u0 = ph;
    f.t = 0;
    f.pitch0 = f.pitch;
    f.yaw0 = f.yaw;
    f.from.copy(f.at).sub(this.pos);
    if (mode === 'clip') f.from.sub(this.goal);
  }

  // ---------- Vải và tóc ----------

  /** Vạt tạp dề: rủ xuống, bị gió ép vào đùi, đùi đưa ra trước thì hất lên. */
  private hangApron(dt: number, snap: boolean) {
    const down = a0.copy(UP).negate().applyQuaternion(q0.copy(this.bones.hips.quaternion).invert());
    const hang = Math.atan2(down.z, -down.y);
    const ahead = this.flow.x * Math.sin(this.yaw) + this.flow.z * Math.cos(this.yaw);
    const legs = { L: { up: 0, side: 0 }, R: { up: 0, side: 0 } };
    for (const s of ['L', 'R'] as const) {
      const d = a1.copy(UP).negate().applyQuaternion(this.bones[`leg${s}`].quaternion);
      // Đùi co lên quá ngang hông vẫn tính tiếp; chỉ lúc đưa ra sau mới chặn.
      legs[s].up = Math.atan2(d.z, d.z > 0 ? -d.y : Math.max(0.05, -d.y));
      legs[s].side = Math.atan2(d.x, Math.hypot(d.y, d.z));
    }
    // Hai vạt là một tấm: hai đùi áp vào nhau hoặc bắt chéo thì đùi đưa ra trước đội cả vạt bên kia lên.
    const cross = clamp((legs.R.side - legs.L.side) / 0.25, 0, 1);
    for (const s of ['L', 'R'] as const) {
      const bone = this.aprons[s];
      if (!bone) continue;
      const other = legs[s === 'L' ? 'R' : 'L'].up;
      const up = legs[s].up;
      // Chân bắt chéo thì hai vạt cùng ngả theo hướng giữa, không gấp đè lên nhau.
      const side = cross > 0 ? (legs.L.side + legs.R.side) / 2 : legs[s].side;
      const thigh = up + Math.max(0, other - up) * cross;
      const f = this.flap[s];
      const n = Math.max(1, Math.ceil(Math.min(dt, 0.25) * 120));
      const h = Math.min(dt, 0.25) / n;
      // Lúc đứng vải cách đùi vài phân; đùi co lên thì vải ngả xuống áp vào mặt đùi.
      const low = Math.max(thigh + 0.02 - 0.16 * clamp(thigh / 0.8, 0, 1), -0.06);
      if (snap) [f.a, f.v, f.b] = [low, 0, side];
      for (let i = 0; i < n; i++) {
        f.v += ((hang * 0.6 - f.a) * 70 - f.v * 9 - ahead * 1.2) * h;
        f.a += f.v * h;
        if (f.a > low + 0.4) [f.a, f.v] = [low + 0.4, Math.min(0, f.v)];
      }
      // Không bao giờ nằm sau mặt đùi.
      if (f.a < low) {
        f.v = clamp((low - f.a) / Math.max(dt, 1e-4), 0, 5) * 0.2;
        f.a = low;
      }
      f.b = side;
      // Xoay theo thứ tự này thì vạt vải trùng đúng hướng của đùi khi hai bên chạm nhau.
      bone.quaternion.setFromAxisAngle(RIGHT, -f.a).multiply(q1.setFromAxisAngle(FRONT, f.b));
    }
  }

  /** Đuôi khăn không được chui vào lưng và chân. */
  private keep = (bone: string, dir: THREE.Vector3) => {
    if (!bone.startsWith('sash') && !bone.startsWith('band')) return;
    const ref = bone.startsWith('sash') ? this.bones.hips : this.bones.chest;
    ref.getWorldQuaternion(q5);
    dir.applyQuaternion(q4.copy(q5).invert());
    if (bone.startsWith('band')) {
      // Dải khăn đầu không vắt ra trước mặt.
      dir.z = Math.min(dir.z, 0.02);
    } else {
      const d = a1.copy(UP).negate().applyQuaternion(this.bones[bone[4] === 'L' ? 'legL' : 'legR'].quaternion);
      const least = clamp(Math.atan2(-d.z, Math.max(0.05, -d.y)) - 0.12, -0.02, 0.8);
      if (dir.y < 0 && Math.atan2(-dir.z, -dir.y) < least) {
        const r = Math.hypot(dir.y, dir.z);
        dir.y = -Math.cos(least) * r;
        dir.z = -Math.sin(least) * r;
      }
    }
    dir.applyQuaternion(q5).normalize();
  };

  stop() {}
}
