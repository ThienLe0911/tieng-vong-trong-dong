import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';

const DIR = 'public/models/';
/** Số đo của bản trước nâng cấp, lấy từ file GLB ở commit gộp PR đầu tiên. */
const goc = JSON.parse(readFileSync('tests/unit/nang-cap-goc.json', 'utf8')) as {
  frozen: Record<string, string>;
  before: Record<string, { height: number; clips: Record<string, { dur: number; bones: Record<string, number[]> }> }>;
};
const LIMIT = { an: 10_000, 'moc-tinh': 14_000 };
const MATERIALS = { an: ['da', 'toc', 'vai', 'da-thuoc', 'dong', 'go'], 'moc-tinh': ['vo-cay', 'reu', 'la', 'dong'] };

async function doc(id: string) {
  await MeshoptDecoder.ready;
  return (await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(`${DIR}${id}.glb`)).getRoot();
}
async function scene(id: string) {
  await MeshoptDecoder.ready;
  const buf = readFileSync(`${DIR}${id}.glb`);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, '');
}

describe('Nâng cấp An và Mộc Tinh', () => {
  for (const id of ['an', 'moc-tinh'] as const) {
    it(`[HA-11] ${id}: trong trần tam giác và dung lượng, chi tiết gấp ít nhất ba lần bản cũ`, async () => {
      const prims = (await doc(id)).listMeshes().flatMap((m) => m.listPrimitives());
      const tris = prims.reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3, 0);
      expect(tris).toBeLessThanOrEqual(LIMIT[id]);
      expect(tris).toBeGreaterThan(3900);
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
      const old = goc.before[id]!;
      g.scene.updateMatrixWorld(true);
      expect(Math.abs(new THREE.Box3().setFromObject(g.scene, true).max.y / old.height - 1)).toBeLessThan(0.02);
      expect(g.animations.map((c) => c.name).sort()).toEqual(Object.keys(old.clips).sort());
      for (const c of g.animations) {
        const was = old.clips[c.name]!;
        expect(c.duration, c.name).toBeCloseTo(was.dur, 2);
        const m = new THREE.AnimationMixer(g.scene);
        m.clipAction(c).play();
        m.setTime(c.duration * 0.45);
        g.scene.updateMatrixWorld(true);
        for (const [b, at] of Object.entries(was.bones)) {
          const d = g.scene.getObjectByName(b)!.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...(at as [number, number, number])));
          expect(d, `${c.name} ${b}`).toBeLessThan(0.01);
        }
        m.stopAllAction();
      }
    });
    it(`[HA-14] ${id}: mỗi chất liệu một vật liệu riêng`, async () => {
      const names = (await doc(id)).listMaterials().map((m) => m.getName());
      for (const m of MATERIALS[id]) expect(names).toContain(`nc-${m}`);
    });
  }
  it('[HA-13] file của mọi nhân vật khác giữ nguyên từng byte', () => {
    const now = Object.fromEntries(readdirSync(DIR).filter((f) => f.endsWith('.glb') && f !== 'an.glb' && f !== 'moc-tinh.glb').sort().map((f) => [f, createHash('sha256').update(readFileSync(DIR + f)).digest('hex')]));
    expect(now).toEqual(goc.frozen);
  });
});
