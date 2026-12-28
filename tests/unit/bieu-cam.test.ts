import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { STEP } from '../../src/core/data/balance.ts';
import { LEVELS } from '../../src/core/data/levels.ts';
import { CALL_NAME, ENDING_1, ENDING_2, NIGHT, PROLOGUE, SCRIPTS, type ActorId, type LineLook, type Step } from '../../src/core/data/script.ts';
import { Cutscene, readTime } from '../../src/core/cutscene.ts';
import { noInput } from '../../src/core/input.ts';
import { LevelGeo } from '../../src/core/level.ts';
import { beats, mouthAt, speechTime } from '../../src/core/speech.ts';
import { LOOKS, SHAPES, type Shape } from '../../src/render/face.ts';
import { ActorView, type ModelLibrary } from '../../src/render/models.ts';

const HUMANS = ['an', 'tram', 'ngan', 'hang-xom', 'lang-nu', 'lang-ba', 'lang-nam'];
const FACES = [...HUMANS, 'cu-tram', 'ho-tinh', 'dom', 'moc-tinh', 'ngu-tinh'];

async function load(id: string) {
  await MeshoptDecoder.ready;
  const buf = readFileSync(`public/models/${id}.glb`);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, '');
  g.scene.updateMatrixWorld(true);
  return g;
}
const facesOf = (root: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.morphTargetDictionary && SHAPES[0] in o.morphTargetDictionary) out.push(o);
  });
  return out;
};
interface Dot { mat: string; ball: boolean; glow: number; lon: number; lat: number; rest: THREE.Vector3; at: Record<Shape, THREE.Vector3> }
/** Mọi đỉnh của mặt, chỗ lúc bình thường và ở từng sắc mặt. */
async function dots(id: string): Promise<Dot[]> {
  const g = await load(id);
  const C = (g.scene.getObjectByName('head') ?? g.scene).getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0.008));
  return facesOf(g.scene).flatMap((m) => {
    const col = m.geometry.getAttribute('color');
    const dict = m.morphTargetDictionary!;
    const read = (i: number, s: Shape | null) => {
      m.morphTargetInfluences!.fill(0);
      if (s) m.morphTargetInfluences![dict[s]!] = 1;
      return m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld);
    };
    return Array.from({ length: m.geometry.getAttribute('position').count }, (_, i) => {
      const rest = read(i, null);
      const d = rest.clone().sub(C).divide(new THREE.Vector3(0.109, 0.134, 0.116)).normalize();
      return { mat: (m.material as THREE.Material).name, ball: col.getW(i) < 0.97, glow: 1 - col.getW(i), lon: Math.atan2(d.x, d.z), lat: Math.asin(d.y), rest, at: Object.fromEntries(SHAPES.map((s) => [s, read(i, s)])) as Record<Shape, THREE.Vector3> };
    });
  });
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const spread = (a: number[]) => Math.max(...a) - Math.min(...a);

