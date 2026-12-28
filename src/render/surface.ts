import * as THREE from 'three';
import type { Tint } from './models.ts';

/**
 * Chất liệu cho các model đã nâng cấp (vật liệu tên `nc-...`): vân và độ gồ ghề sinh bằng công thức,
 * không cần ảnh. Phần khuếch tán giống Lambert nên đứng cạnh nhân vật khác vẫn cùng tông sáng.
 */
interface Surface {
  /** Độ gồ ghề (mét) và thân hàm `float h(vec2 p)`, `p` là mét trên bề mặt: ngang, dọc. */
  bump: number;
  h: string;
  /** Vân làm đậm nhạt màu bao nhiêu. */
  grain: number;
  shine: [color: number, power: number];
  rim: number;
  /** Ánh sáng xuyên qua, cho da và lá. */
  soft?: number;
  metal?: boolean;
  /** Vân to, còn thấy được từ xa. */
  wide?: boolean;
  /** Vải bị xương kéo xiên: hướng mặt nội suy lệch hẳn mặt thật thì lấy theo mặt thật. */
  cloth?: boolean;
  /** Bìa động theo thời gian: lửa liếm, sương trôi. */
  live?: 'lua' | 'suong';
}
const SURFACES: Record<string, Surface> = {
  vai: { cloth: true, bump: 0.0032, grain: 0.13, shine: [0x0c0f14, 8], rim: 0.3, h: 'float w = noise(p * 7.0) * 0.6; float r = noise(vec2(p.x * 9.0 + p.y * 7.0 + w, p.y * 14.0 - p.x * 5.0)); return 0.5 - 1.6 * r * r + 0.2 * fbm(p * 40.0);' },
  da: { bump: 0.0003, grain: 0.05, shine: [0x2a1a12, 22], rim: 0.34, soft: 0.24, h: 'return fbm(p * 70.0);' },
  toc: { bump: 0.0012, grain: 0.22, shine: [0x3a2c26, 34], rim: 0.26, h: 'return noise(vec2(p.x * 330.0, p.y * 9.0)) * 0.7 + noise(vec2(p.x * 120.0, p.y * 5.0)) * 0.5;' },
  'da-thuoc': { bump: 0.0014, grain: 0.3, shine: [0x33251a, 18], rim: 0.34, h: 'return fbm(p * 62.0) * 0.8 - 0.5 * smoothstep(0.42, 0.5, abs(noise(p * 28.0)));' },
  dong: { bump: 0.0009, grain: 0.22, shine: [0xffd890, 46], rim: 0.5, metal: true, h: 'return fbm(p * 90.0);' },
  go: { bump: 0.0012, grain: 0.42, shine: [0x1a130c, 12], rim: 0.3, h: 'return noise(vec2(p.x * 190.0, p.y * 7.0)) * 0.8 + noise(vec2(p.x * 60.0, p.y * 3.0)) * 0.5;' },
  'vo-cay': { wide: true, bump: 0.034, grain: 0.6, shine: [0x0d0b08, 8], rim: 0.34, h: 'float w = noise(p * vec2(1.6, 0.7)) * 0.5; float a = abs(noise(vec2(p.x * 7.0 + w * 3.0, p.y * 1.5))); float b = abs(noise(vec2(p.x * 17.0 + 3.0, p.y * 4.2 + w))); return smoothstep(0.0, 0.4, a) * 0.75 + smoothstep(0.0, 0.35, b) * 0.32 - 0.6;' },
  reu: { wide: true, bump: 0.02, grain: 0.55, shine: [0x0a0f06, 6], rim: 0.5, soft: 0.1, h: 'return fbm(p * 9.0) + 0.5 * noise(p * 30.0);' },
  la: { bump: 0.0, grain: 0.18, shine: [0x141c0c, 10], rim: 0.42, soft: 0.22, h: 'return fbm(p * 5.0);' },
  voan: { cloth: true, bump: 0.0022, grain: 0.07, shine: [0x10141a, 10], rim: 0.5, soft: 0.1, h: 'return noise(vec2(p.x * 16.0 + noise(p * 3.0), p.y * 3.0)) * 0.7 + 0.25 * fbm(p * 34.0);' },
  long: { wide: true, bump: 0.003, grain: 0.3, shine: [0x1c1612, 14], rim: 0.55, soft: 0.16, h: 'float w = noise(p * 9.0) * 0.4; return noise(vec2(p.x * 95.0 + w * 4.0, p.y * 13.0)) * 0.7 + noise(vec2(p.x * 40.0, p.y * 7.0 + w)) * 0.5;' },
  lua: { bump: 0, grain: 0, shine: [0x000000, 1], rim: 0, live: 'lua', h: 'return 0.0;' },
  suong: { bump: 0, grain: 0, shine: [0x000000, 1], rim: 0.35, live: 'suong', h: 'return 0.0;' },
  'da-tang': { wide: true, bump: 0.02, grain: 0.42, shine: [0x1c2226, 16], rim: 0.42, h: 'float a = fbm(p * 5.0); float b = abs(noise(p * 3.1 + a)); return a * 0.7 + smoothstep(0.0, 0.16, b) * 0.5 - 0.4 + 0.25 * noise(p * 26.0);' },
  'dat-nung': { wide: true, bump: 0.006, grain: 0.3, shine: [0x160d08, 9], rim: 0.38, h: 'float a = fbm(p * 14.0); float b = abs(noise(p * 5.5 + a * 0.5)); return a * 0.6 + smoothstep(0.0, 0.09, b) * 0.5 - 0.4;' },
  'vo-so': { wide: true, bump: 0.002, grain: 0.16, shine: [0x8a8a94, 40], rim: 0.6, soft: 0.14, h: 'return sin(p.y * 90.0 + noise(p * 9.0) * 3.0) * 0.5 + 0.5 * fbm(p * 12.0);' },
  rom: { wide: true, bump: 0.005, grain: 0.5, shine: [0x221a0c, 14], rim: 0.35, h: 'float w = noise(p * 6.0); return noise(vec2(p.x * 120.0 + w * 2.0, p.y * 6.0)) * 0.8 + noise(vec2(p.x * 45.0 - w * 1.2, p.y * 4.0)) * 0.6;' },
  nam: { bump: 0.004, grain: 0.14, shine: [0x3a3038, 26], rim: 0.5, soft: 0.3, h: 'return fbm(p * 16.0);' },
};
// Mảnh đồng còn lành, và khe nứt lộ ra khi giáp vỡ.
SURFACES['lanh'] = SURFACES['dong']!;
SURFACES['nut'] = SURFACES['dong']!;

