import { describe, expect, it } from 'vitest';
import { STEP } from '../../src/core/data/balance.ts';
import { newProgress, type Progress } from '../../src/core/progress.ts';
import { Session } from '../../src/core/session.ts';
import { Bot, type BotOptions } from '../../src/testing/bot.ts';

export function playThrough(progress: Progress, opt: Partial<BotOptions>, maxMinutes = 120, seed = 3) {
  const s = new Session(progress, seed);
  const bot = new Bot(opt);
  const log: { level: number; minutes: number; deaths: number }[] = [];
  let level = s.levelId;
  let start = 0;
  let deaths = 0;
  let n = 0;
  let swings = 0;
  let walking = 0;
  for (; n < (maxMinutes * 60) / STEP && s.phase !== 'ending'; n++) {
    s.step(bot.decide(s));
    for (const e of s.drain()) {
      if (e.type === 'playerDown') deaths++;
      if (e.type !== 'swing') continue;
      swings++;
      if (s.world.player.moving) walking++;
    }
    if (s.levelId !== level) {
      log.push({ level, minutes: ((n - start) * STEP) / 60, deaths });
      level = s.levelId;
      start = n;
      deaths = 0;
    }
  }
  log.push({ level, minutes: ((n - start) * STEP) / 60, deaths });
  return { s, log, minutes: (n * STEP) / 60, swings, walking };
}

const show = (r: ReturnType<typeof playThrough>) =>
  console.log(r.log.map((l) => `ải ${l.level}: ${l.minutes.toFixed(1)} phút, gục ${l.deaths}`).join(' | '), `| tổng ${r.minutes.toFixed(1)}`);

describe('Bot chơi trọn game bằng luật thật', () => {
  it('[GM-01][CT-04] thiếu Tiếng Vọng thì tới Kết 1', () => {
    const r = playThrough(newProgress(), { echoes: false });
    show(r);
    expect(r.s.phase).toBe('ending');
    expect(r.s.ending).toBe(1);
    expect(r.s.progress).toMatchObject({ cleared: [0, 1, 2, 3, 4, 5], echoes: [], endings: [1] });
  });
  it('[GM-02][CT-05] đủ bốn Tiếng Vọng thì tới Kết 2', () => {
    const r = playThrough(newProgress(), { echoes: true, hurry: false });
    show(r);
    expect(r.s.phase).toBe('ending');
    expect(r.s.ending).toBe(2);
    expect(r.s.progress).toMatchObject({ cleared: [0, 1, 2, 3, 4, 5], echoes: [1, 2, 3, 4], endings: [2] });
  });
  it.each([[false, 1], [true, 2]] as const)('[GM-01][GM-02][CD-12] vừa đi vừa đánh suốt trận (nhặt Tiếng Vọng: %s) thì vẫn tới Kết %i', (echoes, ending) => {
    const r = playThrough(newProgress(), { echoes, strafe: true }, 60);
    show(r);
    expect(r.s.phase).toBe('ending');
    expect(r.s.ending).toBe(ending);
    // Đánh trong lúc đi là phần lớn các đòn, không phải thỉnh thoảng.
    expect(r.walking / r.swings).toBeGreaterThan(0.8);
  });
});
