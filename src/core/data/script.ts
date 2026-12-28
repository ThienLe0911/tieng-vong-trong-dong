/**
 * Kịch bản dưới dạng dữ liệu. Lời thoại và lời dẫn lấy nguyên văn từ docs/vision/kich-ban.md;
 * test CT-01 đối chiếu từng câu.
 */
export type ActorId =
  | 'an' | 'dom' | 'tram' | 'bong-tram' | 'hang-xom' | 'vo-thanh' | 'ngan' | 'moc-tinh' | 'ho-tinh' | 'ngu-tinh' | 'cu-tram' | 'man-cam'
  | 'trong' | 'mam-com' | 'lang-1' | 'lang-2' | 'lang-3';
export type Mood = 'chieu' | 'dem' | 'sang' | 'cho' | 'toi' | 'thuong';
/** Vị trí tương đối so với một khoảng đất của bản đồ. */
export type Spot = [node: string, dx: number, dz: number];

/** Sắc mặt: bình thường, vui, dịu dàng, buồn, lo, giận, quyết tâm, ngạc nhiên, mỉa mai. */
export type Look = 'thuong' | 'vui' | 'am' | 'buon' | 'lo' | 'gian' | 'quyet' | 'ngac' | 'mia';
/** Một sắc mặt, hoặc hai nếu người nói đổi giọng giữa câu. */
export type LineLook = Look | readonly [Look, Look];

export type Step =
  | { k: 'line'; who: ActorId; text: string; look: LineLook; note?: string }
  | { k: 'narr'; text: string }
  /** `who`: người có mặt trong cảnh đang nói câu này. */
  | { k: 'quote'; text: string; who?: ActorId }
  /** Đổi sắc mặt người đang nghe, hoặc lúc không ai nói. */
  | { k: 'look'; id: ActorId; look: Look }
  | { k: 'letter'; ch: string }
  | { k: 'put'; id: ActorId; at: Spot; face?: ActorId | number; anim?: string; ghost?: boolean; y?: number; look?: Look }
  | { k: 'go'; id: ActorId; to: Spot; dur: number }
  | { k: 'anim'; id: ActorId; anim: string; dur?: number }
  | { k: 'hide'; id: ActorId }
  | { k: 'cam'; on: Spot | null; yaw?: number; dist?: number; h?: number }
  | { k: 'fx'; fx: string }
  | { k: 'wait'; t: number }
  | { k: 'fade' }
  | { k: 'scene'; level: number; mood: Mood }
  | { k: 'callName' }
  | { k: 'end' };

export const SPEAKERS: Partial<Record<ActorId, string>> = {
  an: 'An',
  dom: 'Đốm',
  tram: 'Cụ Trầm',
  'cu-tram': 'Cụ Trầm',
  'bong-tram': 'Bóng cụ Trầm',
  'hang-xom': 'Hàng xóm',
  'vo-thanh': 'Vô Thanh',
  ngan: 'Ngân',
  'moc-tinh': 'Mộc Tinh',
  'ho-tinh': 'Hồ Tinh',
  'ngu-tinh': 'Ngư Tinh',
};

const L = (who: ActorId, look: LineLook, text: string, note?: string): Step => (note ? { k: 'line', who, look, text, note } : { k: 'line', who, look, text });
const look = (id: ActorId, l: Look): Step => ({ k: 'look', id, look: l });
const N = (text: string): Step => ({ k: 'narr', text });
const fx = (name: string): Step => ({ k: 'fx', fx: name });
const wait = (t: number): Step => ({ k: 'wait', t });
const put = (id: ActorId, at: Spot, o: { face?: ActorId | number; anim?: string; ghost?: boolean; y?: number; look?: Look } = {}): Step => ({ k: 'put', id, at, ...o });
const go = (id: ActorId, to: Spot, dur: number): Step => ({ k: 'go', id, to, dur });
const anim = (id: ActorId, a: string, dur?: number): Step => (dur === undefined ? { k: 'anim', id, anim: a } : { k: 'anim', id, anim: a, dur });
const hide = (id: ActorId): Step => ({ k: 'hide', id });
const cam = (on: Spot | null, yaw = 0, dist = 8, h = 3): Step => ({ k: 'cam', on, yaw, dist, h });
const fade: Step = { k: 'fade' };