const HEAD = /* glsl */ `
uniform float uFlash; uniform vec3 uRim; uniform float uGhost; uniform float uTime;
varying vec2 vSkin;
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.13 + 3.7) * 0.3 + noise(p * 4.4 + 9.1) * 0.15; }
`;

/** Uốn đỉnh cho model không xương: cánh chim vỗ, thân cá uốn. */
export const BEND = {
  head: 'uniform float uFlap; uniform vec3 uWave;',
  body: `
    transformed.y += uFlap * pow(max(0.0, abs(position.x) - 0.06), 1.15);
    transformed.x += uWave.x * sin(uWave.y + position.z * uWave.z) * smoothstep(1.5, -6.0, position.z);`,
};
/** Sương phập phồng theo nhiều nhịp lệch nhau, dưới thấp thì trôi mạnh hơn. */
const DRIFT = `
  vec3 q = position;
  float low = smoothstep(7.0, 0.0, q.y);
  transformed += normal * (0.13 * sin(q.y * 1.7 - uTime * 1.5 + q.x * 1.1) + 0.09 * sin(q.x * 2.3 + q.z * 2.9 + uTime * 1.1)) * (0.5 + 0.8 * low);
  transformed.x += 0.16 * low * sin(uTime * 0.8 + q.y * 0.9);
  transformed.z += 0.12 * low * cos(uTime * 0.65 + q.y * 1.1);`;

export const isSurface = (name: string) => name.startsWith('nc-');

