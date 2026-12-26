import * as T from 'three';
import { BIRDS } from '../data/rong';
import { SEA } from '../data/the-gioi';
import { THA_GIAY, THU, thuOf, type Thu, type ThuId } from '../data/thu-cung';
import type { Thing } from '../village/Village';
import { coMau } from '../core/models';
import { soloMesh } from '../world/DaiLuc';
import type { World } from '../world/World';
import { pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

/** Một con thú: thân, chân, đuôi rời nhau; tự chạy theo chủ. */
export class ConThu {
  readonly root = new T.Group();
  readonly spec: Thu;
  private body = new T.Group();
  private legs: T.Mesh[];
  private tail: T.Mesh;
  x = 0; y = 0; z = 0; ry = 0;
  private v = 0;
  private phase = 0;
  private idle = 0;
  private hop = 0;
  constructor(id: ThuId) {
    this.spec = thuOf(id)!;
    this.legs = this.spec.chan.map((p) => { const sau = `thu-${id}-chan-sau`, m = soloMesh(p[2] < 0 && coMau(sau) ? sau : `thu-${id}-chan`); m.position.set(...p); return m; });
    this.tail = soloMesh(`thu-${id}-duoi`); this.tail.position.set(...this.spec.duoi);
    this.body.add(soloMesh(`thu-${id}-than`), this.tail);
    this.root.add(this.body, ...this.legs);
  }
  place(x: number, y: number, z: number, ry = this.ry) { Object.assign(this, { x, y, z, ry, v: 0 }); }
  /** Nhảy cẫng lên khi được vuốt ve. */
  joy() { this.hop = 1.6; }
  /** Bám theo chủ: đứng gần thì ngồi, xa thì chạy, xa quá thì tới thẳng bên cạnh. */
  follow(dt: number, time: number, to: { x: number; y: number; z: number; heading: number }, world: World, under = false) {
    const side = Math.cos(to.heading), back = Math.sin(to.heading), gx = to.x + side * 0.95 - back * 0.7, gz = to.z - back * 0.95 - Math.cos(to.heading) * 0.7, d = Math.hypot(gx - this.x, gz - this.z);
    if (d > 26 || Math.abs(to.y - this.y) > 7) this.place(gx, to.y, gz, to.heading);
    const want = d < 0.5 ? 0 : Math.min(13, d * 3.4);
    this.v += (want - this.v) * Math.min(1, 9 * dt);
    if (want) {
      const a = Math.atan2(gx - this.x, gz - this.z), s = Math.min(d, this.v * dt), [x, z] = world.collision.resolve(this.x + Math.sin(a) * s, this.z + Math.cos(a) * s, 0.24, this.y + 0.3);
      this.x = x; this.z = z; this.turn(a, dt);
    } else if (this.idle > 0.6) this.turn(Math.atan2(to.x - this.x, to.z - this.z), dt * 0.4);
    const floor = world.floor(this.x, this.z, this.y + 1.2), swim = floor < SEA - this.spec.chan[0][1] * 0.8, goal = swim ? (under ? Math.max(floor + 0.3, to.y + 0.5) : SEA - this.spec.chan[0][1] * 0.75) : floor;
    this.y += (goal - this.y) * Math.min(1, (under ? 4 : 14) * dt);
    this.draw(dt, time, swim);
  }
  private turn(a: number, dt: number) { const t = a - this.ry; this.ry += Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-9 * dt)); }
  draw(dt: number, time: number, swim = false) {
    const id = this.spec.id, run = Math.min(1, this.v / 5), duck = this.legs.length === 2;
    this.idle = this.v < 0.4 ? this.idle + dt : 0; this.hop = Math.max(0, this.hop - dt);
    this.phase += (swim ? 7 : this.v * (duck ? 5 : id === 'nghe' ? 2.3 : 3.6)) * dt;
    const sit = !duck && !swim && this.idle > 1.6 && id !== 'nghe' ? Math.min(1, (this.idle - 1.6) * 3) : 0, bounce = this.hop > 0 ? Math.abs(Math.sin(this.hop * 7)) * 0.3 : 0, wave = swim ? 0.7 : run;
    this.root.position.set(this.x, this.y + bounce + Math.abs(Math.sin(this.phase)) * 0.05 * run, this.z); this.root.rotation.y = this.ry;
    this.body.rotation.set(-0.42 * sit + Math.sin(this.phase * 2) * 0.05 * run, 0, duck ? Math.sin(this.phase) * 0.16 * wave : 0);
    this.body.position.y = sit * (id === 'meo' ? -0.03 : -0.05) + Math.sin(time * 2.4) * 0.006;
    this.legs.forEach((m, i) => { const p = this.phase + (duck ? i * Math.PI : i === 0 || i === 3 ? 0 : Math.PI), rear = i > 1; m.rotation.x = Math.sin(p) * (duck ? 0.75 : 0.85) * wave - (rear ? 1.35 : 0.12) * sit; m.position.y = this.spec.chan[i][1] - (rear ? sit * this.spec.chan[i][1] * 0.72 : 0); });
    this.tail.rotation.set(id === 'cho' ? 0.2 : 0, 0, 0);
    if (id === 'cho') this.tail.rotation.z = Math.sin(time * (this.hop > 0 ? 26 : 13)) * 0.55; else if (id === 'vit') this.tail.rotation.y = Math.sin(time * 9) * (this.idle > 1 ? 0.3 : 0.1); else this.tail.rotation.z = Math.sin(time * 1.9) * 0.3;
  }
}

