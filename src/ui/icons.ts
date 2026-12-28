import type { CdKey } from '../core/world.ts';

const svg = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;

/** Hình chiêu, vẽ theo lối hoa văn khắc: nét thẳng, tam giác răng cưa. */
export const ICONS: Record<CdKey | 'master', string> = {
  dodge: svg('<path d="M8 33l10-9-10-9M19 33l10-9-10-9M30 33l10-9-10-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="miter"/>'),
  q: svg('<path d="M25 5c3 8-7 11-4 18 3-1 4-4 4-7 7 5 11 11 9 18-1 6-6 9-11 9s-11-4-11-11c0-6 4-9 6-14 2-4 4-8 7-13z" fill="currentColor"/><path d="M24 40c-4 0-6-3-5-6 1-3 4-4 4-8 4 3 7 6 6 10-1 3-3 4-5 4z" fill="var(--ink)"/>'),
  e: svg('<path d="M24 30l3 5h-6zM24 18v0" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="3.4"><path d="M15 34a9 9 0 0 1 18 0M9.500 34a14.500 14.500 0 0 1 29 0M4 34a20 20 0 0 1 40 0"/></g><path d="M4 40h40" stroke="currentColor" stroke-width="3.400"/>'),
  r: svg('<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3.4"/><circle cx="24" cy="24" r="11.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 15l2.200 5.400 5.700-1.900-3 5.100 4.800 3.300-5.900.9.300 5.900L24 29.400l-4.100 4.300.3-5.900-5.900-.9 4.800-3.300-3-5.100 5.700 1.900z" fill="currentColor"/>'),
  f: svg('<path d="M3 27l15-5c1-4 5-5 8-3L33 5l3 14 9 2-9 3 6 9-13-5c-4 3-8 3-11-1z" fill="currentColor"/>'),
  master: svg('<path d="M9 41L33 17" stroke="currentColor" stroke-width="5"/><circle cx="36" cy="13" r="8" fill="currentColor"/><path d="M12 32l5 5M17 27l5 5" stroke="var(--ink)" stroke-width="2.500"/>'),
};
