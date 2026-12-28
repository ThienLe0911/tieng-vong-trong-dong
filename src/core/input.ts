/** Lệnh của người chơi trong một bước. `mx, mz` là hướng đi trong thế giới, dài tối đa 1. */
export interface Input {
  mx: number;
  mz: number;
  /** Hướng camera đang nhìn. */
  aim: number;
  attack: boolean;
  /** Nút đánh đang giữ: còn muốn đánh tiếp. */
  attackHeld: boolean;
  dodge: boolean;
  q: boolean;
  e: boolean;
  r: boolean;
  f: boolean;
  /** Phím F đang giữ (Gọi tên). */
  fHeld: boolean;
  /** Sang câu thoại kế. */
  confirm: boolean;
  /** Đang giữ phím bỏ qua cảnh. */
  skipHeld: boolean;
}

export const noInput = (): Input => ({
  mx: 0,
  mz: 0,
  aim: Math.PI,
  attack: false,
  attackHeld: false,
  dodge: false,
  q: false,
  e: false,
  r: false,
  f: false,
  fHeld: false,
  confirm: false,
  skipHeld: false,
});
