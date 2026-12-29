/** Mọi con số cân bằng của game. Thời gian tính bằng giây, khoảng cách bằng mét. */

export const STEP = 1 / 60;

export const PLAYER = {
  hp: 100,
  speed: 6.2,
  radius: 0.45,
  /** Bất tử sau khi trúng đòn. */
  hurtGuard: 0.7,
  hurtStun: 0.26,
  /** Lệnh bấm sớm được nhớ trong khoảng này. */
  buffer: 0.28,
  /** Tự hướng vào mục tiêu gần khi đánh. */
  aimRange: 4.6,
  aimHalf: 1.35,
};

export const COMBO = {
  /** Ngừng quá lâu thì quay về đòn 1. */
  window: 0.5,
  /** `move`: vừa đánh vừa đi thì còn bao nhiêu phần tốc độ chạy. */
  hits: [
    { dmg: 11, at: 0.14, dur: 0.36, range: 2.5, half: 1.15, knock: 1.2, lunge: 1.0, move: 0.7 },
    { dmg: 12, at: 0.14, dur: 0.38, range: 2.5, half: 1.25, knock: 1.2, lunge: 1.0, move: 0.7 },
    { dmg: 22, at: 0.24, dur: 0.62, range: 3.0, half: 1.5, knock: 9, lunge: 1.4, move: 0.45 },
  ],
};

export const SKILLS = {
  dodge: { cd: 1.5, dur: 0.38, dist: 5.2, guard: 0.38 },
  q: { cd: 5, dmg: 26, dash: 5.5, at: 0.3, dur: 0.58, radius: 2.7, knock: 3, burnDps: 6, burnTime: 3 },
  e: { cd: 9, dmg: 18, at: 0.26, dur: 0.55, radius: 6.5, knock: 18, stun: 1.6 },
  r: { cd: 14, time: 3, dur: 0.28 },
  f: { cd: 35, dmg: 130, dur: 0.55, delay: 0.95, radius: 5.5, range: 9, knock: 6, stun: 1.5 },
} as const;

/** Dùi của thầy (sau ải 4). */
export const MASTER = { dmg: 1.25, cd: 0.8 };

export const ENEMIES = {
  'ma-re': { name: 'Ma Rễ', hp: 46, speed: 2.1, turn: 5, radius: 0.6, dmg: 10, range: 2.1, windup: 0.62, recover: 0.8, cd: 1.3, heal: 5 },
  'nam-cam': { name: 'Nấm Câm', hp: 24, speed: 2.7, turn: 8, radius: 0.55, dmg: 20, range: 2.0, windup: 1.05, recover: 0, cd: 0, heal: 4, blast: 3.2 },
  'bong-cao': { name: 'Bóng Cáo', hp: 34, speed: 5.4, turn: 9, radius: 0.5, dmg: 9, range: 3.4, windup: 0.42, recover: 0.2, cd: 1.5, heal: 5, retreat: 0.9 },
  'linh-vo-oc': { name: 'Lính Vỏ Ốc', hp: 62, speed: 2.5, turn: 1.9, radius: 0.7, dmg: 13, range: 2.3, windup: 0.6, recover: 0.8, cd: 1.4, heal: 6, guardHalf: 1.2, broken: 3.5 },
  'tuong-dat': { name: 'Tượng Đất', hp: 135, speed: 1.9, turn: 2.2, radius: 0.95, dmg: 24, range: 3.2, windup: 1.1, recover: 1.1, cd: 1.6, heal: 9, blast: 3.4 },
  'hinh-nom': { name: 'Hình nộm rơm', hp: 40, speed: 0, turn: 0, radius: 0.5, dmg: 0, range: 0, windup: 1, recover: 0, cd: 0, heal: 0 },
} as const;
export type EnemyKind = keyof typeof ENEMIES;

/** Số quái được ra đòn cùng lúc, để người chơi còn đường né. */
export const MAX_ATTACKERS = 2;

/** Báo trước tối thiểu của mọi đòn boss (DB-01). */
export const MIN_TELL = 0.6;

export const BOSSES = {
  'moc-tinh': { name: 'Mộc Tinh', hp: 1350, radius: 1.9, speed: 1.4, turn: 1.7, gaps: [1.25, 1.0], phases: [0.5] },
  'ho-tinh': { name: 'Hồ Tinh', hp: 1550, radius: 0.8, speed: 4.2, turn: 6, gaps: [1.15, 1.0, 0.9], phases: [0.6, 0.25] },
  'ngu-tinh': { name: 'Ngư Tinh', hp: 1700, radius: 2.6, speed: 0, turn: 6, gaps: [0.9, 0.75], phases: [0.5] },
  'cu-tram': { name: 'Cụ Trầm, Giáp Đồng', hp: 2100, radius: 1.5, speed: 2.3, turn: 2.6, gaps: [1.15, 0.75], phases: [0.5] },
  'vo-thanh': { name: 'Vô Thanh', hp: 2800, radius: 0.7, speed: 3.6, turn: 6, gaps: [1.0, 0.9, 0.75], phases: [0.65, 0.3] },
  'man-cam': { name: 'Màn Câm', hp: 2600, radius: 2.8, speed: 1.1, turn: 1.6, gaps: [1.1, 1.0, 0.95, 0.9, 0.85], phases: [0.8, 0.6, 0.4, 0.2] },
} as const;
export type BossId = keyof typeof BOSSES;

export const BOSS_RULES = {
  /** Bất tử khi chuyển giai đoạn. */
  phaseTime: 1.6,
  /** Máu còn lại của Vô Thanh khi rẽ nhánh kết. */
  fork: 0.1,
  mocWeakMul: 2,
  mocWeakHalf: 1.1,
  waterReflectDmg: 90,
  waterStun: 4,
  tideStep: 1.3,
  tideMin: 9.5,
};

export const ALLY = { dmg: 9, every: 1.6, speed: 5 };

/** Giữ F bao lâu để Gọi tên. */
export const CALL_NAME_HOLD = 1.6;
export const SKIP_HOLD = 0.7;
export const RESPAWN_DELAY = 2.4;
/** Đốm chỉ về ngách giấu Tiếng Vọng bao nhiêu giây sau khi sạch bãi cạnh đó. */
export const ECHO_HINT = 6;
