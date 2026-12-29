/** Đo hoạt ảnh quái và boss: chạy luật chơi thật, chép lại chỗ đứng và động tác, rồi phát lên bộ xương như trong game. */
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ATTACKS, beginAttack } from '../../src/core/bosses.ts';
import { BOSSES, STEP, type BossId, type EnemyKind } from '../../src/core/data/balance.ts';
import { noInput } from '../../src/core/input.ts';
import { angleDiff } from '../../src/core/math.ts';
import type { World } from '../../src/core/world.ts';
import type { Player } from './do-dong-tac.ts';
import { ALL, makeWorld } from './helpers.ts';

export type Make = (root: THREE.Object3D, find: (n: string) => THREE.AnimationClip | undefined) => Player;
export interface Frame { t: number; x: number; z: number; yaw: number; slide: boolean; scale: number; anim: { name: string; seq: number; dur: number } }
/** `hits`: lúc luật chơi tính trúng đòn hoặc bắn đạn. */
export interface Take { name: string; frames: Frame[]; hits: { t: number; kind: string }[] }

export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
const LEVEL_OF: Record<BossId, number> = { 'moc-tinh': 1, 'ho-tinh': 2, 'ngu-tinh': 3, 'cu-tram': 4, 'vo-thanh': 5, 'man-cam': 5 };

function film(name: string, w: World, s: number, who: () => Omit<Frame, 't'> | null, before?: (t: number) => void): Take {
  const out: Take = { name, frames: [], hits: [] };
  w.drain();
  for (let t = 0; t < s; t += STEP) {
    before?.(t);
    w.step(noInput());
    for (const e of w.drain()) if (e.type === 'impact' || e.type === 'shoot') out.hits.push({ t: t + STEP, kind: e.kind });
    const f = who();
    if (!f) break;
    out.frames.push({ t: t + STEP, ...f, anim: { ...f.anim } });
  }
  return out;
}