export const PROLOGUE: Step[] = [
  fade,
  put('an', ['start', -7.6, -1.5], { face: -1.9, anim: 'work' }),
  put('tram', ['start', -6.4, 1.4], { face: 'an' }),
  put('hang-xom', ['start', 5, 7], { face: 'tram' }),
  cam(['start', -7, -0.5], 0.75, 9, 3.4),
  fx('chieng'),
  N('Chạng vạng. Khói lò đúc. An kéo bễ, cụ Trầm gõ thử một chiếc chiêng nhỏ. Một bác hàng xóm đi ngang.'),
  cam(null),
  go('hang-xom', ['start', -3.6, 2.6], 2.4),
  L('hang-xom', ['vui', 'ngac'], 'An đấy à! Chào cả… ông… ông gì ấy nhỉ?'),
  anim('an', 'idle'),
  put('an', ['start', -7.2, -0.6], { face: 'hang-xom' }),
  L('an', 'ngac', 'Cụ Trầm! Bác ở cạnh nhà cụ bốn chục năm rồi đấy!'),
  L('hang-xom', 'am', 'Ừ nhỉ. Già rồi, lẩn thẩn quá.'),
  L('an', 'vui', 'Thầy xem, cả làng này đãng trí.', 'cười'),
  look('tram', 'buon'),
  anim('tram', 'knock', 1.2),
  fx('go:2'),
  L('tram', 'buon', '…Ừ. Đãng trí.', 'gõ hai nhịp chậm'),
  fade,
  hide('hang-xom'),
  put('tram', ['start', -8, 2.4], { face: 'an' }),
  put('an', ['start', 0, 9], { face: Math.PI }),
];

export const NIGHT: Step[] = [
  fade,
  { k: 'scene', level: 0, mood: 'dem' },
  put('an', ['start', 0, -9], { face: Math.PI }),
  put('trong', ['dai', 0, -1.5]),
  put('tram', ['dai', 0, 1.6], { face: Math.PI }),
  cam(['dai', 0, 0.4], 0.08, 9, 3),
  N('Đêm xuống. Cụ Trầm bước lên đài trống. Tiếng trống đầu tiên vang.'),
  anim('tram', 'atk1', 1),
  fx('trong'),
  wait(1.4),
  put('vo-thanh', ['dai', 0, -3.4], { face: 0 }),
  fx('hien'),
  N('Đến tiếng thứ hai, một bóng trắng đứng sẵn ở đó, đặt tay lên mặt trống. Mọi âm thanh tắt hẳn.'),
  fx('im'),
  wait(1),
  fx('vo-trong'),
  hide('trong'),
  N('Trống vỡ làm bốn, các mảnh bay về bốn hướng. Sương trắng tràn qua làng.'),
  fx('suong'),
  wait(0.8),
  fade,
  hide('tram'),
  hide('vo-thanh'),
  put('an', ['dai', 0, 3], { face: Math.PI, look: 'lo' }),
  put('dom', ['dai', 0, 0.6], { face: 'an', y: 0.1 }),
  cam(null),
  fx('co-tieng'),
  N('Âm thanh trở lại. Cụ Trầm biến mất. Dưới đất còn chiếc dùi trống và một con chim đồng đang lồm cồm bò dậy.'),
  L('dom', 'gian', 'Ái… Ai đánh rơi tôi thế? Ba trăm năm nằm yên trên mặt trống, chưa ai dám đánh rơi tôi!'),
  L('an', 'ngac', 'Con chim… biết nói.'),
  L('dom', 'mia', 'Con người biết nói. Đấy, tôi cũng ngạc nhiên này.'),
  L('an', 'lo', 'Thầy tôi đâu?'),
  L('dom', 'lo', 'Không biết. Nhưng tôi nghe được bốn mảnh trống. Mảnh gần nhất ở trong rừng, và nó đang khóc.'),
  anim('an', 'r', 0.9),
  L('an', 'quyet', 'Dẫn đường.', 'nhấc dùi'),
];

