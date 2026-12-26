import * as T from 'three';
import { FINE, heroOf } from '../data/rong';
import { regionAt } from '../data/the-gioi';
import { Person, type Look } from '../entities/Person';
import { wayTo, type Line } from '../shared/chi-duong';
import { field, inVillage } from '../shared/dia-hinh';
import { buocTruyNa, canTron, dungNguoi, moiTruyNa, TAM, trongTam, type NhanDang, type TruyNa } from '../shared/truy-na';
import { angle } from '../shared/xe';
import type { Mark } from '../ban-do';
import type { Xe } from '../world/XeCo';
import type { TheGioi } from './TheGioi';

/** Công an chạy bộ: xuống xe khi người chơi đi bộ. */
interface Chien { p: Person; x: number; y: number; z: number; ry: number; phase: number; ve: boolean }
interface Unit { xe: Xe; way: Line; wait: number; stuck: number; back: number; /** Đang nhìn thấy người chơi. */ thay: boolean; nhin: number; /** Chỗ đang lục soát. */ den: { x: number; z: number } | null; doi: number; chien: Chien | null; /** Xe chắn đường, đứng yên. */ chan?: boolean }

const CANH_PHUC: Look = { top: '#2f7a48', bottom: '#2a5a3a', hat: 'luoi-trai', hatColor: '#2f7a48' };
/** Vừa có người báo tin thì công an biết chỗ bạn thêm chừng này giây, đủ để xe đầu tiên chạy tới. */
const BAO_TIN = 5;
const $ = (id: string) => document.getElementById(id)!;

/** Truy nã 1 đến 5 sao. Công an phải nhìn thấy mới đuổi được; khuất mắt thì họ lục soát trong một vòng tròn, tìm đúng xe và đúng áo đã thấy. */
export class TruyDuoi {
  readonly group = new T.Group();
  heat = 0;
  /** Bộ đồ đang mặc, do `TheGioi.dress` ghi vào. */
  ao = '';
  tn: TruyNa | null = null;
  private units: Unit[] = [];
  private heli: Xe | null = null;
  private hold = 0;
  private siren = 0;
  private chanCho = 9;
  private tan = 0;
  private nhac = { xe: false, ao: false, khuat: false };
  constructor(private w: TheGioi) {}
  get stars() { return Math.ceil(Math.max(0, this.heat - 0.4)); }
  /** Công an đang nhìn thấy người chơi. */
  get thay() { return !!this.tn?.thay && this.stars > 0; }
  private get nay(): NhanDang { return { xe: this.w.driving?.dang ?? '', ao: this.ao }; }

  /** Làm chuyện không hay: cộng thêm mức truy nã. */
  add(k: number, why?: string) { if (this.w.vui?.phim.busy || this.w.vui?.loa.busy) return;
    if ((this.w.xe.siren && k < 0.6) || this.w.dua.active || this.w.truyen.chasing || inVillage(this.w.d.player.pos.x, this.w.d.player.pos.z)) return;
    const was = this.stars, p = this.w.d.player.pos;
    this.heat = Math.min(5, this.heat + k * (1 - (this.w.driving ? this.w.luyen.bac('lai') * 0.03 : 0)));
    if (!this.stars) return;
    // Có người báo: công an biết ngay chỗ và dáng vẻ hiện giờ.
    if (!this.tn) this.moi(); else if (k >= 0.4) buocTruyNa(this.tn, true, p.x, p.z, this.nay, this.stars, 0);
    if (this.stars > was) { this.w.d.sound.whistle(); this.w.d.ui.toast(was ? 'Công an gọi thêm người!' : `${why ?? 'Bị ghi biển số rồi!'} Chạy khuất mắt công an, rồi đổi xe hoặc thay áo cho mau hết tội.`, 5); }
  }
  private moi() { const p = this.w.d.player.pos; this.tn = moiTruyNa(p.x, p.z, this.nay, this.stars); this.tn.mat = -BAO_TIN; this.nhac = { xe: false, ao: false, khuat: false }; this.tan = 0; this.chanCho = 9; }
  /** Xoá sạch ngay lập tức. */
  clear() { this.heat = 0; this.tn = null; this.hold = 0; for (const u of this.units) this.bo(u); this.units = []; if (this.heli) { this.w.xe.remove(this.heli); this.heli = null; } }
  private bo(u: Unit) { this.catChien(u); this.w.xe.remove(u.xe); }
  private catChien(u: Unit) { if (u.chien) { u.chien.p.removeFromParent(); u.chien.p.dispose(); u.chien = null; } }

