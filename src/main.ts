import * as T from 'three';
import { boQuaAn } from './core/BoQuaAn';
import { FollowCamera } from './core/FollowCamera';
import { Input } from './core/Input';
import { lamNong } from './core/LamNong';
import { loadModels } from './core/models';
import { Sound } from './core/Sound';
import { FESTIVALS } from './data/festivals';
import { MAP_THU_NGHIEM as MAP, type Spot } from './data/map-thu-nghiem';
import { GATHER, MEAT_PRICE, TALK, VILLAGERS, type NpcId } from './data/tet';
import { lookOf } from './data/trang-phuc-mau';
import { Chicken } from './entities/Chicken';
import { Person } from './entities/Person';
import { Player } from './entities/Player';
import { Festival } from './festival/Festival';
import { apply, boiling, has, riddleOf, tick, type Command, type PlayerState } from './shared/game';
import { darkness } from './shared/lang';
import { daysBetween } from './systems/calendar';
import { load, save } from './systems/save';
import { UI } from './ui';
import { MoDau } from './the-gioi/MoDau';
import { TheGioi } from './the-gioi/TheGioi';
import { Village, type Thing } from './village/Village';
import { Effects } from './world/Effects';
import { Sky } from './world/Sky';
import { TetDecor } from './world/tet';
import { World } from './world/World';
import { DauChan } from './world/DauChan';
import { chiaO, gonNhe } from './world/GonNhe';

boQuaAn();

await loadModels();

// ----- Khung cảnh -----
const sound = new Sound();
const ui = new UI({ interact: () => interact(), mute: () => toggleSound() });
const renderer = new T.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false; // vòng lặp vẽ tự ra lệnh, hai khung hình một lần
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new T.Scene();
const sky = new Sky(scene, MAP.groundY);
const world = new World(MAP);
const decor = new TetDecor(MAP, (x, z) => world.height(x, z), world.collision);
const effects = new Effects(MAP.tet.pot, MAP.groundY + 0.1);
effects.onBoom = () => sound.boom();
const input = new Input(ui.canvas);
const view = new FollowCamera();

const state: PlayerState = load();
const player = new Player(world, lookOf(state.outfit));
const chicken = new Chicken(MAP.tet.chicken, world);

const villagers = VILLAGERS.map((v) => {
  const look = lookOf(v.outfit), person = new Person({ ...look, top: v.top ?? look.top, beard: v.beard });
  const circle = world.collision.addMover(v.x, v.z, 0.45); circle.nguoi = true;
  const me = { ...v, person, circle, home: { x: v.x, z: v.z } };
  return me;
});
type Villager = (typeof villagers)[number];
const who = (id: NpcId) => villagers.find((v) => v.id === id)!;

// Hai đứa nhỏ chạy vòng quanh cây nêu.
const kids = ['#ffb02e', '#4dabf7'].map((top) => { const k = new Person({ top, bottom: '#3b2f4a', shorts: true, hair: top === '#ffb02e' ? 'be' : undefined }); k.scale.setScalar(0.62); return k; });

const markers = Array.from({ length: 8 }, () => {
  const m = new T.Mesh(new T.ConeGeometry(0.24, 0.5, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#ffd23f' }));
  m.visible = false;
  return m;
});
const arrow = new T.Mesh(new T.ConeGeometry(0.2, 0.55, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1), new T.MeshBasicMaterial({ color: '#ffd23f' }));
const carried = { cui: new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.9, 7).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: '#7b5030' })), nuoc: new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.3, 9), new T.MeshLambertMaterial({ color: '#b08a52' })) };
for (const m of Object.values(carried)) { m.position.set(0, 1, 0.48); player.root.add(m); }

