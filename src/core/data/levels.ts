import { LevelGeo, type Blocker, type LevelDef, type Link, type Node, type Prop, type Theme, type Zone } from '../level.ts';
import { Rng, clamp, dist } from '../math.ts';
import type { BossId } from './balance.ts';

type N = [x: number, z: number, r: number, y?: number];

interface Base {
  id: number;
  theme: Theme;
  name: string;
  nodes: Record<string, N>;
  links: [string, string, number][];
  spawnYaw?: number;
  zones?: Zone[];
  echo?: { node: string; letter: string };
  boss?: { node: string; id: BossId };
}

interface Sow {
  kind: string;
  /** Khoảng cách tới mép vùng đi được. */
  near: number;
  far: number;
  /** Khoảng cách tối thiểu giữa hai vật cùng loại. */
  gap: number;
  s: [number, number];
  /** Bán kính và chiều cao ở tỉ lệ 1, bỏ trống nếu không cản. */
  r?: number;
  h?: number;
}

interface Placed {
  kind: string;
  x: number;
  z: number;
  s?: number;
  yaw?: number;
  y?: number;
  /** Các khối trụ cản, toạ độ tương đối theo hướng của vật. */
  block?: { dx?: number; dz?: number; r: number; y0?: number; y1: number; solid?: boolean }[];
}

function build(base: Base, sows: Sow[], placed: Placed[]): LevelDef {
  const nodes: Record<string, Node> = {};
  for (const [k, [x, z, r, y]] of Object.entries(base.nodes)) nodes[k] = { x, z, r, y: y ?? 0 };
  const links: Link[] = base.links.map(([a, b, w]) => ({ a, b, w }));
  const props: Prop[] = [];
  const blockers: Blocker[] = [];
  const def: LevelDef = {
    id: base.id,
    theme: base.theme,
    name: base.name,
    nodes,
    links,
    spawn: { node: 'start', yaw: base.spawnYaw ?? Math.PI },
    zones: base.zones ?? [],
    blockers,
    props,
  };
  if (base.echo) def.echo = base.echo;
  if (base.boss) def.boss = base.boss;
  if (nodes['cp']) def.checkpoint = 'cp';

  const geo = new LevelGeo(def);
  const rng = new Rng(1000 + base.id * 77);
  const taken: { x: number; z: number; r: number }[] = [];

  for (const p of placed) {
    const s = p.s ?? 1;
    const yaw = p.yaw ?? 0;
    const ground = geo.height(p);
    props.push({ kind: p.kind, x: p.x, z: p.z, s, yaw, y: p.y ?? ground, v: rng.next() });
    for (const b of p.block ?? []) {
      const dx = (b.dx ?? 0) * s;
      const dz = (b.dz ?? 0) * s;
      const c = {
        x: p.x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
        z: p.z - dx * Math.sin(yaw) + dz * Math.cos(yaw),
        r: b.r * s,
        y0: (p.y ?? ground) + (b.y0 ?? -1) * s,
        y1: (p.y ?? ground) + b.y1 * s,
        solid: b.solid ?? true,
      };
      blockers.push(c);
      taken.push({ x: c.x, z: c.z, r: c.r + 0.8 });
    }
  }

  const xs = Object.values(nodes);
  const minX = Math.min(...xs.map((n) => n.x - n.r)) - 26;
  const maxX = Math.max(...xs.map((n) => n.x + n.r)) + 26;
  const minZ = Math.min(...xs.map((n) => n.z - n.r)) - 26;
  const maxZ = Math.max(...xs.map((n) => n.z + n.r)) + 26;
  const area = (maxX - minX) * (maxZ - minZ);
  for (const w of sows) {
    const same: { x: number; z: number }[] = [];
    const tries = Math.round((area / (w.gap * w.gap)) * 2.2);
    for (let i = 0; i < tries; i++) {
      const p = { x: rng.range(minX, maxX), z: rng.range(minZ, maxZ) };
      const s = rng.range(w.s[0], w.s[1]);
      const yaw = rng.range(0, Math.PI * 2);
      const v = rng.next();
      const r = (w.r ?? 0) * s;
      const e = geo.edge(p);
      if (e < w.near + r || e > w.far) continue;
      if (same.some((q) => dist(p, q) < w.gap)) continue;
      if (w.r && taken.some((q) => dist(p, q) < q.r + r)) continue;
      same.push(p);
      const y = geo.height(p);
      props.push({ kind: w.kind, x: p.x, z: p.z, s, yaw, y, v });
      if (w.r) {
        blockers.push({ x: p.x, z: p.z, r, y0: y - 2, y1: y + (w.h ?? 2) * s, solid: true });
        taken.push({ x: p.x, z: p.z, r });
      }
    }
  }
  return def;
}

