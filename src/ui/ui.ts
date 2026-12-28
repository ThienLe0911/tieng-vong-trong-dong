import { BOSSES } from '../core/data/balance.ts';
import { LAST_LEVEL, LEVELS } from '../core/data/levels.ts';
import { REWARDS, SPEAKERS } from '../core/data/script.ts';
import { ECHO_TOTAL, hasMaster, isFresh, levelOpen, missingEchoes, type Progress } from '../core/progress.ts';
import type { Session, SessionEvent } from '../core/session.ts';
import type { CdKey } from '../core/world.ts';
import { ICONS } from './icons.ts';

export type Screen = 'load' | 'menu' | 'levels' | 'help' | 'settings' | 'pause' | 'confirm' | 'clear' | 'ending' | 'error' | 'none';
export interface UiSettings {
  master: number;
  music: number;
  sfx: number;
  mouse: number;
  shake: boolean;
}
export interface UiActions {
  continue(): void;
  newGame(): void;
  level(id: number): void;
  resume(): void;
  toCheckpoint(): void;
  toMenu(): void;
  next(): void;
  settings(s: UiSettings): void;
  sound(kind: 'move' | 'ok' | 'back'): void;
}

const LETTERS = ['N', 'G', 'Â', 'N'];
/** Chỗ giấu Tiếng Vọng, theo kịch bản. */
const HIDDEN: Record<number, string> = { 1: 'trong hốc cây sau thác', 2: 'dưới gầm nhà sàn thứ ba', 3: 'trong khoang thuyền đắm', 4: 'sau chiếc trống hỏng lớn nhất' };
const SKILL_LIST: { id: CdKey; key: string; name: string }[] = [
  { id: 'dodge', key: 'Space', name: 'Né' },
  { id: 'q', key: 'Q', name: 'Nhịp Lửa' },
  { id: 'e', key: 'E', name: 'Sóng Trống' },
  { id: 'r', key: 'R', name: 'Vòng Đồng' },
  { id: 'f', key: 'F', name: 'Chim Lạc Giáng' },
];
const UNLOCK: Partial<Record<CdKey, number>> = { e: 1, r: 2, f: 3 };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html) n.innerHTML = html;
  return n;
};

/** Menu, HUD và phụ đề bằng DOM. Không giữ trạng thái luật chơi. */
export class Ui {
  screen: Screen = 'load';
  private root: HTMLElement;
  private act: UiActions;
  private settings: UiSettings;
  private panel: HTMLElement;
  private hud: HTMLElement;
  private hpFill: HTMLElement;
  private hpLag: HTMLElement;
  private hpText: HTMLElement;
  private skills = new Map<CdKey, { box: HTMLElement; veil: HTMLElement; num: HTMLElement }>();
  private echoes: HTMLElement;
  private objective: HTMLElement;
  private boss: HTMLElement;
  private bossFill: HTMLElement;
  private bossLag: HTMLElement;
  private bossTicks: HTMLElement;
  private bossName: HTMLElement;
  private bossId = '';
  private caption: HTMLElement;
  private captionKey: unknown = null;
  private float: HTMLElement;
  private call: HTMLElement;
  private callRing: HTMLElement;
  private skip: HTMLElement;
  private toast: HTMLElement;
  private toastT = 0;
  private fade: HTMLElement;
  private hurt: HTMLElement;
  private memory: HTMLElement;
  private letters: HTMLElement;
  private hint: HTMLElement;
  private side: HTMLElement;
  private cache = new Map<HTMLElement, string>();
  private lagHp = 1;
  private lagBoss = 1;
  private back: Screen = 'menu';
  private progress: Progress | null = null;
  private drum: HTMLCanvasElement | null = null;
  tempModels = false;
  canSave = true;