/** Một đòn của boss: đi hoặc đứng 1 giây, ra đòn, rồi 1,2 giây sau đó. */
export function bossTake(id: BossId, attack: string, phase: number, gap = 9): Take {
  const w = makeWorld(LEVEL_OF[id], ALL, 5);
  const n = w.geo.node('boss');
  const b = w.startBoss(id);
  Object.assign(w.player, { x: b.x, z: b.z + gap });
  if (id === 'ngu-tinh') Object.assign(w.player, { x: n.x + 1, z: n.z - 3 });
  w.player.hp = w.player.maxHp = 1e6;
  b.state = 'idle';
  b.phase = phase;
  if (phase) b.hp = b.maxHp * (b.thresholds[phase - 1]! - 0.001);
  const a = ATTACKS[id].find((x) => x.id === attack)!;
  let begun = false;
  return film(`${id} ${attack}${phase ? ` gđ${phase + 1}` : ''}`, w, 1 + a.dur + 1.2, () => ({ x: b.x, z: b.z, yaw: b.yaw, slide: !!b.slide, scale: 1, anim: b.anim }), (t) => {
    if (begun ? b.state === 'idle' : true) b.t = 0;
    if (!begun && t >= 1) {
      begun = true;
      beginAttack(w, b, a);
    }
  });
}
/** Mọi đòn của một boss, mỗi đòn ở giai đoạn sớm nhất. */
export const bossTakes = (id: BossId) => ATTACKS[id].map((a) => bossTake(id, a.id, a.phases[0]!));
/** Boss đuổi theo An đang chạy vòng. */
export function bossWalk(id: BossId, s = 4): Take {
  const w = makeWorld(LEVEL_OF[id], ALL, 5);
  const b = w.startBoss(id);
  w.player.hp = w.player.maxHp = 1e6;
  b.state = 'idle';
  return film(`${id} đi`, w, s, () => ({ x: b.x, z: b.z, yaw: b.yaw, slide: false, scale: 1, anim: b.anim }), (t) => {
    b.t = 0;
    Object.assign(w.player, { x: b.x + Math.sin(0.25 * t) * 14, z: b.z + Math.cos(0.25 * t) * 14 });
  });
}
/** Choáng, chuyển giai đoạn, gục. */
export function bossStory(id: BossId): Take {
  const w = makeWorld(LEVEL_OF[id], ALL, 5);
  const b = w.startBoss(id);
  Object.assign(w.player, { x: b.x, z: b.z + 9 });
  w.player.hp = w.player.maxHp = 1e6;
  b.state = 'idle';
  let step = 0;
  return film(`${id} choáng, chuyển giai đoạn, gục`, w, 9.5, () => ({ x: b.x, z: b.z, yaw: b.yaw, slide: !!b.slide, scale: 1, anim: b.anim }), (t) => {
    if (b.state === 'idle') b.t = 0;
    if (t > 0.6 && step === 0) [b.wantStun, step] = [3, 1];
    if (t > 4.6 && step === 1) [b.wantPhase, step] = [true, 2];
    if (t > 7 && step === 2) {
      step = 3;
      b.state = 'down';
      b.anim = { name: 'die', seq: b.anim.seq + 1, dur: 2 };
    }
  });
}
/** Một con quái từ lúc hiện ra, đuổi, lượn, đánh, trúng đòn, choáng. */
export function enemyTake(kind: EnemyKind, s = 9): Take {
  const w = makeWorld(1, ALL, 5);
  const n = w.geo.node('boss');
  Object.assign(w.player, { x: n.x, z: n.z });
  w.player.hp = w.player.maxHp = 1e6;
  const e = w.spawnEnemy(kind, n.x, n.z - 8);
  e.hp = e.maxHp = 1e6;
  let step = 0;
  let was = '';
  const struck: Take['hits'] = [];
  const out = film(kind, w, s, () => (w.enemies.includes(e) ? { x: e.x, z: e.z, yaw: e.yaw, slide: false, scale: e.spawn > 0 ? Math.max(0.05, 1 - e.spawn / 0.8) : 1, anim: e.anim } : null), (t) => {
    // Hết lấy đà là lúc luật chơi tính trúng.
    if (was === 'windup' && e.state !== 'windup') struck.push({ t, kind: 'danh' });
    was = e.state;
    if (t > s - 2 && step === 0 && kind !== 'nam-cam' && e.state !== 'windup') {
      step = 1;
      e.anim = { name: 'hit', seq: e.anim.seq + 1, dur: 0.3 };
    }
  });
  if (!out.hits.length) out.hits.push(...struck);
  return out;
}

export async function load(file: string) {
  await MeshoptDecoder.ready;
  const b = readFileSync(file);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
}

/** Một con quái hoặc boss trên sân khấu, dời và xoay với độ trễ như `Stage.place`. */
export async function puppet(file: string, make: Make, boss: boolean) {
  const g = await load(file);
  const world = new THREE.Group();
  world.add(g.scene);
  world.updateMatrixWorld(true);
  const names: string[] = [];
  g.scene.traverse((o) => { if (o instanceof THREE.Bone) names.push(o.name); });
  const bone = (n: string) => g.scene.getObjectByName(n)!;
  const meshes: THREE.SkinnedMesh[] = [];
  g.scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) meshes.push(o); });
  const find = (n: string) => g.animations.find((c) => c.name === n) ?? g.animations.find((c) => c.name === 'idle');
  const height = new THREE.Box3().setFromObject(g.scene, true).max.y;
  const stay = names.map((n) => [bone(n), bone(n).position.clone(), bone(n).quaternion.clone()] as const);
  /** Về tư thế lúc dựng model. */
  const still = () => {
    for (const [b, at, turn] of stay) {
      b.position.copy(at);
      b.quaternion.copy(turn);
      b.scale.setScalar(1);
    }
    world.updateMatrixWorld(true);
  };
  const out = { g, world, names, bone, meshes, body: make(g.scene, find), height, find, still };
  let seq = -1;
  let last = '';
  /** Phát lại một cảnh; `each` được gọi sau mỗi khung hình. */
  const roll = (take: Take, each: (f: Frame, i: number) => void, dt = 1 / 60) => {
    let j = 0;
    const end = take.frames[take.frames.length - 1]!.t;
    const n = Math.round(end / dt);
    const first = take.frames[0]!;
    world.position.set(first.x, 0, first.z);
    world.rotation.y = first.yaw;
    seq = -1;
    // Mỗi cảnh một bộ phát mới, như lúc boss vừa vào trận.
    still();
    const body = (out.body = make(g.scene, find));
    for (let i = 1; i <= n; i++) {
      while (j < take.frames.length - 1 && take.frames[j]!.t < i * dt - 1e-6) j++;
      const f = take.frames[j]!;
      const k = 1 - Math.exp(-(f.slide ? 60 : boss ? 22 : 30) * dt);
      world.position.x += (f.x - world.position.x) * k;
      world.position.z += (f.z - world.position.z) * k;
      world.rotation.y += angleDiff(world.rotation.y, f.yaw) * (1 - Math.exp(-20 * dt));
      world.scale.setScalar(f.scale);
      if (f.anim.seq !== seq || f.anim.name !== last) {
        body.play(f.anim.name, f.anim.dur, f.anim.name === 'hit' ? 0.05 : 0.13);
        [seq, last] = [f.anim.seq, f.anim.name];
      }
      world.updateMatrixWorld(true);
      body.update(dt);
      world.updateMatrixWorld(true);
      each({ ...f, t: i * dt }, i);
    }
  };
  return Object.assign(out, { roll });
}
export type Puppet = Awaited<ReturnType<typeof puppet>>;