const LANG = build(
  {
    id: 0,
    theme: 'lang',
    name: 'Làng Đồng Vọng',
    nodes: { start: [0, 0, 15], dai: [0, -25, 6.5, 1.4] },
    links: [['start', 'dai', 3]],
  },
  [
    { kind: 'tre', near: 7, far: 26, gap: 4.2, s: [0.8, 1.3], r: 0.7, h: 9 },
    { kind: 'co', near: 0.6, far: 20, gap: 2.2, s: [0.7, 1.4] },
  ],
  [
    { kind: 'lo-duc', x: -10.5, z: -3, yaw: 1.2, block: [{ r: 2.1, y1: 3.4 }] },
    { kind: 'nha', x: -14, z: 12, yaw: 2.3, block: [{ r: 3.6, y1: 5 }] },
    { kind: 'nha', x: 15.5, z: 10, yaw: -2.2, block: [{ r: 3.6, y1: 5 }] },
    { kind: 'nha', x: 19, z: -6, yaw: -1.5, s: 1.1, block: [{ r: 3.6, y1: 5 }] },
    { kind: 'nha', x: -17.5, z: -14, yaw: 0.9, block: [{ r: 3.6, y1: 5 }] },
    { kind: 'nha', x: 2, z: 20, yaw: 3.1, s: 1.05, block: [{ r: 3.6, y1: 5 }] },
    { kind: 'dai-trong', x: 0, z: -25, y: 0 },
    { kind: 'den-long', x: -5, z: -13.5 },
    { kind: 'den-long', x: 5, z: -13.5 },
    { kind: 'den-long', x: 12, z: 3 },
    { kind: 'chum', x: -9.5, z: 2.4, block: [{ r: 0.6, y1: 1.1 }] },
    { kind: 'chum', x: -11.4, z: 3.2, s: 1.2, block: [{ r: 0.6, y1: 1.1 }] },
  ],
);

