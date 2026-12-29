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
  /** Gập nhiều nhất chừng này so với đốt trước (radian), để dải vải dài cong đều chứ không gãy khúc. */
  bend?: number;
  /** Tốc độ quay lớn nhất so với gốc (radian/giây). Bỏ trống thì lấy mốc chung. */
  fast?: number;
  /** Đốt có góc riêng trong động tác: lò xo kéo về góc đó thay vì về tư thế nghỉ. */
  led?: boolean;
  /** Đầu đốt không được vào trong các khối này. */
  off?: readonly Capsule[];
  /** Tấm váy: luôn nằm phía ngoài các khối `off` theo hướng chỗ gắn của nó quanh hông, chân bước tới đâu vải phủ tới đó. */
  wrap?: boolean;
  /** Gấu vải không chìm xuống đất: đầu đốt cao hơn mặt đất ít nhất chừng này, thiếu chỗ thì xoè ra ngoài. */
  floor?: number;
}
/** Khối con nhộng gắn vào một xương, để phần mềm không chui vào thân, đùi. */
export interface Capsule {
  bone: string;
  from: [number, number, number];
  to: [number, number, number];
  r: number;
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
  /** Hướng đốt muốn nằm, so với xương cha. */
  aim: THREE.Vector3;
  /** Hướng của đốt ở khung hình trước, so với xương cha. */
  lay: THREE.Vector3;
  walls: { node: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; r: number }[];
}
const SUB = 1 / 120;
/** Tốc độ quay lớn nhất của một đốt so với gốc (radian/giây). */
const FAST = 14;
/** Nếp gấp của váy mở ra làm vải dài thêm nhiều nhất chừng này lần. */
const OPEN = 1.25;
const DOWN = new THREE.Vector3(0, -1, 0);
const [o, base, want, dir, was, tmp] = Array.from({ length: 6 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
const pull = new THREE.Vector3();
const [wa, wb, wc] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [pq, q, lie, back] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

export class Sway {
  private links: Link[];
  private fresh = true;
  private root: THREE.Object3D;

  constructor(root: THREE.Object3D, strands: readonly Strand[]) {
    this.root = root;
    this.links = strands.flatMap((s) => {
      const node = root.getObjectByName(s.bone);
      const rest = new THREE.Vector3(...s.tip);
      return node ? [{ ...s, node, rest: rest.clone().normalize(), len: rest.length(), at: new THREE.Vector3(), vel: new THREE.Vector3(), from: new THREE.Vector3(), aim: new THREE.Vector3(), lay: new THREE.Vector3(), walls: (s.off ?? []).flatMap((w) => { const at = root.getObjectByName(w.bone); return at ? [{ node: at, a: new THREE.Vector3(...w.from), b: new THREE.Vector3(...w.to), r: w.r }] : []; }) }] : [];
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
    const ground = this.root.matrixWorld.elements[13]!;
    const size = this.root.matrixWorld.getMaxScaleOnAxis();
    for (const l of this.links) {
      const up = l.node.parent!;
      up.updateWorldMatrix(false, false);
      up.getWorldQuaternion(pq);
      o.copy(l.node.position).applyMatrix4(up.matrixWorld);
      base.copy(l.rest);
      if (l.led) base.applyQuaternion(lie.copy(l.node.quaternion));
      l.aim.copy(base);
      base.applyQuaternion(pq);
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
        l.vel.sub(pull).clampLength(0, l.len * (l.fast ?? FAST)).add(pull);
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
      if (l.bend !== undefined && dir.angleTo(base) > l.bend) {
        q.setFromAxisAngle(was.crossVectors(base, dir).normalize(), l.bend);
        dir.copy(base).applyQuaternion(q);
      }
      if (l.walls.length || l.floor !== undefined) {
        if (l.wrap) this.cover(l);
        else this.shove(l);
        if (l.floor !== undefined) this.spread(l, ground + l.floor * size);
        // Bị đùi hất thì đi nhanh nhưng không nhảy cóc.
        q.copy(pq).invert();
        dir.applyQuaternion(q);
        const far = this.fresh ? 0 : dir.angleTo(l.lay);
        const most = (l.wrap ? 7.4 : 12) * dt;
        if (far > most) dir.applyQuaternion(back.setFromAxisAngle(was.crossVectors(dir, l.lay).normalize(), far - most));
        l.lay.copy(dir);
        dir.applyQuaternion(pq);
      }
      l.at.copy(o).addScaledVector(dir, l.len);
      l.from.copy(o);
      // Đốt xoay từ hướng nghỉ sang hướng hiện tại.
      dir.applyQuaternion(pq.invert());
      l.node.quaternion.setFromUnitVectors(l.aim, dir);
      if (l.led) l.node.quaternion.multiply(lie);
      // Váy ngả hẳn ra (quá cỡ khi đứng yên) thì nếp gấp mở, vải dài thêm để gấu không bị nhấc khỏi mặt đất.
      if (l.wrap) {
        const drop = Math.max(0.5 * l.len, o.y - l.at.y);
        const room = l.floor === undefined ? Infinity : (o.y - ground - l.floor * size) / drop;
        l.node.scale.y = Math.max(1, Math.min(OPEN, (-0.92 * l.rest.y * l.len) / drop, room));
      }
      l.node.updateMatrix();
      l.node.matrixWorld.multiplyMatrices(up.matrixWorld, l.node.matrix);
    }
    this.fresh = false;
  }

  /** Đốt chạm đất thì xoè ra phía ngoài, vẫn dài như cũ. */
  private spread(l: Link, floor: number) {
    const low = Math.min(0.2, (floor - o.y) / l.len);
    if (dir.y >= low) return;
    const deep = Math.min(1, (low - dir.y) * 4);
    wa.set(l.node.position.x, 0, l.node.position.z).applyQuaternion(pq).setY(0).normalize().multiplyScalar(deep);
    wa.add(wb.set(dir.x, 0, dir.z)).normalize().multiplyScalar(Math.sqrt(1 - low * low));
    dir.set(wa.x, low, wa.z);
    // Nằm trên đất thì ma sát hãm lại.
    l.vel.multiplyScalar(0.6).setY(Math.max(0, l.vel.y));
  }

  /** Ngả tấm váy ra ngoài cho tới khi mọi chỗ của chân nằm phía trong nó. */
  private cover(l: Link) {
    const n = wa.set(l.node.position.x, 0, l.node.position.z).applyQuaternion(pq).setY(0).normalize();
    let need = -Infinity;
    for (const w of l.walls) for (const f of [0.25, 0.5, 0.75, 1]) {
      wb.copy(w.a).lerp(w.b, f).applyMatrix4(w.node.matrixWorld).sub(o);
      const deep = -wb.y;
      if (deep < 0.12) continue;
      const far = wb.dot(n);
      // Chân lệch hẳn sang bên thì để tấm bên cạnh lo.
      const beside = Math.sqrt(Math.max(0, wb.x * wb.x + wb.z * wb.z - far * far));
      const k = 1 - THREE.MathUtils.smoothstep(beside, w.r * 1.5, w.r * 1.5 + 0.16);
      if (k > 0) need = Math.max(need, THREE.MathUtils.lerp(-0.4, (far + w.r) / deep, k));
    }
    const down = Math.max(0.2, -dir.y);
    const out = dir.x * n.x + dir.z * n.z;
    const least = Math.min(need, 1.4) * down;
    if (out >= least) return;
    dir.addScaledVector(n, least - out).normalize();
    // Vải bị ống chân giữ lại thì hết đà.
    l.vel.addScaledVector(n, Math.max(0, -l.vel.dot(n)) * 0.7);
  }

  /** Đẩy đốt ra khỏi các khối; đốt đi từ `o` theo `dir`. */
  private shove(l: Link) {
    for (const w of l.walls) {
      wa.copy(w.a).applyMatrix4(w.node.matrixWorld);
      wb.copy(w.b).applyMatrix4(w.node.matrixWorld).sub(wa);
      // Xét giữa đốt và đầu đốt.
      for (const f of [0.55, 1]) {
        wc.copy(o).addScaledVector(dir, l.len * f);
        const u = THREE.MathUtils.clamp(tmp.copy(wc).sub(wa).dot(wb) / Math.max(1e-6, wb.lengthSq()), 0, 1);
        tmp.copy(wa).addScaledVector(wb, u);
        const d = wc.distanceTo(tmp);
        if (d >= w.r || d < 1e-5) continue;
        wc.sub(tmp).multiplyScalar(w.r / d).add(tmp);
        dir.copy(wc).sub(o).normalize();
      }
    }
  }
}