const V = THREE.Vector3;
/** Các đỉnh theo một nhóm xương, đo trên lưới đã biến dạng. `every`: lấy một trên mấy đỉnh. */
export function points(p: Puppet, bone: RegExp, least = 0.5, every = 1, mat?: RegExp) {
  const list = p.meshes.flatMap((m) => {
    if (mat && !mat.test((m.material as THREE.Material).name)) return [];
    const { skinIndex: B, skinWeight: W, position } = m.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const seen = new Set<string>();
    return Array.from({ length: position!.count }, (_, i) => i).filter((i) => {
      const w = [0, 1, 2, 3].reduce((n, j) => n + (bone.test(m.skeleton.bones[B!.getComponent(i, j)]!.name) ? W!.getComponent(i, j) : 0), 0);
      if (w < least) return false;
      const key = [0, 1, 2].map((c) => position!.getComponent(i, c).toFixed(4)).join();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map((i) => [m, i] as const);
  }).filter((_, i) => i % every === 0);
  return { count: list.length, at: () => list.map(([m, i]) => m.getVertexPosition(i, new V()).applyMatrix4(m.matrixWorld)) };
}

/** Đỉnh thấp nhất của cả lưới. */
export function lowest(p: Puppet, skip?: RegExp) {
  let y = Infinity;
  const v = new V();
  for (const m of p.meshes) {
    if (skip?.test((m.material as THREE.Material).name) || !m.visible) continue;
    for (let i = 0; i < m.geometry.getAttribute('position').count; i++) y = Math.min(y, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y);
  }
  return y;
}

/**
 * Bên trong thân lúc nghỉ, chia ô. Một điểm được đưa về tư thế nghỉ theo từng đoạn thân rồi tra độ sâu.
 * Dùng để đo tay, vũ khí, đuôi cắm vào thân.
 */
export function inside(p: Puppet, bones: readonly string[], cell: number, mat?: RegExp) {
  p.still();
  const parts: { name: string; rest: THREE.Matrix4; back: THREE.Matrix4; walls: Set<number>; box: THREE.Box3; key: (x: number, y: number, z: number) => number }[] = bones.map((name) => {
    const rest = p.bone(name).matrixWorld.clone();
    const walls = new Set<number>();
    const box = new THREE.Box3();
    const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + (Math.floor(z / cell) + 512);
    for (const m of p.meshes) {
      if (mat && !mat.test((m.material as THREE.Material).name)) continue;
      const { skinIndex: B, skinWeight: W } = m.geometry.attributes as Record<string, THREE.BufferAttribute>;
      const own = (i: number) => [0, 1, 2, 3].reduce((n, j) => n + (bones.includes(m.skeleton.bones[B!.getComponent(i, j)]!.name) ? W!.getComponent(i, j) : 0), 0) > 0.6;
      const ix = m.geometry.index!;
      const at = (i: number) => m.getVertexPosition(i, new V()).applyMatrix4(m.matrixWorld);
      for (let k = 0; k < ix.count; k += 3) {
        const t = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)];
        if (!t.every(own)) continue;
        const [a, b, c] = t.map(at) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
        const n = Math.max(1, Math.ceil((2 * Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c))) / cell));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const q = a.clone().addScaledVector(b.clone().sub(a), i / n).addScaledVector(c.clone().sub(a), j / n);
          walls.add(key(q.x, q.y, q.z));
          box.expandByPoint(q);
        }
      }
    }
    return { name, rest, back: new THREE.Matrix4(), walls, box, key };
  });
  const { walls, box, key } = parts[0]!;
  // Loang từ ngoài vào; ô nào không tới được và không phải vỏ thì là bên trong.
  const lo = box.min.clone().subScalar(cell * 2);
  const size = box.max.clone().addScalar(cell * 2).sub(lo).divideScalar(cell).ceil();
  const id = (i: number, j: number, k: number) => (i * size.y + j) * size.z + k;
  const wall = (i: number, j: number, k: number) => walls.has(key(lo.x + (i + 0.5) * cell, lo.y + (j + 0.5) * cell, lo.z + (k + 0.5) * cell));
  const far = new Int16Array(size.x * size.y * size.z).fill(-1);
  const out: [number, number, number][] = [[0, 0, 0]];
  far[0] = 0;
  const near = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
  const ok = (i: number, j: number, k: number) => i >= 0 && j >= 0 && k >= 0 && i < size.x && j < size.y && k < size.z;
  for (let n = 0; n < out.length; n++) {
    const [i, j, k] = out[n]!;
    for (const [x, y, z] of near) {
      const [a, b, c] = [i + x, j + y, k + z];
      if (!ok(a, b, c) || far[id(a, b, c)] !== -1 || wall(a, b, c)) continue;
      far[id(a, b, c)] = 0;
      out.push([a, b, c]);
    }
  }
  // Độ sâu tính từ vỏ vào.
  let edge: [number, number, number][] = [];
  for (let i = 0; i < size.x; i++) for (let j = 0; j < size.y; j++) for (let k = 0; k < size.z; k++) if (far[id(i, j, k)] === -1 && wall(i, j, k)) { far[id(i, j, k)] = 0; edge.push([i, j, k]); }
  let volume = 0;
  for (let d = 1; edge.length; d++) {
    const next: typeof edge = [];
    for (const [i, j, k] of edge) for (const [x, y, z] of near) {
      const [a, b, c] = [i + x, j + y, k + z];
      if (!ok(a, b, c) || far[id(a, b, c)] !== -1) continue;
      far[id(a, b, c)] = d;
      volume++;
      next.push([a, b, c]);
    }
    edge = next;
  }
  const local = new V();
  const deep = (q: THREE.Vector3) => {
    let d = 0;
    for (const s of parts) {
      // Đoạn thân gần điểm này nhất mới tính, vì các đoạn cong so với nhau.
      local.copy(q).applyMatrix4(s.back);
      const [i, j, k] = [Math.floor((local.x - lo.x) / cell), Math.floor((local.y - lo.y) / cell), Math.floor((local.z - lo.z) / cell)];
      const v = ok(i, j, k) ? Math.max(0, far[id(i, j, k)]!) : 0;
      if (v === 0) return 0;
      d = d === 0 ? v : Math.min(d, v);
    }
    return d * cell;
  };
  return {
    volume: volume * cell ** 3,
    /** Gọi mỗi khung hình trước khi tra. */
    pose() { for (const s of parts) s.back.copy(s.rest).multiply(p.bone(s.name).matrixWorld.clone().invert()); },
    deep,
  };
}