export interface LevelScript {
  intro: Step[];
  /** Cảnh chạy khi vừa vào khoảng quái thứ n (trước khi quái ra). */
  before: Record<number, Step[]>;
  /** Cảnh chạy khi vừa sạch khoảng quái thứ n. */
  after: Record<number, Step[]>;
  echo: Step[];
  bossIntro: Step[];
  bossOutro: Step[];
}

const echo = (scene: string, quote: string, ch: string, stage: Step[]): Step[] => [fade, fx('ky-uc'), ...stage, N(scene), { k: 'quote', text: quote, who: 'ngan' }, { k: 'letter', ch }, fade];
const NONE: LevelScript = { intro: [], before: {}, after: {}, echo: [], bossIntro: [], bossOutro: [] };

const RUNG: LevelScript = {
  ...NONE,
  intro: [
    fade,
    put('dom', ['start', 1.2, -1.4], { face: 'an', y: 1.5 }),
    L('an', 'lo', 'Im quá. Rừng mà không có tiếng ve.'),
    fx('hat-thieu'),
    L('dom', ['vui', 'ngac'], 'Tôi hát cho đỡ sợ nhé? Là la… hừm hừm… la… Quên mất bốn nốt rồi.'),
    L('an', 'mia', 'Bốn nốt mà cũng quên?'),
    L('dom', 'gian', 'Đấy là bốn nốt quan trọng nhất!'),
  ],
  after: {
    0: [
      fx('ve'),
      N('Một Ma Rễ tan đi, để lại tiếng ve kêu ran.'),
      L('an', 'ngac', 'Nó… là con ve?'),
      L('dom', 'am', 'Là tiếng của con ve. Cô trả lại cho nó rồi đấy.'),
    ],
  },
  echo: echo(
    'Bàn tay một cô gái khắc hình chim lên mặt trống còn nóng.',
    'Khắc thêm cánh cho mày, để có đi đâu mày cũng biết đường về.',
    'N',
    [put('trong', ['echo', 0.6, -1]), put('ngan', ['echo', -0.9, -0.6], { face: 'trong', ghost: true, anim: 'work', look: 'am' }), cam(['echo', 0, -0.8], -1.1, 5.4, 2.2)],
  ),
  bossIntro: [
    fade,
    put('an', ['boss', 0, 6.5], { face: Math.PI }),
    put('moc-tinh', ['boss', 0, -7.14], { face: 0, anim: 'phase' }),
    cam(['boss', 0, -6], 0.35, 13, 3.2),
    fx('dong-dat'),
    N('Cây chiên đàn giữa rừng cựa mình, nhổ rễ đứng dậy. Mảnh trống găm trong ngực.'),
    cam(null),
    anim('moc-tinh', 'idle'),
    L('moc-tinh', 'gian', 'TRẢ… LẠI… IM… LẶNG…'),
  ],
  bossOutro: [
    fade,
    put('an', ['boss', 0, 2], { face: Math.PI }),
    put('moc-tinh', ['boss', 0, -4.5], { face: 0, anim: 'kneel' }),
    fx('la-xanh'),
    N('Mộc Tinh quỳ xuống, lá xanh trở lại.'),
    L('moc-tinh', 'am', 'Ta mơ thấy mình câm… Cảm ơn, người đánh trống.'),
    L('an', 'am', 'Tôi là thợ đúc. Người đánh trống là thầy tôi.'),
    L('moc-tinh', 'buon', 'Lạ nhỉ. Người đánh trống ta nhớ… là một cô gái. Tên là… Ta là cây. Cây không quên. Vậy mà ta quên.'),
  ],
};

