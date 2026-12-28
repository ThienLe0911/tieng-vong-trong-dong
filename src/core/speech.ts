/** Nhịp miệng khi nói. Tiếng Việt mỗi chữ một âm tiết, nên cứ mỗi chữ miệng mở rồi khép một lần. */
const SYLLABLE = 0.2;
/** Nghỉ sau dấu câu (giây). */
const PAUSE: Record<string, number> = { ',': 0.14, ';': 0.18, ':': 0.18, '.': 0.3, '!': 0.3, '?': 0.3, '…': 0.4 };
/** Miệng mở theo nguyên âm chính. */
const VOWEL: Record<string, number> = { a: 1, ă: 0.95, â: 0.75, e: 0.8, ê: 0.6, o: 0.75, ô: 0.65, ơ: 0.65, i: 0.4, y: 0.4, u: 0.35, ư: 0.4 };

interface Beat { at: number; dur: number; open: number }

/** Bỏ dấu thanh, giữ lại ă â ê ô ơ ư. */
const plain = (w: string) => w.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').toLowerCase();

/** Phụ đề hiện bao lâu. */
export const readTime = (text: string) => Math.max(2.2, 1.2 + text.length * 0.062);

/** Các lần mở miệng của một câu, luôn xong trước khi phụ đề tắt. */
export function beats(text: string): Beat[] {
  const out: Beat[] = [];
  let t = 0.05;
  for (const [w] of text.matchAll(/[\p{L}\p{M}]+|[,;:.!?…]/gu)) {
    const rest = PAUSE[w];
    if (rest !== undefined) {
      t += rest;
      continue;
    }
    const open = Math.max(0.3, ...[...plain(w)].map((c) => VOWEL[c] ?? 0));
    // Hét to thì mở rộng và kéo dài hơn.
    const loud = w.length > 1 && w === w.toUpperCase();
    const dur = loud ? SYLLABLE * 1.5 : SYLLABLE;
    out.push({ at: t, dur, open: loud ? 1 : open * 0.85 });
    t += dur;
  }
  const k = Math.min(1, (readTime(text) - 0.3) / t);
  return out.map((b) => ({ at: b.at * k, dur: b.dur * k, open: b.open }));
}

const cache = new Map<string, Beat[]>();
const beatsOf = (text: string) => {
  let b = cache.get(text);
  if (!b) cache.set(text, (b = beats(text)));
  return b;
};

/** Nói hết câu mất bao lâu; câu chỉ có dấu ba chấm là 0. */
export function speechTime(text: string): number {
  const b = beatsOf(text).at(-1);
  return b ? b.at + b.dur : 0;
}

/** Miệng mở bao nhiêu (0..1) khi đã nói được `t` giây. */
export function mouthAt(text: string, t: number): number {
  const b = beatsOf(text).find((x) => t >= x.at && t < x.at + x.dur);
  return b ? b.open * Math.sin(((t - b.at) / b.dur) * Math.PI) : 0;
}
