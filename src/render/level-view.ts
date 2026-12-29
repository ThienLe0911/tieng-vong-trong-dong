import * as THREE from 'three';
import type { Mood } from '../core/data/script.ts';
import { LevelGeo, type LevelDef, type Prop } from '../core/level.ts';
import type { Vec } from '../core/math.ts';
import { drumTexture } from './drum.ts';
import { Shape, box, cyl, noise } from './geo.ts';
import { PROPS } from './props.ts';
import { lookOf, type Look } from './theme.ts';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const noiseGLSL = `
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return vn(p)*0.55 + vn(p*2.1+7.0)*0.3 + vn(p*4.3+3.0)*0.15; }`;

/**
 * Cột sáng nhạt đứng trên Tiếng Vọng: cao hơn vật che, mờ dần lên trời và ở hai mép, không bị sương nuốt.
 * Vẽ hai lượt: chỗ trống thì rõ; chỗ bị che thì mờ hơn và chỉ phần cao hơn tầm mắt, để không đè lên An và quái.
 */
const BEAM = { r: 1, h: 30 };
function lightBeam(color: string) {
  const uniforms = { uK: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } };
  const shape = new THREE.CylinderGeometry(BEAM.r, BEAM.r, BEAM.h, 28, 1, true).translate(0, BEAM.h / 2, 0);
  const group = new THREE.Group();
  for (const hidden of [false, true]) {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthFunc: hidden ? THREE.GreaterDepth : THREE.LessEqualDepth,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vE;
        void main(){ vY = position.y / ${BEAM.h.toFixed(1)}; vec4 w = modelMatrix * vec4(position, 1.0); vN = normal; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uK; uniform float uTime; uniform vec3 uColor; varying float vY; varying vec3 vN; varying vec3 vE;
        void main(){
          float edge = abs(dot(normalize(vN.xz), normalize(vE.xz)));
          float up = smoothstep(0.0, 0.03, vY) * pow(1.0 - vY, 1.4);
          float breath = 0.86 + 0.14 * sin(uTime * 1.3 + vY * 9.0);
          // Tới gần thì nhạt bớt để không lóa mắt.
          float far = length(vE.xz);
          float near = mix(0.35, 1.0, smoothstep(4.0, 14.0, far));
          float show = ${hidden ? '0.75 * smoothstep(0.02, 0.1, -vE.y / far)' : '1.0'};
          gl_FragColor = vec4(uColor * edge * edge * up * breath * near * show * uK * 0.62, 1.0);
        }`,
    });
    const o = new THREE.Mesh(shape, m);
    o.renderOrder = 2;
    group.add(o);
  }
  group.visible = false;
  return { group, uniforms };
}

/** Toàn bộ cảnh tĩnh của một ải: đất, trời, nước, cảnh vật, hạt không khí. */
export class LevelView {
  readonly group = new THREE.Group();
  readonly geo: LevelGeo;
  readonly look: Look;
  readonly def: LevelDef;
  private uTime = { value: 0 };
  private uFocus = { value: new THREE.Vector3() };
  private uAir = { value: 1 };
  private sun: THREE.DirectionalLight;
  /** Mỏm đá tròn của Ngư Tinh, co lại khi triều dâng. */
  private rock: THREE.Group | null = null;
  private foam: THREE.Mesh | null = null;
  private holes: THREE.Mesh[] = [];
  private litHouse: THREE.Object3D | null = null;
  private houseT = -1;
  private echo: THREE.Group | null = null;
  private beam: ReturnType<typeof lightBeam> | null = null;
  private cp: { group: THREE.Group; flame: THREE.Mesh; light: number } | null = null;
  private mark: THREE.Mesh;
  private wall: THREE.Mesh;
  private wallK = 0;
  private lamps: THREE.PointLight[] = [];
  private namesLit: THREE.MeshBasicMaterial | null = null;
  private namesWorn: THREE.MeshBasicMaterial | null = null;
  private nameTo = 0;
  /** Mặt nước để soi bóng, null nếu ải không có. */
  readonly waterY: number | null;
  /** Lá xanh trở lại, lửa ấm...: đổi sắc sau khi trả lại tiếng. */
  private healed = 0;
  private healTo = 0;
  private hemi: THREE.HemisphereLight;

  constructor(def: LevelDef, mood: Mood, shadows: number) {
    this.def = def;
    this.geo = new LevelGeo(def);
    this.look = lookOf(def.theme, mood);
    this.waterY = def.theme === 'dam' ? 0.04 : null;
    const L = this.look;

    this.group.add(this.sky(mood));
    this.hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]);
    this.sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]);
    this.sun.castShadow = shadows > 0;
    if (shadows) {
      this.sun.shadow.mapSize.set(shadows, shadows);
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -24;
      c.right = c.top = 24;
      c.near = 1;
      c.far = 90;
      this.sun.shadow.bias = -0.0008;
      this.sun.shadow.normalBias = 0.05;
    }
    this.group.add(this.hemi, this.sun, this.sun.target);

    if (def.theme === 'dai') this.group.add(this.stairs());
    else this.group.add(this.terrain());
    this.addLiquid();
    if (def.theme === 'ghenh') this.addRock();
    this.addProps(mood);
    this.group.add(this.air());
    this.addMarkers();

    this.mark = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: drumTexture(256, '#ffd98a', null), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    this.mark.visible = false;
    this.wall = this.mistWall();
    this.group.add(this.mark, this.wall);
  }

  // ---------- Mặt đất ----------

  /** Độ cao mặt đất để vẽ. Trong vùng đi được luôn bằng độ cao của luật chơi. */
  groundY(p: Vec): number {
    const e = this.geo.edge(p);
    const y = this.geo.height(p);
    const n = noise(p.x * 0.13, p.z * 0.13);
    const m = noise(p.x * 0.4 + 9, p.z * 0.4);
    const out = smooth(1.2, 7, e);
    switch (this.def.theme) {
      case 'lang':
        return y + (this.nearNode(p, 'dai') < 1.5 ? -0.06 : 0) + out * (n * 1.6 + m * 0.4) - smooth(0.8, 3, e) * y;
      case 'rung':
        return y + out * (0.5 + n * 2.6 + m * 0.5);
      case 'dam': {
        const deep = smooth(1, -2, this.nearNode(p, 'boss'));
        return y - 0.1 - deep * 5 - smooth(0.5, 4, e) * 0.5 + smooth(3, 9, e) * (n > 0.55 ? (n - 0.55) * 4 : 0);
      }
      case 'ghenh': {
        const sea = smooth(2.2, 7, e);
        const drop = smooth(-0.5, 2.5, -this.nearNode(p, 'boss') + 1);
        return y + (m - 0.5) * 0.3 * smooth(0.6, 2, e) - sea * 5 * (0.4 + n) - drop * 6;
      }
      case 'lo': {
        // Kênh đồng nóng chảy len giữa các vách trống hỏng.
        const channel = smooth(0.14, 0.04, Math.abs(noise(p.x * 0.09 + 4, p.z * 0.09) - 0.5)) * smooth(1.6, 3.2, e);
        return y + smooth(8, 18, e) * (2 + n * 6) - channel * 2.4;
      }
      default:
        return y;
    }
  }
  private nearNode(p: Vec, id: string) {
    const n = this.def.nodes[id];
    return n ? Math.hypot(p.x - n.x, p.z - n.z) - n.r : Infinity;
  }

  private terrain(): THREE.Mesh {
    const ns = Object.values(this.def.nodes);
    const pad = 34;
    const x0 = Math.min(...ns.map((n) => n.x - n.r)) - pad;
    const x1 = Math.max(...ns.map((n) => n.x + n.r)) + pad;
    const z0 = Math.min(...ns.map((n) => n.z - n.r)) - pad;
    const z1 = Math.max(...ns.map((n) => n.z + n.r)) + pad;
    const step = 1.35;
    const nx = Math.ceil((x1 - x0) / step);
    const nz = Math.ceil((z1 - z0) / step);
    const hs = new Float32Array((nx + 1) * (nz + 1));
    const es = new Float32Array(hs.length);
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const p = { x: x0 + i * step, z: z0 + j * step };
        hs[j * (nx + 1) + i] = this.groundY(p);
        es[j * (nx + 1) + i] = this.geo.edge(p);
      }
    const pos = new Float32Array(nx * nz * 18);
    const col = new Float32Array(nx * nz * 18);
    const [path, mid, far] = this.look.ground.map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color];
    const c = new THREE.Color();
    let k = 0;
    const tri = (a: [number, number], b: [number, number], d: [number, number]) => {
      let e = 0;
      let low = 0;
      for (const [i, j] of [a, b, d]) {
        const q = j * (nx + 1) + i;
        e += es[q]! / 3;
        low += hs[q]! / 3;
      }
      const wob = noise((x0 + a[0] * step) * 0.35, (z0 + a[1] * step) * 0.35);
      const t = smooth(-2.2, 1.2, e + (wob - 0.5) * 3.4);
      c.copy(path).lerp(mid, t).lerp(far, smooth(4, 13, e));
      if (this.def.theme === 'lo' && low < -0.6) c.lerp(new THREE.Color('#e0602a'), 0.7);
      c.offsetHSL(0, 0, (Math.sin(a[0] * 12.9 + a[1] * 78.2 + d[0]) * 43758.5 % 1) * 0.022);
      for (const [i, j] of [a, b, d]) {
        pos.set([x0 + i * step, hs[j * (nx + 1) + i]!, z0 + j * step], k);
        col.set([c.r, c.g, c.b], k);
        k += 3;
      }
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        tri([i, j], [i, j + 1], [i + 1, j]);
        tri([i + 1, j], [i, j + 1], [i + 1, j + 1]);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    return m;
  }

  /** Ải 5: các bệ đá lơ lửng và bậc thang ghép từ kỷ vật. */
  private stairs(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const s = new Shape();
    for (const n of Object.values(this.def.nodes)) {
      const R = n.r + 0.7;
      s.add(cyl(R, R - 0.4, 0.7, 26), '#a9b3be', [n.x, n.y - 0.35, n.z], [0, 0, 0], 1, 0.02);
      s.add(cyl(R + 0.15, R + 0.15, 0.2, 26), '#b0884a', [n.x, n.y - 0.42, n.z], [0, 0, 0], 1, 0.03);
      s.add(new THREE.ConeGeometry(R - 0.6, R * 0.9, 9), '#a3adb6', [n.x, n.y - 0.7 - R * 0.45, n.z], [Math.PI, 0, 0], 1, 0.05);
    }
    const seedColors = ['#d8c48f', '#b98a5c', '#e6dcc4', '#9fb0b8', '#c79a78', '#b8a0a8'];
    for (const l of this.def.links) {
      const a = this.geo.node(l.a);
      const b = this.geo.node(l.b);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      const slope = Math.atan2(b.y - a.y, len - a.r - b.r);
      const count = Math.floor((len - a.r - b.r + 1) / 0.82);
      for (let i = 0; i <= count; i++) {
        const d = a.r - 0.2 + i * 0.82;
        const p = { x: a.x + (Math.sin(yaw) * d), z: a.z + Math.cos(yaw) * d };
        const w = l.w * 2 + 0.5 + Math.sin(i * 2.3) * 0.35;
        // Mặt bậc nghiêng theo dốc nên chân nhân vật không lún.
        s.add(box(w, 0.2, 0.78).rotateX(-slope).rotateY(yaw), seedColors[i % 6]!, [p.x, this.geo.height(p) - 0.11, p.z], [0, 0, 0], 1, 0.03);
        s.add(box(0.5, 0.34, 0.3), seedColors[(i + 2) % 6]!, [p.x + Math.cos(yaw) * (w / 2 - 0.1), this.geo.height(p) - 0.2, p.z - Math.sin(yaw) * (w / 2 - 0.1)], [0.2, i, 0.1]);
      }
    }
    const m = new THREE.Mesh(s.build(), mat);
    m.receiveShadow = true;
    m.castShadow = true;
    // Mặt trống khắc trên đài boss.
    const n = this.geo.node('boss');
    const face = new THREE.Mesh(new THREE.CircleGeometry(n.r, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: drumTexture(1024, '#7f8b98', null), transparent: true, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false }));
    face.position.set(n.x, n.y + 0.012, n.z);
    face.receiveShadow = true;
    g.add(m, face);
    return g;
  }

  // ---------- Nước, đồng nóng chảy, biển sương ----------

  private addLiquid() {
    const t = this.def.theme;
    if (t !== 'dam' && t !== 'ghenh' && t !== 'lo' && t !== 'dai') return;
    const cfg = {
      dam: { y: 0.04, a: '#0c3140', b: '#3f9fae', alpha: 0.7, wave: 0, sp: 0.25 },
      ghenh: { y: -1.05, a: '#26353f', b: '#9fb4bf', alpha: 0.96, wave: 0.38, sp: 0.9 },
      lo: { y: -1.3, a: '#c23a10', b: '#ffd060', alpha: 1, wave: 0, sp: 0.35 },
      dai: { y: -9, a: '#cfd9e0', b: '#ffffff', alpha: 0.95, wave: 0.9, sp: 0.3 },
    }[t];
    const m = new THREE.ShaderMaterial({
      transparent: cfg.alpha < 1,
      depthWrite: cfg.alpha === 1,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uA: { value: new THREE.Color(cfg.a) }, uB: { value: new THREE.Color(cfg.b) }, uAlpha: { value: cfg.alpha }, uWave: { value: cfg.wave }, uSp: { value: cfg.sp } }]),
      vertexShader: `uniform float uTime, uWave, uSp; varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
          w.y += uWave * (sin(w.x*0.35 + uTime*uSp*1.6) + sin(w.z*0.27 - uTime*uSp*1.3));
          vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uTime, uAlpha, uSp; uniform vec3 uA, uB; varying vec3 vW;
        #include <fog_pars_fragment>
        ${noiseGLSL}
        void main(){ vec2 p = vW.xz * 0.22; float t = uTime * uSp;
          float n = fbm(p + vec2(t*0.35, -t*0.22)); float m = fbm(p*1.7 - vec2(t*0.2, t*0.3) + n);
          float k = smoothstep(0.42, 0.72, m*0.6 + n*0.45);
          float line = smoothstep(0.035, 0.0, abs(m - 0.5)) * 0.5;
          gl_FragColor = vec4(mix(uA, uB, clamp(k*0.7 + line, 0.0, 1.0)), uAlpha);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    m.uniforms['uTime'] = this.uTime;
    const geo = new THREE.PlaneGeometry(320, 420, cfg.wave ? 110 : 1, cfg.wave ? 140 : 1).rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(geo, m);
    w.position.set(0, cfg.y, -65);
    w.renderOrder = 1;
    this.group.add(w);
  }

  private addRock() {
    const n = this.geo.node('boss');
    const g = new THREE.Group();
    const s = new Shape();
    s.add(cyl(n.r + 0.3, n.r - 1.2, 1.2, 30), '#565b61', [0, -0.6, 0], [0, 0, 0], 1, 0.006);
    s.add(cyl(n.r - 1.2, n.r * 0.6, 6, 14), '#3a3f45', [0, -4.2, 0], [0, 0, 0], 1, 0.05);
    const m = new THREE.Mesh(s.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    g.add(m);
    g.position.set(n.x, 0, n.z);
    this.rock = g;
    this.foam = new THREE.Mesh(
      new THREE.RingGeometry(0.97, 1.12, 64).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xdfeaf0, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    this.foam.position.set(n.x, -0.5, n.z);
    this.group.add(g, this.foam);
  }

  /** Cập nhật mỏm đá theo luật chơi: bán kính còn lại và các lỗ thủng. */
  setArena(r: number | null, holes: { x: number; z: number; r: number }[], dt: number) {
    if (!this.rock || !this.foam) return;
    const full = this.geo.node('boss').r;
    const want = (r ?? full) / full;
    const k = THREE.MathUtils.damp(this.rock.scale.x, want, 4, dt);
    this.rock.scale.set(k, 1, k);
    this.foam.scale.set((full + 0.2) * k, 1, (full + 0.2) * k);
    (this.foam.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.15 * Math.sin(this.uTime.value * 2);
    while (this.holes.length > holes.length) this.holes.pop()!.removeFromParent();
    for (const [i, h] of holes.entries()) {
      if (this.holes[i]) continue;
      const m = new THREE.Mesh(new THREE.CircleGeometry(h.r + 0.25, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b2a33, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(h.x, 0.015, h.z);
      const rim = new Shape();
      for (let a = 0; a < 12; a++) rim.add(box(0.9, 0.35, 0.6), '#484d53', [Math.sin(a * 0.524) * (h.r + 0.2), 0.05, Math.cos(a * 0.524) * (h.r + 0.2)], [0.3, a, 0.2]);
      m.add(new THREE.Mesh(rim.build(), new THREE.MeshLambertMaterial({ vertexColors: true })));
      this.holes.push(m);
      this.group.add(m);
    }
  }

  // ---------- Cảnh vật ----------

  private addProps(mood: Mood) {
    const by = new Map<string, Prop[]>();
    for (const p of this.def.props) {
      const kind = p.kind === 'ky-vat' ? `ky-vat-${Math.floor(p.v * 4)}` : p.kind;
      by.set(kind, [...(by.get(kind) ?? []), p]);
    }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const tone = new THREE.Color();
    for (const [kind, list] of by) {
      if (kind === 'thac') {
        this.group.add(this.waterfall(list[0]!));
        continue;
      }
      const make = PROPS[kind === 'nha-sang' ? 'nha' : kind];
      if (!make) throw new Error(`Chưa có hình cho cảnh vật "${kind}"`);
      const glow = kind === 'nam-sang' || kind === 'den-xanh';
      const mat = glow ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: kind === 'den-xanh' ? 0x2f8a9a : 0x1f6a4a }) : new THREE.MeshLambertMaterial({ vertexColors: true });
      const inst = new THREE.InstancedMesh(make(), mat, list.length);
      const small = ['co', 'duong-xi', 'lau', 'sen', 'nam-sang', 'manh-dong'].includes(kind) || kind.startsWith('ky-vat');
      inst.castShadow = !small && kind !== 'dao-may';
      inst.receiveShadow = !small;
      list.forEach((p, i) => {
        const fixed = p.kind === 'dai-trong' || p.kind === 'dao-may' || this.def.theme === 'dai';
        let y = fixed ? p.y : this.groundY(p);
        if (kind === 'sen' || kind === 'lau') y = Math.max(y, -0.06);
        if (p.kind === 'ky-vat') y = p.y - 1.5 + p.v * 4;
        if (p.kind === 'dao-may') y = p.y - 2 - p.v * 5;
        if (['nha-san', 'coc', 'cay-kho'].includes(kind)) y = 0;
        if (kind === 'chong-trong' || kind === 'cot-da') y = Math.max(y, -0.4);
        m4.compose(new THREE.Vector3(p.x, y, p.z), q.setFromAxisAngle(up, p.yaw), new THREE.Vector3(p.s, p.s, p.s));
        inst.setMatrixAt(i, m4);
        inst.setColorAt(i, tone.setHSL(0.1, 0.06, 0.86 + p.v * 0.14));
      });
      inst.computeBoundingSphere();
      this.group.add(inst);
      if (kind === 'nha-sang') this.litHouse = inst;
      if (kind === 'vach-dau-tay') this.group.add(this.namePlates(list[0]!));
    }
    // Vài nguồn sáng thật đặt ở chỗ đáng chú ý.
    const lamp = (x: number, y: number, z: number, c: number, k: number, d: number) => {
      const l = new THREE.PointLight(c, k, d, 1.6);
      l.position.set(x, y, z);
      this.lamps.push(l);
      this.group.add(l);
    };
    if (this.def.theme === 'lang') {
      lamp(-8.6, 1.4, -2.4, 0xff8a3a, 26, 15);
      if (mood === 'dem' || mood === 'sang' || mood === 'toi') lamp(1.5, 5.4, -23, 0xffc27a, mood === 'dem' ? 46 : 22, 15);
    }
    if (this.def.theme === 'dam') lamp(0, 3, -30.5, 0xffb45a, 30, 16);
    if (this.def.theme === 'lo') lamp(4, 3.5, -144.5, 0xff7a2a, 90, 34);
  }

  private waterfall(p: Prop): THREE.Object3D {
    const g = new THREE.Group();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { uTime: this.uTime },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.x*9.0)*0.12; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; ${noiseGLSL}
        void main(){ float n = fbm(vec2(vUv.x*14.0, vUv.y*3.0 + uTime*1.9)); float edge = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
          vec3 c = mix(vec3(0.32,0.62,0.6), vec3(0.92,1.0,0.97), smoothstep(0.35, 0.75, n));
          gl_FragColor = vec4(c, (0.55 + n*0.4) * edge); }`,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.6, 12, 1), m);
    sheet.position.y = 3.7;
    g.add(sheet);
    const s = new Shape();
    for (const x of [-3.4, 3.4]) s.add(new THREE.IcosahedronGeometry(2.1, 1), '#5f665c', [x, 2.2, -0.2], [0, x, 0], [0.75, 1.9, 0.8]);
    s.add(new THREE.IcosahedronGeometry(2.4, 1), '#6a7166', [0, 7.9, -0.6], [0, 0, 0], [1.7, 0.6, 0.9]);
    const rock = new THREE.Mesh(s.rough(0.25).build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    rock.castShadow = true;
    g.add(rock);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.yaw;
    return g;
  }

  // ---------- Trời, hạt, sương vây ----------

  private sky(mood: Mood): THREE.Mesh {
    const L = this.look;
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(L.top) }, uLow: { value: new THREE.Color(L.low) }, uFog: { value: new THREE.Color(L.fog) }, uTime: this.uTime, uStar: { value: this.def.theme === 'dam' || mood === 'dem' || mood === 'toi' ? 1 : 0 } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uTop, uLow, uFog; uniform float uTime, uStar; varying vec3 vD; ${noiseGLSL}
        void main(){ vec3 d = normalize(vD); float h = d.y;
          vec3 c = mix(uLow, uTop, smoothstep(0.02, 0.62, h));
          float cl = fbm(d.xz / (abs(h) + 0.22) * 1.3 + uTime*0.012);
          c = mix(c, uLow*1.08, smoothstep(0.5, 0.8, cl) * 0.42 * smoothstep(0.04, 0.3, h));
          c = mix(uFog, c, smoothstep(-0.02, 0.2, h));
          vec2 g = floor(d.xz / (h + 0.3) * 60.0); c += uStar * step(0.992, h21(g)) * smoothstep(0.15, 0.5, h) * 0.6;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), m);
    s.name = 'sky';
    s.renderOrder = -10;
    s.frustumCulled = false;
    return s;
  }

  /** Hạt bay quanh người chơi, cuộn vô tận, tính hết trên GPU. */
  private air(): THREE.Points {
    const kinds = {
      la: { n: 260, c: '#c9b04a', size: 7, v: [0.5, -0.9, 0.3], sway: 1.2, shape: 1 },
      'dom-dom': { n: 160, c: this.def.theme === 'dam' ? '#8ff4ff' : '#ffe08a', size: 6, v: [0.15, 0.12, 0.1], sway: 1.4, shape: 0 },
      mua: { n: 900, c: '#c8d8e4', size: 13, v: [-3.5, -26, 1], sway: 0, shape: 2 },
      'tan-lua': { n: 300, c: '#ff9a40', size: 6, v: [0.3, 1.4, 0.2], sway: 0.9, shape: 0 },
      suong: { n: 220, c: '#ffffff', size: 8, v: [0.4, 0.1, 0.2], sway: 0.8, shape: 0 },
    } as const;
    const k = kinds[this.look.air];
    const pos = new Float32Array(k.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: k.shape === 0 && this.def.theme !== 'dai' ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uTime: this.uTime, uFocus: this.uFocus, uAir: this.uAir, uC: { value: new THREE.Color(k.c) }, uV: { value: new THREE.Vector3(...k.v) }, uSize: { value: k.size }, uSway: { value: k.sway }, uShape: { value: k.shape } },
      vertexShader: `uniform float uTime, uSize, uSway; uniform vec3 uFocus, uV; varying float vA; varying float vR;
        void main(){ vec3 b = vec3(38.0, 17.0, 38.0); vec3 o = uFocus - b*0.5 + vec3(0.0, 5.0, 0.0);
          vec3 p = position * b + uV * uTime; p += uSway * vec3(sin(uTime*0.9 + position.x*40.0), 0.3*sin(uTime*1.3 + position.y*50.0), cos(uTime*0.7 + position.z*40.0));
          p = o + mod(p - o, b); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.6 + position.x*0.8) * 14.0 / max(1.0, -mv.z); vR = position.y*6.28 + uTime*(position.x+0.5);
          vA = smoothstep(19.0, 13.0, length(p.xz - uFocus.xz)) * smoothstep(1.0, 3.5, -mv.z); }`,
      fragmentShader: `uniform vec3 uC; uniform float uShape, uAir; varying float vA; varying float vR;
        void main(){ vec2 q = gl_PointCoord - 0.5; float a;
          if (uShape < 0.5) a = smoothstep(0.5, 0.0, length(q)) * 0.8;
          else if (uShape < 1.5) { float c = cos(vR), s = sin(vR); q = mat2(c,-s,s,c)*q; a = step(abs(q.x), 0.36) * step(abs(q.y) , 0.2*(1.0 - abs(q.x)*1.6)); }
          else a = step(abs(q.x + q.y*0.12), 0.022) * 0.4;
          gl_FragColor = vec4(uC, a * vA * uAir); if (gl_FragColor.a < 0.01) discard;
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    pts.renderOrder = 5;
    return pts;
  }

  private mistWall(): THREE.Mesh {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uTime: this.uTime, uK: { value: 0 }, uC: { value: new THREE.Color(this.def.theme === 'dai' ? '#8fa2b4' : '#e8eef2') } },
      vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime, uK; uniform vec3 uC; varying vec2 vUv; varying float vD; ${noiseGLSL}
        void main(){ float n = fbm(vec2(vUv.x*42.0 + uTime*0.35, vUv.y*2.6 - uTime*0.22));
          float a = smoothstep(1.0, 0.1, vUv.y + (n-0.5)*0.7) * (0.35 + n*0.75) * uK * 0.72 * (0.1 + 0.9*smoothstep(6.0, 11.0, vD)); gl_FragColor = vec4(uC, a); 
          #include <colorspace_fragment>
        }`,
    });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.4, 72, 1, true), m);
    w.renderOrder = 4;
    w.visible = false;
    return w;
  }
  setWall(c: { x: number; z: number; r: number } | null, dt: number, show: boolean) {
    const on = c && show;
    this.wallK = THREE.MathUtils.damp(this.wallK, on ? 1 : 0, 4, dt);
    this.wall.visible = this.wallK > 0.02;
    (this.wall.material as THREE.ShaderMaterial).uniforms['uK']!.value = this.wallK;
    if (c) {
      this.wall.position.set(c.x, this.geo.height(c) + 2.1, c.z);
      this.wall.scale.set(c.r + 0.35, 1, c.r + 0.35);
    }
  }

  // ---------- Dấu mốc ----------

  private addMarkers() {
    if (this.def.echo) {
      const n = this.geo.node(this.def.echo.node);
      const g = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: drumTexture(256, '#fff0c0', null), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      disc.position.y = 1.35;
      const ringM = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.7, depthWrite: false }));
      ringM.position.y = 0.09;
      const l = new THREE.PointLight(0xffdc90, 14, 9, 1.6);
      l.position.y = 1.6;
      g.add(disc, ringM, l);
      g.position.set(n.x, n.y, n.z);
      this.echo = g;
      this.beam = lightBeam(this.look.rim);
      this.beam.group.position.copy(g.position);
      this.group.add(g, this.beam.group);
    }
    if (this.def.checkpoint) {
      const n = this.geo.node(this.def.checkpoint);
      const g = new THREE.Group();
      const s = new Shape();
      // Giá treo chiêng.
      for (const x of [-0.95, 0.95]) s.add(cyl(0.09, 0.12, 2.5, 7), '#6b4426', [x, 1.25, 0]);
      s.add(box(2.4, 0.16, 0.16), '#6b4426', [0, 2.5, 0]);
      s.add(cyl(0.68, 0.68, 0.1, 22), '#b98a42', [0, 1.45, 0], [Math.PI / 2, 0, 0]).add(cyl(0.2, 0.26, 0.16, 12), '#d8a850', [0, 1.45, 0.06], [Math.PI / 2, 0, 0]);
      const stand = new THREE.Mesh(s.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
      stand.castShadow = true;
      const flame = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: drumTexture(256, '#ffcf7a', null), transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
      flame.position.y = 0.09;
      g.add(stand, flame);
      stand.position.set(-n.r + 1.6, 0, 0);
      stand.rotation.y = Math.PI / 2;
      g.position.set(n.x, n.y, n.z);
      this.cp = { group: g, flame, light: 0 };
      this.group.add(g);
    }
  }

  /** Hàng tên dưới dấu tay: mòn nhẵn, chỉ tên cuối còn "Tr"; ở Kết 2 thì sáng lại. */
  private namePlates(p: { x: number; z: number; yaw: number; s: number }) {
    const g = new THREE.Group();
    const sheet = (full: boolean) => {
      const c = document.createElement('canvas');
      c.width = 1536;
      c.height = 128;
      const k = c.getContext('2d')!;
      k.fillStyle = k.strokeStyle = '#ffffff';
      k.font = '700 84px Phudu, sans-serif';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.lineWidth = 7;
      k.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const x = 128 + i * 256;
        if (i === 5) k.fillText(full ? 'Trầm' : 'Tr', full ? x : x - 38, 68);
        else if (full && i === 0) k.fillText('Ngân', x, 68);
        else if (full) {
          // Kịch bản không nói tên bốn người ở giữa, nên khắc hoa văn vòng tròn tiếp tuyến của trống thay tên.
          for (let j = 0; j < 2 + i; j++) {
            const u = x + (j - (1 + i) / 2) * 44;
            for (const r of [15, 4]) {
              k.beginPath();
              k.arc(u, 66, r, 0, Math.PI * 2);
              k.stroke();
            }
            if (j) {
              k.beginPath();
              k.moveTo(u - 44, 51);
              k.lineTo(u, 81);
              k.stroke();
            }
          }
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const plane = (full: boolean, z: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5.76, 0.48), new THREE.MeshBasicMaterial({ map: sheet(full), transparent: true, depthWrite: false, color: full ? 0xffe6a8 : 0xc98a5a, opacity: full ? 0 : 0.85, fog: false }));
      m.position.set(0, 1.55, z);
      g.add(m);
      return m;
    };
    this.namesWorn = plane(false, 0.29).material;
    this.namesLit = plane(true, 0.3).material;
    g.position.set(p.x, this.groundY(p), p.z);
    g.rotation.y = p.yaw;
    g.scale.setScalar(p.s);
    return g;
  }

  onFx(name: string) {
    if (name === 'nha-tan') this.houseT = 0;
    if (name === 'ten-hien') this.nameTo = 1;
    if (['la-xanh', 'lua-am', 'song-ve'].includes(name)) this.healTo = 1;
  }
  /** Ải đã qua cảnh nhà sáng đèn thì không hiện lại. */
  hideHouse() {
    if (this.litHouse && this.houseT < 0) {
      this.litHouse.visible = false;
      if (this.lamps[0]) this.lamps[0].intensity = 0;
    }
  }

  update(dt: number, focus: THREE.Vector3, st: { echo: boolean; beam: number; saved: boolean; mark: Vec | null; quiet: boolean }) {
    this.uTime.value += dt;
    const t = this.uTime.value;
    if (this.namesLit && this.nameTo) {
      this.namesLit.opacity = Math.min(1, this.namesLit.opacity + dt * 0.6);
      this.namesWorn!.opacity = 0.85 * (1 - this.namesLit.opacity);
    }
    this.uFocus.value.copy(focus);
    this.uAir.value = THREE.MathUtils.damp(this.uAir.value, st.quiet ? 0.25 : 1, 2, dt);
    const d = this.look.sun[2];
    // Bám theo lưới texel để bóng không rung khi di chuyển.
    const snap = 48 / 1024;
    const fx = Math.round(focus.x / snap) * snap;
    const fz = Math.round(focus.z / snap) * snap;
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.position.set(fx + d[0] * 34, focus.y + d[1] * 34, fz + d[2] * 34);
    const sky = this.group.children[0]!;
    sky.position.copy(focus);
    if (this.echo) {
      this.echo.visible = st.echo;
      this.echo.children[0]!.rotation.y = t * 0.8;
      this.echo.children[0]!.position.y = 1.35 + Math.sin(t * 1.6) * 0.12;
    }
    if (this.beam) {
      const u = this.beam.uniforms;
      // Vào cảnh truyện hay nhặt xong thì tắt ngay, còn lại đổi độ rõ từ từ.
      u.uK.value = st.beam ? THREE.MathUtils.damp(u.uK.value, st.beam, 2.5, dt) : 0;
      u.uTime.value = t;
      this.beam.group.visible = u.uK.value > 0.01;
    }
    if (this.cp) {
      this.cp.light = THREE.MathUtils.damp(this.cp.light, st.saved ? 1 : 0, 3, dt);
      const m = this.cp.flame.material as THREE.MeshBasicMaterial;
      m.opacity = 0.22 + this.cp.light * 0.6 + 0.06 * Math.sin(t * 2.2);
      this.cp.flame.rotation.y = t * 0.15;
    }
    this.mark.visible = !!st.mark;
    if (st.mark) {
      this.mark.position.set(st.mark.x, this.geo.height(st.mark) + 0.06, st.mark.z);
      this.mark.rotation.y = t * 0.5;
      const k = 1 + 0.06 * Math.sin(t * 3);
      this.mark.scale.set(k, 1, k);
    }
    if (this.houseT >= 0 && this.litHouse) {
      this.houseT += dt;
      const k = Math.max(0, 1 - this.houseT / 1.1);
      this.litHouse.scale.set(1, k, 1);
      this.litHouse.visible = k > 0.01;
      if (this.lamps[0]) this.lamps[0].intensity = 30 * k;
    }
    this.healed = THREE.MathUtils.damp(this.healed, this.healTo, 1.2, dt);
    this.hemi.intensity = this.look.hemi[2] * (1 + this.healed * 0.35);
    if (this.def.theme === 'lang' && this.lamps[0]) this.lamps[0].intensity = 24 + Math.sin(t * 9) * 3 + Math.sin(t * 23) * 2;
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          (m as THREE.MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.sun.shadow.map?.dispose();
  }
}