const DAM: LevelScript = {
  ...NONE,
  intro: [],
  before: {
    0: [
      fade,
      put('an', ['a', 0, -0.5], { face: Math.PI }),
      put('dom', ['a', 1.2, 0.4], { face: Math.PI, y: 1.5 }),
      put('bong-tram', ['a', 0, -4.3], { face: 'an', anim: 'sit' }),
      cam(['a', 0, -4], 0.5, 8.5, 3),
      N('Một ngôi nhà sáng đèn, có bóng cụ Trầm ngồi bên bếp.'),
      cam(null),
      L('an', 'vui', 'Thầy!'),
      L('bong-tram', 'am', 'An về rồi à. Ngồi xuống. Không phải đi đâu nữa.'),
      L('dom', 'lo', 'An. Thầy cô gõ nhịp trước khi nói. Người này không gõ.'),
      L('an', ['buon', 'quyet'], '…Ừ. Tôi biết.', 'siết dùi'),
      fx('nha-tan'),
      hide('bong-tram'),
      N('Căn nhà tan thành sương. Bóng Cáo lao ra.'),
    ],
  },
  echo: echo(
    'Cô gái đứng giữa chợ, người qua lại bước xuyên qua cô.',
    'Mẹ ơi. Mẹ. Con đây mà.',
    'G',
    [
      put('ngan', ['echo', 0, 0], { face: 0.4, ghost: true, look: 'buon' }),
      put('lang-1', ['echo', -3.2, 0.5], { face: 1.57, ghost: true, anim: 'walk' }),
      put('lang-2', ['echo', 3.2, -0.4], { face: -1.57, ghost: true, anim: 'walk' }),
      go('lang-1', ['echo', 3.2, 0.3], 9),
      go('lang-2', ['echo', -3.2, -0.2], 9),
      cam(['echo', 0, 0], 0.2, 3.7, 1.7),
    ],
  ),
  bossIntro: [
    fade,
    put('an', ['boss', 0, 6], { face: Math.PI }),
    put('ho-tinh', ['boss', 0, -7.14], { face: 0, look: 'mia' }),
    L('ho-tinh', 'mia', 'Cô bé đánh thức cả đầm của ta chỉ để tìm một ông già? Cô có chắc mình còn nhớ mặt ông ta không?'),
    L('an', 'quyet', 'Râu bạc. Tay đen. Nấu cơm lúc nào cũng khê. Nhớ rõ.'),
    L('ho-tinh', 'mia', 'Vậy thì nhớ cho kỹ. Sắp chẳng còn ai nhớ hộ cô đâu.'),
  ],
  bossOutro: [
    fade,
    put('an', ['boss', 0, 2.4], { face: Math.PI }),
    put('dom', ['boss', 1.3, 2.6], { face: Math.PI, y: 1.5 }),
    put('ho-tinh', ['boss', 0, -1.6], { face: 0 }),
    fx('lua-am'),
    N('Lửa xanh chuyển thành lửa ấm.'),
    L('ho-tinh', 'gian', 'Ta lừa được cả thiên hạ, vậy mà có kẻ xóa được trí nhớ của ta. Bực thật.'),
    L('an', 'ngac', 'Kẻ nào? Người phủ khăn trắng?'),
    L('ho-tinh', 'lo', 'Người phủ khăn trắng không xóa của ai cả. Người ấy bị xóa. Cô nên tự hỏi chiếc trống ăn gì để kêu to đến thế.'),
    L('dom', 'lo', '…Tôi không thích câu đó.', 'nhỏ giọng'),
  ],
};

