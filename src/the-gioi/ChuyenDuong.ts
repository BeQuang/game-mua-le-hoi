import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { regionAt } from '../data/the-gioi';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import { clockText, follow, pick, trail, type Trail } from './chung';
import type { TheGioi } from './TheGioi';

export type ChuyenId = 'vit' | 'cuoi' | 'chay' | 'bong' | 'den' | 'ufo';
export interface Cho { x: number; z: number; ry: number }
/** Tìm chỗ trên lề đường cách (x, z) trong khoảng [gần, xa] mét. */
export type TimCho = (gan: number, xa: number, x: number, z: number) => Cho | null;
const goc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Một chuyện dọc đường tự lo phần của mình. `chay` trả về true là xong việc, chuỗi chữ là hỏng việc. */
export abstract class Chuyen {
  readonly group = new T.Group();
  /** Đã nhận việc chưa. */
  nhan = false;
  protected ai: Person[] = [];
  constructor(protected w: TheGioi, readonly cho: Cho) {}
  abstract readonly dich: { x: number; z: number } | null;
  abstract hud(): string;
  abstract viec(): Thing[];
  abstract chay(dt: number, time: number): true | string | void;
  /** Chỗ đặt dấu trên bản đồ. */
  get noi(): { x: number; z: number } { return this.cho; }
  protected get p() { return this.w.d.player.pos; }
  protected xa(x: number, z: number) { return Math.hypot(this.p.x - x, this.p.z - z); }
  protected san(x: number, z: number) { return this.w.d.world.floor(x, z); }
  protected nguoi(x: number, z: number, nho = false) {
    const p = new Person(pick(looksFor(regionAt(x, z)?.id))); if (nho) p.scale.setScalar(0.62);
    p.position.set(x, this.san(x, z), z); this.ai.push(p); this.group.add(p); return p;
  }
  protected nhin(q: Person, time: number, vay: boolean, dt: number) { q.pose(0, 0); if (vay) q.wave(time); q.rotation.y += goc(Math.atan2(this.p.x - q.position.x, this.p.z - q.position.z) - q.rotation.y) * Math.min(1, 5 * dt); }
  protected nut(x: number, z: number, reach: number, label: string, act: () => void): Thing { return { x, z, reach, weight: 3, label, act }; }
  bo() { for (const p of this.ai) p.dispose(); this.group.removeFromParent(); }
}