const village = new Village({ world, state, player, ui, sound, camera: view.camera, send: (c) => send(c), refresh: () => changed() });
const festival = new Festival({ world, state, player, ui, panel: village.ui, sound, view, effects, send: (c) => send(c) });
const wide = new TheGioi({ state, send: (c) => send(c), world, player, ui, sound, view, input });
village.outside = () => wide.bubble();
wide.fade = (text, half) => village.ui.fade(text, half);
wide.reward = (title, coins, note) => { sound.win(); village.ui.pass(title, coins, true, note); };
const anhNho = document.createElement('canvas'); anhNho.width = 480; anhNho.height = 270;
wide.anh.nho = () => { renderer.render(scene, view.camera); const c = renderer.domElement, k = Math.min(c.width / 16, c.height / 9), w = k * 16, h = k * 9; anhNho.getContext('2d')!.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, 480, 270); return anhNho.toDataURL('image/jpeg', 0.8); };
wide.anh.shoot = () => { renderer.render(scene, view.camera); return renderer.domElement.toDataURL('image/jpeg', 0.9); };
wide.celebrate = () => effects.fireworks(24);
// Mở game là đứng lại đúng chỗ lần trước.
if (state.rong.at) wide.warp(...state.rong.at);
/** Có bảng nào đang mở, của mùa Tết, của phố làng hoặc của hội làng. */
const busy = () => ui.busy || village.busy || festival.busy || wide.busy;

// ----- Bước chân và va chạm -----
const dauChan = new DauChan(world);
player.onStep = (ben, v) => { const b = player.body; sound.step(dauChan.buoc(b.x, b.y, b.z, b.heading, ben, v), v > 6); };
player.onLand = (luc) => { const b = player.body; dauChan.dap(b.x, b.y, b.z, luc); sound.land(luc); if (luc > 10) view.lac(Math.min(0.6, luc / 28)); };
player.onSkid = () => { const b = player.body; dauChan.truot(b.x, b.y, b.z, b.vx ?? 0, b.vz ?? 0); };
player.onBump = (va, nga) => { dauChan.cham(va.x, player.pos.y + 0.95, va.z, va.luc); sound.bump(va.luc); view.lac(nga ? 0.8 : va.vat?.nguoi ? 0.2 : 0.38); };
wide.hu.hat = dauChan;
wide.vaXe = (x, y, z, luc) => { dauChan.xe(x, y, z, luc); view.lac(Math.min(0.9, luc / 22)); };

/** Khung dây va chạm, hơn bảy nghìn vật: chỉ dựng khi có người bấm F3. */
let debugLines: T.Group | null = null;
scene.add(sky.group, world.group, decor.group, effects.group, village.group, festival.group, wide.group, dauChan.group, player.root, chicken, arrow, ...villagers.map((v) => v.person), ...kids, ...markers);
// Đèn điểm luôn nằm thẳng trong cảnh: cất cả nhóm có đèn đi là số đèn đổi, card phải dịch lại mọi vật liệu và khựng.
const denDiem: T.PointLight[] = []; scene.traverse((o) => { if ((o as T.PointLight).isPointLight && o !== village.denTay) denDiem.push(o as T.PointLight); });
for (const d of denDiem) scene.attach(d);
scene.add(village.denTay);
chiaO(scene);
gonNhe(scene);

// ----- Trạng thái chơi -----
/** Số giây đã trôi của cảnh đếm ngược và pháo hoa; null là không có cảnh nào. */
let midnight: number | null = null;
const today = new Date();
const tet = FESTIVALS.find((f) => f.id === 'tet')!.next(today), daysToTet = daysBetween(today, tet);
const soon = FESTIVALS.map((f) => ({ name: f.name, left: daysBetween(today, f.next(today)) })).sort((a, b) => a.left - b.left)[0];
ui.season(`${daysToTet ? `Tết: còn ${daysToTet} ngày` : 'Mùng 1 Tết'}${soon.name.startsWith('Tết Ng') ? '' : ` · ${soon.name}: ${soon.left ? `còn ${soon.left} ngày` : 'hôm nay'}`}`);

wide.vui.banBe.may = () => ({ renderer, scene, camera: view.camera });

const TASK: Record<PlayerState['step'], string> = {
  'gap-ong': 'Nói chuyện với trưởng làng',
  'nguyen-lieu': 'Xin nguyên liệu gói bánh chưng',
  'goi-banh': 'Ra bàn gói bánh trong sân đình',
  'canh-lua': 'Canh nồi bánh: giữ lửa và châm nước',
  'giao-thua': 'Bánh chín rồi, báo trưởng làng',
  xong: 'Đi chơi Tết, sắm áo mới, hoặc nấu thêm nồi nữa',
};

