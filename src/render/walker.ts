/**
 * Bộ phát động tác dùng chung cho mọi cơ thể có xương.
 * Mỗi khung hình: lấy tư thế thân từ động tác đang phát, chân đi theo nhịp riêng và bàn chân đứng yên tại chỗ
 * đã đặt trên mặt đất, đổi động tác thì giữ đà đang có, rồi các phần mềm đung đưa theo.
 * Con không có chân thì bỏ qua phần bàn chân; thân uốn liền mạch theo một con sóng chạy dọc các đốt.
 */
import * as THREE from 'three';
import { HOLD, rateOf, type Find, type Rig } from './body.ts';
import { ankleOf, centre, gait, legPose, lift, pitchDown, pitchUp, solveLeg, swing, STEPS, type LegSize, type Steps } from './leg.ts';
import { Ease, Sampler, fromVec, poseOf, toVec, type Pose } from './pose.ts';
import { Sway, type Strand } from './sway.ts';

const WALK = /^(run|walk)$/;

export interface LegSpec {
  /** Xương đùi, cẳng, bàn chân. */
  bones: readonly [string, string, string];
  side: 1 | -1;
  /** Chạm đất sớm hơn đầu vòng bao nhiêu phần vòng. */
  beat: number;
  /** Cổ chân cao hơn đế, mũi trước cổ chân, và nhấc gót nhiều nhất bao nhiêu (radian). */
  sole: { ankle: number; toe: number; raise?: number; hock?: boolean };
  /** Hai bàn chân cách nhau bao nhiêu khi đi (tính từ giữa), và lệch trước sau so với khớp háng. */
  wide: number;
  fore?: number;
}
/** Sóng uốn chạy dọc thân từ đầu tới đuôi. */
export interface Wave {
  bones: readonly string[];
  /** Biên độ góc từng đốt [gật, lắc, nghiêng]. */
  amp: readonly (readonly [number, number, number])[];
  /** Mỗi giây mấy vòng, đốt sau trễ hơn đốt trước bao nhiêu phần vòng. */
  hz: number;
  lag: number;
  /** Mạnh yếu và nhanh chậm theo động tác; không nêu thì là 1. */
  gain?: Record<string, [strong: number, fast: number]>;
}
/** Mốc giờ của một lần phát: [giây kể từ lúc bắt đầu, chỗ trong động tác (giây)]. */
export type Beat = readonly (readonly [number, number])[];

export interface Frame {
  root: string;
  legs: readonly LegSpec[];
  /** Xương lấy theo động tác, không kể chân. Bỏ trống thì lấy mọi xương có trong động tác đứng yên. */
  upper?: readonly string[];
  soft?: readonly string[];
  strands: readonly Strand[];
  /** Cỡ người so với An: mọi khoảng cách, mốc dời chân nhân theo số này. */
  k: number;
  speed: { walk: number; run: number };
  /** Tốc độ mà từ đó hông xoay và nhún hết cỡ. */
  brisk: number;
  steps: Steps;
  /** Đi ngang thì hông xoay về hướng đi nhiều nhất chừng này (radian). */
  hipTurn: number;
  lean: number;
  /** Bàn chân cuộn từ gót tới mũi nhiều hay ít: 1 là chân người, gần 0 là đặt cả tảng. */
  roll: number;
  /** Nhấc chân cao bao nhiêu lúc đi chậm, và thêm bao nhiêu lúc đi nhanh. */
  high: readonly [number, number];
  /** Lúc sắp chạm đất bàn chân đã đứng yên so với mặt đất chưa: 1 là đứng hẳn, 0 là còn bay theo người. */
  settle: number;
  /** Lúc rời đất bàn chân còn văng ra sau bao nhiêu phần đà: bỏ trống là 1; con chân ngắn chạy nhanh phải thu chân về sớm. */
  carry?: number;
  /** Bước đặt lại chân mất bao lâu. */
  step: number;
  /** Động tác mà chân được đi riêng khi có lệnh di chuyển. */
  swing: RegExp | null;
  /** Động tác mà chân bay, quỳ hoặc nằm: lấy nguyên góc trong động tác, không giữ bàn chân trên đất. */
  free: ReadonlySet<string>;
  /** Dời quá chừng này trong một khung hình là nhảy sang chỗ khác. */
  leap: number;
  /** Mốc giờ để đòn trong động tác trúng đúng lúc luật chơi tính. */
  beat?: (name: string, dur: number, clip: THREE.AnimationClip) => Beat | null;
  /** Động tác lặp suốt thời gian phát, thay vì kéo dài ra. */
  loop?: ReadonlySet<string>;
  /** Động tác dài bị một động tác ngắn chen ngang: hết động tác ngắn thì quay lại đúng chỗ đáng lẽ đang ở. */
  resume?: ReadonlySet<string>;
  /** Luật chơi dùng chung một tên động tác cho nhiều đòn: chọn bản hợp với đòn theo thời lượng. */
  pick?: (name: string, dur: number) => string;
  /** Động tác bắt đầu lúc người chơi không thấy (ngập nước): vào thẳng tư thế đầu, không nối từ dáng cũ. */
  hidden?: ReadonlySet<string>;
  /** Hết động tác này mà chưa có lệnh mới thì chuyển sang động tác lặp nào, thay vì đứng yên. */
  after?: Record<string, string>;
  wave?: readonly Wave[];
  /** Đổi động tác chậm hơn An mấy lần: người càng nặng thì hãm đà càng lâu. */
  blend: number;
  /** Rời đất, chạm đất thì gối và gót nối tiếp đúng góc đang có. */
  glide?: boolean;
  /** Chân trụ duỗi tới bao nhiêu phần thì phải nhấc lên bước tiếp. */
  stretch?: number;
  /** Nội suy góc bằng đường cong thay vì đoạn thẳng. */
  smooth?: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);
