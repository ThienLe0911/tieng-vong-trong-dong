import * as THREE from 'three';

/** Động tác giữ nguyên tư thế cuối thay vì về đứng thở. */
export const HOLD = new Set(['die', 'kneel', 'sit']);

export type Find = (name: string) => THREE.AnimationClip | undefined;
/** Thứ phát động tác cho một bộ xương. */
export interface Rig {
  play(name: string, dur: number, fade: number): void;
  /** Vận tốc đi so với hướng mặt (x sang trái, z ra trước), m/giây; null khi không đi. */
  stride(go: { x: number; z: number } | null): void;
  update(dt: number): void;
  /** Chân đang phát động tác gì. */
  readonly legs: string;
  stop(): void;
}

/** Cả người phát chung một động tác, đổi động tác thì trộn dần. Dùng cho mọi nhân vật trừ An. */
export class Body implements Rig {
  legs = '';
  private mixer: THREE.AnimationMixer;
  private find: Find;
  private act: THREE.AnimationAction | null = null;

  constructor(root: THREE.Object3D, find: Find) {
    this.mixer = new THREE.AnimationMixer(root);
    this.find = find;
  }

  play(name: string, dur: number, fade: number) {
    const clip = this.find(name);
    if (!clip) return;
    const act = this.mixer.clipAction(clip);
    act.reset();
    act.setLoop(dur > 0 || name === 'die' ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    act.clampWhenFinished = true;
    act.timeScale = rateOf(clip, dur);
    if (this.act && this.act !== act) act.crossFadeFrom(this.act, fade, false);
    act.play();
    this.act = act;
    this.legs = name;
  }

  stride() {}

  update(dt: number) {
    const a = this.act;
    // Động tác một lần chạy xong thì về đứng thở.
    if (a && a.loop === THREE.LoopOnce && !HOLD.has(this.legs) && a.time >= a.getClip().duration - 0.01) {
      const idle = this.find('idle');
      if (idle && idle !== a.getClip()) this.play('idle', 0, 0.2);
    }
    this.mixer.update(dt);
  }

  stop() {
    this.mixer.stopAllAction();
  }
}
/** Phát nhanh hay chậm để động tác vừa khít thời gian của luật chơi. */
export const rateOf = (clip: THREE.AnimationClip, dur: number) => (dur > 0 ? THREE.MathUtils.clamp(clip.duration / dur, 0.5, 4) : 1);
