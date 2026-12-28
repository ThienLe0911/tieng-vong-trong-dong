import { test as base, expect, type Page } from '@playwright/test';
import type { Progress } from '../../src/core/progress.ts';

/** Phần của móc kiểm thử mà các ca dùng tới. */
export interface HookState {
  screen: string;
  inMenu: boolean;
  phase: string;
  level: number;
  map: number;
  ending: number;
  progress: Progress;
  tutorial: number;
  time: number;
  player: { x: number; z: number; hp: number; state: string; cds: Record<string, number> };
  enemies: number;
  boss: { id: string; hp: number; phase: number; silent: boolean; state: string } | null;
  caption: { kind: string; text: string; who?: string } | null;
  audio: { running: string; music: boolean; hushed: boolean; beds: string[]; rms: number; volumes: Record<string, number>; master: number | null };
}

export class Game {
  readonly errors: string[] = [];
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
    page.on('pageerror', (e) => this.errors.push(e.message));
    // Cảnh báo hiệu năng của trình vẽ phần mềm không phải lỗi của game.
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels|GroupMarkerNotSet/.test(m.text()) && this.errors.push(m.text()));
  }

  async open(save?: Partial<Progress> | string | null, settings?: string) {
    if (save !== undefined || settings !== undefined) {
      // Chỉ đặt một lần, để lần tải lại trang sau đó đọc đúng dữ liệu game đã ghi.
      const raw = save === null || save === undefined ? null : typeof save === 'string' ? save : JSON.stringify({ v: 1, cleared: [], echoes: [], endings: [], at: { level: 0, cp: 'start' }, ...save });
      await this.page.addInitScript(([a, b]) => {
        if (sessionStorage.getItem('dat')) return;
        sessionStorage.setItem('dat', '1');
        if (a) localStorage.setItem('tvtd.save', a);
        if (b) localStorage.setItem('tvtd.settings', b);
      }, [raw, settings ?? null] as const);
    }
    await this.page.goto('./');
    await this.menu();
  }
  async menu() {
    await expect(this.button('Hướng dẫn')).toBeVisible({ timeout: 45_000 });
  }
  button(name: string | RegExp) {
    return this.page.getByRole('button', { name });
  }

  // ----- Chỉ dùng được ở bản e2e -----
  state(): Promise<HookState> {
    return this.page.evaluate(() => (window as never as { __TVTD__: { state(): never } }).__TVTD__.state());
  }
  hook<T>(body: string): Promise<T> {
    return this.page.evaluate(`(() => { const h = window.__TVTD__; const g = h.game; ${body} })()`) as Promise<T>;
  }
  /** Cho người chơi máy đánh qua luật chơi thật tới khi `until` đúng. */
  async run(until: string, opt: { echoes?: boolean; hurry?: boolean } = {}, limit = 260_000) {
    await this.hook(`h.bot(${JSON.stringify(opt)}, 0)`);
    let n = 0;
    while (n < limit) {
      const r = await this.hook<{ k: number; done: boolean; screen: string }>(`const k = h.advance(2500, ${JSON.stringify(until)}); const s = h.state(); return { k, done: !!(${until}), screen: s.screen };`);
      n += r.k;
      if (r.done) return n;
      if (r.k === 0) throw new Error(`Dừng ở màn "${r.screen}" khi chờ: ${until}`);
    }
    throw new Error(`Quá ${limit} bước khi chờ: ${until}`);
  }
}

/** Mọi ca đều tự kiểm [GM-03]: không có lỗi console. */
export const test = base.extend<{ game: Game; expectErrors: RegExp | null }>({
  expectErrors: [null, { option: true }],
  game: async ({ page, expectErrors }, use) => {
    const g = new Game(page);
    await use(g);
    expect(g.errors.filter((e) => !expectErrors?.test(e)), '[GM-03] không có lỗi console').toEqual([]);
  },
});
export { expect };
export const at = (level: number, cp: Progress['at']['cp'] = 'start', echoes: number[] = []): Partial<Progress> => ({ cleared: Array.from({ length: level }, (_, i) => i), echoes, at: { level, cp } });
