/** Bộ dựng "rối" low-poly: ghép khối vào xương, tạo animation bằng công thức, xuất GLB. */
import { Document, NodeIO, type Buffer as GBuffer, type Material, type Mesh, type Node as GNode, type Transform } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { SHAPES } from '../../src/render/face.ts';

export type V3 = [number, number, number];
export interface Bone {
  name: string;
  parent: string | null;
  pos: V3;
}
interface Part {
  bone: string;
  geo: THREE.BufferGeometry;
  color: string;
  glow: boolean;
  vary: number;
}
/** Góc xoay (radian) của từng xương; `root` có thêm dịch chuyển. */
export type Pose = Record<string, V3> & { $root?: V3 };
export interface Clip {
  name: string;
  dur: number;
  pose: (t: number) => Pose;
  /** Số mẫu mỗi giây. */
  rate: number;
}

export interface Fill {
  doc: Document;
  buf: GBuffer;
  mesh: Mesh;
  /** Phần mặt có các hình phụ theo sắc mặt. */
  face: Mesh;
  /** Vị trí xương lúc nghỉ, toạ độ của nhân vật. */
  world: Map<string, THREE.Vector3>;
  index: Map<string, number>;
  rigged: boolean;
}

let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export interface At {
  p?: V3;
  r?: V3;
  s?: V3 | number;
}
export class Puppet {
  bones: Bone[] = [];
  parts: Part[] = [];
  clips: Clip[] = [];
  /** Động tác bật dáng phụ (morph) của lưới, nếu model có. */
  moulded: string[] = [];
  /** Xương phụ đung đưa lúc chạy, không nằm trong động tác. */
  loose = new Set<string>();
  readonly name: string;
  constructor(name: string) {
    this.name = name;
    seed = 7919 + name.length * 31;
  }
  bone(name: string, parent: string | null, pos: V3) {
    this.bones.push({ name, parent, pos });
    return this;
  }
  add(bone: string, geo: THREE.BufferGeometry, color: string, at: At = {}, o: { glow?: boolean; vary?: number } = {}) {
    const s = typeof at.s === 'number' ? ([at.s, at.s, at.s] as V3) : (at.s ?? [1, 1, 1]);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(at.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(at.r ?? [0, 0, 0]))), new THREE.Vector3(...s));
    let g = geo.clone().applyMatrix4(m);
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    this.parts.push({ bone, geo: g, color, glow: o.glow ?? false, vary: o.vary ?? 0.05 });
    return this;
  }
  clip(name: string, dur: number, pose: (t: number) => Pose, rate = 20) {
    this.clips.push({ name, dur, pose, rate });
    return this;
  }

  /** Ma trận đưa điểm ở tư thế nghỉ sang tư thế của một động tác tại `t` (0..1). */
  posed(clip: string, t: number): Map<string, THREE.Matrix4> {
    const pose = this.clips.find((c) => c.name === clip)!.pose(t);
    const world = new Map<string, THREE.Matrix4>();
    const rest = new Map<string, THREE.Vector3>();
    for (const b of this.bones) {
      const at = new THREE.Vector3(...b.pos);
      rest.set(b.name, b.parent ? rest.get(b.parent)!.clone().add(at) : at.clone());
      if (!b.parent) at.add(new THREE.Vector3(...(pose.$root ?? [0, 0, 0])));
      const m = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(...(pose[b.name] ?? [0, 0, 0]), 'YXZ')), new THREE.Vector3(1, 1, 1));
      world.set(b.name, b.parent ? world.get(b.parent)!.clone().multiply(m) : m);
    }
    return new Map([...world].map(([n, m]) => [n, m.multiply(new THREE.Matrix4().makeTranslation(rest.get(n)!.clone().negate()))]));
  }

  async write(path: string) {
    const doc = new Document();
    const buf = doc.createBuffer();
    const scene = doc.createScene(this.name);
    const nodes = new Map<string, GNode>();
    const world = new Map<string, THREE.Vector3>();
    for (const b of this.bones) {
      const n = doc.createNode(b.name).setTranslation(b.pos);
      nodes.set(b.name, n);
      const p = new THREE.Vector3(...b.pos);
      if (b.parent) {
        nodes.get(b.parent)!.addChild(n);
        p.add(world.get(b.parent)!);
      }
      world.set(b.name, p);
    }
    const rigged = this.clips.length > 0;
    const index = new Map(this.bones.map((b, i) => [b.name, i]));
    const mesh = doc.createMesh(this.name);
    const face = doc.createMesh(`${this.name}-mat`);
    this.fill({ doc, buf, mesh, face, world, index, rigged });
    const body = doc.createNode(`${this.name}-mesh`).setMesh(mesh);
    scene.addChild(body);
    const front = face.listPrimitives().length ? doc.createNode(`${this.name}-mat`).setMesh(face) : null;
    if (front) {
      face.setWeights(SHAPES.map(() => 0)).setExtras({ targetNames: [...SHAPES] });
      scene.addChild(front);
    } else face.dispose();
    if (rigged) {
      scene.addChild(nodes.get(this.bones[0]!.name)!);
      const inv = new Float32Array(this.bones.length * 16);
      this.bones.forEach((b, i) => {
        const w = world.get(b.name)!;
        new THREE.Matrix4().makeTranslation(-w.x, -w.y, -w.z).toArray(inv, i * 16);
      });
      const skin = doc.createSkin(this.name).setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(inv).setBuffer(buf));
      for (const b of this.bones) skin.addJoint(nodes.get(b.name)!);
      body.setSkin(skin);
      front?.setSkin(skin);
      if (this.moulded.length) mesh.setWeights([0]);
      for (const c of this.clips) this.writeClip(doc, buf, nodes, c, body);
    }
    await MeshoptEncoder.ready;
    await doc.transform(dedup(), resample(), prune({ keepAttributes: true }), ...this.steps(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(path, doc);
  }

  /** Bước xử lý thêm trước khi nén. */
  protected steps(): Transform[] {
    return [];
  }

  /** Đổ các khối vào mesh. */
  protected fill({ doc, buf, mesh, world, index, rigged }: Fill) {
    const groups = new Map<string, Part[]>();
    for (const p of this.parts) {
      const k = p.glow ? p.color : '';
      groups.set(k, [...(groups.get(k) ?? []), p]);
    }
    for (const [k, parts] of groups) {
      const pos: number[] = [];
      const nor: number[] = [];
      const col: number[] = [];
      const jo: number[] = [];
      const we: number[] = [];
      for (const p of parts) {
        const o = world.get(p.bone)!;
        const P = p.geo.getAttribute('position');
        const N = p.geo.getAttribute('normal');
        const base = new THREE.Color(p.color);
        for (let i = 0; i < P.count; i += 3) {
          // Mỗi mặt lệch màu nhẹ để khối trông như đẽo tay.
          // Màu tối thì dao động ít hơn, nếu không mặt đó thành đen tuyền.
          const dark = Math.min(1, base.getHSL({ h: 0, s: 0, l: 0 }).l / 0.15);
          const c = base.clone().offsetHSL(0, 0, (rnd() - 0.5) * p.vary * 2 * dark);
          for (let j = i; j < i + 3; j++) {
            pos.push(P.getX(j) + o.x, P.getY(j) + o.y, P.getZ(j) + o.z);
            nor.push(N.getX(j), N.getY(j), N.getZ(j));
            col.push(c.r, c.g, c.b, 1);
            jo.push(index.get(p.bone)!, 0, 0, 0);
            we.push(1, 0, 0, 0);
          }
        }
      }
      const mat: Material = doc.createMaterial(k ? `glow-${k}` : 'base').setRoughnessFactor(0.85).setMetallicFactor(0);
      if (k) {
        const c = new THREE.Color(k);
        mat.setBaseColorFactor([c.r, c.g, c.b, 1]).setEmissiveFactor([c.r, c.g, c.b]);
      }
      const prim = doc
        .createPrimitive()
        .setMaterial(mat)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buf));
      if (!k) prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(new Float32Array(col)).setBuffer(buf));
      if (rigged) {
        prim.setAttribute('JOINTS_0', doc.createAccessor().setType('VEC4').setArray(new Uint8Array(jo)).setBuffer(buf));
        prim.setAttribute('WEIGHTS_0', doc.createAccessor().setType('VEC4').setArray(new Float32Array(we)).setBuffer(buf));
      }
      mesh.addPrimitive(prim);
    }
  }

  private writeClip(doc: Document, buf: ReturnType<Document['createBuffer']>, nodes: Map<string, GNode>, c: Clip, body: GNode) {
    const n = Math.max(2, Math.round(c.dur * c.rate) + 1);
    const times = Float32Array.from({ length: n }, (_, i) => (i / (n - 1)) * c.dur);
    const time = doc.createAccessor().setType('SCALAR').setArray(times).setBuffer(buf);
    const poses = Array.from({ length: n }, (_, i) => c.pose(i / (n - 1)));
    const anim = doc.createAnimation(c.name);
    const track = (node: GNode, path: 'rotation' | 'translation' | 'scale', data: Float32Array<ArrayBuffer>) => {
      const s = doc.createAnimationSampler().setInput(time).setOutput(doc.createAccessor().setType(path === 'rotation' ? 'VEC4' : 'VEC3').setArray(data).setBuffer(buf)).setInterpolation('LINEAR');
      anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));
    };
    if (this.moulded.includes(c.name)) {
      const s = doc.createAnimationSampler().setInput(time).setOutput(doc.createAccessor().setType('SCALAR').setArray(new Float32Array(n).fill(1)).setBuffer(buf)).setInterpolation('LINEAR');
      anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(body).setTargetPath('weights').setSampler(s));
    }
    const q = new THREE.Quaternion();
    for (const b of this.bones) {
      if (this.loose.has(b.name)) continue;
      const rot = new Float32Array(n * 4);
      poses.forEach((p, i) => q.setFromEuler(new THREE.Euler(...(p[b.name] ?? [0, 0, 0]), 'YXZ')).toArray(rot, i * 4));
      track(nodes.get(b.name)!, 'rotation', rot);
    }
    // Khoá `*xương` là độ co giãn của xương đó.
    for (const b of this.bones) {
      if (!poses.some((p) => p[`*${b.name}`])) continue;
      track(nodes.get(b.name)!, 'scale', Float32Array.from(poses.flatMap((p) => p[`*${b.name}`] ?? [1, 1, 1])));
    }
    const root = this.bones[0]!;
    const tr = new Float32Array(n * 3);
    poses.forEach((p, i) => {
      const o = p.$root ?? [0, 0, 0];
      tr.set([root.pos[0] + o[0], root.pos[1] + o[1], root.pos[2] + o[2]], i * 3);
    });
    track(nodes.get(root.name)!, 'translation', tr);
  }
}

