/** Đặt bàn chân tại một chỗ trên mặt đất rồi tính ngược ra góc đùi, cẳng, cổ chân. Dùng chung cho bộ dựng model và lúc chạy. */
import * as THREE from 'three';

export interface LegSize {
  thigh: number;
  shin: number;
  /** Cổ chân cao hơn đế, và mũi giày trước cổ chân. */
  ankle: number;
  toe: number;
  /** Nhấc gót nhiều nhất (radian) khi với không tới; bỏ trống là chân người. */
  raise?: number;
  /** Khớp giữa gập ra sau thay vì ra trước, như chân sau của thú. */
  hock?: boolean;
}
export interface LegPose {
  leg: THREE.Quaternion;
  shin: THREE.Quaternion;
  foot: THREE.Quaternion;
  /** Độ nhấc gót thật sự sau khi với. */
  pitch: number;
}
export const legPose = (): LegPose => ({ leg: new THREE.Quaternion(), shin: new THREE.Quaternion(), foot: new THREE.Quaternion(), pitch: 0 });

const UP = new THREE.Vector3(0, 1, 0);
const RIGHT = new THREE.Vector3(1, 0, 0);
const [d, pole, thigh, X, Y, Z, off] = Array.from({ length: 7 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
const [q, inv, turn] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const M = new THREE.Matrix4();

/** Hướng bàn chân: xoay theo `yaw`, chúc mũi xuống theo `pitch` (dương là nhấc gót). */
export const footTurn = (yaw: number, pitch: number, out: THREE.Quaternion) => out.setFromAxisAngle(UP, yaw).multiply(turn.setFromAxisAngle(RIGHT, pitch));

/** Cổ chân ở đâu khi mũi giày đặt tại `toe`. */
export const ankleOf = (toe: THREE.Vector3, yaw: number, pitch: number, z: LegSize, out: THREE.Vector3) => out.set(0, z.ankle, -z.toe).applyQuaternion(footTurn(yaw, pitch, q)).add(toe);

/**
 * `hip` là khớp háng, `hips` là hướng của hông, `toe` là chỗ mũi giày. Với không tới thì nhấc gót thêm; vẫn không tới thì duỗi thẳng chân.
 * Trả về phần còn thiếu (mét).
 */
export function solveLeg(hip: THREE.Vector3, hips: THREE.Quaternion, toe: THREE.Vector3, yaw: number, pitch: number, z: LegSize, out: LegPose, soft: boolean | number = false): number {
  const far = (z.thigh + z.shin) * 0.995;
  ankleOf(toe, yaw, pitch, z, d).sub(hip);
  // Nhấc gót vừa đủ để với tới; chân ở phía trước thì nhấc gót chỉ làm xa thêm nên để nguyên.
  if (d.length() > far && pitch >= (z.raise ? -0.12 : 0)) {
    let lo = pitch;
    let hi = Math.max(pitch, z.raise ?? 1.15);
    if (ankleOf(toe, yaw, hi, z, d).distanceTo(hip) < far) {
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (ankleOf(toe, yaw, mid, z, d).distanceTo(hip) < far) hi = mid;
        else lo = mid;
      }
      pitch = hi;
    }
    ankleOf(toe, yaw, pitch, z, d).sub(hip);
  }
  out.pitch = pitch;
  const long = d.length();
  // Gần duỗi hết thì gối khép chậm lại, không bật thẳng đột ngột.
  const full = z.thigh + z.shin;
  const edge = full * (1 - SOFT);
  const eased = soft && long > edge ? THREE.MathUtils.lerp(Math.min(long, far), edge + full * SOFT * (1 - Math.exp(-(long - edge) / (full * SOFT))), Number(soft)) : long;
  const D = THREE.MathUtils.clamp(eased, Math.abs(z.thigh - z.shin) + 0.05, far);
  d.normalize();
  // Gối hướng ra trước, giữa hướng hông và hướng bàn chân.
  pole.set(Math.sin(yaw), 0, Math.cos(yaw)).add(off.set(0, 0, 1).applyQuaternion(hips));
  pole.addScaledVector(d, -pole.dot(d)).normalize();
  const a = Math.acos(THREE.MathUtils.clamp((z.thigh ** 2 + D * D - z.shin ** 2) / (2 * z.thigh * D), -1, 1));
  const knee = Math.PI - Math.acos(THREE.MathUtils.clamp((z.thigh ** 2 + z.shin ** 2 - D * D) / (2 * z.thigh * z.shin), -1, 1));
  const fold = z.hock ? -1 : 1;
  thigh.copy(d).multiplyScalar(Math.cos(a)).addScaledVector(pole, Math.sin(a) * fold);
  Y.copy(thigh).negate();
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  out.leg.copy(inv.copy(hips).invert()).multiply(q);
  out.shin.setFromAxisAngle(RIGHT, knee * fold);
  inv.copy(q).multiply(out.shin).invert();
  footTurn(yaw, pitch, q);
  out.foot.copy(inv).multiply(q);
  return Math.max(0, long - far);
}

const SOFT = 0.05;
const S = THREE.MathUtils.smoothstep;
/** Độ chúc mũi giày của một bước. `s` là phần đã qua của lúc chạm đất, `u` của lúc chân trên không, `ahead` 1 là bước tới, -1 là bước lùi. */
export const pitchDown = (s: number, ahead: number, push: number) => THREE.MathUtils.lerp(0.4 * (1 - S(s, 0, 0.55)) + 0.1 * S(s, 0.8, 1), push * S(s, 0.35, 1), (ahead + 1) / 2);
export const pitchUp = (u: number, from: number, ahead: number, push: number) => {
  const peak = THREE.MathUtils.lerp(0.55, push + 0.35, (ahead + 1) / 2);
  const end = THREE.MathUtils.lerp(0.4, 0, (ahead + 1) / 2);
  const toe = 0.16 * ((ahead + 1) / 2) * S(u, 0.55, 0.85) * (1 - S(u, 0.85, 1));
  return u < 0.28 ? THREE.MathUtils.lerp(from, peak, S(u, 0, 0.28)) : THREE.MathUtils.lerp(peak, end, S(u, 0.28, 0.8)) - toe;
};
/** Bàn chân rời đất ở `a`, đáp ở `b`, lúc rời và lúc đáp đều đang lùi `back` (theo trục đang xét). */
export const swing = (u: number, a: number, b: number, back: number, land = back) => {
  const [u2, u3] = [u * u, u * u * u];
  return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * back + (-2 * u3 + 3 * u2) * b + (u3 - u2) * land;
};
/** Bước tới thì mũi giày nhấc cao nhất ở đoạn đầu. Bước lùi thì nhấc và đặt dứt khoát, không quệt mũi. */
export const lift = (u: number, high: number, ahead = 1) => {
  const k = (ahead + 1) / 2;
  return high * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, THREE.MathUtils.lerp(1.1, 0.85, k)))), THREE.MathUtils.lerp(0.6, 1, k));
};

