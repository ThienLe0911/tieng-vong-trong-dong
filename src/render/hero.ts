import * as THREE from 'three';
import { PLAYER } from '../core/data/balance.ts';
import type { Find } from './body.ts';
import type { Strand } from './sway.ts';
import { HUMAN_FRAME, Walker, type Frame, type LegSpec } from './walker.ts';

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

/** Khớp với `scripts/models/human.ts`. */
const LEGS: LegSpec[] = (['L', 'R'] as const).map((s) => ({ bones: [`leg${s}`, `shin${s}`, `foot${s}`], side: s === 'L' ? 1 : -1, beat: s === 'L' ? 0 : 0.5, sole: { ankle: 0.08, toe: 0.135 }, wide: 0.075 }));
const AN: Frame = {
  ...HUMAN_FRAME,
  legs: LEGS,
  upper: ['hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'armL', 'foreL', 'handL', 'shoulderR', 'armR', 'foreR', 'handR'],
  strands: STRANDS,
  speed: { walk: 1.4, run: PLAYER.speed },
  // Đòn đánh thường: chân được đi riêng.
  swing: /^atk\d$/,
  free: new Set(['dodge', 'q', 'die', 'kneel', 'sit']),
};

const UP = new THREE.Vector3(0, 1, 0);
const RIGHT = new THREE.Vector3(1, 0, 0);
const FRONT = new THREE.Vector3(0, 0, 1);
const clamp = THREE.MathUtils.clamp;
const [a0, a1] = [new THREE.Vector3(), new THREE.Vector3()];
const [q0, q1, q4, q5] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

/** Bộ phát động tác của An: bộ chung, thêm hai vạt tạp dề luôn nằm trước mặt đùi. */
export class HeroBody extends Walker {
  private aprons: Record<'L' | 'R', THREE.Object3D | null>;
  private flap = { L: { a: 0, v: 0, b: 0 }, R: { a: 0, v: 0, b: 0 } };

  constructor(root: THREE.Object3D, find: Find) {
    super(root, find, AN);
    this.aprons = { L: root.getObjectByName('apronL') ?? null, R: root.getObjectByName('apronR') ?? null };
  }

  /** Vạt tạp dề: rủ xuống, bị gió ép vào đùi, đùi đưa ra trước thì hất lên. */
  protected override dress(dt: number, snap: boolean) {
    const down = a0.copy(UP).negate().applyQuaternion(q0.copy(this.bones['hips']!.quaternion).invert());
    const hang = Math.atan2(down.z, -down.y);
    const ahead = this.flow.x * Math.sin(this.yaw) + this.flow.z * Math.cos(this.yaw);
    const legs = { L: { up: 0, side: 0 }, R: { up: 0, side: 0 } };
    for (const s of ['L', 'R'] as const) {
      const d = a1.copy(UP).negate().applyQuaternion(this.bones[`leg${s}`]!.quaternion);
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
  protected override keep = (bone: string, dir: THREE.Vector3) => {
    if (!bone.startsWith('sash') && !bone.startsWith('band')) return;
    const ref = bone.startsWith('sash') ? this.bones['hips']! : this.bones['chest']!;
    ref.getWorldQuaternion(q5);
    dir.applyQuaternion(q4.copy(q5).invert());
    if (bone.startsWith('band')) {
      // Dải khăn đầu không vắt ra trước mặt.
      dir.z = Math.min(dir.z, 0.02);
    } else {
      const d = a1.copy(UP).negate().applyQuaternion(this.bones[bone[4] === 'L' ? 'legL' : 'legR']!.quaternion);
      const least = clamp(Math.atan2(-d.z, Math.max(0.05, -d.y)) - 0.12, -0.02, 0.8);
      if (dir.y < 0 && Math.atan2(-dir.z, -dir.y) < least) {
        const r = Math.hypot(dir.y, dir.z);
        dir.y = -Math.cos(least) * r;
        dir.z = -Math.sin(least) * r;
      }
    }
    dir.applyQuaternion(q5).normalize();
  };
}