  /** Vừa lên xe khác, sơn xe hoặc thay áo. Khuất mắt thì công an không còn nhận ra. */
  doiDang(gi: 'xe' | 'ao') {
    const t = this.tn; if (!t || !this.stars) return;
    const { ui, sound } = this.w.d;
    if (t.thay) { if (!dungNguoi(t.ho, this.nay)) ui.toast(gi === 'xe' ? 'Công an thấy bạn đổi xe rồi! Chạy khuất mắt đã rồi hãy đổi.' : 'Công an thấy bạn thay áo rồi! Chạy khuất mắt đã rồi hãy thay.', 4); return; }
    if (dungNguoi(t.ho, this.nay) || this.nhac[gi]) return;
    this.nhac[gi] = true; sound.good();
    ui.toast(gi === 'xe' ? 'Đổi xe rồi! Công an vẫn tìm chiếc cũ. Đừng lại gần họ, vài giây nữa là hết tội.' : 'Thay áo rồi! Công an vẫn tìm bộ đồ cũ. Đi bộ thong thả, vài giây nữa là hết tội.', 4.5);
  }

  private spawn() {
    const p = this.w.d.player.pos, t = this.tn!, eye = this.w.d.view.camera, look = eye.getWorldDirection(new T.Vector3()), c = t.thay ? p : t;
    const spots = field().roads.filter((r) => !r.a.startsWith('lang')).flatMap((r) => r.line.filter((s) => !s.bridge).map((s) => ({ s, d: Math.hypot(s.x - p.x, s.z - p.z), c: Math.hypot(s.x - c.x, s.z - c.z) }))).filter((q) => q.d > (t.thay ? 55 : 80) && q.c < 150);
    const hidden = spots.filter((q) => (q.s.x - eye.position.x) * look.x + (q.s.z - eye.position.z) * look.z < 0 || q.d > 110), q = (hidden.length ? hidden : spots)[Math.floor(Math.random() * (hidden.length || spots.length))];
    if (!q) return;
    const face = Math.atan2(c.x - q.s.x, c.z - q.s.z), along = Math.atan2(q.s.tx, q.s.tz);
    this.them(q.s.x, q.s.z, Math.cos(face - along) > 0 ? along : along + Math.PI);
  }
  private them(x: number, z: number, ry: number): Unit {
    const xe = this.w.xe.add('xe-cong-an', x, z, ry); xe.guard = true;
    const u: Unit = { xe, way: [], wait: 0, stuck: 0, back: 0, thay: false, nhin: 0, den: null, doi: 0, chien: null };
    this.units.push(u); return u;
  }
  /** Từ ba sao: hai xe chắn ngang đường phía trước. */
  private chanDuong(b: { x: number; z: number; heading: number }) {
    const sin = Math.sin(b.heading), cos = Math.cos(b.heading); let best: { x: number; z: number; tx: number; tz: number } | null = null, w = 0, k = 1e9;
    for (const r of field().roads) { if (r.a.startsWith('lang') || r.kind === 'dat' || r.kind === 'gach') continue; for (const s of r.line) { if (s.bridge) continue; const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz); if (d < 85 || d > 135) continue; const f = (dx * sin + dz * cos) / d; if (f < 0.9) continue; const c = Math.abs(d - 105) + (1 - f) * 300; if (c < k) { k = c; best = s; w = r.w; } } }
    if (!best) return false;
    const ry = Math.atan2(best.tx, best.tz) + Math.PI / 2;
    // Chừa một khe bên lề để người lái khéo vẫn lách qua được.
    for (const e of w > 7 ? [-0.16, 0.34] : [0]) { const u = this.them(best.x - best.tz * w * e, best.z + best.tx * w * e, ry + (Math.random() - 0.5) * 0.3); u.chan = true; }
    return true;
  }

  /** Nhà cửa có che giữa hai điểm không. */
  private che(x: number, y: number, z: number, p: T.Vector3) {
    const c = this.w.d.world.collision, d = Math.hypot(p.x - x, p.z - z), n = Math.ceil(d / 1.6), q = { x: 0, y: 0, z: 0 };
    for (let i = 1; i < n; i++) { const k = i / n; q.x = x + (p.x - x) * k; q.y = y + (p.y + 1.3 - y) * k; q.z = z + (p.z - z) * k; if (c.insideBox(q) || (i % 4 === 0 && this.w.d.world.height(q.x, q.z) > q.y + 0.3)) return true; }
    return false;
  }
  /** Người ở (x, y, z) quay mặt hướng `ry` có thấy và nhận ra người chơi không. */
  private nhin(x: number, y: number, z: number, ry: number) {
    const p = this.w.d.player.pos, t = this.tn!, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), toi = (this.w.dark ? 0.75 : 1) * (1 - Math.min(0.25, this.w.mua * 0.3));
    if (this.w.d.player.body.under || (d > TAM.gia && !dungNguoi(t.ho, this.nay))) return false;
    return trongTam(dx, dz, ry, toi) && !this.che(x, y + 1.5, z, p);
  }

  private chase(u: Unit, dt: number, time: number) {
    const b = u.xe.body, t = this.tn, p = this.w.d.player.pos, xe = this.w.driving, d = Math.hypot(p.x - b.x, p.z - b.z), duoi = !!t?.thay;
    if (u.xe.chim >= 0 || u.xe.ben <= 0) { if (u.xe.ben <= 0 && u.xe.chim < 0) u.xe.draw(dt, time); u.thay = false; this.chay(u, dt, time); return; }
    if (t && (u.nhin -= dt) <= 0) { u.nhin = 0.18 + Math.random() * 0.08; const c = u.chien; u.thay = this.nhin(b.x, b.y, b.z, b.heading) || (!!c && this.nhin(c.x, c.y, c.z, c.ry)); }
    this.chay(u, dt, time);
    if (u.chan) { u.xe.draw(dt, time); u.xe.blink(time); return; }
    let tx = p.x, tz = p.z;
    if (!duoi) {
      // Mất dấu: chạy vòng vòng trong vùng tìm kiếm. Hết truy nã thì rút đi.
      if (!u.den || Math.hypot(u.den.x - b.x, u.den.z - b.z) < 9 || (u.doi -= dt) <= 0) { const a = Math.random() * 6.283, r = t ? Math.sqrt(Math.random()) * t.r * 0.85 : 160, c = t ?? b, s = this.w.xe.roadside(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r); u.den = { x: s.x, z: s.z }; u.doi = 14; u.wait = 0; }
      tx = u.den.x; tz = u.den.z;
    } else u.den = null;
    const xa = Math.hypot(tx - b.x, tz - b.z);
    if (xa > (duoi ? 28 : 12)) {
      if ((u.wait -= dt) <= 0) { u.wait = (duoi ? 1 : 2.5) + Math.random() * 0.5; u.way = wayTo(b.x, b.z, tx, tz).line; }
      let near = 0, k = 1e9;
      u.way.forEach(([x, z], i) => { const e = Math.hypot(x - b.x, z - b.z); if (i && e < k) { k = e; near = i; } });
      const ahead = 8 + Math.abs(b.v) * 0.55;
      let run = 0, i = near;
      while (i < u.way.length - 1 && run < ahead) { run += Math.hypot(u.way[i + 1][0] - u.way[i][0], u.way[i + 1][1] - u.way[i][1]); i++; }
      if (u.way[i]) [tx, tz] = u.way[i];
    }
    const turn = angle(Math.atan2(tx - b.x, tz - b.z) - b.heading), v = Math.abs(xe?.body.v ?? 0), nhanh = duoi ? 99 : 11;
    if (u.back > 0) u.back -= dt;
    u.stuck = Math.abs(b.v) < 1.2 && (duoi ? d > 10 : true) && !u.chien ? u.stuck + dt : 0;
    if (u.stuck > 1.6) { u.back = 1.1; u.stuck = 0; if (!duoi) u.den = null; }
    // Lại gần xe đang đứng yên thì phanh, không húc mãi; người đi bộ thì dừng xa hơn rồi chạy bộ tới.
    const stop = !!u.chien || (duoi && d < (xe ? 11 : 14) && v < 4), gas = u.back > 0 ? -1 : stop ? (b.v > 1 ? -1 : 0) : b.v > nhanh || (Math.abs(turn) > 0.9 && b.v > 9) ? -0.6 : 1;
    u.xe.solid(false);
    const e = u.xe.step({ gas, steer: Math.max(-1, Math.min(1, -turn * 2.2)) * (u.back > 0 ? -1 : 1), up: stop && Math.abs(b.v) < 4, down: false, boost: 0.9 + this.stars * 0.07 }, dt);
    if (e?.kind === 'va' && e.force > 9) u.xe.hu(u.xe.cho?.x ?? b.x, u.xe.cho?.z ?? b.z, e.force * 0.5);
    if (e?.kind === 'chim') { u.xe.rotNuoc(); this.w.xe.onRot(u.xe); }
    u.xe.solid(true);
    u.xe.draw(dt, time);
    if (t) u.xe.blink(time); else u.xe.calm();
    if (duoi && !u.chien && !xe && d < 17 && Math.abs(b.v) < 3 && !this.w.d.player.body.swim) this.xuong(u);
  }

  /** Xuống xe chạy bộ đuổi theo. */
  private xuong(u: Unit) {
    const b = u.xe.body, w = this.w.d.world, [x, z] = w.collision.resolve(b.x + Math.cos(b.heading) * 1.7, b.z - Math.sin(b.heading) * 1.7, 0.4, b.y), p = new Person(CANH_PHUC);
    u.chien = { p, x, z, y: w.floor(x, z, b.y + 1), ry: b.heading, phase: 0, ve: false }; this.group.add(p); this.w.d.sound.door();
  }
  private chay(u: Unit, dt: number, time: number) {
    const c = u.chien; if (!c) return;
    const w = this.w.d.world, p = this.w.d.player.pos, b = u.xe.body, duoi = this.thay && !this.w.driving && !this.w.d.player.body.swim && Math.hypot(p.x - c.x, p.z - c.z) < 55, hu = u.xe.ben <= 0 || u.xe.chim >= 0;
    const [tx, tz] = duoi ? [p.x, p.z] : [b.x + Math.cos(b.heading) * 1.6, b.z - Math.sin(b.heading) * 1.6], dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    if (!duoi && (d < 1.5 || Math.hypot(p.x - c.x, p.z - c.z) > 90) && !hu) return this.catChien(u);
    const v = (duoi ? d < 1.1 : d < 1.5) ? 0 : duoi ? 6.6 + this.stars * 0.12 : 5;
    if (d > 0.1) c.ry += angle(Math.atan2(dx, dz) - c.ry) * Math.min(1, 9 * dt);
    if (v) { const [x, z] = w.collision.resolve(c.x + Math.sin(c.ry) * v * dt, c.z + Math.cos(c.ry) * v * dt, 0.4, c.y), y = w.floor(x, z, c.y + 0.8); if (y > -0.9 && y - c.y < 0.9) { c.x = x; c.z = z; } c.y += (Math.max(-0.9, w.floor(c.x, c.z, c.y + 0.8)) - c.y) * Math.min(1, 14 * dt); }
    c.phase += v * dt * c.p.nhip(Math.max(1, v));
    c.p.position.set(c.x, c.y, c.z); c.p.rotation.y = c.ry; c.p.di(c.phase, v); if (duoi && d > 5 && Math.floor(time / 2) % 3 === 0 && !v) c.p.wave(time);
  }

  update(dt: number, time: number) {
    const p = this.w.d.player.pos, stars = this.stars, { sound, ui, player } = this.w.d, x = this.w.driving;
    if (!stars) {
      this.heat = Math.max(0, this.heat - dt * 0.05); this.hold = 0; this.tn = null;
      // Hết tội thì xe tuần tra tắt đèn, tản đi rồi mới biến mất, không bốc hơi trước mắt.
      if (this.heli) { this.w.xe.remove(this.heli); this.heli = null; }
      if (this.units.length) { this.tan += dt; const eye = this.w.d.view.camera, look = eye.getWorldDirection(new T.Vector3()); for (const u of [...this.units]) { this.chase(u, dt, time); const b = u.xe.body, d = Math.hypot(b.x - p.x, b.z - p.z), sau = (b.x - eye.position.x) * look.x + (b.z - eye.position.z) * look.z < 0; if (d > 120 || (this.tan > 4 && sau && d > 25) || this.tan > 25) { this.bo(u); this.units.splice(this.units.indexOf(u), 1); } } }
      return;
    }
    if (!this.tn) this.moi();
    const t = this.tn!, lang = inVillage(p.x, p.z);
    for (let i = this.units.length - 1; i >= 0; i--) { const u = this.units[i]; if (Math.hypot(u.xe.body.x - p.x, u.xe.body.z - p.z) > (u.chan ? 160 : 210)) { this.bo(u); this.units.splice(i, 1); } }
    if (this.units.filter((u) => !u.chan && u.xe.ben > 0 && u.xe.chim < 0).length < stars && this.units.length < 12 && Math.random() < dt * (this.units.length ? 0.7 : 4) && !lang) this.spawn();
    if (stars >= 3 && t.thay && x?.spec.way === 'bo' && x.body.v > 12 && !lang && (this.chanCho -= dt) <= 0) this.chanCho = this.chanDuong(x.body) ? 20 : 3;
    let close = 1e9, chan = 1e9;
    for (const u of [...this.units]) { this.chase(u, dt, time); if (u.xe.ben > 0 && u.xe.chim < 0) close = Math.min(close, Math.hypot(u.xe.body.x - p.x, u.xe.body.z - p.z)); if (u.chien) chan = Math.min(chan, Math.hypot(u.chien.x - p.x, u.chien.z - p.z)); }
    let heliThay = false;
    if (stars >= 4) {
      this.heli ??= this.w.xe.add('truc-thang', p.x - 90, p.z - 60, 0, '#f4f4f0'); this.heli.guard = true;
      const h = this.heli.body, g = t.thay ? p : { x: t.x + Math.sin(time * 0.35) * t.r * 0.6, y: p.y, z: t.z + Math.cos(time * 0.27) * t.r * 0.6 }, d = Math.hypot(h.x - g.x, h.z - g.z), k = Math.min(1, (d > 9 ? 27 : 6) * dt / Math.max(1, d));
      h.x += (g.x - h.x) * k; h.z += (g.z - h.z) * k; h.y += (Math.max(p.y, this.w.d.world.height(h.x, h.z)) + 24 - h.y) * Math.min(1, 1.2 * dt);
      h.heading += angle(Math.atan2(g.x - h.x, g.z - h.z) - h.heading) * Math.min(1, 2 * dt); h.pitch = Math.min(0.25, d * 0.006); h.grounded = false;
      this.heli.solid(false); this.heli.draw(dt, time, 1);
      const xa = Math.hypot(h.x - p.x, h.z - p.z); heliThay = xa < 55 && !this.w.d.world.room(p) && !player.body.under && (xa < TAM.gia * 1.5 || dungNguoi(t.ho, this.nay)) && !this.che(h.x, h.y, h.z, p);
      if (xa < 60) close = Math.min(close, 40);
    }
    // Bay cao quá đầu xe tuần tra, hoặc đã về tới làng thì họ thôi không thấy nữa.
    const cao = !!x && x.body.y - this.w.d.world.height(x.body.x, x.body.z) > 26 && stars < 4, was = t.thay, thay = !lang && !cao && (heliThay || this.units.some((u) => u.thay));
    if (buocTruyNa(t, thay, p.x, p.z, this.nay, stars, dt, heroOf(this.w.state.rong.hero).calm ?? 1)) return this.thoat();
    if (was && !t.thay && !this.nhac.khuat) { this.nhac.khuat = true; ui.toast('Khuất mắt rồi! Ra khỏi vòng đỏ trên bản đồ, đổi xe hoặc thay áo để mau hết tội.', 5); }
    if (!was && t.thay) { sound.whistle(); this.nhac.xe = this.nhac.ao = false; ui.toast('Bị nhìn thấy rồi!', 1.6); }
    // Bị áp sát lúc đang đứng yên, hoặc bị công an chạy bộ bắt kịp thì bị giữ lại.
    const still = x ? Math.abs(x.body.v) < 2.5 && x.body.grounded && x.chim < 0 : !player.body.swim;
    this.hold = t.thay && still && (x ? close < 8.5 || chan < 2.4 : close < 3.4 || chan < 1.5) ? this.hold + dt : Math.max(0, this.hold - dt);
    if (this.hold > (x ? 1.8 : 0.9)) return this.caught(stars);
    if ((this.siren -= dt) <= 0 && close < 90) { this.siren = 1.15; sound.siren(Math.min(1, 25 / close) * (t.thay ? 1 : 0.5)); }
  }
  private thoat() { this.heat = 0; this.tn = null; this.tan = 0; for (const u of this.units) { u.thay = false; u.den = null; u.chan = false; } this.w.send({ type: 'thoat-duoi' }); this.w.d.sound.win(); this.w.d.ui.toast('Hết bị truy nã! Đi đứng cẩn thận hơn nhé.', 3.5); }
  private caught(stars: number) {
    const before = this.w.state.coins;
    this.clear();
    this.w.viec.quit(); this.w.vui.ao.close();
    this.w.send({ type: 'nop-phat', stars });
    const paid = before - this.w.state.coins;
    this.w.fade('Mời về phường làm việc...', () => {
      this.w.warp(437, -96.5, Math.PI);
      this.w.d.ui.say('Đại uý Thắng', [`Lần này nhắc nhở và phạt ${paid ? `${paid} xu` : 'nhẹ thôi vì cháu chẳng còn xu nào'}. Mỗi sao ${FINE} xu, nhớ cho kỹ!`, 'Lái xe phải nhìn trước ngó sau. Về đi, đường ở phố còn đông lắm.']);
    });
  }

  /** Vẽ số sao và dòng nhắc dưới sao. */
  hud() {
    const n = this.stars, t = this.tn, e = $('wanted'); e.hidden = !n; if (!n) return;
    const [sao, chu, vach] = [...e.children] as HTMLElement[], s = '★'.repeat(n) + '☆'.repeat(5 - n); if (sao.textContent !== s) sao.textContent = s;
    e.classList.toggle('khuat', !!t && !t.thay);
    const p = this.w.d.player.pos, gia = !!t && !dungNguoi(t.ho, this.nay), ngoai = !!t && Math.hypot(p.x - t.x, p.z - t.z) > t.r;
    const c = t && t.mat < 0 ? 'Có người báo công an, chạy đi!' : !t || t.thay ? 'Bị thấy rồi, chạy khuất mắt đi!' : gia ? (this.w.driving ? 'Đã đổi xe, họ không nhận ra' : 'Đã cải trang, họ không nhận ra') : ngoai ? 'Đã ra khỏi vòng tìm kiếm' : 'Đang bị lục soát: ra khỏi vòng đỏ, đổi xe hoặc thay áo';
    if (chu.textContent !== c) chu.textContent = c;
    vach.style.setProperty('--n', String(t && !t.thay ? Math.min(1, t.an / canTron(n)) : 0));
  }
  marks(): Mark[] { return this.units.flatMap((u) => [...(u.xe.ben > 0 && u.xe.chim < 0 ? [{ x: u.xe.body.x, z: u.xe.body.z, kind: 'cong-an' as const, ry: this.stars ? u.xe.body.heading : undefined }] : []), ...(u.chien ? [{ x: u.chien.x, z: u.chien.z, kind: 'cong-an' as const, ry: u.chien.ry }] : [])]); }
  get vung() { return this.stars && this.tn ? this.tn : null; }
  /** Đang ở vùng nào, để xe tuần tra không bám vào làng. */
  get region() { return regionAt(this.w.d.player.pos.x, this.w.d.player.pos.z)?.id; }
}
