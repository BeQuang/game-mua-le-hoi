import * as T from 'three';
import { FollowCamera } from './core/FollowCamera';
import { Input } from './core/Input';
import { FESTIVALS } from './data/festivals';
import { MAP_THU_NGHIEM as MAP } from './data/map-thu-nghiem';
import { Person } from './entities/Person';
import { Player } from './entities/Player';
import { daysBetween } from './systems/calendar';
import { World } from './world/World';
import { coin } from './world/props';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const canvas = $<HTMLCanvasElement>('c');

// ----- Khung cảnh -----
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new T.Scene();
scene.background = new T.Color('#a9d9ec');
scene.fog = new T.Fog('#a9d9ec', 60, 190);
const sun = new T.DirectionalLight('#fff0cf', 2.7);
const SUN_OFFSET = new T.Vector3(35, 60, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 150 });
sun.shadow.bias = -0.0007;
sun.shadow.normalBias = 0.06;
scene.add(new T.HemisphereLight('#e4f5ff', '#8a8f55', 1.5), sun, sun.target);

const world = new World(MAP);
const input = new Input(canvas);
const player = new Player(world);
const view = new FollowCamera();
const npc = new Person({ top: '#14532d', bottom: '#ffffff', hat: 'khan', beard: true, aoDai: true });
npc.position.set(MAP.npc.x, world.floor(MAP.npc.x, MAP.npc.z), MAP.npc.z);
world.collision.addCircle(MAP.npc.x, MAP.npc.z, 0.45);
const debugLines = world.collision.debugLines((x, z) => world.height(x, z));
debugLines.visible = false;
scene.add(world.group, player.body, npc, debugLines);

// ----- Nhiệm vụ thử: nhặt xu -----
let state: 'moi' | 'dang-lam' | 'du' | 'xong' = 'moi';
let coins: { mesh: T.Mesh; x: number; z: number }[] = [];
const total = MAP.coins.length;
const TASK = {
  moi: () => 'Nói chuyện với trưởng làng',
  'dang-lam': () => `Nhặt xu: ${total - coins.length}/${total}`,
  du: () => 'Đủ xu rồi, về báo trưởng làng',
  xong: () => 'Hoàn thành bài thử. Nói chuyện lần nữa để chơi lại',
};
const refreshTask = () => { $('task').textContent = TASK[state](); };
function startQuest() {
  state = 'dang-lam';
  coins = MAP.coins.map(([x, z]) => { const mesh = coin(); scene.add(mesh); return { mesh, x, z }; });
  refreshTask();
}

// ----- Hội thoại -----
let talk: { lines: string[]; i: number; end: () => void } | null = null;
const showLine = () => { $('say').textContent = talk!.lines[talk!.i]; };
function nextLine() {
  if (!talk) return;
  if (++talk.i < talk.lines.length) return showLine();
  const { end } = talk;
  talk = null;
  $('talk').hidden = true;
  canvas.focus();
  end();
}
function talkToNpc() {
  const lines = state === 'dang-lam' ? [`Còn ${coins.length} đồng nữa, cố lên cháu!`] : state === 'du' ? MAP.npc.done : MAP.npc.lines;
  const end = state === 'dang-lam' ? () => {} : state === 'du' ? () => { state = 'xong'; refreshTask(); } : startQuest;
  talk = { lines, i: 0, end };
  $('who').textContent = MAP.npc.name;
  $('talk').hidden = false;
  showLine();
}
const nearNpc = () => Math.hypot(player.pos.x - MAP.npc.x, player.pos.z - MAP.npc.z) < 3;
const interact = () => { if (talk) nextLine(); else if (nearNpc()) talkToNpc(); };
$('hint').textContent = `E · Nói chuyện với ${MAP.npc.name.toLowerCase()}`;
$('hint').onclick = interact;
$('next').onclick = nextLine;

// ----- Mùa lễ hội sắp tới -----
const today = new Date();
const soon = FESTIVALS.map((f) => ({ name: f.name, date: f.next(today) })).sort((a, b) => a.date.getTime() - b.date.getTime())[0];
const left = daysBetween(today, soon.date);
$('season').textContent = `Lễ hội tới: ${soon.name}, ${soon.date.toLocaleDateString('vi-VN')} (${left ? `còn ${left} ngày` : 'hôm nay'})`;
refreshTask();

// ----- Vòng lặp -----
let time = 0, fps = 60;
function update(dt: number) {
  time += dt;
  if (input.hit('KeyE')) interact();
  if (input.hit('KeyR')) player.reset();
  if (input.hit('F3')) { debugLines.visible = !debugLines.visible; $('debug').hidden = !debugLines.visible; }
  player.update(dt, input, view.yaw, talk !== null);
  world.update(time);
  view.update(dt, player.pos, input, world);
  if (state === 'moi' || state === 'du') npc.wave(time); else npc.pose(0, 0);
  if (nearNpc()) npc.rotation.y = Math.atan2(player.pos.x - MAP.npc.x, player.pos.z - MAP.npc.z);
  for (const c of [...coins]) {
    c.mesh.position.set(c.x, world.floor(c.x, c.z) + 1 + Math.sin(time * 2.5) * 0.12, c.z);
    c.mesh.rotation.y = time * 2;
    if (Math.hypot(player.pos.x - c.x, player.pos.z - c.z) < 1.2) {
      scene.remove(c.mesh);
      c.mesh.geometry.dispose();
      coins.splice(coins.indexOf(c), 1);
      if (!coins.length) state = 'du';
      refreshTask();
    }
  }
  sun.target.position.copy(player.pos);
  sun.position.copy(player.pos).add(SUN_OFFSET);
  $('hint').hidden = talk !== null || !nearNpc();
  if (debugLines.visible) {
    const p = player.pos, i = renderer.info.render;
    $('debug').textContent = `FPS        ${fps.toFixed(0)}\nVị trí     ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}\nTốc độ     ${player.speed.toFixed(1)} m/s\nChạm đất   ${player.grounded ? 'có' : 'không'}\nLần vẽ     ${i.calls}\nTam giác   ${i.triangles.toLocaleString('vi-VN')}`;
  }
  input.endFrame();
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const real = Math.max(0.001, (now - last) / 1000);
  last = now;
  fps += (1 / real - fps) * 0.05;
  update(Math.min(0.05, real));
  renderer.render(scene, view.camera);
});

// Chỉ có khi phát triển: gõ `game` trong Console để thử nhanh.
if (import.meta.env.DEV) Object.assign(window, { game: { player, view, world, update, get state() { return state; }, get coins() { return coins; }, stop: () => renderer.setAnimationLoop(null), draw: () => renderer.render(scene, view.camera) } });