/** Tâm của bước nằm trước khớp háng bao nhiêu theo hướng mũi giày: bước lùi thì đặt chân ra trước hơn để vẫn với tới. */
export const centre = (ahead: number) => THREE.MathUtils.lerp(0.09, 0.05, (ahead + 1) / 2);

/** Nhịp bước của một cơ thể: một vòng dài bao nhiêu giây lúc chậm và lúc nhanh, giữa hai tốc độ nào, bước dài nhất khi lùi và khi tiến, chân chạm đất tối đa bao nhiêu phần vòng. */
export interface Steps {
  cycle: readonly [slow: number, fast: number];
  speed: readonly [slow: number, fast: number];
  reach: readonly [back: number, ahead: number];
  duty: number;
}
export const STEPS: Steps = { cycle: [0.78, 0.5], speed: [1, 6], reach: [0.56, 0.8], duty: 0.6 };
/** Nhịp bước theo tốc độ: một vòng hai bước dài bao nhiêu giây, chân chạm đất bao nhiêu phần vòng, bước dài bao nhiêu. */
export function gait(speed: number, ahead: number, o: Steps = STEPS) {
  const cycle = THREE.MathUtils.lerp(o.cycle[0], o.cycle[1], S(speed, o.speed[0], o.speed[1]));
  const reach = THREE.MathUtils.lerp(o.reach[0], o.reach[1], (ahead + 1) / 2);
  const step = Math.min(reach, speed * cycle * o.duty);
  return { cycle, duty: step / Math.max(1e-3, speed * cycle), step };
}
