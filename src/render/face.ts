/** Sắc mặt: tên các hình phụ trong file GLB và cách trộn chúng cho từng tâm trạng. */
import type { Look } from '../core/data/script.ts';

/** nói, cười, buồn, giận, ngạc nhiên, nhắm mắt. Thứ tự này cũng là thứ tự trong file GLB. */
export const SHAPES = ['noi', 'cuoi', 'buon', 'gian', 'ngac', 'nham'] as const;
export type Shape = (typeof SHAPES)[number];

/** Mặt của boss cao lớn: máy quay lúc boss nói nhắm vào đây chứ không lấy cả người. Mét, tính từ xương `bone` (không có thì từ gốc). */
export const BIG_FACE: Record<string, { bone?: string; at: [x: number, y: number, z: number]; far: number; up: number }> = {
  'moc-tinh': { bone: 'head', at: [0, 0.1, 0.4], far: 2.8, up: -0.8 },
  'ngu-tinh': { at: [0, 0.75, 2.6], far: 5.1, up: 0.8 },
};

export const LOOKS: Record<Look, Partial<Record<Shape, number>>> = {
  thuong: {},
  vui: { cuoi: 1 },
  am: { cuoi: 0.5 },
  buon: { buon: 1 },
  lo: { buon: 0.65, ngac: 0.3 },
  gian: { gian: 1 },
  quyet: { gian: 0.65 },
  ngac: { ngac: 1 },
  mia: { cuoi: 0.55, gian: 0.45 },
};