/** Cửa duy nhất để đổi trạng thái: chạy lệnh, lưu lại, vẽ lại. */
function send(c: Command): boolean {
  if (wide.moDau?.phim) return false;
  const ok = apply(state, c);
  if (ok || c.type === 'goi') changed();
  return ok;
}
function changed() {
  save(state);
  ui.progress(state, state.chicken === 'dang-bat' ? 'Bắt con gà trống giúp anh Hải' : TASK[state.step]);
  decor.sync(state.picked, ['giao-thua', 'xong'].includes(state.step));
  const party = state.step === 'giao-thua' || (state.step === 'xong' && midnight !== null);
  for (const v of villagers) {
    const at = party ? GATHER[v.id] : undefined;
    v.x = v.circle.x = at?.[0] ?? v.home.x;
    v.z = v.circle.z = at?.[1] ?? v.home.z;
    v.person.position.set(v.x, world.floor(v.x, v.z), v.z);
  }
}
changed();
const moDau = new MoDau(wide, { gio: (h) => { state.village.clock = h; sky.night = sky.target = darkness(h); }, sound: () => { sound.unlock(); sound.coin(); }, vao: () => { if (state.step === 'gap-ong' && !state.village.stamps.length) ui.toast('Muốn có xu thì giúp người có dấu ! trên đầu. Bấm K xem phím tắt, N xem bản đồ, T mở điện thoại.', 7); } });
wide.moDau = moDau;
if (!new URLSearchParams(location.search).has('tho')) moDau.mo(); else if (state.step === 'gap-ong' && !state.village.stamps.length) ui.toast('Muốn có xu thì giúp người có dấu ! trên đầu. Bấm K xem phím tắt, N xem bản đồ, T mở điện thoại.', 7);
sky.night = darkness(state.village.clock);

document.getElementById('phimnut')!.onclick = () => { if (wide.phim.open || (!busy() && midnight === null)) wide.phim.toggle(); };
function toggleSound() { sound.toggle(); ui.muted(sound.muted); }
ui.muted(sound.muted);
ui.onTalkLine = () => sound.talk();
sound.chuanBi();
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.unlock());

// ----- Hội thoại -----
function talkTo(v: Villager) {
  const s = state, say = (lines: string[], end?: () => void) => ui.say(v.name, lines, end);
  const got = (text: string) => { sound.good(); ui.toast(text); if (state.step === 'goi-banh') setTimeout(() => ui.toast('Đủ nguyên liệu rồi! Ra bàn gói bánh trong sân đình.'), 1600); };
  const idle = () => say(TALK.idle[v.id]);
  if (v.id === 'truong-lang') {
    if (s.step === 'gap-ong') return say(TALK.start(daysToTet), () => send({ type: 'bat-dau' }));
    if (s.step === 'nguyen-lieu') return say(TALK.gathering);
    if (s.step === 'goi-banh') return say(TALK.toTable);
    if (s.step === 'canh-lua') return say(TALK.boiling);
    if (s.step === 'giao-thua') return say(TALK.done, startCountdown);
    return ui.say(v.name, TALK.after, undefined, [
      { text: 'Nấu thêm nồi nữa', act: () => { send({ type: 'choi-lai' }); effects.stop(); chicken.goHome(); } },
      { text: 'Cháu đi chơi đã', act: () => {} },
    ]);
  }
  if (v.id === 'ban') return openShop();
  if (s.step !== 'nguyen-lieu') return idle();
  if (v.id === 'tham') {
    if (has(s, 'gao-nep')) return idle();
    const r = riddleOf(s);
    return ui.say(v.name, [...TALK.tham, r.ask], undefined, r.options.map((text, option) => ({
      text,
      act: () => { if (send({ type: 'tra-loi', option })) { say(TALK.thamRight); got('Nhận gạo nếp'); } else { sound.bad(); say(TALK.thamWrong); } },
    })));
  }
  if (v.id === 'hai') {
    if (s.chicken === 'chua') return say(TALK.hai, () => { send({ type: 'nhan-bat-ga' }); sound.cluck(); });
    if (s.chicken === 'dang-bat') return say(TALK.haiWait);
    if (!has(s, 'dau-xanh')) return say(TALK.haiDone, () => { if (send({ type: 'nhan-dau' })) got('Nhận đậu xanh'); });
    return idle();
  }
  if (has(s, 'thit')) return idle();
  if (s.coins < MEAT_PRICE) return say(TALK.utPoor);
  ui.say(v.name, TALK.ut, undefined, [
    { text: `Mua, trả ${MEAT_PRICE} xu`, act: () => { if (send({ type: 'mua-thit' })) { say(TALK.utDone); got('Nhận thịt heo'); } } },
    { text: 'Để sau', act: () => {} },
  ]);
}

