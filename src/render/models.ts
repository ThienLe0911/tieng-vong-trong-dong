import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { Anim } from '../core/world.ts';
import type { Look } from '../core/data/script.ts';
import { FRAMES, bodyOf } from './beasts.ts';
import { Body, type Rig } from './body.ts';
import { BIG_FACE, LOOKS, SHAPES, type Shape } from './face.ts';
import { HeroBody } from './hero.ts';
import { MOTIONS, type Motion } from './motion.ts';
import { BEND, isSurface, surface } from './surface.ts';

export interface ModelEntry {
  file: string;
  /** Nguồn gốc file: `code` là dựng bằng `scripts/build-models.ts`. */
  source: 'code';
  /** Co giãn để model cao đúng ngần này mét. Bỏ trống thì giữ nguyên. */
  height?: number;
  /** Xoay thêm (radian) nếu model không nhìn về +z. */
  yaw?: number;
  /** Nâng hoặc hạ thêm (mét). */
  y?: number;
  /** Tên động tác trong game → tên animation trong file. */
  clips?: Record<string, string>;
  /** Chuyển động bằng code, cho nhân vật không phải dạng người. */
  motion?: Motion;
}
export type Manifest = Record<string, ModelEntry>;

/** Thiếu động tác thì dùng động tác gần nhất thay cho tư thế chữ T. */
const FALLBACK: Record<string, string[]> = {
  run: ['walk'],
  walk: ['run'],
  attack: ['atk1', 'atk3'],
  atk1: ['attack', 'atk2'],
  atk2: ['atk1', 'attack'],
  atk3: ['atk1', 'attack'],
  q: ['atk3', 'atk1'],
  e: ['atk3', 'atk1'],
  r: ['atk1'],
  f: ['atk1'],
  spin: ['atk2', 'atk1'],
  open: ['stun', 'idle'],
  stun: ['hit', 'idle'],
  phase: ['atk3', 'idle'],
  spawn: ['idle'],
  kneel: ['sit', 'idle'],
  sit: ['kneel', 'idle'],
  knock: ['work', 'idle'],
  work: ['idle'],
  hit: ['idle'],
  die: ['hit', 'idle'],
};
/** Một lần chớp mắt (giây). */
const BLINK = 0.2;
/** Nhân vật có bộ phát riêng: chân bám đất, thân trên và chân tách nhau, tóc và vải đung đưa. */
const HERO = new Set(['an']);

interface Loaded {
  entry: ModelEntry;
  root: THREE.Object3D;
  clips: Map<string, THREE.AnimationClip>;
  height: number;
  skinned: boolean;
  /** Có các hình mặt phụ. */
  face: boolean;
}

export interface Tint {
  uFlash: { value: number };
  uRim: { value: THREE.Color };
  uGhost: { value: number };
  uFlap: { value: number };
  uWave: { value: THREE.Vector3 };
  uTime: { value: number };
}
const makeTint = (): Tint => ({ uFlash: { value: 0 }, uRim: { value: new THREE.Color(0x9fb4c8) }, uGhost: { value: 0 }, uFlap: { value: 0 }, uWave: { value: new THREE.Vector3() }, uTime: { value: 0 } });

