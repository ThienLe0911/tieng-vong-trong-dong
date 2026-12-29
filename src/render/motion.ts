import type { ActorView } from './models.ts';

export type Motion = 'bird' | 'mushroom' | 'dummy';

/** Chuyển động bằng code cho nhân vật không phải dạng người. Chỉ dịch, xoay `pivot`, uốn đỉnh và chớp sáng. */
export const MOTIONS: Record<Motion, (v: ActorView) => void> = {
  bird(v) {
    const t = v.time;
    const flying = v.group.userData['flying'] !== false;
    v.tint.uFlap.value = flying ? Math.sin(t * 13) * 0.75 + 0.15 : 0.9 + Math.sin(t * 2) * 0.05;
    v.pivot.position.y = flying ? Math.sin(t * 13 + 0.6) * 0.03 + Math.sin(t * 1.7) * 0.06 : 0;
    v.pivot.rotation.set(Math.sin(t * 1.3) * 0.06, 0, flying ? Math.sin(t * 0.9) * 0.08 : 0);
  },
  /** Nấm Câm có bộ xương riêng; ở đây chỉ còn chớp sáng lúc phồng, càng gần lúc nổ càng rõ. */
  mushroom(v) {
    if (v.anim.name !== 'attack') return;
    const k = Math.min(1, v.animT / Math.max(0.1, v.anim.dur - 0.35));
    v.tint.uFlash.value = Math.max(v.tint.uFlash.value, (0.5 + 0.5 * Math.sin(v.time * 26)) * k * 0.6);
  },
  dummy(v) {
    const k = v.anim.name === 'hit' ? Math.exp(-v.animT * 5) * Math.cos(v.animT * 26) : 0;
    v.pivot.rotation.x = -0.4 * k;
  },
};