describe('Hình mặt phụ', () => {
  it.each(FACES)('[HA-18] %s có đủ sáu hình mặt, đúng tên, đúng thứ tự, không hình nào rỗng', async (id) => {
    const faces = facesOf((await load(id)).scene);
    expect(faces.length).toBeGreaterThan(0);
    for (const s of SHAPES) {
      let far = 0;
      for (const f of faces) {
        expect(Object.keys(f.morphTargetDictionary!)).toEqual([...SHAPES]);
        const a = f.geometry.morphAttributes['position']![f.morphTargetDictionary![s]!]!;
        for (let i = 0; i < a.count; i++) far = Math.max(far, Math.hypot(a.getX(i), a.getY(i), a.getZ(i)));
      }
      expect(far, s).toBeGreaterThan(0.001);
      expect(Number.isFinite(far)).toBe(true);
    }
  });
  it.each(HUMANS)('[HA-18] %s: mỗi sắc mặt đổi đúng chỗ của nó', async (id) => {
    const all = await dots(id);
    const pick = (x0: number, x1: number, y0: number, y1: number, mat = 'nc-da') => all.filter((d) => d.mat === mat && Math.abs(d.lon) > x0 && Math.abs(d.lon) < x1 && d.lat > y0 && d.lat < y1);
    const lift = (ds: Dot[], s: Shape) => {
      expect(ds.length, 'có đỉnh để đo').toBeGreaterThan(3);
      return mean(ds.map((d) => d.at[s].y - d.rest.y));
    };
    const lips = pick(-1, 0.07, -0.56, -0.44);
    expect(spread(lips.map((d) => d.at.noi.y)) - spread(lips.map((d) => d.rest.y)), 'nói: miệng mở').toBeGreaterThan(0.012);
    const corner = pick(0.13, 0.24, -0.53, -0.43);
    expect(lift(corner, 'cuoi'), 'cười: khóe miệng lên').toBeGreaterThan(0.003);
    expect(lift(corner, 'buon'), 'buồn: khóe miệng xuống').toBeLessThan(-0.003);
    const [inner, outer] = [pick(0.14, 0.36, 0.17, 0.38, 'nc-toc'), pick(0.55, 0.78, 0.1, 0.33, 'nc-toc')];
    expect(lift(inner, 'buon'), 'buồn: đầu mày lên').toBeGreaterThan(0.004);
    expect(lift(inner, 'buon')).toBeGreaterThan(lift(outer, 'buon') + 0.004);
    expect(lift(inner, 'gian'), 'giận: đầu mày xuống').toBeLessThan(-0.004);
    expect(Math.min(lift(inner, 'ngac'), lift(outer, 'ngac')), 'ngạc nhiên: cả mày lên').toBeGreaterThan(0.004);
    for (const s of [1, -1]) {
      const ball = all.filter((d) => d.ball && Math.abs(d.lon - 0.39 * s) < 0.06 && Math.abs(d.lat) < 0.16);
      expect(spread(ball.map((d) => d.rest.y)), 'lúc thường mắt mở').toBeGreaterThan(0.012);
      expect(spread(ball.map((d) => d.at.nham.y)), 'nhắm: mắt khép').toBeLessThan(0.004);
    }
  });
  it('[HA-18] Hồ Tinh và Đốm mở miệng thì hàm dưới hạ xuống', async () => {
    for (const id of ['ho-tinh', 'dom']) {
      const low = Math.min(...(await dots(id)).map((d) => d.at.noi.y - d.rest.y));
      expect(low, id).toBeLessThan(-0.015);
    }
  });
  it('[HA-18] Mộc Tinh nói thì hàm gỗ hạ xuống, lộ than trong miệng, nửa mặt trên đứng yên', async () => {
    const all = await dots('moc-tinh');
    const drop = (ds: Dot[]) => mean(ds.map((d) => d.at.noi.y - d.rest.y));
    const top = Math.max(...all.map((d) => d.rest.y));
    const chin = all.filter((d) => d.rest.z > 0.45 && d.rest.y < top - 0.98);
    const brow = all.filter((d) => d.rest.z > 0.4 && d.rest.y > top - 0.6);
    const coal = all.filter((d) => d.glow > 0.72 && d.glow < 0.78);
    for (const g of [chin, brow, coal]) expect(g.length, 'có đỉnh để đo').toBeGreaterThan(3);
    expect(drop(chin)).toBeLessThan(-0.12);
    expect(Math.abs(drop(brow))).toBeLessThan(0.005);
    // Bề cao của dải lửa ở cột giữa.
    const mid = Math.min(...coal.map((d) => Math.abs(d.rest.x)));
    const tall = (s: Shape | null) => spread(coal.filter((d) => Math.abs(d.rest.x - coal.find((q) => Math.abs(q.rest.x) === mid)!.rest.x) < 0.01).map((d) => (s ? d.at[s] : d.rest).y));
    expect(tall(null), 'ngậm miệng: lửa chỉ là sợi chỉ').toBeLessThan(0.03);
    expect(tall('noi'), 'há miệng: lửa bùng lên').toBeGreaterThan(0.2);
  });
  it('[HA-18] Ngư Tinh giận hay buồn thì khép hàm, mỗi tiếng lại há ra; hàm trên đứng yên', async () => {
    const all = await dots('ngu-tinh');
    const tip = all.filter((d) => d.rest.z > 3.4 && d.rest.y < 0.3);
    const snout = all.filter((d) => d.rest.z > 3.4 && d.rest.y > 1.1);
    const move = (ds: Dot[], s: Shape) => (expect(ds.length, 'có đỉnh để đo').toBeGreaterThan(3), mean(ds.map((d) => d.at[s].y - d.rest.y)));
    for (const s of ['gian', 'buon'] as const) {
      expect(move(tip, s), `${s}: khép`).toBeGreaterThan(0.3);
      expect(move(tip, s) + move(tip, 'noi'), `${s}: há khi nói`).toBeLessThan(0.05);
    }
    if (snout.length) expect(Math.abs(move(snout, 'noi'))).toBeLessThan(0.005);
  });
  it('[HA-18] hai boss nhắm thì mắt sáng khép lại thành khe', async () => {
    for (const id of ['moc-tinh', 'ngu-tinh']) for (const s of [1, -1]) {
      const eye = (await dots(id)).filter((d) => d.glow > 0.8 && d.rest.x * s > 0);
      expect(eye.length, id).toBeGreaterThan(5);
      // Mắt xếch nên khe mắt nằm nghiêng: trừ độ nghiêng rồi mới đo bề dày.
      const thick = (ps: THREE.Vector3[]) => {
        const [mx, my] = [mean(ps.map((q) => q.x)), mean(ps.map((q) => q.y))];
        const k = mean(ps.map((q) => (q.x - mx) * (q.y - my))) / mean(ps.map((q) => (q.x - mx) ** 2));
        return spread(ps.map((q) => q.y - my - k * (q.x - mx)));
      };
      expect(thick(eye.map((d) => d.at.nham)), id).toBeLessThan(0.45 * thick(eye.map((d) => d.rest)));
    }
  });
  it('[HA-18] nhân vật ngoài danh sách không mang hình mặt', async () => {
    for (const id of ['vo-thanh', 'man-cam', 'ma-re']) expect(facesOf((await load(id)).scene)).toEqual([]);
  });
});