/** Vật liệu nhân vật: Lambert cộng viền sáng, chớp trắng khi trúng đòn, và uốn đỉnh cho cánh, thân cá. */
function dress(src: THREE.Material, tint: Tint, bend: boolean): THREE.Material {
  const s = src as THREE.MeshStandardMaterial;
  if (isSurface(s.name)) return surface(s, tint, bend);
  const glow = s.emissive && s.emissive.getHex() !== 0;
  const m = new THREE.MeshLambertMaterial({ color: s.color, map: s.map, vertexColors: s.vertexColors, transparent: s.transparent, opacity: s.opacity, side: s.side, alphaTest: s.alphaTest });
  if (glow) {
    m.emissive.copy(s.emissive);
    m.emissiveMap = s.emissiveMap;
    m.emissiveIntensity = 0.9;
  }
  m.name = s.name;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tint);
    if (bend) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${BEND.head}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${BEND.body}`);
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFlash; uniform vec3 uRim; uniform float uGhost;')
      .replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += uRim * rim * 0.3;
        outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uFlash);
        outgoingLight = mix(outgoingLight, vec3(0.62, 0.9, 0.95) * (0.55 + rim * 1.5), uGhost);
        diffuseColor.a *= mix(1.0, 0.68 + rim * 0.3, uGhost);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `actor-${bend}`;
  return m;
}

/** Sương có xương: file nén giữ toạ độ đỉnh theo đơn vị riêng, đưa về mét để độ trôi trong shader đúng cỡ. */
export function unpack(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const done = new Set<THREE.Skeleton>();
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh) || done.has(o.skeleton)) return;
    const { bones, boneInverses } = o.skeleton;
    const unit = bones[0]!.matrixWorld.clone().multiply(boneInverses[0]!);
    const back = unit.clone().invert();
    done.add(o.skeleton);
    root.traverse((m) => {
      if (!(m instanceof THREE.SkinnedMesh) || m.skeleton !== o.skeleton) return;
      const g = m.geometry as THREE.BufferGeometry;
      const p = g.getAttribute('position');
      const v = new THREE.Vector3();
      const f = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(unit).toArray(f, i * 3);
      g.setAttribute('position', new THREE.BufferAttribute(f, 3));
    });
    for (const m of boneInverses) m.multiply(back);
  });
}
/** Đưa mesh không xương về toạ độ của nhân vật để uốn đỉnh theo mét. */
function bake(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const out = new THREE.Group();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry.clone() as THREE.BufferGeometry;
    for (const k of ['position', 'normal'] as const) {
      const a = g.getAttribute(k);
      if (!a) continue;
      const f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
      g.setAttribute(k, new THREE.BufferAttribute(f, 3));
    }
    // Hình phụ ghi độ lệch, nên chỉ xoay và co giãn chứ không dời chỗ.
    const turn = new THREE.Matrix3().setFromMatrix4(o.matrixWorld);
    const d = new THREE.Vector3();
    g.morphAttributes = Object.fromEntries(Object.entries(g.morphAttributes).filter(([k]) => k === 'position').map(([k, list]) => [k, list!.map((a) => {
      const f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) d.fromBufferAttribute(a, i).applyMatrix3(turn).toArray(f, i * 3);
      return new THREE.BufferAttribute(f, 3);
    })]));
    g.applyMatrix4(o.matrixWorld);
    const m = new THREE.Mesh(g, o.material);
    if (o.morphTargetDictionary) {
      m.morphTargetDictionary = o.morphTargetDictionary;
      m.morphTargetInfluences = [...o.morphTargetInfluences!];
    }
    m.name = o.name;
    out.add(m);
  });
  return out;
}

export class ModelLibrary {
  private items = new Map<string, Loaded>();
  /** Model không nạp được, đang dùng khối thay thế. */
  readonly missing: string[] = [];
  manifest: Manifest = {};
  private base: string;

  constructor(base: string) {
    this.base = base;
  }

  async load(onProgress: (k: number) => void): Promise<void> {
    const res = await fetch(`${this.base}manifest.json`);
    if (!res.ok) throw new Error(`Không tải được danh sách model (${res.status})`);
    this.manifest = (await res.json()) as Manifest;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const files = new Map<string, Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }>>();
    let n = 0;
    const ids = Object.keys(this.manifest);
    await Promise.all(
      ids.map(async (id) => {
        const entry = this.manifest[id]!;
        try {
          let f = files.get(entry.file);
          if (!f) files.set(entry.file, (f = loader.loadAsync(this.base + entry.file)));
          const g = await f;
          this.items.set(id, this.prepare(entry, g.scene, g.animations));
        } catch (err) {
          console.warn(`Model "${id}" không nạp được, dùng khối thay thế.`, err);
          this.missing.push(id);
          this.items.set(id, this.prepare({ file: '', source: 'code' }, placeholder(), []));
        }
        onProgress(++n / ids.length);
      }),
    );
  }

  private prepare(entry: ModelEntry, scene: THREE.Object3D, clips: THREE.AnimationClip[]): Loaded {
    let skinned = false;
    let face = false;
    let misty = false;
    scene.traverse((o) => {
      misty ||= o instanceof THREE.Mesh && (o.material as THREE.Material).name === 'nc-suong';
      skinned ||= o instanceof THREE.SkinnedMesh;
      face ||= o instanceof THREE.Mesh && !!o.morphTargetDictionary && SHAPES[0] in o.morphTargetDictionary;
    });
    if (skinned && misty) unpack(scene);
    const root = skinned ? scene : bake(scene);
    const boxOf = new THREE.Box3().setFromObject(root, true);
    return { entry, root, clips: new Map(clips.map((c) => [c.name, c])), height: Math.max(0.2, boxOf.max.y), skinned, face };
  }

  get(id: string): Loaded {
    const it = this.items.get(id);
    if (!it) throw new Error(`Manifest thiếu model "${id}"`);
    return it;
  }
  has(id: string) {
    return this.items.has(id);
  }
}

function placeholder(): THREE.Object3D {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1, 3, 8), new THREE.MeshStandardMaterial({ color: 0xb0885a }));
  m.position.y = 0.85;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

/** Một nhân vật đang hiện trên cảnh. */
/** Từ giai đoạn mấy thì giáp hoặc mặt nạ nứt (đếm từ 0). */
const CRACK: Partial<Record<string, number>> = { 'cu-tram': 1, 'vo-thanh': 2 };
export const crackedAt = (id: string, phase: number) => phase >= (CRACK[id] ?? Infinity);

export class ActorView {
  readonly group = new THREE.Group();
  readonly body: THREE.Object3D;
  readonly tint = makeTint();
  readonly height: number;
  readonly id: string;
  readonly motion: Motion | undefined;
  /** Độ lệch do chuyển động bằng code. */
  readonly pivot = new THREE.Group();
  private rig: Rig | null = null;
  private clips: Map<string, THREE.AnimationClip>;
  private map: Record<string, string>;
  private seq = -1;
  anim: Anim = { name: '', seq: -1, dur: 0 };
  animT = 0;
  time = Math.random() * 10;
  private mirrors: THREE.SkinnedMesh[] = [];
  private cracked = false;
  /** Độ mạnh của từng hình mặt, dùng chung cho mọi lưới của khuôn mặt. */
  private faces: { w: number[]; at: Record<Shape, number> }[] = [];
  private mood = Object.fromEntries(SHAPES.map((s) => [s, 0])) as Record<Shape, number>;
  private look: Look = 'thuong';
  private mouth = 0;
  private blink = -1 - Math.random() * 3;

  constructor(lib: ModelLibrary, id: string) {
    const src = lib.get(id);
    this.id = id;
    this.clips = src.clips;
    this.map = src.entry.clips ?? {};
    this.motion = src.entry.motion;
    this.body = src.skinned ? cloneSkinned(src.root) : src.root.clone();
    const scale = src.entry.height ? src.entry.height / src.height : 1;
    this.height = src.height * scale;
    this.body.scale.multiplyScalar(scale);
    this.body.rotation.y += src.entry.yaw ?? 0;
    this.body.position.y += src.entry.y ?? 0;
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      o.material = Array.isArray(o.material) ? o.material.map((m) => dress(m, this.tint, !src.skinned)) : dress(o.material, this.tint, !src.skinned);
    });
    this.body.traverse((o) => {
      if (o instanceof THREE.Mesh && (o.material as THREE.Material).userData['clear']) o.castShadow = false;
    });
    this.body.traverse((o) => {
      const d = o instanceof THREE.Mesh ? o.morphTargetDictionary : undefined;
      if (d && SHAPES.every((s) => s in d)) this.faces.push({ w: (o as THREE.Mesh).morphTargetInfluences!, at: d as Record<Shape, number> });
    });
    this.showCracks();
    this.pivot.add(this.body);
    this.group.add(this.pivot);
    if (src.clips.size) {
      const find = (n: string) => this.find(n);
      this.rig = FRAMES[id] ? bodyOf(id, this.body, find) : new (HERO.has(id) && this.body.getObjectByName('footL') ? HeroBody : Body)(this.body, find);
    }
  }

  setGhost(on: boolean) {
    this.tint.uGhost.value = on ? 1 : 0;
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshLambertMaterial;
      m.transparent = on || m.userData['clear'] === true;
      m.depthWrite = !m.transparent;
      o.castShadow = !m.transparent;
    });
  }

  /** Sắc mặt muốn có và miệng mở bao nhiêu (0..1). Mặt chuyển dần tới đó. */
  express(look: Look, mouth: number) {
    this.look = look;
    this.mouth = mouth;
  }
  /** Để kiểm thử: sắc mặt đang hiện, và camera cách đầu bao xa, lệch khỏi hướng mặt bao nhiêu độ. */
  faceNow(cam: THREE.Vector3) {
    if (!this.faces.length) return null;
    const head = (this.body.getObjectByName('head') ?? this.group).getWorldPosition(new THREE.Vector3());
    const to = Math.atan2(cam.x - head.x, cam.z - head.z) - this.group.rotation.y;
    return { ...this.mood, far: head.distanceTo(cam), aside: Math.abs(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(to), Math.cos(to)))) };
  }
  /** Mặt của boss lớn đang ở đâu trên màn chơi. */
  bigFace() {
    const f = BIG_FACE[this.id];
    if (!f) return null;
    this.group.updateMatrixWorld(true);
    const from = (f.bone && this.body.getObjectByName(f.bone)) || this.group;
    const p = from.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...f.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.group.rotation.y));
    return { x: p.x, y: p.y, z: p.z, far: f.far, up: f.up };
  }
  private face(dt: number) {
    if (!this.faces.length) return;
    const want = LOOKS[this.look];
    for (const s of SHAPES) this.mood[s] = THREE.MathUtils.damp(this.mood[s], s === 'noi' ? this.mouth : (want[s] ?? 0), s === 'noi' ? 30 : 7, dt);
    // Chớp mắt: khép rồi mở trong 0,2 giây, cách nhau vài giây. Đang trố mắt thì chưa chớp.
    this.blink += dt;
    if (this.blink > BLINK) this.blink = -2.2 - Math.random() * 3;
    if (this.blink > -dt && this.blink < BLINK / 4 && (want.ngac ?? 0) > 0.5) this.blink = -0.5;
    this.mood.nham = this.blink > 0 ? Math.min(1, Math.sin((this.blink / BLINK) * Math.PI) * 1.3) : 0;
    for (const f of this.faces) for (const s of SHAPES) f.w[f.at[s]] = this.mood[s];
  }

  /** Giáp, mặt nạ nứt: hiện khe nứt, giấu những mảnh đã rơi. */
  setCracked(on: boolean) {
    if (on === this.cracked) return;
    this.cracked = on;
    this.showCracks();
  }
  private showCracks() {
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const n = (o.material as THREE.Material).name;
      if (n === 'nc-nut') o.visible = this.cracked;
      if (n === 'nc-lanh') o.visible = !this.cracked;
    });
  }

  private find(name: string): THREE.AnimationClip | undefined {
    const pick = (n: string) => this.clips.get(this.map[n] ?? n);
    const hit = pick(name);
    if (hit) return hit;
    for (const n of FALLBACK[name] ?? []) {
      const c = pick(n);
      if (c) return c;
    }
    return pick('idle') ?? this.clips.values().next().value;
  }

  play(a: Anim) {
    if (a.seq === this.seq && a.name === this.anim.name) return;
    this.seq = a.seq;
    this.anim = a;
    this.animT = 0;
    this.rig?.play(a.name, a.dur, a.name === 'hit' ? 0.05 : 0.13);
  }
  /** Vận tốc bước chân trong thế giới (m/giây), hoặc null khi chân đi theo động tác. */
  stride(go: { gx: number; gz: number } | null) {
    if (!go) return this.rig?.stride(null);
    const c = Math.cos(this.group.rotation.y);
    const n = Math.sin(this.group.rotation.y);
    this.rig?.stride({ x: go.gx * c - go.gz * n, z: go.gx * n + go.gz * c });
  }
  /** Để kiểm thử: chân đang phát động tác gì. */
  get legs() {
    return this.rig?.legs ?? '';
  }

  update(dt: number) {
    this.time += dt;
    this.animT += dt;
    this.tint.uTime.value = this.time;
    this.tint.uFlash.value = Math.max(0, this.tint.uFlash.value - dt * 7);
    this.rig?.update(dt);
    if (this.motion) MOTIONS[this.motion](this, dt);
    this.face(dt);
  }

  flash() {
    this.tint.uFlash.value = 0.75;
  }

  /** Bóng in trên nước: vẽ lại chính bộ xương này qua phép lật quanh mặt nước. */
  mirror(scene: THREE.Object3D, on: boolean, waterY: number) {
    if (on && !this.mirrors.length) {
      this.body.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return;
        const m = new THREE.SkinnedMesh(o.geometry, (o.material as THREE.MeshLambertMaterial).clone());
        const mat = m.material as THREE.MeshLambertMaterial;
        mat.onBeforeCompile = (o.material as THREE.MeshLambertMaterial).onBeforeCompile;
        mat.customProgramCacheKey = (o.material as THREE.MeshLambertMaterial).customProgramCacheKey;
        mat.color.multiplyScalar(0.8);
        m.bindMode = THREE.DetachedBindMode;
        m.bind(o.skeleton, o.bindMatrix);
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        // Bóng dưới nước chung hình phụ với bản thật.
        if (o.morphTargetInfluences) m.morphTargetInfluences = o.morphTargetInfluences;
        this.mirrors.push(m);
      });
    }
    for (const m of this.mirrors) {
      if (on) {
        // Xương đã ở toạ độ thế giới nên chỉ cần lật qua mặt phẳng y = waterY.
        m.matrix.makeScale(1, -1, 1).setPosition(0, waterY * 2, 0);
        if (m.parent !== scene) scene.add(m);
        m.matrixWorldNeedsUpdate = true;
      } else m.removeFromParent();
    }
  }

  dispose() {
    this.group.removeFromParent();
    for (const m of this.mirrors) m.removeFromParent();
    this.rig?.stop();
    this.body.traverse((o) => {
      if (o instanceof THREE.Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
    });
  }
}