const RUNG = build(
  {
    id: 1,
    theme: 'rung',
    name: 'Rừng Chiên Đàn',
    nodes: {
      start: [0, 0, 7],
      a: [0, -28, 11.5],
      b: [23, -55, 12.5],
      c: [-4, -84, 12.5],
      cp: [-4, -108, 5.5],
      boss: [-4, -136, 17],
      echo: [51, -57, 4.5],
    },
    links: [
      ['start', 'a', 2.6],
      ['a', 'b', 2.6],
      ['b', 'c', 2.6],
      ['c', 'cp', 2.4],
      ['cp', 'boss', 2.4],
      ['b', 'echo', 1.7],
    ],
    zones: [
      { node: 'a', groups: [['ma-re', 'ma-re'], ['ma-re', 'ma-re']] },
      { node: 'b', groups: [['nam-cam', 'ma-re', 'nam-cam'], ['nam-cam', 'nam-cam', 'ma-re', 'ma-re']] },
      { node: 'c', groups: [['ma-re', 'ma-re', 'ma-re'], ['nam-cam', 'nam-cam', 'nam-cam', 'ma-re', 'ma-re'], ['ma-re', 'ma-re', 'ma-re', 'ma-re']] },
    ],
    echo: { node: 'echo', letter: 'N' },
    boss: { node: 'boss', id: 'moc-tinh' },
  },
  [
    { kind: 'cay', near: 1.2, far: 26, gap: 5.6, s: [0.8, 1.5], r: 1.15, h: 13 },
    { kind: 'da', near: 0.5, far: 14, gap: 5, s: [0.6, 1.3], r: 0.9, h: 1.1 },
    { kind: 'nam-sang', near: 0.2, far: 8, gap: 2.6, s: [0.6, 1.6] },
    { kind: 'duong-xi', near: 0.2, far: 12, gap: 1.9, s: [0.7, 1.5] },
  ],
  [
    { kind: 'thac', x: 40.5, z: -56.2, yaw: 1.5 },
    { kind: 'cay', x: 20, z: -52, s: 0.95, block: [{ r: 1.15, y1: 13 }] },
    { kind: 'cay', x: -8.5, z: -87, s: 0.85, block: [{ r: 1.15, y1: 13 }] },
    { kind: 'da', x: 4.5, z: -31, s: 1.2, block: [{ r: 0.9, y1: 1.1 }] },
    { kind: 'goc-cay-rong', x: 55, z: -57.3, yaw: -1.55, block: [{ r: 2.4, dz: -1.4, y1: 9 }] },
  ],
);

const DAM = build(
  {
    id: 2,
    theme: 'dam',
    name: 'Đầm Xác Cáo',
    nodes: {
      start: [0, 0, 7],
      a: [0, -27, 11.5],
      b: [-25, -53, 12.5],
      c: [-1, -83, 12.5],
      cp: [16, -103, 5.5],
      boss: [16, -131, 17],
      echo: [-29, -88, 4.4],
    },
    links: [
      ['start', 'a', 2.6],
      ['a', 'b', 2.6],
      ['b', 'c', 2.6],
      ['c', 'cp', 2.4],
      ['cp', 'boss', 2.4],
      ['c', 'echo', 1.7],
    ],
    zones: [
      { node: 'a', groups: [['bong-cao', 'bong-cao'], ['bong-cao', 'bong-cao', 'bong-cao'], ['bong-cao', 'bong-cao', 'bong-cao']] },
      { node: 'b', groups: [['bong-cao', 'bong-cao', 'bong-cao'], ['bong-cao', 'bong-cao', 'bong-cao', 'bong-cao']] },
      { node: 'c', groups: [['bong-cao', 'bong-cao', 'bong-cao', 'bong-cao'], ['bong-cao', 'bong-cao', 'bong-cao', 'bong-cao', 'bong-cao'], ['bong-cao', 'bong-cao', 'bong-cao', 'bong-cao', 'bong-cao']] },
    ],
    echo: { node: 'echo', letter: 'G' },
    boss: { node: 'boss', id: 'ho-tinh' },
  },
  [
    { kind: 'coc', near: 0.5, far: 10, gap: 4.5, s: [0.7, 1.4], r: 0.22, h: 2.4 },
    { kind: 'lau', near: 0.4, far: 18, gap: 1.8, s: [0.7, 1.5] },
    { kind: 'sen', near: 0.2, far: 14, gap: 2.4, s: [0.7, 1.4] },
    { kind: 'den-xanh', near: 0.6, far: 14, gap: 7, s: [0.8, 1.3] },
    { kind: 'cay-kho', near: 6, far: 26, gap: 9, s: [0.8, 1.5], r: 0.6, h: 7 },
  ],
  [
    // Căn nhà sáng đèn ở cảnh mở, tan đi sau cảnh.
    { kind: 'nha-sang', x: 0, z: -34.5, yaw: 0 },
    { kind: 'nha-san', x: 15.5, z: -38, yaw: -0.8, block: [{ r: 3.3, y0: 2.6, y1: 7, solid: false }, { r: 2.2, y1: 2.6 }] },
    { kind: 'nha-san', x: -42, z: -45, yaw: 1.2, block: [{ r: 3.3, y0: 2.6, y1: 7, solid: false }, { r: 2.2, y1: 2.6 }] },
    // Nhà sàn thứ ba: gầm nhà là chỗ giấu Tiếng Vọng.
    { kind: 'nha-san', x: -30, z: -88, yaw: 1.4, s: 1.25, block: [{ r: 3.4, y0: 2.6, y1: 7, solid: false }] },
    { kind: 'coc', x: 5, z: -24, s: 1.2, block: [{ r: 0.3, y1: 2.6 }] },
    { kind: 'coc', x: -29, z: -57, s: 1.3, block: [{ r: 0.3, y1: 2.6 }] },
  ],
);