/** Khớp nào xoay quá nhanh giữa hai khung hình, và tốc độ xoay đổi gấp nhất ở đâu. */
export function jolts(p: Puppet, loose: RegExp) {
  const angle: Record<string, [number, string]> = {};
  const jerk: Record<string, [number, string]> = {};
  const last = new Map<string, THREE.Quaternion>();
  const rate = new Map<string, THREE.Vector3>();
  const top = (o: typeof angle, n: string, v: number, at: string) => { if (v > (o[n]?.[0] ?? 0)) o[n] = [v, at]; };
  return {
    angle, jerk,
    reset() { last.clear(); rate.clear(); },
    look(at: string) {
      for (const n of p.names) {
        const b = p.bone(n);
        // Phần mềm đo so với hướng mặt: luật chơi xoay cả con thì không tính là giật.
        const q = loose.test(n) ? b.getWorldQuaternion(new THREE.Quaternion()).premultiply(p.world.getWorldQuaternion(new THREE.Quaternion()).invert()) : b.quaternion.clone();
        const was = last.get(n);
        if (was) {
          top(angle, n, was.angleTo(q), at);
          const d = q.clone().multiply(was.clone().invert());
          if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
          const v = new V(d.x, d.y, d.z).multiplyScalar(2);
          const w = rate.get(n);
          if (w) top(jerk, n, w.distanceTo(v), at);
          rate.set(n, v);
        }
        last.set(n, q);
      }
    },
  };
}

