/** Bộ nặn: khối thuôn liền mạch, trọng số xương mượt, màu và độ khuất theo từng đỉnh. */
import type { Material, Transform } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';
import * as THREE from 'three';
import { SHAPES } from '../../src/render/face.ts';
import { Puppet, type Fill, type V3 } from './rig.ts';

export type Weights = [bone: string, k: number][];
export type Tone = string | THREE.Color;
export interface Vert {
  p: THREE.Vector3;
  c: Tone;
  w: Weights;
  /** 0..1: tự phát sáng. */
  g?: number;
  uv?: [number, number];
  /** Chỗ của đỉnh trong dáng phụ, tính theo toạ độ nhân vật lúc đang ở tư thế đó. */
  alt?: THREE.Vector3;
  /** Chỗ của đỉnh ở từng sắc mặt, theo thứ tự SHAPES. */
  mien?: THREE.Vector3[];
}
export interface SkinOpt {
  /** Góc (độ) lớn hơn mức này thì thành cạnh sắc. 0 là phẳng từng mặt. */
  crease?: number;
  /** Nhóm che khuất: chỉ khối cùng nhóm làm tối nhau. */
  group?: string;
  ao?: number;
}
export interface Key {
  p: V3;
  r: number | [side: number, front: number];
  w?: Weights;
}
export interface TubeOpt extends SkinOpt {
  seg?: number;
  div?: number;
  w?: Weights;
  color: Tone | ((a: number, v: number, p: THREE.Vector3) => Tone);
  glow?: (a: number, v: number, p: THREE.Vector3) => number;
  /** Nhân bán kính theo góc (radian, 0 là phía trước) và chiều dài 0..1. */
  shape?: (a: number, v: number) => number;
  start?: 'round' | 'flat' | 'open';
  end?: 'round' | 'flat' | 'open';
  /** Hướng của góc 0. */
  front?: V3;
}
interface Tri {
  v: [Vert, Vert, Vert];
}
interface Shell {
  mat: string;
  tris: Tri[];
  crease: number;
  group: string;
  ao: number;
}

const V = (p: V3) => new THREE.Vector3(...p);
export const tone = (c: Tone) => (typeof c === 'string' ? new THREE.Color(c) : c);
export const mix = (a: Tone, b: Tone, k: number) => tone(a).clone().lerp(tone(b), THREE.MathUtils.clamp(k, 0, 1));
export const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(a < b ? x : a + b - x, Math.min(a, b), Math.max(a, b));
export const bump = (x: number, w: number) => Math.exp(-(x * x) / (w * w));

