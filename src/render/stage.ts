import * as THREE from 'three';
import { ENEMIES, PLAYER, SKILLS } from '../core/data/balance.ts';
import { levelDef } from '../core/data/levels.ts';
import type { Actor, Cutscene } from '../core/cutscene.ts';
import type { ActorId, Mood } from '../core/data/script.ts';
import { TAU, along, angleDiff, dist, yawTo, type Vec } from '../core/math.ts';
import type { Session, SessionEvent } from '../core/session.ts';
import type { Anim } from '../core/world.ts';
import { CameraRig } from './camera.ts';
import { makeDrum } from './drum.ts';
import { ENEMY_DUST, Fx } from './fx.ts';
import { Shape, box, cyl } from './geo.ts';
import { LevelView } from './level-view.ts';
import { ActorView, crackedAt, type ModelLibrary } from './models.ts';

/** Nhân vật trong kịch bản không có model riêng. */
const ALIAS: Partial<Record<ActorId, string>> = { 'bong-tram': 'tram' };
const cracked = (s: Session, id: string) => s.world.boss?.id === id && crackedAt(id, s.world.boss.phase);
const IDLE: Anim = { name: 'idle', seq: 0, dur: 0 };
const damp = THREE.MathUtils.damp;

interface Slot {
  view: ActorView;
  used: boolean;
  fresh: boolean;
  bar?: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
}

export interface StageInfo {
  /** Khung hình trung bình gần đây. */
  fps: number;
  scale: number;
  drawCalls: number;
}

