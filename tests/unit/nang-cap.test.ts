import { readFileSync, readdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { measure, type Measure } from './do-hinh.ts';
import { BOSSES, ENEMIES } from '../../src/core/data/balance.ts';
import { ActorView, crackedAt, type ModelLibrary } from '../../src/render/models.ts';

const DIR = 'public/models/';
/** Số đo của bản trước nâng cấp, lấy từ file GLB ở commit gộp PR đầu tiên. */
const goc = JSON.parse(readFileSync('tests/unit/nang-cap-goc.json', 'utf8')) as {
  /** Hình đã duyệt trước khi có biểu cảm, lúc mặt bình thường. */
  thuong: Record<string, Measure>;
  before: Record<string, { height: number; tris: number; clips: Record<string, { dur: number; bones: Record<string, number[]> }> }>;
};
type Id = string;
const LIMIT: Record<Id, number> = {
  an: 10_000, 'moc-tinh': 14_000,
  'ho-tinh': 14_000, 'cu-tram': 14_000, 'ngu-tinh': 14_000, 'vo-thanh': 14_000, 'man-cam': 14_000,
  tram: 10_000, ngan: 10_000, dom: 5_000,
  'ma-re': 5_000, 'nam-cam': 5_000, 'bong-cao': 5_000, 'linh-vo-oc': 5_000, 'tuong-dat': 5_000,
  'hang-xom': 6_000, 'lang-nu': 6_000, 'lang-nam': 6_000, 'lang-ba': 6_000, 'hinh-nom': 2_000,
};
const MATERIALS: Record<Id, string[]> = {
  an: ['vai', 'da', 'da-thuoc', 'dong', 'toc', 'go'],
  'moc-tinh': ['vo-cay', 'dong', 'la', 'reu'],
  'ho-tinh': ['vai', 'long', 'dong', 'toc', 'lua'],
  'cu-tram': ['dong', 'da', 'toc', 'vai', 'go', 'lanh', 'nut'],
  'ngu-tinh': ['da-tang', 'da', 'dong', 'reu'],
  'vo-thanh': ['voan', 'dong', 'da', 'toc', 'lanh', 'nut'],
  'man-cam': ['suong', 'vai'],
  tram: ['vai', 'da', 'da-thuoc', 'dong', 'toc'],
  ngan: ['voan', 'da', 'vai', 'dong', 'da-thuoc', 'toc'],
  dom: ['dong'],
  'ma-re': ['go', 'reu'],
  'nam-cam': ['nam', 'reu'],
  'bong-cao': ['long', 'lua'],
  'linh-vo-oc': ['da-tang', 'vo-so', 'reu', 'go', 'da'],
  'tuong-dat': ['dat-nung'],
  'hang-xom': ['da', 'vai', 'da-thuoc', 'go', 'toc', 'rom'],
  'lang-nu': ['vai', 'da', 'da-thuoc', 'rom', 'la', 'toc'],
  'lang-ba': ['vai', 'da', 'da-thuoc', 'toc'],
  'lang-nam': ['da', 'vai', 'dong', 'vo-so', 'toc', 'la'],
  'hinh-nom': ['go', 'rom', 'da-thuoc', 'vai'],
};
const ALL = Object.keys(LIMIT);
/** CHG-09 viết lại động tác của mọi boss và quái: giữ tên, thời lượng, chiều cao; chuyển động đo ở `hoat-anh-quai.test.ts`. */
const REMADE: ReadonlySet<string> = new Set([...Object.keys(BOSSES), ...Object.keys(ENEMIES).filter((k) => k !== 'hinh-nom')]);
/** Ba con trước đây là một khối cứng, chưa có động tác nào. */
const ADDED = new Set(['ngu-tinh', 'man-cam', 'nam-cam']);
/** CHG-08 viết lại động tác của An, trừ các động tác cốt truyện. */
const kept = (id: Id, clip: string) => !REMADE.has(id) && (id !== 'an' || ['die', 'sit', 'kneel', 'work'].includes(clip));
/** Trước CHG-03, người dân thứ ba dùng chung file với `lang-nu`, nên lấy mốc của file đó. */
const before = (id: Id) => goc.before[id === 'lang-ba' ? 'lang-nu' : id]!;

async function doc(id: string) {
  await MeshoptDecoder.ready;
  return (await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(`${DIR}${id}.glb`)).getRoot();
}
async function scene(id: string) {
  await MeshoptDecoder.ready;
  const buf = readFileSync(`${DIR}${id}.glb`);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, '');
}