// ---------- Nhiễu cố định, chạy lại ra đúng như cũ ----------
const hash = (x: number, y: number, z: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export function noise(x: number, y: number, z = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const L = THREE.MathUtils.lerp;
  const row = (b: number, c: number) => L(hash(i, b, c), hash(i + 1, b, c), u);
  return L(L(row(j, k), row(j + 1, k), v), L(row(j, k + 1), row(j + 1, k + 1), v), w) * 2 - 1;
}
export const fbm = (x: number, y: number, z = 0) => noise(x, y, z) * 0.6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
export const rand = (n: number, salt = 0) => hash(n, salt, 91);

/** Độ nhám từng chất liệu. Mỗi chất liệu một số khác nhau để bước nén không gộp chúng làm một. */
const ROUGH: Record<string, number> = { dong: 0.4, toc: 0.6, da: 0.7, 'da-thuoc': 0.75, la: 0.8, go: 0.85, vai: 0.95, 'vo-cay': 0.97, reu: 1, voan: 0.93, long: 0.9, lua: 0.5, suong: 0.55, 'da-tang': 0.88, 'dat-nung': 0.92, 'vo-so': 0.35, rom: 0.98, nam: 0.65, lanh: 0.41, nut: 0.42 };
const THIN = ['vai', 'da-thuoc', 'la', 'voan', 'lua'];

export class Sculpt extends Puppet {
  private shells: Shell[] = [];
  private pose: Map<string, THREE.Matrix4> | null = null;
  /** Kích thước ô để tính độ khuất (mét). */
  voxel = 0.016;
  reach = 0.16;

  /** Nặn riêng dáng vải cho tư thế của các động tác này: đỉnh có `alt` sẽ nằm đúng chỗ đó. Tư thế chân phải giống nhau suốt các động tác. */
  mould(clips: string[]) {
    this.moulded = clips;
    this.pose = this.posed(clips[0]!, 0);
    return this;
  }
  /** Độ lệch ở tư thế nghỉ để sau khi xương kéo thì đỉnh và pháp tuyến ra đúng dáng phụ. */
  private offset(v: Vert, n: THREE.Vector3, want: THREE.Vector3, w: Weights) {
    const m = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    for (const [b, k] of w) this.pose!.get(b)!.elements.forEach((e, i) => (m.elements[i]! += e * k));
    if (Math.abs(m.determinant()) < 0.02) throw new Error(`${this.name}: xương kéo ngược nhau quá mạnh, không nặn được dáng phụ`);
    m.invert();
    const flat = want.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(m)).normalize().multiplyScalar(0.6);
    return { p: v.alt!.clone().applyMatrix4(m).sub(v.p), n: flat.sub(n).clampScalar(-1, 1) };
  }

  /** Vị trí xương lúc nghỉ. */
  joint(name: string): THREE.Vector3 {
    const b = this.bones.find((x) => x.name === name)!;
    return b.parent ? this.joint(b.parent).add(V(b.pos)) : V(b.pos);
  }
  get tris() {
    return this.shells.reduce((n, s) => n + s.tris.length, 0);
  }

  /** Phóng cả nhân vật (đỉnh, vân, xương) sau khi nặn xong ở cỡ người. */
  resize(k: number) {
    const seen = new Set<Vert>();
    for (const sh of this.shells) for (const t of sh.tris) for (const v of t.v) {
      if (seen.has(v)) continue;
      seen.add(v);
      v.p.multiplyScalar(k);
      for (const q of v.mien ?? []) q.multiplyScalar(k);
      if (v.uv) v.uv = [v.uv[0] * k, v.uv[1] * k];
    }
    for (const b of this.bones) b.pos = [b.pos[0] * k, b.pos[1] * k, b.pos[2] * k];
    this.voxel *= k;
    this.reach *= k;
    return this;
  }

  /** Ghép một pho nặn khác vào, thu nhỏ `k` lần, đặt tại `at`, gắn cả khối vào `w`. */
  graft(o: Sculpt, k: number, at: V3, w: Weights) {
    const map = new Map<Vert, Vert>();
    const copy = (v: Vert) => {
      let n = map.get(v);
      if (!n) map.set(v, (n = { ...v, w, p: v.p.clone().multiplyScalar(k).add(V(at)), ...(v.mien ? { mien: v.mien.map((q) => q.clone().multiplyScalar(k).add(V(at))) } : {}), ...(v.uv ? { uv: [v.uv[0] * k, v.uv[1] * k] as [number, number] } : {}) }));
      return n;
    };
    for (const s of o.shells) this.shells.push({ ...s, group: `ghep-${s.group}`, tris: s.tris.map((t) => ({ v: [copy(t.v[0]), copy(t.v[1]), copy(t.v[2])] })) });
    return this;
  }
  /** Điểm cao nhất ở tư thế nghỉ. */
  get top() {
    return Math.max(...this.shells.flatMap((s) => s.tris.map((t) => Math.max(t.v[0].p.y, t.v[1].p.y, t.v[2].p.y))));
  }

  /** Các động tác này không được để đỉnh nào chìm quá `deep` mét: chỗ nào khuỵu quá thì nhấc cả người lên vừa đủ, tư thế giữ nguyên. */
  ground(clips: string[], deep: number) {
    const all = [...new Set(this.shells.flatMap((s) => s.tris.flatMap((t) => t.v)))];
    const q = new THREE.Vector3();
    for (const c of this.clips) {
      if (!clips.includes(c.name)) continue;
      const lift = (t: number) => {
        const at = this.posed(c.name, t);
        let low = Infinity;
        for (const v of all) low = Math.min(low, v.w.reduce((y, [b, k]) => y + q.copy(v.p).applyMatrix4(at.get(b)!).y * k, 0));
        return Math.max(0, -deep - low);
      };
      // Tính trước theo nhịp mẫu của file, lúc `pose` còn là bản gốc.
      const n = Math.max(1, Math.round(c.dur * c.rate));
      const ups = Array.from({ length: n + 1 }, (_, i) => lift(i / n));
      const pose = c.pose;
      c.pose = (t) => {
        const p = pose(t);
        const [x, y, z] = p.$root ?? [0, 0, 0];
        const i = Math.min(n - 1, Math.floor(t * n));
        return { ...p, $root: [x, y + THREE.MathUtils.lerp(ups[i]!, ups[i + 1]!, t * n - i), z] };
      };
    }
    return this;
  }

  /** Số tam giác theo chất liệu và nhóm, để canh trần. */
  report() {
    const m = new Map<string, number>();
    for (const s of this.shells) m.set(`${s.mat}/${s.group}`, (m.get(`${s.mat}/${s.group}`) ?? 0) + s.tris.length);
    return [...m].sort((a, b) => b[1] - a[1]);
  }

  /** Lưới (nu × nv) từ một hàm. */
  grid(mat: string, nu: number, nv: number, at: (u: number, v: number) => Vert, o: SkinOpt & { flip?: boolean } = {}) {
    const pts: Vert[][] = [];
    for (let i = 0; i <= nv; i++) pts.push(Array.from({ length: nu + 1 }, (_, j) => at(j / nu, i / nv)));
    const tris: Tri[] = [];
    const face = (a: Vert, b: Vert, c: Vert) => {
      const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      if (n.length() > 1e-10) tris.push({ v: o.flip ? [a, c, b] : [a, b, c] });
    };
    for (let i = 0; i < nv; i++) {
      for (let j = 0; j < nu; j++) {
        const [a, b, c, d] = [pts[i]![j]!, pts[i + 1]![j]!, pts[i]![j + 1]!, pts[i + 1]![j + 1]!];
        // Chọn đường chéo ngắn hơn cho mặt cong đều.
        if (a.p.distanceTo(d.p) < b.p.distanceTo(c.p)) {
          face(a, b, d);
          face(a, d, c);
        } else {
          face(a, b, c);
          face(b, d, c);
        }
      }
    }
    this.shells.push({ mat, tris, crease: o.crease ?? 60, group: o.group ?? 'than', ao: o.ao ?? 1 });
    return this;
  }

  /** Đổi trọng số của khối vừa thêm: từ xương đầu sang xương sau theo chiều cao. */
  shift([lo, hi]: [string, string], y0: number, y1: number) {
    for (const t of this.shells[this.shells.length - 1]!.tris) for (const v of t.v) {
      const k = smooth(y0, y1, v.p.y);
      v.w = [[lo, 1 - k], [hi, k]];
    }
    return this;
  }

  /** Chia lại trọng số của `n` khối vừa thêm; hình lúc nghỉ không đổi. */
  weigh(at: (v: THREE.Vector3, was: Weights) => Weights, n = 1) {
    const seen = new Set<Vert>();
    for (const s of this.shells.slice(-n)) for (const t of s.tris) for (const v of t.v) {
      if (seen.has(v)) continue;
      seen.add(v);
      v.w = at(v.p, v.w).filter(([, k]) => k > 0.004);
    }
    return this;
  }
  /** Đặt lại trọng số cho cả nhân vật theo nhóm khối; trả về null thì giữ nguyên. */
  reweigh(at: (v: Vert, group: string) => Weights | null) {
    const seen = new Set<Vert>();
    for (const s of this.shells) for (const t of s.tris) for (const v of t.v) {
      if (seen.has(v)) continue;
      seen.add(v);
      const w = at(v, s.group);
      if (w) v.w = w.filter(([, k]) => k > 0.004);
    }
    return this;
  }
  /** Cho khối vừa thêm đi theo sắc mặt: từ chỗ lúc thường ra chỗ ở từng sắc mặt. */
  express(at: (p: THREE.Vector3) => THREE.Vector3[]) {
    for (const t of this.shells[this.shells.length - 1]!.tris) for (const v of t.v) v.mien ??= at(v.p);
    return this;
  }

  /** Tam giác rời: hoa văn nổi, lá, mảnh vỡ. */
  faces(mat: string, list: [Vert, Vert, Vert][], o: SkinOpt = {}) {
    this.shells.push({ mat, tris: list.map((v) => ({ v })), crease: o.crease ?? 0, group: o.group ?? 'than', ao: o.ao ?? 1 });
    return this;
  }

  /** Ống đi theo đường cong: tay, chân, dây, ngón, rễ, cành. */
  tube(mat: string, keys: Key[], o: TubeOpt) {
    const seg = o.seg ?? 10;
    const div = o.div ?? Math.max(4, (keys.length - 1) * 3);
    const pts = keys.map((k) => V(k.p));
    const R = keys.map((k) => (typeof k.r === 'number' ? [k.r, k.r] : k.r));
    const W = keys.map((k) => k.w ?? o.w!);
    // Mốc theo chiều dài thật để chia đều.
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.max(1e-6, pts[i]!.distanceTo(pts[i - 1]!)));
    const total = cum[cum.length - 1]!;
    const spline = (get: (i: number) => number, i: number, t: number) => {
      const n = keys.length - 1;
      const [a, b, c, d] = [get(Math.max(0, i - 1)), get(i), get(Math.min(n, i + 1)), get(Math.min(n, i + 2))];
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    };
    interface Ring { c: THREE.Vector3; rx: number; rz: number; w: Weights; v: number; s: number }
    const sample = (v: number): Ring => {
      const s = v * total;
      let i = 0;
      while (i < keys.length - 2 && s > cum[i + 1]!) i++;
      const t = Math.min(1, (s - cum[i]!) / (cum[i + 1]! - cum[i]!));
      const c = new THREE.Vector3(spline((k) => pts[k]!.x, i, t), spline((k) => pts[k]!.y, i, t), spline((k) => pts[k]!.z, i, t));
      return { c, rx: Math.max(0.0005, spline((k) => R[k]![0]!, i, t)), rz: Math.max(0.0005, spline((k) => R[k]![1]!, i, t)), w: blend(W[i]!, W[Math.min(keys.length - 1, i + 1)]!, t), v, s };
    };
    const rings = Array.from({ length: div + 1 }, (_, i) => sample(i / div));
    const T = rings.map((_, i) => rings[Math.min(div, i + 1)]!.c.clone().sub(rings[Math.max(0, i - 1)]!.c).normalize());
    const F0 = V(o.front ?? [0, 0, 1]);
    const frames = rings.map((r, i) => ({ r, t: T[i]!, f: F0.clone().addScaledVector(T[i]!, -F0.dot(T[i]!)).normalize() }));
    const cap = (kind: string | undefined, at: (typeof frames)[number], dir: number) => {
      const out: typeof frames = [];
      const n = kind === 'round' ? Math.max(2, Math.round(seg / 4)) : 1;
      if (!kind || kind === 'open') return out;
      const rad = Math.min(at.r.rx, at.r.rz);
      for (let k = 1; k <= n; k++) {
        const q = ((k / n) * Math.PI) / 2;
        const m = kind === 'round' ? Math.cos(q) : 0;
        const off = kind === 'round' ? Math.sin(q) * rad * dir : 0;
        out.push({ ...at, r: { ...at.r, c: at.r.c.clone().addScaledVector(at.t, off), rx: at.r.rx * m, rz: at.r.rz * m, s: at.r.s + off } });
      }
      return out;
    };
    const all = [...cap(o.start, frames[0]!, -1).reverse(), ...frames, ...cap(o.end, frames[div]!, 1)];
    const mean = R.reduce((x, r) => x + (r[0]! + r[1]!) / 2, 0) / R.length;
    this.grid(mat, seg, all.length - 1, (u, v) => {
      const { r, t, f } = all[Math.round(v * (all.length - 1))]!;
      const a = u * Math.PI * 2 - Math.PI;
      const m = o.shape ? o.shape(a, r.v) : 1;
      const side = f.clone().cross(t);
      const p = r.c.clone().addScaledVector(side, Math.sin(a) * r.rx * m).addScaledVector(f, Math.cos(a) * r.rz * m);
      return { p, c: typeof o.color === 'function' ? o.color(a, r.v, p) : o.color, w: r.w, g: o.glow?.(a, r.v, p) ?? 0, uv: [a * mean, r.s] };
    }, o);
    return this;
  }

  /** Khối cầu méo. `dent` nhân bán kính theo hướng. */
  blob(mat: string, c: V3, r: number | V3, o: SkinOpt & { color: Tone | ((d: THREE.Vector3, p: THREE.Vector3) => Tone); w: Weights; detail?: number; dent?: (d: THREE.Vector3) => number; glow?: number }) {
    const g = new THREE.IcosahedronGeometry(1, o.detail ?? 2).getAttribute('position');
    const R = typeof r === 'number' ? [r, r, r] : r;
    const make = (i: number): Vert => {
      const d = new THREE.Vector3(g.getX(i), g.getY(i), g.getZ(i)).normalize();
      const m = o.dent?.(d) ?? 1;
      const p = new THREE.Vector3(c[0] + d.x * R[0]! * m, c[1] + d.y * R[1]! * m, c[2] + d.z * R[2]! * m);
      return { p, c: typeof o.color === 'function' ? o.color(d, p) : o.color, w: o.w, g: o.glow ?? 0, uv: [Math.atan2(d.x, d.z) * R[0]!, d.y * R[1]!] };
    };
    const list: [Vert, Vert, Vert][] = [];
    for (let i = 0; i < g.count; i += 3) list.push([make(i), make(i + 1), make(i + 2)]);
    return this.faces(mat, list, { crease: 60, ...o });
  }

  protected override steps(): Transform[] {
    return [weld()];
  }

  protected override fill({ doc, buf, mesh, face, index, rigged }: Fill) {
    const occ = this.occlusion();
    // Phần mặt có hình phụ nằm ở lưới riêng, để phần thân không phải chở theo.
    const parts = new Map<string, { name: string; shells: Shell[]; mien: boolean }>();
    for (const s of this.shells) {
      const mien = s.tris.some((t) => t.v.some((v) => v.mien));
      const key = `${s.mat}${mien ? '*' : ''}`;
      const e = parts.get(key);
      if (e) e.shells.push(s);
      else parts.set(key, { name: s.mat, shells: [s], mien });
    }
    const mats = new Map<string, Material>();
    for (const { name, shells, mien } of parts.values()) {
      const looks: number[][] = SHAPES.map(() => []);
      const pos: number[] = [];
      const nor: number[] = [];
      const col: number[] = [];
      const uv: number[] = [];
      const jo: number[] = [];
      const we: number[] = [];
      const altP: number[] = [];
      const altN: number[] = [];
      for (const s of shells) {
        const N = normals(s);
        const moved = this.pose !== null && s.tris.some((t) => t.v.some((v) => v.alt));
        const M = moved ? normals({ ...s, tris: s.tris.map((t) => ({ v: t.v.map((v) => ({ ...v, p: v.alt ?? v.p })) as [Vert, Vert, Vert] })) }) : N;
        s.tris.forEach((t, i) =>
          t.v.forEach((v, j) => {
            const n = N[i * 3 + j]!;
            const c = tone(v.c);
            const g = v.g ?? 0;
            const dark = s.ao ? THREE.MathUtils.lerp(1, occ(v.p, n, s.group), s.ao * (1 - g)) : 1;
            pos.push(v.p.x, v.p.y, v.p.z);
            nor.push(n.x, n.y, n.z);
            // Kênh alpha chở phần tự sáng: 1 là không sáng.
            col.push(Math.min(1, c.r * dark), Math.min(1, c.g * dark), Math.min(1, c.b * dark), 1 - g);
            uv.push(v.uv?.[0] ?? 0, v.uv?.[1] ?? 0);
            const w = v.w.filter((x) => x[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
            const sum = w.reduce((x, y) => x + y[1], 0);
            for (let k = 0; k < 4; k++) {
              jo.push(w[k] ? index.get(w[k]![0])! : 0);
              we.push(w[k] ? w[k]![1] / sum : 0);
            }
            if (mien) SHAPES.forEach((_, k) => { const q = v.mien?.[k]; looks[k]!.push(...(q ? [q.x - v.p.x, q.y - v.p.y, q.z - v.p.z] : [0, 0, 0])); });
            const o = moved && v.alt ? this.offset(v, n, M[i * 3 + j]!, w.map(([b, k]) => [b, k / sum])) : null;
            altP.push(...(o ? o.p.toArray() : [0, 0, 0]));
            altN.push(...(o ? o.n.toArray() : [0, 0, 0]));
          }),
        );
      }
      const mat = mats.get(name) ?? doc.createMaterial(`nc-${name}`).setRoughnessFactor(ROUGH[name]!).setMetallicFactor(['dong', 'lanh', 'nut'].includes(name) ? 0.8 : 0).setDoubleSided(THIN.includes(name));
      mats.set(name, mat);
      const acc = (type: 'VEC2' | 'VEC3' | 'VEC4', a: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
      const prim = doc
        .createPrimitive()
        .setMaterial(mat)
        .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
        .setAttribute('NORMAL', acc('VEC3', new Float32Array(nor)))
        .setAttribute('COLOR_0', acc('VEC4', new Float32Array(col)))
        .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv)));
      if (rigged) prim.setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(jo))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(we)));
      if (mien) SHAPES.forEach((s, k) => prim.addTarget(doc.createPrimitiveTarget(s).setAttribute('POSITION', acc('VEC3', new Float32Array(looks[k]!)))));
      else if (this.pose) prim.addTarget(doc.createPrimitiveTarget('dang-phu').setAttribute('POSITION', acc('VEC3', new Float32Array(altP))).setAttribute('NORMAL', acc('VEC3', new Float32Array(altN))));
      (mien ? face : mesh).addPrimitive(prim);
    }
  }

  /** Độ khuất: bắn tia ngắn qua lưới ô đã lấp đầy bởi bề mặt cùng nhóm. */
  private occlusion() {
    const q = this.voxel;
    const cell = (x: number, y: number, z: number) => (Math.round(x / q) + 2048) * 16777216 + (Math.round(y / q) + 2048) * 4096 + (Math.round(z / q) + 2048);
    const sets = new Map<string, Set<number>>();
    for (const s of this.shells) {
      const set = sets.get(s.group) ?? new Set<number>();
      sets.set(s.group, set);
      for (const { v: [a, b, c] } of s.tris) {
        const n = Math.max(1, Math.ceil(Math.max(a.p.distanceTo(b.p), a.p.distanceTo(c.p), b.p.distanceTo(c.p)) / q));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const [u, w] = [i / n, j / n];
          set.add(cell(a.p.x + (b.p.x - a.p.x) * u + (c.p.x - a.p.x) * w, a.p.y + (b.p.y - a.p.y) * u + (c.p.y - a.p.y) * w, a.p.z + (b.p.z - a.p.z) * u + (c.p.z - a.p.z) * w));
        }
      }
    }
    const dirs = Array.from({ length: 40 }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / 40;
      const r = Math.sqrt(1 - y * y);
      return new THREE.Vector3(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r);
    });
    return (p: THREE.Vector3, n: THREE.Vector3, group: string) => {
      const set = sets.get(group)!;
      let open = 0;
      let all = 0;
      for (const d of dirs) {
        const k = d.dot(n);
        if (k < 0.15) continue;
        all += k;
        let free = 1;
        for (let t = q * 2.2; t < this.reach; t += q) {
          if (set.has(cell(p.x + n.x * q + d.x * t, p.y + n.y * q + d.y * t, p.z + n.z * q + d.z * t))) {
            free = t / this.reach;
            break;
          }
        }
        open += k * free;
      }
      return 0.42 + 0.58 * Math.pow(open / all, 0.8);
    };
  }
}