  constructor(root: HTMLElement, act: UiActions, settings: UiSettings) {
    this.root = root;
    this.act = act;
    this.settings = settings;
    this.memory = el('div', 'memory');
    this.letters = el('div', 'spell');
    this.hurt = el('div', 'hurt');
    this.hud = el('div', 'hud');
    this.hud.hidden = true;

    const life = el('div', 'life');
    life.append(el('div', 'life-name', 'An'));
    const bar = el('div', 'bar hp');
    this.hpLag = el('i', 'lag');
    this.hpFill = el('i', 'fill');
    bar.append(this.hpLag, this.hpFill);
    this.hpText = el('span', 'life-num');
    this.echoes = el('div', 'echoes');
    this.echoes.setAttribute('aria-label', 'Tiếng Vọng đã tìm');
    life.append(bar, this.hpText, this.echoes);

    this.objective = el('div', 'objective');
    const row = el('div', 'skills');
    for (const s of SKILL_LIST) {
      const box = el('div', 'skill', `<div class="disc">${ICONS[s.id]}</div><kbd>${s.key}</kbd>`);
      box.dataset['skill'] = s.id;
      box.title = s.name;
      const veil = el('div', 'veil');
      const num = el('b', 'num');
      box.querySelector('.disc')!.append(veil, num);
      this.skills.set(s.id, { box, veil, num });
      row.append(box);
    }

    this.boss = el('div', 'boss');
    this.bossName = el('div', 'boss-name');
    const bb = el('div', 'bar big');
    this.bossLag = el('i', 'lag');
    this.bossFill = el('i', 'fill');
    this.bossTicks = el('div', 'ticks');
    bb.append(this.bossLag, this.bossFill, this.bossTicks);
    this.boss.append(this.bossName, bb);
    this.boss.hidden = true;

    this.side = el('div', 'side', '<svg viewBox="0 0 24 48" aria-hidden="true"><path d="M20 4L5 24l15 20" fill="none" stroke="currentColor" stroke-width="6"/></svg><span></span>');
    this.side.hidden = true;
    this.hud.append(life, this.objective, row, this.boss, this.side);
    this.caption = el('div', 'caption');
    this.caption.setAttribute('aria-live', 'polite');
    this.float = el('div', 'float');
    this.call = el('div', 'call', `<div class="call-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="go" cx="60" cy="60" r="52" pathLength="1"/></svg><kbd>F</kbd></div><p>Giữ F để <strong>Gọi tên</strong></p>`);
    this.callRing = this.call.querySelector('.go')!;
    this.call.hidden = true;
    this.skip = el('div', 'skip', '<span></span><em>Enter: câu kế. Giữ Enter: bỏ qua cảnh</em>');
    this.toast = el('div', 'toast');
    this.hint = el('div', 'hint', 'Bấm chuột vào màn hình để xoay camera');
    this.hint.hidden = true;
    this.fade = el('div', 'fade');
    this.panel = el('div', 'screen');
    root.append(this.memory, this.letters, this.hurt, this.hud, this.caption, this.float, this.call, this.skip, this.toast, this.hint, this.fade, this.panel);
    this.panel.addEventListener('keydown', (e) => this.keys(e));
  }

  setDrum(c: HTMLCanvasElement) {
    this.drum = c;
    c.className = 'drum';
  }
  setProgress(p: Progress | null) {
    this.progress = p;
  }