const FRONT = new THREE.Vector3(0, 0, 1);
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

interface Foot {
  spec: LegSpec;
  size: LegSize;
  /** Xương từ gốc tới chỗ nối đùi. */
  chain: string[];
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
  /** Độ chúc vừa đổi bao nhiêu mỗi giây, để đứng lại thì gót hạ tiếp chứ không đổi tốc độ đột ngột. */
  fall: number;
  yaw0: number;
  t: number;
  /** Độ nhấc gót đang hiện, và gối đang được làm mềm bao nhiêu (0..1). */
  shown: number;
  soft: number;
  /** Chỗ chân trong động tác ở khung hình trước, so với người. */
  aim: THREE.Vector3;
  /** Chỗ chân so với người ở khung hình trước, đang bay nhanh bao nhiêu, và đà mang vào bước đặt lại. */
  rel: THREE.Vector3;
  fly: THREE.Vector3;
  drive: THREE.Vector3;
}

const V = () => new THREE.Vector3();
const [a0, a1, a2, a3, a4] = [V(), V(), V(), V(), V()];
const [q0, q1, q2, q3, q4, q5, q6, q7] = Array.from({ length: 8 }, () => new THREE.Quaternion()) as THREE.Quaternion[] & { length: 8 };

export class Walker implements Rig {
  protected readonly root: THREE.Object3D;
  protected readonly bones: Record<string, THREE.Object3D>;
  protected readonly frame: Frame;
  private find: Find;
  private names: ReadonlySet<string>;
  private upper: readonly string[];
  private lower: readonly string[];
  private all: readonly string[];
  private samplers = new Map<THREE.AnimationClip, Sampler>();
  protected name = 'idle';
  private main: Sampler | null = null;
  private t = 0;
  private rate = 1;
  private beat: Beat | null = null;
  private end = 0;
  private once = false;
  private go: THREE.Vector2 | null = null;
  /** Động tác dài đang chờ quay lại. */
  private held: { name: string; dur: number; t: number } | null = null;

  private clip: Pose;
  private gaitPose: Pose;
  private out: Pose;
  private last: Pose;
  /** Vận tốc góc của từng khớp ở khung hình trước (radian/giây). */
  private lastRate: Record<string, THREE.Vector3>;
  private speedAt = V();
  private easing: Record<string, Ease>;
  private easingAt = new Ease();
  private easingSize: Record<string, Ease>;
  private sizeRate: Record<string, THREE.Vector3>;
  private jolt = 0.13;
  private started = false;
  /** Khung hình này vừa sang động tác khác. */
  private fresh = false;
  private wasFree = false;
  private wasWalk = false;

  /** Nhịp chạy 0..1, đầu vòng là lúc chân đầu tiên chạm đất. */
  private phase = 0;
  /** Vận tốc đã làm mượt trong thế giới. */
  protected flow = V();
  /** Phần đi tại chỗ: muốn đi mà người không dời (bị chặn). */
  private tread = V();
  /** Vận tốc người thật sự dời đi. */
  private real = V();
  private pos = V();
  protected yaw = 0;
  protected turnRate = 0;
  private lean = V();
  private feet: Foot[];
  private sway: Sway;
  private restY: number;
  /** Gốc xương lúc nghỉ nằm lệch trước sau bao nhiêu (thú bốn chân có gốc ở hông sau). */
  private restZ = 0;
  private waves: { at: number; gain: number }[];

