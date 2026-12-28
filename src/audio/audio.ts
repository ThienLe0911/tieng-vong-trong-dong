import type { Session, SessionEvent } from '../core/session.ts';
import { PENTA, RESTORED, TRACKS, pitch, sung, type Bed, type Track } from './song.ts';

export interface Volumes {
  master: number;
  music: number;
  sfx: number;
}
type Mode = 'calm' | 'fight' | 'boss' | 'scene' | 'menu' | 'final' | 'off';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Mọi âm thanh được tổng hợp lúc chạy. Không có file âm thanh nào. */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  /** Về 0 khi Vô Thanh tắt hẳn âm thanh. */
  private hushGain!: GainNode;
  private music!: GainNode;
  private sfx!: GainNode;
  private beds!: GainNode;
  private wet!: GainNode;
  private meter!: AnalyserNode;
  private noise!: AudioBuffer;
  private vol: Volumes = { master: 0.8, music: 0.6, sfx: 0.8 };
  private track: Track | null = null;
  private mode: Mode = 'off';
  private nextBeat = 0;
  private beat = 0;
  private playing = new Map<Bed, { gain: GainNode; stop: () => void; tick?: (t: number) => void; next: number }>();
  private hushed = false;
  private level = 0;
  private restored = 0;
  private veBack = false;
  private seaBack = false;
  private cutQuiet = false;
  private paused = false;
  /** Sự kiện âm thanh gần đây, để kiểm thử biết cái gì đã kêu. */
  readonly log: string[] = [];

  /** Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm. */
  async unlock() {
    if (!this.ctx) this.build();
    if (this.ctx!.state === 'suspended' && !this.paused) await this.ctx!.resume().catch(() => {});
  }

  private build() {
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    const gain = (v: number, to: AudioNode) => {
      const g = c.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    this.meter = c.createAnalyser();
    this.meter.fftSize = 2048;
    this.meter.connect(c.destination);
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -10;
    lim.ratio.value = 8;
    lim.attack.value = 0.003;
    this.hushGain = gain(1, this.meter);
    lim.connect(this.hushGain);
    this.master = gain(this.vol.master, lim);
    this.music = gain(this.vol.music, this.master);
    this.sfx = gain(this.vol.sfx, this.master);
    this.beds = gain(0.8, this.sfx);

    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;

    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const x = ir.getChannelData(k);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2;
    }
    const rev = c.createConvolver();
    rev.buffer = ir;
    rev.connect(gain(0.5, this.master));
    this.wet = gain(1, rev);
  }

  setVolumes(v: Volumes) {
    this.vol = { ...v };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(v.master, t, 0.03);
    this.music.gain.setTargetAtTime(v.music, t, 0.03);
    this.sfx.gain.setTargetAtTime(v.sfx, t, 0.03);
  }

  pause(on: boolean) {
    this.paused = on;
    if (!this.ctx) return;
    if (on) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  get state() {
    let rms = 0;
    if (this.ctx) {
      const b = new Float32Array(this.meter.fftSize);
      this.meter.getFloatTimeDomainData(b);
      rms = Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length);
    }
    return { running: this.ctx?.state ?? 'none', music: this.track !== null && this.mode !== 'off', hushed: this.hushed, beds: [...this.playing.keys()], rms, volumes: { ...this.vol }, master: this.ctx ? this.master.gain.value : null };
  }

  private note(id: string) {
    this.log.push(id);
    if (this.log.length > 400) this.log.shift();
  }

  // ---------- Nhạc cụ ----------

  private env(at: number, peak: number, dur: number, out: AudioNode, attack = 0.003): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    g.connect(out);
    return g;
  }
  private osc(type: OscillatorType, f: number, at: number, dur: number, to: AudioNode, f2?: number, glide = dur): OscillatorNode {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + glide);
    o.connect(to);
    o.start(at);
    o.stop(at + dur + 0.05);
    return o;
  }
  private hiss(at: number, dur: number, peak: number, type: BiquadFilterType, f: number, q: number, out: AudioNode, f2?: number, attack = 0.005) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const b = c.createBiquadFilter();
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + dur);
    s.connect(b);
    b.connect(this.env(at, peak, dur, out, attack));
    s.start(at, Math.random());
    s.stop(at + dur + 0.05);
  }

  /** Trống da: thân trầm tụt cao độ, kèm tiếng dùi chạm. */
  private drum(at: number, f: number, k: number, dur = 0.5, out: AudioNode = this.sfx) {
    this.osc('sine', f * 1.9, at, dur, this.env(at, 0.9 * k, dur, out), f, 0.07);
    this.osc('triangle', f * 2.7, at, dur * 0.4, this.env(at, 0.22 * k, dur * 0.4, out), f * 1.8, 0.05);
    this.hiss(at, 0.06, 0.3 * k, 'bandpass', 1300, 0.8, out);
  }
  /** Trống đồng: nhiều hoạ âm lệch, ngân dài. */
  private bronze(at: number, f: number, k: number, dur = 3.4, out: AudioNode = this.sfx) {
    this.drum(at, f * 0.5, k * 0.8, 0.8, out);
    for (const [r, g, d] of [[1, 0.42, 1], [2.01, 0.3, 0.8], [2.76, 0.2, 0.62], [4.1, 0.12, 0.42], [5.43, 0.08, 0.3]] as const) {
      const e = this.env(at, g * k, dur * d, out);
      e.connect(this.wet);
      this.osc('sine', f * r, at, dur * d, e);
    }
  }
  private gong(at: number, f: number, k: number, dur = 2.6, out: AudioNode = this.sfx) {
    for (const [r, g] of [[1, 0.4], [1.51, 0.22], [2.12, 0.18], [2.95, 0.1]] as const) {
      const e = this.env(at, g * k, dur / r ** 0.6, out, 0.012);
      e.connect(this.wet);
      this.osc('sine', f * r, at, dur, e);
    }
  }
  /** Gõ gỗ, gõ dùi. */
  private wood(at: number, k: number, f = 640, out: AudioNode = this.sfx) {
    this.osc('triangle', f, at, 0.09, this.env(at, 0.6 * k, 0.09, out), f * 0.72);
    this.hiss(at, 0.03, 0.3 * k, 'bandpass', 2400, 1.5, out);
  }
  /** Dây gảy. */
  private pluck(at: number, f: number, k: number, dur: number, out: AudioNode) {
    const e = this.env(at, 0.3 * k, dur, out, 0.004);
    e.connect(this.wet);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * 7, at);
    lp.frequency.exponentialRampToValueAtTime(f * 1.4, at + dur * 0.6);
    lp.connect(e);
    this.osc('sawtooth', f, at, dur, lp);
    this.osc('triangle', f * 2.003, at, dur * 0.5, lp);
  }
  /** Tiếng chim đồng hát: âm huýt có rung. */
  private whistle(at: number, f: number, dur: number, k: number) {
    const c = this.ctx!;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.2 * k, at + 0.04);
    g.gain.setValueAtTime(0.2 * k, at + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, at + dur);
    g.connect(this.sfx);
    g.connect(this.wet);
    const o = this.osc('triangle', f, at, dur, g);
    const v = c.createOscillator();
    const vg = c.createGain();
    v.frequency.value = 5.6;
    vg.gain.value = f * 0.011;
    v.connect(vg).connect(o.frequency);
    v.start(at);
    v.stop(at + dur + 0.05);
    this.osc('sine', f * 2, at, dur, this.env(at, 0.05 * k, dur, this.sfx, 0.03));
  }
  sing(full: boolean) {
    if (!this.ready) return;
    this.note(full ? 'hat-du' : 'hat-thieu');
    let t = this.ctx!.currentTime + 0.1;
    const beat = 0.36;
    for (const x of sung(full)) {
      this.whistle(t, pitch(x.step, 440), x.beats * beat * 0.92, 1);
      // Bốn nốt trở lại vang cùng tiếng trống đồng.
      if (full && x.lost) this.bronze(t, pitch(x.step, 220), 0.3, 2.4);
      t += x.beats * beat;
    }
  }

  // ---------- Môi trường ----------

  private setBeds(want: Partial<Record<Bed, number>>) {
    const c = this.ctx!;
    const t = c.currentTime;
    for (const [k, b] of this.playing) {
      const v = want[k];
      if (v === undefined) {
        b.gain.gain.setTargetAtTime(0, t, 0.5);
        const stop = b.stop;
        setTimeout(stop, 2500);
        this.playing.delete(k);
      } else b.gain.gain.setTargetAtTime(v, t, 0.8);
    }
    for (const [k, v] of Object.entries(want) as [Bed, number][]) {
      if (this.playing.has(k)) continue;
      const g = c.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(v, t, 1);
      g.connect(this.beds);
      this.playing.set(k, { gain: g, next: 0, ...this.bed(k, g) });
    }
  }

  private loop(type: BiquadFilterType, f: number, q: number, k: number, out: AudioNode, lfo?: [rate: number, depth: number]) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    const g = c.createGain();
    g.gain.value = k;
    s.connect(b).connect(g).connect(out);
    s.start();
    let l: OscillatorNode | null = null;
    if (lfo) {
      l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = lfo[0];
      lg.gain.value = lfo[1];
      l.connect(lg).connect(g.gain);
      l.start();
    }
    return () => {
      s.stop();
      l?.stop();
      g.disconnect();
    };
  }

  private bed(k: Bed, out: GainNode): { stop: () => void; tick?: (t: number) => void } {
    const all = (...fs: (() => void)[]) => () => fs.forEach((f) => f());
    switch (k) {
      case 've':
        return { stop: all(this.loop('bandpass', 4700, 14, 0.5, out, [11, 0.35]), this.loop('bandpass', 5600, 18, 0.35, out, [0.23, 0.3])) };
      case 'lua':
        return { stop: this.loop('lowpass', 340, 0.6, 0.35, out, [0.7, 0.12]), tick: (t) => this.hiss(t + rnd(0, 0.2), 0.03, rnd(0.1, 0.5), 'bandpass', rnd(1200, 3600), 3, out) };
      case 'song':
        return { stop: this.loop('lowpass', 620, 0.4, 0.42, out, [0.13, 0.36]) };
      case 'go':
        return { stop: () => {}, tick: (t) => { this.wood(t, 0.5, 620, out); this.wood(t + 0.42, 0.45, 600, out); } };
      case 'gio':
        return { stop: this.loop('bandpass', 420, 1.2, 0.35, out, [0.09, 0.22]) };
      case 'mua':
        return { stop: this.loop('highpass', 3200, 0.3, 0.13, out) };
      case 'nuoc':
        return { stop: this.loop('lowpass', 260, 0.8, 0.12, out, [0.3, 0.05]), tick: (t) => this.osc('sine', rnd(900, 1500), t, 0.09, this.env(t, 0.14, 0.09, out), rnd(1600, 2300)) };
      case 'de':
        return { stop: () => {}, tick: (t) => { for (let i = 0; i < 4; i++) this.osc('sine', 4300, t + i * 0.06, 0.03, this.env(t + i * 0.06, 0.05, 0.04, out)); } };
      case 'lo':
        return { stop: this.loop('lowpass', 95, 1.6, 1.1, out, [0.17, 0.4]) };
      case 'tho':
        return { stop: () => {}, tick: (t) => { this.hiss(t, 0.95, 0.1, 'bandpass', 900, 0.9, out, 1500, 0.4); this.hiss(t + 1.25, 1.15, 0.13, 'bandpass', 1100, 0.8, out, 500, 0.3); } };
      case 'ran':
        return { stop: this.loop('bandpass', 180, 0.7, 0.3, out, [0.5, 0.15]) };
    }
  }
  private static EVERY: Partial<Record<Bed, [number, number]>> = { lua: [0.08, 0.4], go: [2.6, 3.4], nuoc: [0.7, 2.6], de: [0.5, 1.1], tho: [3.2, 3.6] };

  /** Chọn lớp môi trường theo ải, tiến trình và cảnh. */
  private ambience(s: Session | null) {
    if (!s) return this.setBeds({ de: 0.5, lua: 0.25 });
    if (this.cutQuiet) return this.setBeds({});
    const b = s.world.boss;
    if (b?.id === 'man-cam') {
      const w: Partial<Record<Bed, number>> = { gio: 0.6 };
      for (let i = 0; i < Math.min(4, b.phase); i++) w[RESTORED[i]!.bed] = [0.5, 0.8, 0.8, 1][i]!;
      return this.setBeds(w);
    }
    const map = s.mapLevel;
    const done = (id: number) => s.progress.cleared.includes(id);
    if (map === 0) return this.setBeds(s.mood === 'dem' ? { de: 0.8, gio: 0.2 } : { de: 0.4, lua: 0.6, ve: s.ending ? 0.12 : 0.05 });
    if (map === 1) return this.setBeds({ gio: 0.3, ...(this.veBack || s.cleared.has(0) || done(1) ? { ve: 0.32 } : {}) });
    if (map === 2) return this.setBeds({ nuoc: 0.9, de: 0.4 });
    // Giông bão mà không nghe tiếng sóng cho tới khi Ngư Tinh được trả lại tiếng.
    if (map === 3) return this.setBeds({ gio: 0.7, mua: 0.8, ...(this.seaBack || done(3) ? { song: 0.9 } : {}) });
    if (map === 4) return this.setBeds({ lo: 0.8, lua: 0.7 });
    return this.setBeds({ tho: 1 });
  }

  // ---------- Nhạc nền ----------

  private schedule() {
    const c = this.ctx!;
    const T = this.track;
    if (!T || this.mode === 'off') {
      this.nextBeat = 0;
      return;
    }
    const m = this.mode;
    const step = 60 / (T.tempo * (m === 'boss' || m === 'final' ? 1.45 : m === 'fight' ? 1.25 : 1)) / 2;
    if (this.nextBeat < c.currentTime) this.nextBeat = c.currentTime + 0.05;
    while (this.nextBeat < c.currentTime + 0.25) {
      const t = this.nextBeat;
      const i = this.beat % 16;
      const bar = Math.floor(this.beat / 16);
      const out = this.music;
      const deg = T.line[(i + (bar % 2) * 3) % 16];
      const soft = m === 'scene' ? 0.5 : 1;
      if (deg !== null && deg !== undefined && (m !== 'boss' || i % 2 === 0)) this.pluck(t, pitch(deg + (bar % 4 === 3 ? 2 : 0), T.root), 0.55 * soft, 1.5, out);
      if (i === 0) for (const p of T.pad) this.pad(t, pitch(p, T.root / 2), step * 16, 0.09 * soft, out);
      if (m === 'calm' || m === 'menu') {
        if (i === 0) this.drum(t, 62, 0.3, 0.7, out);
        if (i === 10) this.drum(t, 78, 0.16, 0.5, out);
      } else if (m === 'fight') {
        const k = [1, 0, 0, 0.5, 0, 0, 0.7, 0, 0.9, 0, 0.4, 0, 0.6, 0, 0.5, 0.3][i]!;
        if (k) this.drum(t, i % 8 === 0 ? 62 : 92, 0.42 * k, 0.4, out);
      } else if (m === 'boss' || m === 'final') {
        const k = [1, 0, 0.5, 0.6, 0, 0.5, 0.9, 0, 1, 0.3, 0.6, 0, 0.8, 0.5, 0.7, 0.5][i]!;
        if (k) this.drum(t, i % 8 === 0 ? 56 : i % 2 ? 110 : 82, 0.5 * k, 0.4, out);
        if (i === 0) this.gong(t, T.root / 2, 0.3, 2.4, out);
        if (i % 4 === 2) this.wood(t, 0.18, 900, out);
      }
      // Trận cuối: bài hát của Đốm, đủ nốt, thành nhạc nền chính.
      if (m === 'final' && i % 2 === 0) {
        const full = sung(true);
        const x = full[(this.beat / 2) % full.length]!;
        this.whistleTo(t, pitch(x.step, 440), step * 1.8, 0.35 + this.restored * 0.1, out);
      }
      this.beat++;
      this.nextBeat += step;
    }
  }
  private whistleTo(t: number, f: number, dur: number, k: number, out: AudioNode) {
    this.osc('triangle', f, t, dur, this.env(t, 0.13 * k, dur, out, 0.03));
  }
  private pad(t: number, f: number, dur: number, k: number, out: AudioNode) {
    const c = this.ctx!;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(k, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur * 1.1);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = f * 4;
    lp.connect(g).connect(out);
    g.connect(this.wet);
    this.osc('sawtooth', f, t, dur * 1.1, lp);
    this.osc('sawtooth', f * 1.006, t, dur * 1.1, lp);
  }

  // ---------- Mỗi khung hình ----------

  private get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  update(s: Session | null, menu: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const b = s && !menu ? s.world.boss : null;
    // Vô Thanh giai đoạn 2 trở đi: tắt hẳn mọi âm thanh.
    const hush = !!b?.silent && !s!.cut;
    if (hush !== this.hushed) {
      this.hushed = hush;
      this.hushGain.gain.cancelScheduledValues(t);
      this.hushGain.gain.setTargetAtTime(hush ? 0 : 1, t, hush ? 0.04 : 0.4);
      if (hush) this.hushGain.gain.setValueAtTime(0, t + 0.4);
    }
    const map = menu || !s ? 0 : s.mapLevel;
    if (map !== this.level) {
      this.level = map;
      this.beat = 0;
    }
    const final = b?.id === 'man-cam';
    this.restored = final ? b.phase : 0;
    this.track = final ? { ...TRACKS[0]!, tempo: 92 } : (TRACKS[map] ?? null);
    this.mode = menu || !s ? 'menu' : this.cutQuiet ? 'off' : final ? (b.phase >= 4 ? 'final' : b.phase >= 1 ? 'boss' : 'off') : s.cut ? 'scene' : b ? 'boss' : s.zoneActive ? 'fight' : 'calm';
    this.ambience(menu ? null : s);
    if (!this.ready) return;
    this.schedule();
    for (const [k, p] of this.playing) {
      const every = AudioEngine.EVERY[k];
      if (!every || !p.tick || t < p.next) continue;
      p.next = t + rnd(every[0], every[1]);
      p.tick(t + 0.02);
    }
  }

  step(map: number) {
    if (!this.ready) return;
    const t = this.ctx!.currentTime;
    const f = [420, 380, 900, 1300, 1000, 1700][map] ?? 600;
    const loud = map === 5 ? 0.34 : 0.13;
    this.hiss(t, 0.09, loud * rnd(0.7, 1), 'bandpass', f * rnd(0.85, 1.15), 0.9, this.sfx);
    if (map === 5) this.hiss(t, 0.12, 0.12, 'bandpass', f, 1, this.wet);
    if (map === 2) this.hiss(t, 0.16, 0.12, 'bandpass', 700, 2, this.sfx, 1600);
    this.note('buoc');
  }

  ui(kind: 'move' | 'ok' | 'back') {
    if (!this.ready) return;
    const t = this.ctx!.currentTime;
    this.wood(t, kind === 'ok' ? 0.5 : 0.25, kind === 'back' ? 420 : kind === 'ok' ? 760 : 620);
    if (kind === 'ok') this.gong(t, 392, 0.12, 0.9);
  }

  // ---------- Sự kiện ----------

  on(e: SessionEvent, s: Session) {
    this.remember(e, s);
    if (!this.ready) return;
    const t = this.ctx!.currentTime;
    switch (e.type) {
      case 'swing':
        this.hiss(t, 0.16, 0.24, 'bandpass', [900, 1100, 650][e.stage]!, 1.2, this.sfx, [2200, 2600, 1500][e.stage]!, 0.04);
        break;
      case 'hit':
        if (e.kind === 'ally') return this.drum(t, 150, 0.35, 0.2);
        this.drum(t, e.stage === 2 || e.kind !== 'atk' ? 74 : 104 + e.stage * 18, e.stage === 2 ? 0.95 : 0.65, 0.32);
        if (e.stage === 2 || e.kind === 'f' || e.kind === 'reflect') this.gong(t, 220, 0.32, 1.1);
        break;
      case 'guarded':
        this.gong(t, 620, 0.3, 0.6);
        this.wood(t, 0.5, 1100);
        break;
      case 'skill':
        if (e.id === 'q') this.hiss(t, 0.45, 0.4, 'bandpass', 400, 0.8, this.sfx, 1800, 0.1);
        if (e.id === 'e') this.drum(t, 90, 0.4, 0.2);
        if (e.id === 'r') this.gong(t, 330, 0.55, 2.2);
        if (e.id === 'f') { this.osc('sawtooth', 700, t, 0.8, this.env(t, 0.12, 0.8, this.sfx, 0.05), 1700, 0.35); this.hiss(t + 0.2, 0.9, 0.35, 'bandpass', 2400, 1, this.sfx, 300, 0.5); }
        this.note(`chieu-${e.id}`);
        break;
      case 'slam':
        this.bronze(t, e.id === 'f' ? 82 : e.id === 'e' ? 110 : 98, e.id === 'q' ? 0.55 : 0.9, e.id === 'f' ? 4 : 2.6);
        if (e.id === 'q') this.hiss(t, 0.7, 0.4, 'lowpass', 1800, 0.5, this.sfx, 200);
        break;
      case 'dodge':
        this.hiss(t, 0.22, 0.24, 'bandpass', 1600, 0.9, this.sfx, 500, 0.03);
        break;
      case 'dodged':
        this.gong(t, 880, 0.12, 0.6);
        break;
      case 'denied':
        this.wood(t, 0.22, 260);
        break;
      case 'hurt':
        this.drum(t, 58, 0.9, 0.4);
        this.hiss(t, 0.15, 0.35, 'lowpass', 900, 1, this.sfx);
        break;
      case 'blocked':
      case 'reflect':
        this.gong(t, 440, 0.5, 1.4);
        break;
      case 'playerDown':
        this.bronze(t, 65, 0.8, 4);
        break;
      case 'heal':
        if (e.amount > 0) this.pluck(t, 880, 0.25, 0.5, this.sfx);
        break;
      case 'enemySpawn':
        this.hiss(t, 0.7, 0.13, 'bandpass', 300, 1, this.sfx, 900, 0.3);
        break;
      case 'enemyAttack':
        this.hiss(t, 0.16, 0.24, 'bandpass', 500, 1, this.sfx, 1300, 0.03);
        break;
      case 'enemyDown':
        this.returned(e.kind, t);
        break;
      case 'telegraph':
        this.roll(e, t);
        break;
      case 'impact':
        this.impact(e.kind, e.r, t);
        break;
      case 'shoot':
        this.hiss(t, 0.35, 0.3, 'bandpass', e.kind === 'cot-nuoc' ? 500 : 900, 0.8, this.sfx, e.kind === 'cot-nuoc' ? 1500 : 2600, 0.04);
        break;
      case 'knock':
        for (let i = 0; i < e.n; i++) this.wood(t + i * 0.3, 1.3, 560);
        this.note(`go:${e.n}`);
        break;
      case 'phase':
        this.bronze(t, 73, 1, 4);
        if (e.boss === 'man-cam') this.note(`tra-lai:${RESTORED[e.phase - 1]?.bed}`);
        break;
      case 'bossStun':
        this.gong(t, 180, 0.7, 2.4);
        break;
      case 'bossDown':
        this.bronze(t, 65, 1, 5);
        this.bronze(t + 0.35, 98, 0.7, 4);
        break;
      case 'bossFx':
        this.bossFx(e.fx, t);
        break;
      case 'checkpoint':
        for (let i = 0; i < 3; i++) this.gong(t + i * 0.22, [294, 392, 440][i]!, 0.5, 2.4);
        break;
      case 'echo':
        for (let i = 0; i < 4; i++) this.pluck(t + i * 0.18, pitch([0, 2, 4, 5][i]!, 440), 0.6, 1.8, this.sfx);
        break;
      case 'zone':
        this.drum(t, 70, 0.8, 0.6);
        this.drum(t + 0.22, 70, 0.6, 0.6);
        break;
      case 'zoneClear':
        this.gong(t, 294, 0.4, 2);
        break;
      case 'tutorial':
        this.pluck(t, 587, 0.4, 0.8, this.sfx);
        break;
      case 'fx':
        this.story(e.fx, t);
        break;
    }
  }

  /** Phần phải chạy cả khi chưa có tiếng: nhớ xem âm thanh nào đã trở lại. */
  private remember(e: SessionEvent, s: Session) {
    if (e.type === 'fx') {
      if (e.fx === 've') this.veBack = true;
      if (e.fx === 'song-ve') this.seaBack = true;
      if (e.fx === 'im') this.cutQuiet = true;
      if (['co-tieng', 'chieng', 'trong', 'hat-du'].includes(e.fx)) this.cutQuiet = false;
    }
    if (e.type === 'map') {
      this.cutQuiet = false;
      if (e.level !== 1) this.veBack = false;
      if (e.level !== 3) this.seaBack = false;
      if (s.levelId !== e.level) this.beat = 0;
    }
  }

  /** Hồi trống báo đòn: dồn dần tới lúc đòn chạm. */
  private roll(e: { kind: string; silent: boolean; delay: number; boss: boolean }, t: number) {
    if (e.silent) return;
    if (!e.boss) {
      this.wood(t, 0.5, 380);
      this.wood(t + e.delay * 0.55, 0.6, 420);
      return;
    }
    this.note('hoi-trong');
    let x = 0;
    let gap = Math.min(0.2, e.delay / 4);
    while (x < e.delay - 0.04) {
      this.drum(t + x, 118 + (x / e.delay) * 50, 0.22 + 0.3 * (x / e.delay), 0.14);
      x += gap;
      gap = Math.max(0.055, gap * 0.82);
    }
  }

  private impact(kind: string, r: number, t: number) {
    const big = Math.min(1, 0.45 + r * 0.06);
    if (['dop', 'quat-duoi'].includes(kind)) {
      this.hiss(t, 0.8, 0.7, 'lowpass', 2400, 0.4, this.sfx, 200);
      this.drum(t, 48, 1, 0.6);
    } else if (['khan', 'khan-dai', 'sau-lung', 'luot', 'cao'].includes(kind)) this.hiss(t, 0.3, 0.5, 'bandpass', 700, 0.8, this.sfx, 3000, 0.02);
    else if (['dong-nong', 'nhip-lua', 'chin-duoi', 'no-nam'].includes(kind)) {
      this.hiss(t, 0.7, 0.55, 'lowpass', 1500, 0.5, this.sfx, 160);
      this.drum(t, 60, 0.7, 0.4);
    } else if (kind === 'bua-nen') {
      this.bronze(t, 92, 0.8, 2);
    } else if (['tay-suong', 'suong-roi', 'song-suong', 'nuot'].includes(kind)) {
      this.hiss(t, 0.6, 0.4 * big, 'bandpass', 260, 0.6, this.sfx, 120);
      this.drum(t, 44, 0.6, 0.5);
    } else {
      this.drum(t, 52, big, 0.45);
      this.hiss(t, 0.25, 0.3 * big, 'lowpass', 700, 0.5, this.sfx);
    }
  }

  /** Mỗi con quái tan đi để lại đúng âm thanh nó đánh mất. */
  private returned(kind: string, t: number) {
    this.note(`tra-lai:${kind}`);
    const w = this.sfx;
    switch (kind) {
      case 'ma-re':
        for (let i = 0; i < 26; i++) this.hiss(t + i * 0.045, 0.035, 0.32 * Math.sin(((i + 1) / 27) * Math.PI), 'bandpass', 4700, 16, w);
        break;
      case 'nam-cam':
        for (const d of [0, 0.24]) for (let i = 0; i < 5; i++) this.osc('square', 190 + i * 9, t + d + i * 0.028, 0.02, this.env(t + d + i * 0.028, 0.14, 0.026, w));
        break;
      case 'bong-cao':
        this.hiss(t, 1.4, 0.3, 'bandpass', 420, 3, w, 1200, 0.5);
        break;
      case 'linh-vo-oc':
        for (const d of [0, 0.3, 0.52]) this.osc('triangle', 1500, t + d, 0.2, this.env(t + d, 0.16, 0.2, w, 0.02), 980);
        break;
      case 'tuong-dat':
        for (let i = 0; i < 6; i++) this.osc('triangle', 700 + PENTA[i % 5]! * 28, t + i * 0.11, 0.09, this.env(t + i * 0.11, 0.18, 0.1, w, 0.015), 560 + PENTA[i % 5]! * 20);
        break;
      default:
        this.hiss(t, 0.3, 0.3, 'highpass', 2500, 0.5, w);
    }
    this.pluck(t + 0.1, pitch(4, 440), 0.35, 1.2, w);
  }

  private bossFx(name: string, t: number) {
    if (name === 'weak' || name === 'weak-hit') this.gong(t, name === 'weak' ? 523 : 660, 0.4, 0.9);
    else if (name === 'troi-len' || name === 'vo-da') { this.hiss(t, 1, 0.6, 'lowpass', 1800, 0.4, this.sfx, 200); if (name === 'vo-da') this.drum(t, 40, 1.1, 0.9); }
    else if (name === 'vong-dong') this.gong(t, 330, 0.45, 2);
    else this.hiss(t, 0.5, 0.25, 'bandpass', 900, 0.8, this.sfx, 2200, 0.1);
  }

  private story(name: string, t: number) {
    this.note(name);
    switch (name) {
      case 'chieng': return this.gong(t + 0.4, 440, 0.6, 3);
      case 'go:2':
      case 'go:3':
        for (let i = 0; i < Number(name.slice(3)); i++) this.wood(t + 0.1 + i * 0.55, 1.2, 560);
        return;
      case 'trong': return this.bronze(t + 0.2, 98, 1.2, 6);
      case 'hien': return this.hiss(t, 1.6, 0.25, 'bandpass', 300, 0.7, this.sfx, 1400, 0.8);
      case 'vo-trong':
        // Im bặt: chỉ còn một tiếng vỡ rất khẽ.
        return this.hiss(t, 0.12, 0.05, 'highpass', 3000, 0.5, this.sfx);
      case 'co-tieng': return this.gong(t, 294, 0.3, 3);
      case 'hat-thieu': return this.sing(false);
      case 'hat-du': return this.sing(true);
      case 've': return this.returned('ma-re', t);
      case 'ky-uc': for (let i = 0; i < 5; i++) this.pluck(t + i * 0.24, pitch([5, 4, 2, 1, 0][i]!, 440), 0.35, 2.4, this.wet); return;
      case 'dong-dat': this.drum(t, 36, 1.2, 1.4); return this.hiss(t, 1.4, 0.4, 'lowpass', 220, 0.7, this.sfx);
      case 'la-xanh':
      case 'lua-am': for (let i = 0; i < 4; i++) this.pluck(t + i * 0.14, pitch(i * 2, 330), 0.4, 2, this.sfx); return;
      case 'song-ve': return this.hiss(t, 4, 0.6, 'lowpass', 300, 0.4, this.sfx, 1400, 1.6);
      case 'xoay-nuoc': return this.hiss(t, 3, 0.4, 'lowpass', 200, 1, this.sfx, 700, 2);
      case 'nha-tan': return this.hiss(t, 1.4, 0.3, 'highpass', 800, 0.4, this.sfx, 3000, 0.4);
      case 'khan-phu': return this.hiss(t, 4, 0.12, 'bandpass', 700, 0.6, this.sfx, 300, 1.5);
      case 'mat-na-vo': this.gong(t, 660, 0.7, 3); this.hiss(t, 0.4, 0.5, 'highpass', 2600, 0.5, this.sfx); return this.bronze(t + 0.05, 131, 0.8, 5);
      case 'man-cam': this.drum(t, 33, 1.3, 2); return this.hiss(t, 3, 0.4, 'lowpass', 160, 0.8, this.sfx, 500, 1);
      case 'chu-cai': return this.bronze(t, 196, 0.4, 4);
    }
  }
}
