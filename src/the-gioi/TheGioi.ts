import * as T from 'three';
import { BanDo, type Mark } from '../ban-do';
import type { FollowCamera } from '../core/FollowCamera';
import type { Input } from '../core/Input';
import type { Sound } from '../core/Sound';
import type { Spot } from '../data/map-thu-nghiem';
import { POIS, regionAt, SEA, type RegionId } from '../data/the-gioi';
import type { Player } from '../entities/Player';
import { wayTo, type Line } from '../shared/chi-duong';
import { inVillage, isWater } from '../shared/dia-hinh';
import type { XeEvent } from '../shared/xe';
import type { UI } from '../ui';
import type { Thing } from '../village/Village';
import { NguoiDi, type Walker } from '../world/NguoiDi';
import type { World } from '../world/World';
import { XeCo, type Xe } from '../world/XeCo';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
export interface Deps { world: World; player: Player; ui: UI; sound: Sound; view: FollowCamera; input: Input }
export interface Item { text: string; note?: string; tag?: string; off?: boolean; act: () => void }

const HOW: Record<string, string> = {
  bo: 'W ga · S lùi · A D lái · Space phanh tay · H còi · F xuống xe', nuoc: 'W tiến · S lùi · A D lái · F lên bờ', bay: 'W tăng ga · Space ngóc mũi lên · Shift chúi xuống · A D nghiêng cánh',
  'len-thang': 'Space bay lên · Shift hạ xuống · W S tiến lùi · A D xoay', luon: 'Chạy lấy đà bằng W cho tới mép núi · Shift chúi lấy tốc độ · Space ngóc lên · A D lượn',
};

/** Đời sống ngoài đảo làng: xe cộ, người đi đường, bản đồ, chỉ đường, đi lại nhanh. */
export class TheGioi {
  readonly group = new T.Group();
  readonly xe: XeCo;
  readonly nguoi: NguoiDi;
  readonly ban: BanDo;
  pin: Spot | null = null;
  /** Lối đi đang vẽ trên bản đồ; `aim` là nơi nhiệm vụ muốn người chơi tới. */
  route: { line: Line; length: number } | null = null;
  aim: Spot | null = null;
  private routeWait = 0;
  private region: RegionId | 'khoi' | '' = '';
  private regionWait = 0;
  private told = new Set<string>();
  private beam: T.Mesh;
  private bubbles: { who: Walker; text: string; left: number }[] = [];
  private horn = 0;