  constructor(root: THREE.Object3D, find: Find, frame: Frame) {
    this.root = root;
    this.find = find;
    this.frame = frame;
    this.lower = frame.legs.flatMap((l) => l.bones);
    this.upper = frame.upper ?? [...new Set((find('idle')?.tracks ?? []).map((t) => t.name.split('.')[0]!))].filter((n) => !this.lower.includes(n));
    this.all = [...this.upper, ...this.lower];
    this.names = new Set(this.all);
    this.bones = Object.fromEntries(this.all.map((n) => [n, root.getObjectByName(n)!]));
    const rest = this.bones[frame.root]!.position;
    const fresh = () => poseOf(this.all, rest, frame.soft);
    [this.clip, this.gaitPose, this.out, this.last] = [fresh(), fresh(), fresh(), fresh()];
    this.lastRate = Object.fromEntries(this.all.map((n) => [n, V()]));
    this.easing = Object.fromEntries(this.all.map((n) => [n, new Ease()]));
    const soft = frame.soft ?? [];
    this.easingSize = Object.fromEntries(soft.map((n) => [n, new Ease()]));
    this.sizeRate = Object.fromEntries(soft.map((n) => [n, V()]));
    this.feet = frame.legs.map((spec) => {
      const [leg, shin, foot] = spec.bones.map((n) => this.bones[n]!) as [THREE.Object3D, THREE.Object3D, THREE.Object3D];
      const chain: string[] = [];
      for (let o = leg.parent; o && this.names.has(o.name); o = o.parent) chain.unshift(o.name);
      return { spec, chain, size: { thigh: -shin.position.y, shin: -foot.position.y, ...spec.sole }, at: V(), yaw: 0, pitch: 0, mode: 'down', from: V(), u0: 0, pitch0: 0, fall: 0, yaw0: 0, t: 0, shown: 0, soft: 0, aim: V(), rel: V(), fly: V(), drive: V() };
    });
    this.sway = new Sway(root, frame.strands);
    this.restY = rest.y;
    this.restZ = rest.z;
    this.waves = (frame.wave ?? []).map(() => ({ at: 0, gain: 1 }));
    this.play('idle', 0, 0);
  }

  get legs() {
    return this.walking && this.swinging ? 'run' : this.name;
  }
  private get swinging() {
    return this.frame.swing?.test(this.name) ?? false;
  }

  private sampler(name: string) {
    const c = this.find(name);
    if (!c) return null;
    let s = this.samplers.get(c);
    if (!s) this.samplers.set(c, (s = new Sampler(c, this.frame.root, this.names, this.frame.smooth)));
    return s;
  }

  play(name: string, dur: number, fade: number) {
    const s = this.sampler(this.frame.pick?.(name, dur) ?? name);
    if (!s) return;
    if (dur > 0 && this.once && this.frame.resume?.has(this.name) && this.name !== name) this.held = { name: this.name, dur: this.end, t: this.t };
    else this.held = null;
    this.main = s;
    this.name = name;
    this.t = 0;
    this.beat = this.frame.beat?.(name, dur, s.clip) ?? null;
    this.rate = this.beat || (dur > 0 && this.frame.loop?.has(name)) ? 1 : rateOf(s.clip, dur);
    this.end = this.beat ? this.beat[this.beat.length - 1]![0] : dur > 0 && this.frame.loop?.has(name) ? dur : s.clip.duration;
    this.once = dur > 0 || name === 'die';
    this.jolt = Math.max(0.05, fade) * this.frame.blend;
  }

  stride(go: { x: number; z: number } | null) {
    this.go = go && (this.go ?? new THREE.Vector2()).set(go.x, go.z);
  }

  /** Chân đang đi hay chạy: do lệnh di chuyển, hoặc do động tác. */
  private get walking() {
    if (!this.feet.length) return false;
    if (WALK.test(this.name)) return true;
    return this.swinging && !!this.go && this.go.length() > 0.1;
  }

  /** Đang ở chỗ nào trong động tác (giây). */
  private get now() {
    const len = this.main!.clip.duration;
    if (!this.once || this.frame.loop?.has(this.name)) return this.t % len;
    const t = Math.min(this.t, this.end);
    if (!this.beat) return t;
    let i = 0;
    while (i < this.beat.length - 2 && t > this.beat[i + 1]![0]) i++;
    const [[x0, y0], [x1, y1]] = [this.beat[i]!, this.beat[i + 1]!];
    return y0 + (y1 - y0) * clamp((t - x0) / Math.max(1e-6, x1 - x0), 0, 1);
  }

