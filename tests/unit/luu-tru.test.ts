import { describe, expect, it } from 'vitest';
import { DEFAULTS, Saves, parseSettings, type Store } from '../../src/app/storage.ts';
import { newProgress, withCleared, withEcho } from '../../src/core/progress.ts';

const memory = (): Store => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe('Lưu trong trình duyệt', () => {
  it('[ML-03] cài đặt ghi rồi đọc lại giữ nguyên', () => {
    const store = memory();
    const s = { ...DEFAULTS, music: 0.15, shake: false };
    new Saves(store).saveSettings(s);
    expect(new Saves(store).loadSettings()).toEqual(s);
  });
  it('[ML-03] giá trị ngoài khoảng bị kẹp lại, giá trị sai kiểu dùng mặc định', () => {
    expect(parseSettings('{"master":9,"music":-3,"sfx":"to","mouse":0,"shake":"có"}')).toEqual({ ...DEFAULTS, master: 1, music: 0, mouse: 0.2 });
  });
  it.each([['rỗng', null], ['chữ rác', '{{{'], ['null', 'null'], ['mảng', '[]']])('[ML-07] cài đặt hỏng (%s) thì dùng mặc định', (_, raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULTS);
  });
  it('[ML-06] tiến trình ghi qua trình duyệt đọc lại đủ', () => {
    const store = memory();
    const p = withEcho(withCleared(newProgress(), 0), 1);
    new Saves(store).saveProgress(p);
    expect(new Saves(store).loadProgress()).toEqual(p);
  });
  it('[ML-07] trình duyệt chặn lưu thì không văng lỗi và báo được là không lưu được', () => {
    const deny = () => { throw new Error('bị chặn'); };
    const s = new Saves({ getItem: deny, setItem: deny, removeItem: deny });
    expect(s.loadProgress()).toBeNull();
    s.saveProgress(newProgress());
    expect(s.ok).toBe(false);
    expect(new Saves(null).ok).toBe(false);
  });
});