function openShop() {
  ui.openShop(state, (outfit, owned) => {
    if (send(owned ? { type: 'mac-ao', outfit } : { type: 'mua-ao', outfit })) { wide.dress(); sound.good(); }
    openShop();
  });
}

function openWrap() {
  ui.openWrap(state, (layer) => {
    if (send({ type: 'goi', layer })) {
      sound.coin();
      ui.wrap(state);
      if (state.step === 'canh-lua') { ui.closeWrap(); sound.good(); ui.toast('Bánh vuông vức! Bắc nồi lên, giữ lửa trong vạch xanh nhé.'); }
    } else { sound.bad(); ui.wrap(state, layer); }
  });
}

// ----- Giao thừa -----
function startCountdown() {
  midnight = 0;
  player.body.x = 0;
  player.body.z = 6.5;
  player.body.y = world.floor(0, 6.5);
  player.body.heading = Math.PI;
  view.yaw = 0;
  view.pitch = 0.1;
  view.distance = 9;
}
function playMidnight(dt: number) {
  if (midnight === null) return;
  const before = midnight, t = (midnight += dt), at = (k: number) => before < k && t >= k;
  for (let k = 0; k < 5; k++) if (at(k + 0.01)) { ui.big(String(5 - k)); sound.tickTock(); }
  if (at(5)) { ui.big(`Chúc mừng năm mới ${tet.getFullYear()}`); sound.win(); effects.fireworks(24); send({ type: 'don-giao-thua' }); }
  if (at(10)) { ui.big(''); }
  if (at(17)) { midnight = null; changed(); ui.result(state); sound.good(); }
}

// ----- Tương tác -----
const near = (s: Spot) => Math.hypot(player.pos.x - s.x, player.pos.z - s.z);
function things(): Thing[] {
  const list: Thing[] = [...village.things(), ...festival.things(), ...wide.things()];
  list.push(...villagers.map((v) => ({ x: v.x, z: v.z, reach: 2.6, label: v.id === 'ban' ? 'Xem sạp vải của chị Ban' : `Nói chuyện với ${v.name}`, act: () => talkTo(v) })));
  const t = MAP.tet;
  if (state.step === 'goi-banh') list.push({ ...t.table, reach: 2.8, label: 'Gói bánh', act: openWrap });
  if (state.step === 'nguyen-lieu' && !has(state, 'la-dong')) t.leaves.forEach(([x, z], i) => {
    const id = `la-${i}`;
    if (!state.picked.includes(id)) list.push({ x, z, reach: 1.9, label: 'Hái lá dong', act: () => { if (send({ type: 'hai-la', id })) { sound.coin(); if (has(state, 'la-dong')) ui.toast('Đủ lá dong rồi!'); } } });
  });
  if (state.step === 'canh-lua') {
    const c = state.boil.carry;
    if (c) list.push({ ...t.pot, reach: 2.7, label: c.kind === 'cui' ? 'Thêm củi' : 'Châm nước', act: () => { if (send({ type: 'cham-noi' })) { if (c.kind === 'cui') sound.wood(); else sound.pour(); } } });
    if (c?.kind !== 'cui' || c.count < 2) list.push({ ...t.wood, reach: 2.5, label: 'Ôm củi', act: () => { if (send({ type: 'lay-cui' })) sound.wood(); } });
    if (c?.kind !== 'nuoc') list.push({ ...t.jar, reach: 2.3, label: 'Múc nước', act: () => { if (send({ type: 'lay-nuoc' })) sound.pour(); } });
  }
  return list;
}
const nearest = () => things().filter((t) => near(t) < t.reach)
  .sort((a, b) => +!!a.chat - +!!b.chat || (near(a) / a.reach + 0.02) / (a.weight ?? 1) - (near(b) / b.reach + 0.02) / (b.weight ?? 1))[0];
function interact() {
  sound.unlock();
  if (ui.talking) ui.next();
  else if (!busy() && midnight === null && !wide.vui.hook() && !village.hook()) nearest()?.act();
}

