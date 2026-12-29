import { ECHO_HINT, PLAYER, RESPAWN_DELAY, STEP, type EnemyKind } from './data/balance.ts';
import { LAST_LEVEL, levelDef } from './data/levels.ts';
import { CALL_NAME, ENDING_1, ENDING_2, NIGHT, PROLOGUE, SCRIPTS, type Mood, type Step } from './data/script.ts';
import { Cutscene } from './cutscene.ts';
import type { Input } from './input.ts';
import type { LevelGeo } from './level.ts';
import { along, dist, yawTo, type Vec } from './math.ts';
import { hasAllEchoes, hasMaster, hasSkill, withCleared, withEcho, withEnding, withPoint, type Checkpoint, type Progress } from './progress.ts';
import { World, type GameEvent, type Unlocks } from './world.ts';

export type Phase = 'scene' | 'play' | 'clear' | 'ending';
export type StoryEvent =
  | { type: 'fx'; fx: string }
  | { type: 'fade' }
  | { type: 'map'; level: number; mood: Mood }
  | { type: 'save' }
  | { type: 'checkpoint'; x: number; z: number }
  | { type: 'echo'; level: number }
  | { type: 'respawn' }
  | { type: 'zone'; x: number; z: number; r: number }
  | { type: 'zoneClear' }
  | { type: 'bossStart' }
  | { type: 'tutorial'; step: number }
  | { type: 'sceneStart' }
  | { type: 'sceneEnd' };
export type SessionEvent = GameEvent | StoryEvent;

export const unlocksOf = (p: Progress): Unlocks => ({ e: hasSkill(p, 'e'), r: hasSkill(p, 'r'), f: hasSkill(p, 'f'), master: hasMaster(p) });

/** Các bước hướng dẫn ở mở đầu. */
export const TUTORIAL = ['Bấm W A S D để di chuyển tới vòng sáng', 'Chuột trái để đánh. Hạ cả ba hình nộm rơm', 'Bấm Space để né', 'Bấm Q để dùng Nhịp Lửa'] as const;
const TUTORIAL_MARK = { x: 4, z: 2 };
const DUMMIES: Vec[] = [{ x: 7, z: -3 }, { x: 9.5, z: 0.5 }, { x: 6, z: -7 }];

/** Một lượt chơi: ghép mô phỏng chiến đấu, luồng ải và cảnh truyện. */
export class Session {
  progress: Progress;
  levelId: number;
  world: World;
  cut: Cutscene | null = null;
  phase: Phase = 'play';
  mood: Mood = 'thuong';
  /** Bản đồ đang hiện (cảnh kết đổi về làng). */
  mapLevel: number;
  /** Kết đang chiếu hoặc vừa chiếu xong. */
  ending: 0 | 1 | 2 = 0;
  /** Bước hướng dẫn đang chờ, -1 khi không có. */
  tutorial = -1;
  zone = -1;
  zoneActive = false;
  private group = 0;
  private spawnWait = 0;
  cleared = new Set<number>();
  /** Cảnh đã xem trong lần vào ải này, không chiếu lại khi hồi sinh. */
  private seen = new Set<string>();
  private events: SessionEvent[] = [];
  private then: (() => void) | null = null;
  private deadT = 0;
  private downT = 0;
  private forkT = -1;
  /** Còn bao nhiêu giây Đốm chỉ về ngách giấu Tiếng Vọng. */
  private hintT = 0;
  private seed: number;
  private confirmHeld = true;

  constructor(progress: Progress, seed = 1) {
    this.progress = progress;
    this.seed = seed;
    this.levelId = progress.at.level;
    this.mapLevel = this.levelId;
    this.world = this.makeWorld();
    this.load(progress.at.cp);
  }