  constructor(readonly d: Deps) {
    this.xe = new XeCo(d.world);
    this.nguoi = new NguoiDi(d.world);
    this.ban = new BanDo(d.world.map);
    this.ban.onPin = (p) => { this.pin = p; this.routeWait = 0; d.sound.coin(); };
    this.xe.onHonk = (at) => { if (this.horn <= 0 && at.distanceTo(d.player.pos) < 60) { d.sound.horn(); this.horn = 0.8; } };
    this.xe.onBump = (_, force) => { d.sound.crash(force); };
    this.nguoi.onScare = (w) => { this.speak(w, this.nguoi.scared()); };
    this.beam = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 90, 20, 1, true).translate(0, 45, 0), new T.MeshBasicMaterial({ color: '#d75cff', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, fog: false }));
    this.beam.visible = false;
    this.group.add(this.xe.group, this.nguoi.group, this.beam);
    $('picker').querySelector('button')!.onclick = () => this.closePicker();
  }
  get busy() { return this.ban.open || !$('picker').hidden; }
  get driving(): Xe | null { return this.xe.driving; }
  escape() { if (this.ban.open) this.ban.toggle(false); this.closePicker(); }

  /** Bảng chọn dùng chung: trạm xe buýt, gara, chọn nhân vật... */
  picker(title: string, note: string, items: Item[]) {
    const e = $('picker');
    e.hidden = false;
    e.querySelector('h2')!.textContent = title;
    e.querySelector('p')!.textContent = note;
    e.querySelector('ul')!.replaceChildren(...items.map((i) => {
      const li = document.createElement('li'), div = document.createElement('div'), b = document.createElement('button');
      div.textContent = i.text;
      if (i.note) { const s = document.createElement('small'); s.textContent = i.note; div.append(s); }
      b.textContent = i.tag ?? 'Chọn'; b.disabled = !!i.off;
      b.onclick = () => { i.act(); };
      li.append(div, b);
      return li;
    }));
    e.scrollTop = 0;
  }
  closePicker() { if (!$('picker').hidden) { $('picker').hidden = true; $('c').focus(); } }

  // ----- Lên xuống xe -----
  /** Phím F. Trả về true nếu đã xử lý. */
  toggle(): boolean {
    const { player, ui } = this.d;
    if (this.xe.driving) {
      const b = this.xe.driving.body, way = this.xe.driving.spec.way;
      if (!b.grounded && way !== 'bo' && way !== 'nuoc') { ui.toast('Đang bay mà, hạ xuống đất đã!'); return true; }
      if (Math.abs(b.v) > 12) { ui.toast('Chạy chậm lại rồi hãy xuống nhé.'); return true; }
      this.leave();
      return true;
    }
    const x = this.xe.nearest(player.pos);
    if (!x) return false;
    this.enter(x);
    return true;
  }
  enter(x: Xe) {
    const { player, sound, ui } = this.d;
    player.riding = false;
    this.xe.take(x);
    player.mount = x;
    sound.door();
    const way = x.spec.way;
    if (!this.told.has(way)) { this.told.add(way); ui.toast(`${x.spec.name}: ${HOW[way]}`, 7); } else ui.toast(x.spec.name, 1.5);
  }
  leave(at?: Spot) {
    const x = this.xe.driving, { player, world, sound } = this.d;
    if (!x) return;
    const b = x.body, s = x.spec;
    this.xe.leave();
    player.mount = null;
    let best = at ?? { x: b.x, z: b.z };
    if (!at) {
      // Tìm chỗ trống quanh xe để bước xuống; đi thuyền thì ưu tiên trên bờ.
      let score = 1e9;
      for (const r of [s.half + 0.9, s.half + 2.2, s.half + 4, 7]) for (let k = 0; k < 12; k++) {
        const a = b.heading + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.52, x0 = b.x + Math.sin(a) * r, z0 = b.z + Math.cos(a) * r, [px, pz] = world.collision.resolve(x0, z0, 0.42, b.y + 0.3), y = world.floor(px, pz, b.y + 1.6);
        const cost = r + k * 0.05 + Math.hypot(px - x0, pz - z0) * 4 + (y < SEA ? 30 : 0) + Math.max(0, Math.abs(y - b.y) - 1) * 6;
        if (cost < score) { score = cost; best = { x: px, z: pz }; }
      }
    }
    Object.assign(player.body, { x: best.x, z: best.z, y: Math.max(world.floor(best.x, best.z, b.y + 1.6), SEA - 1), vy: 0, speed: 0 });
    sound.door();
  }
  /** Đưa người chơi tới một chỗ khác (xe buýt, về bệnh viện...). */
  warp(x: number, z: number, heading = 0) {
    const { player, world, view } = this.d;
    if (this.xe.driving) { this.xe.leave(); player.mount = null; }
    [x, z] = world.collision.resolve(x, z, 0.45, world.floor(x, z));
    Object.assign(player.body, { x, z, y: world.floor(x, z), vy: 0, speed: 0, heading });
    player.pos.copy(player.body);
    view.yaw = heading + Math.PI;
  }

  private bus() {
    const { player } = this.d, here = POIS.filter((p) => p.bus).sort((a, b) => Math.hypot(a.bus![0] - player.pos.x, a.bus![1] - player.pos.z) - Math.hypot(b.bus![0] - player.pos.x, b.bus![1] - player.pos.z))[0];
    this.picker('Trạm xe buýt', `Bạn đang ở ${here.name}. Xe buýt chở miễn phí, chọn nơi muốn tới.`, POIS.filter((p) => p.bus && p !== here).map((p) => ({
      text: p.name, note: `${regionAt(p.x, p.z)?.name ?? ''} · cách ${Math.round(Math.hypot(p.x - player.pos.x, p.z - player.pos.z))} m`, tag: 'Đi', act: () => { this.closePicker(); this.fade(`Tới ${p.name}`, () => this.warp(p.bus![0], p.bus![1] + 2.2)); },
    })));
  }
  fade = (_text: string, half: () => void) => half();

  private speak(who: Walker, text: string) { this.bubbles = this.bubbles.filter((b) => b.who !== who).slice(-2); this.bubbles.push({ who, text, left: 2.6 }); }

  things(): Thing[] {
    if (this.xe.driving) return [];
    const p = this.d.player.pos, list: Thing[] = [];
    for (const q of POIS) if (q.bus && Math.hypot(q.bus[0] - p.x, q.bus[1] - p.z) < 5) list.push({ x: q.bus[0], z: q.bus[1], reach: 3.6, label: 'Đón xe buýt', act: () => this.bus() });
    for (const w of this.nguoi.list) if (Math.hypot(w.x - p.x, w.z - p.z) < 2.4) list.push({ x: w.x, z: w.z, reach: 2.4, chat: true, label: 'Bắt chuyện', act: () => { this.speak(w, this.nguoi.line(w)); this.d.sound.talk(); } });
    return list;
  }
  hint(): string | null {
    if (this.xe.driving) return null;
    const x = this.xe.nearest(this.d.player.pos);
    return x ? `F · Lên ${x.spec.name.toLowerCase()}` : null;
  }

  private onEvent(e: XeEvent, x: Xe) {
    const { sound, ui, player } = this.d;
    if (!e) return;
    if (e.kind === 'va') { sound.crash(e.force); return; }
    if (e.kind === 'roi' && x.spec.way !== 'bay' && x.spec.way !== 'luon') { sound.crash(e.force * 0.7); return; }
    if (e.kind === 'chim' && x.spec.way === 'bo') {
      const r = this.xe.roadside(x.body.x, x.body.z);
      sound.pour();
      ui.toast('Xe xuống nước rồi! Bà con kéo giúp lên bờ.');
      Object.assign(x.body, { x: r.x, z: r.z, y: this.d.world.floor(r.x, r.z), heading: r.heading, v: 0, slip: 0, vy: 0, pitch: 0, roll: 0, grounded: true });
      return;
    }
    // Máy bay, diều rơi: người chơi bước ra, máy bay về chỗ cũ.
    const at = { x: x.body.x, z: x.body.z };
    if (e.kind === 'roi' && e.force < 13 && x.spec.way === 'luon') return;
    sound.crash(18);
    this.leave(at);
    player.body.y = Math.max(player.body.y, this.d.world.floor(at.x, at.z));
    this.xe.recall(x);
    ui.toast(e.kind === 'chim' ? 'Rơi xuống biển rồi! Bơi vào bờ thôi, máy bay được kéo về chỗ cũ.' : 'Hạ cánh hơi mạnh! May là không sao. Máy bay được kéo về chỗ cũ.', 4);
  }

  marks(): Mark[] {
    const p = this.d.player.pos;
    return this.xe.parked.filter((x) => x !== this.xe.driving && Math.hypot(x.body.x - p.x, x.body.z - p.z) < 130).map((x) => ({ x: x.body.x, z: x.body.z, kind: 'xe' as const }));
  }

  update(dt: number, time: number, locked: boolean, camera: T.Camera) {
    const { player, input, view, sound, world } = this.d, x = this.xe.driving, pos = player.pos;
    this.horn -= dt;
    if (x) {
      const gas = locked ? 0 : -input.moveZ, up = !locked && input.down('Space'), down = !locked && input.down('ShiftLeft', 'ShiftRight');
      const e = x.step({ gas, steer: locked ? 0 : input.moveX, up, down, boost: this.boost(x, down) }, dt);
      x.draw(dt, time, 1);
      x.solid(false);
      if (!locked && input.hit('KeyH') && x.spec.hum) { sound.horn(); this.horn = 0.6; }
      this.onEvent(e, x);
    }
    const q = this.xe.driving, b = q?.body;
    view.drive = q && b ? { heading: b.heading, speed: b.v, back: q.spec.view, up: Math.max(1.5, q.spec.view * 0.2), tilt: q.spec.way === 'bay' || q.spec.way === 'luon' ? b.pitch : 0 } : null;
    sound.engine(q?.spec.hum ?? 0, b ? Math.abs(b.v) / q!.spec.top : 0);
    this.xe.update(dt, time, pos, camera.position, !q);
    this.nguoi.update(dt, time, pos, q, this.xe.traffic.map((d) => d.xe));
    const lit = [...this.xe.traffic.map((d) => d.xe), ...(q && q.spec.way === 'bo' ? [q] : [])];
    world.land.lights = lit.map((k) => ({ x: k.body.x, y: k.body.y, z: k.body.z, ry: k.body.heading }));
    this.steer(dt, time);
    this.titles(dt);
    $('speed').hidden = !q;
    if (b) { const kmh = String(Math.round(Math.abs(b.v) * 3.6)), up = Math.round(b.y - Math.max(SEA, world.height(b.x, b.z))); if ($('speed').firstElementChild!.textContent !== kmh) $('speed').firstElementChild!.textContent = kmh; $('speed').lastElementChild!.textContent = `km/h${up > 3 ? ` · cao ${up} m` : ''}`; }
    this.bubbles = this.bubbles.filter((k) => (k.left -= dt) > 0 && this.nguoi.list.includes(k.who));
  }
  /** Hệ số tăng tốc, đợt sau thêm ni-tơ và nâng cấp xe. */
  boost = (_x: Xe, _down: boolean) => 1;
  /** Bóng nói của người đi đường, vẽ chung ô với dân làng. */
  bubble(): { text: string; at: T.Vector3 } | null { const b = this.bubbles.at(-1); return b ? { text: b.text, at: V.set(b.who.x, b.who.y + 2.15, b.who.z) } : null; }

  private steer(dt: number, time: number) {
    const p = this.d.player.pos, to = this.pin ?? this.aim;
    if (this.pin && Math.hypot(this.pin.x - p.x, this.pin.z - p.z) < 9) { this.pin = null; this.route = null; this.d.sound.good(); this.d.ui.toast('Tới nơi rồi!'); }
    if ((this.routeWait -= dt) <= 0) { this.routeWait = 0.8; this.route = to && Math.hypot(to.x - p.x, to.z - p.z) > 25 && !(inVillage(p.x, p.z) && inVillage(to.x, to.z)) ? wayTo(p.x, p.z, to.x, to.z) : null; }
    this.beam.visible = !!to && Math.hypot(to.x - p.x, to.z - p.z) > 6;
    if (to) { const y = this.d.world.floor(to.x, to.z); this.beam.position.set(to.x, isWater(to.x, to.z) && y < SEA ? SEA : y, to.z); this.beam.scale.x = this.beam.scale.z = 1 + Math.sin(time * 3) * 0.12; }
  }
  private titles(dt: number) {
    if ((this.regionWait -= dt) > 0) return;
    this.regionWait = 0.5;
    const p = this.d.player.pos, r = regionAt(p.x, p.z), id = r?.id ?? 'khoi';
    if (id === this.region) return;
    const first = this.region === '';
    this.region = id;
    if (first || !r) return;
    const e = $('region');
    e.hidden = true;
    void e.offsetWidth;
    e.firstElementChild!.textContent = r.name; e.lastElementChild!.textContent = r.note;
    e.hidden = false;
    this.onRegion(id as RegionId);
  }
  onRegion = (_: RegionId) => {};
}
const V = new T.Vector3();