/** Những nơi cần tới, để đặt mũi tên chỉ đường. */
function targets(): (Spot & { y: number })[] {
  // Đang cầm tô phở thì chỉ đường giao phở trước.
  const order = village.goal();
  if (order) return [{ ...order, y: 2.4 }];
  const carp = festival.targets();
  if (carp.length) return carp;
  if (!['canh-lua', 'giao-thua'].includes(state.step)) { const job = village.quests.targets(); if (job.length) return job.slice(0, markers.length); }
  const s = state, t = MAP.tet, list: (Spot & { y: number })[] = [];
  const npc = (id: NpcId) => list.push({ x: who(id).x, z: who(id).z, y: 2.75 });
  const at = (p: Spot, y = 2.2) => list.push({ x: p.x, z: p.z, y });
  if (s.step === 'gap-ong' || s.step === 'giao-thua') npc('truong-lang');
  if (s.step === 'goi-banh') at(t.table);
  if (s.step === 'canh-lua') {
    if (s.boil.carry) at(t.pot, 2.7); else if (s.boil.water < 45 && s.boil.water < s.boil.fire) at(t.jar); else if (s.boil.fire < 48) at(t.wood, 2.4); else if (s.boil.water < 45) at(t.jar);
  }
  if (s.step === 'nguyen-lieu') {
    if (s.chicken === 'dang-bat') return [{ x: chicken.position.x, z: chicken.position.z, y: 1.7 }];
    if (!has(s, 'gao-nep')) npc('tham');
    if (!has(s, 'dau-xanh')) npc('hai');
    if (!has(s, 'thit') && s.coins >= MEAT_PRICE) npc('ut');
    if (!has(s, 'la-dong')) { const l = t.leaves.filter((_, i) => !s.picked.includes(`la-${i}`)).map(([x, z]) => ({ x, z })).sort((a, b) => near(a) - near(b)); if (l[0]) at(l[0], 1.9); }
    // Thiếu xu mua thịt thì chỉ tới người đang cần giúp.
    if (!list.length) for (const c of village.callers().sort((a, b) => near(a) - near(b)).slice(0, 2)) at(c, 2.75);
  }
  return list;
}