const GHENH: LevelScript = {
  ...NONE,
  intro: [
    fade,
    put('dom', ['start', 1.2, -1.4], { face: 'an', y: 1.5 }),
    L('an', 'lo', 'Đốm. Bác hàng xóm quên tên thầy. Không phải đãng trí, đúng không?'),
    L('dom', 'buon', 'Tôi nằm trên mặt trống. Tôi thấy tay người đánh, không bao giờ thấy mặt. Có nhiều đôi tay lắm, An ạ. Tôi chưa từng hỏi họ đi đâu.'),
    L('an', 'lo', 'Sao không hỏi?'),
    L('dom', 'buon', 'Vì tôi sợ câu trả lời.'),
  ],
  echo: echo(
    'Cô gái đánh trống giữa bão, tay rớm máu, thuyền chài lần lượt cập bờ.',
    'Về hết chưa? Còn ai ngoài kia không? Vậy tôi đánh thêm một đêm nữa.',
    'Â',
    [put('trong', ['echo', 0.8, -0.3]), put('ngan', ['echo', -0.8, 0], { face: 'trong', ghost: true, anim: 'work', look: 'lo' }), cam(['echo', 0, 0], -1.3, 5, 1.9)],
  ),
  bossIntro: [
    fade,
    put('an', ['boss', 0, 6], { face: Math.PI }),
    cam(['boss', 0, -13], 0.3, 15, 4.5),
    fx('xoay-nuoc'),
    N('Mặt biển lõm xuống thành xoáy. Đầu cá khổng lồ trồi lên, mảnh trống găm trên trán.'),
    put('ngu-tinh', ['boss', 0, -16.2], { face: 0 }),
    fx('dong-dat'),
    wait(0.6),
    cam(null),
    L('ngu-tinh', 'gian', 'BIỂN. PHẢI. NGỦ.'),
  ],
  bossOutro: [
    fade,
    put('an', ['boss', 0, -4], { face: Math.PI }),
    put('ngu-tinh', ['boss', 0, -15.4], { face: 0 }),
    fx('song-ve'),
    N('Tiếng sóng ùa về.'),
    L('ngu-tinh', 'buon', 'BA ĐÊM. MỘT NGƯỜI. ĐÁNH TRỐNG. BA ĐÊM.'),
    L('an', 'ngac', 'Rồi người đó đi đâu?'),
    L('ngu-tinh', 'buon', 'KHÔNG ĐI. VẪN ĐỨNG ĐÓ. KHÔNG AI THẤY.'),
    cam(['boss', 0, -4], 0.6, 3.4, 1.7),
    look('an', 'lo'),
    N('An nhìn xuống chiếc dùi trong tay mình.'),
  ],
};

const LO: LevelScript = {
  ...NONE,
  intro: [
    fade,
    put('an', ['start', 4.6, -1.8], { face: 1.57 }),
    put('dom', ['start', 4.3, 0.2], { face: 1.57, y: 1.6 }),
    cam(['start', 6, -1.6], -1.1, 6.4, 2.4),
    N('Trên vách là một hàng dấu tay, dưới mỗi dấu có một chỗ khắc tên đã mòn nhẵn.'),
    L('an', 'lo', 'Dấu tay những người đánh trống. Tên bị mài hết rồi.'),
    L('dom', 'buon', 'Không ai mài cả. Chữ cũng quên họ.'),
    cam(['start', 7, -3], -1.5, 3.6, 2),
    N('Dấu tay cuối cùng còn mới. Tên chỉ còn đọc được một nửa: "Tr…"'),
    cam(['start', 4.6, -1.8], 1.2, 3.6, 1.9),
    L('an', ['ngac', 'buon'], '…Thầy.'),
  ],
  echo: echo(
    'Cô gái đứng trước trống, khăn trắng phủ dần lên người.',
    'Tôi không cần được cảm ơn. Tôi chỉ muốn có ai đó gọi tôi về ăn cơm.',
    'N',
    [put('trong', ['echo', 0, -1.8]), put('ngan', ['echo', 0, 0.2], { face: 'trong', ghost: true, look: 'buon' }), cam(['echo', 0, -0.4], 1.2, 5.4, 2), fx('khan-phu')],
  ),
  bossIntro: [
    fade,
    put('an', ['boss', 0, 6], { face: Math.PI }),
    put('cu-tram', ['boss', 0, -7.14], { face: 0, anim: 'kneel' }),
    cam(['boss', 0, -6.4], 0.4, 9, 2.6),
    N('Một bộ giáp đồng khổng lồ quỳ bên lò. Bên trong là cụ Trầm, mảnh trống thứ tư ghì trên ngực. Cụ đã tự ôm lấy mảnh trống để giữ Màn Câm lại trong núi.'),
    cam(null),
    L('an', 'lo', 'Thầy! Con đây! An đây!'),
    fx('go:2'),
    L('cu-tram', 'lo', '…Đừng… lại gần… con.', 'gõ hai nhịp chậm lên giáp'),
    anim('cu-tram', 'phase', 1.6),
    fx('dong-dat'),
    N('Mắt giáp sáng trắng. Giáp đứng dậy.'),
  ],
  bossOutro: [
    fade,
    put('an', ['boss', 0.9, 0], { face: 'tram', anim: 'kneel', look: 'buon' }),
    put('tram', ['boss', -0.5, 0], { face: 1.57, anim: 'sit', look: 'lo' }),
    cam(['boss', 0.1, 0], 0.5, 5, 2),
    N('Giáp vỡ. An đỡ cụ. Cụ mở miệng nhưng không còn tiếng.'),
    cam(null),
    L('an', 'buon', 'Thầy biết từ đầu. Biết là đánh trống thì sẽ bị quên. Sao thầy không nói?'),
    fx('go:3'),
    look('tram', 'am'),
    N('Cụ Trầm gõ nhịp lên mu bàn tay An.'),
    { k: 'quote', text: 'Vì con sẽ giành đánh thay.' },
    L('an', ['buon', 'vui'], 'Đúng là con sẽ giành thật.', 'khóc, rồi cười'),
    N('Cụ đặt chiếc dùi cũ của mình vào tay cô.'),
  ],
};

