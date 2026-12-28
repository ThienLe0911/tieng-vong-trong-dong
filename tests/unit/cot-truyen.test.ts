import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CALL_NAME_HOLD, STEP } from '../../src/core/data/balance.ts';
import { LEVELS } from '../../src/core/data/levels.ts';
import { CALL_NAME, ENDING_1, ENDING_2, NIGHT, PROLOGUE, SCRIPTS, SPEAKERS, type Step } from '../../src/core/data/script.ts';
import { Cutscene, readTime } from '../../src/core/cutscene.ts';
import { noInput, type Input } from '../../src/core/input.ts';
import { LevelGeo } from '../../src/core/level.ts';
import { missingEchoes, newProgress, type Progress } from '../../src/core/progress.ts';
import { Session } from '../../src/core/session.ts';

const doc = readFileSync(new URL('../../docs/vision/kich-ban.md', import.meta.url), 'utf8');
const story = doc.slice(doc.indexOf('## 5.'), doc.indexOf('## 6.'));
const clean = (s: string) =>
  s
    .replace(/\*\([^)]*\)\*/g, ' ')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Lời thoại trong kịch bản: "**Tên:** lời", bỏ các dòng mô tả như "**Bối cảnh:**". */
const names = new Set(Object.values(SPEAKERS));
const docLines = [...story.matchAll(/^\*\*([^*:]+):\*\* (.+)$/gm)].filter((m) => names.has(m[1]!)).map((m) => `${m[1]}: ${clean(m[2]!)}`);
const all: Step[] = [PROLOGUE, NIGHT, ...[1, 2, 3, 4, 5].flatMap((l) => {
  const s = SCRIPTS[l]!;
  return [s.intro, ...Object.values(s.before), ...Object.values(s.after), s.echo, s.bossIntro, s.bossOutro];
}), ENDING_1, CALL_NAME, ENDING_2].flat();
const gameLines = all.filter((x) => x.k === 'line').map((x) => `${SPEAKERS[x.who]}: ${x.text}`);

function make(steps: Step[]) {
  const log: string[] = [];
  const geo = new LevelGeo(LEVELS[1]!);
  const c = new Cutscene(steps, { geo: () => geo, scene: () => log.push('scene'), fx: (f) => log.push(f), fade: () => log.push('fade') });
  const run = (seconds: number, input: Partial<Input> = {}) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++) c.step({ ...noInput(), ...input });
  };
  return { c, run, log };
}

describe('Lời thoại', () => {
  it('[CT-01] đúng nguyên văn, đúng người nói, đúng thứ tự và không thiếu câu nào', () => {
    expect(docLines.length).toBe(65);
    expect([...story.matchAll(/^\*\*(Bối cảnh|Quái):\*\*/gm)].length).toBe(10);
    expect(gameLines).toEqual(docLines);
  });
  it('[CT-01] câu ký ức của bốn Tiếng Vọng đúng nguyên văn', () => {
    const quotes = [...story.matchAll(/^\*\*Tiếng Vọng \d[^\n]*?"([^"]+)"/gm)].map((m) => m[1]);
    expect(quotes.length).toBe(4);
    expect([1, 2, 3, 4].map((l) => SCRIPTS[l]!.echo.find((x) => x.k === 'quote')).map((x) => x?.k === 'quote' && x.text)).toEqual(quotes);
  });
  it('[CT-01] lời dẫn lấy từ kịch bản, không tự thêm câu', () => {
    const src = clean(story).toLowerCase();
    for (const n of all) {
      if (n.k !== 'narr') continue;
      for (const part of n.text.split(/(?<=[.:]) /)) expect(src, part).toContain(part.toLowerCase().replace(/\.$/, ''));
    }
  });
  it('[CT-01] ghi chú diễn xuất giữ đúng như kịch bản', () => {
    for (const x of all) if (x.k === 'line' && x.note) expect(story).toContain(`*(${x.note})*`);
  });
});

