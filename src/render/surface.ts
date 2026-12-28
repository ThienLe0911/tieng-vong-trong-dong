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
}
const SURFACES: Record<string, Surface> = {
  vai: { bump: 0.0032, grain: 0.13, shine: [0x0c0f14, 8], rim: 0.3, h: 'float w = noise(p * 7.0) * 0.6; float r = noise(vec2(p.x * 9.0 + p.y * 7.0 + w, p.y * 14.0 - p.x * 5.0)); return 0.5 - 1.6 * r * r + 0.2 * fbm(p * 40.0);' },
  da: { bump: 0.0003, grain: 0.05, shine: [0x2a1a12, 22], rim: 0.34, soft: 0.24, h: 'return fbm(p * 70.0);' },
  toc: { bump: 0.0012, grain: 0.22, shine: [0x3a2c26, 34], rim: 0.26, h: 'return noise(vec2(p.x * 330.0, p.y * 9.0)) * 0.7 + noise(vec2(p.x * 120.0, p.y * 5.0)) * 0.5;' },
  'da-thuoc': { bump: 0.0014, grain: 0.3, shine: [0x33251a, 18], rim: 0.34, h: 'return fbm(p * 62.0) * 0.8 - 0.5 * smoothstep(0.42, 0.5, abs(noise(p * 28.0)));' },
  dong: { bump: 0.0009, grain: 0.22, shine: [0xffd890, 46], rim: 0.5, metal: true, h: 'return fbm(p * 90.0);' },
  go: { bump: 0.0012, grain: 0.42, shine: [0x1a130c, 12], rim: 0.3, h: 'return noise(vec2(p.x * 190.0, p.y * 7.0)) * 0.8 + noise(vec2(p.x * 60.0, p.y * 3.0)) * 0.5;' },
  'vo-cay': { bump: 0.034, grain: 0.6, shine: [0x0d0b08, 8], rim: 0.34, h: 'float w = noise(p * vec2(1.6, 0.7)) * 0.5; float a = abs(noise(vec2(p.x * 7.0 + w * 3.0, p.y * 1.5))); float b = abs(noise(vec2(p.x * 17.0 + 3.0, p.y * 4.2 + w))); return smoothstep(0.0, 0.4, a) * 0.75 + smoothstep(0.0, 0.35, b) * 0.32 - 0.6;' },
  reu: { bump: 0.02, grain: 0.55, shine: [0x0a0f06, 6], rim: 0.5, soft: 0.1, h: 'return fbm(p * 9.0) + 0.5 * noise(p * 30.0);' },
  la: { bump: 0.0, grain: 0.18, shine: [0x141c0c, 10], rim: 0.42, soft: 0.22, h: 'return fbm(p * 5.0);' },
};

const HEAD = /* glsl */ `
uniform float uFlash; uniform vec3 uRim; uniform float uGhost;
varying vec2 vSkin;
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.13 + 3.7) * 0.3 + noise(p * 4.4 + 9.1) * 0.15; }
`;

export const isSurface = (name: string) => name.startsWith('nc-');

export function surface(src: THREE.MeshStandardMaterial, tint: Tint): THREE.Material {
  const kind = src.name.slice(3);
  const S = SURFACES[kind];
  if (!S) throw new Error(`Không có chất liệu "${src.name}"`);
  const m = new THREE.MeshPhongMaterial({ color: src.color, vertexColors: true, side: src.side, specular: S.shine[0], shininess: S.shine[1] });
  m.name = src.name;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tint);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}\nfloat relief(vec2 p) { ${S.h} }`)
      // Kênh alpha của màu đỉnh chở phần tự sáng.
      .replace('#include <color_fragment>', `
        float glow = 1.0 - vColor.a;
        diffuseColor.rgb *= vColor.rgb;
        float hgt = relief(vSkin);
        // Ở xa thì vân nhỏ hơn một điểm ảnh, tắt dần để không lấm tấm.
        float px = max(length(dFdx(vSkin)), length(dFdy(vSkin)));
        float near = 1.0 - smoothstep(${kind === 'vo-cay' || kind === 'reu' ? '0.03, 0.12' : '0.004, 0.016'}, px);
        diffuseColor.rgb *= 1.0 + hgt * ${S.grain.toFixed(3)} * near;`)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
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
        float edge = 1.0 - saturate(dot(plain, eye));
        float rim = pow(edge, 2.6);
        ${S.metal ? `
        // Đồng: phản chiếu trời sáng ở trên, đất tối ở dưới, có một vệt sáng ngang.
        vec3 ref = reflect(-eye, normal);
        float sky = smoothstep(-0.35, 0.75, ref.y);
        float band = exp(-pow((ref.y - 0.28) * 5.0, 2.0));
        outgoingLight = outgoingLight * 0.72 + diffuseColor.rgb * (sky * 0.75 + band * 0.7);` : ''}
        ${S.soft ? `outgoingLight += diffuseColor.rgb * vec3(1.0, 0.62, 0.45) * pow(edge, 1.4) * ${S.soft.toFixed(2)};` : ''}
        // Viền sáng mạnh hơn ở mặt hướng lên, như trời hắt từ sau lưng.
        outgoingLight += uRim * rim * ${S.rim.toFixed(2)} * (0.55 + 0.45 * plain.y);
        outgoingLight = mix(outgoingLight, vColor.rgb * 1.15, glow);
        outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uFlash);
        outgoingLight = mix(outgoingLight, vec3(0.62, 0.9, 0.95) * (0.55 + pow(edge, 3.0) * 1.5), uGhost);
        diffuseColor.a = opacity * mix(1.0, 0.68 + rim * 0.3, uGhost);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => src.name;
  return m;
}