/** Nhận nuôi và dẫn thú cưng theo; bấm V để vuốt ve. */
export class ThuCung implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = THU.map((t) => ({ name: `Nhận nuôi ${t.loai.toLowerCase()} ${t.name}`, note: t.tai, x: t.x, z: t.z }));
  busy = false;
  private stray = new Map<ThuId, ConThu>();
  private pet: ConThu | null = null;
  private hearts: { m: T.Sprite; t: number }[] = [];
  private skin: T.SpriteMaterial;
  private sniff = 6;
  private told = -1;
  constructor(private w: TheGioi) {
    for (const t of THU) { const c = new ConThu(t.id); c.place(t.x, w.d.world.floor(t.x, t.z), t.z, 1); this.stray.set(t.id, c); this.group.add(c.root); }
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 64; g.fillStyle = '#ff5c7a'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-8, 28, 10, 2, 32, 20); g.bezierCurveTo(54, 2, 72, 28, 32, 56); g.fill();
    this.skin = new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  get id(): ThuId | '' { return this.w.state.rong.theo; }
  hook() { return false; }
  hud() { return null; }
  things(): Thing[] {
    const { player, ui, sound } = this.w.d, p = player.pos, own = this.w.state.rong.thu;
    if (this.w.driving) return [];
    return THU.filter((t) => !own.includes(t.id) && Math.hypot(t.x - p.x, t.z - p.z) < 3.2).map((t) => ({ x: t.x, z: t.z, reach: 3.2, weight: 2, label: `Nhận nuôi ${t.loai.toLowerCase()} ${t.name}, ${t.price} xu`, act: () => {
      if (!this.w.send({ type: 'nhan-nuoi', id: t.id })) { sound.bad(); return ui.toast(`Cần ${t.price} xu để làm chuồng và mua đồ ăn cho ${t.name}.`, 3); }
      const c = this.stray.get(t.id)!; this.swap(); this.pet?.place(c.x, c.y, c.z, c.ry); this.pet?.joy(); sound.win(); sound.pet(t.id); this.love();
      ui.toast(`${t.name} về nhà với bạn rồi! ${t.tai}. Bấm V để vuốt ve.`, 5);
    } }));
  }
  /** Danh sách trong điện thoại: dẫn con nào đi, cho con nào ở nhà. */
  list() {
    const w = this.w, r = w.state.rong;
    w.picker('Thú cưng', r.thu.length ? 'Mỗi lần dẫn một con theo. Bấm V để vuốt ve nó.' : 'Bạn chưa nuôi con nào. Tới tận nơi để nhận nuôi nhé.', THU.map((t) => (r.thu.includes(t.id)
      ? { text: `${t.loai} ${t.name}`, note: t.tai, tag: r.theo === t.id ? 'Cho ở nhà' : 'Dẫn theo', act: () => { w.send({ type: 'dan-thu', id: r.theo === t.id ? '' : t.id }); this.swap(); w.closePicker(); if (this.id) w.d.sound.pet(this.id); } }
      : { text: `${t.loai} ${t.name}`, note: `${t.note}. Giá ${t.price} xu`, tag: 'Dẫn đường', act: () => { w.closePicker(); w.pinTo({ x: t.x, z: t.z }); w.d.ui.toast(`Đã ghim chỗ ${t.name}.`, 2); } })));
  }
  private swap() {
    this.pet?.root.removeFromParent(); this.pet = null;
    if (this.id) { const { player } = this.w.d; this.pet = new ConThu(this.id); this.pet.place(player.pos.x + 1, player.pos.y, player.pos.z + 1); this.group.add(this.pet.root); }
    this.w.dress();
  }
  private love() { for (let i = 0; i < 6 && this.pet; i++) { const m = new T.Sprite(this.skin); m.position.set(this.pet.x + Math.random() - 0.5, this.pet.y + 0.7 + Math.random() * 0.3, this.pet.z + Math.random() - 0.5); m.scale.setScalar(0.16 + Math.random() * 0.12); this.hearts.push({ m, t: Math.random() * -0.4 }); this.group.add(m); } }
  private stroke() {
    const c = this.pet; if (!c?.root.visible) return;
    c.joy(); this.love(); this.w.d.sound.pet(c.spec.id); this.w.d.ui.toast(pick(c.spec.chao), 2);
  }
  /** Chó đánh hơi chim Lạc, mèo tha xu. */
  private help(dt: number) {
    const { player, sound, ui } = this.w.d, r = this.w.state.rong, p = player.pos;
    if ((this.sniff -= dt) > 0) return;
    this.sniff = 4;
    if (r.theo === 'meo' && r.time - r.tha >= THA_GIAY) { const was = this.w.state.coins; if (this.w.send({ type: 'thu-tha' })) { this.pet!.joy(); sound.pet('meo'); sound.coin(); ui.toast(`Mun tha về +${this.w.state.coins - was} xu. Đừng hỏi nó lấy ở đâu.`, 3); } }
    if (r.theo !== 'cho') return;
    let best = -1, k = 120;
    BIRDS.forEach(([x, z], i) => { const d = Math.hypot(x - p.x, z - p.z); if (!r.birds.includes(i) && d < k) { k = d; best = i; } });
    if (best < 0 || best === this.told) return;
    this.told = best;
    const dx = BIRDS[best][0] - p.x, dz = BIRDS[best][1] - p.z, way = [Math.abs(dz) > Math.abs(dx) * 0.4 ? (dz < 0 ? 'bắc' : 'nam') : '', Math.abs(dx) > Math.abs(dz) * 0.4 ? (dx < 0 ? 'tây' : 'đông') : ''].filter(Boolean).join(' ');
    this.pet!.joy(); sound.pet('cho'); ui.toast(`Gâu gâu! Vàng đánh hơi thấy chim Lạc ở phía ${way}, cách chừng ${Math.round(k)} mét.`, 4);
  }
  update(dt: number, time: number) {
    const { player, world, input } = this.w.d, p = player.pos, own = this.w.state.rong.thu;
    if ((this.pet?.spec.id ?? '') !== this.id) this.swap();
    for (const [id, c] of this.stray) { const d = Math.hypot(c.x - p.x, c.z - p.z); c.root.visible = !own.includes(id) && d < 80; if (c.root.visible) { if (d < 7) c.ry = Math.atan2(p.x - c.x, p.z - c.z); c.draw(dt, time); } }
    const c = this.pet;
    if (c) {
      const away = !!this.w.driving || player.chute || player.busy, under = !!player.body.under;
      c.root.visible = !away && (!under || c.spec.id === 'vit') && player.root.visible;
      if (!away) { c.follow(dt, time, { x: p.x, y: p.y, z: p.z, heading: player.body.heading }, world, under && c.spec.id === 'vit'); this.help(dt); }
      if (input.hit('KeyV') && !this.w.busy) this.stroke();
    }
    this.hearts = this.hearts.filter((h) => { h.t += dt; h.m.visible = h.t > 0; h.m.position.y += dt * 0.7; h.m.material.opacity = 1; if (h.t > 1.3) h.m.removeFromParent(); return h.t <= 1.3; });
  }
}
