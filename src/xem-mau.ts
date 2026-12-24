import * as T from 'three';
import { loadModels } from './core/models';
import { OUTFIT_SAMPLES } from './data/trang-phuc-mau';
import { Person } from './entities/Person';

await loadModels();

/** Trang xem bộ nhân vật mẫu: chạy `npm run dev` rồi mở /xem-mau.html. */
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const canvas = $<HTMLCanvasElement>('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new T.Scene();
scene.background = new T.Color('#e9dfca');
const sun = new T.DirectionalLight('#fff0cf', 2.7);
sun.position.set(3, 7, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
sun.shadow.normalBias = 0.02;
const ground = new T.Mesh(new T.CylinderGeometry(4.6, 4.6, 0.2, 64), new T.MeshLambertMaterial({ color: '#c9b48c' }));
ground.position.y = -0.1;
ground.receiveShadow = true;
scene.add(new T.HemisphereLight('#e4f5ff', '#8a8f55', 1.5), sun, ground);

const GAP = 1.45;
const people = OUTFIT_SAMPLES.map((s, i) => {
  const p = new Person(s.look);
  p.position.x = (i - (OUTFIT_SAMPLES.length - 1) / 2) * GAP;
  scene.add(p);
  return p;
});

const camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
const target = new T.Vector3(0, 0.95, 0), goal = target.clone();
let chosen = -1, yaw = 0, pitch = 0.12, zoom = 1, distance = 0, walking = false;

const buttons = [{ name: 'Cả nhóm' }, ...OUTFIT_SAMPLES].map((s, i) => {
  const b = document.createElement('button');
  b.textContent = s.name;
  b.onclick = () => choose(i - 1);
  $('pick').append(b);
  return b;
});
function choose(i: number) {
  chosen = i;
  zoom = 1;
  buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i + 1)));
  const s = OUTFIT_SAMPLES[i];
  $('note').textContent = s ? `${s.region}: ${s.note}` : '';
  goal.set(s ? people[i].position.x : 0, 0.95, 0);
}
$('walk').onclick = () => { walking = !walking; $('walk').setAttribute('aria-pressed', String(walking)); };

canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
canvas.addEventListener('pointermove', (e) => {
  if (!e.buttons) return;
  yaw -= e.movementX * 0.008;
  pitch = Math.min(1.2, Math.max(0, pitch + e.movementY * 0.006));
});
canvas.addEventListener('wheel', (e) => { zoom = Math.min(1.8, Math.max(0.5, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: true });

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  // Màn hình dọc: các nút chiếm nhiều chỗ phía dưới nên đẩy cảnh lên.
  if (camera.aspect < 1) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.07, innerWidth, innerHeight);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
choose(-1);

/** Lùi máy quay vừa đủ để thấy hết bề ngang và chiều cao cần xem. */
function wantedDistance() {
  const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), width = chosen < 0 ? GAP * OUTFIT_SAMPLES.length : 1.6, height = chosen < 0 ? 3.4 : camera.aspect < 1 ? 4.2 : 3;
  const depth = chosen < 0 ? Math.abs(Math.sin(yaw)) * width * 0.45 : 0;
  return (Math.max(width / 2 / (half * camera.aspect), height / 2 / half) + depth) * zoom;
}

let last = performance.now(), time = 0;
function frame(dt: number) {
  time += dt;
  Person.tick(dt);
  const ease = 1 - Math.exp(-7 * dt);
  target.lerp(goal, ease);
  distance = distance ? distance + (wantedDistance() - distance) * ease : wantedDistance();
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(target);
  camera.lookAt(target);
  people.forEach((p, i) => { p.visible = chosen < 0 || chosen === i; p.pose(time * 7, walking ? 0.6 : 0); });
  renderer.render(scene, camera);
}
renderer.setAnimationLoop((now) => {
  frame(Math.min(0.05, Math.max(0.001, (now - last) / 1000)));
  last = now;
});

if (import.meta.env.DEV) Object.assign(window, { mau: { stop: () => renderer.setAnimationLoop(null), shot: (i: number, y: number, walk: boolean, t = 0.22) => { choose(i); target.copy(goal); yaw = y; distance = 0; walking = walk; time = t - 1; for (let k = 0; k < 60; k++) frame(1 / 60); distance = wantedDistance(); frame(0.001); } } });
