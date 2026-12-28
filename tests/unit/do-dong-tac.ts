import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COMBO, PLAYER } from '../../src/core/data/balance.ts';

export const DT = 1 / 60;
const V = THREE.Vector3;
/** Thứ phát động tác cho một bộ xương, bản cũ hay bản mới đều đo được. */
export interface Player {
  play(name: string, dur: number, fade: number): void;
  stride(go: { x: number; z: number } | null): void;
  update(dt: number): void;
  readonly legs: string;
}
export type Make = (root: THREE.Object3D, find: (n: string) => THREE.AnimationClip | undefined) => Player;

/** Điểm dưới đế giày, từ gót tới mũi, so với cổ chân ở tư thế nghỉ (mét). */
const SOLE = [-0.055, 0, 0.05, 0.1, 0.135];
/** Tâm đầu dùi so với cổ tay phải. */
const HEAD = new V(0, -0.068, 0.98);

export async function rig(file: string, make: Make) {
  await MeshoptDecoder.ready;
  const b = readFileSync(file);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
  // Như trong game: nhân vật nằm trong một nhóm được dời và xoay trên mặt đất.
  const world = new THREE.Group();
  world.add(g.scene);
  world.updateMatrixWorld(true);
  const names: string[] = [];
  g.scene.traverse((o) => { if (o instanceof THREE.Bone) names.push(o.name); });
  const bone = (n: string) => g.scene.getObjectByName(n)!;
  const ankle = { L: names.includes('footL') ? 'footL' : 'shinL', R: names.includes('footR') ? 'footR' : 'shinR' };
  const rest = new Map(names.map((n) => [n, bone(n).matrixWorld.clone().invert()]));
  const sole = (['L', 'R'] as const).map((s) => SOLE.map((z) => new V(s === 'L' ? 0.1 : -0.1, 0, z).applyMatrix4(rest.get(ankle[s])!)));
  const body = make(g.scene, (n) => g.animations.find((c) => c.name === n));
  const feet = () => (['L', 'R'] as const).map((s, i) => sole[i]!.map((p) => p.clone().applyMatrix4(bone(ankle[s]).matrixWorld)));
  /** Hướng đi `deg` so với hướng mặt (0 tiến, 90 sang trái), nhanh bằng `k` lần tốc độ chạy. */
  const go = { x: 0, z: 0 };
  const goal = new V();
  const head = (deg: number, k = 1) => {
    const a = THREE.MathUtils.degToRad(deg);
    go.x = Math.sin(a) * PLAYER.speed * k;
    go.z = Math.cos(a) * PLAYER.speed * k;
    body.stride({ x: go.x, z: go.z });
  };
  /** Chạy tiếp `s` giây, dời nhân vật đúng tốc độ như trong game. */
  const run = (s: number, each?: (t: number) => void, dt = DT) => {
    for (let i = 1; i <= Math.round(s / dt); i++) {
      const c = Math.cos(world.rotation.y);
      const n = Math.sin(world.rotation.y);
      goal.x += (go.x * c + go.z * n) * dt;
      goal.z += (go.z * c - go.x * n) * dt;
      // Hình đi theo chỗ đứng của luật chơi với độ trễ như `Stage.place`.
      world.position.lerp(goal, 1 - Math.exp(-30 * dt));
      world.updateMatrixWorld(true);
      body.update(dt);
      world.updateMatrixWorld(true);
      each?.(i * dt);
    }
  };
  /** Nhảy thẳng tới chỗ khác, như lúc hồi sinh. */
  const warp = (x: number, z: number) => { goal.set(x, 0, z); world.position.set(x, 0, z); };
  const mallet = () => world.worldToLocal(bone('handR').localToWorld(HEAD.clone()));
  return { g, world, names, bone, body, feet, head, run, warp, mallet, rest };
}
export type Rig = Awaited<ReturnType<typeof rig>>;

