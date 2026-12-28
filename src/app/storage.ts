import { parseProgress, serialize, type Progress } from '../core/progress.ts';

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  /** Độ nhạy chuột, 0.2..2. */
  mouse: number;
  shake: boolean;
}
export const DEFAULTS: Settings = { master: 0.8, music: 0.6, sfx: 0.8, mouse: 1, shake: true };

/** Phần của `Storage` mà game cần; test dùng bản giả. */
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const SAVE = 'tvtd.save';
const SETTINGS = 'tvtd.settings';

export function parseSettings(raw: string | null): Settings {
  const out = { ...DEFAULTS };
  if (!raw) return out;
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    const num = (k: 'master' | 'music' | 'sfx' | 'mouse', lo: number, hi: number) => {
      const v = o?.[k];
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(lo, Math.min(hi, v));
    };
    num('master', 0, 1);
    num('music', 0, 1);
    num('sfx', 0, 1);
    num('mouse', 0.2, 2);
    if (typeof o?.['shake'] === 'boolean') out.shake = o['shake'];
  } catch {
    // Dữ liệu hỏng thì dùng mặc định.
  }
  return out;
}

/** Đọc và ghi trong trình duyệt. Trình duyệt chặn lưu thì game vẫn chạy, chỉ là không nhớ. */
export class Saves {
  /** false khi trình duyệt không cho ghi. */
  ok = true;
  private store: Store | null;
  constructor(store: Store | null) {
    this.store = store;
    if (!store) this.ok = false;
  }
  private read(k: string): string | null {
    try {
      return this.store?.getItem(k) ?? null;
    } catch {
      this.ok = false;
      return null;
    }
  }
  private write(k: string, v: string) {
    try {
      this.store?.setItem(k, v);
    } catch {
      this.ok = false;
    }
  }
  loadProgress = (): Progress | null => parseProgress(this.read(SAVE));
  saveProgress = (p: Progress) => this.write(SAVE, serialize(p));
  loadSettings = (): Settings => parseSettings(this.read(SETTINGS));
  saveSettings = (s: Settings) => this.write(SETTINGS, JSON.stringify(s));
}

/** `localStorage` có thể ném lỗi ngay khi đọc thuộc tính. */
export function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
