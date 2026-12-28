import * as THREE from 'three';
import { SKILLS } from '../core/data/balance.ts';
import { TAU, along, type Vec } from '../core/math.ts';
import { World, type Hazard, type Projectile } from '../core/world.ts';
import { drumTexture } from './drum.ts';
import { Shape, box, cone } from './geo.ts';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Burst {
  x: number;
  y: number;
  z: number;
  n: number;
  color: string;
  color2?: string;
  /** Tốc độ ngang, tốc độ lên. */
  out?: number;
  up?: number;
  size?: number;
  life?: number;
  grav?: number;
  /** Vùng xuất phát. */
  r?: number;
  /** 1 là phát sáng cộng dồn, 0 là khói đục. */
  glow?: number;
  drag?: number;
}

/** Hạt: một lần vẽ, số lượng cố định, hạt cũ nhất bị thay. */
class Particles {
  static MAX = 1100;
  private pos = new Float32Array(Particles.MAX * 3);
  private col = new Float32Array(Particles.MAX * 4);
  private siz = new Float32Array(Particles.MAX);
  private vel = new Float32Array(Particles.MAX * 3);
  private life = new Float32Array(Particles.MAX);
  private max = new Float32Array(Particles.MAX).fill(1);
  private grav = new Float32Array(Particles.MAX);
  private drag = new Float32Array(Particles.MAX);
  private base = new Float32Array(Particles.MAX);
  private i = 0;
  readonly points: THREE.Points;
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.siz, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aCol; attribute float aSize; varying vec4 vC;
        void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(260.0, aSize * 620.0 / max(0.5, -mv.z));
          // Khói to sát ống kính thì trong dần để không che hết hình.
          float near = mix(1.0, smoothstep(1.5, 7.0, -mv.z), step(0.6, aSize)); float glow = step(1.0, vC.a); vC.a = glow + (vC.a - glow) * near; }`,
      // aCol.a > 1 nghĩa là phát sáng: cộng màu mà không che nền.
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, d);
          float glow = step(1.0, vC.a); float k = (vC.a - glow) * a; if (k < 0.004) discard;
          gl_FragColor = linearToOutputTexel(vec4(vC.rgb, 1.0)) * k; gl_FragColor.a = k * (1.0 - glow); }`,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
  }
  burst(b: Burst) {
    const c1 = new THREE.Color(b.color);
    const c2 = new THREE.Color(b.color2 ?? b.color);
    const c = new THREE.Color();
    for (let k = 0; k < b.n; k++) {
      const i = this.i;
      this.i = (i + 1) % Particles.MAX;
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * (b.r ?? 0.2);
      const v = (b.out ?? 2) * rnd(0.3, 1);
      this.pos.set([b.x + Math.sin(a) * r, b.y + rnd(0, 0.15), b.z + Math.cos(a) * r], i * 3);
      this.vel.set([Math.sin(a) * v, (b.up ?? 2) * rnd(0.3, 1), Math.cos(a) * v], i * 3);
      c.copy(c1).lerp(c2, Math.random());
      this.col.set([c.r, c.g, c.b, b.glow === 0 ? 0 : 1], i * 4);
      this.max[i] = this.life[i] = (b.life ?? 0.6) * rnd(0.6, 1.15);
      this.base[i] = (b.size ?? 0.14) * rnd(0.6, 1.3);
      this.grav[i] = b.grav ?? 6;
      this.drag[i] = b.drag ?? 1.5;
    }
  }
  update(dt: number) {
    for (let i = 0; i < Particles.MAX; i++) {
      if (this.life[i]! <= 0) {
        this.siz[i] = 0;
        continue;
      }
      this.life[i]! -= dt;
      const k = Math.max(0, this.life[i]! / this.max[i]!);
      const glow = this.col[i * 4 + 3]! >= 1 ? 1 : 0;
      const j = i * 3;
      const d = Math.exp(-this.drag[i]! * dt);
      this.vel[j]! *= d;
      this.vel[j + 2]! *= d;
      this.vel[j + 1] = this.vel[j + 1]! * d - this.grav[i]! * dt;
      this.pos[j]! += this.vel[j]! * dt;
      this.pos[j + 1]! += this.vel[j + 1]! * dt;
      this.pos[j + 2]! += this.vel[j + 2]! * dt;
      this.col[i * 4 + 3] = glow + (glow ? Math.min(0.98, k * 1.4) : Math.min(0.6, k * 0.9) * Math.min(1, (1 - k) * 6 + 0.2));
      this.siz[i] = this.base[i]! * (glow ? 0.4 + 0.6 * k : 1.7 - 0.7 * k);
    }
    const g = this.points.geometry;
    for (const n of ['position', 'aCol', 'aSize']) g.getAttribute(n).needsUpdate = true;
  }
}

