/** Xương phụ đung đưa theo chuyển động: mỗi đốt là một lò xo tắt dần, có góc tối đa. */
import * as THREE from 'three';

export interface Strand {
  bone: string;
  /** Đầu đốt so với gốc đốt, ở tư thế nghỉ. */
  tip: [number, number, number];
  /** Độ cứng, độ hãm và sức cản của gió. */
  k: number;
  c: number;
  wind: number;
  /** 0: theo hướng của xương cha. 1: luôn rủ thẳng xuống. */
  hang: number;
  /** Lệch tối đa so với chỗ nghỉ (radian). */
  max: number;
}
/** Sau khi lò xo chạy, đẩy đầu đốt ra khỏi thân; `dir` là hướng của đốt trong thế giới. */
export type Keep = (bone: string, dir: THREE.Vector3) => void;

interface Link extends Strand {
  node: THREE.Object3D;
  rest: THREE.Vector3;
  len: number;
  at: THREE.Vector3;
  vel: THREE.Vector3;
  from: THREE.Vector3;
}
const SUB = 1 / 120;
/** Tốc độ quay lớn nhất của một đốt so với gốc (radian/giây). */
const FAST = 14;
const DOWN = new THREE.Vector3(0, -1, 0);
const [o, base, want, dir, was, tmp] = Array.from({ length: 6 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
const pull = new THREE.Vector3();
const [pq, q] = [new THREE.Quaternion(), new THREE.Quaternion()];

export class Sway {
  private links: Link[];
  private fresh = true;

  constructor(root: THREE.Object3D, strands: Strand[]) {
    this.links = strands.flatMap((s) => {
      const node = root.getObjectByName(s.bone);
      const rest = new THREE.Vector3(...s.tip);
      return node ? [{ ...s, node, rest: rest.clone().normalize(), len: rest.length(), at: new THREE.Vector3(), vel: new THREE.Vector3(), from: new THREE.Vector3() }] : [];
    });
  }

  /** Nhân vật vừa nhảy sang chỗ khác: mọi đốt về chỗ nghỉ. */
  reset() {
    this.fresh = true;
  }

  /** Gọi sau khi mọi xương khác đã vào chỗ và ma trận đã tính xong. */
  update(dt: number, keep: Keep) {
    // Khung hình tụt thì chia nhỏ bước, lò xo không bao giờ bị kéo quá sức.
    const n = Math.max(1, Math.ceil(Math.min(dt, 0.25) / SUB));
    const h = Math.min(dt, 0.25) / n;
    for (const l of this.links) {
      const up = l.node.parent!;
      up.updateWorldMatrix(false, false);
      up.getWorldQuaternion(pq);
      o.copy(l.node.position).applyMatrix4(up.matrixWorld);
      base.copy(l.rest).applyQuaternion(pq);
      want.copy(base).lerp(DOWN, l.hang).normalize();
      if (this.fresh) {
        l.at.copy(o).addScaledVector(want, l.len);
        l.vel.set(0, 0, 0);
        l.from.copy(o);
      }
      const drift = tmp.copy(o).sub(l.from);
      pull.copy(drift).divideScalar(Math.max(dt, 1e-5));
      for (let i = 1; i <= n; i++) {
        const root = dir.copy(l.from).addScaledVector(drift, i / n);
        was.copy(l.at);
        // Kéo về chỗ nghỉ, hãm theo gốc, và bị gió cản theo thế giới.
        const fx = root.x + want.x * l.len - l.at.x;
        const fy = root.y + want.y * l.len - l.at.y;
        const fz = root.z + want.z * l.len - l.at.z;
        const m = 1 / (1 + (l.c + l.wind) * h);
        l.vel.set((l.vel.x + (l.k * fx + l.c * pull.x) * h) * m, (l.vel.y + (l.k * fy + l.c * pull.y) * h) * m, (l.vel.z + (l.k * fz + l.c * pull.z) * h) * m);
        // Không đốt nào văng nhanh hơn mức mắt theo kịp.
        l.vel.sub(pull).clampLength(0, l.len * FAST).add(pull);
        l.at.addScaledVector(l.vel, h).sub(root).normalize();
        const a = l.at.angleTo(want);
        if (a > l.max) l.at.lerp(want, 1 - Math.sin(l.max) / Math.max(1e-6, Math.sin(Math.min(a, Math.PI / 2)))).normalize();
        l.at.multiplyScalar(l.len).add(root);
        if (h > 0) l.vel.copy(l.at).sub(was).divideScalar(h);
      }
      dir.copy(l.at).sub(o).normalize();
      keep(l.bone, dir);
      const a = dir.angleTo(want);
      if (a > l.max) {
        q.setFromAxisAngle(was.crossVectors(want, dir).normalize(), l.max);
        dir.copy(want).applyQuaternion(q);
      }
      l.at.copy(o).addScaledVector(dir, l.len);
      l.from.copy(o);
      // Đốt xoay từ hướng nghỉ sang hướng hiện tại.
      dir.applyQuaternion(pq.invert());
      l.node.quaternion.setFromUnitVectors(l.rest, dir);
      l.node.updateMatrix();
      l.node.matrixWorld.multiplyMatrices(up.matrixWorld, l.node.matrix);
    }
    this.fresh = false;
  }
}