/** Bàn chân đang tì đất trôi bao nhiêu mét giữa hai khung hình. Tì đất là đế thấp ngang lúc đứng yên, cộng thêm `flat` mét. */
export function grounded(p: Puppet, feet: readonly RegExp[], flat: number) {
  p.still();
  const sets = feet.map((f) => points(p, f, 0.6, 1));
  const floor = sets.map((s) => Math.min(...s.at().map((q) => q.y)) - p.world.position.y + flat);
  let last: THREE.Vector3[][] | null = null;
  return {
    reset() { last = null; },
    /** Trả về quãng trôi của từng bàn chân, hoặc null nếu chân đó đang ở trên không. */
    look() {
      const now = sets.map((s) => s.at());
      const out = now.map((f, i) => {
        const was = last?.[i];
        if (!was) return null;
        let j = 0;
        f.forEach((q, n) => { if (Math.max(q.y, was[n]!.y) < Math.max(f[j]!.y, was[j]!.y)) j = n; });
        return Math.max(f[j]!.y, was[j]!.y) > floor[i]! ? null : Math.hypot(f[j]!.x - was[j]!.x, f[j]!.z - was[j]!.z);
      });
      last = now;
      return out;
    },
  };
}
/**
 * Cú vung tới đích lúc nào so với lúc luật chơi tính trúng (giây, âm là sớm hơn).
 * Tới đích là lúc điểm chạm, sau quãng bay nhanh nhất, chậm lại còn dưới `rest` phần tốc độ đó.
 */
export function landing(path: { t: number; p: THREE.Vector3 }[], hit: number, before: number, after: number, rest = 0.35) {
  const v = path.slice(1).map((b, i) => ({ t: (path[i]!.t + b.t) / 2 - hit, v: path[i]!.p.distanceTo(b.p) / (b.t - path[i]!.t) }));
  const near = v.map((q, i) => ({ ...q, i })).filter((q) => q.t > -before && q.t < after);
  const top = near.reduce((a, b) => (b.v > a.v ? b : a), { t: NaN, v: 0, i: 0 });
  const stop = v.slice(top.i).find((q) => q.v < top.v * rest);
  return { speed: top.v, off: stop?.t ?? Infinity };
}

/**
 * Nửa trên ống chân có nằm trong lòng váy không: từ trục ống chân nhìn ngang ra 12 hướng, đếm số hướng không gặp vải.
 * Trả về số hướng hở nhiều nhất trong các chỗ đo.
 */
