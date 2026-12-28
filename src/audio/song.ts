/** Bài hát của Đốm. Bốn nốt `lost` là bốn nốt nó quên, cũng là tên của Ngân. */
export interface Note {
  /** Bậc trong thang năm cung, 0 là nốt gốc. */
  step: number;
  beats: number;
  lost?: true;
}

const n = (step: number, beats: number): Note => ({ step, beats });
const lost = (step: number, beats: number): Note => ({ step, beats, lost: true });

export const SONG: Note[] = [
  n(2, 0.5), n(3, 0.5), n(4, 1), n(3, 0.5), n(2, 0.5), n(1, 1),
  n(2, 0.5), n(4, 0.5), n(5, 1), n(4, 1), n(3, 1),
  lost(5, 1), lost(7, 1), lost(6, 1), lost(5, 2),
];

/** Nốt thật sự được hát: `full` là bản đủ, ngược lại chỗ bốn nốt là khoảng lặng. */
export const sung = (full: boolean): Note[] => SONG.filter((x) => full || !x.lost);

/** Thang năm cung (cách quãng bằng nửa cung) và tần số của một bậc. */
export const PENTA = [0, 2, 5, 7, 9];
export const pitch = (step: number, root = 293.66): number => root * 2 ** ((PENTA[((step % 5) + 5) % 5]! + 12 * Math.floor(step / 5)) / 12);

export type Bed = 've' | 'lua' | 'song' | 'go' | 'gio' | 'mua' | 'nuoc' | 'de' | 'lo' | 'tho' | 'ran';

/** Nhạc nền theo ải; ải 5 không có nhạc. */
export interface Track {
  root: number;
  tempo: number;
  /** Bậc của câu đàn, null là nghỉ. */
  line: (number | null)[];
  pad: number[];
}
export const TRACKS: Record<number, Track | null> = {
  0: { root: 293.66, tempo: 76, line: [2, null, 3, 4, null, 3, 2, null, 1, null, 2, 0, null, null, null, null], pad: [0, 3] },
  1: { root: 220, tempo: 66, line: [0, null, null, 2, null, 3, null, null, 1, null, null, 0, null, null, null, null], pad: [0, 2] },
  2: { root: 196, tempo: 62, line: [4, null, 3, null, null, 1, null, null, 3, null, 2, null, null, 0, null, null], pad: [0, 3] },
  3: { root: 174.61, tempo: 72, line: [0, null, 0, 1, null, null, 3, null, 2, null, null, null, 1, null, 0, null], pad: [0, 2] },
  4: { root: 164.81, tempo: 80, line: [0, 0, null, 1, null, 0, null, 3, null, 2, null, 0, null, null, 1, null], pad: [0, 3] },
  5: null,
};

/** Âm thanh trả lại khi hạ từng loại quái. */
export const RETURNED: Record<string, string> = {
  'ma-re': 'tiếng ve',
  'nam-cam': 'tiếng ếch',
  'bong-cao': 'tiếng gió',
  'linh-vo-oc': 'tiếng chim biển',
  'tuong-dat': 'tiếng trẻ cười',
};
/** Bốn âm thanh trở lại trong trận Màn Câm, đúng thứ tự. */
export const RESTORED: { bed: Bed; name: string }[] = [
  { bed: 've', name: 'Tiếng ve trở lại' },
  { bed: 'lua', name: 'Tiếng lửa trở lại' },
  { bed: 'song', name: 'Tiếng sóng trở lại' },
  { bed: 'go', name: 'Tiếng gõ của thầy trở lại' },
];