/** Vẽ một `Session`. Chỉ đọc trạng thái và nghe sự kiện, không đổi luật chơi. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly rig = new CameraRig();
  readonly info: StageInfo = { fps: 60, scale: 1, drawCalls: 0 };
  private scene = new THREE.Scene();
  private lib: ModelLibrary;
  private level!: LevelView;
  private fx = new Fx();
  private slots = new Map<string, Slot>();
  private warm: ActorView[] = [];
  private props = new Map<string, THREE.Object3D>();
  private mapKey = '';
  /** Trong ký ức: An và Đốm không có mặt. */
  memory = false;
  private domPos = new THREE.Vector3();
  private domYaw = 0;
  private domGlow: THREE.Sprite;
  private giant: { view: ActorView; x: number; z: number; t: number; dur: number } | null = null;
  private weakGlow: THREE.Sprite;
  private stepT = 0;
  private maxRatio: number;
  private slow = 0;
  private fast = 0;
  /** Dừng hình rất ngắn khi đòn mạnh trúng đích (giây). */
  freeze = 0;
  /** Bước chân chạm đất, cho phần âm thanh. */
  onStep: () => void = () => {};

  constructor(canvas: HTMLCanvasElement, lib: ModelLibrary) {
    this.lib = lib;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.maxRatio = Math.min(1.5, window.devicePixelRatio || 1);
    this.scene.add(this.fx.group);
    this.domGlow = this.fx.glow(0xffc860, 1.1);
    this.weakGlow = this.fx.glow(0xffd060, 3);
    this.weakGlow.visible = false;
    this.scene.add(this.domGlow, this.weakGlow);
    this.fx.onShake = (k, at) => {
      const d = Math.hypot(at.x - this.rig.cam.position.x, at.z - this.rig.cam.position.z);
      this.rig.shake(k * Math.max(0.2, 1 - d / 40));
    };
    this.resize();
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(this.maxRatio * this.info.scale);
    this.renderer.setSize(w, h, false);
    this.rig.aspect = this.rig.cam.aspect = w / h;
    this.rig.cam.fov = w / h < 1.4 ? 66 : 58;
    this.rig.cam.updateProjectionMatrix();
  }

  /** Dựng bản đồ. Gọi lại với cùng ải và cùng bối cảnh thì chỉ dựng mới phần cần thiết. */
  setMap(id: number, mood: Mood) {
    const key = `${id}:${mood}`;
    if (key === this.mapKey) return;
    this.mapKey = key;
    this.level?.dispose();
    this.fx.clear();
    this.level = new LevelView(levelDef(id), mood, 1024);
    this.scene.add(this.level.group);
    const L = this.level.look;
    this.scene.fog = new THREE.Fog(L.fog, L.near, L.far);
    this.scene.background = new THREE.Color(L.fog);
    this.fx.height = (p) => this.level.geo.height(p);
    for (const s of this.slots.values()) s.view.tint.uRim.value.set(L.rim);
    this.warmUp(id);
  }

  /** Dịch sẵn chất liệu của quái và boss lúc màn hình còn tối, để lần đầu chúng hiện ra không khựng. Giữ lại một bản ẩn, vì con cuối cùng chết thì shader bị bỏ. */
  private warmUp(id: number) {
    for (const v of this.warm) v.dispose();
    const def = levelDef(id);
    const kinds = new Set<string>(def.zones.flatMap((z) => z.groups.flat()));
    if (def.boss) kinds.add(def.boss.id);
    if (kinds.has('vo-thanh')) kinds.add('man-cam');
    this.warm = [...kinds].map((k) => {
      const v = new ActorView(this.lib, k);
      v.group.visible = false;
      this.scene.add(v.group);
      return v;
    });
    if (kinds.size) this.renderer.compile(this.scene, this.rig.cam);
  }

  get view() {
    return this.level;
  }

  // ---------- Nhân vật ----------

  private actor(key: string, model: string): Slot {
    let s = this.slots.get(key);
    if (!s) {
      s = { view: new ActorView(this.lib, model), used: true, fresh: true };
      s.view.tint.uRim.value.set(this.level.look.rim);
      this.scene.add(s.view.group);
      this.slots.set(key, s);
    }
    s.used = true;
    return s;
  }

  private place(s: Slot, p: Vec, y: number, yaw: number, dt: number, rate = 30) {
    const g = s.view.group;
    if (s.fresh || Math.hypot(g.position.x - p.x, g.position.z - p.z) > 3) {
      g.position.set(p.x, y, p.z);
      g.rotation.y = yaw;
      s.fresh = false;
      return;
    }
    g.position.set(damp(g.position.x, p.x, rate, dt), damp(g.position.y, y, 18, dt), damp(g.position.z, p.z, rate, dt));
    g.rotation.y += angleDiff(g.rotation.y, yaw) * (1 - Math.exp(-20 * dt));
  }

  private bar(s: Slot, k: number) {
    if (!s.bar) {
      s.bar = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.1),
        new THREE.ShaderMaterial({
          depthTest: false,
          transparent: true,
          uniforms: { uK: { value: 1 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'varying vec2 vUv; uniform float uK; void main(){ bool edge = vUv.x < 0.03 || vUv.x > 0.97 || vUv.y < 0.22 || vUv.y > 0.78; vec3 c = edge ? vec3(0.1,0.06,0.04) : vUv.x < uK ? vec3(0.95,0.72,0.32) : vec3(0.24,0.13,0.1); gl_FragColor = vec4(c, 0.92); }',
        }),
      );
      s.bar.renderOrder = 8;
      this.scene.add(s.bar);
    }
    s.bar.visible = k < 0.999 && k > 0;
    s.bar.material.uniforms['uK']!.value = k;
    s.bar.position.copy(s.view.group.position);
    s.bar.position.y += s.view.height + 0.35;
    s.bar.quaternion.copy(this.rig.cam.quaternion);
  }

  private prop(id: 'trong' | 'mam-com', named: boolean): THREE.Object3D {
    const key = id + (named ? '*' : '');
    let o = this.props.get(key);
    if (!o) {
      o = id === 'trong' ? makeDrum(named ? ['NGÂN', '', '', '', '', 'TRẦM', '', '', '', ''] : []) : makeMeal();
      if (id === 'trong') o.scale.setScalar(1.15);
      this.props.set(key, o);
      this.scene.add(o);
    }
    return o;
  }

  // ---------- Mỗi khung hình ----------

  update(s: Session, dt: number, menu = false) {
    const w = s.world;
    const cut = s.cut;
    const home = s.mapLevel === s.levelId;
    const water = this.level.waterY;
    for (const v of this.slots.values()) v.used = false;
    for (const o of this.props.values()) o.visible = false;

    let focus = { x: w.player.x, y: this.level.geo.height(w.player), z: w.player.z };
    let domAt: { p: Vec; y: number; yaw: number } | null = null;

    if (cut) {
      for (const a of cut.actors.values()) {
        const y = s.height(a) + a.y;
        if (a.id === 'trong' || a.id === 'mam-com') {
          const o = this.prop(a.id, s.ending === 2);
          o.visible = true;
          o.position.set(a.x, y, a.z);
          o.rotation.y = a.yaw;
          continue;
        }
        if (a.id === 'dom') {
          domAt = { p: a, y, yaw: a.yaw };
          continue;
        }
        const model = ALIAS[a.id] ?? a.id;
        const slot = this.actor(a.id === 'an' ? 'an' : `u:${a.id}`, model);
        this.place(slot, a, y, a.yaw, dt);
        slot.view.stride(null);
        slot.view.play(a.anim);
        this.express(slot.view, a.id, cut);
        slot.view.setGhost(a.ghost);
        slot.view.setCracked(cracked(s, a.id));
        if (water !== null) slot.view.mirror(this.scene, a.id !== 'bong-tram' && !a.ghost, water);
      }
      const an = cut.actors.get('an');
      if (an) focus = { x: an.x, y: s.height(an), z: an.z };
    }
    // An và Đốm luôn đi cùng nhau, kể cả khi cảnh không xếp chỗ riêng cho họ.
    const extra = new Map<string, Actor>();
    if (cut && home && !this.memory) {
      const an: Actor = cut.actors.get('an') ?? { id: 'an', x: w.player.x, z: w.player.z, yaw: w.player.yaw, y: 0, ghost: false, anim: IDLE, move: null };
      extra.set('an', an);
      if (!domAt && s.levelId > 0) {
        const p = along(an, an.yaw + 0.75, 1.35);
        const dom: Actor = { ...an, id: 'dom', ...p, y: 1.6, yaw: yawTo(p, an) };
        extra.set('dom', dom);
        domAt = { p, y: s.height(p) + 1.6, yaw: dom.yaw };
      }
    }
    const showPlayer = home && !menu && (!cut || (!cut.actors.has('an') && !this.memory));
    if (showPlayer) {
      const p = w.player;
      const slot = this.actor('an', 'an');
      this.place(slot, p, this.level.geo.height(p), p.yaw, dt, p.state === 'dodge' || p.state === 'q' ? 60 : 30);
      slot.view.stride(cut || (p.state !== 'free' && p.state !== 'attack') ? null : p);
      slot.view.play(cut ? IDLE : p.anim);
      this.express(slot.view, 'an', cut);
      if (water !== null) slot.view.mirror(this.scene, true, water);
      const g = slot.view.group.position;
      if (!cut) focus = { x: g.x, y: g.y, z: g.z };
      if (!cut && p.moving) {
        this.stepT += dt * (Math.hypot(p.gx, p.gz) / PLAYER.speed);
        if (this.stepT > 0.31) {
          this.stepT = 0;
          this.onStep();
          this.fx.dust.burst({ x: g.x, y: g.y + 0.05, z: g.z, n: 2, color: this.level.look.ground[0], glow: 0, up: 0.7, out: 0.5, size: 0.28, life: 0.5, grav: 0.5 });
        }
      } else this.stepT = 0.2;
      if (p.state === 'q' && Math.random() < 0.8) this.fx.dust.burst({ x: g.x, y: g.y + 1, z: g.z, n: 3, color: '#ffb050', color2: '#ff4a18', size: 0.3, out: 1, up: 1.6, life: 0.4, grav: -2 });
    }
    if (home && !cut && !menu) {
      this.creatures(s, dt, water);
      if (s.def.theme === 'ghenh') this.level.setArena(w.boss ? (w.confine?.r ?? null) : null, w.holes, dt);
    } else this.weakGlow.visible = false;

    this.bird(s, dt, domAt, menu);
    this.shields(s, dt);

    for (const [k, v] of this.slots) {
      if (!v.used) {
        v.view.dispose();
        v.bar?.removeFromParent();
        this.slots.delete(k);
        continue;
      }
      v.view.update(dt);
      if (v.view.height > 0 && water !== null) v.view.group.updateMatrixWorld(true);
    }
    this.fx.update(dt, cut || menu || !home ? null : w);
    if (cut || menu) this.level.setWall(null, dt, false);
    else this.level.setWall(w.confine && !w.boss ? w.confine : null, dt, true);

    // Camera.
    if (menu) this.rig.menu(this.level, { x: 0, y: 0, z: -6 }, dt);
    else if (cut) this.rig.scene(this.level, cut, (a) => this.heightOf(a.id), (a) => this.lib.get(ALIAS[a.id] ?? a.id).face, (a) => this.slots.get(`u:${a.id}`)?.view.bigFace() ?? null, (p) => s.height(p), focus, dt, extra);
    else {
      const b = w.boss;
      this.rig.play(this.level, focus, b ? { height: this.heightOf(b.id), near: dist(b, w.player) } : null, dt);
    }
    this.level.update(dt, new THREE.Vector3(focus.x, focus.y, focus.z), {
      echo: s.echoPending && home,
      beam: menu ? 0 : s.echoBeam,
      saved: s.progress.at.level === s.levelId && s.progress.at.cp !== 'start',
      mark: menu ? null : s.tutorialMark,
      quiet: w.boss?.silent ?? false,
    });
  }

  /** Sắc mặt và miệng theo câu đang nói; ngoài cảnh truyện thì bình thường. */
  private express(v: ActorView, id: ActorId, cut: Cutscene | null) {
    v.express(cut?.lookOf(id) ?? 'thuong', cut?.mouthOf(id) ?? 0);
  }

  private heightOf(id: ActorId): number {
    if (id === 'trong' || id === 'mam-com') return 1;
    const m = ALIAS[id] ?? id;
    const l = this.lib.get(m);
    return l.entry.height ?? l.height;
  }

  private creatures(s: Session, dt: number, water: number | null) {
    const w = s.world;
    for (const e of w.enemies) {
      const slot = this.actor(`e${e.id}`, e.kind);
      this.place(slot, e, this.level.geo.height(e), e.yaw, dt);
      slot.view.play(e.anim);
      if (e.spawn > 0) slot.view.group.scale.setScalar(Math.max(0.05, 1 - e.spawn / 0.8));
      else slot.view.group.scale.setScalar(1);
      this.bar(slot, e.hp / e.maxHp);
      const g = slot.view.group.position;
      if (e.burn > 0 && Math.random() < 0.35) this.fx.dust.burst({ x: g.x, y: g.y + 0.8, z: g.z, n: 1, color: '#ffb050', color2: '#ff4a18', size: 0.3, out: 0.4, up: 1.6, life: 0.5, grav: -2, r: 0.4 });
      if (e.stun > 0 && Math.random() < 0.2) this.fx.dust.burst({ x: g.x, y: g.y + slot.view.height + 0.2, z: g.z, n: 1, color: '#ffe08a', size: 0.16, out: 1, up: 0.4, life: 0.5, grav: 0, r: 0.3 });
    }
    const b = w.boss;
    this.weakGlow.visible = false;
    if (b) {
      if (b.visible) {
        const slot = this.actor(`u:${b.id}`, b.id);
        const diving = b.id === 'ngu-tinh';
        // Cá nằm trong nước và khối sương trong thì không in bóng.
        const clear = diving || b.id === 'man-cam';
        this.place(slot, b, diving ? 0 : this.level.geo.height(b), b.yaw, dt, b.slide ? 60 : 22);
        slot.view.play(b.anim);
        slot.view.setCracked(cracked(s, b.id));
        if (water !== null && !clear) slot.view.mirror(this.scene, true, water);
        const g = slot.view.group.position;
        if (b.weak > 0) {
          this.weakGlow.visible = true;
          const f = along(g, b.yaw, 1.2);
          this.weakGlow.position.set(f.x, g.y + slot.view.height * 0.56, f.z);
          this.weakGlow.scale.setScalar(2.6 + Math.sin(performance.now() * 0.012) * 0.5);
        }
        if (b.burn > 0 && Math.random() < 0.4) this.fx.dust.burst({ x: g.x, y: g.y + slot.view.height * 0.5, z: g.z, n: 1, color: '#ffb050', color2: '#ff4a18', size: 0.35, out: 0.6, up: 1.8, life: 0.6, grav: -2, r: b.radius });
        if (b.id === 'man-cam' && Math.random() < 0.5) this.fx.dust.burst({ x: g.x, y: g.y + 0.2, z: g.z, n: 1, color: '#c8d4de', glow: 0, size: 1.5, out: 1.8, up: 0.7, life: 1.8, grav: -0.2, r: 2.6 });
      }
      b.clones.forEach((c, i) => {
        // Phân thân không có bóng in trên nước.
        const slot = this.actor(`c${i}`, b.id);
        this.place(slot, c, this.level.geo.height(c), c.yaw, dt);
        slot.view.play(b.anim);
      });
    }
    if (w.ally) {
      const slot = this.actor('u:ngan', 'ngan');
      this.place(slot, w.ally, this.level.geo.height(w.ally), w.ally.yaw, dt);
      slot.view.play(w.ally.anim);
    }
  }

  /** Đốm: bay trước chỉ đường, đậu theo cảnh, hoặc hóa khổng lồ bổ xuống. */
  private bird(s: Session, dt: number, at: { p: Vec; y: number; yaw: number } | null, menu: boolean) {
    const g = this.giant;
    if (g) {
      g.t += dt;
      const k = Math.min(1, g.t / g.dur);
      const y0 = this.level.geo.height(g);
      const v = g.view;
      const dive = k ** 2.2;
      const a = this.domYaw;
      v.group.position.set(g.x - Math.sin(a) * 9 * (1 - dive), y0 + 15 * (1 - dive) + 1, g.z - Math.cos(a) * 9 * (1 - dive));
      v.group.rotation.set(0.9, a, 0, 'YXZ');
      v.group.scale.setScalar(7 + 3 * k);
      v.update(dt);
      if (k >= 1) {
        v.dispose();
        this.giant = null;
      }
    }
    const known = s.levelId > 0 || s.progress.cleared.includes(0);
    const show = !menu && (at ? true : !this.memory && !s.cut && known && s.levelId > 0 && !this.giant);
    this.domGlow.visible = show;
    if (!show) return;
    const slot = this.actor('dom', 'dom');
    this.express(slot.view, 'dom', s.cut);
    const p = s.world.player;
    let want: THREE.Vector3;
    let yaw: number;
    let rate = 5;
    if (at) {
      want = new THREE.Vector3(at.p.x, at.y, at.p.z);
      yaw = at.yaw;
      rate = 14;
    } else {
      const guide = s.guide;
      const calm = !s.zoneActive && !s.world.boss;
      const base = this.level.geo.height(p);
      if (calm && guide) {
        const to = yawTo(p, guide);
        const d = Math.min(2.8, dist(p, guide));
        const c = along(p, to, d);
        want = new THREE.Vector3(c.x, base + 1.75, c.z);
        yaw = p.moving ? to : yawTo(this.domPos, p);
      } else {
        const c = along(p, p.yaw + 2.2, 1.3);
        want = new THREE.Vector3(c.x, base + 2.1, c.z);
        yaw = p.yaw;
      }
    }
    if (this.domPos.distanceTo(want) > 14 || (at && slot.fresh)) this.domPos.copy(want);
    this.domPos.set(damp(this.domPos.x, want.x, rate, dt), damp(this.domPos.y, want.y, rate, dt), damp(this.domPos.z, want.z, rate, dt));
    this.domYaw += angleDiff(this.domYaw, yaw) * (1 - Math.exp(-7 * dt));
    slot.fresh = false;
    slot.view.group.position.copy(this.domPos);
    slot.view.group.rotation.y = this.domYaw;
    slot.view.group.userData['flying'] = !at || at.y - this.level.groundY(at.p) > 0.9;
    // Gần Tiếng Vọng chưa tìm thì sáng nhấp nháy, càng gần càng nhanh.
    // Đang rủ An vào ngách thì nhấp nháy rõ, để người chơi thấy Đốm đổi hướng.
    const sense = at ? 0 : s.toEcho ? Math.max(0.6, s.echoSense) : s.echoSense;
    const pulse = sense > 0 ? 0.5 + 0.5 * Math.sin(performance.now() * (0.004 + sense * 0.016)) : 0;
    this.domGlow.position.copy(this.domPos).y += 0.12;
    this.domGlow.scale.setScalar(0.8 + sense * 2.4 * pulse);
    (this.domGlow.material as THREE.SpriteMaterial).opacity = 0.4 + 0.6 * pulse;
  }

  private shields(s: Session, dt: number) {
    const p = s.world.player;
    const on = p.shield > 0 && !s.cut;
    this.fx.shield('an', on ? { x: p.x, y: this.level.geo.height(p) + 0.95, z: p.z } : null, 1.35, 0xffc860, dt);
    const b = s.world.boss;
    this.fx.shield('boss', b && b.shield > 0 && b.visible ? { x: b.x, y: this.level.geo.height(b) + 1.1, z: b.z } : null, 1.5, 0xdfe8f2, dt);
  }

  // ---------- Sự kiện ----------

  on(e: SessionEvent, s: Session) {
    const fx = this.fx;
    const p = s.world.player;
    const y = (v: Vec) => this.level.geo.height(v);
    const flash = (at: Vec, boss: boolean) => {
      for (const [k, sl] of this.slots) if (k.startsWith(boss ? 'u:' : 'e') && Math.hypot(sl.view.group.position.x - at.x, sl.view.group.position.z - at.z) < (boss ? 3 : 0.9)) sl.view.flash();
    };
    switch (e.type) {
      case 'map':
        this.memory = false;
        this.setMap(e.level, e.mood);
        this.rig.face(Math.PI);
        this.rig.resetScene();
        if (e.level === 2 && s.cleared.has(0)) this.level.hideHouse();
        break;
      case 'sceneStart':
        this.rig.resetScene();
        break;
      case 'sceneEnd':
        this.memory = false;
        this.rig.face(s.world.boss ? yawTo(p, s.world.boss) : p.yaw);
        if (s.levelId === 2 && s.phase === 'play' && s.cleared.has(0)) this.level.hideHouse();
        break;
      case 'tutorial':
        if (e.step === 0) this.rig.face(p.yaw);
        break;
      case 'bossStart':
        if (s.world.boss) this.rig.face(yawTo(p, s.world.boss));
        break;
      case 'fade':
        this.rig.resetScene();
        break;
      case 'swing':
        fx.after(0.05, () => fx.slash(p, p.yaw, e.stage));
        break;
      case 'hit': {
        flash(e, e.target === 'boss');
        const big = e.stage === 2 || e.kind === 'e' || e.kind === 'f' || e.kind === 'reflect';
        const h = e.target === 'boss' ? 1.5 : 1;
        fx.dust.burst({ x: e.x, y: y(e) + h, z: e.z, n: big ? 22 : 11, color: '#fff0c0', color2: '#ffab40', out: big ? 7 : 4.5, up: big ? 4.5 : 3, size: big ? 0.26 : 0.19, life: 0.4 });
        if (big) {
          this.freeze = 0.055;
          this.rig.shake(0.35);
        } else if (e.kind === 'atk') this.freeze = 0.022;
        break;
      }
      case 'guarded':
        fx.dust.burst({ x: e.x, y: y(e) + 1, z: e.z, n: 14, color: '#dff4ff', color2: '#7fb8d8', out: 5, up: 2, size: 0.16, life: 0.35 });
        fx.shieldHit('boss');
        break;
      case 'skill':
        if (e.id === 'e') fx.dust.burst({ x: e.x, y: y(e), z: e.z, n: 12, color: '#ffd98a', out: 1, up: 4, size: 0.2, life: 0.4, r: 1 });
        if (e.id === 'f') {
          const t = s.world.strikes[s.world.strikes.length - 1];
          if (t) this.summon(t, SKILLS.f.delay);
        }
        break;
      case 'slam': {
        fx.ring(e, e.r, e.id === 'q' ? 0xff8a3a : 0xffd98a, e.id === 'f' ? 0.8 : 0.55);
        if (e.id === 'q') fx.dust.burst({ x: e.x, y: y(e), z: e.z, n: 40, color: '#ffcf5a', color2: '#ff4a18', out: 6, up: 5, size: 0.34, life: 0.6, r: 1 });
        else fx.dust.burst({ x: e.x, y: y(e), z: e.z, n: e.id === 'f' ? 90 : 46, color: '#ffe6a0', color2: '#e08a2a', out: e.id === 'f' ? 13 : 11, up: 3, size: 0.3, life: 0.7, r: e.r * 0.4 });
        this.rig.shake(e.id === 'f' ? 1 : e.id === 'e' ? 0.7 : 0.5);
        break;
      }
      case 'dodge':
        fx.dust.burst({ x: p.x, y: y(p) + 0.1, z: p.z, n: 12, color: this.level.look.ground[0], glow: 0, out: 2.4, up: 1, size: 0.45, life: 0.5, grav: 0.5 });
        break;
      case 'dodged':
        fx.dust.burst({ x: p.x, y: y(p) + 1, z: p.z, n: 14, color: '#bfe8ff', out: 4, up: 1, size: 0.16, life: 0.4, grav: 0 });
        break;
      case 'hurt':
        this.rig.shake(0.6);
        this.freeze = 0.04;
        this.slots.get('an')?.view.flash();
        fx.dust.burst({ x: p.x, y: y(p) + 1, z: p.z, n: 14, color: '#ff7a5a', color2: '#ffd0a0', out: 4, up: 3, size: 0.2, life: 0.4 });
        break;
      case 'blocked':
      case 'reflect':
        fx.shieldHit('an');
        fx.dust.burst({ x: e.x, y: y(e) + 1, z: e.z, n: 20, color: '#ffe6a0', out: 6, up: 2, size: 0.2, life: 0.4 });
        this.rig.shake(0.3);
        break;
      case 'heal':
        if (e.amount > 0) fx.dust.burst({ x: p.x, y: y(p) + 0.3, z: p.z, n: Math.min(24, 5 + e.amount / 2), color: '#ffe9a0', color2: '#c0ff9a', out: 0.5, up: 2.2, size: 0.18, life: 0.8, grav: -0.5, r: 0.5 });
        break;
      case 'enemySpawn':
        if (e.kind !== 'hinh-nom') fx.dust.burst({ x: e.x, y: y(e) + 0.1, z: e.z, n: 14, color: '#e6edf0', glow: 0, out: 1.6, up: 1.4, size: 0.9, life: 1, grav: -0.3, r: 0.5 });
        break;
      case 'enemyDown': {
        const c = ENEMY_DUST[e.kind]!;
        fx.dust.burst({ x: e.x, y: y(e) + 0.6, z: e.z, n: 34, color: c[0], color2: c[1], out: 2.4, up: 4, size: 0.24, life: 1.1, grav: -1, r: ENEMIES[e.kind].radius });
        fx.ring(e, 1.6, 0xffe6a0, 0.6);
        break;
      }
      case 'enemyAttack':
        fx.dust.burst({ x: e.x, y: y(e) + 1, z: e.z, n: 4, color: '#ffffff', glow: 0, out: 2, up: 0.5, size: 0.3, life: 0.25 });
        break;
      case 'telegraph':
        if (e.kind === 'chim-lac') {
          const h = s.world.hazards[s.world.hazards.length - 1];
          if (h) this.summon(h, e.delay);
        }
        break;
      case 'phase': {
        const b = s.world.boss!;
        this.rig.shake(1);
        this.freeze = 0.1;
        fx.ring(b, 12, 0xffffff, 0.9);
        fx.dust.burst({ x: b.x, y: y(b) + 1.5, z: b.z, n: 80, color: '#ffffff', color2: '#ffcf7a', out: 9, up: 6, size: 0.36, life: 0.9, r: b.radius });
        break;
      }
      case 'bossFx':
        this.bossFx(e.fx, e);
        break;
      case 'cloneHit':
        fx.dust.burst({ x: e.x, y: y(e) + 1, z: e.z, n: 50, color: '#6fe0ff', color2: '#ffffff', out: 3, up: 3, size: 0.4, life: 0.9, grav: -1, r: 0.6 });
        break;
      case 'bossStun':
        this.rig.shake(0.8);
        break;
      case 'bossDown':
        this.rig.shake(1.2);
        this.freeze = 0.18;
        fx.ring(e, 15, 0xffe6a0, 1.2);
        fx.dust.burst({ x: e.x, y: y(e) + 1.5, z: e.z, n: 140, color: '#ffe6a0', color2: '#ffffff', out: 6, up: 8, size: 0.4, life: 1.8, grav: 1, r: 2 });
        break;
      case 'checkpoint':
        fx.ring(e, 6, 0xffd98a, 1);
        fx.dust.burst({ x: e.x, y: y(e), z: e.z, n: 50, color: '#ffe6a0', out: 1, up: 4, size: 0.24, life: 1.4, grav: -0.6, r: 3 });
        break;
      case 'fx':
        this.storyFx(e.fx, s);
        break;
    }
  }

  private summon(p: Vec, dur: number) {
    this.giant?.view.dispose();
    const view = new ActorView(this.lib, 'dom');
    view.group.userData['flying'] = false;
    this.scene.add(view.group);
    this.giant = { view, x: p.x, z: p.z, t: 0, dur };
    this.fx.strikeMark(p);
  }

  private bossFx(name: string, at: Vec) {
    const y = this.level.geo.height(at);
    const puff = (color: string, n: number, up: number, size: number, glow: 0 | 1 = 0, r = 1) => this.fx.dust.burst({ x: at.x, y: y + 0.3, z: at.z, n, color, glow, up, out: 4, size, life: 0.9, grav: glow ? 2 : 1, r });
    switch (name) {
      case 'goi-nam': return puff('#7ff2c0', 50, 5, 0.3, 1, 5);
      case 'weak': return this.fx.ring(at, 4, 0xffd060, 0.6);
      case 'weak-hit': return this.fx.dust.burst({ x: at.x, y: y + 3, z: at.z, n: 26, color: '#fff0a0', color2: '#ffb020', out: 7, up: 4, size: 0.32, life: 0.5 });
      case 'phan-than': return puff('#6fe0ff', 70, 4, 0.5, 1, 7);
      case 'troi-len': this.rig.shake(0.5); return puff('#d8ecf4', 70, 9, 0.55, 0, 2.4);
      case 'vo-da': this.rig.shake(1.2); this.fx.shatter(at, 0.6, '#565b61', 7, 0.9, 0); return puff('#d8ecf4', 60, 9, 0.6, 0, 2.4);
      case 'tan-bien':
      case 'hien-ra': return this.fx.dust.burst({ x: at.x, y: y + 0.9, z: at.z, n: 36, color: '#f2f6f8', color2: '#b8c4ce', glow: 0, out: 2.6, up: 1.4, size: 0.7, life: 0.7, grav: 0, r: 0.5 });
      case 'vong-dong': return this.fx.ring(at, 3, 0xdfe8f2, 0.5);
    }
  }

  private storyFx(name: string, s: Session) {
    this.level.onFx(name);
    const cut = s.cut;
    const at = (id: ActorId) => cut?.actors.get(id) ?? s.world.player;
    const node = (id: string) => this.level.def.nodes[id];
    const burst = (p: Vec, color: string, o: Partial<Parameters<Fx['dust']['burst']>[0]> = {}) => this.fx.dust.burst({ x: p.x, y: s.height(p) + 0.8, z: p.z, n: 40, color, size: 0.24, life: 1.4, grav: -0.6, ...o });
    switch (name) {
      case 'ky-uc': this.memory = true; break;
      case 'dong-dat': this.rig.shake(1.1); break;
      case 'trong': {
        const d = cut?.actors.get('trong');
        if (d) this.fx.after(0.2, () => { this.fx.ring(d, 11, 0xffd98a, 1.4); this.rig.shake(0.4); });
        break;
      }
      case 'hien': burst(at('vo-thanh'), '#ffffff', { glow: 0, size: 0.8, n: 50, up: 2 }); break;
      case 'vo-trong': {
        const d = at('trong');
        this.fx.shatter(d, s.height(d) + 1.2, '#b8863a');
        burst(d, '#ffe6a0', { n: 70, out: 8, up: 6, grav: 3 });
        this.rig.shake(1.2);
        break;
      }
      case 'suong': {
        const c = node('dai')!;
        for (let i = 0; i < 10; i++) this.fx.after(i * 0.08, () => this.fx.dust.burst({ x: c.x, y: c.y + 0.3, z: c.z, n: 16, color: '#f4f7f9', glow: 0, out: 9, up: 1.4, size: 2.4, life: 2.2, grav: 0, r: 5, drag: 0.6 }));
        break;
      }
      case 've': burst(s.world.player, '#b8f07a', { n: 60, r: 5, up: 3 }); break;
      case 'la-xanh': burst(at('moc-tinh'), '#8fe06a', { n: 90, r: 3.4, up: 4, out: 2 }); break;
      case 'nha-tan': burst(at('bong-tram'), '#f2f6f8', { glow: 0, n: 90, size: 1.3, r: 4, up: 2.4 }); break;
      case 'lua-am': burst(at('ho-tinh'), '#ffb050', { n: 90, r: 6, up: 2.4 }); break;
      case 'xoay-nuoc': {
        const c = node('boss')!;
        for (let i = 0; i < 16; i++) this.fx.after(i * 0.12, () => { const p = along({ x: c.x, z: c.z - c.r - 1.2 }, i * 0.9, 4 - i * 0.2); this.fx.dust.burst({ x: p.x, y: -0.5, z: p.z, n: 8, color: '#d8ecf4', glow: 0, out: 1, up: 3, size: 0.8, life: 1, grav: 3 }); });
        break;
      }
      case 'song-ve': {
        const c = node('boss')!;
        for (let i = 0; i < 24; i++) { const p = along(c, (i / 24) * TAU, c.r + 1); this.fx.after(i * 0.04, () => this.fx.dust.burst({ x: p.x, y: -0.4, z: p.z, n: 8, color: '#e8f4fa', glow: 0, out: 1.4, up: 5, size: 0.7, life: 1.1, grav: 6 })); }
        break;
      }
      case 'khan-phu': {
        const p = at('ngan');
        for (let i = 0; i < 30; i++) this.fx.after(i * 0.16, () => this.fx.dust.burst({ x: p.x, y: s.height(p) + 0.3 + (i % 10) * 0.16, z: p.z, n: 3, color: '#ffffff', glow: 0, out: 0.4, up: 0.2, size: 0.55, life: 2, grav: 0, r: 0.35 }));
        break;
      }
      case 'mat-na-vo': {
        const p = at('vo-thanh');
        this.fx.shatter(p, s.height(p) + 1.6, '#f4f1ea', 6, 0.16, 0x444444);
        burst(p, '#ffffff', { n: 80, out: 6, up: 5 });
        this.fx.ring(p, 14, 0xffffff, 1.4);
        this.rig.shake(1);
        break;
      }
      case 'man-cam': burst(at('man-cam'), '#c8d4de', { glow: 0, n: 90, size: 2, r: 3.4, up: 4 }); this.rig.shake(1.4); break;
      case 'hat-thieu':
      case 'hat-du':
        for (let i = 0; i < 6; i++) this.fx.after(i * 0.35, () => this.fx.dust.burst({ x: this.domPos.x, y: this.domPos.y + 0.3, z: this.domPos.z, n: 2, color: '#ffd98a', size: 0.2, out: 0.5, up: 1.2, life: 1.2, grav: -0.3 }));
        break;
      case 'chu-cai': this.fx.ring(at('ngan'), 5, 0xfff0c0, 1.6); break;
    }
  }

  /** Boss đang ở ngoài khung hình bên nào: -1 trái, 1 phải, 0 là đang thấy. */
  bossSide(s: Session): -1 | 0 | 1 {
    const b = s.world.boss;
    if (!b || s.cut || !b.visible) return 0;
    const p = s.world.player;
    const a = angleDiff(this.rig.yaw, yawTo(p, b));
    if (Math.abs(a) < 0.75) return 0;
    return a > 0 ? -1 : 1;
  }

  render() {
    this.renderer.render(this.scene, this.rig.cam);
    this.info.drawCalls = this.renderer.info.render.calls;
  }

  /** Máy không theo kịp thì hạ dần độ phân giải, dư sức thì nâng lại. */
  adapt(frame: number) {
    this.info.fps += (1 / Math.max(0.001, frame) - this.info.fps) * 0.05;
    this.slow = frame > 1 / 48 ? this.slow + frame : Math.max(0, this.slow - frame * 2);
    this.fast = frame < 1 / 57 ? this.fast + frame : 0;
    let s = this.info.scale;
    if (this.slow > 1) s = Math.max(0.5, s - 0.12);
    else if (this.fast > 12) s = Math.min(1, s + 0.12);
    else return;
    this.slow = this.fast = 0;
    if (s !== this.info.scale) {
      this.info.scale = s;
      this.resize();
    }
  }

  /** Số liệu cho kiểm thử: nhân vật có chạm đất và camera có thông thoáng không. */
  inspect(s: Session) {
    const c = this.rig.cam.position;
    return {
      camera: { x: c.x, y: c.y, z: c.z, ground: this.level.groundY(c), clear: CameraRig.clear(this.level, { x: this.playerAt(s).x, y: this.playerAt(s).y + 1.5, z: this.playerAt(s).z }, c) },
      actors: [...this.slots].map(([key, v]) => {
        v.view.group.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(v.view.body, true);
        return { key, model: v.view.id, anim: v.view.anim.name, legs: v.view.legs, bottom: b.min.y, top: b.max.y, floor: this.level.geo.height(v.view.group.position), face: v.view.faceNow(c) };
      }),
    };
  }
  private playerAt(s: Session) {
    const v = this.slots.get('an')?.view.group.position;
    return v ?? new THREE.Vector3(s.world.player.x, 0, s.world.player.z);
  }
}

