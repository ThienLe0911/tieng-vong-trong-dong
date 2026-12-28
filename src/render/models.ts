import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { Anim } from '../core/world.ts';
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
const HOLD = new Set(['die', 'kneel', 'sit']);

interface Loaded {
  entry: ModelEntry;
  root: THREE.Object3D;
  clips: Map<string, THREE.AnimationClip>;
  height: number;
  skinned: boolean;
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
    g.applyMatrix4(o.matrixWorld);
    const m = new THREE.Mesh(g, o.material);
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
    scene.traverse((o) => (skinned ||= o instanceof THREE.SkinnedMesh));
    const root = skinned ? scene : bake(scene);
    const boxOf = new THREE.Box3().setFromObject(root, true);
    return { entry, root, clips: new Map(clips.map((c) => [c.name, c])), height: Math.max(0.2, boxOf.max.y), skinned };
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
  private mixer: THREE.AnimationMixer | null = null;
  private clips: Map<string, THREE.AnimationClip>;
  private map: Record<string, string>;
  private current: THREE.AnimationAction | null = null;
  private seq = -1;
  anim: Anim = { name: '', seq: -1, dur: 0 };
  animT = 0;
  time = Math.random() * 10;
  private mirrors: THREE.SkinnedMesh[] = [];
  private cracked = false;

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
    this.showCracks();
    this.pivot.add(this.body);
    this.group.add(this.pivot);
    if (src.clips.size) this.mixer = new THREE.AnimationMixer(this.body);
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
    if (!this.mixer) return;
    const clip = this.find(a.name);
    if (!clip) return;
    const act = this.mixer.clipAction(clip);
    const once = a.dur > 0 || HOLD_ONCE.has(a.name);
    act.reset();
    act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    act.clampWhenFinished = true;
    act.timeScale = a.dur > 0 ? THREE.MathUtils.clamp(clip.duration / a.dur, 0.5, 4) : 1;
    if (this.current && this.current !== act) act.crossFadeFrom(this.current, a.name === 'hit' ? 0.05 : 0.13, false);
    act.play();
    this.current = act;
  }

  update(dt: number) {
    this.time += dt;
    this.animT += dt;
    this.tint.uTime.value = this.time;
    this.tint.uFlash.value = Math.max(0, this.tint.uFlash.value - dt * 7);
    if (this.mixer) {
      // Động tác một lần chạy xong thì về đứng thở.
      const c = this.current;
      if (c && c.loop === THREE.LoopOnce && !HOLD.has(this.anim.name) && c.time >= c.getClip().duration - 0.01) {
        const idle = this.find('idle');
        if (idle && idle !== c.getClip()) {
          const act = this.mixer.clipAction(idle).reset();
          act.setLoop(THREE.LoopRepeat, Infinity);
          act.timeScale = 1;
          act.crossFadeFrom(c, 0.2, false).play();
          this.current = act;
        }
      }
      this.mixer.update(dt);
    }
    if (this.motion) MOTIONS[this.motion](this, dt);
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
    this.mixer?.stopAllAction();
    this.body.traverse((o) => {
      if (o instanceof THREE.Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
    });
  }
}
const HOLD_ONCE = new Set(['die']);