const TELL_VERT = `varying vec2 vP; uniform vec4 uBox; void main(){ vec3 p = vec3(mix(uBox.x, uBox.z, uv.x), 0.0, mix(uBox.y, uBox.w, uv.y)); vP = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const TELL_FRAG = `
  varying vec2 vP; uniform int uType; uniform vec4 uA; uniform vec4 uGap; uniform float uHalf, uK, uFire, uTime; uniform vec3 uC;
  float ad(float a, float b){ float d = mod(a - b + 3.14159265, 6.2831853) - 3.14159265; return abs(d); }
  void main(){
    float d = length(vP); float e = 0.0; float f = 0.0; float ang = atan(vP.x, vP.y);
    // e: khoảng cách vào trong tính từ mép (m), f: tiến độ 0..1 từ tâm ra.
    if (uType == 0) { e = uA.x - d; f = d / uA.x; }
    else if (uType == 1) { e = min(min(uA.y*0.5 - abs(vP.x), vP.y), uA.x - vP.y); f = vP.y / uA.x; }
    else if (uType == 2) { float s = (uA.y - abs(ang)) * d; e = min(uA.x - d, s); f = d / uA.x; }
    else if (uType == 3) { e = uA.x - d; f = d / uA.x; }
    else { e = uA.x - d; f = d / uA.x; for (int i = 0; i < 4; i++) { if (uGap[i] < 90.0) e = min(e, (ad(ang, uGap[i]) - uHalf) * max(d, 0.4)); } }
    if (uType == 3) {
      float hint = smoothstep(0.12, 0.0, abs(fract(d*0.33 - uTime*1.2) - 0.5) - 0.38) * 0.10 * smoothstep(uA.y, uA.y*0.3, d);
      float base = e > 0.0 ? 0.18 + 0.4*step(f, uK) : hint; float rim = smoothstep(0.16, 0.04, abs(e));
      float a = max(base, rim*0.9) * (1.0 - uFire); if (a < 0.01) discard; gl_FragColor = linearToOutputTexel(vec4(uC, a)); return; }
    if (e < 0.0) discard;
    float rim = smoothstep(0.16, 0.05, e); float fill = step(f, uK);
    float teeth = step(0.5, fract((uType == 1 ? vP.y*1.6 : ang*uA.x*0.9))) * smoothstep(0.42, 0.36, e) * 0.35;
    float front = smoothstep(0.05, 0.0, abs(f - uK)) * 0.5;
    float a = 0.16 + fill*0.24 + rim*0.75 + teeth + front;
    a = mix(a, 0.85, uFire) * (1.0 - uFire*0.35);
    gl_FragColor = linearToOutputTexel(vec4(mix(uC, vec3(1.0, 0.85, 0.6), uFire*0.7 + rim*0.2), min(a, 0.92)));
  }`;

interface Tell {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  used: boolean;
}

/** Sắc thái hạt khi một đòn chạm đất. */
const IMPACT: Record<string, { c: string; c2?: string; glow: 0 | 1; up: number; size: number; shake?: number }> = {
  'quat-tay': { c: '#8a6a45', c2: '#5c7a45', glow: 0, up: 4, size: 0.5, shake: 0.6 },
  're-dam': { c: '#6d4a2c', c2: '#8a6a45', glow: 0, up: 3.5, size: 0.35 },
  'song-dat': { c: '#8a6a45', glow: 0, up: 3, size: 0.5, shake: 0.9 },
  'no-nam': { c: '#7ff2c0', c2: '#2e8f7a', glow: 1, up: 4, size: 0.3 },
  'dat-nen': { c: '#a3714a', c2: '#6d4632', glow: 0, up: 3.5, size: 0.5, shake: 0.5 },
  luot: { c: '#6fe0ff', c2: '#2a7aff', glow: 1, up: 2, size: 0.25 },
  cao: { c: '#bff2ff', c2: '#4aa8ff', glow: 1, up: 2, size: 0.22 },
  'chin-duoi': { c: '#7fe6ff', c2: '#2a6aff', glow: 1, up: 4, size: 0.4, shake: 0.5 },
  dop: { c: '#d8ecf4', c2: '#8fb6c6', glow: 0, up: 7, size: 0.45, shake: 0.9 },
  'quat-duoi': { c: '#d8ecf4', c2: '#6a7780', glow: 0, up: 7, size: 0.5, shake: 1 },
  'bua-nen': { c: '#ffb45a', c2: '#ff6a2a', glow: 1, up: 5, size: 0.2, shake: 0.9 },
  'dong-nong': { c: '#ffcf5a', c2: '#ff4a18', glow: 1, up: 5, size: 0.32, shake: 0.4 },
  khan: { c: '#ffffff', c2: '#cfd8e0', glow: 0, up: 1.6, size: 0.4 },
  'khan-dai': { c: '#ffffff', c2: '#cfd8e0', glow: 0, up: 1.6, size: 0.4 },
  'sau-lung': { c: '#ffffff', c2: '#b8c4ce', glow: 0, up: 2.4, size: 0.4 },
  'nhip-lua': { c: '#ffb050', c2: '#ff5020', glow: 1, up: 3, size: 0.26 },
  'song-trong': { c: '#ffd98a', c2: '#c98a2a', glow: 1, up: 2, size: 0.22, shake: 0.6 },
  'chim-lac': { c: '#ffd98a', c2: '#c98a2a', glow: 1, up: 6, size: 0.3, shake: 1 },
  'tay-suong': { c: '#dfe8ee', c2: '#8fa0ae', glow: 0, up: 2.4, size: 0.6, shake: 0.3 },
  'suong-roi': { c: '#dfe8ee', c2: '#8fa0ae', glow: 0, up: 3, size: 0.5 },
  'song-suong': { c: '#dfe8ee', c2: '#8fa0ae', glow: 0, up: 3, size: 0.6, shake: 0.7 },
  nuot: { c: '#dfe8ee', c2: '#6f8292', glow: 0, up: 4, size: 0.7, shake: 0.8 },
};
export const ENEMY_DUST: Record<string, [string, string]> = {
  'ma-re': ['#a8e07a', '#e8ffb0'],
  'nam-cam': ['#7ff2c0', '#ffffff'],
  'bong-cao': ['#6fe0ff', '#ffffff'],
  'linh-vo-oc': ['#a8d8f0', '#ffffff'],
  'tuong-dat': ['#ffb070', '#fff0c0'],
  'hinh-nom': ['#e0c070', '#fff0c0'],
};

export class Fx {
  readonly group = new THREE.Group();
  readonly dust = new Particles();
  private tells = new Map<number, Tell>();
  private tellGeo = new THREE.PlaneGeometry(1, 1);
  private spare: Tell['mesh'][] = [];
  private rings: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number; dur: number; r: number }[] = [];
  private ringTex = drumTexture(512, '#ffffff', null);
  private ringGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  private slashes: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; t: number; dur: number }[] = [];
  private waves = new Map<number, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  private balls = new Map<number, THREE.Group>();
  private orbs = new Map<number, THREE.Sprite>();
  private spikes: { mesh: THREE.Mesh; t: number }[] = [];
  private spikeGeo: THREE.BufferGeometry;
  private spikeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  private shards: { mesh: THREE.Mesh; v: THREE.Vector3; t: number; trail: string }[] = [];
  private glowTex: THREE.Texture;
  private shields = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  private later: { t: number; run: () => void }[] = [];
  private time = 0;
  /** Nơi gọi rung màn hình. */
  onShake: (k: number, at: Vec) => void = () => {};
  height: (p: Vec) => number = () => 0;

  constructor() {
    this.group.add(this.dust.points);
    const s = new Shape();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const r = i ? 0.75 : 0;
      s.add(cone(0.24, i ? 1.7 : 2.5, 5), '#6b4a2e', [Math.sin(a) * r, i ? 0.7 : 1.1, Math.cos(a) * r], [Math.cos(a) * 0.35 * (i ? 1 : 0), 0, -Math.sin(a) * 0.35 * (i ? 1 : 0)]);
    }
    this.spikeGeo = s.build();
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.glowTex = new THREE.CanvasTexture(c);
  }

  after(t: number, run: () => void) {
    this.later.push({ t, run });
  }

  /** Quầng sáng tròn luôn quay về camera. */
  glow(color: number, size: number): THREE.Sprite {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(size);
    s.renderOrder = 6;
    return s;
  }

  ring(p: Vec, r: number, color: number, dur = 0.55) {
    const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ map: this.ringTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(p.x, this.height(p) + 0.12, p.z);
    m.rotation.y = Math.random() * TAU;
    m.renderOrder = 3;
    this.group.add(m);
    this.rings.push({ mesh: m, t: 0, dur, r });
  }

  slash(p: Vec, yaw: number, stage: number) {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uDir: { value: stage === 1 ? -1 : 1 }, uC: { value: new THREE.Color(stage === 2 ? 0xffb648 : 0xffe6b0) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uT, uDir; uniform vec3 uC;
        void main(){ float r = length(vP); float a = atan(vP.x, vP.y) * uDir; float head = mix(-1.9, 1.7, uT);
          float tail = smoothstep(head - 1.7, head, a) * step(a, head); float band = smoothstep(0.35, 0.95, r) * smoothstep(1.0, 0.96, r);
          float k = tail * band * (1.0 - smoothstep(0.7, 1.0, uT)); if (k < 0.01) discard; gl_FragColor = linearToOutputTexel(vec4(uC, k*0.85)); }`,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.3, 1, 40, 1).rotateX(-Math.PI / 2), m);
    const R = stage === 2 ? 3.1 : 2.4;
    mesh.scale.setScalar(R);
    mesh.position.set(p.x, this.height(p) + 1.05, p.z);
    mesh.rotation.set(0, yaw, 0);
    mesh.rotateX(stage === 2 ? 0.5 : 0.1);
    mesh.rotateZ(stage === 0 ? 0.25 : stage === 1 ? -0.3 : 0);
    mesh.renderOrder = 6;
    this.group.add(mesh);
    this.slashes.push({ mesh, t: 0, dur: stage === 2 ? 0.34 : 0.24 });
  }

  // ---------- Vùng báo trước ----------

  private paint(h: Hazard, silent: boolean) {
    let t = this.tells.get(h.id);
    if (!t) {
      const mesh =
        this.spare.pop() ??
        new THREE.Mesh(
          this.tellGeo as THREE.BufferGeometry,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            uniforms: { uBox: { value: new THREE.Vector4() }, uType: { value: 0 }, uA: { value: new THREE.Vector4() }, uGap: { value: new THREE.Vector4(99, 99, 99, 99) }, uHalf: { value: 0 }, uK: { value: 0 }, uFire: { value: 0 }, uTime: { value: 0 }, uC: { value: new THREE.Color() } },
            vertexShader: TELL_VERT,
            fragmentShader: TELL_FRAG,
          }),
        );
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      const u = mesh.material.uniforms;
      const s = h.shape;
      const R = s.type === 'line' ? s.len : s.type === 'ring' ? s.r1 : s.r;
      u['uType']!.value = { circle: 0, line: 1, cone: 2, ring: 3, sweep: 4 }[s.type];
      if (s.type === 'line') u['uBox']!.value.set(-s.w / 2, 0, s.w / 2, s.len);
      else u['uBox']!.value.set(-R, -R, R, R);
      u['uA']!.value.set(s.type === 'ring' ? s.r0 : R, s.type === 'line' ? s.w : s.type === 'cone' ? s.half : R, 0, 0);
      u['uGap']!.value.set(99, 99, 99, 99);
      if (s.type === 'sweep') {
        s.gaps.forEach((g, i) => u['uGap']!.value.setComponent(i, g.yaw));
        u['uHalf']!.value = s.gaps[0]?.half ?? 0;
      }
      u['uC']!.value.set(h.aim ? '#5fd8ff' : silent ? '#ff2a1a' : '#ff3a22');
      mesh.rotation.y = s.type === 'line' || s.type === 'cone' ? s.yaw : 0;
      mesh.position.set(h.x, this.height(h) + 0.07 + (h.id % 7) * 0.004, h.z);
      this.group.add(mesh);
      t = { mesh, used: true };
      this.tells.set(h.id, t);
    }
    t.used = true;
    const u = t.mesh.material.uniforms;
    u['uTime']!.value = this.time;
    u['uK']!.value = Math.min(1, h.t / h.delay);
    u['uFire']!.value = h.t >= h.delay ? 1 : 0;
  }

  private wave(h: Hazard) {
    if (h.shape.type !== 'ring' || h.t < h.delay) return;
    let m = this.waves.get(h.id);
    if (!m) {
      const c = IMPACT[h.kind];
      m = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: { uC: { value: new THREE.Color(h.kind === 'song-dat' ? '#e08a4a' : (c?.c ?? '#fff')) }, uTime: { value: 0 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.xz *= 1.0 - uv.y*0.03; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
          fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uTime; void main(){ float t = 0.72 + 0.28*step(0.5, fract(vUv.x*48.0)); float a = smoothstep(1.0, 0.0, vUv.y) * t; gl_FragColor = linearToOutputTexel(vec4(uC, a)); }',
        }),
      );
      m.frustumCulled = false;
      m.position.set(h.x, this.height(h), h.z);
      m.renderOrder = 4;
      this.group.add(m);
      this.waves.set(h.id, m);
    }
    const r = h.shape.r0 + (h.t - h.delay) * h.shape.speed;
    m.scale.set(r, 1.1, r);
    if (Math.random() < 0.8) {
      const a = Math.random() * TAU;
      const c = IMPACT[h.kind]!;
      this.dust.burst({ x: h.x + Math.sin(a) * r, y: this.height(h) + 0.1, z: h.z + Math.cos(a) * r, n: 3, color: c.c, glow: c.glow, up: 2.5, out: 0.6, size: c.size, life: 0.5, r: 0.5 });
    }
  }

  /** Bụi, lửa, nước... rải đúng trong vùng vừa nổ. */
  private land(h: Hazard) {
    const c = IMPACT[h.kind] ?? { c: '#ffffff', glow: 0 as const, up: 3, size: 0.4 };
    const y = this.height(h);
    const s = h.shape;
    const R = s.type === 'line' ? s.len : s.type === 'ring' ? s.r0 + 1.5 : s.r;
    const area = s.type === 'line' ? s.len * s.w : s.type === 'cone' ? s.r * s.r * s.half : Math.PI * R * R;
    const n = Math.min(70, Math.round(14 + area * 0.5));
    let put = 0;
    for (let i = 0; i < n * 6 && put < n; i++) {
      const p = s.type === 'line' ? along(along(h, s.yaw, rnd(0, s.len)), s.yaw + Math.PI / 2, rnd(-s.w / 2, s.w / 2)) : along(h, s.type === 'cone' ? s.yaw + rnd(-s.half, s.half) : rnd(0, TAU), Math.sqrt(Math.random()) * R);
      if (s.type === 'sweep' && !World.inHazard(h, p, 0)) continue;
      put++;
      this.dust.burst({ x: p.x, y: y + 0.05, z: p.z, n: 1, color: c.c, color2: c.c2 ?? c.c, glow: c.glow, up: c.up, out: 1.4, size: c.size, life: c.glow ? 0.6 : 0.8, grav: c.glow ? 5 : 4 });
    }
    if (h.kind === 're-dam') this.spike(h, 1);
    if (h.kind === 'song-trong') this.ring(h, R, 0xffd98a);
    if (h.kind === 'bua-nen') this.ring(h, R, 0xff9a4a, 0.4);
    if (c.shake) this.onShake(c.shake, h);
  }

  private spike(p: Vec, k: number) {
    const m = new THREE.Mesh(this.spikeGeo, this.spikeMat);
    m.position.set(p.x, this.height(p) - 2.4, p.z);
    m.rotation.y = Math.random() * TAU;
    m.scale.setScalar(k);
    m.castShadow = true;
    this.group.add(m);
    this.spikes.push({ mesh: m, t: 0 });
  }

  // ---------- Đạn, đốm sáng ----------

  private ball(o: Projectile): THREE.Group {
    let g = this.balls.get(o.id);
    if (!g) {
      g = new THREE.Group();
      const water = o.kind === 'cot-nuoc';
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(o.r * (water ? 0.9 : 0.62), 1), new THREE.MeshBasicMaterial({ color: water ? 0xbfe6f4 : 0xc8fbff, transparent: water, opacity: 0.85 }));
      g.add(core, this.glow(water ? 0x5fb0d0 : 0x2fa8ff, o.r * (water ? 3.6 : 5)));
      this.balls.set(o.id, g);
      this.group.add(g);
    }
    return g;
  }

  shield(key: string, p: (Vec & { y: number }) | null, r: number, color: number, dt: number) {
    let m = this.shields.get(key);
    if (!p && !m) return;
    if (!m) {
      m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 28, 18),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uK: { value: 0 }, uTime: { value: 0 }, uC: { value: new THREE.Color(color) }, uHit: { value: 0 } },
          vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
          fragmentShader: `varying vec3 vN, vV, vP; uniform float uK, uTime, uHit; uniform vec3 uC;
            void main(){ float rim = pow(1.0 - max(0.0, dot(vN, vV)), 2.2); float a = atan(vP.x, vP.z) + uTime*0.8;
              float lat = abs(vP.y); float bands = smoothstep(0.03, 0.0, abs(lat - 0.18)) + smoothstep(0.03, 0.0, abs(lat - 0.5));
              float teeth = step(abs(fract(a*24.0/6.2831853) - 0.5)*2.0, clamp((0.5 - lat)/0.32, 0.0, 1.0)) * step(0.18, lat) * step(lat, 0.5);
              float k = rim*0.9 + bands*0.55 + teeth*0.3 + uHit*0.6; gl_FragColor = linearToOutputTexel(vec4(uC, k * uK)); }`,
        }),
      );
      m.renderOrder = 6;
      m.frustumCulled = false;
      this.shields.set(key, m);
      this.group.add(m);
    }
    const u = m.material.uniforms;
    u['uK']!.value = THREE.MathUtils.damp(u['uK']!.value, p ? 1 : 0, 12, dt);
    u['uHit']!.value = Math.max(0, u['uHit']!.value - dt * 4);
    u['uTime']!.value = this.time;
    m.visible = u['uK']!.value > 0.02;
    if (p) {
      m.position.set(p.x, p.y, p.z);
      m.scale.setScalar(r * (1 + 0.02 * Math.sin(this.time * 9)));
    }
  }
  shieldHit(key: string) {
    const m = this.shields.get(key);
    if (m) m.material.uniforms['uHit']!.value = 1;
  }

  /** Trống vỡ: bốn mảnh bay về bốn hướng. */
  shatter(p: Vec, y: number, color: string, n = 4, size = 0.7, glow = 0x6a4210) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.6;
      const m = new THREE.Mesh(new Shape().add(box(size, size * 0.22, size * 0.8), color).add(box(size * 0.4, size * 0.24, size * 0.5), color, [size * 0.5, 0, 0], [0, 0.6, 0]).build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: glow }));
      m.position.set(p.x + Math.sin(a) * 0.3, y, p.z + Math.cos(a) * 0.3);
      this.group.add(m);
      this.shards.push({ mesh: m, v: new THREE.Vector3(Math.sin(a) * rnd(5, 9), rnd(5, 8), Math.cos(a) * rnd(5, 9)), t: 0, trail: glow ? '#ffd98a' : '#d8ecf4' });
    }
  }

  // ---------- Vòng đời ----------

  clear() {
    for (const t of this.tells.values()) t.mesh.removeFromParent();
    this.tells.clear();
    for (const m of [...this.waves.values(), ...this.balls.values(), ...this.orbs.values(), ...this.shards.map((s) => s.mesh), ...this.spikes.map((s) => s.mesh), ...this.rings.map((s) => s.mesh)]) m.removeFromParent();
    this.waves.clear();
    this.balls.clear();
    this.orbs.clear();
    this.shards = [];
    this.spikes = [];
    this.rings = [];
    this.later = [];
  }

  private fired = new Set<number>();

  update(dt: number, w: World | null) {
    this.time += dt;
    for (const l of this.later) l.t -= dt;
    const due = this.later.filter((l) => l.t <= 0);
    this.later = this.later.filter((l) => l.t > 0);
    for (const l of due) l.run();

    for (const t of this.tells.values()) t.used = false;
    const alive = new Set<number>();
    if (w) {
      const silent = w.boss?.silent ?? false;
      for (const h of w.hazards) {
        alive.add(h.id);
        this.paint(h, silent);
        this.wave(h);
        if (h.t >= h.delay && !h.aim && !this.fired.has(h.id)) {
          this.fired.add(h.id);
          this.land(h);
        }
      }
      const shots = new Set<number>();
      for (const o of w.projectiles) {
        shots.add(o.id);
        const g = this.ball(o);
        const y = this.height(o) + 1.1;
        g.position.set(o.x, y, o.z);
        const water = o.kind === 'cot-nuoc';
        this.dust.burst({ x: o.x, y, z: o.z, n: water ? 3 : 1, color: o.friendly ? '#ffd98a' : water ? '#d8f0fa' : '#5fd0ff', glow: water && !o.friendly ? 0 : 1, out: water ? 1.5 : 0.5, up: 0.8, size: water ? 0.45 : 0.24, life: 0.4, grav: water ? 6 : 0, r: o.r * 0.5 });
      }
      for (const [id, g] of this.balls)
        if (!shots.has(id)) {
          this.dust.burst({ x: g.position.x, y: g.position.y, z: g.position.z, n: 12, color: '#bfefff', out: 3, up: 2, size: 0.22, life: 0.4 });
          g.removeFromParent();
          this.balls.delete(id);
        }
      const orbs = new Set<number>();
      for (const o of w.orbs) {
        orbs.add(o.id);
        let s = this.orbs.get(o.id);
        if (!s) {
          s = this.glow(0xffe08a, 0.75);
          this.orbs.set(o.id, s);
          this.group.add(s);
        }
        s.position.set(o.x, this.height(o) + 0.7 + Math.min(0.5, o.t) + Math.sin(o.t * 5) * 0.08, o.z);
      }
      for (const [id, s] of this.orbs)
        if (!orbs.has(id)) {
          s.removeFromParent();
          this.orbs.delete(id);
        }
    }
    for (const [id, t] of this.tells)
      if (!t.used) {
        t.mesh.removeFromParent();
        this.spare.push(t.mesh);
        this.tells.delete(id);
        this.fired.delete(id);
      }
    for (const [id, m] of this.waves)
      if (!alive.has(id)) {
        m.removeFromParent();
        m.geometry.dispose();
        m.material.dispose();
        this.waves.delete(id);
      }

    this.rings = this.rings.filter((r) => {
      r.t += dt;
      const k = r.t / r.dur;
      const e = 1 - (1 - Math.min(1, k)) ** 3;
      r.mesh.scale.setScalar(0.3 + e * r.r);
      r.mesh.material.opacity = Math.max(0, 1 - k) * 0.95;
      if (k < 1) return true;
      r.mesh.removeFromParent();
      r.mesh.material.dispose();
      return false;
    });
    this.slashes = this.slashes.filter((s) => {
      s.t += dt;
      s.mesh.material.uniforms['uT']!.value = Math.min(1, s.t / s.dur);
      if (s.t < s.dur) return true;
      s.mesh.removeFromParent();
      s.mesh.geometry.dispose();
      s.mesh.material.dispose();
      return false;
    });
    this.spikes = this.spikes.filter((s) => {
      s.t += dt;
      const up = Math.min(1, s.t / 0.09);
      const down = Math.max(0, (s.t - 0.5) / 0.4);
      s.mesh.position.y = this.height(s.mesh.position) - 2.4 + 2.3 * up - 2.6 * down;
      if (down < 1) return true;
      s.mesh.removeFromParent();
      return false;
    });
    this.shards = this.shards.filter((s) => {
      s.t += dt;
      s.v.y -= (s.t < 1 ? 5 : -14) * dt;
      s.mesh.position.addScaledVector(s.v, dt);
      s.mesh.rotation.x += dt * 5;
      s.mesh.rotation.y += dt * 3.4;
      this.dust.burst({ x: s.mesh.position.x, y: s.mesh.position.y, z: s.mesh.position.z, n: 1, color: s.trail, glow: s.trail === '#ffd98a' ? 1 : 0, out: 0.2, up: 0.2, size: 0.16, life: 0.6, grav: 0 });
      if (s.t < 3) return true;
      s.mesh.removeFromParent();
      return false;
    });
    this.dust.update(dt);
  }

  /** Vòng sáng chỗ chim Lạc sắp bổ xuống. */
  strikeMark(p: Vec) {
    this.ring(p, SKILLS.f.radius, 0xffc860, 0.95);
  }
}