// ----- Vòng lặp -----
let saveWait = 10, time = 0, fps = 60, showDebug = false;
function update(dt: number) {
  time += dt;
  Person.tick(dt);
  Person.eye.copy(view.camera.position);
  if (input.hit('KeyE')) interact();
  if (input.hit('KeyM')) toggleSound();
  if (input.hit('KeyF') && !busy() && !wide.vui.dat.busy && midnight === null && !wide.toggle()) village.toggleBike();
  if (input.hit('KeyB') && (village.ui.reading || !busy()) && midnight === null) village.toggleBook();
  if (input.hit('KeyK') && midnight === null && (wide.phim.open || !busy()) && !wide.vui.busy) wide.phim.toggle();
  if (input.hit('KeyN') && !ui.busy && !village.busy && !festival.busy) wide.ban.toggle();
  if (input.hit('Escape')) { ui.escape(); village.ui.escape(); festival.escape(); wide.escape(); }
  if (wide.anh.on && (input.hit('Enter') || input.hit('Space'))) wide.anh.take();
  if (input.hit('KeyC') && midnight === null && (wide.anh.on || (!busy() && !wide.vui.busy))) wide.anh.toggle();
  if (input.hit('KeyT') && midnight === null && (wide.phone.open || !busy()) && !wide.vui.busy) wide.phone.toggle();
  if (!busy() && !wide.vui.busy && midnight === null) { if (input.hit('KeyJ')) wide.jobKey(); if (input.hit('KeyG')) wide.gara.call(); if (input.hit('KeyP')) wide.gara.heroes(); }
  if (input.hit('KeyR') && !busy() && !wide.vui.dat.busy && midnight === null) { if (wide.driving) wide.leave(); player.reset(); }
  if (input.hit('F3')) { showDebug = !showDebug; if (showDebug) scene.add(debugLines ??= world.debugLines()); if (debugLines) debugLines.visible = showDebug; ui.debug(showDebug ? '' : null); }
  for (let n = 1; n <= 7; n++) if (input.hit(`Digit${n}`)) ui.digit(n);
  playMidnight(dt);

  const locked = busy() || midnight !== null;
  wide.update(dt, time, locked, view.camera);
  player.update(dt, input, view.yaw, locked);
  if (!busy() && tick(state, dt)) { changed(); sound.win(); ui.toast('Bánh chín rồi! Báo trưởng làng đón giao thừa.'); }
  world.update(dt, time, sky.night, player.pos, view.camera, sky.light, sky.horizon);
  view.update(dt, festival.focus ?? player.pos, input, world);
  sky.target = Math.max(darkness(state.village.clock), festival.dim, +wide.truyen.dark);
  wide.weather(dt, sky.night);
  Object.assign(sky, { gloom: wide.troi.level.may, haze: wide.troi.level.suong, flash: wide.troi.flash, deep: wide.vui.lan.deep, space: wide.vui.trang.space, hang: wide.vui.hang.trong || wide.vui.ma.trong, toi: wide.vui.ma.trong });
  sky.update(dt, player.pos);
  sky.syncFog(scene);
  dauChan.update(dt, sky.light);
  decor.update(time, sky.night);
  const cooking = state.step === 'canh-lua', fire = cooking ? state.boil.fire / 100 : 0;
  effects.update(dt, time, player.pos, fire, cooking && boiling(state.boil), state.step === 'xong' && sky.night > 0.8, sky.night);
  village.update(dt, time, sky.night, locked);
  festival.update(dt, time, input, locked);
  // Đứng thật xa thì cất người và đồ lặt vặt trong làng đi cho nhẹ máy; xa nữa thì cất cả nhà cửa, cây cối.
  const away = Math.hypot(view.camera.position.x, view.camera.position.z), inside = away < 250;
  if (inside !== villagers[0]!.person.visible) for (const o of [decor.group, village.group, festival.group, chicken, ...villagers.map((v) => v.person), ...kids]) o.visible = inside;
  world.distant(away > 430);
  world.nature.xa(away > 170);
  moDau.update(dt);
  if ((saveWait -= dt) <= 0 && !moDau.phim) { saveWait = 10; save(state); }
  sound.update(fire, midnight !== null, festival.drumming || !document.getElementById('dance')!.hidden);

  // Dân làng: vẫy tay nếu đang cần gặp, quay mặt về người chơi khi lại gần, xem pháo hoa lúc giao thừa.
  const goals = targets();
  for (const v of villagers) {
    const wanted = goals.some((g) => g.x === v.x && g.z === v.z), d = near(v);
    v.person.pose(0, 0);
    if (wanted && d > 3) v.person.wave(time);
    const face = midnight !== null || (state.step === 'xong' && sky.night > 0.8 && d > 3) ? Math.PI : d < 9 ? Math.atan2(player.pos.x - v.x, player.pos.z - v.z) : Math.atan2(-v.x, -v.z);
    const turn = face - v.person.rotation.y;
    v.person.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-6 * dt));
  }
  kids.forEach((k, i) => {
    const a = time * 1.5 + i * 2.1, p = MAP.tet.pole, x = p.x + Math.sin(a) * 1.7, z = p.z + Math.cos(a) * 1.7;
    k.position.set(x, world.floor(x, z), z);
    k.rotation.y = a + Math.PI / 2;
    k.pose(time * 10, 0.7);
  });
  chicken.update(dt, player.pos, state.chicken === 'dang-bat' && !locked);
  if (state.chicken === 'dang-bat' && !locked && chicken.distanceTo(player.pos) < 1.15 && send({ type: 'bat-ga' })) {
    chicken.goHome();
    sound.cluck();
    ui.toast('Bắt được rồi! Quay lại gặp anh Hải.');
  }

  markers.forEach((m, i) => {
    const g = goals[i];
    m.visible = !!g && midnight === null && !festival.busy;
    if (g) { m.position.set(g.x, world.floor(g.x, g.z) + g.y + Math.sin(time * 4) * 0.12, g.z); m.rotation.y = time * 2; }
  });
  const goal = [...goals].sort((a, b) => near(a) - near(b))[0];
  arrow.visible = !!goal && near(goal) > 4 && !locked;
  if (goal) {
    const a = Math.atan2(goal.x - player.pos.x, goal.z - player.pos.z);
    arrow.position.set(player.pos.x + Math.sin(a) * 1.3, player.pos.y + 0.18, player.pos.z + Math.cos(a) * 1.3);
    arrow.rotation.y = a;
  }
  const carry = state.step === 'canh-lua' ? state.boil.carry?.kind : undefined;
  carried.cui.visible = carry === 'cui';
  carried.nuoc.visible = carry === 'nuoc';

  const thing = locked ? undefined : nearest();
  const lift = locked ? null : wide.hint();
  ui.hint(village.hint() ?? (thing && !(thing.chat && lift) ? `E · ${thing.label}` : lift));
  wide.phim.dong(locked || wide.vui.busy || festival.busy || wide.moDau?.on === true);
  ui.frame(dt, state);
  village.ui.frame(dt, state, festival.hud() ?? village.quests.hud());
  const calls = [...village.callers(), ...festival.callers()];
  wide.ban.update({ x: player.pos.x, z: player.pos.z, heading: player.body.heading, yaw: view.yaw, speed: wide.driving ? Math.abs(wide.driving.body.v) : 0, route: wide.route?.line ?? null, vung: wide.duoi.vung, pin: wide.pin, time, marks: [...wide.marks(), ...calls.map((c) => ({ x: c.x, z: c.z, kind: 'viec' as const })), ...goals.map((g) => ({ x: g.x, z: g.z, kind: 'dich' as const }))] });
  if (showDebug) {
    const p = player.pos, i = renderer.info.render;
    ui.debug(`FPS        ${fps.toFixed(0)}\nVị trí     ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}\nTốc độ     ${player.body.speed.toFixed(1)} m/s\nLần vẽ     ${i.calls}\nTam giác   ${i.triangles.toLocaleString('vi-VN')}`);
  }
  input.endFrame();
}

