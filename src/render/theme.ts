import type { Mood } from '../core/data/script.ts';
import type { Theme } from '../core/level.ts';

export interface Look {
  /** Trời: đỉnh, chân trời. */
  top: string;
  low: string;
  fog: string;
  /** Khoảng cách sương bắt đầu và đặc hẳn. */
  near: number;
  far: number;
  hemi: [sky: string, ground: string, k: number];
  sun: [color: string, k: number, dir: [number, number, number]];
  /** Đất: lối đi, rìa, xa. */
  ground: [string, string, string];
  /** Hạt bay trong không khí. */
  air: 'la' | 'dom-dom' | 'mua' | 'tan-lua' | 'suong';
  rim: string;
}

const LANG: Record<Mood, Partial<Look>> = {
  thuong: {},
  chieu: {},
  dem: { top: '#0b1224', low: '#26324f', fog: '#2a3550', near: 16, far: 72, hemi: ['#7f96cf', '#2a2430', 1.3], sun: ['#a9c0ff', 1.3, [-0.5, 1, 0.4]], air: 'suong', rim: '#8fa8e8' },
  sang: { top: '#6fa7cf', low: '#ffd9a0', fog: '#f0cf9f', near: 26, far: 100, hemi: ['#dcecff', '#8a6a45', 1.7], sun: ['#ffd08a', 3.0, [0.8, 0.7, -0.5]], air: 'dom-dom', rim: '#ffe0b0' },
  cho: { top: '#5fa3d6', low: '#d9ecf2', fog: '#cfe2e6', near: 34, far: 120, hemi: ['#e6f2ff', '#8a7650', 1.9], sun: ['#fff0d0', 3.0, [0.4, 1, 0.5]], air: 'dom-dom', rim: '#ffffff' },
  toi: { top: '#141a33', low: '#5a3f4a', fog: '#3a3044', near: 14, far: 60, hemi: ['#9a94c0', '#4a3424', 1.2], sun: ['#ffb060', 2.2, [0.3, 0.8, 0.7]], air: 'dom-dom', rim: '#ffb878' },
};

const BASE: Record<Theme, Look> = {
  lang: { top: '#3c4d7c', low: '#f0a25e', fog: '#cf8e63', near: 24, far: 92, hemi: ['#c4b8e0', '#6a4a30', 1.5], sun: ['#ffb26a', 3.0, [-0.8, 0.55, 0.35]], ground: ['#a4845a', '#74803f', '#4f6034'], air: 'dom-dom', rim: '#ffc890' },
  rung: { top: '#0f2a26', low: '#4f7a62', fog: '#44695a', near: 12, far: 58, hemi: ['#a9d6b8', '#2a3320', 1.5], sun: ['#e2f2b0', 2.0, [0.45, 1, 0.35]], ground: ['#6b6a45', '#46603a', '#2e4a30'], air: 'la', rim: '#a8e0b8' },
  dam: { top: '#070d1f', low: '#1d4a5e', fog: '#163c4e', near: 12, far: 60, hemi: ['#6fb8d8', '#142430', 1.35], sun: ['#8fd8ff', 1.7, [-0.4, 1, 0.5]], ground: ['#4a5148', '#36443c', '#22302f'], air: 'dom-dom', rim: '#6fe0ff' },
  ghenh: { top: '#2a333d', low: '#8996a0', fog: '#76838d', near: 16, far: 74, hemi: ['#c2d0dc', '#30363c', 1.6], sun: ['#dfe8f2', 1.7, [0.5, 1, -0.4]], ground: ['#5d6166', '#43484e', '#2f343a'], air: 'mua', rim: '#cfe2f2' },
  lo: { top: '#1a0b0a', low: '#8a3218', fog: '#5c2415', near: 14, far: 66, hemi: ['#ffb08a', '#5a1c10', 1.25], sun: ['#ffb070', 2.1, [-0.3, 1, -0.5]], ground: ['#6a4a3c', '#4f342b', '#35221e'], air: 'tan-lua', rim: '#ff9a50' },
  dai: { top: '#b9c6d2', low: '#eef2f4', fog: '#dde5ea', near: 20, far: 84, hemi: ['#ffffff', '#a9b4c0', 1.9], sun: ['#fff6e8', 2.0, [0.35, 1, 0.5]], ground: ['#c9ced2', '#b2bac1', '#98a3ad'], air: 'suong', rim: '#ffffff' },
};

export const lookOf = (theme: Theme, mood: Mood): Look => (theme === 'lang' ? { ...BASE.lang, ...LANG[mood] } : BASE[theme]);
