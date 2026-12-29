/** Động tác của Nấm Câm: một khối mềm, không có chân để bước nên nảy từng cái; chạm đất thì nén, bật lên thì giãn, mũ nấm tới sau. */
import { ENEMIES } from '../../src/core/data/balance.ts';
import { swing } from '../../src/render/leg.ts';
import { Actor, curve, pair, type Row, type Track } from './nhip.ts';
import { sin, type Puppet } from './rig.ts';

/** Một cái nảy dài bao lâu, và phần thời gian nằm trên đất. */
const HOP = 0.45;
const DUTY = 0.32;
const HIGH = 0.28;
/** Cao thấp của cả khối theo một cái nảy: chạm đất, nén, bật, bay, sắp chạm. */
const SQUASH: Track = [[-0.2, [1.03]], [0, [1.05]], [0.13, [0.74]], [0.32, [1.15]], [0.55, [1.02]], [0.8, [1.03]], [1, [1.05]], [1.13, [0.74]]];
/** Nén thì phình ngang cho thể tích gần như không đổi. */
const wide = (y: number) => 1 / Math.sqrt(y);
const size = (cols: ([number, number] | null | 0)[]): Row => cols.map((c) => (c ? [c[0], c[1], c[0]] : c));

export function namClips(p: Puppet) {
  const a = new Actor(p, { base: {}, legs: [], rate: 40, lead: { $root: 0.01, eo: -0.01, mu: -0.03, tayL: -0.02, tayR: -0.02 } });
  a.loop('idle', 2, (t) => ({
    '*root': [-0.012 * sin(t, 2), 0.028 * sin(t, 2), -0.012 * sin(t, 2)], eo: [0.02 * sin(t, 2, 0.1), 0.05 * sin(t), 0.035 * sin(t, 1, 0.1)], mu: [0.03 * sin(t, 2, 0), 0.04 * sin(t, 1, -0.1), 0.045 * sin(t, 1, -0.05)],
    tayL: [0, 0, 0.08 * sin(t, 2, 0.05)], tayR: [0, 0, -0.08 * sin(t, 2, 0)],
  }));
  // Nảy đi: lúc chạm đất thì đế đứng yên trên mặt đất trong khi con nấm vẫn được dời tới, nên đế phải lùi đúng bằng vận tốc.
  const v = ENEMIES['nam-cam'].speed;
  const [back, fly] = [(v * HOP * DUTY) / 2, -v * HOP * (1 - DUTY)];
  a.loop('run', HOP * 2, (t) => {
    // Vòng lặp mở đầu giữa lúc nén: từ đứng yên thì thụp xuống lấy đà rồi mới bật.
    const n = t * 2 + DUTY / 2;
    const u = n % 1;
    const side = Math.floor(n) % 2 ? -1 : 1;
    const w = u < DUTY ? 0 : (u - DUTY) / (1 - DUTY);
    const air = Math.sin(w * Math.PI);
    const y = curve(SQUASH, u)[0]!;
    return {
      $root: [0, HIGH * 4 * w * (1 - w), u < DUTY ? back - v * HOP * u : swing(w, -back, back, fly)], '*root': [wide(y) - 1, y - 1, wide(y) - 1],
      root: [0.14 * Math.sin(w * Math.PI * 2) * air, 0.1 * side * air, 0.13 * side * air], eo: [0.1 * Math.sin((u - 0.05) * Math.PI * 2), 0, 0.05 * sin(t, 1, 0)], mu: [0.12 * Math.sin((u - 0.2) * Math.PI * 2), 0, 0.06 * sin(t, 1, -0.12)],
      ...Object.fromEntries((['L', 'R'] as const).map((n) => [`tay${n}`, [0, 0, (n === 'L' ? 1 : -1) * (0.55 * Math.sin((u - 0.3) * Math.PI * 2) + 0.15)]])),
      ...Object.fromEntries((['L', 'R'] as const).map((n) => [`chan${n}`, [0.45 * air, 0, 0]])),
    };
  });

  // Nín thở: thụp xuống hít một hơi, rồi phồng lên ba nấc, mỗi nấc to hơn, run bần bật tới lúc nổ (0,75 của động tác).
  const T = [0, 0.1, 0.21, 0.29, 0.38, 0.46, 0.56, 0.63, 0.75, 1];
  a.act('attack', 1.4, T, {
    '*root': size([0, [1.14, 0.74], [1.27, 1.14], [1.21, 1.06], [1.46, 1.28], [1.38, 1.2], [1.63, 1.4], [1.55, 1.33], [1.8, 1.5], [1.8, 1.5]]),
    eo: [0, [0.16, 0, 0], [-0.1, 0, 0], [-0.04, 0, 0], [-0.12, 0, 0], [-0.05, 0, 0], [-0.13, 0, 0], [-0.06, 0, 0], [-0.12, 0, 0], [-0.12, 0, 0]],
    mu: [0, [0.18, 0, 0], [-0.12, 0, 0], [0.02, 0, 0.05], [-0.12, 0, 0], [0.02, 0, -0.05], [-0.12, 0, 0], [0.03, 0, 0], [-0.15, 0, 0], [-0.15, 0, 0]],
    ...pair('tay', [0, [0, 0, -0.5], [0, 0, 0.5], [0, 0, 0.25], [0, 0, 0.7], [0, 0, 0.45], [0, 0, 0.9], [0, 0, 0.65], [0, 0, 1.05], [0, 0, 1.05]]),
  }, {
    lag: 0.6,
    more: (t, q) => {
      const k = Math.min(1, t / 0.75) ** 2;
      const s = Math.sin(t * 1.4 * 34) * k;
      q['eo'] = [q['eo']![0], q['eo']![1], q['eo']![2] + 0.03 * s];
      const z = q['*root']!;
      q['*root'] = [z[0] * (1 + 0.015 * s), z[1] * (1 - 0.01 * s), z[2] * (1 + 0.015 * s)];
    },
  });
  // Trúng đòn: bẹp sang một bên rồi bật lại.
  a.act('hit', 0.3, [0, 0.3, 0.62, 1], {
    '*root': size([0, [1.14, 0.78], [0.95, 1.08], 0]), root: [0, [-0.1, 0, 0.1], null, 0], eo: [0, [-0.16, 0.1, 0.16], [0.05, 0, -0.06], 0], mu: [0, [-0.2, 0.1, 0.22], [0.08, 0, -0.1], 0], ...pair('tay', [0, [0, 0, 0.8], null, 0]),
  }, { lag: 0.6 });
  // Đội đất mọc lên: bẹp dí, vọt cao, dún xuống rồi đứng yên.
  a.act('spawn', 0.8, [0, 0.12, 0.42, 0.62, 0.82, 1], {
    '*root': size([[1.3, 0.5], [1.32, 0.48], [0.88, 1.24], [1.1, 0.86], [0.98, 1.04], 0]), eo: [[0.2, 0, 0], null, [-0.08, 0, 0], [0.06, 0, 0], null, 0], mu: [[0.25, 0, 0], null, [-0.15, 0, 0.1], [0.1, 0, -0.06], null, 0], ...pair('tay', [[0, 0, -0.6], null, [0, 0, 0.8], [0, 0, 0.1], null, 0]),
  }, { lag: 0.6 });
}