let quality = 2, slow = 0;
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, [0.8, 1, 1.75][quality]));
  renderer.setSize(innerWidth, innerHeight, false);
  view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

/** Máy yếu thì tự giảm dần: bớt cỏ và độ nét, rồi tắt bóng đổ. */
function adapt(dt: number) {
  slow = fps < 34 && document.hasFocus() ? slow + dt : Math.max(0, slow - dt);
  if (slow < 5 || !quality || !auto) return;
  slow = 0;
  setQuality(quality - 1);
}

/** Bật tắt bóng đổ. Vật liệu có bóng và không bóng là hai chương trình khác nhau, nên lúc đang chơi thì dịch sẵn ở luồng phụ, xong mới đổi. */
function batBong(bat: boolean) {
  const den = sky.sun; if (den.castShadow === bat) return;
  den.castShadow = bat; if (khung < 3) return;
  const xong = renderer.compileAsync(scene, view.camera); den.castShadow = !bat;
  void xong.then(() => { den.castShadow = quality > 0; nong = true; });
}
/** Mức đồ hoạ 0 đến 2; `auto` là để máy tự giảm khi giật. */
let auto = true;
function setQuality(q: number) {
  quality = q; slow = 0; wide.vui.banBe.muc = q;
  world.nature.density([0.2, 0.55, 1][q]);
  world.land.reach = [0.45, 0.7, 1][q];
  sky.sun.shadow.mapSize.setScalar(q === 2 ? 2048 : 1536);
  batBong(q > 0);
  sky.sun.shadow.map?.dispose();
  sky.sun.shadow.map = null; renderer.shadowMap.needsUpdate = true;
  resize();
}
/** Đo tốc độ máy: quay máy nhìn quanh tám giây rồi báo số hình một giây. */
let phepDo: { ms: number[]; t: number } | null = null;
function doMay(real: number) {
  if (!phepDo) return;
  phepDo.t += real; if (phepDo.t > 1) phepDo.ms.push(real * 1000); view.yaw += real * 0.8;
  if (phepDo.t < 9) return;
  const ms = phepDo.ms.sort((a, b) => a - b), tb = 1000 / (ms.reduce((s, v) => s + v, 0) / ms.length), kem = 1000 / ms[Math.floor(ms.length * 0.99)], i = renderer.info.render, gl = renderer.getContext(), ten = String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)); phepDo = null;
  const loi = tb >= 55 ? 'Máy chạy êm, cứ để đồ hoạ đẹp.' : tb >= 35 ? 'Chạy ổn. Thấy khựng thì giảm một bậc.' : quality ? 'Hơi nặng, nên giảm đồ hoạ một bậc rồi đo lại.' : 'Máy hơi yếu với game này. Thử chọn Đường vắng và đóng bớt thẻ trình duyệt.';
  wide.picker('Kết quả đo máy', loi, [
    { text: `Trung bình ${tb.toFixed(0)} hình một giây`, note: `Lúc chậm nhất còn ${kem.toFixed(0)}. Đồ hoạ đang để mức ${['nhẹ', 'vừa', 'đẹp'][quality]}, khung ${renderer.domElement.width} × ${renderer.domElement.height}`, tag: 'Đo lại', act: () => { wide.closePicker(); phepDo = { ms: [], t: 0 }; } },
    { text: 'Card đồ hoạ', note: `${ten.slice(0, 90)} · ${i.calls} lần vẽ, ${Math.round(i.triangles / 1000)} nghìn tam giác`, tag: '', off: true, act: () => {} },
    { text: 'Về cài đặt', tag: 'Mở', act: () => wide.picker('Cài đặt', 'Máy chạy giật thì giảm bớt ở đây.', wide.phone.settings()) },
  ]);
}
wide.phone.settings = () => {
  const again = () => wide.picker('Cài đặt', 'Máy chạy giật thì giảm bớt ở đây.', wide.phone.settings());
  return [
    ...['Đồ hoạ nhẹ', 'Đồ hoạ vừa', 'Đồ hoạ đẹp'].map((text, q) => ({ text, note: ['Tắt bóng đổ, bớt cỏ, chạy nhẹ nhất', 'Bóng đổ vừa, cây cỏ vừa', 'Đủ bóng đổ, cỏ dày, nhìn xa'][q], tag: quality === q ? 'Đang dùng' : 'Chọn', off: quality === q, act: () => { auto = false; setQuality(q); again(); } })),
    { text: 'Phố Bạn Bè', note: 'Đảo mây có nhân vật người thật. Tắt thì không vào được và không tải gì', tag: wide.vui.banBe.bat ? 'Đang bật' : 'Đang tắt', act: () => { wide.vui.banBe.bat = !wide.vui.banBe.bat; again(); } },
    { text: 'Bay một vòng thế giới', note: 'Phim giới thiệu các vùng, chừng một phút rưỡi', tag: 'Xem', act: () => { wide.closePicker(); if (wide.busyNow) ui.toast('Đang dở việc, xong rồi hãy xem.'); else moDau.chieu(); } },
    { text: 'Đo tốc độ máy', note: 'Nhìn quanh chỗ đang đứng tám giây rồi báo kết quả', tag: 'Đo', act: () => { wide.closePicker(); phepDo = { ms: [], t: 0 }; } },
    { text: 'Tự giảm khi máy chậm', note: `Đang chạy khoảng ${fps.toFixed(0)} hình một giây`, tag: auto ? 'Đang bật' : 'Đang tắt', act: () => { auto = !auto; again(); } },
    ...([['Đường vắng', 8], ['Đường vừa', 20], ['Đường đông', 32]] as const).map(([text, n]) => ({ text, note: `${n} xe chạy quanh bạn`, tag: wide.busyRoad === n ? 'Đang dùng' : 'Chọn', off: wide.busyRoad === n, act: () => { wide.busyRoad = n; again(); } })),
  ];
};