  private makeWorld() {
    return new World(levelDef(this.levelId), unlocksOf(this.progress), this.seed++);
  }
  private emit(e: SessionEvent) {
    this.events.push(e);
  }
  drain(): SessionEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }
  private save(p: Progress) {
    this.progress = p;
    this.world.unlocks = unlocksOf(p);
    this.emit({ type: 'save' });
  }

  get def() {
    return levelDef(this.levelId);
  }
  get script() {
    return SCRIPTS[this.levelId]!;
  }
  get geo(): LevelGeo {
    return this.world.geo;
  }

  // ---------- Vào ải, hồi sinh ----------

  /** Dựng lại thế giới ở một điểm lưu. */
  private load(cp: Checkpoint) {
    this.world = this.makeWorld();
    this.mapLevel = this.levelId;
    this.zoneActive = false;
    this.deadT = this.downT = this.hintT = 0;
    this.forkT = -1;
    this.phase = 'play';
    this.cut = null;
    this.mood = this.levelId === 0 ? 'chieu' : 'thuong';
    this.emit({ type: 'map', level: this.levelId, mood: this.mood });
    if (cp !== 'start') this.def.zones.forEach((_, i) => this.cleared.add(i));
    if (cp === 'cp') this.placeAt(this.def.checkpoint!);
    if (cp === 'man-cam') return this.startManCam();
    if (cp === 'start') {
      if (this.levelId === 0) this.play(PROLOGUE, () => this.startTutorial());
      else this.once('intro', this.script.intro, () => {});
    }
  }

  private placeAt(node: string) {
    const n = this.geo.node(node);
    const p = this.world.player;
    p.x = n.x;
    p.z = n.z;
    p.yaw = Math.PI;
  }

  /** Bắt đầu một ải từ đầu (menu chọn ải hoặc đi tiếp). */
  enterLevel(id: number) {
    this.levelId = id;
    this.cleared.clear();
    this.seen.clear();
    this.ending = 0;
    this.tutorial = -1;
    this.save(withPoint(this.progress, id, 'start'));
    this.load('start');
  }

  respawn() {
    this.emit({ type: 'respawn' });
    const at = this.progress.at;
    this.load(at.level === this.levelId ? at.cp : 'start');
  }

  // ---------- Cảnh truyện ----------

  private once(key: string, steps: Step[], then: () => void) {
    if (this.seen.has(key)) return then();
    this.seen.add(key);
    this.play(steps, then);
  }

  private play(steps: Step[], then: () => void) {
    if (!steps.length) return then();
    this.phase = 'scene';
    this.then = then;
    this.world.clearThreats();
    this.emit({ type: 'sceneStart' });
    this.cut = new Cutscene(steps, {
      geo: () => (this.mapLevel === this.levelId ? this.geo : (this.sceneGeo ??= new World(levelDef(this.mapLevel), unlocksOf(this.progress)).geo)),
      scene: (level, mood) => {
        this.mapLevel = level;
        this.mood = mood;
        this.sceneGeo = null;
        this.emit({ type: 'map', level, mood });
      },
      fx: (name) => this.emit({ type: 'fx', fx: name }),
      fade: () => this.emit({ type: 'fade' }),
    });
    this.syncAn();
    if (this.cut.done) this.endScene();
  }
  private sceneGeo: LevelGeo | null = null;

  /** Độ cao mặt đất của bản đồ đang hiện. */
  height(p: Vec): number {
    if (this.mapLevel === this.levelId) return this.geo.height(p);
    this.sceneGeo ??= new World(levelDef(this.mapLevel), unlocksOf(this.progress)).geo;
    return this.sceneGeo.height(p);
  }

  /** An trong cảnh chính là nhân vật người chơi, trừ khi cảnh ở bản đồ khác. */
  private syncAn() {
    const a = this.cut?.actors.get('an');
    if (!a || this.mapLevel !== this.levelId) return;
    const p = this.world.player;
    p.x = a.x;
    p.z = a.z;
    p.yaw = a.yaw;
  }

  private endScene() {
    this.cut = null;
    this.phase = 'play';
    const p = this.world.player;
    if (p.state !== 'dead') {
      p.state = 'free';
      p.anim = { name: 'idle', seq: p.anim.seq + 1, dur: 0 };
    }
    this.world.settle(p, PLAYER.radius);
    this.emit({ type: 'sceneEnd' });
    const then = this.then;
    this.then = null;
    then?.();
  }

  // ---------- Bước chính ----------

  step(i: Input) {
    const press = i.confirm && !this.confirmHeld;
    this.confirmHeld = i.confirm;
    if (this.phase === 'scene') {
      this.cut!.step(i);
      this.syncAn();
      if (this.cut!.done) this.endScene();
      return;
    }
    if (this.phase === 'clear') {
      if (press) this.nextLevel();
      return;
    }
    if (this.phase === 'ending') return;

    this.world.step(i);
    for (const e of this.world.drain()) {
      this.emit(e);
      if (e.type === 'fork') this.forkT = 0.9;
      if (e.type === 'bossDown') this.downT = 2.2;
    }
    const p = this.world.player;
    if (p.state === 'dead') {
      this.deadT += STEP;
      if (this.deadT > RESPAWN_DELAY) this.respawn();
      return;
    }
    if (this.forkT > 0) {
      p.guard = 1;
      this.forkT -= STEP;
      if (this.forkT <= 0) this.fork();
      return;
    }
    if (this.downT > 0) {
      p.guard = 1;
      this.downT -= STEP;
      if (this.downT <= 0) this.bossDefeated();
      return;
    }
    if (this.world.boss) return;
    if (this.tutorial >= 0) return this.stepTutorial();
    this.hintT = Math.max(0, this.hintT - STEP);
    this.stepZones();
    this.stepEcho();
    this.stepGates();
  }

  // ---------- Hướng dẫn ----------

  private startTutorial() {
    this.tutorial = 0;
    // Quay An về phía vòng sáng, để bấm W là đi đúng hướng.
    this.world.player.yaw = yawTo(this.world.player, TUTORIAL_MARK);
    this.emit({ type: 'tutorial', step: 0 });
  }
  get tutorialMark(): Vec | null {
    return this.tutorial === 0 ? TUTORIAL_MARK : null;
  }
  private stepTutorial() {
    const w = this.world;
    const p = w.player;
    const go = (n: number) => {
      this.tutorial = n;
      this.emit({ type: 'tutorial', step: n });
    };
    switch (this.tutorial) {
      case 0:
        if (dist(p, TUTORIAL_MARK) < 1.6) {
          for (const d of DUMMIES) w.spawnEnemy('hinh-nom', d.x, d.z);
          go(1);
        }
        break;
      case 1:
        if (!w.enemies.length) go(2);
        break;
      case 2:
        if (p.state === 'dodge') go(3);
        break;
      case 3:
        if (p.state === 'q' && p.done) {
          this.tutorial = -1;
          this.play(NIGHT, () => {
            this.save(withCleared(this.progress, 0));
            this.goTo(1);
          });
        }
        break;
    }
  }

  private goTo(level: number) {
    this.levelId = level;
    this.cleared.clear();
    this.seen.clear();
    this.load('start');
  }

  // ---------- Đợt quái ----------

  private stepZones() {
    const w = this.world;
    if (this.zoneActive) {
      const z = this.def.zones[this.zone]!;
      if (this.spawnWait > 0) {
        this.spawnWait -= STEP;
        if (this.spawnWait <= 0) this.spawnGroup(z.groups[this.group]!, z.node);
        return;
      }
      if (w.enemies.length) return;
      this.group++;
      if (this.group < z.groups.length) {
        this.spawnWait = 0.9;
        return;
      }
      this.zoneActive = false;
      w.confine = null;
      this.cleared.add(this.zone);
      this.emit({ type: 'zoneClear' });
      if (this.echoPending && this.geo.beside(this.def.echo!.node).includes(z.node)) this.hintT = ECHO_HINT;
      const after = this.script.after[this.zone];
      if (after) this.play(after, () => {});
      return;
    }
    const k = this.def.zones.findIndex((z, i) => {
      const n = this.geo.node(z.node);
      return !this.cleared.has(i) && dist(w.player, n) < n.r - 1.6;
    });
    if (k < 0) return;
    const before = this.script.before[k];
    if (before) this.once(`before${k}`, before, () => this.startZone(k));
    else this.startZone(k);
  }

  private startZone(k: number) {
    const n = this.geo.node(this.def.zones[k]!.node);
    this.zone = k;
    this.zoneActive = true;
    this.hintT = 0;
    this.group = 0;
    this.spawnWait = 0.35;
    this.world.confine = { x: n.x, z: n.z, r: n.r };
    this.emit({ type: 'zone', x: n.x, z: n.z, r: n.r });
  }

  private spawnGroup(kinds: EnemyKind[], node: string) {
    const w = this.world;
    const n = this.geo.node(node);
    const base = yawTo(w.player, n) + w.rng.range(-0.4, 0.4);
    kinds.forEach((kind, i) => {
      const a = base + (i - (kinds.length - 1) / 2) * 0.62;
      const p = along(n, a, n.r * w.rng.range(0.55, 0.72));
      // Không hiện hình ngay sát An.
      if (dist(p, w.player) < 4) Object.assign(p, along(n, yawTo(w.player, n), n.r * 0.7));
      const e = w.spawnEnemy(kind, p.x, p.z);
      w.settle(e, 1);
    });
  }

  // ---------- Tiếng Vọng, điểm lưu, boss ----------

  get echoPending(): boolean {
    return !!this.def.echo && !this.progress.echoes.includes(this.levelId);
  }
  private stepEcho() {
    if (this.zoneActive || !this.echoPending) return;
    if (dist(this.world.player, this.geo.node(this.def.echo!.node)) > 2.2) return;
    this.save(withEcho(this.progress, this.levelId));
    this.emit({ type: 'echo', level: this.levelId });
    this.play(this.script.echo, () => {});
  }

  private get pathDone() {
    return this.def.zones.every((_, i) => this.cleared.has(i));
  }
  private stepGates() {
    if (!this.pathDone || this.zoneActive || this.phase !== 'play') return;
    const w = this.world;
    const cp = this.def.checkpoint;
    const at = this.progress.at;
    if (cp && !(at.level === this.levelId && at.cp === 'cp')) {
      const n = this.geo.node(cp);
      if (dist(w.player, n) < n.r - 1) {
        w.heal(w.player.maxHp);
        this.save(withPoint(this.progress, this.levelId, 'cp'));
        this.emit({ type: 'checkpoint', x: n.x, z: n.z });
      }
    }
    const boss = this.def.boss;
    if (!boss) return;
    const n = this.geo.node(boss.node);
    if (dist(w.player, n) < n.r - 4)
      this.once('boss', this.script.bossIntro, () => {
        w.heal(w.player.maxHp);
        w.startBoss(boss.id);
        this.emit({ type: 'bossStart' });
      });
  }

  private bossDefeated() {
    const w = this.world;
    const id = w.boss!.id;
    w.boss = null;
    w.ally = null;
    w.confine = null;
    w.holes = [];
    if (id === 'man-cam') return this.playEnding(2, ENDING_2);
    if (id === 'vo-thanh') return this.playEnding(1, ENDING_1);
    this.play(this.script.bossOutro, () => {
      this.save(withCleared(this.progress, this.levelId));
      this.phase = 'clear';
    });
  }

  /** Vô Thanh còn 10% máu. */
  private fork() {
    this.forkT = -1;
    if (!hasAllEchoes(this.progress)) return;
    this.world.boss = null;
    this.play(CALL_NAME, () => {
      this.save(withPoint(this.progress, LAST_LEVEL, 'man-cam'));
      this.startManCam();
    });
  }

  private startManCam() {
    const w = this.world;
    const n = this.geo.node(this.def.boss!.node);
    const p = w.player;
    if (dist(p, n) > n.r - 2) {
      p.x = n.x;
      p.z = n.z + 6;
    }
    p.yaw = Math.PI;
    w.heal(p.maxHp);
    w.startBoss('man-cam');
    w.joinAlly(n.x - 4, n.z + 3);
    this.emit({ type: 'bossStart' });
  }

  private playEnding(n: 1 | 2, steps: Step[]) {
    this.ending = n;
    this.play(steps, () => {
      this.save(withEnding(this.progress, n));
      this.phase = 'ending';
    });
  }

  nextLevel() {
    if (this.phase !== 'clear') return;
    this.goTo(Math.min(this.levelId + 1, LAST_LEVEL));
  }

  // ---------- Chỉ đường ----------

  /** Khoảng đất kế tiếp phải tới, hoặc null khi đang đánh. */
  get goal(): string | null {
    if (this.phase !== 'play' || this.world.boss || this.zoneActive || this.tutorial >= 0) return null;
    const k = this.def.zones.findIndex((_, i) => !this.cleared.has(i));
    if (k >= 0) return this.def.zones[k]!.node;
    const at = this.progress.at;
    if (this.def.checkpoint && !(at.level === this.levelId && at.cp === 'cp')) return this.def.checkpoint;
    return this.def.boss?.node ?? null;
  }
  /** Điểm Đốm bay tới để chỉ đường. */
  get guide(): Vec | null {
    if (this.tutorialMark) return this.tutorialMark;
    const g = this.toEcho ? this.def.echo!.node : this.goal;
    return g ? this.geo.waypoint(this.world.player, g) : null;
  }
  /** Đốm đang rủ An vào ngách: vừa sạch bãi cạnh ngách, hoặc An đã rẽ vào ngách. */
  get toEcho(): boolean {
    return !!this.goal && this.echoPending && (this.hintT > 0 || this.geo.inNook(this.world.player, this.def.echo!.node));
  }
  /** Độ rõ của cột sáng trên Tiếng Vọng chưa nhặt, 0..1: mờ khi đang đánh để không lấn vùng báo đòn. */
  get echoBeam(): number {
    if (!this.echoPending || this.phase !== 'play' || this.world.boss) return 0;
    return this.zoneActive ? 0.3 : 1;
  }
  /** Càng gần Tiếng Vọng chưa tìm thì càng lớn, 0..1. */
  get echoSense(): number {
    if (!this.echoPending || this.phase !== 'play' || this.world.boss) return 0;
    const d = dist(this.world.player, this.geo.node(this.def.echo!.node));
    return Math.max(0, Math.min(1, (34 - d) / 28));
  }

  get objective(): string {
    if (this.phase !== 'play') return '';
    if (this.tutorial >= 0) {
      const left = this.world.enemies.length;
      return TUTORIAL[this.tutorial]! + (this.tutorial === 1 ? ` (còn ${left})` : '');
    }
    const b = this.world.boss;
    if (b) return b.silent ? 'Âm thanh đã tắt. Nhìn dấu hiệu trên mặt đất' : '';
    if (this.zoneActive) return 'Trả lại tiếng cho lũ quái';
    const g = this.goal;
    if (!g) return '';
    if (g === this.def.checkpoint) return 'Theo Đốm tới điểm lưu';
    if (g === this.def.boss?.node) return this.echoPending ? 'Phía trước là boss. Tiếng Vọng của ải này vẫn chưa tìm thấy' : 'Phía trước là boss';
    return 'Đi theo Đốm';
  }
}