export function bare(p: Puppet, cloth: RegExp) {
  const list = p.meshes.filter((m) => cloth.test((m.material as THREE.Material).name)).map((m) => ({ m, ix: m.geometry.index!, at: Array.from({ length: m.geometry.attributes['position']!.count }, () => new V()) }));
  const legs = (['L', 'R'] as const).map((s) => [p.bone(`shin${s}`), p.bone(`foot${s}`)] as const);
  const ray = new THREE.Ray();
  const hit = new V();
  return () => {
    for (const c of list) c.at.forEach((v, i) => c.m.getVertexPosition(i, v).applyMatrix4(c.m.matrixWorld));
    let worst = 0;
    for (const [knee, foot] of legs) for (const f of [0.1, 0.3, 0.5]) {
      ray.origin.copy(knee.getWorldPosition(new V())).lerp(foot.getWorldPosition(new V()), f);
      const { y } = ray.origin;
      const near = list.flatMap(({ ix, at }) => {
        const out: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
        for (let k = 0; k < ix.count; k += 3) {
          const [a, b, c] = [at[ix.getX(k)]!, at[ix.getX(k + 1)]!, at[ix.getX(k + 2)]!];
          if (Math.min(a.y, b.y, c.y) <= y && Math.max(a.y, b.y, c.y) >= y) out.push([a, b, c]);
        }
        return out;
      });
      let open = 0;
      for (let i = 0; i < 12; i++) {
        ray.direction.set(Math.sin((i / 6) * Math.PI), 0, Math.cos((i / 6) * Math.PI));
        if (!near.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit))) open++;
      }
      worst = Math.max(worst, open);
    }
    return worst;
  };
}

/**
 * Khớp có hở ra không. Đi dọc trục xương từ khớp cha tới khớp con; chỗ nào lúc nghỉ được vỏ bọc kín thì lúc cử động cũng phải kín.
 * Khớp được một tấm lưới liền bọc qua thì không thể rời, nên không đo; chỉ đo chỗ hai khối rời úp lên nhau.
 * Mỗi chỗ nhìn ra 26 hướng, chỉ tính vỏ ở gần (1,6 lần chỗ xa nhất lúc nghỉ, ít nhất 8% chiều cao). Trả về phần hướng hở thêm so với lúc nghỉ, chỗ tệ nhất.
 */