describe('Chạy cảnh', () => {
  const line = (text: string): Step => ({ k: 'line', who: 'an', look: 'thuong', text });
  it('[CT-03] sang câu bằng một lần bấm; giữ phím không nhảy nhiều câu', () => {
    const { c, run } = make([line('một'), line('hai'), line('ba')]);
    run(0.3);
    run(1, { confirm: true });
    expect(c.caption?.text).toBe('hai');
    run(0.1);
    run(0.1, { confirm: true });
    expect(c.caption?.text).toBe('ba');
  });
  it('[CT-03] tự chuyển sau thời gian đọc, câu dài để lâu hơn', () => {
    const { c, run } = make([line('một'), line('hai')]);
    run(readTime('một') - 0.1);
    expect(c.caption?.text).toBe('một');
    run(0.2);
    expect(c.caption?.text).toBe('hai');
    expect(readTime('x'.repeat(120))).toBeGreaterThan(readTime('x'.repeat(40)));
  });
  it('[CT-03] giữ Enter bỏ qua cả cảnh nhưng trạng thái cuối vẫn đúng', () => {
    const { c, run, log } = make([line('một'), { k: 'put', id: 'dom', at: ['a', 1, 0] }, { k: 'go', id: 'dom', to: ['b', 0, 0], dur: 3 }, { k: 'fx', fx: 've' }, line('hai')]);
    run(0.3, { skipHeld: true });
    expect(c.done).toBe(false);
    run(1, { skipHeld: true });
    expect(c.done).toBe(true);
    const b = LEVELS[1]!.nodes['b']!;
    expect(c.actors.get('dom')).toMatchObject({ x: b.x, z: b.z });
    expect(log).toContain('ve');
  });
  it('[CT-05] Gọi tên: thả sớm thì tính lại từ đầu, giữ đủ lâu mới qua, không bỏ qua được', () => {
    const { c, run } = make([line('một'), { k: 'callName' }, line('NGÂN!')]);
    run(2, { skipHeld: true });
    expect(c.caption?.kind).toBe('call');
    run(5, { confirm: true, skipHeld: true });
    expect(c.caption?.kind).toBe('call');
    run(CALL_NAME_HOLD * 0.8, { fHeld: true });
    expect(c.call).toBeGreaterThan(0.7);
    run(0.1);
    expect(c.call).toBe(0);
    run(CALL_NAME_HOLD * 0.8, { fHeld: true });
    expect(c.caption?.kind).toBe('call');
    run(CALL_NAME_HOLD * 0.3, { fHeld: true });
    expect(c.caption?.text).toBe('NGÂN!');
  });
});

describe('Hướng dẫn và kết', () => {
  const at = (s: Session, seconds: number, input: Partial<Input> = {}) => {
    for (let i = 0; i < seconds / STEP; i++) s.step({ ...noInput(), ...input });
  };
  it('[CT-02] vào bước tập đi thì An quay mặt về phía vòng sáng, bấm tới là đến nơi', () => {
    const s = new Session(newProgress());
    at(s, 1, { skipHeld: true });
    const yaw = s.world.player.yaw;
    at(s, 6, { mx: Math.sin(yaw), mz: Math.cos(yaw), aim: yaw });
    expect(s.tutorial).toBe(1);
  });
  it('[CT-02] chỉ qua bước khi làm đúng', () => {
    const s = new Session(newProgress());
    at(s, 1, { skipHeld: true });
    expect(s.tutorial).toBe(0);
    at(s, 1, { attack: true, dodge: true, q: true });
    expect(s.tutorial).toBe(0);
    Object.assign(s.world.player, s.tutorialMark);
    at(s, 0.1);
    expect(s.tutorial).toBe(1);
    expect(s.world.enemies.length).toBe(3);
    s.world.enemies.length = 1;
    at(s, 0.1, { dodge: true });
    expect(s.tutorial).toBe(1);
    s.world.enemies.length = 0;
    at(s, 2);
    expect(s.tutorial).toBe(2);
    at(s, 1, { q: true });
    expect(s.tutorial).toBe(2);
    at(s, 0.1, { dodge: true });
    expect(s.tutorial).toBe(3);
    at(s, 6);
    expect(s.tutorial).toBe(3);
    at(s, 1, { q: true });
    expect(s.phase).toBe('scene');
    at(s, 1.2, { skipHeld: true });
    expect(s.levelId).toBe(1);
    expect(s.progress.cleared).toEqual([0]);
  });
  it('[CT-06] sau Kết 1, tìm đủ Tiếng Vọng rồi vào lại ải 5 thì Vô Thanh sang Gọi tên', () => {
    const p: Progress = { v: 1, cleared: [0, 1, 2, 3, 4, 5], echoes: [1, 2, 4], endings: [1], at: { level: 5, cp: 'start' } };
    expect(missingEchoes(p)).toBe(1);
    const s = new Session(p);
    s.enterLevel(3);
    at(s, 1.2, { skipHeld: true });
    Object.assign(s.world.player, { x: s.geo.node('echo').x, z: s.geo.node('echo').z });
    at(s, 0.1);
    at(s, 1.2, { skipHeld: true });
    expect(s.progress.echoes).toEqual([1, 2, 3, 4]);
    expect(s.progress.endings).toEqual([1]);
    s.enterLevel(5);
    expect(s.progress.cleared).toEqual([0, 1, 2, 3, 4, 5]);
    expect(missingEchoes(s.progress)).toBe(0);
  });
});