const GHENH = build(
  {
    id: 3,
    theme: 'ghenh',
    name: 'Ghềnh Ngư Tinh',
    nodes: {
      start: [0, 0, 7],
      a: [-6, -27, 11.5],
      b: [19, -52, 12.5],
      c: [2, -83, 12.5],
      cp: [2, -107, 5.5],
      boss: [2, -134, 15],
      echo: [47, -48, 4.2],
    },
    links: [
      ['start', 'a', 2.6],
      ['a', 'b', 2.6],
      ['b', 'c', 2.6],
      ['c', 'cp', 2.4],
      ['cp', 'boss', 2.4],
      ['b', 'echo', 1.8],
    ],
    zones: [
      { node: 'a', groups: [['linh-vo-oc'], ['linh-vo-oc', 'linh-vo-oc']] },
      { node: 'b', groups: [['linh-vo-oc', 'linh-vo-oc'], ['linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc']] },
      { node: 'c', groups: [['linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc'], ['linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc'], ['linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc', 'linh-vo-oc']] },
    ],
    echo: { node: 'echo', letter: 'Â' },
    boss: { node: 'boss', id: 'ngu-tinh' },
  },
  [
    { kind: 'da-den', near: 0.9, far: 22, gap: 6.5, s: [0.7, 1.5], r: 1.4, h: 4.6 },
    { kind: 'da', near: 0.4, far: 10, gap: 3.4, s: [0.6, 1.4], r: 0.9, h: 1.1 },
    { kind: 'cot-buom', near: 7, far: 24, gap: 17, s: [0.8, 1.2], r: 0.4, h: 8 },
  ],
  [
    { kind: 'xac-thuyen', x: 48, z: -47.8, yaw: -1.42, block: [{ dx: -3.9, dz: 1, r: 1.1, y1: 3.4 }, { dx: 3.9, dz: 1, r: 1.1, y1: 3.4 }, { dx: -3.7, dz: -2, r: 1.1, y1: 3.4 }, { dx: 3.7, dz: -2, r: 1.1, y1: 3.4 }, { dx: 0, dz: -5.6, r: 1.6, y1: 3.8 }] },
    { kind: 'xac-thuyen', x: -26, z: -52, yaw: 0.7, s: 1.2, block: [{ r: 4.4, y1: 3.4 }] },
    { kind: 'da-den', x: 22, z: -55, s: 0.7, block: [{ r: 1.4, y1: 4.6 }] },
    { kind: 'da-den', x: -2.5, z: -80, s: 0.65, block: [{ r: 1.4, y1: 4.6 }] },
  ],
);