/** Chân đang chạm đất trôi bao nhiêu phần quãng đường đi. 0 là bám đất, 1 là trôi theo người. */
export function slip(r: Rig, deg: number, k: number, anim: 'run' | 'swing' = 'run') {
  r.head(deg, k);
  let slid = 0;
  let touch = 0;
  let last: THREE.Vector3[][] | null = null;
  const look = () => {
    const now = r.feet();
    if (last) now.forEach((f, i) => {
      const was = last![i]!;
      // Điểm thấp nhất của đế là chỗ đang tì xuống.
      const j = f.reduce((m, p, n) => (Math.max(p.y, was[n]!.y) < Math.max(f[m]!.y, was[m]!.y) ? n : m), 0);
      if (f[j]!.y > 0.012 || was[j]!.y > 0.012) return;
      touch++;
      slid += Math.hypot(f[j]!.x - was[j]!.x, f[j]!.z - was[j]!.z);
    });
    last = now.map((f) => f.map((p) => p.clone()));
  };
  if (anim === 'run') {
    r.body.play('run', 0, 0.13);
    r.run(0.6);
    r.run(3, look);
  } else for (let i = 0; i < 9; i++) {
    const h = COMBO.hits[i % 3]!;
    r.head(deg, h.move);
    r.body.play(`atk${(i % 3) + 1}`, h.dur, 0.13);
    r.run(h.dur, i > 1 ? look : undefined);
  }
  const v = PLAYER.speed * k * DT;
  return { slip: touch ? slid / touch / v : NaN, touch };
}

export const LOOSE = /^(sash|band|hair|nape|lock)/;
/** Góc đổi lớn nhất giữa hai khung hình của từng xương, tách pha vung khỏi phần còn lại. */
export function jumps(r: Rig) {
  const calm: Record<string, [number, string]> = {};
  const swing: Record<string, [number, string]> = {};
  const last = new Map<string, THREE.Quaternion>();
  let at = '';
  const step = (s: number, hit = -1) => r.run(s, (t) => {
    for (const n of r.names) {
      // Tóc, khăn: xét hướng trong thế giới, vì đốt giữ hướng thì góc so với xương cha vẫn đổi.
      const q = LOOSE.test(n) ? r.bone(n).getWorldQuaternion(new THREE.Quaternion()) : r.bone(n).quaternion;
      const p = last.get(n);
      const out = hit > 0 && t > hit - 0.09 && t < hit + 0.09 ? swing : calm;
      if (p && p.angleTo(q) > (out[n]?.[0] ?? 0)) out[n] = [p.angleTo(q), `${at} ${t.toFixed(2)}`];
      last.set(n, q.clone());
    }
  });
  const act = (n: string, dur: number, s = dur, hit = -1) => {
    at = n;
    r.body.play(n, dur, n === 'hit' ? 0.05 : 0.13);
    step(s, hit);
  };
  const atk = (i: number, s = COMBO.hits[i]!.dur) => act(`atk${i + 1}`, COMBO.hits[i]!.dur, s, COMBO.hits[i]!.at);
  const still = () => { r.head(0, 0); act('idle', 0, 0.5); };
  still();
  for (const deg of [0, 90, 180, -90, 45, -135]) {
    r.head(0, 1);
    act('run', 0, 0.7);
    for (let i = 0; i < 3; i++) { r.head(deg, COMBO.hits[i]!.move); atk(i); }
    r.head(deg, 0.7);
    atk(0, 0.2);
    r.head(0, 1);
    act('run', 0, 0.25);
    still();
    for (let i = 0; i < 3; i++) atk(i);
    still();
  }
  r.head(0, 1);
  act('run', 0, 0.43);
  r.head(0, 0);
  act('dodge', 0.38);
  r.head(0, 1);
  act('run', 0, 0.37);
  r.head(0, 0);
  act('q', 0.58, 0.58, 0.3);
  still();
  act('e', 0.55, 0.55, 0.26);
  act('r', 0.28);
  still();
  act('f', 0.55);
  act('hit', 0.26);
  still();
  return { calm, swing };
}

/** Đầu dùi ở đâu so với người lúc luật chơi tính trúng đòn, và quét qua những góc nào quanh lúc đó. */
export function strike(r: Rig, i: number, deg: number | null) {
  r.head(0, 0);
  r.body.play('idle', 0, 0.13);
  r.run(0.6);
  let out = { at: new V(), from: 0, to: 0 };
  for (let n = 0; n <= i; n++) {
    const h = COMBO.hits[n]!;
    r.head(deg ?? 0, deg === null ? 0 : h.move);
    r.body.play(`atk${n + 1}`, h.dur, 0.13);
    const path: [number, THREE.Vector3][] = [];
    r.run(h.dur, (t) => path.push([t, r.mallet()]));
    const near = path.filter(([t]) => Math.abs(t - h.at) < 0.035).map(([, p]) => Math.atan2(p.x, p.z));
    out = { at: path.reduce((a, b) => (Math.abs(b[0] - h.at) < Math.abs(a[0] - h.at) ? b : a))[1], from: Math.min(...near), to: Math.max(...near) };
  }
  return out;
}

