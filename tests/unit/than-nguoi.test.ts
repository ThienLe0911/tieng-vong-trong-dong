import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { COMBO, PLAYER } from '../../src/core/data/balance.ts';
import { angleDiff } from '../../src/core/math.ts';
import { Body } from '../../src/render/body.ts';
import { HeroBody } from '../../src/render/hero.ts';

const DT = 1 / 60;
let data: ArrayBuffer;
beforeAll(async () => {
  await MeshoptDecoder.ready;
  const b = readFileSync('public/models/an.glb');
  data = b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
});
async function make(hero = true) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(data.slice(0), '');
  const body = new (hero ? HeroBody : Body)(g.scene, (n) => g.animations.find((c) => c.name === n));
  const bone = (n: string) => g.scene.getObjectByName(n)!;
  const names: string[] = [];
  g.scene.traverse((o) => o instanceof THREE.Bone && names.push(o.name));
  const run = (s: number, each?: () => void) => {
    for (let i = 0; i < Math.round(s / DT); i++) {
      body.update(DT);
      g.scene.updateMatrixWorld(true);
      each?.();
    }
  };
  /** Hướng mặt trước của một xương, chiếu xuống mặt đất. */
  const yaw = (n: string) => {
    const v = new THREE.Vector3(0, 0, 1).applyQuaternion(bone(n).getWorldQuaternion(new THREE.Quaternion()));
    return Math.atan2(v.x, v.z);
  };
  const toe = (n: 'L' | 'R') => bone(`shin${n}`).localToWorld(new THREE.Vector3(0, -0.36, 0));
  return { g, body, bone, names, run, yaw, toe };
}
const UPPER = ['spine', 'chest', 'neck', 'head', 'shoulderL', 'armL', 'foreL', 'shoulderR', 'armR', 'foreR', 'handR'];
/** Hướng đi so với hướng mặt: 0 là tiến, dương là sang trái của An. */
const go = (deg: number, k = 0.7) => ({ x: Math.sin(THREE.MathUtils.degToRad(deg)) * PLAYER.speed * k, z: Math.cos(THREE.MathUtils.degToRad(deg)) * PLAYER.speed * k });

describe('Nửa trên đánh, nửa dưới chạy', () => {
  it('[CD-16] đánh đứng yên thì thân trên theo đúng động tác đánh, bàn chân bám đất', async () => {
    const [a, b] = [await make(true), await make(false)];
    for (const m of [a, b]) m.body.play('idle', 0, 0.13);
    a.body.stride({ x: 0, z: 0 });
    for (const m of [a, b]) m.run(0.3);
    for (const m of [a, b]) m.body.play('atk1', COMBO.hits[0]!.dur, 0.13);
    for (const m of [a, b]) m.run(0.13);
    let low = 9;
    for (let i = 0; i < 13; i++) {
      for (const m of [a, b]) m.run(DT);
      for (const n of UPPER) expect(a.bone(n).quaternion.angleTo(b.bone(n).quaternion), n).toBeLessThan(0.06);
      low = Math.min(low, a.toe('L').y, a.toe('R').y);
    }
    expect(low).toBeGreaterThan(-0.02);
    expect(a.body.legs).toBe('atk1');
  });
  it.each([0, 45, 90, 135, 180, -135, -90, -45])('[CD-16] đi hướng %i° lúc đánh: chân bước dọc hướng đi, thân trên vẫn đánh về phía mặt', async (deg) => {
    const m = await make();
    const still = await make();
    m.body.stride(go(deg, 1));
    m.body.play('run', 0, 0.13);
    still.body.play('idle', 0, 0.13);
    m.run(0.5);
    still.run(0.5);
    const feet: THREE.Vector3[] = [];
    let low = 9;
    for (const [i, h] of [...COMBO.hits, ...COMBO.hits].entries()) {
      m.body.stride(go(deg, h.move));
      m.body.play(`atk${(i % 3) + 1}`, h.dur, 0.13);
      still.body.play(`atk${(i % 3) + 1}`, h.dur, 0.13);
      expect(m.body.legs).toBe('run');
      let t = 0;
      m.run(h.dur, () => {
        t += DT;
        still.run(DT);
        feet.push(m.toe('L').sub(m.bone('hips').getWorldPosition(new THREE.Vector3())));
        low = Math.min(low, m.toe('L').y, m.toe('R').y);
        // Lúc đòn chạm, ngực quay đúng hướng như khi đứng đánh.
        if (i > 0 && Math.abs(t - h.at) < DT) expect(Math.abs(angleDiff(m.yaw('chest'), still.yaw('chest')))).toBeLessThan(0.3);
      });
    }
    const spread = (yaw: number) => {
      const d = feet.map((f) => f.x * Math.sin(yaw) + f.z * Math.cos(yaw));
      return Math.max(...d) - Math.min(...d);
    };
    const a = THREE.MathUtils.degToRad(deg);
    expect(spread(a)).toBeGreaterThan(0.6);
    expect(spread(a)).toBeGreaterThan(spread(a + Math.PI / 2) * 1.6);
    expect(low, 'chân không cắm xuống đất').toBeGreaterThan(-0.02);
  });
  it('[CD-16] chuyển qua lại giữa chạy, đánh, đổi hướng, dừng: không khớp nào giật', async () => {
    /** Góc đổi lớn nhất giữa hai khung hình của từng xương, khi chơi cùng một chuỗi lệnh. */
    const play = async () => {
      const m = await make();
      const last = new Map<string, THREE.Quaternion>();
      const worst: Record<string, number> = {};
      const step = (s: number) =>
        m.run(s, () => {
          for (const n of m.names) {
            const q = m.bone(n).quaternion;
            const p = last.get(n);
            if (p) worst[n] = Math.max(worst[n] ?? 0, p.angleTo(q));
            last.set(n, q.clone());
          }
        });
      const atk = (i: number, s: number) => {
        m.body.play(`atk${i}`, COMBO.hits[i - 1]!.dur, 0.13);
        step(s);
      };
      m.body.stride(go(0, 1));
      m.body.play('run', 0, 0.13);
      step(0.6);
      m.body.stride(go(180));
      atk(1, 0.36);
      m.body.stride(go(90));
      atk(2, 0.2);
      m.body.stride({ x: 0, z: 0 });
      step(0.18);
      atk(3, 0.3);
      m.body.stride(go(-90, 0.45));
      step(0.3);
      m.body.stride(go(0, 1));
      m.body.play('run', 0, 0.13);
      step(0.4);
      m.body.stride({ x: 0, z: 0 });
      m.body.play('idle', 0, 0.13);
      step(0.5);
      expect(m.body.legs).toBe('idle');
      return worst;
    };
    const now = await play();
    for (const n of Object.keys(now)) {
      // Tóc và vải có ca riêng ở HA-26.
      if (/^(sash|band|hair|nape|lock|apron)/.test(n)) continue;
      const cap = /^(hips|spine|chest|neck|head|shoulder)/.test(n) ? 0.35 : /^(leg|shin|foot)/.test(n) ? 0.65 : n === 'handR' ? 1 : 0.75;
      expect(now[n], n).toBeLessThan(cap);
    }
  });
  it('[CD-16] góc xương không cộng dồn khi động tác đứng yên', async () => {
    const m = await make();
    m.body.stride(go(90));
    m.body.play('atk1', 0.36, 0.13);
    m.run(1.5);
    const a = m.yaw('chest');
    m.run(20);
    expect(Math.abs(angleDiff(a, m.yaw('chest')))).toBeLessThan(0.6);
  });
});