const DAI: LevelScript = {
  ...NONE,
  intro: [
    fade,
    cam(['a', 0, 0], 0.3, 26, 9),
    N('Một đài trống lơ lửng giữa biển sương trắng, bậc thang ghép từ kỷ vật bị quên: guốc, nón, thư, đồ chơi.'),
  ],
  bossIntro: [
    fade,
    put('an', ['boss', 0, 4], { face: Math.PI }),
    put('vo-thanh', ['boss', 0, -7.56], { face: Math.PI }),
    cam(['boss', 0, -7], 0.35, 9, 2.8),
    N('Trên đỉnh, Vô Thanh đứng quay lưng, tay đặt lên khung trống rỗng.'),
    L('vo-thanh', 'thuong', 'Ngươi mang trống trở lại. Để ai đánh?'),
    cam(null),
    L('an', 'quyet', 'Tôi.'),
    cam(['boss', 0, -7], 0.35, 8, 2.4),
    put('vo-thanh', ['boss', 0, -7.56], { face: 0 }),
    L('vo-thanh', 'thuong', 'Rồi ai nhớ ngươi?'),
    cam(null),
    L('an', 'lo', '…'),
    cam(['boss', 0, -7.4], -0.3, 6.5, 2.1),
    L('vo-thanh', 'buon', 'Ba trăm năm ta đứng cạnh họ. Không ai rót cho ta một chén nước. Để tất cả cùng im lặng. Như thế mới công bằng.'),
  ],
};

export const SCRIPTS: Record<number, LevelScript> = { 0: NONE, 1: RUNG, 2: DAM, 3: GHENH, 4: LO, 5: DAI };

