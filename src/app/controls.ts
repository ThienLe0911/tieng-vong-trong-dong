import { noInput, type Input } from '../core/input.ts';

/** Phím và chuột. Lần bấm nhanh hơn một khung hình vẫn được giữ lại cho bước mô phỏng kế. */
export class Controls {
  private held = new Set<string>();
  private pressed = new Set<string>();
  private mouse = false;
  private repeat = 0;
  /** Chuột đã xoay bao nhiêu từ lần đọc trước (điểm ảnh). */
  dx = 0;
  dy = 0;
  /** false khi đang ở menu: phím không tới nhân vật. */
  active = false;
  private canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    addEventListener('keydown', (e) => {
      if (!this.active || e.ctrlKey || e.metaKey || e.altKey) return;
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0) return;
      this.mouse = true;
      this.repeat = 0;
      this.pressed.add('Mouse');
      this.lock();
    });
    addEventListener('mouseup', () => (this.mouse = false));
    addEventListener('mousemove', (e) => {
      if (!this.active || !(this.locked || this.mouse)) return;
      this.dx += e.movementX;
      this.dy += e.movementY;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get locked() {
    return document.pointerLockElement === this.canvas;
  }
  lock() {
    if (this.locked) return;
    try {
      // Trình duyệt có thể từ chối (vừa thoát khóa chuột xong); khi đó vẫn chơi được bằng phím.
      const r = this.canvas.requestPointerLock() as unknown;
      if (r instanceof Promise) r.catch(() => {});
    } catch {
      // Không hỗ trợ khóa chuột.
    }
  }
  unlock() {
    if (this.locked) document.exitPointerLock();
  }

  reset() {
    this.held.clear();
    this.pressed.clear();
    this.mouse = false;
    this.dx = this.dy = 0;
  }

  /** Độ xoay camera (radian) từ chuột và phím mũi tên. */
  look(dt: number, sens: number): [number, number] {
    const k = 0.0023 * sens;
    const on = (c: string) => (this.held.has(c) ? 1 : 0);
    const out: [number, number] = [this.dx * k + (on('ArrowRight') - on('ArrowLeft')) * 2.4 * dt, this.dy * k + (on('ArrowDown') - on('ArrowUp')) * 1.4 * dt];
    this.dx = this.dy = 0;
    return out;
  }

  /** Đọc lệnh cho một bước mô phỏng, theo hướng camera. */
  read(yaw: number, dt: number): Input {
    const i = noInput();
    i.aim = yaw;
    if (!this.active) return i;
    const on = (c: string) => (this.held.has(c) ? 1 : 0);
    const hit = (...cs: string[]) => cs.some((c) => this.pressed.has(c));
    const f = on('KeyW') - on('KeyS');
    const r = on('KeyD') - on('KeyA');
    if (f || r) {
      const n = Math.hypot(f, r);
      i.mx = (Math.sin(yaw) * f - Math.cos(yaw) * r) / n;
      i.mz = (Math.cos(yaw) * f + Math.sin(yaw) * r) / n;
    }
    // Giữ chuột thì đánh tiếp.
    this.repeat += dt;
    i.attackHeld = this.mouse || this.held.has('KeyJ');
    const again = i.attackHeld && this.repeat > 0.2;
    if (again) this.repeat = 0;
    i.attack = hit('Mouse', 'KeyJ') || again;
    i.dodge = hit('Space');
    i.q = hit('KeyQ');
    i.e = hit('KeyE');
    i.r = hit('KeyR');
    i.f = hit('KeyF');
    i.fHeld = !!on('KeyF');
    i.confirm = hit('Enter', 'Space', 'Mouse', 'NumpadEnter') || !!on('Enter') || !!on('Space') || !!on('NumpadEnter') || this.mouse;
    i.skipHeld = !!on('Enter') || !!on('NumpadEnter');
    this.pressed.clear();
    return i;
  }
}

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Tab']);
