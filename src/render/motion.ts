import type { ActorView } from './models.ts';

export type Motion = 'bird' | 'mushroom' | 'fish' | 'mist' | 'dummy';

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

/** Chuyển động bằng code cho nhân vật không phải dạng người. Chỉ dịch, xoay, co giãn `pivot` và uốn đỉnh. */
export const MOTIONS: Record<Motion, (v: ActorView, dt: number) => void> = {
  bird(v) {
    const t = v.time;
    const flying = v.group.userData['flying'] !== false;
    v.tint.uFlap.value = flying ? Math.sin(t * 13) * 0.75 + 0.15 : 0.9 + Math.sin(t * 2) * 0.05;
    v.pivot.position.y = flying ? Math.sin(t * 13 + 0.6) * 0.03 + Math.sin(t * 1.7) * 0.06 : 0;
    v.pivot.rotation.set(Math.sin(t * 1.3) * 0.06, 0, flying ? Math.sin(t * 0.9) * 0.08 : 0);
  },
  mushroom(v, dt) {
    const p = v.pivot;
    const n = v.anim.name;
    if (n === 'attack') {
      // Phình lên trước khi nổ.
      const k = Math.min(1, v.animT / Math.max(0.1, v.anim.dur - 0.35));
      const s = 1 + k * 0.75 + Math.sin(v.time * 34) * 0.05 * k;
      p.scale.set(s, 1 + k * 0.45, s);
      p.position.y = 0;
      v.tint.uFlash.value = Math.max(v.tint.uFlash.value, (0.5 + 0.5 * Math.sin(v.time * 26)) * k * 0.6);
      return;
    }
    if (n === 'spawn') {
      const k = Math.min(1, v.animT / 0.6);
      p.scale.setScalar(0.2 + 0.8 * k);
      return;
    }
    const hop = n === 'run' ? Math.abs(Math.sin(v.time * 7)) : 0;
    const sq = n === 'run' ? 1 - 0.14 * Math.cos(v.time * 14) : 1 + 0.03 * Math.sin(v.time * 3);
    p.position.y = damp(p.position.y, hop * 0.28, 30, dt);
    p.scale.set(2 - sq, sq, 2 - sq);
    p.rotation.z = n === 'hit' ? 0.35 * bump(v.animT, 0, 0.3) : n === 'run' ? Math.sin(v.time * 7) * 0.12 : 0;
  },
  fish(v, dt) {
    const p = v.pivot;
    const n = v.anim.name;
    const t = v.animT;
    const wave = v.tint.uWave.value;
    wave.set(0.5, v.time * 2.2, 0.7);
    let y = Math.sin(v.time * 1.3) * 0.12 - 0.55;
    let rx = -0.12 + Math.sin(v.time * 1.1) * 0.03;
    let rz = Math.sin(v.time * 0.8) * 0.04;
    let rate = 9;
    if (n === 'dive') { y = -7; rx = 0.7; rate = 7; }
    else if (n === 'rise') { y = 0.4; rx = -0.4; rate = 8; }
    else if (n === 'charge') { y = 0.5; rx = -0.42; rz = Math.sin(v.time * 30) * 0.02; rate = 5; }
    else if (n === 'atk1') { y = -0.2; rx = 0.3; rate = 26; }
    else if (n === 'atk2') { y = 0.2; rx = 0.12; rate = 20; }
    else if (n === 'atk3') { y = -0.8; rz = 0.6 * bump(t, 0, 0.7); rate = 16; }
    else if (n === 'stun') { y = -0.5; rx = 0.1; rz = 0.35 + Math.sin(v.time * 3) * 0.07; }
    else if (n === 'phase') { y = 0.9; rx = -0.5 + Math.sin(v.time * 24) * 0.03; }
    else if (n === 'die') { y = -1.4; rx = 0.05; rz = 0.2; rate = 1.5; }
    p.position.y = damp(p.position.y, y, rate, dt);
    p.rotation.x = damp(p.rotation.x, rx, rate, dt);
    p.rotation.z = damp(p.rotation.z, rz, rate, dt);
  },
  mist(v, dt) {
    const p = v.pivot;
    const n = v.anim.name;
    const t = v.time;
    const swing = n.startsWith('atk') || n === 'e' ? bump(v.animT, 0, 1.4) : 0;
    const grow = n === 'phase' ? 1 + 0.18 * bump(v.animT, 0, 1.6) : 1;
    p.scale.set(grow * (1 + 0.03 * Math.sin(t * 1.9)), grow * (1 + 0.04 * Math.sin(t * 1.4 + 1)), grow * (1 + 0.03 * Math.sin(t * 1.6 + 2)));
    p.rotation.x = damp(p.rotation.x, swing * 0.32, 8, dt);
    p.rotation.y = n === 'spin' ? v.animT * 2.4 : damp(p.rotation.y, 0, 6, dt);
    p.position.y = n === 'die' ? damp(p.position.y, -5, 1.2, dt) : 0.15 + Math.sin(t * 1.2) * 0.15;
    v.tint.uWave.value.set(0.16, t * 1.6, 1.2);
  },
  dummy(v) {
    const k = v.anim.name === 'hit' ? Math.exp(-v.animT * 5) * Math.cos(v.animT * 26) : 0;
    v.pivot.rotation.x = -0.4 * k;
  },
};