  private put(n: HTMLElement, v: string) {
    if (this.cache.get(n) === v) return;
    this.cache.set(n, v);
    n.innerHTML = v;
  }
  private width(n: HTMLElement, k: number) {
    const v = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`;
    if (this.cache.get(n) === v) return;
    this.cache.set(n, v);
    n.style.transform = v;
  }

  // ---------- Màn hình ----------

  loading(k: number) {
    if (this.screen !== 'load' || !this.panel.querySelector('.load-fill')) {
      this.screen = 'load';
      this.panel.className = 'screen solid load';
      this.panel.replaceChildren(el('h1', 'title', 'Tiếng Vọng<br>Trống Đồng'), el('div', 'load-bar', '<i class="load-fill"></i>'), el('p', 'load-text', 'Đang tải'));
    }
    this.panel.querySelector<HTMLElement>('.load-fill')!.style.transform = `scaleX(${k})`;
  }

  error(title: string, text: string) {
    this.screen = 'error';
    this.panel.className = 'screen solid';
    const again = this.button('Tải lại trang', () => location.reload());
    this.panel.replaceChildren(el('h2', '', title), el('p', 'lead', text), again);
    again.focus();
  }

  private button(label: string, run: () => void, cls = ''): HTMLButtonElement {
    const b = el('button', `btn ${cls}`.trim(), label);
    b.type = 'button';
    b.addEventListener('click', () => {
      this.act.sound(cls.includes('back') ? 'back' : 'ok');
      run();
    });
    b.addEventListener('focus', () => this.act.sound('move'));
    return b;
  }

  show(s: Screen, session?: Session) {
    const from = this.screen;
    this.screen = s;
    this.panel.replaceChildren();
    this.panel.className = `screen ${s}`;
    this.panel.hidden = s === 'none';
    this.root.dataset['screen'] = s;
    if (s === 'none') {
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    if (s === 'help' || s === 'settings' || s === 'levels' || s === 'confirm') {
      if (from === 'menu' || from === 'pause') this.back = from;
    }
    const build: Partial<Record<Screen, () => void>> = {
      menu: () => this.menu(),
      levels: () => this.levels(),
      help: () => this.help(),
      settings: () => this.settingsScreen(),
      pause: () => this.pause(),
      confirm: () => this.confirm(),
      clear: () => this.clear(session!),
      ending: () => this.ending(session!),
    };
    build[s]?.();
    this.panel.querySelector<HTMLElement>('button:not(:disabled), input')?.focus({ preventScroll: true });
  }

  /** Quay lại màn trước; trả về false nếu không có gì để quay lại. */
  goBack(): boolean {
    if (!['help', 'settings', 'levels', 'confirm'].includes(this.screen)) return false;
    this.show(this.back);
    this.act.sound('back');
    return true;
  }
  private backButton() {
    return this.button('Quay lại', () => this.show(this.back), 'back');
  }

  private menu() {
    const p = this.progress;
    const fresh = !p || isFresh(p);
    const box = el('nav', 'menu-list');
    if (!fresh) box.append(this.button('Chơi tiếp', () => this.act.continue(), 'main'));
    box.append(this.button('Chơi mới', () => (fresh ? this.act.newGame() : this.show('confirm')), fresh ? 'main' : ''));
    if (!fresh) box.append(this.button('Chọn ải', () => this.show('levels')));
    box.append(this.button('Hướng dẫn', () => this.show('help')), this.button('Cài đặt', () => this.show('settings')));
    const left = el('div', 'menu-left');
    left.append(el('h1', 'title', 'Tiếng Vọng<br>Trống Đồng'), box);
    if (!fresh) box.querySelector('button')!.append(el('small', '', this.where(p)));
    const foot = el('p', 'foot');
    const notes: string[] = [];
    if (this.tempModels) notes.push('Bản dựng thử: nhân vật đang dùng model tạm.');
    if (!this.canSave) notes.push('Trình duyệt đang chặn lưu, tiến trình sẽ mất khi đóng trang.');
    foot.textContent = notes.join(' ');
    if (this.drum) this.panel.append(this.drum);
    this.panel.append(left, foot);
  }
  private where(p: Progress) {
    const l = LEVELS[p.at.level]!;
    const at = p.at.cp === 'man-cam' ? 'trước Màn Câm' : p.at.cp === 'cp' ? 'điểm lưu trước boss' : 'đầu ải';
    return `${l.id === 0 ? l.name : `Ải ${l.id}, ${l.name}`}: ${at}`;
  }

  private levels() {
    const p = this.progress!;
    const list = el('div', 'levels-list');
    for (const l of LEVELS) {
      const open = levelOpen(p, l.id);
      const b = this.button('', () => this.act.level(l.id), 'level');
      const got = p.echoes.includes(l.id);
      const echo = l.echo ? `<span class="tag ${got ? 'got' : ''}">${got ? `Tiếng Vọng: ${l.echo.letter}` : 'Chưa tìm Tiếng Vọng'}</span>` : '';
      b.innerHTML = `<span class="lv-num">${l.id === 0 ? 'Mở đầu' : `Ải ${l.id}`}</span><span class="lv-name">${open ? l.name : 'Chưa mở'}</span>${open ? echo : ''}`;
      b.disabled = !open;
      b.dataset['level'] = String(l.id);
      list.append(b);
    }
    this.panel.append(el('h2', '', 'Chọn ải'), el('p', 'lead', 'Chơi lại ải không làm mất chiêu hay Tiếng Vọng đã có.'), list, this.backButton());
  }

  private help() {
    const rows: [string, string][] = [
      ['W A S D', 'Di chuyển'],
      ['Chuột', 'Xoay camera (hoặc phím mũi tên)'],
      ['Chuột trái', 'Đánh, bấm liên tiếp để ra chuỗi 3 đòn (hoặc phím J)'],
      ['Space', 'Né, không trúng đòn trong lúc lướt'],
      ['Q', 'Nhịp Lửa: lao tới bổ dùi, gây cháy'],
      ['E', 'Sóng Trống: đẩy lùi và làm choáng, phá khiên. Mở sau ải 1'],
      ['R', 'Vòng Đồng: chặn đòn 3 giây, phản đạn. Mở sau ải 2'],
      ['F', 'Chim Lạc Giáng: Đốm bổ xuống một vùng. Mở sau ải 3'],
      ['Enter', 'Sang câu thoại kế, giữ để bỏ qua cảnh'],
      ['Esc', 'Tạm dừng'],
    ];
    const t = el('table', 'keys');
    t.innerHTML = rows.map(([k, v]) => `<tr><th><kbd>${k}</kbd></th><td>${v}</td></tr>`).join('');
    this.panel.append(el('h2', '', 'Hướng dẫn'), t, el('p', 'lead', 'Vùng đỏ dưới đất là chỗ đòn sắp chạm. Đốm bay trước để chỉ đường; khi nó sáng nhấp nháy là gần một Tiếng Vọng.'), this.backButton());
  }

  private settingsScreen() {
    const form = el('div', 'form');
    const slider = (key: 'master' | 'music' | 'sfx' | 'mouse', label: string, min: number, max: number) => {
      const id = `set-${key}`;
      const row = el('div', 'row', `<label for="${id}">${label}</label>`);
      const i = el('input');
      i.type = 'range';
      i.id = id;
      i.min = String(min * 100);
      i.max = String(max * 100);
      i.step = '5';
      i.value = String(Math.round(this.settings[key] * 100));
      const out = el('output', '', `${i.value}%`);
      i.addEventListener('input', () => {
        this.settings = { ...this.settings, [key]: Number(i.value) / 100 };
        out.textContent = `${i.value}%`;
        this.act.settings(this.settings);
      });
      row.append(i, out);
      form.append(row);
    };
    slider('master', 'Âm lượng chung', 0, 1);
    slider('music', 'Nhạc', 0, 1);
    slider('sfx', 'Hiệu ứng', 0, 1);
    slider('mouse', 'Độ nhạy chuột', 0.2, 2);
    const row = el('div', 'row', '<label for="set-shake">Rung màn hình</label>');
    const c = el('input');
    c.type = 'checkbox';
    c.id = 'set-shake';
    c.checked = this.settings.shake;
    c.addEventListener('change', () => {
      this.settings = { ...this.settings, shake: c.checked };
      this.act.settings(this.settings);
    });
    row.append(c);
    form.append(row);
    this.panel.append(el('h2', '', 'Cài đặt'), form, this.backButton());
  }

  private pause() {
    const box = el('nav', 'menu-list');
    box.append(
      this.button('Tiếp tục', () => this.act.resume(), 'main'),
      this.button('Về điểm lưu', () => this.act.toCheckpoint()),
      this.button('Hướng dẫn', () => this.show('help')),
      this.button('Cài đặt', () => this.show('settings')),
      this.button('Về menu', () => this.act.toMenu(), 'back'),
    );
    this.panel.append(el('h2', '', 'Tạm dừng'), box);
  }

  private confirm() {
    const yes = this.button('Xóa và chơi mới', () => this.act.newGame());
    const no = this.button('Giữ lại', () => this.show(this.back), 'main back');
    const box = el('div', 'choices');
    box.append(no, yes);
    this.panel.append(el('h2', '', 'Chơi mới?'), el('p', 'lead', 'Tiến trình đang có sẽ bị xóa, gồm chiêu và Tiếng Vọng. Cài đặt vẫn giữ nguyên.'), box);
  }

  private clear(s: Session) {
    const r = REWARDS[s.levelId]!;
    const got = s.progress.echoes.includes(s.levelId);
    const icon = ({ 1: 'e', 2: 'r', 3: 'f' } as const)[s.levelId as 1 | 2 | 3];
    this.panel.append(
      el('p', 'over', `Mảnh trống ${r.shard} trên 4`),
      el('div', 'reward-icon', icon ? ICONS[icon] : ICONS.master),
      el('h2', '', `${s.levelId === 4 ? 'Nhận' : 'Mở khóa'} ${r.title}`),
      el('p', 'lead', r.text),
      el('p', `echo-note ${got ? 'got' : ''}`, got ? `Tiếng Vọng của ải này: ${LETTERS[s.levelId - 1]}` : 'Ải này còn một Tiếng Vọng chưa tìm. Có thể chơi lại ải từ menu.'),
      this.button('Đi tiếp', () => this.act.next(), 'main'),
    );
  }

  private ending(s: Session) {
    const p = s.progress;
    const miss = missingEchoes(p);
    const box = el('div', 'choices wrap');
    if (s.ending === 1) {
      const text = miss > 0 ? `Còn thiếu ${miss} trên ${ECHO_TOTAL} Tiếng Vọng.` : 'Bạn đã có đủ bốn Tiếng Vọng. Lên lại Đài Im Lặng để gọi tên.';
      this.panel.append(el('p', 'over', 'Kết 1'), el('h2', '', 'Người đánh trống'), el('p', 'lead missing', text));
      if (miss > 0) {
        const ul = el('ul', 'miss-list');
        for (const l of LEVELS) if (l.echo && !p.echoes.includes(l.id)) {
          ul.append(el('li', '', `Ải ${l.id}, ${l.name}: ${HIDDEN[l.id]}`));
          box.append(this.button(`Chơi lại ải ${l.id}`, () => this.act.level(l.id)));
        }
        this.panel.append(ul);
      } else box.append(this.button('Lên lại Đài Im Lặng', () => this.act.level(LAST_LEVEL), 'main'));
    } else {
      this.panel.append(el('p', 'over', 'Kết 2'), el('h2', '', 'Gọi tên'), el('p', 'big-name', 'N G Â N'), el('p', 'lead', 'Cảm ơn bạn đã gọi chị về ăn cơm.'));
      box.append(this.button('Chọn ải', () => { this.back = 'menu'; this.act.toMenu(); this.show('levels'); }));
    }
    box.append(this.button('Về menu', () => this.act.toMenu(), 'back'));
    this.panel.append(box);
  }

  private keys(e: KeyboardEvent) {
    const dir = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0;
    if (!dir) return;
    const xs = [...this.panel.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
    const i = xs.indexOf(document.activeElement as HTMLElement);
    xs[(i + dir + xs.length) % xs.length]?.focus();
    e.preventDefault();
  }

  // ---------- Trong trận ----------

  /** Màn đen loáng qua khi chuyển cảnh. */
  blink() {
    this.fade.classList.remove('go');
    void this.fade.offsetWidth;
    this.fade.classList.add('go');
  }
  say(text: string, t = 2.6) {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    this.toastT = t;
  }
  needClick(on: boolean) {
    if (this.hint.hidden === on) this.hint.hidden = !on;
  }

  /** Mũi tên chỉ phía boss khi nó ở ngoài khung hình. */
  point(side: -1 | 0 | 1, name: string) {
    this.side.hidden = side === 0;
    this.side.classList.toggle('right', side > 0);
    if (side) this.put(this.side.querySelector('span')!, name);
  }

  update(s: Session, dt: number, playing: boolean) {
    const inGame = playing && !['menu', 'levels'].includes(this.screen);
    const w = s.world;
    const p = w.player;
    const fighting = inGame && s.phase === 'play';
    this.hud.hidden = !fighting;
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toast.classList.remove('on');

    if (fighting) {
      const k = p.hp / p.maxHp;
      this.lagHp = k > this.lagHp ? k : this.lagHp + (k - this.lagHp) * (1 - Math.exp(-3 * dt));
      this.width(this.hpFill, k);
      this.width(this.hpLag, this.lagHp);
      this.put(this.hpText, `${Math.ceil(p.hp)}`);
      this.hud.classList.toggle('low', k <= 0.3);
      this.put(this.echoes, LETTERS.map((c, i) => `<span class="${s.progress.echoes.includes(i + 1) ? 'got' : ''}">${s.progress.echoes.includes(i + 1) ? c : ''}</span>`).join(''));
      this.put(this.objective, s.objective);
      this.objective.classList.toggle('teach', s.tutorial >= 0);
      for (const { id } of SKILL_LIST) {
        const sk = this.skills.get(id)!;
        const open = id === 'dodge' || id === 'q' || w.unlocks[id];
        const cd = p.cds[id];
        const cls = `skill${open ? '' : ' locked'}${open && cd <= 0 ? ' ready' : ''}${id === 'r' && p.shield > 0 ? ' active' : ''}`;
        if (sk.box.className !== cls) sk.box.className = cls;
        const veil = open ? `${((cd / w.cooldown(id)) * 360).toFixed(0)}deg` : '360deg';
        if (this.cache.get(sk.veil) !== veil) {
          this.cache.set(sk.veil, veil);
          sk.veil.style.setProperty('--a', veil);
        }
        this.put(sk.num, !open ? `Ải ${UNLOCK[id]}` : cd > 0 ? (cd < 1 ? cd.toFixed(1).replace('.', ',') : String(Math.ceil(cd))) : '');
      }
      const b = w.boss;
      this.boss.hidden = !b;
      if (b) {
        if (this.bossId !== b.id) {
          this.bossId = b.id;
          this.lagBoss = 1;
          this.put(this.bossName, b.name);
          this.put(this.bossTicks, BOSSES[b.id].phases.map((x) => `<s style="left:${x * 100}%"></s>`).join(''));
        }
        const v = b.hp / b.maxHp;
        this.lagBoss = v > this.lagBoss ? v : this.lagBoss + (v - this.lagBoss) * (1 - Math.exp(-2.5 * dt));
        this.width(this.bossFill, v);
        this.width(this.bossLag, this.lagBoss);
        this.boss.classList.toggle('guard', b.shield > 0 || b.state === 'phase');
      } else this.bossId = '';
    }
    this.root.classList.toggle('silent', inGame && !!w.boss?.silent && !s.cut);
    this.speech(s, inGame);
  }

  private speech(s: Session, on: boolean) {
    const cut = on ? s.cut : null;
    const c = cut?.caption ?? null;
    this.root.classList.toggle('cine', !!cut);
    this.skip.classList.toggle('on', !!cut && c?.kind !== 'call' && c?.kind !== 'end');
    this.skip.querySelector('span')!.style.transform = `scaleX(${cut?.skip ?? 0})`;
    this.call.hidden = c?.kind !== 'call';
    if (c?.kind === 'call') this.callRing.style.strokeDashoffset = String(1 - cut!.call);
    if (c === this.captionKey) return;
    this.captionKey = c;
    const air = c?.kind === 'line' && c.who === 'vo-thanh';
    this.caption.className = 'caption';
    this.float.className = 'float';
    this.caption.replaceChildren();
    this.float.replaceChildren();
    if (!c || c.kind === 'call') return;
    if (air) {
      // Vô Thanh không có tiếng: chữ hiện giữa không trung, từng chữ một.
      const line = el('p');
      line.setAttribute('aria-label', c.text);
      c.text.split(' ').forEach((t, i) => {
        const w = el('span');
        w.textContent = t;
        w.style.animationDelay = `${i * 0.09}s`;
        line.append(w, ' ');
      });
      this.float.append(line);
      this.float.classList.add('on');
      return;
    }
    if (c.kind === 'letter' || c.kind === 'end') {
      const b = el('p', c.kind);
      b.textContent = c.text;
      this.float.append(b);
      this.float.classList.add('on', 'solo');
      return;
    }
    if (c.kind === 'line') {
      const name = el('strong');
      name.textContent = SPEAKERS[c.who] ?? '';
      this.caption.append(name);
      if (c.note) {
        const n = el('em');
        n.textContent = c.note;
        this.caption.append(n);
      }
    }
    const t = el('p');
    t.textContent = c.kind === 'quote' ? `“${c.text}”` : c.text;
    this.caption.append(t);
    this.caption.classList.add('on', c.kind);
  }

  on(e: SessionEvent, s: Session) {
    switch (e.type) {
      case 'fade':
      case 'map':
      case 'respawn':
        this.blink();
        break;
      case 'hurt':
        this.hurt.classList.remove('go');
        void this.hurt.offsetWidth;
        this.hurt.classList.add('go');
        break;
      case 'playerDown':
        this.say('An gục xuống. Tiếng trống gọi cô dậy…', 2.2);
        break;
      case 'checkpoint':
        this.say('Đã lưu. Máu đã hồi đầy');
        break;
      case 'zoneClear':
        this.say('Sương tan');
        break;
      case 'denied':
        if (e.why === 'locked' && UNLOCK[e.id]) this.say(`Chiêu này mở sau khi qua ải ${UNLOCK[e.id]}`, 1.6);
        break;
      case 'fx':
        if (e.fx === 'ky-uc') this.memory.classList.add('on');
        if (e.fx === 'hat-du') this.spell();
        if (e.fx === 'im') this.root.classList.add('mute');
        if (e.fx === 'co-tieng' || e.fx === 'suong') this.root.classList.remove('mute');
        break;
      case 'phase':
        if (e.boss === 'vo-thanh' && e.phase === 2) this.say('Mặt nạ nứt. Vô Thanh dùng chính chiêu của An');
        if (e.boss === 'cu-tram') this.say('Nghe nhịp gõ của thầy');
        break;
    }
    if (e.type === 'sceneEnd' || e.type === 'map') {
      this.memory.classList.remove('on');
      this.letters.classList.remove('on');
      this.root.classList.remove('mute');
    }
    void s;
  }

  /** Bốn chữ cái của bốn Tiếng Vọng bay tới ghép thành tên giữa không trung. */
  private spell() {
    this.letters.replaceChildren(...LETTERS.map((c) => el('span', '', c)));
    this.letters.classList.remove('on');
    void this.letters.offsetWidth;
    this.letters.classList.add('on');
  }

  /** Có Dùi của thầy thì đổi màu khung chiêu. */
  master(p: Progress) {
    this.root.classList.toggle('master', hasMaster(p));
  }
}
