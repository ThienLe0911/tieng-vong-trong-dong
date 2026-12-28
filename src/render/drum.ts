import * as THREE from 'three';

/** Vẽ mặt trống Đông Sơn: ngôi sao giữa, các vành hoa văn, vành chim Lạc bay ngược chiều kim đồng hồ. */
export function drawDrum(size: number, ink: string, ground: string | null, names: string[] = []): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const R = size / 2;
  g.translate(R, R);
  if (ground) {
    g.fillStyle = ground;
    g.beginPath();
    g.arc(0, 0, R, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = g.fillStyle = ink;
  g.lineCap = 'round';
  const circle = (r: number, w: number) => {
    g.lineWidth = w * R;
    g.beginPath();
    g.arc(0, 0, r * R, 0, Math.PI * 2);
    g.stroke();
  };
  const around = (n: number, f: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * Math.PI * 2);
      f(i);
      g.restore();
    }
  };
  // Ngôi sao 14 cánh.
  g.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = (i % 2 ? 0.075 : 0.235) * R;
    g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  g.closePath();
  g.fill();
  for (const [r, w] of [[0.255, 0.008], [0.3, 0.005], [0.37, 0.005], [0.4, 0.01], [0.66, 0.01], [0.69, 0.005], [0.77, 0.005], [0.8, 0.008], [0.87, 0.005], [0.9, 0.012], [0.975, 0.02]] as const) circle(r, w);
  // Vành chấm tròn có tiếp tuyến.
  around(30, () => {
    g.lineWidth = 0.007 * R;
    g.beginPath();
    g.arc(0, -0.335 * R, 0.016 * R, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(0.012 * R, -0.348 * R);
    g.lineTo(0.05 * R, -0.322 * R);
    g.stroke();
  });
  // Chim Lạc.
  const birds = names.length ? 10 : 12;
  around(birds, (i) => {
    if (names[i]) {
      g.font = `700 ${0.12 * R}px "Phudu", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(names[i]!, 0, -0.53 * R);
      return;
    }
    g.save();
    g.translate(0, -0.53 * R);
    g.scale(R * 0.13, R * 0.13);
    g.beginPath();
    g.moveTo(-1.15, 0.1);
    g.lineTo(-0.35, -0.05);
    g.quadraticCurveTo(-0.2, -0.3, 0, -0.16);
    g.lineTo(0.3, -0.75);
    g.lineTo(0.5, -0.12);
    g.lineTo(1.05, -0.06);
    g.lineTo(0.55, 0.12);
    g.lineTo(0.95, 0.42);
    g.lineTo(0.2, 0.2);
    g.quadraticCurveTo(-0.15, 0.26, -0.36, 0.1);
    g.closePath();
    g.fill();
    g.restore();
  });
  // Răng cưa và gạch ngắn.
  around(72, () => {
    g.beginPath();
    g.moveTo(-0.026 * R, -0.77 * R);
    g.lineTo(0, -0.7 * R);
    g.lineTo(0.026 * R, -0.77 * R);
    g.fill();
  });
  around(96, () => {
    g.lineWidth = 0.008 * R;
    g.beginPath();
    g.moveTo(0, -0.815 * R);
    g.lineTo(0, -0.858 * R);
    g.stroke();
  });
  return c;
}

export function drumTexture(size: number, ink: string, ground: string | null, names: string[] = []) {
  const t = new THREE.CanvasTexture(drawDrum(size, ink, ground, names));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Chiếc trống đồng hoàn chỉnh, mặt trống hướng lên. */
export function makeDrum(names: string[] = []): THREE.Group {
  const g = new THREE.Group();
  const side = new THREE.MeshLambertMaterial({ color: 0x9a6a2c, flatShading: true });
  const pts = [[0.62, 0], [0.5, 0.22], [0.47, 0.42], [0.6, 0.6], [0.66, 0.78], [0.62, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), side);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 28), [side, new THREE.MeshLambertMaterial({ map: drumTexture(512, '#4a2f12', '#c9923f', names) }), side]);
  face.position.y = 0.92;
  body.castShadow = face.castShadow = true;
  g.add(body, face);
  for (const a of [0, Math.PI]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 5, 8), side);
    h.position.set(Math.cos(a) * 0.58, 0.55, Math.sin(a) * 0.58);
    g.add(h);
  }
  return g;
}