/** Đàn vịt con ra giữa đường: đi phía sau để lùa cả đàn vào vòng xanh. */
class LuaVit extends Chuyen {
  dich; private con: { m: T.Mesh; x: number; z: number; ry: number; t: number }[] = []; private con_lai = 100;
  constructor(w: TheGioi, cho: Cho, tim: TimCho) {
    super(w, cho); this.dich = tim(26, 46, cho.x, cho.z)!; if (!this.dich) return;
    for (let i = 0; i < 8; i++) { const m = soloMesh('vit-con'), a = i * 0.785, r = 1 + (i % 3) * 0.6; m.scale.setScalar(1.5); this.group.add(m); this.con.push({ m, x: cho.x + Math.sin(a) * r, z: cho.z + Math.cos(a) * r, ry: a, t: i }); }
    this.nguoi(this.dich.x + Math.cos(this.dich.ry) * 2, this.dich.z - Math.sin(this.dich.ry) * 2);
  }
  get noi() { return this.con[0] ?? this.cho; }
  private get vao() { return this.con.filter((c) => Math.hypot(c.x - this.dich.x, c.z - this.dich.z) < 5).length; }
  hud() { return `đi phía sau để lùa vịt về vòng xanh · ${this.vao}/8 con · còn ${clockText(this.con_lai)}`; }
  viec() { return this.nhan ? [] : [this.nut(this.cho.x, this.cho.z, 5, 'Lùa vịt về giùm', () => { this.nhan = true; this.w.d.sound.cluck(); })]; }
  chay(dt: number, time: number) {
    const mx = this.con.reduce((s, c) => s + c.x, 0) / 8, mz = this.con.reduce((s, c) => s + c.z, 0) / 8, { world, sound } = this.w.d;
    for (const c of this.con) {
      // Người tới gần thì chạy ra xa, lạc đàn thì quay về với đàn, sát nhau quá thì tránh.
      let vx = 0, vz = 0; const dx = c.x - this.p.x, dz = c.z - this.p.z, d = Math.hypot(dx, dz) || 1, trong = Math.hypot(c.x - this.dich.x, c.z - this.dich.z) < 3.6;
      if (this.nhan && d < 5.5 && !trong) { const k = (5.5 - d) * 1.5; vx += (dx / d) * k; vz += (dz / d) * k; }
      const gx = mx - c.x, gz = mz - c.z, g = Math.hypot(gx, gz); if (g > 1.3 && !trong) { vx += (gx / g) * 1.1; vz += (gz / g) * 1.1; }
      for (const o of this.con) if (o !== c) { const ox = c.x - o.x, oz = c.z - o.z, l = Math.hypot(ox, oz) || 1; if (l < 0.75) { vx += (ox / l) * 1.6; vz += (oz / l) * 1.6; } }
      const v = Math.hypot(vx, vz), k = v > 3.6 ? 3.6 / v : 1; c.t += dt * (2 + v * 3);
      if (v > 0.35) { [c.x, c.z] = world.collision.resolve(c.x + vx * k * dt, c.z + vz * k * dt, 0.25, world.floor(c.x, c.z)); c.ry += goc(Math.atan2(vx, vz) - c.ry) * Math.min(1, 8 * dt); }
      c.m.position.set(c.x, this.san(c.x, c.z) + Math.abs(Math.sin(c.t * 2.2)) * (v > 0.35 ? 0.08 : 0), c.z); c.m.rotation.set(0, c.ry, v > 0.35 ? Math.sin(c.t * 2.2) * 0.14 : 0);
    }
    this.nhin(this.ai[0], time, true, dt); if (!this.nhan) return;
    if (Math.floor(time) % 4 === 0 && Math.floor(time) !== Math.floor(time - dt)) sound.cluck();
    if (this.vao === 8) return true; if ((this.con_lai -= dt) <= 0) return 'Trời tối, bác chủ ra lùa nốt đàn vịt rồi.'; if (this.xa(mx, mz) > 90) return 'Đàn vịt đi đâu mất rồi...';
  }
}

/** Xe rước dâu làm rơi bó hoa: nhặt lên rồi đuổi theo trả cô dâu. */
class RuocDau extends Chuyen {
  private xe: Xe | null = null; private duong: Trail; private at = 0; private v = 0; private hoa: T.Mesh; private con = 95;
  constructor(w: TheGioi, cho: Cho, tim: TimCho) {
    super(w, cho); const to = tim(520, 900, cho.x, cho.z); this.duong = to ? trail([[cho.x, cho.z], [to.x, to.z]], 'bo') : { path: [], far: [0] };
    this.hoa = soloMesh('bo-hoa'); this.hoa.scale.setScalar(1.6); this.hoa.position.set(cho.x, this.san(cho.x, cho.z) + 0.9, cho.z); this.group.add(this.hoa);
    if (this.duong.path.length > 2) { this.at = 55; const a = this.duong.path[1]; this.xe = w.xe.add('xe-con', a.x, a.z, 0, '#fffaf0'); this.xe.guard = true; this.xe.root.add(soloMesh('hoa-xe')); }
  }
  get dich() { return this.nhan && this.xe ? this.xe.body : null; }
  get ok() { return !!this.xe; }
  hud() { return `đuổi theo xe cưới, còn ${Math.round(this.xa(this.xe!.body.x, this.xe!.body.z))} m · ${clockText(this.con)}`; }
  viec() { return this.nhan ? [] : [this.nut(this.cho.x, this.cho.z, this.w.driving ? 7 : 3, 'Nhặt bó hoa cô dâu làm rơi', () => { this.nhan = true; this.hoa.visible = false; this.w.d.sound.coin(); this.w.d.ui.toast('Xe cưới mới chạy qua thôi, đuổi theo trả bó hoa!', 3); })]; }
  chay(dt: number, time: number) {
    const x = this.xe!; this.hoa.rotation.y = time * 1.4;
    if (!this.nhan) { follow(this.w, x, this.duong, this.at, 0, 1.8, dt, time); return; }
    const d = this.xa(x.body.x, x.body.z); this.v += ((d > 160 ? 8 : 14) - this.v) * Math.min(1, dt); this.at += this.v * dt; this.con -= dt;
    follow(this.w, x, this.duong, this.at, this.v, 1.8, dt, time);
    if (d < 8.5) { this.w.celebrate(); this.w.d.sound.horn(); return true; }
    if (this.con <= 0 || this.at >= this.duong.far.at(-1)! - 3) return 'Xe cưới tới nhà trai mất rồi. Bó hoa này đành cắm ở nhà vậy.';
  }
  bo() { if (this.xe) this.w.xe.remove(this.xe); super.bo(); }
}