export function gaps(p: Pick<Puppet, 'meshes' | 'bone' | 'names' | 'still' | 'height'>, skip: RegExp) {
  p.still();
  const dirs: THREE.Vector3[] = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new V(x + 0.013, y + 0.007, z + 0.019).normalize());
  const list = p.meshes.map((m) => {
    const n = m.geometry.attributes['position']!.count;
    const ix = m.geometry.index!;
    // Mảnh lưới liền: các đỉnh trùng chỗ và chung tam giác thuộc cùng một mảnh.
    const head = Array.from({ length: n }, (_, i) => i);
    const top = (i: number): number => { while (head[i] !== i) i = head[i] = head[head[i]!]!; return i; };
    const same = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      const key = [0, 1, 2].map((c) => m.geometry.attributes['position']!.getComponent(i, c).toFixed(3)).join();
      if (same.has(key)) head[top(i)] = top(same.get(key)!);
      else same.set(key, i);
    }
    for (let k = 0; k < ix.count; k += 3) for (const j of [1, 2]) head[top(ix.getX(k + j))] = top(ix.getX(k));
    const { skinIndex: B, skinWeight: W } = m.geometry.attributes as Record<string, THREE.BufferAttribute>;
    /** Mảnh này đi theo những xương nào. */
    const held = new Map<number, Set<string>>();
    for (let i = 0; i < n; i++) for (const j of [0, 1, 2, 3]) if (W!.getComponent(i, j) > 0.5) {
      const t = top(i);
      if (!held.has(t)) held.set(t, new Set());
      held.get(t)!.add(m.skeleton.bones[B!.getComponent(i, j)]!.name);
    }
    const tri = Uint32Array.from({ length: ix.count }, (_, k) => ix.getX(k));
    return { m, tri, of: (k: number) => held.get(top(tri[k]!)), at: new Float64Array(n * 3), box: new Float64Array(tri.length * 2) };
  });
  const v = new V();
  /** Chép lưới đang hiện ra mảng số, kèm hộp bao của từng tam giác. */
  const pose = () => {
    for (const { m, tri, at, box } of list) {
      for (let i = 0; i < at.length; i += 3) m.getVertexPosition(i / 3, v).applyMatrix4(m.matrixWorld).toArray(at, i);
      for (let k = 0; k < tri.length; k += 3) for (let c = 0; c < 3; c++) {
        const [x, y, z] = [at[tri[k]! * 3 + c]!, at[tri[k + 1]! * 3 + c]!, at[tri[k + 2]! * 3 + c]!];
        box[k * 2 + c] = Math.min(x, y, z);
        box[k * 2 + c + 3] = Math.max(x, y, z);
      }
    }
  };
  /** Khoảng cách tới vỏ gần nhất ở từng hướng, không xa quá `far`. Phép cắt tia với tam giác theo Möller và Trumbore. */
  const look = (o: THREE.Vector3, far: number, who?: (Set<string> | undefined)[]) => {
    const out = dirs.map(() => Infinity);
    const { x: ox, y: oy, z: oz } = o;
    for (const { tri, of, at, box } of list) for (let k = 0; k < tri.length; k += 3) {
      const b = k * 2;
      if (box[b]! > ox + far || box[b + 3]! < ox - far || box[b + 1]! > oy + far || box[b + 4]! < oy - far || box[b + 2]! > oz + far || box[b + 5]! < oz - far) continue;
      const [p0, p1, p2] = [tri[k]! * 3, tri[k + 1]! * 3, tri[k + 2]! * 3];
      const ax = at[p0]!, ay = at[p0 + 1]!, az = at[p0 + 2]!;
      const e1x = at[p1]! - ax, e1y = at[p1 + 1]! - ay, e1z = at[p1 + 2]! - az;
      const e2x = at[p2]! - ax, e2y = at[p2 + 1]! - ay, e2z = at[p2 + 2]! - az;
      const tx = ox - ax, ty = oy - ay, tz = oz - az;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const near = e2x * qx + e2y * qy + e2z * qz;
      for (let i = 0; i < dirs.length; i++) {
        const d = dirs[i]!;
        const hx = d.y * e2z - d.z * e2y, hy = d.z * e2x - d.x * e2z, hz = d.x * e2y - d.y * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz;
        if (Math.abs(det) < 1e-14) continue;
        const u = (tx * hx + ty * hy + tz * hz) / det;
        if (u < 0 || u > 1) continue;
        const w = (d.x * qx + d.y * qy + d.z * qz) / det;
        const t = near / det;
        if (w < 0 || u + w > 1 || t < 0 || t >= out[i]!) continue;
        out[i] = t;
        if (who) who[i] = of(k);
      }
    }
    return out;
  };
  pose();
  const spots = p.names.flatMap((n) => {
    const b = p.bone(n);
    const up = b.parent!;
    if (skip.test(n) || skip.test(up.name) || !p.names.includes(up.name) || b.position.length() < 0.01 * p.height) return [];
    return [0.25, 0.5, 0.75, 1].flatMap((t) => {
      const at = () => b.position.clone().multiplyScalar(t).applyMatrix4(up.matrixWorld);
      const who: (Set<string> | undefined)[] = [];
      const rest = look(at(), p.height * 0.3, who);
      const miss = rest.filter((d) => d === Infinity).length;
      if (miss > 2 || who.filter((h) => h?.has(n) && h.has(up.name)).length > dirs.length / 2) return [];
      return [{ name: `${up.name}-${n} ${t}`, at, miss, far: Math.max(0.08 * p.height, 1.6 * Math.max(...rest.filter((d) => d < Infinity))) }];
    });
  });
  return {
    count: spots.length,
    names: spots.map((s) => s.name),
    worst() {
      pose();
      let worst = [0, ''] as [number, string];
      for (const s of spots) {
        const open = (look(s.at(), s.far).filter((d) => d > s.far).length - s.miss) / dirs.length;
        if (open > worst[0]) worst = [open, s.name];
      }
      return worst;
    },
  };
}