const all: Step[] = [PROLOGUE, NIGHT, ...[1, 2, 3, 4, 5].flatMap((l) => {
  const s = SCRIPTS[l]!;
  return [s.intro, ...Object.values(s.before), ...Object.values(s.after), s.echo, s.bossIntro, s.bossOutro];
}), ENDING_1, CALL_NAME, ENDING_2].flat();
const lines = all.filter((x) => x.k === 'line');
const say = (who: ActorId, text: string, look: LineLook = 'thuong'): Step => ({ k: 'line', who, text, look });
function make(steps: Step[]) {
  const geo = new LevelGeo(LEVELS[1]!);
  const c = new Cutscene(steps, { geo: () => geo, scene: () => {}, fx: () => {}, fade: () => {} });
  return { c, run: (s: number, input = {}) => { for (let i = 0; i < Math.round(s / STEP); i++) c.step({ ...noInput(), ...input }); } };
}

describe('Nói theo lời thoại', () => {
  it('[HA-19] mọi câu ghi sẵn một sắc mặt có thật; ghi chú diễn xuất khớp với sắc mặt', () => {
    expect(lines.length).toBe(65);
    for (const x of lines) for (const l of [x.look].flat()) expect(LOOKS, x.text).toHaveProperty(l);
    const noted = (n: string) => lines.filter((x) => x.note === n).map((x) => x.look);
    expect(noted('khóc, rồi cười')).toEqual([['buon', 'vui']]);
    for (const l of noted('cười')) expect(['vui', 'am']).toContain(l);
    expect(new Set(lines.flatMap((x) => [x.look].flat())).size).toBeGreaterThan(6);
  });
  it('[HA-19] mỗi chữ mở miệng một lần, nguyên âm rộng mở to hơn, dấu câu là chỗ nghỉ', () => {
    expect(beats('Thầy tôi đâu?').length).toBe(3);
    const [ba, bi] = [beats('ba')[0]!, beats('bi')[0]!];
    expect(ba.open).toBeGreaterThan(bi.open * 1.5);
    const [a, b] = beats('Thầy, tôi') as [ReturnType<typeof beats>[0], ReturnType<typeof beats>[0]];
    expect(mouthAt('Thầy, tôi', (a.at + a.dur + b.at) / 2)).toBe(0);
    expect(mouthAt('Thầy, tôi', a.at + a.dur / 2)).toBeGreaterThan(0.4);
    expect(beats('NGÂN!')[0]!.open).toBeGreaterThan(beats('Ngân!')[0]!.open);
  });
  it('[HA-19] câu chỉ có dấu ba chấm thì không mở miệng', () => {
    expect(speechTime('…')).toBe(0);
    for (let t = 0; t < 3; t += 0.05) expect(mouthAt('…', t)).toBe(0);
  });
  it('[HA-19] mọi câu trong game đều nói xong trước khi phụ đề tắt', () => {
    for (const x of all) if (x.k === 'line' || x.k === 'quote') {
      expect(speechTime(x.text), x.text).toBeLessThan(readTime(x.text) - 0.1);
      expect(mouthAt(x.text, readTime(x.text) - 0.05)).toBe(0);
    }
  });
  it('[HA-19] chỉ người đang nói mở miệng, sang câu khác thì đổi người', () => {
    const { c, run } = make([{ k: 'put', id: 'an', at: ['a', 0, 0] }, say('an', 'ba ba ba ba ba ba', 'lo'), say('dom', 'ba ba ba ba ba ba', 'gian'), { k: 'narr', text: 'Im lặng.' }]);
    const wide = (id: ActorId) => { let m = 0; for (let i = 0; i < 30; i++) { run(STEP); m = Math.max(m, c.mouthOf(id)); } return m; };
    expect(wide('an')).toBeGreaterThan(0.5);
    expect(wide('dom')).toBe(0);
    expect([c.lookOf('an'), c.lookOf('dom')]).toEqual(['lo', 'thuong']);
    run(readTime('ba ba ba ba ba ba') - 60 * STEP + 0.05);
    expect(wide('an')).toBe(0);
    expect(wide('dom')).toBeGreaterThan(0.5);
    // Người vừa nói xong giữ sắc mặt cũ.
    expect([c.lookOf('an'), c.lookOf('dom')]).toEqual(['lo', 'gian']);
    run(readTime('ba ba ba ba ba ba'));
    expect(c.caption?.kind).toBe('narr');
    expect(Math.max(c.mouthOf('an'), c.mouthOf('dom'))).toBe(0);
  });
  it('[HA-19] câu đổi giọng thì đổi mặt giữa câu và giữ mặt sau', () => {
    const { c, run } = make([say('an', 'Đúng là con sẽ giành thật.', ['buon', 'vui']), { k: 'narr', text: 'Hết.' }]);
    run(0.2);
    expect(c.lookOf('an')).toBe('buon');
    run(speechTime('Đúng là con sẽ giành thật.') / 2);
    expect(c.lookOf('an')).toBe('vui');
    run(readTime('Đúng là con sẽ giành thật.'));
    expect(c.caption?.kind).toBe('narr');
    expect(c.lookOf('an')).toBe('vui');
  });
  it('[HA-19] câu ký ức do Ngân nói; bước đổi mặt, đổi bối cảnh và bỏ qua cảnh đều đúng', () => {
    for (const l of [1, 2, 3, 4]) expect(SCRIPTS[l]!.echo.find((x) => x.k === 'quote')).toMatchObject({ who: 'ngan' });
    const { c, run } = make([{ k: 'look', id: 'ngan', look: 'buon' }, say('an', 'một'), { k: 'scene', level: 0, mood: 'dem' }, { k: 'put', id: 'an', at: ['a', 0, 0], look: 'vui' }, say('dom', 'hai')]);
    expect(c.lookOf('ngan')).toBe('buon');
    run(1, { skipHeld: true });
    expect(c.done).toBe(true);
    expect([c.lookOf('ngan'), c.lookOf('an')]).toEqual(['thuong', 'vui']);
    expect([c.mouthOf('dom'), c.speech]).toEqual([0, null]);
  });
});