  update(dt: number) {
    if (!this.main || dt <= 0) return;
    this.t += dt * this.rate;
    let cut = this.jolt;
    if (this.held) {
      this.held.t += dt;
      const { name, dur, t } = this.held;
      if (this.t >= this.end && t < dur) {
        this.play(name, dur, 0.2);
        this.t = t;
        cut = this.jolt;
      }
    }
    if (this.once && this.t >= this.end) {
      if (HOLD.has(this.name)) this.t = this.end;
      // Chờ vài khung hình xem luật chơi có nối sang động tác khác không, để chân không dừng rồi lại chạy.
      else if (this.t >= this.end + 0.1 * this.rate) {
        this.play(this.frame.after?.[this.name] ?? 'idle', 0, 0.2);
        cut = 0.2 * this.frame.blend;
      }
    }
    this.main.read(this.now, this.clip);

    const jumped = this.follow(dt);
    const hidden = cut > 0 && !!this.frame.hidden?.has(this.name);
    const snap = jumped || hidden || !this.started;
    const walk = this.walking;
    const free = !walk && this.frame.free.has(this.name);
    this.pace(dt, walk);
    this.compose(walk, dt);
    if (free) for (const n of this.lower) this.out.q[n]!.copy(this.clip.q[n]!);
    if (walk !== this.wasWalk && !cut) cut = 0.13 * this.frame.blend;
    if (hidden) this.calm();
    else if (this.started && (!jumped || (this.frame.glide && dt < 0.5))) this.ease(dt, cut, free);
    this.jolt = 0;

    this.bones[this.frame.root]!.position.copy(this.out.at);
    for (const n of this.upper) this.bones[n]!.quaternion.copy(this.out.q[n]!);
    for (const n of this.frame.soft ?? []) this.bones[n]!.scale.copy(this.out.s[n]!);
    this.fresh = cut > 0;
    if (this.feet.length) this.stand(dt, walk, free, snap);
    if (free) for (const n of this.lower) this.bones[n]!.quaternion.copy(this.out.q[n]!);
    this.remember(dt);
    this.ripple(dt);
    this.dress?.(dt, snap);
    this.root.updateMatrixWorld(true);
    if (snap) this.sway.reset();
    this.sway.update(dt, this.keep);
    this.wasFree = free;
    this.wasWalk = walk;
    this.started = true;
  }
  /** Phần riêng của từng cơ thể, tính sau khi chân đã vào chỗ. */
  protected dress?(dt: number, snap: boolean): void;
  /** Đẩy phần mềm ra khỏi thân. */
  protected keep: (bone: string, dir: THREE.Vector3) => void = () => {};

