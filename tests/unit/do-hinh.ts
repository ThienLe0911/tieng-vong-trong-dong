import type { Document } from '@gltf-transform/core';
import * as THREE from 'three';

export type Measure = Record<string, { tris: number; area: number; center: number[] }>;
/** Số tam giác, diện tích và tâm của từng chất liệu ở tư thế nghỉ, không tính hình phụ. */
export function measure(root: ReturnType<Document['getRoot']>): Measure {
  const out: Record<string, { tris: number; area: number; sum: THREE.Vector3 }> = {};
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    // Bước nén đổi hệ toạ độ của lưới và bù lại trong ma trận của da.
    const skin = node.getSkin();
    const m = new THREE.Matrix4();
    if (skin) {
      const joint = skin.listJoints()[0]!;
      m.fromArray(joint.getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(skin.getInverseBindMatrices()!.getElement(0, new Array<number>(16).fill(0))));
    } else m.fromArray(node.getWorldMatrix());
    for (const p of mesh.listPrimitives()) {
      const pos = p.getAttribute('POSITION')!;
      const idx = p.getIndices()!;
      const at = (i: number) => new THREE.Vector3(...(pos.getElement(idx.getScalar(i), [0, 0, 0]) as [number, number, number])).applyMatrix4(m);
      const o = (out[p.getMaterial()!.getName()] ??= { tris: 0, area: 0, sum: new THREE.Vector3() });
      for (let i = 0; i < idx.getCount(); i += 3) {
        const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
        const s = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
        o.tris++;
        o.area += s;
        o.sum.addScaledVector(a.add(b).add(c), s / 3);
      }
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { tris: v.tris, area: v.area, center: v.sum.divideScalar(v.area).toArray() }]));
}
