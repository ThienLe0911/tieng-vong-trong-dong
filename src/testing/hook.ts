import type { Game } from '../app/game.ts';
import { ATTACKS, beginAttack } from '../core/bosses.ts';
import { along, yawTo } from '../core/math.ts';
import { noInput } from '../core/input.ts';
import type { SessionEvent } from '../core/session.ts';
import { Bot, type BotOptions } from './bot.ts';

/**
 * Móc cho kiểm thử, chỉ có trong bản build `e2e`.
 * Chỉ thay người bấm phím bằng người chơi máy và cho chạy nhiều bước mỗi khung hình; luật chơi giữ nguyên.
 */
export function installHook(game: Game) {
  const seen: Record<string, number> = {};
  const fx: string[] = [];
  game.onEvent = (e: SessionEvent) => {
    const k = e.type === 'phase' || e.type === 'bossDown' ? `${e.type}:${e.boss}` : e.type;
    seen[k] = (seen[k] ?? 0) + 1;
    if (e.type === 'fx') fx.push(e.fx);
  };
  const hook = {
    game,
    seen,
    fx,
    state() {
      const s = game.session;
      const w = s.world;
      return {
        screen: game.ui.screen,
        inMenu: game.inMenu,
        paused: game.paused,
        phase: s.phase,
        level: s.levelId,
        map: s.mapLevel,
        ending: s.ending,
        progress: s.progress,
        tutorial: s.tutorial,
        time: w.time,
        player: { x: w.player.x, z: w.player.z, hp: w.player.hp, state: w.player.state, cds: { ...w.player.cds } },
        enemies: w.enemies.length,
        boss: w.boss ? { id: w.boss.id, hp: w.boss.hp / w.boss.maxHp, phase: w.boss.phase, silent: w.boss.silent, state: w.boss.state } : null,
        caption: s.cut?.caption ?? null,
        actors: s.cut ? [...s.cut.actors.keys()] : [],
        audio: game.audio.state,
      };
    },
    bot(opt: Partial<BotOptions>, speed = 20) {
      const b = new Bot(opt);
      game.driver = { decide: (s) => b.decide(s), speed };
    },
    /** Đứng yên nhưng vẫn cho thời gian trôi (để quái đánh An gục). */
    idle(speed = 20) {
      game.driver = { decide: () => noInput(), speed };
    },
    stop() {
      game.driver = null;
    },
    /** Chạy ngay `n` bước mô phỏng, không chờ khung hình; dừng khi rời màn chơi hoặc khi `until` đúng. */
    advance(n: number, until?: string) {
      const stop = until ? (new Function('s', `return (${until})`) as (s: unknown) => boolean) : null;
      let k = 0;
      for (; k < n && game.playing; k++) {
        if (stop?.(hook.state())) break;
        game.tick();
      }
      return k;
    },
    /** Chỉ để chụp hình: đưa boss tới một giai đoạn và bắt đầu một đòn cụ thể. */
    pose(phase: number, id: string) {
      const w = game.session.world;
      const b = w.boss!;
      const p = w.player;
      const c = w.confine!;
      p.hp = p.maxHp;
      w.clearThreats();
      w.enemies = [];
      b.phase = phase;
      b.hp = b.maxHp * ([1, ...b.thresholds][phase]! - 0.03);
      b.clones = [];
      b.slide = null;
      b.targetable = b.visible = true;
      b.silent = b.id === 'vo-thanh' && phase > 0;
      if (b.id !== 'ngu-tinh') Object.assign(b, along(c, Math.PI, c.r * 0.3));
      Object.assign(p, along(c, 0.3, c.r * 0.22));
      b.yaw = yawTo(b, p);
      p.yaw = game.stage.rig.yaw = yawTo(p, b);
      game.stage.rig.pitch = 0.36;
      beginAttack(w, b, ATTACKS[b.id].find((a) => a.id === id)!);
    },
    /** Quay camera về phía boss. */
    look(yaw?: number, pitch = 0.36) {
      const w = game.session.world;
      game.stage.rig.yaw = yaw ?? (w.boss ? yawTo(w.player, w.boss) : w.player.yaw);
      game.stage.rig.pitch = pitch;
    },
    inspect: () => game.stage.inspect(game.session),
  };
  (window as unknown as { __TVTD__: typeof hook }).__TVTD__ = hook;
}