/** Đống rơm bén lửa: tạt nước từng ngọn trước khi cháy lan. */
class DapLua extends Chuyen {
  dich = null; private lua: { m: T.Mesh; x: number; z: number; suc: number }[] = []; private con = 45; private giot: { m: T.Mesh; t: number }[] = [];
  constructor(w: TheGioi, cho: Cho) {
    super(w, cho); const rom = soloMesh('dong-rom'); rom.position.set(cho.x, this.san(cho.x, cho.z), cho.z); rom.scale.setScalar(0.8); this.group.add(rom);
    for (let i = 0; i < 6; i++) { const a = i * 1.047, r = i % 2 ? 4.6 : 2.6, [x, z] = w.d.world.collision.resolve(cho.x + Math.sin(a) * r, cho.z + Math.cos(a) * r, 0.5, this.san(cho.x, cho.z)), m = soloMesh('ngon-lua'); m.castShadow = false; m.position.set(x, this.san(x, z), z); this.group.add(m); this.lua.push({ m, x, z, suc: 3 }); }
    this.nguoi(cho.x + 7.5, cho.z); this.nguoi(cho.x - 7, cho.z + 2);
  }
  private get chua() { return this.lua.filter((l) => l.suc > 0); }
  hud() { return `còn ${this.chua.length} ngọn lửa · bấm E liên tục để tạt nước · ${clockText(this.con)}`; }
  viec() {
    const l = this.chua.sort((a, b) => this.xa(a.x, a.z) - this.xa(b.x, b.z))[0];
    return l ? [this.nut(l.x, l.z, 3.4, this.nhan ? 'Tạt nước!' : 'Dập lửa giúp', () => {
      this.nhan = true; l.suc = Math.max(0, l.suc - 1); this.w.d.sound.pour();
      for (let i = 0; i < 5; i++) { const m = soloMesh('bong-nuoc'); m.scale.setScalar(0.6); m.position.set(l.x + (Math.random() - 0.5) * 1.4, l.m.position.y + 1.6 + Math.random() * 0.6, l.z + (Math.random() - 0.5) * 1.4); this.group.add(m); this.giot.push({ m, t: 0.5 }); }
    })] : [];
  }
  chay(dt: number, time: number) {
    for (const [i, l] of this.lua.entries()) { if (this.nhan && l.suc > 0) l.suc = Math.min(3, l.suc + dt * 0.14); const k = l.suc / 3; l.m.visible = l.suc > 0; l.m.scale.set(0.55 + k * 0.6, (0.5 + k * 0.7) * (1 + Math.sin(time * 13 + i * 2) * 0.12), 0.55 + k * 0.6); l.m.rotation.y = time * 2 + i; }
    this.giot = this.giot.filter((g) => { g.t -= dt; g.m.position.y -= dt * 3.4; if (g.t > 0) return true; g.m.removeFromParent(); return false; });
    for (const q of this.ai) this.nhin(q, time, true, dt); if (!this.nhan) return;
    if (!this.chua.length) return true; if ((this.con -= dt) <= 0) return 'Bà con cả xóm chạy ra dập xong rồi. Lần sau nhanh tay hơn nhé!'; if (this.xa(this.cho.x, this.cho.z) > 60) return 'Bà con tự dập được rồi.';
  }
}