describe('Mặt trên màn hình', () => {
  async function view(id: string) {
    const g = await load(id);
    const lib = { get: () => ({ root: g.scene, skinned: true, clips: new Map(g.animations.map((c) => [c.name, c])), height: 1, entry: { file: `${id}.glb`, source: 'code' } }) } as unknown as ModelLibrary;
    const v = new ActorView(lib, id);
    const get = (s: Shape) => facesOf(v.body).map((m) => m.morphTargetInfluences![m.morphTargetDictionary![s]!]!);
    return { v, get };
  }
  it('[HA-20] chuyển dần tới sắc mặt mới rồi về bình thường, miệng theo sát lời nói', async () => {
    const { v, get } = await view('an');
    v.express('vui', 0);
    v.update(1 / 60);
    expect(get('cuoi')[0]).toBeGreaterThan(0);
    expect(get('cuoi')[0], 'không giật').toBeLessThan(0.3);
    for (let i = 0; i < 60; i++) { v.express('vui', 0.8); v.update(1 / 60); }
    for (const k of get('cuoi')) expect(k).toBeGreaterThan(0.95);
    for (const k of get('noi')) expect(k).toBeCloseTo(0.8, 1);
    for (let i = 0; i < 90; i++) { v.express('thuong', 0); v.update(1 / 60); }
    for (const s of ['cuoi', 'noi', 'buon'] as const) for (const k of get(s)) expect(k).toBeLessThan(0.02);
  });
  it('[HA-20] thỉnh thoảng chớp mắt, mỗi lần dưới nửa giây', async () => {
    const { v, get } = await view('an');
    let blinks = 0;
    let shut = 0;
    let was = false;
    for (let i = 0; i < 60 * 30; i++) {
      v.update(1 / 60);
      const k = get('nham')[0]!;
      if (k > 0.8 && !was) blinks++;
      was = k > 0.8;
      if (k > 0) shut++;
    }
    expect(blinks).toBeGreaterThanOrEqual(4);
    expect(blinks).toBeLessThanOrEqual(15);
    expect(shut / 60 / blinks).toBeLessThan(0.5);
  });
  it('[HA-20] dáng váy lúc ngồi của Ngân và sắc mặt không đè lên nhau', async () => {
    const { v, get } = await view('ngan');
    v.play({ name: 'sit', seq: 1, dur: 0 });
    for (let i = 0; i < 60; i++) { v.express('vui', 0); v.update(1 / 60); }
    expect(get('cuoi')[0]).toBeGreaterThan(0.95);
    const body: number[] = [];
    v.body.traverse((o) => { if (o instanceof THREE.Mesh && o.morphTargetInfluences && !(SHAPES[0] in o.morphTargetDictionary!)) body.push(...o.morphTargetInfluences); });
    expect(Math.max(...body)).toBeCloseTo(1, 2);
  });
  it('[HA-20] nhân vật không có mặt phụ vẫn chạy bình thường', async () => {
    const { v } = await view('vo-thanh');
    v.express('buon', 1);
    expect(() => v.update(1 / 60)).not.toThrow();
  });
});
