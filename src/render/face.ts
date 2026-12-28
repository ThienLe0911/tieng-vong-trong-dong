/** Sắc mặt: tên các hình phụ trong file GLB và cách trộn chúng cho từng tâm trạng. */
import type { Look } from '../core/data/script.ts';

/** nói, cười, buồn, giận, ngạc nhiên, nhắm mắt. Thứ tự này cũng là thứ tự trong file GLB. */
export const SHAPES = ['noi', 'cuoi', 'buon', 'gian', 'ngac', 'nham'] as const;
export type Shape = (typeof SHAPES)[number];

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
