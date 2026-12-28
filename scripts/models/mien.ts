/** Biểu cảm: từ một điểm trên mặt (kinh độ, vĩ độ) suy ra chỗ của nó ở từng sắc mặt. */
import * as THREE from 'three';
import { SHAPES, type Shape } from '../../src/render/face.ts';
import { bump, smooth, type Sculpt } from './sculpt.ts';

type Surf = (lon: number, lat: number, off?: number) => THREE.Vector3;
/** Chỗ của một đỉnh ở từng sắc mặt, theo thứ tự SHAPES. `v` là bề dày của nét, 0..1. */
export type Moves = (lon: number, lat: number, off: number, v?: number) => THREE.Vector3[];
interface Eyes { x: number; y: number; w: number; h: number; low: number; tilt: number; lid: [number, number] }

/** Hàm dưới mở bao nhiêu ở từng sắc mặt. */
const OPEN: Record<Shape, number> = { noi: 1, cuoi: 0, buon: 0, gian: 0, ngac: 0.5, nham: 0 };
const DROP = 0.15;
const LIPS = -0.488;

export function moves(surf: Surf, E: Eyes, W: number) {
  const each = (f: (e: Shape) => THREE.Vector3) => SHAPES.map(f);

  /** Da mặt: mày, gò má, khóe miệng và hàm kéo theo mọi thứ nằm trên đó. */
  const flow = (e: Shape, lon: number, lat: number, open = OPEN[e]): [lon: number, lat: number, off: number] => {
    const [x, s] = [Math.abs(lon), Math.sign(lon)];
    const B = smooth(0.12, 0.19, lat) * smooth(0.56, 0.4, lat) * smooth(1.15, 0.85, x);
    const [inn, out] = [smooth(0.62, 0.15, x), smooth(0.3, 0.75, x)];
    // Trong lòng miệng thì cong dần ra mép, ngoài mép thì tắt dần vào má.
    const Q = (x < W ? (x / W) ** 2 : bump(x - W, 0.13)) * bump(lat - LIPS, 0.12);
    const jaw = -open * DROP * 0.85 * smooth(-0.47, -0.62, lat) * smooth(-1.42, -1.1, lat) * smooth(1.2, 0.5, x);
    const at = (dx: number, dy: number, off = 0): [number, number, number] => [lon + s * dx, lat + dy + jaw, off];
    switch (e) {
      case 'noi': return at(-0.02 * Q, 0.012 * B);
      case 'cuoi': return at(0.05 * Q, 0.03 * B + 0.075 * Q - 0.012 * bump(x, 0.1) * bump(lat - LIPS, 0.12), 0.005 * bump(x - 0.52, 0.2) * bump(lat + 0.25, 0.15));
      case 'buon': return at(-0.012 * B * inn - 0.01 * Q, B * (0.09 * inn - 0.055 * out) - 0.07 * Q);
      case 'gian': return at(-0.04 * B * inn - 0.02 * Q, B * (0.045 * out - 0.095 * inn) - 0.035 * Q);
      case 'ngac': return at(-0.045 * Q, 0.1 * B);
      case 'nham': return at(0, -0.012 * B);
    }
  };
  const skin: Moves = (lon, lat, off) => each((e) => {
    const [a, b, d] = flow(e, lon, lat);
    return surf(a, b, off + d);
  });

  // ---------- Mắt ----------
  const arc = (k: number) => Math.sqrt(Math.max(0, 1 - k * k));
  const top = (k: number) => arc(k) * E.h + E.tilt * k;
  const bot = (k: number) => -arc(k) * E.low + E.tilt * k;
  const rest = (k: number) => E.lid[0] + E.lid[1] * smooth(0, 1, k);
  /** Mí trên hạ và mí dưới nâng bao nhiêu phần con mắt; `k` là -1 ở khóe trong, 1 ở đuôi mắt. */
  const lids = (e: Shape, k: number): [drop: number, rise: number] => {
    const d = rest(k);
    switch (e) {
      case 'cuoi': return [d + 0.08, 0.26];
      case 'buon': return [d + 0.06 + 0.22 * smooth(-0.3, 1, k), 0.06];
      case 'gian': return [Math.min(0.5, d + 0.06 + 0.28 * smooth(0.7, -0.9, k)), 0.14];
      case 'ngac': return [Math.min(0, d * 0.2) - 0.1, -0.05];
      case 'nham': return [0.78, 0.22];
      default: return [d, 0];
    }
  };
  const eye = (s: number) => {
    const K = (lon: number) => THREE.MathUtils.clamp(((lon - E.x * s) * s) / E.w, -1, 1);
    const upper = (e: Shape, k: number) => top(k) - (top(k) - bot(k)) * lids(e, k)[0];
    const lower = (e: Shape, k: number) => bot(k) + (top(k) - bot(k)) * lids(e, k)[1];
    const plain = (k: number) => top(k) - (top(k) - bot(k)) * rest(k);
    return {
      /** Lòng trắng, tròng, con ngươi: bị hai mí che bớt. */
      ball: ((lon, lat, off) => each((e) => {
        if (e === 'noi') return surf(lon, lat, off);
        const [k, y] = [K(lon), lat - E.y];
        if (e === 'ngac') return surf(lon, lat, off);
        return surf(lon, E.y + THREE.MathUtils.clamp(y, lower(e, k), Math.max(lower(e, k), upper(e, k))), off);
      })) as Moves,
      /** Lòng trắng mở rộng thêm khi ngạc nhiên. */
      white: ((lon, lat, off) => each((e) => {
        const [k, y] = [K(lon), lat - E.y];
        if (e === 'noi') return surf(lon, lat, off);
        if (e === 'ngac') return surf(lon, E.y + (y - E.tilt * k) * (y > E.tilt * k ? 1.17 : 1.09) + E.tilt * k, off);
        return surf(lon, E.y + THREE.MathUtils.clamp(y, lower(e, k), Math.max(lower(e, k), upper(e, k))), off);
      })) as Moves,
      /** Mi và mí trên; `v` = 0 ở mép mí, 1 ở chỗ dính vào da. */
      lid: ((lon, lat, off, v = 0) => each((e) => surf(lon, lat + (upper(e, K(lon)) - plain(K(lon))) * (1 - v), off))) as Moves,
      lash: ((lon, lat, off, v = 0) => each((e) => surf(lon, e === 'nham' ? E.y + upper(e, K(lon)) + (v - 0.5) * 0.034 * (1.15 - K(lon) ** 2) : lat + upper(e, K(lon)) - plain(K(lon)), off))) as Moves,
      under: ((lon, lat, off, v = 0) => each((e) => surf(lon, e === 'nham' ? E.y + lower(e, K(lon)) + (v - 0.5) * 0.008 : lat + lower(e, K(lon)) - bot(K(lon)), off))) as Moves,
    };
  };

  // ---------- Miệng ----------
  const dip = (lon: number) => Math.pow(Math.max(0, 1 - (lon / (W * 0.98)) ** 2), 0.6);
  /** `side` 1 là môi trên, -1 là môi dưới; khe miệng thì mép trên theo môi trên, mép dưới theo môi dưới. */
  const lip = (side: (v: number) => number): Moves => (lon, lat, off, v = 0) => each((e) => {
    const [a, b, d] = flow(e, lon, lat, 0);
    return surf(a, b + OPEN[e] * dip(lon) * (side(v) > 0 ? 0.02 : -DROP), off + d);
  });
  const upperLip = lip(() => 1);
  const lowerLip = lip(() => -1);
  const gap = lip((v) => (v > 0.5 ? 1 : -1));

  /** Sợi râu, lông mày rời: đi theo mảng da ngay dưới nó. */
  const follow = (C: THREE.Vector3, r: [number, number, number]) => (p: THREE.Vector3) => {
    const d = p.clone().sub(C).divide(new THREE.Vector3(...r)).normalize();
    const [lon, lat] = [Math.atan2(d.x, d.z), Math.asin(THREE.MathUtils.clamp(d.y, -1, 1))];
    const base = surf(lon, lat);
    return skin(lon, lat, 0).map((q) => q.sub(base).add(p));
  };
  return { skin, eye, upperLip, lowerLip, gap, follow };
}
export type FaceMoves = ReturnType<typeof moves>;

/** Cho cả khối vừa nặn một hình phụ bằng hàm đổi chỗ từng điểm. */
export const bend = (p: Sculpt, f: (e: Shape, q: THREE.Vector3) => THREE.Vector3) => p.express((q) => SHAPES.map((e) => f(e, q.clone())));
