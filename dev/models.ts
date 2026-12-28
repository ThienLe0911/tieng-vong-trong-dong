import * as THREE from 'three';
import { ActorView, ModelLibrary } from '../src/render/models.ts';

const q = new URLSearchParams(location.search);
const lib = new ModelLibrary(`${import.meta.env.BASE_URL}models/`);
await lib.load(() => {});
const ids = (q.get('id') ?? Object.keys(lib.manifest).join()).split(',');
const anims = (q.get('anim') ?? 'idle').split(',');
const t = Number(q.get('t') ?? 0.4);
const r = new THREE.WebGLRenderer({ antialias: true });
r.setSize(innerWidth, innerHeight);
document.body.append(r.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a4450);
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a2a, 1.6));
const sun = new THREE.DirectionalLight(0xffe2b8, 2.6);
sun.position.set(3, 5, 4);
scene.add(sun, new THREE.GridHelper(60, 60, 0x888888, 0x555555));
let x = 0;
let top = 0;
const list = ids.flatMap((id) => anims.map((a) => [id, a] as const));
for (const [id, a] of list) {
  const v = new ActorView(lib, id);
  const w = Number(q.get('gap') ?? Math.max(1.5, v.height * 0.95));
  x += w / 2;
  v.group.position.x = x;
  v.group.rotation.y = Number(q.get('yaw') ?? 0.5);
  x += w / 2;
  top = Math.max(top, v.height);
  scene.add(v.group);
  v.play({ name: a, seq: 1, dur: 0 });
  for (let i = 0; i < 40; i++) v.update(t / 40);
}
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 200);
const d = Math.max((x / 2 / Math.tan((15 * Math.PI) / 180) / cam.aspect) * 1.05, (top / 2 / Math.tan((15 * Math.PI) / 180)) * 1.25);
cam.position.set(x / 2, top * 0.75 + 0.3, d);
cam.lookAt(x / 2, top * 0.48, 0);
r.render(scene, cam);
document.title = 'ready';
