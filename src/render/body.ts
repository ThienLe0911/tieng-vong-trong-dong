import * as THREE from 'three';
import { PLAYER } from '../core/data/balance.ts';

/** Xương thuộc nửa dưới: hông và chân. Còn lại, từ cột sống trở lên, là nửa trên. */
const LOWER = new Set(['hips', 'legL', 'legR', 'shinL', 'shinR']);
/** Động tác giữ nguyên tư thế cuối thay vì về đứng thở. */
const HOLD = new Set(['die', 'kneel', 'sit']);
/** Đòn đánh thường: chân được chạy riêng. */
const SWING = /^atk\d$/;
const UP = new THREE.Vector3(0, 1, 0);
/** Đi ngang thì hông xoay về hướng đi nhiều nhất chừng này (radian). */
const HIP_TURN = 0.7;

type Find = (name: string) => THREE.AnimationClip | undefined;
type Part = 'all' | 'upper' | 'lower';
const parts = new WeakMap<THREE.AnimationClip, Record<'upper' | 'lower', THREE.AnimationClip>>();
function cut(clip: THREE.AnimationClip, part: Part) {
  if (part === 'all') return clip;
  let p = parts.get(clip);
  if (!p) {
    const isLow = (t: THREE.KeyframeTrack) => LOWER.has(t.name.split('.')[0]!);
    p = { upper: new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.filter((t) => !isLow(t))), lower: new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.filter(isLow)) };
    parts.set(clip, p);
  }
  return p[part];
}

/** Một nửa người (hoặc cả người) phát một động tác tại một thời điểm, đổi động tác thì trộn dần. */
class Channel {
  name = '';
  act: THREE.AnimationAction | null = null;
  private mixer: THREE.AnimationMixer;
  private find: Find;
  private part: Part;
  constructor(mixer: THREE.AnimationMixer, find: Find, part: Part) {
    this.mixer = mixer;
    this.find = find;
    this.part = part;
  }

  /** `at` là chỗ bắt đầu trong động tác (giây). */
  play(name: string, dur: number, fade: number, at = 0) {
    const src = this.find(name);
    if (!src) return;
    const act = this.mixer.clipAction(cut(src, this.part));
    act.reset();
    act.setLoop(dur > 0 || name === 'die' ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    act.clampWhenFinished = true;
    act.timeScale = dur > 0 ? THREE.MathUtils.clamp(src.duration / dur, 0.5, 4) : 1;
    act.time = Math.min(at, src.duration);
    if (this.act && this.act !== act) act.crossFadeFrom(this.act, fade, false);
    act.play();
    this.act = act;
    this.name = name;
  }

  /** Động tác một lần chạy xong thì về đứng thở. */
  settle() {
    const c = this.act;
    if (!c || c.loop !== THREE.LoopOnce || HOLD.has(this.name) || c.time < c.getClip().duration - 0.01) return;
    const idle = this.find('idle');
    if (idle && cut(idle, this.part) !== c.getClip()) this.play('idle', 0, 0.2);
  }
}

/**
 * Phát động tác cho một bộ xương. Với `layered`, nửa trên và nửa dưới phát riêng:
 * vừa đi vừa đánh thì chân chạy theo hướng đi, thân trên vung dùi về phía mục tiêu.
 */
export class Body {
  private mixer: THREE.AnimationMixer;
  private main: Channel;
  private low: Channel | null = null;
  private dur = 0;
  /** Vận tốc đi so với hướng mặt (x sang trái, z ra trước), m/giây; null khi không do người chơi điều khiển. */
  private go: { x: number; z: number } | null = null;
  /** Hướng đi đã làm mượt, dài tối đa 1. */
  private head = new THREE.Vector2(0, 1);
  /** Phần chân đang theo hướng đi, và phần thân trên đang tách khỏi hông. */
  private walk = 0;
  private split = 0;
  private bones: Record<'hips' | 'spine' | 'legL' | 'legR', THREE.Object3D> | null = null;
  /** Góc xương do động tác ghi, trước khi xoay thêm. Bộ trộn chỉ ghi lại khi giá trị đổi nên phải trả về trước mỗi khung hình. */
  private clean: [THREE.Object3D, THREE.Quaternion][] = [];

