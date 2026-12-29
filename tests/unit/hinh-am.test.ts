import { readFileSync, readdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { RESTORED, RETURNED, SONG, TRACKS, sung } from '../../src/audio/song.ts';
import { BOSSES, ENEMIES } from '../../src/core/data/balance.ts';
import { LEVELS } from '../../src/core/data/levels.ts';
import type { Manifest } from '../../src/render/models.ts';
import { lookOf } from '../../src/render/theme.ts';

const DIR = 'public/models/';
const manifest = JSON.parse(readFileSync(`${DIR}manifest.json`, 'utf8')) as Manifest;
/** Nhân vật chỉ có trong cảnh truyện hoặc đi cùng An. */
/** Có xương nhưng không có chân: cá nổi nửa mình dưới nước, sương trôi. Thân không có mặt đất để chạm. */
const FOOTLESS = new Set(['ngu-tinh', 'man-cam']);
const CAST = ['an', 'dom', 'tram', 'hang-xom', 'ngan'];

describe('Model', () => {
  it('[HA-01] mọi nhân vật, quái và boss trong luật chơi đều có mục trong manifest', () => {
    for (const id of [...CAST, ...Object.keys(ENEMIES), ...Object.keys(BOSSES)]) expect(manifest, id).toHaveProperty(id);
  });
  it('[HA-01] mọi file GLB đọc được, có hình, và dạng người có đủ động tác chính', async () => {
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    for (const [id, m] of Object.entries(manifest)) {
      const root = (await io.read(DIR + m.file)).getRoot();
      expect(root.listMeshes().length, id).toBeGreaterThan(0);
      if (m.motion) continue;
      const clips = root.listAnimations().map((a) => a.getName());
      expect(root.listSkins().length, `${id} có xương`).toBeGreaterThan(0);
      expect(clips, id).toContain(m.clips?.['idle'] ?? 'idle');
      if (id in ENEMIES || id in BOSSES || id === 'an') expect(clips, id).toContain(m.clips?.['run'] ?? 'run');
    }
  });
  it('[HA-03] đứng, đi, chạy: chân của mọi model có xương chạm đất, không lún, không lơ lửng', async () => {
    await MeshoptDecoder.ready;
    const bad: string[] = [];
    for (const [id, m] of Object.entries(manifest)) {
      if (m.motion || FOOTLESS.has(id)) continue;
      const buf = readFileSync(DIR + m.file);
      const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, '');
      for (const name of ['idle', 'walk', 'run']) {
        const clip = g.animations.find((c) => c.name === (m.clips?.[name] ?? name));
        if (!clip) continue;
        const mixer = new THREE.AnimationMixer(g.scene);
        mixer.clipAction(clip).play();
        for (let i = 0; i < 24; i++) {
          mixer.setTime((clip.duration * i) / 24);
          g.scene.updateMatrixWorld(true);
          const b = new THREE.Box3().setFromObject(g.scene, true);
          const h = b.max.y - b.min.y;
          if (b.min.y < -0.04 - 0.04 * h || b.min.y > 0.17) bad.push(`${id} ${name}: ${b.min.y.toFixed(2)}`);
        }
        mixer.stopAllAction();
      }
    }
    expect(bad).toEqual([]);
  });
  it.each(['vo-thanh', 'ho-tinh', 'moc-tinh'])('[HA-03] %s khuỵu người khi ra đòn, chuyển giai đoạn, lộ điểm yếu: gấu áo, mũi chân và rễ không cắm xuống đất', async (id) => {
    await MeshoptDecoder.ready;
    const buf = readFileSync(`${DIR}${id}.glb`);
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, '');
    for (const name of ['phase', 'atk1', 'atk2', 'atk3', 'e', 'f', 'hit', 'open', 'stun']) {
      const clip = g.animations.find((c) => c.name === name);
      if (!clip) continue;
      const mixer = new THREE.AnimationMixer(g.scene);
      mixer.clipAction(clip).play();
      for (let i = 0; i < 24; i++) {
        mixer.setTime((clip.duration * i) / 24);
        g.scene.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(g.scene, true);
        // Cùng mốc với ca đo trong trận (e2e).
        expect(b.min.y, name).toBeGreaterThan(-0.04 - 0.05 * (b.max.y - b.min.y));
      }
      mixer.stopAllAction();
    }
  });
  it('[HA-09] mọi nhân vật trong manifest là bản chính thức dựng bằng code, file có thật và có hình riêng', async () => {
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const built = readFileSync('scripts/build-models.ts', 'utf8');
    for (const [id, m] of Object.entries(manifest)) {
      expect(m.source, `${id}: nguồn`).toBe('code');
      expect(built, `${id}: có trong bộ dựng`).toContain(`'${m.file.replace('.glb', '')}'`);
      const root = (await io.read(DIR + m.file)).getRoot();
      const points = root.listMeshes().flatMap((x) => x.listPrimitives()).reduce((n, p) => n + p.getAttribute('POSITION')!.getCount(), 0);
      expect(points, `${id}: có hình chi tiết`).toBeGreaterThan(300);
    }
    // Không để sót file mà không nhân vật nào dùng.
    const used = new Set(Object.values(manifest).map((m) => m.file));
    expect(readdirSync(DIR).filter((f) => f.endsWith('.glb') && !used.has(f))).toEqual([]);
  });
  it('[HA-01] luật chơi không nhắc tới file model', () => {
    for (const f of readdirSync('src/core', { recursive: true }) as string[]) {
      if (f.endsWith('.ts')) expect(readFileSync(`src/core/${f}`, 'utf8'), f).not.toMatch(/\.glb|manifest/);
    }
  });
  it('[HA-08] tổng dung lượng model dưới 10 MB', () => {
    const total = readdirSync(DIR).reduce((s, f) => s + statSync(DIR + f).size, 0);
    expect(total).toBeLessThan(10 * 1024 * 1024);
  });
});

describe('Bối cảnh', () => {
  it('[HA-05] sáu bối cảnh có bảng màu và cảnh vật khác nhau', () => {
    const looks = LEVELS.map((l) => lookOf(l.theme, 'thuong'));
    for (const k of ['top', 'low', 'fog'] as const) expect(new Set(looks.map((x) => x[k])).size, k).toBe(6);
    const kinds = LEVELS.map((l) => [...new Set(l.props.map((p) => p.kind))].sort().join());
    expect(new Set(kinds).size).toBe(6);
  });
});

describe('Âm nhạc', () => {
  it('[HA-10] Đốm hát thiếu đúng bốn nốt cuối; bản đủ có cả bốn nốt', () => {
    expect(SONG.filter((n) => n.lost)).toHaveLength(4);
    expect(SONG.slice(-4).every((n) => n.lost)).toBe(true);
    expect(sung(true)).toEqual(SONG);
    expect(sung(false)).toHaveLength(SONG.length - 4);
  });
  it('[HA-06] ải 1–4 có nhạc nền riêng, ải 5 không có', () => {
    const lines = [1, 2, 3, 4].map((i) => JSON.stringify(TRACKS[i]));
    expect(new Set(lines).size).toBe(4);
    expect(TRACKS[5]).toBeNull();
  });
  it('[TH-08] mỗi loại quái trả lại một âm thanh khác nhau', () => {
    const names = Object.keys(ENEMIES).filter((k) => k !== 'hinh-nom').map((k) => RETURNED[k]);
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });
  it('[DB-09] Màn Câm trả lại ve, lửa, sóng rồi tiếng gõ', () => {
    expect(RESTORED.map((r) => r.bed)).toEqual(['ve', 'lua', 'song', 'go']);
  });
});