// ---------- Khối cơ bản ----------
export const cyl = (top: number, bot: number, h: number, seg = 7) => new THREE.CylinderGeometry(top, bot, h, seg);
export const cone = (r: number, h: number, seg = 7) => new THREE.ConeGeometry(r, h, seg);
export const ball = (r: number, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const ring = (r: number, tube: number, seg = 12, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 5, seg, arc);

// ---------- Trộn tư thế ----------
export const ease = (t: number) => t * t * (3 - 2 * t);
export const sin = (t: number, k = 1, off = 0) => Math.sin((t * k + off) * Math.PI * 2);
/** Nội suy qua các mốc [thời điểm 0..1, tư thế]; xương thiếu lấy từ tư thế nền. */
export function keys(base: Pose, list: [number, Pose][]): (t: number) => Pose {
  const full = list.map(([t, p]) => [t, { ...base, ...p }] as [number, Pose]);
  return (t) => {
    let i = 0;
    while (i < full.length - 2 && t > full[i + 1]![0]) i++;
    const [t0, a] = full[i]!;
    const [t1, b] = full[i + 1]!;
    const k = ease(Math.min(1, Math.max(0, (t - t0) / Math.max(1e-6, t1 - t0))));
    const out: Pose = {};
    for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[n] ?? [0, 0, 0];
      const y = b[n] ?? [0, 0, 0];
      out[n] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k];
    }
    return out;
  };
}