/** Mâm cơm của Kết 2. */
function makeMeal(): THREE.Object3D {
  const s = new Shape();
  s.add(cyl(0.62, 0.6, 0.05, 20), '#8a5a30', [0, 0.16, 0]).add(cyl(0.4, 0.46, 0.14, 12), '#6b4426', [0, 0.07, 0]);
  s.add(cyl(0.17, 0.12, 0.13, 12), '#2f2a28', [0, 0.25, 0]).add(cyl(0.15, 0.15, 0.03, 12), '#d8c49a', [0, 0.315, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    s.add(cyl(0.09, 0.055, 0.075, 10), '#e8e2d4', [Math.sin(a) * 0.42, 0.22, Math.cos(a) * 0.42]).add(cyl(0.075, 0.075, 0.02, 10), '#f4ecd8', [Math.sin(a) * 0.42, 0.26, Math.cos(a) * 0.42]);
    s.add(cyl(0.1, 0.08, 0.035, 10), '#b9c4b0', [Math.sin(a + 1) * 0.36, 0.205, Math.cos(a + 1) * 0.36]).add(box(0.09, 0.03, 0.05), ['#6f8f45', '#b0603a', '#c9a24a'][i]!, [Math.sin(a + 1) * 0.36, 0.23, Math.cos(a + 1) * 0.36]);
  }
  const m = new THREE.Mesh(s.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