  /** Người đã dời đi đâu, xoay bao nhiêu từ khung hình trước. Trả về true nếu vừa nhảy sang chỗ khác. */
  private follow(dt: number) {
    this.root.updateWorldMatrix(true, false);
    const m = this.root.matrixWorld;
    const at = a0.setFromMatrixPosition(m);
    const f = a1.set(0, 0, 1).transformDirection(m);
    const yaw = Math.atan2(f.x, f.z);
    const moved = a2.copy(at).sub(this.pos);
    const jumped = this.started && (moved.length() > this.frame.leap || dt > 0.5);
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

  /** Vận tốc muốn đi, trong thế giới. Không có lệnh di chuyển thì lấy vận tốc người đang dời đi. */
  private goWorld(yaw: number, out: THREE.Vector3) {
    if (!this.feet.length) return out.copy(this.real);
    if (!this.go && this.walking && this.real.length() > 0.3) return out.copy(this.real);
    const v = this.name === 'walk' ? this.frame.speed.walk : this.frame.speed.run;
    const [x, z] = this.go ? [this.go.x, this.go.y] : this.walking ? [0, v] : [0, 0];
    return out.set(x * Math.cos(yaw) + z * Math.sin(yaw), 0, z * Math.cos(yaw) - x * Math.sin(yaw));
  }

  private pace(dt: number, walk: boolean) {
    const want = this.goWorld(this.yaw, a0);
    if (!walk && this.feet.length) want.set(0, 0, 0);
    // Nghiêng người theo gia tốc: bắt đầu chạy thì chúi, dừng thì ngả, rẽ thì nghiêng vào trong.
    a1.copy(want).sub(this.flow).multiplyScalar(0.035);
    a1.x += Math.cos(this.yaw) * this.turnRate * this.flow.length() * 0.004;
    a1.z -= Math.sin(this.yaw) * this.turnRate * this.flow.length() * 0.004;
    a1.multiplyScalar(this.frame.lean).clampLength(0, 0.24);
    this.lean.lerp(a1, 1 - Math.exp(-11 * dt));
    this.flow.lerp(want, 1 - Math.exp(-13 * dt));
  }

  /** Hướng chân đang đi so với hướng mặt, phần hông xoay theo, và bước đang tiến (1) hay lùi (-1) so với mũi giày. */
  private heading() {
    const speed = this.flow.length();
    const to = speed > 0.05 ? Math.atan2(this.flow.x, this.flow.z) - this.yaw : 0;
    const hip = this.frame.hipTurn * Math.sin(to) * Math.min(1, speed / this.frame.brisk);
    return { to, hip, ahead: Math.cos(to - hip), speed };
  }

  /** Ghép thân trên và hông; góc chân tính sau. */
  private compose(walk: boolean, dt: number) {
    const { q } = this.out;
    for (const n of this.upper) q[n]!.copy(this.clip.q[n]!);
    for (const n of this.frame.soft ?? []) this.out.s[n]!.copy(this.clip.s[n]!);
    this.out.at.copy(this.clip.at);
    const hipsQ = q[this.frame.root]!;
    if (walk) {
      if (!this.wasWalk) this.startGait();
      const { hip: h, ahead, speed } = this.heading();
      const g = gait(speed, ahead, this.frame.steps);
      this.phase = (this.phase + dt / g.cycle) % 1;
      const s = this.sampler(this.name === 'walk' ? 'walk' : 'run');
      s?.read(this.phase * s.clip.duration, this.gaitPose);
      const G = this.gaitPose;
      const swinging = this.swinging;
      if (!swinging) for (const n of this.upper) q[n]!.copy(G.q[n]!);
      const k = Math.min(1, speed / this.frame.brisk);
      if (this.frame.hipTurn > 0) {
        // Thân trên giữ hướng của nó, hông xoay một phần về hướng đi, cột sống và ngực chia nhau phần vặn.
        const belly = q0.copy(hipsQ).multiply(q['spine']!);
        const chest = q1.copy(belly).multiply(q['chest']!);
        const hips = q2.setFromAxisAngle(UP, h).multiply(G.q[this.frame.root]!);
        belly.slerp(q3.copy(hips).multiply(G.q['spine']!), swinging ? 0.4 : 0);
        if (!swinging) belly.premultiply(q3.setFromAxisAngle(UP, h * 0.5));
        hipsQ.copy(hips);
        q['spine']!.copy(q3.copy(hips).invert()).multiply(belly);
        q['chest']!.copy(q3.copy(belly).invert()).multiply(chest);
      }
      // Bước chậm thì người nhún ít hơn.
      const rest = this.restY;
      this.out.at.copy(G.at);
      this.out.at.y = rest + (G.at.y - rest) * (0.6 + 0.4 * k);
      // Đi ngang và lùi thì hạ thấp trọng tâm.
      this.out.at.y -= 0.03 * this.frame.k * (1 - ahead) * k;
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
      hipsQ.premultiply(q4);
      this.out.at.x += lx * 0.25 * this.frame.k;
      this.out.at.z += lz * 0.25 * this.frame.k;
    }
  }

  /** Đổi động tác: phần lệch so với tư thế vừa rồi tắt dần, giữ nguyên đà đang có. */
  private ease(dt: number, cut: number, free: boolean) {
    const change = cut > 0;
    const freed = free !== this.wasFree;
    const list = free || this.wasFree ? this.all : this.upper;
    const rate = 4.4 / Math.max(0.05, cut || 0.13);
    for (const n of list) {
      const leg = this.lower.includes(n);
      if (leg && !free) continue;
      const e = this.easing[n]!;
      const q = this.out.q[n]!;
      if (change || (leg && freed)) {
        toVec(q0.copy(q).invert().premultiply(this.last.q[n]!), a0);
        // Khung hình này đã đi thêm một đoạn theo đà cũ.
        e.start(a0, this.lastRate[n]!, rate);
      }
      if (e.live) q.premultiply(fromVec(e.next(dt, a2), q5));
    }
    if (change) this.easingAt.start(a0.copy(this.last.at).sub(this.out.at), this.speedAt, rate);
    if (this.easingAt.live) this.out.at.add(this.easingAt.next(dt, a2));
    for (const [n, e] of Object.entries(this.easingSize)) {
      if (change) e.start(a0.copy(this.last.s[n]!).sub(this.out.s[n]!), this.sizeRate[n]!, rate);
      if (e.live) this.out.s[n]!.add(e.next(dt, a2));
    }
  }

  /** Bỏ hết phần đang nối dở. */
  private calm() {
    a0.set(0, 0, 0);
    this.easingAt.start(a0, a0, 30);
    for (const e of [...Object.values(this.easing), ...Object.values(this.easingSize)]) e.start(a0, a0, 30);
  }

  private remember(dt: number) {
    for (const n of this.all) {
      const q = this.bones[n]!.quaternion;
      if (this.started) {
        toVec(q0.copy(this.last.q[n]!).invert().premultiply(q), this.lastRate[n]!).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 25);
      }
      this.last.q[n]!.copy(q);
    }
    // Phần hông hạ thêm cho chân với tới được tính riêng, không để cộng hai lần.
    a0.copy(this.bones[this.frame.root]!.position).setY(this.bones[this.frame.root]!.position.y + Math.min(SINK * this.frame.k, this.sink));
    if (this.started) this.speedAt.copy(a0).sub(this.last.at).divideScalar(dt).clampLength(0, 3 * this.frame.k);
    this.last.at.copy(a0);
    for (const [n, v] of Object.entries(this.sizeRate)) {
      if (this.started) v.copy(this.out.s[n]!).sub(this.last.s[n]!).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 8);
      this.last.s[n]!.copy(this.out.s[n]!);
    }
  }

  /** Sóng uốn chạy dọc thân, cộng thêm vào tư thế; rẽ thì cả thân cong theo. */
  private ripple(dt: number) {
    this.frame.wave?.forEach((w, i) => {
      const s = this.waves[i]!;
      const [strong, fast] = w.gain?.[this.name] ?? [1, 1];
      s.gain = damp(s.gain, strong, 5, dt);
      s.at = (s.at + dt * w.hz * fast) % 1;
      w.bones.forEach((n, j) => {
        const wave = Math.sin((s.at - j * w.lag) * Math.PI * 2) * s.gain;
        const [x, y, z] = w.amp[j]!;
        this.bones[n]!.quaternion.multiply(q0.setFromEuler(EUL.set(x * wave, y * wave - clamp(this.turnRate, -3, 3) * 0.05 * Math.sign(y), z * wave)));
      });
    });
  }

  // ---------- Bàn chân ----------

  private startGait() {
    // Chân ở phía sau nhất (theo hướng đi) bước trước.
    const want = this.goWorld(this.yaw, a0);
    const back = (f: Foot) => (f.at.x - this.pos.x) * want.x + (f.at.z - this.pos.z) * want.z;
    // Bốn chân thì chỉ so hai chân sau.
    const [l, r] = this.feet as [Foot, Foot];
    this.phase = (0.62 + (back(l) <= back(r) ? 0 : 0.5)) % 1;
    // Chân nào đang nhấc dở thì chân đó bước tiếp.
    const up = this.frame.glide && this.feet.find((f) => f.mode !== 'down');
    if (up) this.phase = (1.72 - up.spec.beat) % 1;
    this.flow.copy(want).multiplyScalar(0.35);
  }

  /** Chỗ nối đùi so với gốc nhân vật ở một tư thế; `turn` nhận hướng của xương mang đùi. */
  private socket(f: Foot, p: Pose, out: THREE.Vector3, turn: THREE.Quaternion) {
    out.set(0, 0, 0);
    turn.identity();
    f.chain.forEach((n, i) => {
      if (i) out.add(a4.copy(this.bones[n]!.position).applyQuaternion(turn));
      else out.copy(p.at);
      turn.multiply(p.q[n]!);
    });
    return out.add(a4.copy(this.bones[f.spec.bones[0]]!.position).applyQuaternion(turn));
  }
  /** Chỗ nối đùi trong thế giới. */
  private hip(f: Foot, p: Pose, out: THREE.Vector3) {
    return this.socket(f, p, out, q7).applyAxisAngle(UP, this.yaw).add(this.pos);
  }

  private stand(dt: number, walk: boolean, free: boolean, snap: boolean) {
    const F = this.frame;
    const { k: K, roll } = F;
    const facing = q6.setFromAxisAngle(UP, this.yaw);
    const { to: head, hip, ahead, speed } = this.heading();
    const g = gait(speed, ahead, F.steps);
    const push = 0.6 + 0.35 * Math.min(1, speed / F.speed.run);
    const hipYaw = this.yaw + (walk ? hip : 0);
    const ground = this.pos.y;

    for (const f of this.feet) {
      const Z = f.size;
      const reach = (Z.thigh + Z.shin) * (F.stretch ?? (F.glide ? 0.945 : 0.995));
      const raise = Z.raise ?? 1.15;
      const heel = f.pitch;
      // Hai chân thì đổi từng chân một; bốn chân thì được nhấc hai chân cùng lúc.
      const settled = this.feet.filter((o) => o !== f && o.mode !== 'down').length < this.feet.length / 2;
      if (walk) {
        // Vừa hiện ra đã đi: hai chân bắt đầu từ ngay dưới người.
        if (!this.started) f.at.set(f.spec.wide * f.spec.side, 0, f.spec.fore ?? 0).applyAxisAngle(UP, this.yaw).add(this.pos);
        const ph = (this.phase + f.spec.beat) % 1;
        const toward = a0.set(Math.sin(this.yaw + head), 0, Math.cos(this.yaw + head));
        const mid = centre(ahead) * K + (f.spec.fore ?? 0);
        // Chỗ chân sẽ đáp, so với người.
        const land = a1.set(Math.cos(hipYaw), 0, -Math.sin(hipYaw)).multiplyScalar(f.spec.wide * f.spec.side).addScaledVector(toward, g.step / 2);
        land.x += Math.sin(hipYaw) * mid + (this.out.at.x * Math.cos(this.yaw) + (this.out.at.z - this.restZ) * Math.sin(this.yaw));
        land.z += Math.cos(hipYaw) * mid + ((this.out.at.z - this.restZ) * Math.cos(this.yaw) - this.out.at.x * Math.sin(this.yaw));
        if (f.mode === 'down') {
          f.at.addScaledVector(this.tread, -dt);
          const s = Math.min(1, ph / g.duty);
          f.pitch = damp(f.pitch, ph < g.duty ? pitchDown(s, ahead, push) * roll : f.pitch, 40, dt);
          const far = ankleOf(f.at, f.yaw, Math.min(raise, f.pitch + (F.glide ? 0.2 : 0.5)), Z, a2).distanceTo(this.hip(f, this.out, a3)) > reach;
          if ((ph >= g.duty && ph < 0.97) || (far && ph > 0.04)) this.liftOff(f, 'run', ph);
        } else if (f.mode !== 'run') this.liftOff(f, 'run', Math.max(ph, g.duty));
        if (f.mode === 'run') {
          if (ph < f.u0 - 0.02) {
            f.mode = 'down';
            f.at.copy(land).add(this.pos).setY(ground);
            // Chạm đất ở giữa hai khung hình: tính cả quãng người đã đi từ lúc đó.
            if (F.glide) f.at.addScaledVector(toward, -speed * g.cycle * Math.min(ph, 0.1));
            f.yaw = hipYaw;
            f.pitch = pitchDown(0, ahead, push) * roll;
          } else {
            const u = clamp((ph - f.u0) / Math.max(0.05, 1 - f.u0), 0, 1);
            const back = -speed * g.cycle * (1 - f.u0) * F.settle;
            const end = back * (1 + (1 - F.settle) * (1 - ahead));
            const off = back * (F.carry ?? 1);
            f.at.set(swing(u, f.from.x, land.x, off * toward.x, end * toward.x), 0, swing(u, f.from.z, land.z, off * toward.z, end * toward.z)).add(this.pos);
            const high = F.high[0] + F.high[1] * Math.min(1, speed / F.speed.run) * (0.6 + 0.4 * Math.max(0, ahead));
            f.pitch = f.pitch0 + (pitchUp(u, f.pitch0, ahead, push) - f.pitch0) * roll + (roll < 1 ? -f.pitch0 * (1 - roll) * THREE.MathUtils.smoothstep(u, 0, 0.8) : 0);
            f.at.y = ground + lift(u, high, ahead) * (F.glide ? THREE.MathUtils.smoothstep(u, -0.1, 0.22) : 1) + f.from.y * (1 - THREE.MathUtils.smoothstep(u, 0, 0.6)) + Math.max(0, Math.sin(-f.pitch)) * (Z.toe + 0.055 * K);
            f.yaw = f.yaw0 + wrap(hipYaw - f.yaw0) * THREE.MathUtils.smoothstep(u, 0, 0.8);
          }
        }
      } else {
        // Chỗ chân trong động tác.
        const C = this.clip;
        const hipAt = this.socket(f, C, a0, q0);
        const leg = q0.multiply(C.q[f.spec.bones[0]]!);
        const knee = a1.set(0, -Z.thigh, 0).applyQuaternion(leg).add(hipAt);
        const shin = leg.multiply(C.q[f.spec.bones[1]]!);
        const ankle = knee.add(a0.set(0, -Z.shin, 0).applyQuaternion(shin));
        const foot = shin.multiply(C.q[f.spec.bones[2]]!);
        const target = ankle.add(a0.set(0, -Z.ankle, Z.toe).applyQuaternion(foot)).applyQuaternion(facing).add(this.pos);
        this.goal.copy(target).sub(this.pos);
        // Đang bay mà đổi động tác thì phần chênh giữa hai chỗ đáp tắt dần, chân không nhảy.
        if (F.glide && this.fresh && f.mode === 'clip') {
          if (target.y - ground < 0.012 * K) {
            const at = a4.copy(f.aim).add(f.from);
            this.liftOff(f, 'step', 0);
            f.from.copy(at);
          } else f.from.add(f.aim).sub(this.goal);
        }
        f.aim.copy(this.goal);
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
            const far = ankleOf(f.at, f.yaw, Math.min(raise, f.pitch + 0.6), Z, a3).distanceTo(this.hip(f, this.out, a4_)) > reach;
            if (high > 0.012 * K) this.liftOff(f, 'clip', 0);
            else if ((off > 0.07 * K || Math.abs(wrap(yaw - f.yaw)) > 0.45) && (settled || far || off > 0.5 * K)) this.liftOff(f, 'step', 0);
            else if (F.glide) {
              const want = (damp(f.pitch, pitch, 30 / F.blend, dt) - f.pitch) / Math.max(dt, 1e-4);
              f.pitch += damp(f.fall, want, 14, dt) * dt;
            } else f.pitch = damp(f.pitch, pitch, 22, dt);
          }
          if (f.mode === 'clip') {
            // Bay theo động tác, phần lệch ban đầu tắt dần.
            f.from.multiplyScalar(Math.exp(-20 * dt));
            f.at.copy(target).add(f.from);
            f.at.y = Math.max(ground, f.at.y);
            f.pitch = damp(f.pitch, pitch, 30, dt);
            f.yaw += wrap(yaw - f.yaw) * (1 - Math.exp(-25 * dt));
            if (high < 0.004 * K && f.from.length() < 0.05 * K) {
              f.mode = 'down';
              f.at.y = ground;
            }
          } else if (f.mode === 'step') {
            f.t += dt / (this.swinging ? F.step * (0.13 / 0.19) : F.step);
            const u = Math.min(1, f.t);
            const e = u * u * (3 - 2 * u);
            f.at.set(f.from.x + this.pos.x, 0, f.from.z + this.pos.z).lerp(target, e).addScaledVector(f.drive, u * (1 - u) * (1 - u));
            f.at.y = ground + f.from.y * (1 - e) + high * e + 0.07 * K * Math.sin(Math.PI * u) ** (F.glide ? 1.7 : 1);
            f.pitch = f.pitch0 + (pitch - f.pitch0) * e;
            f.yaw = f.yaw0 + wrap(yaw - f.yaw0) * e;
            if (u >= 1) f.mode = high > 0.012 * K ? 'clip' : 'down';
            if (f.mode === 'clip') f.from.set(0, 0, 0);
          }
        }
      }
      if (dt > 0) f.fall = snap ? 0 : (f.pitch - heel) / dt;
      a0.copy(f.at).sub(this.pos);
      if (dt > 0 && !snap) f.fly.copy(a0).sub(f.rel).setY(0).divideScalar(dt);
      f.rel.copy(a0);
    }
    if (free) {
      this.sink = 0;
      return;
    }
    // Chân đang tì đất mà với không tới thì hạ hông xuống, chứ không kéo lê bàn chân.
    let need = 0;
    for (const f of this.feet) {
      if (f.mode !== 'down' && !(F.glide && f.mode === 'step')) continue;
      const hip = this.hip(f, this.out, a3);
      const ankle = ankleOf(f.at, f.yaw, f.pitch, f.size, a2);
      const across = Math.hypot(ankle.x - hip.x, ankle.z - hip.z);
      const far = (f.size.thigh + f.size.shin) * 0.98;
      // Chân sau còn nhấc gót được.
      const behind = (ankle.x - hip.x) * Math.sin(f.yaw) + (ankle.z - hip.z) * Math.cos(f.yaw) < 0;
      if (!behind && across < far) need = Math.max(need, hip.y - ankle.y - Math.sqrt(far * far - across * across));
    }
    this.sink = need > this.sink ? Math.min(need, this.sink + 1.6 * K * dt) : damp(this.sink, need, 9, dt);
    this.out.at.y -= Math.min(SINK * K, this.sink);
    this.bones[F.root]!.position.y = this.out.at.y;
    for (const f of this.feet) {
      const legs = this.legOut;
      const hip = this.hip(f, this.out, a3);
      const air = f.mode !== 'down';
      f.soft = F.glide ? damp(f.soft, air ? 1 : 0, air ? 9 : 14, dt) : Number(air);
      solveLeg(hip, q1.copy(facing).multiply(q7), f.at, f.yaw, f.pitch, f.size, legs, f.soft);
      f.shown = legs.pitch;
      this.bones[f.spec.bones[0]]!.quaternion.copy(legs.leg);
      this.bones[f.spec.bones[1]]!.quaternion.copy(legs.shin);
      this.bones[f.spec.bones[2]]!.quaternion.copy(legs.foot);
    }
  }
  /** Hông đang hạ thêm bao nhiêu để chân trụ với tới. */
  private sink = 0;
  private legOut = legPose();
  /** Chỗ chân trong động tác, so với người. */
  private goal = V();

  private liftOff(f: Foot, mode: 'run' | 'step' | 'clip', ph: number) {
    // Đang vung chân mà dừng thì bàn chân còn bay tiếp một đoạn theo đà rồi mới đặt xuống.
    if (this.frame.glide && mode === 'step' && f.mode === 'run') f.drive.copy(f.fly).multiplyScalar(this.frame.step * 0.25);
    else f.drive.set(0, 0, 0);
    f.mode = mode;
    f.u0 = ph;
    f.t = 0;
    if (this.frame.glide) f.pitch = f.shown;
    f.pitch0 = f.pitch;
    f.yaw0 = f.yaw;
    f.from.copy(f.at).sub(this.pos);
    if (mode === 'clip') f.from.sub(this.goal);
  }

  stop() {}
}
/** Hông hạ thêm nhiều nhất chừng này cho chân trụ với tới, ở cỡ người. */
const SINK = 0.14;
const EUL = new THREE.Euler();
const a4_ = V();

/** Dáng đi của người 1,7 m; cơ thể khác sửa lại từ đây. */
export const HUMAN_FRAME = { root: 'hips', k: 1, speed: { walk: 1.4, run: 6.2 }, brisk: 2, steps: STEPS, hipTurn: 0.85, lean: 1, roll: 1, high: [0.05, 0.15], settle: 0.3, step: 0.19, swing: null, free: new Set(['die', 'kneel', 'sit']), leap: 1.6, blend: 1, strands: [] } satisfies Omit<Frame, 'legs'>;
