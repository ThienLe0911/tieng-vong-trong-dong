import { AudioEngine } from '../audio/audio.ts';
import { RESTORED, RETURNED } from '../audio/song.ts';
import { STEP } from '../core/data/balance.ts';
import type { Input } from '../core/input.ts';
import { turn } from '../core/math.ts';
import { newProgress, withPoint, type Progress } from '../core/progress.ts';
import { Session, type SessionEvent } from '../core/session.ts';
import { drawDrum } from '../render/drum.ts';
import { ModelLibrary } from '../render/models.ts';
import { Stage } from '../render/stage.ts';
import { Ui } from '../ui/ui.ts';
import { Controls } from './controls.ts';
import { Saves, browserStore, type Settings } from './storage.ts';

/** Ghép luật chơi, hình, tiếng, giao diện và phím bấm. */
export class Game {
  readonly audio = new AudioEngine();
  readonly saves = new Saves(browserStore());
  readonly ui: Ui;
  readonly controls: Controls;
  readonly lib: ModelLibrary;
  stage!: Stage;
  session: Session;
  settings: Settings;
  progress: Progress | null;
  /** Đang ở menu chính; `session` lúc này chỉ là cảnh nền. */
  inMenu = true;
  paused = false;
  /** Chỉ bản kiểm thử dùng: người chơi máy và số bước mỗi khung hình. */
  driver: { decide: (s: Session) => Input; speed: number } | null = null;
  onEvent: ((e: SessionEvent) => void) | null = null;
  private acc = 0;
  private last = 0;
  private canvas: HTMLCanvasElement;
  private wasLocked = false;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, base: string) {
    this.canvas = canvas;
    this.settings = this.saves.loadSettings();
    this.progress = this.saves.loadProgress();
    this.lib = new ModelLibrary(base);
    this.controls = new Controls(canvas);
    this.session = new Session(newProgress());
    this.ui = new Ui(
      root,
      {
        continue: () => this.play(this.progress ?? newProgress()),
        newGame: () => this.play(newProgress(), true),
        level: (id) => this.play(withPoint(this.progress ?? newProgress(), id, 'start'), true),
        resume: () => this.resume(),
        toCheckpoint: () => {
          this.session.respawn();
          this.pump();
          this.resume();
        },
        toMenu: () => this.toMenu(),
        next: () => {
          this.session.nextLevel();
          this.enter();
        },
        settings: (s) => this.applySettings(s),
        sound: (k) => this.audio.ui(k),
      },
      this.settings,
    );
    this.audio.setVolumes(this.settings);
  }

  async start() {
    this.ui.loading(0);
    await Promise.all([this.lib.load((k) => this.ui.loading(k)), document.fonts.load('700 20px Phudu', 'Tiếng Vọng ẤỒỮ'), document.fonts.load('400 17px "Be Vietnam Pro"', 'Tiếng Vọng ẤỒỮ')]);
    this.stage = new Stage(this.canvas, this.lib);
    this.stage.rig.shakeScale = this.settings.shake ? 1 : 0;
    this.stage.onStep = () => this.audio.step(this.session.mapLevel);
    this.ui.setDrum(drawDrum(1024, '#cf9a46', null));
    this.ui.tempModels = !this.lib.allMeshy;
    this.ui.canSave = this.saves.ok;
    this.listen();
    this.toMenu();
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  private listen() {
    addEventListener('resize', () => this.stage.resize());
    const wake = () => void this.audio.unlock();
    addEventListener('pointerdown', wake);
    addEventListener('keydown', wake);
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (this.ui.goBack()) return;
      if (this.paused) this.resume();
      else this.pause();
    });
    // Esc khi đang khóa chuột chỉ làm trình duyệt nhả chuột, không gửi phím.
    document.addEventListener('pointerlockchange', () => {
      const now = this.controls.locked;
      if (this.wasLocked && !now) this.pause();
      this.wasLocked = now;
    });
    addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => document.hidden && this.pause());
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.ui.error('Mất kết nối với card đồ họa', 'Tiến trình đã được lưu ở điểm lưu gần nhất. Tải lại trang để chơi tiếp.');
    });
  }

  applySettings(s: Settings) {
    this.settings = s;
    this.saves.saveSettings(s);
    this.audio.setVolumes(s);
    this.stage.rig.shakeScale = s.shake ? 1 : 0;
  }

  // ---------- Chuyển trạng thái ----------

  get playing() {
    return !this.inMenu && !this.paused && this.ui.screen === 'none';
  }

  private save(p: Progress) {
    this.progress = p;
    this.saves.saveProgress(p);
    this.ui.setProgress(p);
    this.ui.canSave = this.saves.ok;
    this.ui.master(p);
  }

  /** Bắt đầu chơi từ một tiến trình. */
  play(p: Progress, write = false) {
    if (write) this.save(p);
    this.ui.master(p);
    this.session = new Session(p, (Math.random() * 1e9) | 0);
    this.enter();
  }

  private enter() {
    this.inMenu = false;
    this.paused = false;
    this.acc = 0;
    this.ui.show('none');
    this.controls.reset();
    this.controls.active = true;
    this.controls.lock();
    this.audio.pause(false);
    this.pump();
  }

  toMenu() {
    this.controls.active = false;
    this.controls.unlock();
    this.inMenu = true;
    this.paused = false;
    this.audio.pause(false);
    // Cảnh nền: làng lúc chạng vạng.
    this.session = new Session(newProgress());
    this.session.drain();
    this.stage.memory = false;
    this.stage.setMap(0, 'chieu');
    this.ui.setProgress(this.progress);
    this.ui.show('menu');
  }

  pause() {
    if (!this.playing) return;
    this.paused = true;
    this.controls.active = false;
    this.controls.reset();
    this.controls.unlock();
    this.audio.pause(true);
    this.ui.show('pause');
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.acc = 0;
    this.ui.show('none');
    this.controls.reset();
    this.controls.active = true;
    this.controls.lock();
    this.audio.pause(false);
  }

  // ---------- Vòng lặp ----------

  /** Phát sự kiện của luật chơi cho hình, tiếng, giao diện và phần lưu. */
  private pump() {
    const s = this.session;
    for (const e of s.drain()) {
      if (e.type === 'save') this.save(s.progress);
      this.stage.on(e, s);
      this.audio.on(e, s);
      this.ui.on(e, s);
      if (e.type === 'enemyDown' && RETURNED[e.kind]) this.ui.say(`Trả lại ${RETURNED[e.kind]}`, 1.8);
      if (e.type === 'phase' && e.boss === 'man-cam') this.ui.say(RESTORED[e.phase - 1]!.name, 3);
      this.onEvent?.(e);
    }
  }

  /** Một bước mô phỏng cùng mọi sự kiện của nó. */
  tick() {
    const s = this.session;
    const input = this.driver ? this.driver.decide(s) : this.controls.read(this.stage.rig.yaw, STEP);
    // Người chơi máy không có chuột: camera từ từ quay theo hướng nó nhìn.
    if (this.driver) this.stage.rig.yaw = turn(this.stage.rig.yaw, input.aim, 2.5 * STEP);
    s.step(input);
    this.pump();
    if (s.phase === 'clear' || s.phase === 'ending') {
      if (this.driver && s.phase === 'clear') return;
      this.controls.active = false;
      this.wasLocked = false;
      this.controls.unlock();
      this.ui.show(s.phase, s);
    }
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame);
    const raw = Math.max(0.0001, (now - this.last) / 1000);
    this.last = now;
    const dt = Math.min(0.1, raw);
    if (this.playing) {
      if (!this.driver) {
        const [x, y] = this.controls.look(dt, this.settings.mouse);
        this.stage.rig.turn(x, y);
      }
      if (this.stage.freeze > 0) this.stage.freeze -= dt;
      else this.acc += dt;
      let n = this.driver ? this.driver.speed : Math.floor(this.acc / STEP);
      this.acc = this.driver ? 0 : this.acc - n * STEP;
      while (n-- > 0 && this.playing) this.tick();
    }
    const view = this.paused ? 0.0001 : dt;
    this.stage.update(this.session, view, this.inMenu);
    this.audio.update(this.session, this.inMenu);
    this.ui.update(this.session, dt, !this.inMenu);
    this.ui.point(this.stage.bossSide(this.session), this.session.world.boss?.name ?? '');
    this.ui.needClick(this.playing && !this.session.cut && !this.controls.locked && !this.driver && this.session.tutorial < 0 && matchMedia('(pointer: fine)').matches);
    this.stage.render();
    // Cả ở menu: máy yếu mà không hạ độ phân giải thì nút bấm cũng ì.
    if (!this.driver) this.stage.adapt(raw);
  };
}