/** Bàn tay và cẳng tay cắm vào thân sâu bao nhiêu (mét, 0 là không chạm), tính với ba khối bầu dục ở ngực, bụng, hông. */
export function buried(r: Rig) {
  const TORSO: [string, number, number, number, number, number][] = [['chest', 0.06, 0.15, 0.17, 0.1, 0], ['spine', 0.1, 0.13, 0.16, 0.095, 0.01], ['hips', 0, 0.14, 0.14, 0.11, 0.01]];
  let deep = 0;
  for (const s of ['L', 'R']) {
    const points = [r.bone(`hand${s}`).localToWorld(new V(0, -0.06, 0)), r.bone(`hand${s}`).localToWorld(new V()), r.bone(`fore${s}`).localToWorld(new V(0, -0.12, 0))];
    for (const p of points) for (const [bone, y, a, b, c, z] of TORSO) {
      const q = r.bone(bone).worldToLocal(p.clone());
      const d = Math.hypot(q.x / a, (q.y - y) / b, (q.z - z) / c);
      if (d < 1) deep = Math.max(deep, (1 - d) * c);
    }
  }
  return deep;
}

/**
 * Đo trên lưới đã biến dạng: đùi và gối nhô ra trước mặt vải tạp dề bao nhiêu (mét), ở mấy chỗ.
 * Từ mỗi đỉnh và tâm tam giác ở mặt trước đùi, nhìn ra ngoài theo hướng trước của đùi: phải gặp vải.
 * Không gặp mà vải lại nằm ngay phía sau là lòi ra. Gọi lúc bộ xương còn ở tư thế nghỉ, rồi gọi hàm trả về ở từng khung hình.
 */
export function apron(r: Rig) {
  r.world.updateMatrixWorld(true);
  type Tri = [number, number, number];
  const cloth: { mesh: THREE.SkinnedMesh; tri: Tri }[] = [];
  const skin: { mesh: THREE.SkinnedMesh; of: number[]; leg: THREE.Object3D }[] = [];
  const at = (m: THREE.SkinnedMesh, i: number) => m.getVertexPosition(i, new V()).applyMatrix4(m.matrixWorld);
  r.g.scene.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const mat = (o.material as THREE.Material).name;
    if (mat !== 'nc-da-thuoc' && mat !== 'nc-vai') return;
    const { skinIndex, skinWeight } = o.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const weight = (i: number, bone: RegExp) => [0, 1, 2, 3].reduce((n, k) => n + (bone.test(o.skeleton.bones[skinIndex!.getComponent(i, k)]!.name) ? skinWeight!.getComponent(i, k) : 0), 0);
    /** Đỉnh ở mặt trước đùi hoặc gối, trong vùng vải che lúc đứng. */
    const front = (i: number, s: string) => {
      const q = at(o, i);
      return weight(i, new RegExp(`^(leg|shin)${s}$`)) > 0.9 && q.y > 0.46 && q.y < 0.84 && q.z > 0.03 && Math.abs(q.x) < 0.16;
    };
    const idx = o.geometry.index!;
    const seen = new Set<number>();
    for (let k = 0; k < idx.count; k += 3) {
      const tri: Tri = [idx.getX(k), idx.getX(k + 1), idx.getX(k + 2)];
      if (mat === 'nc-da-thuoc') {
        if (tri.some((i) => weight(i, /^apron/) > 0.05)) cloth.push({ mesh: o, tri });
        continue;
      }
      for (const s of ['L', 'R']) {
        const on = tri.filter((i) => front(i, s));
        const leg = r.bone(`leg${s}`);
        if (on.length === 3) skin.push({ mesh: o, of: tri, leg });
        for (const i of on) if (!seen.has(i)) {
          seen.add(i);
          skin.push({ mesh: o, of: [i], leg });
        }
      }
    }
  });
  if (!cloth.length || !skin.length) throw new Error('không thấy tạp dề hoặc đùi');
  return () => {
    const tris = cloth.map((c) => c.tri.map((i) => at(c.mesh, i)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]);
    const ray = new THREE.Ray();
    const hit = new V();
    const near = () => tris.reduce((d, t) => (ray.intersectTriangle(t[0], t[1], t[2], false, hit) ? Math.min(d, hit.distanceTo(ray.origin)) : d), Infinity);
    let deep = 0;
    let count = 0;
    for (const { mesh, of, leg } of skin) {
      ray.origin.set(0, 0, 0);
      for (const i of of) ray.origin.addScaledVector(at(mesh, i), 1 / of.length);
      ray.direction.set(0, 0, 1).transformDirection(leg.matrixWorld);
      if (near() < 0.5) continue;
      ray.direction.negate();
      const back = near();
      if (back > 0.3) continue;
      count++;
      deep = Math.max(deep, back);
    }
    return { deep, count };
  };
}
