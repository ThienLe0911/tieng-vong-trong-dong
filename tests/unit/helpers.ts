import { levelDef } from '../../src/core/data/levels.ts';
import { STEP } from '../../src/core/data/balance.ts';
import { World, type GameEvent, type Unlocks } from '../../src/core/world.ts';
import { noInput, type Input } from '../../src/core/input.ts';

export const ALL: Unlocks = { e: true, r: true, f: true, master: false };
export const NONE: Unlocks = { e: false, r: false, f: false, master: false };

export function makeWorld(level = 1, unlocks: Unlocks = ALL, seed = 7) {
  return new World(levelDef(level), unlocks, seed);
}

/** Chạy `seconds` giây; `input` chỉ áp dụng cho bước đầu nếu `once`. Trả về mọi sự kiện. */
export function run(w: World, seconds: number, input: Partial<Input> = {}, once = false): GameEvent[] {
  const out: GameEvent[] = [];
  const n = Math.max(1, Math.round(seconds / STEP));
  for (let i = 0; i < n; i++) {
    w.step({ ...noInput(), ...(once && i > 0 ? {} : input) });
    out.push(...w.drain());
  }
  return out;
}
export const tap = (w: World, input: Partial<Input>, seconds: number) => run(w, seconds, input, true);