  constructor(root: THREE.Object3D, find: Find, layered: boolean) {
    this.mixer = new THREE.AnimationMixer(root);
    this.main = new Channel(this.mixer, find, layered ? 'upper' : 'all');
    if (!layered) return;
    this.low = new Channel(this.mixer, find, 'lower');
    const get = (n: string) => root.getObjectByName(n)!;
    this.bones = { hips: get('hips'), spine: get('spine'), legL: get('legL'), legR: get('legR') };
    this.clean = Object.values(this.bones).map((b) => [b, b.quaternion.clone()]);
  }

  /** Nửa dưới đang phát động tác gì. */
  get legs() {
    return (this.low ?? this.main).name;
  }

  play(name: string, dur: number, fade: number) {
    this.dur = dur;
    // Chân đang chạy sẵn thì tay bắt đúng nhịp chân.
    const at = name === 'run' && this.low?.name === 'run' ? this.low.act!.time : 0;
    this.main.play(name, dur, fade, at);
    if (this.low && !(this.legsRun(name) && this.low.name === 'run') && !(name === 'run' && this.low.name === 'run')) this.playLegs(fade, 0);
  }

  stride(go: { x: number; z: number } | null) {
    this.go = go;
  }

  private legsRun(name: string) {
    return SWING.test(name) && !!this.go && Math.hypot(this.go.x, this.go.z) > 0.1;
  }
  private playLegs(fade: number, at: number) {
    if (this.legsRun(this.main.name)) this.low!.play('run', 0, fade);
    else this.low!.play(this.main.name, this.dur, fade, at);
  }

  update(dt: number) {
    for (const [b, q] of this.clean) b.quaternion.copy(q);
    if (this.low && SWING.test(this.main.name)) {
      const run = this.legsRun(this.main.name);
      if (run !== (this.low.name === 'run')) this.playLegs(0.13, this.main.act?.time ?? 0);
    }
    if (this.low?.act && this.low.name === 'run') this.low.act.timeScale = this.go ? Math.max(0.35, Math.hypot(this.go.x, this.go.z) / PLAYER.speed) : 1;
    this.main.settle();
    this.low?.settle();
    this.mixer.update(dt);
    for (const c of this.clean) c[1].copy(c[0].quaternion);
    if (this.bones) this.steer(dt);
  }

  /** Xoay bước chạy theo hướng đi, hông xoay một phần, thân trên vẫn hướng về phía mặt. */
  private steer(dt: number) {
    const { hips, spine, legL, legR } = this.bones!;
    const damp = THREE.MathUtils.damp;
    const run = this.low!.name === 'run' && !!this.go;
    const v = this.go ? Math.hypot(this.go.x, this.go.z) : 0;
    if (run && v > 0.1) {
      const x = this.go!.x / v;
      const z = this.go!.z / v;
      if (this.walk < 0.02) this.head.set(x, z);
      else this.head.set(damp(this.head.x, x, 16, dt), damp(this.head.y, z, 16, dt));
    }
    this.walk = damp(this.walk, run ? 1 : 0, 14, dt);
    this.split = damp(this.split, run && SWING.test(this.main.name) ? 1 : 0, 14, dt);
    if (this.walk < 1e-3) return;

    const a = Math.atan2(this.head.x, this.head.y);
    // Đổi hẳn chiều thì hai chân khép lại rồi mới bước sang chiều mới.
    const size = Math.min(1, this.head.length());
    const h = HIP_TURN * Math.sin(a) * size;
    const turned = (q: THREE.Quaternion, by: number, out: THREE.Quaternion) => out.setFromAxisAngle(UP, by).multiply(q).multiply(Q2.setFromAxisAngle(UP, -by));
    const run0 = Q0.copy(hips.quaternion);
    const torso = Q3.copy(run0).multiply(spine.quaternion).slerp(spine.quaternion, this.split);
    for (const leg of [legL, legR]) {
      Q4.identity().slerp(leg.quaternion, size);
      leg.quaternion.slerp(turned(Q4, a - h, Q1), this.walk);
    }
    hips.quaternion.slerp(turned(run0, a, Q1).multiply(Q2.setFromAxisAngle(UP, h)), this.walk);
    spine.quaternion.copy(Q1.copy(hips.quaternion).invert().multiply(torso));
  }

  stop() {
    this.mixer.stopAllAction();
  }
}
const Q0 = new THREE.Quaternion();
const Q1 = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const Q3 = new THREE.Quaternion();
const Q4 = new THREE.Quaternion();
