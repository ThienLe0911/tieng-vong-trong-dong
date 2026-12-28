import * as THREE from 'three';
import type { Actor, Cutscene } from '../core/cutscene.ts';
import { castBlockers } from '../core/level.ts';
import { angleDiff, clamp, yawTo, type Vec } from '../core/math.ts';
import type { LevelView } from './level-view.ts';

export interface Focus extends Vec {
  y: number;
}

/** Đầu thấp còn mấy phần chiều cao khi ngồi, quỳ. */
const LOW: Record<string, number> = { sit: 0.6, kneel: 0.68, 'knock-sit': 0.6 };

/** Camera sau lưng khi chơi, góc dựng sẵn khi vào cảnh. Không xuyên vật cản và không chui xuống đất. */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 400);
  yaw = Math.PI;
  pitch = 0.3;
  private dist = 6.4;
  private ratio = 1;
  private at = new THREE.Vector3();
  private look = new THREE.Vector3();
  private cut = true;
  private wasScene = false;
  private lastKey = '';
  /** Máy đứng cách mặt boss lớn bao nhiêu. */
  private off = { x: 0, y: 0, z: 0 };
  private shakeT = 0;
  private shakeK = 0;
  private t = 0;
  shakeScale = 1;
  aspect = 16 / 9;

  turn(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = clamp(this.pitch + dy, -0.12, 1.15);
  }
  /** Xoay camera về một hướng ngay lập tức (vào ải, hồi sinh). */
  face(yaw: number) {
    this.yaw = yaw;
    this.pitch = 0.3;
    this.cut = true;
  }
  shake(k: number) {
    this.shakeK = Math.max(this.shakeK * (this.shakeT > 0 ? 1 : 0), k);
    this.shakeT = 0.35 + k * 0.4;
  }

  /** Kéo camera về gần để không có vật cản hay đất chắn giữa. Trả về tỉ lệ 0..1. */
  static clear(level: LevelView, from: Focus, to: Focus): number {
    let k = castBlockers(from, to, level.def.blockers);
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      if (u > k) break;
      const p = { x: from.x + (to.x - from.x) * u, z: from.z + (to.z - from.z) * u };
      if (level.groundY(p) + 0.3 > from.y + (to.y - from.y) * u) {
        k = Math.min(k, (i - 1) / 8);
        break;
      }
    }
    return k;
  }

  private put(level: LevelView, pos: Focus, look: Focus, rate: number, dt: number) {
    if (this.cut) {
      this.at.set(pos.x, pos.y, pos.z);
      this.look.set(look.x, look.y, look.z);
      this.cut = false;
    } else {
      const k = 1 - Math.exp(-rate * dt);
      this.at.lerp(new THREE.Vector3(pos.x, pos.y, pos.z), k);
      this.look.lerp(new THREE.Vector3(look.x, look.y, look.z), k);
    }
    this.at.y = Math.max(this.at.y, level.groundY(this.at) + 0.35);
    this.apply(dt);
  }

  private apply(dt: number) {
    this.t += dt;
    this.cam.position.copy(this.at);
    this.cam.lookAt(this.look);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = this.shakeK * Math.min(1, this.shakeT * 3) * this.shakeScale;
      this.cam.position.x += Math.sin(this.t * 71) * 0.12 * k;
      this.cam.position.y += Math.sin(this.t * 83 + 1) * 0.1 * k;
      this.cam.rotateZ(Math.sin(this.t * 61) * 0.012 * k);
      if (this.shakeT <= 0) this.shakeK = 0;
    }
  }

  play(level: LevelView, p: Focus, boss: { height: number; near: number } | null, dt: number) {
    if (this.wasScene) {
      this.wasScene = false;
      this.cut = true;
    }
    this.lift(0);
    const want = boss ? 7.4 + Math.min(5.4, boss.height * 0.4 + Math.max(0, boss.height - 5) * 0.55) : 6.4;
    this.dist = THREE.MathUtils.damp(this.dist, want, 2, dt);
    const head = { x: p.x, y: p.y + (boss && boss.height > 4 ? 1.9 : 1.55), z: p.z };
    const c = Math.cos(this.pitch);
    const to = { x: head.x - Math.sin(this.yaw) * c * this.dist, y: head.y + Math.sin(this.pitch) * this.dist, z: head.z - Math.cos(this.yaw) * c * this.dist };
    const k = CameraRig.clear(level, head, to);
    // Co vào ngay, giãn ra từ từ.
    this.ratio = k < this.ratio ? k : THREE.MathUtils.damp(this.ratio, k, 3, dt);
    if (this.cut) this.ratio = k;
    const r = Math.max(0.12, Math.min(this.ratio, k));
    const pos = { x: head.x + (to.x - head.x) * r, y: head.y + (to.y - head.y) * r, z: head.z + (to.z - head.z) * r };
    this.cut = false;
    this.at.set(pos.x, Math.max(pos.y, level.groundY(pos) + 0.25), pos.z);
    // Boss cao thì ngước lên, để đầu nó không chui vào thanh máu.
    this.look.set(head.x, head.y + 0.25 + (boss ? Math.min(1.7, Math.max(0, boss.height - 4) * 0.42) : 0), head.z);
    this.apply(dt);
  }

  /** Góc quay cảnh truyện: theo `shot`, hoặc tự chọn theo người đang nói. */
  scene(level: LevelView, cut: Cutscene, heightOf: (a: Actor) => number, hasFace: (a: Actor) => boolean, bigFace: (a: Actor) => (Vec & { y: number; far: number; up: number }) | null, floor: (p: Vec) => number, focus: Focus, dt: number, extra: Map<string, Actor>) {
    this.wasScene = true;
    this.lift(0.1);
    const s = cut.shot;
    if (s) {
      const key = `s${s.x},${s.z},${s.yaw},${s.dist}`;
      if (key !== this.lastKey) this.cut = true;
      this.lastKey = key;
      const y = floor(s);
      const look = { x: s.x, y: y + Math.min(1.25, s.h * 0.5), z: s.z };
      // Trôi rất chậm cho cảnh có nhịp thở.
      const yaw = s.yaw + Math.sin(this.t * 0.12) * 0.05;
      const to = { x: s.x + Math.sin(yaw) * s.dist, y: y + s.h, z: s.z + Math.cos(yaw) * s.dist };
      const k = Math.max(0.35, CameraRig.clear(level, look, to));
      this.put(level, { x: look.x + (to.x - look.x) * k, y: look.y + (to.y - look.y) * k, z: look.z + (to.z - look.z) * k }, look, 3, dt);
      return;
    }
    const c = cut.caption;
    const who = c?.kind === 'line' ? (cut.actors.get(c.who) ?? extra.get(c.who)) : undefined;
    if (!who) {
      if (!this.lastKey) this.wide(level, cut, floor, focus, dt);
      else this.apply(dt);
      return;
    }
    const giant = bigFace(who);
    if (this.lastKey === who.id) {
      // Boss lớn gầm hay cúi thì máy đi theo mặt.
      if (giant) this.put(level, { x: giant.x + this.off.x, y: giant.y + this.off.y, z: giant.z + this.off.z }, giant, 3, dt);
      else this.apply(dt);
      return;
    }
    this.lastKey = who.id;
    this.cut = true;
    const h = heightOf(who);
    // Người nói đang đi thì lấy khung ở chỗ họ sẽ dừng.
    const spot = giant ?? who.move?.to ?? who;
    const base = floor(spot) + who.y;
    const big = h > 2.6;
    // Người có nét mặt thì quay từ ngực trở lên để thấy mặt; ngồi hay quỳ thì hạ khung theo đầu.
    const near = (!big || !!giant) && hasFace(who);
    const head = h * (LOW[who.anim.name] ?? 1);
    const d = giant ? giant.far : big ? h * 1.75 + 1.5 : h < 1 ? (near ? 1.35 : 2.5) : near ? h * 0.78 : 3.5;
    const look = { x: spot.x, y: giant ? giant.y : base + (big ? h * 0.42 : h < 1 ? h * 0.3 : near ? head - h * 0.13 : h * 0.6), z: spot.z };
    // Người nghe gần nhất quyết định góc: nhìn qua vai chứ không để họ che.
    const others = [...cut.actors.values(), ...[...extra.values()].filter((a) => !cut.actors.has(a.id))].filter((a) => a !== who && a.id !== 'trong' && a.id !== 'mam-com');
    others.sort((a, b) => Math.hypot(a.x - spot.x, a.z - spot.z) - Math.hypot(b.x - spot.x, b.z - spot.z));
    // Người có nét mặt thì máy luôn ở phía trước mặt họ.
    const face = near || !others[0] ? who.yaw : yawTo(spot, others[0]);
    let best = -1;
    let pick = { x: 0, y: 0, z: 0 };
    for (const off of near ? [0.5, -0.5, 0.75, -0.75, 0.25, -0.25, 1, -1] : [0.6, -0.6, 0.95, -0.95, 0.3, -0.3, 1.4, -1.4]) {
      const yaw = (Math.abs(angleDiff(face, who.yaw)) < 1.2 ? face : who.yaw) + off;
      const to = { x: spot.x + Math.sin(yaw) * d, y: giant ? giant.y + giant.up : base + (big ? 1.7 : h < 1 ? 0.45 : near ? head - h * 0.17 : h * 0.86), z: spot.z + Math.cos(yaw) * d };
      let score = CameraRig.clear(level, look, to);
      for (const o of others) {
        const od = Math.hypot(o.x - spot.x, o.z - spot.z);
        if (od < d + 0.7 && Math.abs(angleDiff(yaw, yawTo(spot, o))) < (heightOf(o) < 1 ? 0.12 : 0.34)) score *= 0.35;
        // Không đặt máy vào giữa người khác.
        if (Math.hypot(o.x - to.x, o.z - to.z) < 0.9) score *= 0.35;
      }
      score -= Math.abs(off) * 0.04;
      if (score > best) {
        best = score;
        const k = Math.max(0.3, CameraRig.clear(level, look, to));
        pick = { x: look.x + (to.x - look.x) * k, y: look.y + (to.y - look.y) * k, z: look.z + (to.z - look.z) * k };
      }
    }
    this.off = { x: pick.x - look.x, y: pick.y - look.y, z: pick.z - look.z };
    this.put(level, pick, look, 1, dt);
  }

  private wide(level: LevelView, cut: Cutscene, floor: (p: Vec) => number, focus: Focus, dt: number) {
    const xs = [...cut.actors.values()].filter((a) => a.id !== 'dom');
    const c = xs.length ? { x: xs.reduce((n, a) => n + a.x, 0) / xs.length, z: xs.reduce((n, a) => n + a.z, 0) / xs.length } : focus;
    const y = floor(c);
    const span = Math.max(4.5, ...xs.map((a) => Math.hypot(a.x - c.x, a.z - c.z) * 2.1));
    const look = { ...c, y: y + 1.1 };
    const to = { x: c.x + Math.sin(0.5) * span * 1.2, y: y + 2 + span * 0.22, z: c.z + Math.cos(0.5) * span * 1.2 };
    const k = Math.max(0.35, CameraRig.clear(level, look, to));
    this.put(level, { x: look.x + (to.x - look.x) * k, y: look.y + (to.y - look.y) * k, z: look.z + (to.z - look.z) * k }, look, 3, dt);
  }

  /** Vào cảnh hoặc đổi bối cảnh: quên góc cũ. */
  resetScene() {
    this.lastKey = '';
    this.cut = true;
  }

  /** Đẩy hình lên một chút khi vào cảnh, để phụ đề không che nhân vật. */
  private lift(k: number) {
    const v = this.cam.view;
    if (k === 0) {
      if (v?.enabled) this.cam.clearViewOffset();
    } else {
      const w = 1000 * this.aspect;
      if (!v?.enabled || v.fullWidth !== w) this.cam.setViewOffset(w, 1000, 0, 1000 * k, w, 1000);
    }
  }

  /** Góc nền sau menu. */
  menu(level: LevelView, p: Focus, dt: number) {
    const yaw = 0.6 + Math.sin(this.t * 0.06) * 0.25;
    this.wasScene = true;
    this.lift(0);
    this.put(level, { x: p.x + Math.sin(yaw) * 11, y: p.y + 3.4, z: p.z + Math.cos(yaw) * 11 }, { x: p.x, y: p.y + 2, z: p.z }, 2, dt);
  }
}