function blend(a: Weights, b: Weights, t: number): Weights {
  if (a === b || t <= 0) return a;
  const m = new Map<string, number>();
  for (const [n, k] of a) m.set(n, (m.get(n) ?? 0) + k * (1 - t));
  for (const [n, k] of b) m.set(n, (m.get(n) ?? 0) + k * t);
  return [...m];
}

/** Pháp tuyến mượt, gãy ở góc lớn hơn `crease`. Đỉnh trùng chỗ trong cùng khối được coi là một. */
function normals(s: Shell): THREE.Vector3[] {
  const flat = s.tris.map(({ v: [a, b, c] }) => b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)));
  const unit = flat.map((n) => n.clone().normalize());
  if (s.crease <= 0) return unit.flatMap((n) => [n, n, n]);
  const key = (p: THREE.Vector3) => `${Math.round(p.x * 2e4)},${Math.round(p.y * 2e4)},${Math.round(p.z * 2e4)}`;
  const at = new Map<string, number[]>();
  s.tris.forEach((t, i) => t.v.forEach((v) => {
    const k = key(v.p);
    const l = at.get(k);
    if (l) l.push(i);
    else at.set(k, [i]);
  }));
  const lim = Math.cos((s.crease * Math.PI) / 180);
  return s.tris.flatMap((t, i) =>
    t.v.map((v) => {
      const n = new THREE.Vector3();
      for (const j of at.get(key(v.p))!) if (unit[j]!.dot(unit[i]!) >= lim) n.add(flat[j]!);
      return n.lengthSq() > 0 ? n.normalize() : unit[i]!.clone();
    }),
  );
}