export function surface(src: THREE.MeshStandardMaterial, tint: Tint, bend = false): THREE.Material {
  const kind = src.name.slice(3);
  const S = SURFACES[kind];
  if (!S) throw new Error(`Không có chất liệu "${src.name}"`);
  const m = new THREE.MeshPhongMaterial({ color: src.color, vertexColors: true, side: src.side, specular: S.shine[0], shininess: S.shine[1] });
  m.name = src.name;
  if (S.live === 'suong') {
    m.transparent = true;
    m.depthWrite = false;
    m.userData['clear'] = true;
  }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tint);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vSkin; uniform float uTime; ${bend ? BEND.head : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvSkin = uv;${S.live === 'suong' ? DRIFT : bend ? BEND.body : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}\nfloat relief(vec2 p) { ${S.h} }`)
      // Kênh alpha của màu đỉnh chở phần tự sáng.
      .replace('#include <color_fragment>', `
        float glow = 1.0 - vColor.a;
        ${S.live === 'lua' ? `
        // vSkin.y chạy từ 1 ở gốc tới 0 ở ngọn; lửa liếm dần về phía ngọn.
        float lick = fbm(vec2(vSkin.x * 7.0, vSkin.y * 5.0 + uTime * 1.9)) + 0.5 * noise(vec2(vSkin.x * 17.0, vSkin.y * 9.0 + uTime * 3.1));
        if (vSkin.y * 1.9 + lick * 0.75 < 0.32) discard;` : ''}
        diffuseColor.rgb *= vColor.rgb;
        float hgt = relief(vSkin);
        // Ở xa thì vân nhỏ hơn một điểm ảnh, tắt dần để không lấm tấm.
        float px = max(length(dFdx(vSkin)), length(dFdy(vSkin)));
        float near = 1.0 - smoothstep(${S.wide ? '0.03, 0.12' : '0.004, 0.016'}, px);
        diffuseColor.rgb *= 1.0 + hgt * ${S.grain.toFixed(3)} * near;`)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        ${S.cloth ? `
        // Lúc bước hay ngồi, hai chân kéo váy xoay ngang mà pháp tuyến của xương không xoay theo, cả mảng bị coi là viền sáng.
        vec3 face = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition)));
        normal = normalize(mix(normal, face, smoothstep(0.12, 0.5, 1.0 - dot(normal, face))));` : ''}
        // Viền sáng tính theo mặt trơn, để rãnh nhỏ không thành vạch trắng.
        vec3 plain = normal;
        {
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
          float det = dot(dx, r1);
          // Độ dốc đo bằng bước cố định trên bề mặt, để mép nhìn xiên không ra vạch răng cưa.
          float e = max(px * 0.7, 0.0008);
          vec2 slope = vec2(relief(vSkin + vec2(e, 0.0)) - hgt, relief(vSkin + vec2(0.0, e)) - hgt) / e;
          float hx = dot(slope, dFdx(vSkin)), hy = dot(slope, dFdy(vSkin));
          vec3 g = sign(det) * (hx * r1 + hy * r2) * ${S.bump.toFixed(5)} * near;
          normal = normalize(abs(det) * normal - g + normal * 1e-9);
        }`)
      .replace('#include <opaque_fragment>', `
        vec3 eye = normalize(vViewPosition);
        float edge = 1.0 - min(1.0, abs(dot(plain, eye)));
        float rim = pow(edge, 2.6);
        ${S.metal ? `
        // Đồng: phản chiếu trời sáng ở trên, đất tối ở dưới, có một vệt sáng ngang.
        vec3 ref = reflect(-eye, normal);
        float sky = smoothstep(-0.35, 0.75, ref.y);
        float band = exp(-pow((ref.y - 0.28) * 5.0, 2.0));
        outgoingLight = outgoingLight * 0.72 + diffuseColor.rgb * (sky * 0.75 + band * 0.7);` : ''}
        ${S.soft ? `outgoingLight += diffuseColor.rgb * vec3(1.0, 0.62, 0.45) * pow(edge, 1.4) * ${S.soft.toFixed(2)};` : ''}
        ${S.live === 'lua' ? 'outgoingLight = vColor.rgb * (1.02 + 0.42 * lick) + vec3(0.25, 0.4, 0.3) * smoothstep(0.35, 0.9, lick); glow = 0.0;' : ''}
        // Viền sáng mạnh hơn ở mặt hướng lên, như trời hắt từ sau lưng.
        outgoingLight += uRim * rim * ${S.rim.toFixed(2)} * (0.55 + 0.45 * plain.y);
        ${S.live === 'suong' ? '' : 'outgoingLight = mix(outgoingLight, vColor.rgb * 1.15, glow);'}
        outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uFlash);
        outgoingLight = mix(outgoingLight, vec3(0.62, 0.9, 0.95) * (0.55 + pow(edge, 3.0) * 1.5), uGhost);
        diffuseColor.a = opacity * mix(1.0, 0.68 + rim * 0.3, uGhost);
        ${S.live === 'suong' ? `
        // Kênh alpha của đỉnh là độ đặc; mép khối tan dần, vân sương trôi lên.
        float fog = fbm(vec2(vSkin.x * 0.9 + 0.25 * sin(uTime * 0.3), vSkin.y * 0.55 - uTime * 0.22)) + 0.5 * fbm(vSkin * 1.7 + vec2(uTime * 0.12, -uTime * 0.35));
        outgoingLight = mix(outgoingLight, vColor.rgb * (0.95 + 0.35 * fog), 0.55);
        diffuseColor.a *= smoothstep(0.0, 0.5, abs(dot(plain, eye))) * clamp(vColor.a * (1.2 + 0.9 * fog * (1.0 - 0.6 * vColor.a)), 0.0, 1.0);` : ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${src.name}${bend ? '+' : ''}`;
  return m;
}