/** Chùm bóng bay của bé tuột tay: nhảy lên chụp dây trước khi bay mất. */
class BongBay extends Chuyen {
  private x; private z; private cao = 2.15; private m: T.Mesh;
  constructor(w: TheGioi, cho: Cho) { super(w, cho); this.x = cho.x; this.z = cho.z; this.m = soloMesh('chum-bong'); this.group.add(this.m); this.nguoi(cho.x + 1.2, cho.z, true); this.nhan = false; }
  dich = null;
  get noi() { return { x: this.x, z: this.z }; }
  hud() { return 'chạy theo chùm bóng, bấm Space nhảy lên chụp dây'; }
  viec() { return []; }
  chay(dt: number, time: number) {
    const dat = this.san(this.x, this.z);
    if (!this.nhan) { if (this.xa(this.x, this.z) < 14) { this.nhan = true; this.w.d.ui.say('Bé', ['Bóng của con! Cô chú nhảy lên chụp giùm con với!'], () => {}); } } else if (!this.w.d.ui.talking) {
      const g = this.cho.ry; this.x += Math.sin(g) * 1.7 * dt + Math.cos(time * 0.7) * 0.5 * dt; this.z += Math.cos(g) * 1.7 * dt - Math.sin(time * 0.9) * 0.5 * dt; this.cao += dt * 0.03;
    }
    const y = Math.max(dat, this.p.y - 1.5) + this.cao + Math.sin(time * 1.8) * 0.12; this.m.position.set(this.x, y, this.z); this.m.rotation.set(Math.sin(time * 1.3) * 0.12, time * 0.3, Math.cos(time * 1.1) * 0.12);
    this.nhin(this.ai[0], time, true, dt);
    if (this.nhan && this.xa(this.x, this.z) < 1.35 && this.p.y + 1.75 > y && !this.w.driving) return true;
    if (this.cao > 3.1 || (this.nhan && this.xa(this.x, this.z) > 70)) return 'Bóng bay lên trời mất rồi. Bé vẫy tay chào tạm biệt.';
  }
}

/** Đêm thả đèn trời: góp một chiếc đèn, một điều ước. */
class DenTroi extends Chuyen {
  dich = null; private den: { m: T.Mesh; cho: number; x: number; z: number }[] = []; private t = 0;
  constructor(w: TheGioi, cho: Cho) {
    super(w, cho); for (let i = 0; i < 7; i++) { const a = i * 0.9, [x, z] = w.d.world.collision.resolve(cho.x + Math.sin(a) * 4, cho.z + Math.cos(a) * 4, 0.4, this.san(cho.x, cho.z)); this.nguoi(x, z, i % 3 === 0); }
    for (let i = 0; i < 26; i++) { const m = soloMesh('den-troi'), a = i * 2.4, r = 1.2 + Math.sqrt(i) * 1.7; m.castShadow = false; this.group.add(m); this.den.push({ m, cho: i < 7 ? 0 : i * 0.42, x: cho.x + Math.sin(a) * r, z: cho.z + Math.cos(a) * r }); }
  }
  hud() { return 'ngước lên nhìn đèn bay'; }
  viec() {
    if (this.nhan) return []; const w = this.w, uoc = (text: string, loi: string) => ({ text, tag: 'Ước', act: () => { w.closePicker(); this.nhan = true; w.d.sound.good(); w.d.ui.toast(loi, 5); } });
    return [this.nut(this.cho.x, this.cho.z, 5, 'Thả một chiếc đèn trời', () => w.picker('Đèn trời', 'Viết điều ước lên giấy rồi châm lửa. Bạn ước gì?', [uoc('Cả nhà khoẻ mạnh', 'Đèn của bạn bay lên cao nhất, đứng gió.'), uoc('Được gặp lại bạn cũ', 'Có người bên kia cánh đồng cũng vừa thả một chiếc.'), uoc('Trúng một mẻ cá to', 'Chú câu cá đứng cạnh gật gù: tôi cũng vậy.')]))];
  }
  chay(dt: number, time: number) {
    if (this.nhan) this.t += dt;
    for (const [i, d] of this.den.entries()) { const t = this.t - d.cho; d.m.visible = i < 7 || t > 0; const h = Math.max(0, t), y = this.san(d.x, d.z) + 1.1 + h * (0.8 + (i % 5) * 0.1) + (h > 6 ? (h - 6) * 0.5 : 0); d.m.position.set(d.x + Math.sin(time * 0.4 + i) * h * 0.12 + h * 0.35, y, d.z + Math.cos(time * 0.33 + i * 2) * h * 0.12); d.m.rotation.y = time * 0.3 + i; }
    for (const q of this.ai) { q.pose(0, 0); if (this.nhan) q.wave(time + q.position.x); q.rotation.y += goc(Math.atan2(this.cho.x - q.position.x, this.cho.z - q.position.z) - q.rotation.y) * Math.min(1, 4 * dt); }
    if (this.t > 26) return true; if (this.nhan && this.xa(this.cho.x, this.cho.z) > 120) return true;
  }
}

