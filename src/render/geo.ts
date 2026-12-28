import * as THREE from 'three';

export type V3 = [number, number, number];

let s = 77;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** Ghép khối tô màu đỉnh thành một geometry phẳng mặt. */
export class Shape {
  private pos: number[] = [];
  private col: number[] = [];
  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], sc: V3 | number = 1, vary = 0.05) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof sc === 'number' ? new THREE.Vector3(sc, sc, sc) : new THREE.Vector3(...sc));
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    const a = g.getAttribute('position');
    const base = new THREE.Color(color);
    const c = new THREE.Color();
    // Màu tối thì dao động ít hơn, nếu không mặt đó thành đen tuyền.
    const k = vary * 2 * Math.min(1, base.getHSL({ h: 0, s: 0, l: 0 }).l / 0.15);
    for (let i = 0; i < a.count; i++) {
      if (i % 3 === 0) c.copy(base).offsetHSL(0, 0, (rnd() - 0.5) * k);
      this.pos.push(a.getX(i), a.getY(i), a.getZ(i));
      this.col.push(c.r, c.g, c.b);
    }
    g.dispose();
    geo.dispose();
    return this;
  }
  /** Làm méo đỉnh cho tự nhiên, giữ các đỉnh trùng nhau dính liền. */
  rough(k: number) {
    for (let i = 0; i < this.pos.length; i += 3) {
      const [x, y, z] = [this.pos[i]!, this.pos[i + 1]!, this.pos[i + 2]!];
      const h = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5;
      const f = h - Math.floor(h) - 0.5;
      this.pos[i] = x + f * k;
      this.pos[i + 1] = y + ((f * 7.3) % 1) * k * 0.6;
      this.pos[i + 2] = z + ((f * 3.7) % 1) * k;
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}
export const cyl = (a: number, b: number, h: number, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r: number, h: number, n = 7) => new THREE.ConeGeometry(r, h, n);
export const ball = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);

/** Nhiễu giá trị 2D mượt, 0..1. */
export function noise(x: number, z: number): number {
  const h = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const u = x - xi;
  const v = z - zi;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  return (h(xi, zi) * (1 - a) + h(xi + 1, zi) * a) * (1 - b) + (h(xi, zi + 1) * (1 - a) + h(xi + 1, zi + 1) * a) * b;
}