let last = performance.now(), khung = 0, nong = false;
renderer.setAnimationLoop((now) => {
  const real = Math.max(0.001, (now - last) / 1000);
  last = now;
  fps += (1 / real - fps) * 0.05;
  update(Math.min(0.05, real));
  adapt(Math.min(0.1, real)); doMay(real);
  // Bóng đổ vẽ lại cả làng thêm một lần nữa, nên chỉ làm ở khung hình lẻ, mắt không nhận ra.
  // Đếm khung phải tách riêng: tắt bóng đổ thì `needsUpdate` cứ là true, gộp vào `||=` là bộ đếm đứng yên.
  khung++; if (khung & 1) renderer.shadowMap.needsUpdate = true;
  if (nong) { nong = false; lamNong(renderer, scene, view.camera); last = performance.now(); }
  renderer.render(scene, view.camera);
  // Lúc màn hình mở đầu còn che: dịch sẵn vật liệu ở luồng phụ, xong thì vẽ thử mọi vật một lần.
  if (khung === 3) void renderer.compileAsync(scene, view.camera).then(() => { nong = true; });
});

// Chỉ có khi phát triển: gõ `game` trong Console để thử nhanh.
if (import.meta.env.DEV) Object.assign(window, { game: { muc: (q: number) => { auto = false; setQuality(q); }, wide, input, village, festival, sky, ui, player, view, renderer, world, state, send, chicken, update, things, targets, stop: () => renderer.setAnimationLoop(null), draw: () => (renderer.shadowMap.needsUpdate = true, renderer.render(scene, view.camera)), info: renderer.info } });