export const ENDING_1: Step[] = [
  fade,
  put('an', ['boss', 0, 2], { face: Math.PI }),
  fx('co-tieng'),
  N('An tung đòn cuối. Vô Thanh tan thành sương. Trống được đúc lại. Màn Câm vẫn tràn tới. An nhìn chiếc dùi, rồi đánh.'),
  fade,
  { k: 'scene', level: 0, mood: 'sang' },
  put('trong', ['dai', 0, -1.5]),
  put('an', ['dai', 0, 0.4], { face: Math.PI, anim: 'atk1', look: 'quyet' }),
  put('dom', ['dai', 1.4, 0.4], { face: Math.PI, y: 1.4 }),
  cam(['dai', 0, -0.4], 0.1, 8.5, 3),
  fx('trong'),
  N('Trống vang. Bình minh.'),
  fade,
  { k: 'scene', level: 0, mood: 'cho' },
  put('an', ['start', -3, 2], { face: 1.2, anim: 'walk' }),
  put('dom', ['start', -3.3, 1.8], { face: 1.2, y: 1.75 }),
  put('hang-xom', ['start', 1.6, 3], { face: 'an' }),
  put('lang-1', ['start', 5, -3], { face: 2 }),
  put('lang-2', ['start', 6.2, -2], { face: -1.4 }),
  go('an', ['start', -0.4, 2.8], 2),
  go('dom', ['start', -0.7, 2.6], 2),
  cam(null),
  N('Vài mùa sau, An đi qua chợ làng.'),
  anim('an', 'idle'),
  L('hang-xom', ['vui', 'ngac'], 'Chào cô… cô gì ấy nhỉ?'),
  L('an', 'am', 'Không sao đâu bác.', 'cười'),
  N('Đốm đậu trên vai cô.'),
  L('dom', 'am', 'An. Tên cô là An. Tối nào tôi cũng nhắc lại, để khỏi quên.'),
  L('an', 'am', 'Còn bốn nốt kia?'),
  fx('hat-thieu'),
  L('dom', 'lo', 'Vẫn chưa nhớ ra. Mà tôi cứ thấy… chúng ta đã bỏ sót ai đó.'),
];

/** Vô Thanh còn 10% máu và người chơi có đủ bốn Tiếng Vọng. */
export const CALL_NAME: Step[] = [
  fade,
  put('an', ['boss', 0, 2.4], { face: Math.PI }),
  put('dom', ['boss', 1.3, 2.2], { face: Math.PI, y: 1.6 }),
  put('vo-thanh', ['boss', 0, -2.4], { face: 0, anim: 'kneel' }),
  cam(['boss', 0, 0], 0.5, 9, 3),
  fx('hat-du'),
  N('Đốm bỗng hát trọn bài. Bốn nốt vang lên, bốn chữ cái ghép lại giữa không trung: N – G – Â – N.'),
  cam(null),
  L('dom', ['ngac', 'vui'], 'Tôi nhớ rồi. Người khắc cánh cho tôi. Trời ơi, tôi nhớ rồi!'),
  cam(['boss', 0, -1], 2.7, 6.4, 1.9),
  { k: 'callName' },
  cam(null),
  L('an', 'quyet', 'NGÂN!'),
  fx('mat-na-vo'),
  hide('vo-thanh'),
  put('ngan', ['boss', 0, -2.4], { face: 0 }),
  N('Mặt nạ vỡ. Lần đầu sau ba trăm năm có một tiếng nói.'),
  L('ngan', 'ngac', '…Ai… gọi tôi đấy?'),
  L('an', 'am', 'Em là An. Muộn rồi, chị về ăn cơm đi.'),
  look('ngan', 'am'),
  cam(['boss', 0, -7], 0.22, 21, 5.4),
  put('man-cam', ['boss', 0, -7.56], { face: 0, anim: 'phase' }),
  fx('man-cam'),
  N('Không còn ai giữ, Màn Câm trỗi dậy thành một khối sương khổng lồ.'),
];