/** Đốm sáng lạ giữa đêm: bước vào cột sáng thì bị hút lên, thả ra từ trên cao với một chiếc dù. */
class DiaBay extends Chuyen {
  dich = null; private tau = soloMesh('dia-bay'); private cot: T.Mesh; private hut = 0; private di = 0;
  constructor(w: TheGioi, cho: Cho) {
    super(w, cho); this.cot = new T.Mesh(new T.CylinderGeometry(0.9, 3, 15, 28, 1, true).translate(0, 7.5, 0), new T.MeshBasicMaterial({ color: '#9dffe4', transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false, fog: false }));
    this.cot.position.set(cho.x, this.san(cho.x, cho.z), cho.z); this.tau.castShadow = false; this.group.add(this.tau, this.cot);
  }
  hud() { return 'bạn đang bay lên...'; }
  viec() { return []; }
  chay(dt: number, time: number) {
    const y = this.san(this.cho.x, this.cho.z), { player, sound, ui } = this.w.d; this.tau.rotation.set(Math.sin(time) * 0.05, time * 0.9, Math.cos(time * 0.8) * 0.05);
    this.tau.position.set(this.cho.x + this.di * this.di * 9, y + 14.6 + Math.sin(time * 1.4) * 0.3 + this.di * this.di * 14, this.cho.z); this.cot.visible = !this.di; (this.cot.material as T.MeshBasicMaterial).opacity = 0.24 + Math.sin(time * 5) * 0.06;
    if (this.di) { this.di += dt; return this.di > 2.6 ? true : undefined; }
    if (!this.nhan) { if (Math.floor(time * 1.5) !== Math.floor((time - dt) * 1.5) && this.xa(this.cho.x, this.cho.z) < 70) sound.box(Math.floor(time * 1.5) * 5); if (!this.w.driving && !player.chute && !player.busy && this.xa(this.cho.x, this.cho.z) < 2.5) { this.nhan = true; player.busy = true; sound.whistle(); } return; }
    this.hut += dt; player.hold(this.cho.x, y + this.hut * 4.2, this.cho.z, time * 2.4);
    if (this.hut < 3.1) return; const b = player.body; player.busy = false;
    Object.assign(b, { x: this.cho.x, z: this.cho.z, y: y + 170, vy: 0, grounded: false }); player.chute = true; this.di = 0.01; sound.pour(); ui.toast('Họ xem bạn một lát rồi thả ra. Có dù đàng hoàng, còn dúi vào túi ít xu.', 5);
  }
  bo() { if (this.nhan && !this.di) this.w.d.player.busy = false; super.bo(); }
}

/** Dựng một chuyện mới; null là chỗ này không hợp. */
export function moChuyen(id: ChuyenId, w: TheGioi, cho: Cho, tim: TimCho): Chuyen | null {
  if (id === 'vit') { const c = new LuaVit(w, cho, tim); return c.dich ? c : null; }
  if (id === 'cuoi') { const c = new RuocDau(w, cho, tim); return c.ok ? c : (c.bo(), null); }
  return id === 'chay' ? new DapLua(w, cho) : id === 'bong' ? new BongBay(w, cho) : id === 'den' ? new DenTroi(w, cho) : new DiaBay(w, cho);
}
