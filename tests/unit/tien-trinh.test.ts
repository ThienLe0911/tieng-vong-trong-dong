import { describe, expect, it } from 'vitest';
import { hasMaster, hasSkill, isFresh, levelOpen, newProgress, parseProgress, serialize, withCleared, withEcho, withEnding, withPoint } from '../../src/core/progress.ts';
import { Session } from '../../src/core/session.ts';

describe('Tiến trình', () => {
  it('[ML-06] ghi rồi đọc lại giữ nguyên điểm lưu, chiêu và Tiếng Vọng', () => {
    const p = withPoint(withEcho(withCleared(withCleared(withCleared(newProgress(), 0), 1), 2), 2), 3, 'cp');
    const q = parseProgress(serialize(p))!;
    expect(q).toEqual(p);
    const s = new Session(q);
    expect(s.levelId).toBe(3);
    expect(s.world.unlocks).toEqual({ e: true, r: true, f: false, master: false });
    const n = s.geo.node('cp');
    expect([s.world.player.x, s.world.player.z]).toEqual([n.x, n.z]);
  });
  it.each([
    ['rỗng', null],
    ['không phải JSON', '{oops'],
    ['null', 'null'],
    ['sai phiên bản', '{"v":2,"cleared":[],"echoes":[],"endings":[],"at":{"level":0,"cp":"start"}}'],
    ['ải lạ', '{"v":1,"cleared":[99],"echoes":[],"endings":[],"at":{"level":0,"cp":"start"}}'],
    ['ải chưa mở', '{"v":1,"cleared":[],"echoes":[],"endings":[],"at":{"level":4,"cp":"start"}}'],
    ['thiếu trường', '{"v":1}'],
    ['Tiếng Vọng sai kiểu', '{"v":1,"cleared":[],"echoes":"1","endings":[],"at":{"level":0,"cp":"start"}}'],
    ['Màn Câm khi thiếu Tiếng Vọng', '{"v":1,"cleared":[0,1,2,3,4],"echoes":[1],"endings":[],"at":{"level":5,"cp":"man-cam"}}'],
  ])('[ML-07] dữ liệu hỏng (%s) thì coi như chưa có', (_n, raw) => {
    expect(parseProgress(raw)).toBeNull();
  });
  it('[ML-08] chỉ mở ải đã tới; chơi lại không mất tiến trình', () => {
    let p = newProgress();
    expect([0, 1, 2].map((l) => levelOpen(p, l))).toEqual([true, false, false]);
    for (const l of [0, 1, 2, 3, 4]) p = withCleared(p, l);
    p = withEnding(p, 1);
    const s = new Session(p);
    s.enterLevel(1);
    expect(s.progress.cleared).toEqual([0, 1, 2, 3, 4, 5]);
    expect(s.progress.endings).toEqual([1]);
    expect(s.world.unlocks).toEqual({ e: true, r: true, f: true, master: true });
  });
  it('[ML-08] mở khóa theo đúng thứ tự', () => {
    let p = newProgress();
    const now = () => [hasSkill(p, 'q'), hasSkill(p, 'e'), hasSkill(p, 'r'), hasSkill(p, 'f'), hasMaster(p)].map(Number).join('');
    const seen = [now()];
    for (const l of [0, 1, 2, 3, 4]) seen.push(((p = withCleared(p, l)), now()));
    expect(seen).toEqual(['10000', '10000', '11000', '11100', '11110', '11111']);
  });
  it('[ML-10] tiến trình mới tinh thì không cần hỏi xác nhận', () => {
    expect(isFresh(newProgress())).toBe(true);
    expect(isFresh(withCleared(newProgress(), 0))).toBe(false);
  });
});