export const ENDING_2: Step[] = [
  fade,
  { k: 'scene', level: 0, mood: 'sang' },
  put('trong', ['start', 0, -4]),
  put('an', ['start', 0, -1.6], { face: 0.5, look: 'am' }),
  put('hang-xom', ['start', 1.7, -0.2], { face: 'an' }),
  put('ngan', ['start', -1.7, -1], { face: 'hang-xom', look: 'am' }),
  put('dom', ['start', 0.6, -4], { face: 0, y: 1.55 }),
  put('lang-1', ['start', 3.4, 1], { face: 'an' }),
  put('lang-2', ['start', 4.6, 2.2], { face: 'an' }),
  put('lang-3', ['start', 5.8, 3.4], { face: 'an' }),
  cam(['start', 0.5, -1.4], 0.45, 9, 3),
  N('Trống được đúc lại trong sân làng. An cầm dùi, nhưng không đánh. Cô đưa nó cho bác hàng xóm.'),
  cam(null),
  L('an', 'am', 'Mỗi người một tiếng. Trống lấy của mỗi người một chút thôi.'),
  L('hang-xom', 'ngac', 'Mất một chút là mất gì?'),
  L('ngan', 'am', 'Chắc là quên chỗ để dép.'),
  L('hang-xom', 'vui', 'Ôi dào, cái đó tôi quên sẵn rồi!'),
  look('an', 'vui'),
  look('ngan', 'vui'),
  look('lang-1', 'vui'),
  look('lang-2', 'vui'),
  look('lang-3', 'vui'),
  put('hang-xom', ['start', 0, -2.2], { face: Math.PI, anim: 'atk1' }),
  put('an', ['start', -1.7, -2.4], { face: 'trong' }),
  fx('trong'),
  cam(['start', 1, -2], 0.7, 11, 3.6),
  N('Cả làng xếp hàng, mỗi người đánh một tiếng. Tên những người đánh trống xưa hiện lại trên vách lò.'),
  fade,
  // Vách lò ở ải 4: những cái tên đã mòn sáng lại.
  { k: 'scene', level: 4, mood: 'thuong' },
  cam(['start', 6.4, -2.4], -1.45, 3.4, 2.5),
  fx('ten-hien'),
  wait(4),
  fade,
  { k: 'scene', level: 0, mood: 'sang' },
  put('trong', ['start', 0, -4]),
  put('dom', ['start', 1, -4.7], { face: 'trong', y: 1.5 }),
  cam(['start', 0, -4], 0.1, 1.9, 2.9),
  N('Trên mặt trống mới, cạnh hình chim Lạc, có thêm hai chữ: Ngân và Trầm.'),
  fade,
  { k: 'scene', level: 0, mood: 'toi' },
  put('mam-com', ['start', 0, 4]),
  put('an', ['start', -1.25, 4.4], { face: 'mam-com', anim: 'sit', look: 'vui' }),
  put('tram', ['start', 0, 2.7], { face: 'mam-com', anim: 'sit', look: 'vui' }),
  put('ngan', ['start', 1.25, 4.4], { face: 'mam-com', anim: 'sit', look: 'vui' }),
  put('dom', ['start', -2, 3.4], { face: 'mam-com', y: 0.25 }),
  hide('hang-xom'),
  hide('lang-1'),
  hide('lang-2'),
  hide('lang-3'),
  hide('trong'),
  cam(['start', 0, 3.8], 0.12, 4.8, 2.3),
  N('Một mâm cơm. An, cụ Trầm, Ngân. Cơm khê.'),
  anim('tram', 'knock-sit', 1.2),
  fx('go:2'),
  N('Cụ Trầm gõ hai nhịp. Lần này Ngân gõ đáp lại.'),
  anim('ngan', 'knock-sit', 1.2),
  fx('go:2'),
  wait(1.5),
  { k: 'end' },
];

/** Nội dung phần thưởng sau mỗi boss. */
export const REWARDS: Record<number, { shard: number; title: string; text: string }> = {
  1: { shard: 1, title: 'Sóng Trống', text: 'Bấm E: dậm đất, đẩy lùi quái xung quanh.' },
  2: { shard: 2, title: 'Vòng Đồng', text: 'Bấm R: khiên chặn sát thương trong 3 giây, phản đạn.' },
  3: { shard: 3, title: 'Chim Lạc Giáng', text: 'Bấm F: Đốm hóa khổng lồ, bổ xuống một vùng.' },
  4: { shard: 4, title: 'Dùi của thầy', text: 'Tăng sát thương và giảm 20% mọi thời gian hồi chiêu.' },
};