const LO = build(
  {
    id: 4,
    theme: 'lo',
    name: 'Lò Đúc Cổ',
    nodes: {
      start: [0, 0, 7],
      a: [0, -28, 11.5],
      b: [-23, -54, 12.5],
      c: [4, -78, 12.5],
      cp: [4, -102, 5.5],
      boss: [4, -130, 17],
      echo: [33, -74, 4.4],
    },
    links: [
      ['start', 'a', 2.6],
      ['a', 'b', 2.6],
      ['b', 'c', 2.6],
      ['c', 'cp', 2.4],
      ['cp', 'boss', 2.4],
      ['c', 'echo', 4.4],
    ],
    zones: [
      { node: 'a', groups: [['tuong-dat'], ['tuong-dat', 'tuong-dat']] },
      { node: 'b', groups: [['tuong-dat', 'tuong-dat'], ['tuong-dat', 'tuong-dat']] },
      { node: 'c', groups: [['tuong-dat', 'tuong-dat'], ['tuong-dat', 'tuong-dat', 'tuong-dat'], ['tuong-dat', 'tuong-dat', 'tuong-dat']] },
    ],
    echo: { node: 'echo', letter: 'N' },
    boss: { node: 'boss', id: 'cu-tram' },
  },
  [
    { kind: 'chong-trong', near: 0.5, far: 9, gap: 3.6, s: [0.85, 1.35], r: 1.25, h: 5 },
    { kind: 'cot-da', near: 9, far: 24, gap: 7, s: [0.9, 1.7], r: 2.2, h: 14 },
    { kind: 'manh-dong', near: 0.2, far: 6, gap: 2.8, s: [0.6, 1.3] },
  ],
  [
    { kind: 'vach-dau-tay', x: 8.4, z: -2, yaw: -1.57, block: [{ dx: -2, r: 0.7, y1: 4 }, { r: 0.7, y1: 4 }, { dx: 2, r: 0.7, y1: 4 }] },
    // Chiếc trống hỏng lớn nhất che lối vào chỗ giấu Tiếng Vọng.
    { kind: 'trong-lon', x: 23, z: -75.3, yaw: 1.4, block: [{ r: 2.3, y1: 4.6 }] },
    { kind: 'lo-lon', x: 4, z: -151, yaw: 0, block: [{ r: 4.2, y1: 10 }] },
    { kind: 'chong-trong', x: -20, z: -57, s: 0.9, block: [{ r: 1.25, y1: 5 }] },
    { kind: 'chong-trong', x: 0, z: -81, s: 0.9, block: [{ r: 1.25, y1: 5 }] },
  ],
);

const DAI = build(
  {
    id: 5,
    theme: 'dai',
    name: 'Đài Im Lặng',
    nodes: {
      start: [0, 0, 7, 0],
      a: [0, -26, 10.5, 4],
      b: [19, -50, 11.5, 9],
      c: [-2, -76, 11.5, 14],
      cp: [-2, -99, 5.5, 18],
      boss: [-2, -128, 18, 22],
    },
    links: [
      ['start', 'a', 2.2],
      ['a', 'b', 2.2],
      ['b', 'c', 2.2],
      ['c', 'cp', 2.2],
      ['cp', 'boss', 2.2],
    ],
    zones: [
      { node: 'a', groups: [['ma-re', 'ma-re', 'bong-cao', 'bong-cao'], ['ma-re', 'ma-re', 'ma-re', 'bong-cao']] },
      { node: 'b', groups: [['bong-cao', 'bong-cao', 'tuong-dat'], ['ma-re', 'ma-re', 'ma-re']] },
      { node: 'c', groups: [['tuong-dat', 'ma-re', 'ma-re'], ['tuong-dat', 'bong-cao', 'bong-cao', 'bong-cao']] },
    ],
    boss: { node: 'boss', id: 'vo-thanh' },
  },
  [
    { kind: 'ky-vat', near: 1.5, far: 16, gap: 5, s: [0.7, 1.6] },
    { kind: 'dao-may', near: 8, far: 26, gap: 12, s: [0.8, 1.9] },
  ],
  [{ kind: 'khung-trong', x: -2, z: -143.5, yaw: 0, block: [{ dx: -2.4, r: 0.5, y1: 5 }, { r: 1.5, y1: 5 }, { dx: 2.4, r: 0.5, y1: 5 }] }],
);

export const LEVELS: readonly LevelDef[] = [LANG, RUNG, DAM, GHENH, LO, DAI];
export const LAST_LEVEL = LEVELS.length - 1;
export const levelDef = (id: number): LevelDef => LEVELS[clamp(id, 0, LAST_LEVEL)]!;
