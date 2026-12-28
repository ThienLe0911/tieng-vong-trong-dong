import type * as THREE from 'three';
import { Shape, ball, box, cone, cyl } from './geo.ts';
import { TorusGeometry } from 'three';

const PI = Math.PI;
const ring = (r: number, t: number, n = 14, arc = PI * 2) => new TorusGeometry(r, t, 5, n, arc);

const drum = (s: Shape, x: number, y: number, z: number, r: number, h: number, c = '#8a6230', d = '#5e4120') => {
  s.add(cyl(r * 0.92, r * 0.72, h * 0.45, 10), c, [x, y + h * 0.76, z]);
  s.add(cyl(r * 0.72, r * 0.98, h * 0.55, 10), d, [x, y + h * 0.28, z]);
  s.add(cyl(r, r, h * 0.08, 12), '#b98a42', [x, y + h, z]);
};

/** Hình của từng loại cảnh vật ở tỉ lệ 1; gốc ở mặt đất. Khớp bán kính, chiều cao cản trong levels.ts. */
export const PROPS: Record<string, () => THREE.BufferGeometry> = {
  // ----- Rừng -----
  cay: () => {
    const s = new Shape().add(cyl(0.55, 0.95, 9, 8), '#4a3a2a', [0, 3.6, 0]);
    for (let i = 0; i < 6; i++) s.add(cone(0.34, 1.9, 5), '#3f3122', [Math.sin(i * 1.05) * 0.85, 0.3, Math.cos(i * 1.05) * 0.85], [Math.cos(i * 1.05) * 0.75, 0, -Math.sin(i * 1.05) * 0.75]);
    for (const [x, y, z, r, c] of [[0, 9.4, 0, 3.1, '#3d6a3c'], [1.9, 8.2, 0.7, 2.2, '#35603a'], [-1.8, 8.5, -0.6, 2.3, '#467540'], [0.3, 11.2, -0.4, 2.2, '#4f8046'], [-0.5, 7.8, 1.9, 1.7, '#315a36']] as const) s.add(ball(r, 1), c, [x, y, z], [0, x, 0], [1, 0.72, 1], 0.06);
    return s.rough(0.22).build();
  },
  da: () => new Shape().add(ball(1, 1), '#6d7268', [0, 0.25, 0], [0.2, 0, 0.1], [0.95, 0.85, 0.85], 0.07).add(ball(0.55, 0), '#5d6259', [0.6, 0.1, 0.4]).rough(0.18).build(),
  'nam-sang': () => {
    const s = new Shape();
    for (const [x, z, h, r] of [[0, 0, 0.55, 0.26], [0.28, 0.12, 0.34, 0.17], [-0.2, 0.2, 0.26, 0.14]] as const) s.add(cyl(0.05, 0.08, h, 5), '#cfe8c8', [x, h / 2, z]).add(ball(r, 1), '#7dffc0', [x, h, z], [0, 0, 0], [1, 0.6, 1], 0.03);
    return s.build();
  },
  'duong-xi': () => {
    const s = new Shape();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2;
      s.add(cone(0.1, 0.95, 3), i % 2 ? '#4f8a48' : '#3f7540', [Math.sin(a) * 0.36, 0.33, Math.cos(a) * 0.36], [Math.cos(a) * 1.05, 0, -Math.sin(a) * 1.05], [1, 1, 0.4]);
    }
    return s.build();
  },
  'goc-cay-rong': () => {
    const s = new Shape();
    // Gốc cây rỗng ruột, miệng hốc quay về +z.
    for (let i = 0; i < 9; i++) {
      const a = PI * 0.32 + (i / 8) * PI * 1.36;
      s.add(cyl(0.7, 1.05, 9, 6), '#4a3a2a', [Math.sin(a) * 2.7, 4, Math.cos(a) * 2.7 - 1.2]);
    }
    s.add(cyl(3.4, 3.2, 2.4, 10), '#3f3122', [0, 6.2, -1.2]);
    for (const [x, y, r] of [[0, 9, 3.6], [2.6, 7.8, 2.5], [-2.6, 8, 2.6]] as const) s.add(ball(r, 1), '#3d6a3c', [x, y, -1.4], [0, 0, 0], [1, 0.7, 1], 0.06);
    return s.rough(0.2).build();
  },
  // ----- Đầm -----
  coc: () => new Shape().add(cyl(0.17, 0.2, 3.2, 6), '#4d4338', [0, 0.8, 0]).add(cyl(0.24, 0.24, 0.12, 6), '#6b5a44', [0, 2.1, 0]).build(),
  lau: () => {
    const s = new Shape();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.08 + i * 0.035;
      const h = 1.2 + ((i * 0.618) % 1) * 0.8;
      s.add(cone(0.035, h, 3), i % 2 ? '#5a7a5a' : '#476a55', [Math.sin(a) * r, h / 2 - 0.3, Math.cos(a) * r], [Math.cos(a) * 0.14, 0, -Math.sin(a) * 0.14]);
      if (i % 3 === 0) s.add(cyl(0.05, 0.05, 0.28, 5), '#6b4a34', [Math.sin(a) * r * 1.5, h - 0.35, Math.cos(a) * r * 1.5]);
    }
    return s.build();
  },
  sen: () => {
    const s = new Shape();
    for (const [x, z, r] of [[0, 0, 0.5], [0.75, 0.25, 0.36], [-0.3, 0.7, 0.4]] as const) s.add(cyl(r, r * 0.9, 0.04, 8), '#3f7a5c', [x, 0.07, z]);
    for (let i = 0; i < 6; i++) s.add(cone(0.08, 0.3, 4), '#e8a8c8', [0.1 + Math.sin(i) * 0.09, 0.24, Math.cos(i) * 0.09], [Math.cos(i) * 0.5, 0, -Math.sin(i) * 0.5]);
    return s.build();
  },
  'den-xanh': () => new Shape().add(cyl(0.16, 0.2, 0.42, 7), '#7af0ff', [0, 2.7, 0], [0, 0, 0], 1, 0.02).add(cyl(0.22, 0.1, 0.1, 7), '#2f4a55', [0, 2.95, 0]).add(cyl(0.1, 0.18, 0.08, 7), '#2f4a55', [0, 2.46, 0]).add(cone(0.05, 0.4, 4), '#7af0ff', [0, 2.2, 0], [PI, 0, 0]).build(),
  'cay-kho': () => {
    const s = new Shape().add(cyl(0.22, 0.5, 6.4, 6), '#2c3336', [0, 2.6, 0], [0, 0, 0.07]);
    for (const [y, a, l] of [[3.6, 0.8, 2.6], [4.4, -0.9, 2.2], [5, 0.5, 1.9], [5.4, -0.4, 1.8]] as const) s.add(cone(0.14, l, 5), '#262d30', [Math.sin(a) * l * 0.42, y + Math.cos(a) * l * 0.4, y % 1 - 0.5], [0, 0, -a]);
    return s.rough(0.1).build();
  },
  'nha-san': () => {
    const s = new Shape();
    for (const x of [-2.6, 0, 2.6]) for (const z of [-1.9, 1.9]) s.add(cyl(0.14, 0.17, 4, 6), '#4a3a2c', [x, 1, z]);
    s.add(box(6.4, 0.22, 4.9), '#5e4a36', [0, 2.75, 0]);
    s.add(box(5.4, 1.9, 0.14), '#6e5840', [0, 3.8, -1.9]).add(box(0.14, 1.9, 3.9), '#66513b', [-2.7, 3.8, 0]).add(box(0.14, 1.9, 3.9), '#66513b', [2.7, 3.8, 0]);
    s.add(box(1.9, 1.9, 0.14), '#6e5840', [-1.75, 3.8, 1.9]).add(box(1.9, 1.9, 0.14), '#6e5840', [1.75, 3.8, 1.9]);
    s.add(box(1.5, 1.7, 0.05), '#0e1416', [0, 3.7, 1.86]);
    for (const k of [1, -1]) s.add(box(7.2, 0.2, 3.7), '#5a4c30', [0, 5.75, 1.5 * k], [0.72 * k, 0, 0], 1, 0.08);
    s.add(cyl(0.12, 0.12, 7.4, 5), '#463922', [0, 6.95, 0], [0, 0, PI / 2]);
    for (const x of [-3.6, 3.6]) for (const k of [1, -1]) s.add(cone(0.1, 1.3, 4), '#463922', [x, 7.3, 0.35 * k], [0.45 * k, 0, 0]);
    s.add(box(0.12, 3.2, 0.12), '#4a3a2c', [-0.4, 1.3, 3], [-0.5, 0, 0]).add(box(0.12, 3.2, 0.12), '#4a3a2c', [0.4, 1.3, 3], [-0.5, 0, 0]);
    for (let i = 0; i < 5; i++) s.add(box(0.9, 0.08, 0.16), '#5e4a36', [0, 0.35 + i * 0.5, 3.5 - i * 0.27]);
    return s.build();
  },
  // ----- Ghềnh -----
  'da-den': () => new Shape().add(cone(1.5, 6.6, 6), '#33383e', [0, 1.6, 0], [0.06, 0.4, 0.08], 1, 0.06).add(cone(1.1, 4.4, 5), '#2b3035', [0.8, 0.7, 0.5], [0.1, 0, -0.2], 1, 0.06).add(cone(0.9, 3.4, 5), '#3c4248', [-0.7, 0.4, 0.6], [0.15, 0, 0.25], 1, 0.06).rough(0.25).build(),
  'cot-buom': () => new Shape().add(cyl(0.16, 0.26, 11, 6), '#4a4038', [0, 2.6, 0], [0.1, 0, 0.2]).add(cyl(0.09, 0.09, 4.6, 5), '#4a4038', [-1, 5.6, 0.3], [0, 0, PI / 2 + 0.25]).add(box(3.6, 2.7, 0.04), '#8a8578', [-0.9, 4.1, 0.38], [0.1, 0, 0.25]).build(),
  'xac-thuyen': () => {
    const s = new Shape();
    // Vỏ thuyền gãy đôi, lòng rỗng mở về +z.
    for (const x of [1, -1]) {
      for (let i = 0; i < 4; i++) s.add(box(0.16, 0.95, 8.2 - i * 0.4), i % 2 ? '#5a4a3a' : '#4c3e30', [(3.1 + i * 0.28) * x, 0.3 + i * 0.85, -1.6], [0, -0.06 * x, -0.3 * x], 1, 0.07);
      for (const z of [-4, -2, 0, 2]) s.add(box(0.24, 4.2, 0.24), '#3d3126', [3.5 * x, 1.7, z], [0, 0, -0.3 * x]);
    }
    s.add(cone(3.3, 4.2, 4), '#4c3e30', [0, 1.4, -6.4], [-PI / 2 - 0.15, 0, PI / 4], [1, 1, 0.75]);
    for (const z of [-4.2, -3.2]) s.add(box(7.4, 0.14, 0.9), '#6a5844', [0, 3.6, z], [0, 0.05, 0.03]);
    s.add(cyl(0.2, 0.26, 6.5, 6), '#4a3d30', [1.4, 4.2, -5.4], [0.25, 0, -0.5]);
    return s.build();
  },
  // ----- Lò đúc -----
  'chong-trong': () => {
    const s = new Shape();
    let y = -0.4;
    for (const [r, h, x, z, c] of [[1.2, 1.35, 0, 0, '#7a5428'], [1.05, 1.25, 0.12, -0.08, '#6b4822'], [1.1, 1.2, -0.1, 0.08, '#80592c'], [0.85, 1.0, 0.1, 0, '#5f8070']] as const) {
      drum(s, x, y, z, r, h, c);
      y += h + 0.02;
    }
    return s.rough(0.04).build();
  },
  'cot-da': () => new Shape().add(cyl(1.9, 2.6, 16, 7), '#3c2620', [0, 6, 0], [0, 0, 0.03], 1, 0.05).add(cone(1.6, 5, 6), '#472d25', [1.4, 1.5, 0.8], [0, 0, -0.2]).rough(0.5).build(),
  'manh-dong': () => new Shape().add(box(0.7, 0.06, 0.5), '#8a6230', [0, 0.05, 0], [0.1, 0.4, 0.05]).add(box(0.4, 0.05, 0.5), '#5f8070', [0.5, 0.04, 0.3], [0, 1, 0.1]).add(cyl(0.3, 0.34, 0.24, 8), '#6b4822', [-0.4, 0.08, 0.4], [1.2, 0, 0.3]).build(),
  'vach-dau-tay': () => {
    const s = new Shape().add(box(6, 4.6, 0.9), '#5a3d32', [0, 2, -0.2], [0, 0, 0], 1, 0.05);
    for (let i = 0; i < 6; i++) {
      const x = -2.4 + i * 0.96;
      const c = i === 5 ? '#f0b070' : '#c98a5a';
      s.add(box(0.26, 0.3, 0.03), c, [x, 2.05, 0.27]);
      for (let k = 0; k < 4; k++) s.add(box(0.05, 0.24, 0.03), c, [x - 0.105 + k * 0.07, 2.3, 0.27], [0, 0, (1.5 - k) * 0.08]);
      s.add(box(0.05, 0.18, 0.03), c, [x + 0.17, 2.1, 0.27], [0, 0, -0.7]);
      s.add(box(0.62, 0.16, 0.02), '#46302a', [x, 1.55, 0.26]);
    }
    return s.build();
  },
  'trong-lon': () => {
    const s = new Shape();
    drum(s, 0, -0.3, 0, 2.4, 4.6, '#80592c', '#5a3d1e');
    s.add(box(0.5, 2.2, 0.3), '#2a1a12', [0.9, 3.2, 2], [0, 0.4, 0.3]);
    for (const a of [0.8, 2.2, 3.9, 5.3]) s.add(ring(0.4, 0.08, 8), '#b98a42', [Math.sin(a) * 1.95, 2.6, Math.cos(a) * 1.95], [0, a, 0]);
    return s.rough(0.06).build();
  },
  'lo-lon': () => {
    const s = new Shape().add(cyl(2.6, 4.4, 9, 9), '#4a302a', [0, 4, 0], [0, 0, 0], 1, 0.06).add(cyl(1.8, 2.4, 3, 9), '#3a2520', [0, 9.6, 0]);
    s.add(box(2.6, 2.6, 0.6), '#2a1712', [0, 1.4, 4]).add(box(2.0, 2.0, 0.5), '#ff9a3c', [0, 1.3, 4.2], [0, 0, 0], 1, 0.02);
    s.add(cyl(4.6, 4.8, 0.7, 9), '#7a5428', [0, 5.4, 0]);
    return s.build();
  },
  // ----- Đài Im Lặng: bốn loại kỷ vật -----
  'ky-vat-0': () => {
    // Guốc mộc.
    const s = new Shape();
    for (const x of [-0.24, 0.24]) s.add(box(0.36, 0.1, 0.95), '#b98a5c', [x, 0.2, 0]).add(box(0.32, 0.18, 0.2), '#94683f', [x, 0.07, 0.26]).add(box(0.32, 0.22, 0.2), '#94683f', [x, 0.05, -0.32]).add(ring(0.17, 0.035, 8, PI), '#8b3a2b', [x, 0.24, 0.16]);
    return s.build();
  },
  'ky-vat-1': () => new Shape().add(cone(0.75, 0.5, 12), '#d8c48f', [0, 0.25, 0]).add(cyl(0.77, 0.75, 0.04, 12), '#a98d54', [0, 0.02, 0]).build(),
  'ky-vat-2': () => {
    const s = new Shape();
    for (const [i, a] of [0.1, 0.6, -0.4].entries()) s.add(box(0.7, 0.02, 0.48), '#f0e8d2', [i * 0.12, 0.04 + i * 0.03, i * 0.1], [0.04, a, 0]).add(box(0.12, 0.025, 0.12), '#a3412c', [i * 0.12 + 0.2, 0.055 + i * 0.03, i * 0.1], [0.04, a, 0]);
    return s.build();
  },
  'ky-vat-3': () => new Shape().add(cone(0.2, 0.34, 8), '#a3412c', [0, 0.16, 0], [PI, 0, 0]).add(cyl(0.24, 0.24, 0.14, 8), '#d3a04a', [0, 0.38, 0]).add(cyl(0.035, 0.035, 0.24, 5), '#7a4a2a', [0, 0.54, 0]).add(ball(0.16, 1), '#5f8f86', [0.5, 0.16, 0.2]).build(),
  'dao-may': () => new Shape().add(ball(2.6, 1), '#eef2f5', [0, -3, 0], [0, 0, 0], [1.5, 0.45, 1.1], 0.02).add(ball(1.7, 1), '#e2e8ec', [2.4, -3.2, 0.8], [0, 0, 0], [1.3, 0.45, 1], 0.02).add(ball(1.5, 1), '#f6f8f9', [-2.3, -3.1, -0.4], [0, 0, 0], [1.3, 0.5, 1], 0.02).build(),
  'khung-trong': () => {
    const s = new Shape();
    for (const x of [-2.4, 2.4]) s.add(cyl(0.3, 0.42, 5.4, 8), '#8d959c', [x, 2.2, 0]).add(ball(0.45, 1), '#a8752f', [x, 5, 0]);
    s.add(box(6.2, 0.4, 0.5), '#8d959c', [0, 4.7, 0]);
    s.add(ring(1.55, 0.2, 18), '#a8752f', [0, 2.7, 0]).add(ring(1.25, 0.06, 18), '#d3a04a', [0, 2.7, 0.1]);
    return s.build();
  },
  // ----- Làng -----
  tre: () => {
    const s = new Shape();
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9;
      const lean = 0.06 + i * 0.03;
      const h = 7 + ((i * 0.618) % 1) * 3;
      const x = Math.sin(a) * 0.45;
      const z = Math.cos(a) * 0.45;
      const r: [number, number, number] = [Math.cos(a) * lean, 0, -Math.sin(a) * lean];
      s.add(cyl(0.055, 0.085, h, 5), i % 2 ? '#7f9a48' : '#6b8a3e', [x + Math.sin(a) * lean * h * 0.5, h / 2 - 0.3, z + Math.cos(a) * lean * h * 0.5], r);
      for (let k = 0; k < 3; k++) s.add(cone(0.55, 1.7, 4), k % 2 ? '#86a94c' : '#6f9440', [x + Math.sin(a + k) * 0.6 + Math.sin(a) * lean * h, h * (0.62 + k * 0.15), z + Math.cos(a + k) * 0.6 + Math.cos(a) * lean * h], [0.5, k, 0.4], [1, 1, 0.35]);
    }
    return s.build();
  },
  co: () => {
    const s = new Shape();
    for (let i = 0; i < 6; i++) s.add(cone(0.05, 0.5, 3), i % 2 ? '#8c9a4c' : '#748a44', [Math.sin(i * 2.1) * 0.16, 0.2, Math.cos(i * 2.1) * 0.16], [Math.cos(i * 2.1) * 0.35, 0, -Math.sin(i * 2.1) * 0.35]);
    return s.build();
  },
  nha: () => {
    const s = new Shape().add(box(5.6, 0.4, 4.6), '#7d6a52', [0, 0.1, 0]);
    s.add(box(4.8, 2.5, 3.8), '#a9875c', [0, 1.5, 0], [0, 0, 0], 1, 0.04);
    s.add(box(1.2, 1.9, 0.1), '#3d2c1e', [0, 1.2, 1.92]).add(box(0.8, 0.7, 0.1), '#ffcf7a', [-1.6, 1.7, 1.92], [0, 0, 0], 1, 0.02).add(box(0.8, 0.7, 0.1), '#ffcf7a', [1.6, 1.7, 1.92], [0, 0, 0], 1, 0.02);
    for (const x of [-2.4, -0.75, 0.75, 2.4]) s.add(cyl(0.1, 0.12, 2.6, 6), '#5c4228', [x, 1.5, 2.1]);
    for (const k of [1, -1]) s.add(box(6.6, 0.28, 3.7), '#8c7440', [0, 3.6, 1.5 * k], [0.68 * k, 0, 0], 1, 0.08);
    s.add(cyl(0.16, 0.16, 6.7, 6), '#6b5830', [0, 4.75, 0], [0, 0, PI / 2]);
    return s.build();
  },
  'lo-duc': () => {
    const s = new Shape().add(cyl(1.0, 1.9, 2.8, 9), '#8a5a3e', [0, 1.3, 0], [0, 0, 0], 1, 0.07).add(cyl(0.45, 0.7, 1.4, 8), '#6e4632', [0, 3.2, 0]);
    s.add(box(1.1, 1.0, 0.4), '#3a2218', [0, 0.7, 1.55]).add(box(0.8, 0.7, 0.4), '#ff9a3c', [0, 0.62, 1.62], [0, 0, 0], 1, 0.02);
    s.add(cyl(0.34, 0.34, 1.0, 7), '#6b4a2c', [2.0, 0.5, 0.9]).add(cyl(0.34, 0.34, 1.0, 7), '#5e4026', [2.4, 0.5, 0.3]);
    s.add(cyl(1.2, 1.35, 0.2, 9), '#6e4632', [0, 2.5, 0]);
    return s.build();
  },
  chum: () => new Shape().add(cyl(0.34, 0.52, 0.5, 9), '#7a4a30', [0, 0.75, 0]).add(cyl(0.52, 0.34, 0.5, 9), '#6b3f28', [0, 0.25, 0]).add(cyl(0.38, 0.36, 0.1, 9), '#8a5638', [0, 1.03, 0]).build(),
  'den-long': () => new Shape().add(cyl(0.06, 0.08, 2.4, 6), '#5c4228', [0, 1.2, 0]).add(box(0.7, 0.07, 0.07), '#5c4228', [0.3, 2.35, 0]).add(ball(0.24, 1), '#ffb257', [0.58, 1.98, 0], [0, 0, 0], [1, 1.2, 1], 0.02).add(cyl(0.1, 0.1, 0.06, 6), '#a3412c', [0.58, 2.27, 0]).build(),
  'dai-trong': () => {
    const s = new Shape().add(cyl(6.6, 7.2, 1.7, 14), '#8d7a60', [0, 0.52, 0], [0, 0, 0], 1, 0.04).add(cyl(6.85, 6.85, 0.14, 14), '#a8752f', [0, 1.34, 0]);
    for (const a of [0.7, 2.44, 3.84, 5.58]) s.add(cyl(0.2, 0.24, 5.2, 7), '#7a3a28', [Math.sin(a) * 5.6, 3.6, Math.cos(a) * 5.6]);
    s.add(cone(8.2, 2.4, 4), '#6f5a34', [0, 7.2, 0], [0, PI / 4 + 0.05, 0], 1, 0.06).add(cone(4.4, 1.6, 4), '#7d673c', [0, 8.7, 0], [0, PI / 4 + 0.05, 0], 1, 0.06);
    return s.build();
  },
};
/** Phần tự sáng của vật: chỉ những màu này được phát sáng ban đêm. */
export const GLOWING = new Set(['nam-sang', 'den-xanh']);