describe('Nâng cấp hình nhân vật', () => {
  for (const id of ALL) {
    it(`[HA-11] ${id}: trong trần tam giác và dung lượng, chi tiết gấp ít nhất ba lần bản cũ`, async () => {
      const prims = (await doc(id)).listMeshes().flatMap((m) => m.listPrimitives());
      const tris = prims.reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3, 0);
      expect(tris).toBeLessThanOrEqual(LIMIT[id]!);
      expect(tris).toBeGreaterThan(before(id).tris * 3);
      expect(statSync(`${DIR}${id}.glb`).size).toBeLessThan(600 * 1024);
    });
    it(`[HA-11] ${id}: không có số hỏng, pháp tuyến dài 1, trọng số xương cộng lại bằng 1`, async () => {
      for (const p of (await doc(id)).listMeshes().flatMap((m) => m.listPrimitives())) {
        const name = p.getMaterial()!.getName();
        for (const s of p.listSemantics()) {
          const a = p.getAttribute(s)!;
          const v: number[] = [];
          let bad = 0;
          for (let i = 0; i < a.getCount(); i++) {
            a.getElement(i, v);
            if (!v.every(Number.isFinite)) bad++;
            if (s === 'NORMAL' && Math.abs(Math.hypot(...v) - 1) > 0.05) bad++;
            if (s === 'WEIGHTS_0' && Math.abs(v.reduce((x, y) => x + y, 0) - 1) > 0.02) bad++;
          }
          expect(bad, `${name} ${s}`).toBe(0);
        }
      }
    });
    it(`[HA-12] ${id}: giữ nguyên động tác, chuyển động xương và chiều cao`, async () => {
      const g = await scene(id);
      const old = before(id);
      g.scene.updateMatrixWorld(true);
      expect(Math.abs(new THREE.Box3().setFromObject(g.scene, true).max.y / old.height - 1)).toBeLessThan(0.02);
      if (ADDED.has(id)) expect(Object.keys(old.clips)).toEqual([]);
      else expect(g.animations.map((c) => c.name).sort()).toEqual(Object.keys(old.clips).sort());
      for (const c of g.animations) {
        const was = old.clips[c.name];
        if (!was) continue;
        expect(c.duration, c.name).toBeCloseTo(was.dur, 2);
        if (!kept(id, c.name)) continue;
        const m = new THREE.AnimationMixer(g.scene);
        m.clipAction(c).play();
        m.setTime(c.duration * 0.45);
        g.scene.updateMatrixWorld(true);
        const at = (b: string) => g.scene.getObjectByName(b)!.getWorldPosition(new THREE.Vector3());
        for (const [b, old] of Object.entries(was.bones)) {
          const d = at(b).distanceTo(new THREE.Vector3(...(old as [number, number, number])));
          expect(d, `${c.name} ${b}`).toBeLessThan(0.01);
        }
        m.stopAllAction();
      }
    });
    it(`[HA-14] ${id}: mỗi chất liệu một vật liệu riêng`, async () => {
      const names = (await doc(id)).listMaterials().map((m) => m.getName());
      for (const m of MATERIALS[id]!) expect(names).toContain(`nc-${m}`);
    });
  }
  it('[HA-11] cả thư mục model nhẹ hơn 6 MB và không sót file nào ngoài bảng trần', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.glb'));
    expect(files.map((f) => f.slice(0, -4)).sort()).toEqual([...ALL].sort());
    expect(readdirSync(DIR).reduce((n, f) => n + statSync(DIR + f).size, 0)).toBeLessThan(6 * 1024 * 1024);
  });
  it.each(['an', 'moc-tinh', 'ngu-tinh'])('[HA-13] %s lúc mặt bình thường giữ nguyên hình đã duyệt', async (id) => {
    const now = measure(await doc(id));
    const old = goc.thuong[id]!;
    expect(Object.keys(now).sort()).toEqual(Object.keys(old).sort());
    for (const [m, was] of Object.entries(old)) {
      // Lửa trong họng Mộc Tinh: 14 tam giác, lúc ngậm miệng gần như không có diện tích.
      expect(now[m]!.tris - was.tris, m).toBe(id === 'moc-tinh' && m === 'nc-vo-cay' ? 14 : 0);
      expect(Math.abs(now[m]!.area / was.area - 1), `${m} diện tích`).toBeLessThan(0.003);
      now[m]!.center.forEach((v, i) => expect(Math.abs(v - was.center[i]!), `${m} tâm`).toBeLessThan(0.001));
    }
  });

  it('[HA-15] giáp Cụ Trầm, mặt nạ Vô Thanh có mảnh lành và khe nứt tách riêng, nhân vật khác không có', async () => {
    for (const id of ALL) {
      const names = (await doc(id)).listMaterials().map((m) => m.getName());
      const want = id === 'cu-tram' || id === 'vo-thanh';
      expect(names.includes('nc-lanh'), `${id} lanh`).toBe(want);
      expect(names.includes('nc-nut'), `${id} nut`).toBe(want);
    }
  });
  it.each([['cu-tram', 1], ['vo-thanh', 2]] as const)('[HA-15] %s chỉ lộ vết nứt từ đúng giai đoạn', async (id, from) => {
    const g = await scene(id);
    const lib = { get: () => ({ root: g.scene, skinned: true, clips: new Map(), height: 1, entry: { file: `${id}.glb`, source: 'code' } }) } as unknown as ModelLibrary;
    const view = new ActorView(lib, id);
    const seen = () => {
      const out: Record<string, boolean> = {};
      view.body.traverse((o) => { if (o instanceof THREE.Mesh) out[(o.material as THREE.Material).name] = o.visible; });
      return [out['nc-lanh'], out['nc-nut']];
    };
    expect(seen(), 'lúc mới dựng').toEqual([true, false]);
    for (const phase of [0, 1, 2, 0]) {
      view.setCracked(crackedAt(id, phase));
      expect(seen(), `giai đoạn ${phase + 1}`).toEqual(phase >= from ? [false, true] : [true, false]);
    }
    expect(crackedAt('an', 9)).toBe(false);
  });

  // Bóng dáng: bề ngang và bề sâu ở 24 lát theo chiều cao, tính bằng mét.
  const shape = async (id: string) => {
    const g = await scene(id);
    g.scene.updateMatrixWorld(true);
    const bands = Array.from({ length: 24 }, () => new THREE.Box3());
    const v = new THREE.Vector3();
    g.scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      for (let i = 0; i < m.geometry.getAttribute('position').count; i++) {
        m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
        bands[Math.min(23, Math.max(0, Math.floor(v.y / 0.12)))]!.expandByPoint(v);
      }
    });
    return bands.flatMap((b) => (b.isEmpty() ? [0, 0] : [b.max.x - b.min.x, b.max.z - b.min.z]));
  };
  const apart = (a: number[], b: number[]) => a.reduce((n, x, i) => n + Math.abs(x - b[i]!), 0) / a.length;
  for (const [what, ids, min] of [['dân làng', ['hang-xom', 'lang-nu', 'lang-nam'], 0.04], ['quái', ['ma-re', 'nam-cam', 'bong-cao', 'linh-vo-oc', 'tuong-dat'], 0.12]] as const) it(`[HA-16] ${what}: bóng dáng từng cặp khác nhau rõ`, async () => {
    const s = await Promise.all(ids.map(shape));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { expect(apart(s[i]!, s[j]!), `${ids[i]} và ${ids[j]}`).toBeGreaterThan(min); }
  });
  it('[HA-16] bà cụ cùng khổ người với chị hàng rau nhưng không phải bản đổi màu: khuôn mặt, tóc và đồ mang theo khác', async () => {
    const count = async (id: string) => {
      const n: Record<string, number> = {};
      for (const p of (await doc(id)).listMeshes().flatMap((m) => m.listPrimitives())) n[p.getMaterial()!.getName()] = (n[p.getMaterial()!.getName()] ?? 0) + p.getAttribute('POSITION')!.getCount();
      return n;
    };
    const [nu, ba] = [await count('lang-nu'), await count('lang-ba')];
    expect(ba['nc-rom'], 'bà cụ không cắp giỏ').toBeUndefined();
    expect(ba['nc-toc']! / nu['nc-toc']!).not.toBeCloseTo(1, 1);
    expect(ba['nc-da']).not.toBe(nu['nc-da']);
  });

  // Da vốn nằm dưới váy lúc đứng (cao hơn gấu 3 cm trở lên) thì ngồi, quỳ cũng không được lộ.
  // Từ mỗi đỉnh, bắn tia ra 48 hướng nhìn. Có hướng nào không gặp vải thì da đang lộ.
  it.each([['ngan', 0.1], ['lang-nu', 0.16], ['lang-ba', 0.16], ['ho-tinh', 0.05], ['vo-thanh', 0.09]] as const)('[HA-03] %s ngồi, quỳ, gõ mâm: váy phủ kín chân, không lộ da', async (id, hem) => {
    const g = await scene(id);
    const skins: THREE.SkinnedMesh[] = [];
    g.scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh && (o.material as THREE.Material).name !== 'nc-nut') skins.push(o); });
    const legs = skins.filter((m) => (m.material as THREE.Material).name === 'nc-da').flatMap((m) => {
      const [P, B, W] = ['position', 'skinIndex', 'skinWeight'].map((n) => m.geometry.getAttribute(n)!);
      g.scene.updateMatrixWorld(true);
      return Array.from({ length: P!.count }, (_, i) => i).filter((i) => {
        const w = [0, 1, 2, 3].reduce((n, j) => n + (/^(leg|shin)/.test(m.skeleton.bones[B!.getComponent(i, j)]!.name) ? W!.getComponent(i, j) : 0), 0);
        return w > 0.5 && m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld).y > hem + 0.03;
      }).map((i) => [m, i] as const);
    });
    const dirs = [0.1, 0.4, 0.8].flatMap((e) => Array.from({ length: 16 }, (_, i) => new THREE.Vector3(Math.sin((i * Math.PI) / 8) * Math.cos(e), Math.sin(e), Math.cos((i * Math.PI) / 8) * Math.cos(e))));
    for (const name of ['sit', 'knock-sit', 'kneel']) {
      const clip = g.animations.find((c) => c.name === name);
      if (!clip) continue;
      const mixer = new THREE.AnimationMixer(g.scene);
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration * 0.12);
      g.scene.updateMatrixWorld(true);
      const tris = skins.flatMap((m) => {
        const at = Array.from({ length: m.geometry.getAttribute('position').count }, (_, i) => m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld));
        const ix = m.geometry.index!;
        return Array.from({ length: ix.count / 3 }, (_, i) => [at[ix.getX(i * 3)]!, at[ix.getX(i * 3 + 1)]!, at[ix.getX(i * 3 + 2)]!] as const);
      });
      const hit = new THREE.Vector3();
      const bare = legs.filter(([m, i]) => {
        const v = m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld);
        return dirs.some((d) => {
          const ray = new THREE.Ray(v.clone().addScaledVector(d, 0.004), d);
          return !tris.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit));
        });
      });
      expect(bare.length, `${name}: số đỉnh da chân bị lộ`).toBe(0);
      mixer.stopAllAction();
    }
  });

  // CHG-04. Mặt trên của vải lấy theo từng điểm trên lưới 4 cm, bỏ phần dưới đất.
  it.each(['sit', 'knock-sit'])('[HA-17] Ngân %s: váy phủ lên hai gối, võng ở giữa và gấu chạm đất, không phồng thành khối', async (name) => {
    const g = await scene('ngan');
    const mixer = new THREE.AnimationMixer(g.scene);
    const clip = g.animations.find((c) => c.name === name)!;
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration * 0.4);
    g.scene.updateMatrixWorld(true);
    const cloth: THREE.Vector3[] = [];
    g.scene.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh) || !/^nc-(vai|voan)$/.test((o.material as THREE.Material).name)) return;
      const [B, W] = [o.geometry.getAttribute('skinIndex')!, o.geometry.getAttribute('skinWeight')!];
      for (let i = 0; i < B.count; i++) {
        const w = [0, 1, 2, 3].reduce((n, j) => n + (/^(leg|shin)/.test(o.skeleton.bones[B.getComponent(i, j)]!.name) ? W.getComponent(i, j) : 0), 0);
        const v = o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld);
        if (w > 0.3 && v.y > -0.02) cloth.push(v);
      }
    });
    const near = (x: number, z: number, r: number) => cloth.filter((v) => Math.hypot(v.x - x, v.z - z) < r).map((v) => v.y);
    const knee = g.scene.getObjectByName('shinL')!.getWorldPosition(new THREE.Vector3());
    for (const s of [1, -1]) {
      const top = Math.max(...near(s * knee.x, knee.z, 0.1));
      expect(top, 'vải nằm trên gối').toBeGreaterThan(knee.y + 0.05);
      expect(top, 'vải ôm gối, không phồng').toBeLessThan(knee.y + 0.13);
    }
    expect(Math.max(...near(0, 0.33, 0.09)), 'vải võng giữa hai gối').toBeLessThan(0.1);
    // Gấu: đi quanh 24 hướng, điểm xa nhất phải nằm trên mặt đất.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const ray = cloth.filter((v) => Math.abs(Math.atan2(Math.sin(Math.atan2(v.x, v.z) - a), Math.cos(Math.atan2(v.x, v.z) - a))) < 0.16);
      const far = ray.reduce((m, v) => (Math.hypot(v.x, v.z) > Math.hypot(m.x, m.z) ? v : m));
      expect(far.y, `gấu ở hướng ${i}`).toBeLessThan(0.04);
    }
  });
  it('[HA-17] Ngân đứng dậy thì váy về dáng đứng', async () => {
    const g = await scene('ngan');
    const mixer = new THREE.AnimationMixer(g.scene);
    const act = (n: string) => mixer.clipAction(g.animations.find((c) => c.name === n)!);
    const on = () => { let k = -1; g.scene.traverse((o) => { if (o instanceof THREE.Mesh && o.morphTargetInfluences) k = Math.max(k, ...o.morphTargetInfluences); }); return k; };
    act('sit').play();
    mixer.update(0.1);
    expect(on()).toBeCloseTo(1, 3);
    act('idle').play();
    act('sit').stop();
    mixer.update(0.1);
    expect(on()).toBeCloseTo(0, 3);
  });
});
