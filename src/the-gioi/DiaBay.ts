import * as T from 'three';
import { Animal } from '../entities/dong-vat';
import { SEA } from '../data/the-gioi';
import { isWater } from '../shared/dia-hinh';
import { BAI, CHUONG, GIAY, THU_LAC, TIA, diemThu, haXuong, rongTia, trongChuong } from '../shared/tia-hut';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Walker } from '../world/NguoiDi';
import type { Xe } from '../world/XeCo';
import { clockText, column, pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const LA = ['Ơ kìa, tui đang bay hả?', 'Từ từ thôi, rớt dép bây giờ!', 'Nhẹ tay nghen, tui mới ăn no!', 'Trời ơi, thấy cả nóc nhà mình luôn!'];
const VE = ['Đã quá! Cho đi vòng nữa được không?', 'Tóc tui dựng hết lên rồi nè!', 'Mai mốt kể ai mà tin đây trời...', 'Bay êm hơn xe đò nữa!'];
/** Một thứ đang nằm trong tia hút: người đi đường, xe đậu hay thú đi lạc. */
interface Mon { x: number; y: number; z: number; ry: number; goc: [number, number]; lai: boolean; dat: (m: Mon) => void; xong: (m: Mon) => void }
interface Thu { i: number; m: T.Object3D; con: Animal | null; nha: { x: number; z: number; r: number }; giu: boolean; ve: boolean }
interface Van { con: number; ve: number[]; xe: Xe; dem: number }

/** Đĩa bay của Tí Sao: bấm E bật tia hút nhấc người, xe, thú lên trời rồi thả nhẹ xuống. Kèm trò Đưa thú về chuồng ở Miền Tây. */
export class DiaBay implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Bãi đáp Tí Sao', note: 'Lái đĩa bay, bật tia hút đưa trâu và voi con đi lạc về chuồng', x: BAI.x, z: BAI.z + 6, game: 'tia-hut' }];
  van: Van | null = null;
  bat = false;
  mon: Mon[] = [];
  private roi: Mon[] = [];
  private thu: Thu[] = [];
  private tia: T.Mesh;
  private vong: T.Mesh[] = [];
  private cot = column('#7dffb0', CHUONG.r, 5);
  private xeRoi: Xe[] = [];
  private cho = 0;
  constructor(private w: TheGioi) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 4; c.height = 64;
    const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.7, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    // Hình trụ cao một mét, đỉnh ở gốc toạ độ; mỗi khung hình kéo giãn cho vừa khoảng cách tới đất.
    this.tia = new T.Mesh(new T.CylinderGeometry(0.34, 1, 1, 30, 1, true).translate(0, -0.5, 0), new T.MeshBasicMaterial({ color: '#8dffd0', map: new T.CanvasTexture(c), transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, fog: false }));
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 36).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#e6fff4', transparent: true, opacity: 0.7, depthWrite: false, fog: false })); this.vong.push(m); this.group.add(m); }
    this.cot.position.set(CHUONG.x, w.d.world.height(CHUONG.x, CHUONG.z), CHUONG.z); this.group.add(this.tia, this.cot); this.an();
  }
  get busy() { return !!this.van; }
  /** Đĩa bay đang lái, nếu có. */
  private get xe(): Xe | null { const x = this.w.driving; return x?.id === 'dia-bay' ? x : null; }
  /** Đang ở trên không: phím E dành cho tia hút. */
  get bay() { return !!this.xe && !this.xe.body.grounded; }
  private an() { this.tia.visible = false; for (const v of this.vong) v.visible = false; }
  things(): Thing[] {
    const p = this.w.d.player.pos; if (this.van || (this.w.driving && !this.xe) || Math.hypot(p.x - BAI.x, p.z - BAI.z) > 12) return [];
    return [{ x: BAI.x, z: BAI.z, reach: 7, weight: 3, label: 'Đưa thú về chuồng bằng đĩa bay', act: () => this.vao() }];
  }
  hud() {
    const v = this.van, x = this.xe; if (!v) return x && !x.body.grounded ? (this.bat ? (this.mon.length ? `Tia hút đang giữ ${this.mon.length} · E thả nhẹ xuống` : `Bay ngay trên đầu người, xe hoặc thú, thấp hơn ${TIA.cao} m · E tắt tia`) : 'E bật tia hút') : null;
    return `Đưa thú về chuồng · ${v.ve.length}/${THU_LAC.length} con · còn ${clockText(Math.max(0, v.con))} · ${this.mon.length ? 'bay tới vòng xanh rồi bấm E thả' : this.bat ? 'bay ngay trên đầu con thú' : 'E bật tia hút'} · F nghỉ`;
  }
  hook() { if (!this.van) return false; this.bam(); return true; }
  private bam() {
    const x = this.xe, { sound, ui } = this.w.d; if (!x) return; if (x.body.grounded) { ui.toast('Giữ Space bay lên đã rồi hãy bật tia.', 2); return; }
    this.bat = !this.bat; if (this.bat) { sound.good(); return; } sound.coin(); this.tha();
  }
  private tha() { this.roi.push(...this.mon); this.mon = []; }
  aim(): { x: number; z: number } | null {
    const v = this.van; if (!v) return null; if (this.mon.length) return CHUONG;
    const p = this.w.d.player.pos, con = this.thu.filter((t) => !t.ve && !t.giu).sort((a, b) => Math.hypot(a.m.position.x - p.x, a.m.position.z - p.z) - Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z))[0];
    return con ? { x: con.m.position.x, z: con.m.position.z } : null;
  }
  private vao() {
    const w = this.w; w.fade('Lên đĩa bay của Tí Sao', () => {
      let xe = this.xe; const moi = !xe; xe ??= w.xe.add('dia-bay', BAI.x, BAI.z, Math.PI / 2, w.state.rong.paint['dia-bay'] ?? '#7fd6c2');
      Object.assign(xe.body, { x: BAI.x, z: BAI.z, y: w.d.world.floor(BAI.x, BAI.z) + 0.1, v: 0, vy: 0, heading: Math.PI / 2 }); if (moi) w.enter(xe);
      this.bat = false; this.dan(); this.van = { con: GIAY, ve: [], xe, dem: 0 }; this.cot.visible = true;
      w.d.ui.toast('Space bay lên, W tiến, A D xoay. Bay trên đầu con thú, bấm E hút lên, tới chuồng bấm E thả xuống. Mang được ba con một lượt.', 8);
    });
  }
  /** Bày lại cả đàn ở chỗ đi lạc. */
  private dan() {
    for (const t of this.thu) t.m.removeFromParent(); this.mon = []; this.roi = [];
    this.thu = THU_LAC.map((q, i) => {
      const nha = { x: q.x, z: q.z, r: 3 }, con = q.loai === 'voi-con' ? null : new Animal(q.loai, { trau: '#6b5f58', cho: '#c98a4a', meo: '#e59a4a', ga: '#d9a05a' }[q.loai], nha, this.w.d.world), m: T.Object3D = con ?? soloMesh('voi-con');
      m.position.set(q.x, this.w.d.world.height(q.x, q.z), q.z); m.rotation.y = i; if (q.loai === 'ga' || q.loai === 'meo' || q.loai === 'cho') m.scale.setScalar(1.7); this.group.add(m); return { i, m, con, nha, giu: false, ve: false };
    });
  }
  private het() {
    const v = this.van!, w = this.w, score = diemThu(v.ve, v.con), cu = w.state.rong.games['tia-hut'] ?? 0, truoc = w.state.coins, chua = !w.state.rong.cars.includes('dia-bay'), du = v.ve.length === THU_LAC.length;
    this.van = null; this.bat = false; this.mon = []; this.roi = []; this.cot.visible = false; this.an();
    w.fade('Về bãi đáp', () => {
      if (this.xe === v.xe || w.driving) w.leave(); if (w.xe.parked.includes(v.xe)) w.xe.remove(v.xe); w.warp(BAI.x, BAI.z + 6.5, Math.PI);
      if (score <= 0) return; w.send({ type: 'tro-choi', id: 'tia-hut', score }); w.d.sound.win(); if (du) w.celebrate();
      w.reward(du ? 'Cả đàn đã về chuồng!' : `Đưa được ${v.ve.length} con về chuồng`, w.state.coins - truoc, chua && w.state.rong.cars.includes('dia-bay') ? 'Được tặng đĩa bay, bấm G để gọi' : score > cu ? 'Kỷ lục mới!' : `Kỷ lục: ${cu} điểm`);
    });
  }

  /** Tìm thứ gần tâm tia nhất dưới bụng đĩa bay. */
  private tim(b: { x: number; y: number; z: number }) {
    const w = this.w, trong = (x: number, y: number, z: number, them = 0) => b.y - y > 2 && b.y - y < TIA.cao && Math.hypot(x - b.x, z - b.z) < rongTia(b.y - y) + them;
    for (const t of this.thu) {
      const p = t.m.position; if (t.giu || t.ve || !this.van || !trong(p.x, p.y, p.z, 1)) continue; t.giu = true;
      return this.nhan({ x: p.x, y: p.y, z: p.z, ry: t.m.rotation.y, goc: [t.nha.x, t.nha.z], lai: false, dat: (m) => { p.set(m.x, m.y, m.z); t.m.rotation.y = m.ry; }, xong: (m) => { t.giu = false; t.nha.x = m.x; t.nha.z = m.z; this.xet(t); } });
    }
    if (this.van) return;
    const i = w.nguoi.list.findIndex((q) => trong(q.x, q.y, q.z));
    if (i >= 0) {
      const q: Walker = w.nguoi.list[i], h = q.person; w.nguoi.list.splice(i, 1); this.noi(h, pick(LA));
      return this.nhan({ x: q.x, y: q.y, z: q.z, ry: h.rotation.y, goc: [q.x, q.z], lai: false, dat: (m) => { h.position.set(m.x, m.y, m.z); h.rotation.y = m.ry; h.wave(w.now); }, xong: (m) => { q.x = m.x; q.y = m.y; q.z = m.z; q.ry = m.ry; q.walk = null; q.jump = 0; w.nguoi.list.push(q); w.speak(q, pick(VE)); } });
    }
    const xe = [...w.xe.parked, ...w.xe.traffic.map((d) => d.xe)].find((q) => !q.guard && q !== w.driving && q.spec.way === 'bo' && trong(q.body.x, q.body.y, q.body.z, 1));
    if (!xe) return;
    // Xe đang chạy thì người lái nhảy xuống lề đường trước.
    const k = w.xe.traffic.findIndex((d) => d.xe === xe); if (k >= 0) { w.xe.traffic.splice(k, 1); w.xe.parked.push(xe); this.xeRoi.push(xe); if (xe.driver) { xe.driver.removeFromParent(); xe.driver.dispose(); xe.driver = null; } }
    xe.solid(false); const o = xe.body;
    return this.nhan({ x: o.x, y: o.y, z: o.z, ry: o.heading, goc: [o.x, o.z], lai: true, dat: (m) => { Object.assign(o, { x: m.x, y: m.y, z: m.z, heading: m.ry, v: 0, vy: 0, pitch: 0, roll: 0 }); xe.draw(0, w.now); }, xong: () => { o.grounded = true; xe.solid(true); } });
  }
  private nhan(m: Mon) { this.mon.push(m); this.w.d.sound.pour(); this.cho = 0.25; return m; }
  private noi(h: T.Object3D, text: string) { this.w.shout(text, h.position); }
  private xet(t: Thu) {
    const v = this.van; if (!v) return; const p = t.m.position; if (!trongChuong(p.x, p.z)) return;
    t.ve = true; t.nha.x = CHUONG.x; t.nha.z = CHUONG.z; t.nha.r = 5; v.ve.push(t.i); this.w.d.sound.win(); const con = THU_LAC.length - v.ve.length;
    if (con) this.w.d.ui.toast(`Về chuồng rồi! Còn ${con} con.`, 2.5); else this.het();
  }

  update(dt: number, time: number) {
    const w = this.w, { world, input } = w.d, x = this.xe, v = this.van;
    for (const t of this.thu) { if (t.giu) continue; const xa = Math.hypot(t.m.position.x - w.d.player.pos.x, t.m.position.z - w.d.player.pos.z); if (xa > 260) { t.m.visible = false; continue; } if (t.con) t.con.update(dt, time, { x: 1e5, z: 1e5 }); else t.m.rotation.z = Math.sin(time * 1.3 + t.i) * 0.02; t.m.visible = true; }
    if (!v && !x && !this.mon.length && !this.roi.length && !this.tia.visible) { this.bat = false; if (this.xeRoi.length) this.don(); return; }
    if (v) {
      v.con -= dt; if (!x || (input.hit('KeyF') && !w.busy)) { this.het(); return; }
      if (v.con < 10 && v.con > 0 && Math.ceil(v.con) !== v.dem) { v.dem = Math.ceil(v.con); w.d.sound.wood(); } if (v.con <= 0) { this.het(); return; }
    } else if (x && input.hit('KeyE') && !w.busy && !w.d.ui.talking) this.bam();
    if (!x || x.body.grounded) { if (this.bat) { this.bat = false; this.tha(); } }
    if (x && this.bat) {
      const b = x.body, day = Math.max(SEA, world.floor(b.x, b.z, b.y)), cao = Math.min(TIA.cao, b.y + 0.5 - day), r = rongTia(cao);
      this.tia.visible = true; this.tia.position.set(b.x, b.y + 0.55, b.z); this.tia.scale.set(r, cao, r); (this.tia.material as T.MeshBasicMaterial).opacity = 0.42 + Math.sin(time * 9) * 0.07;
      this.vong.forEach((m, i) => { const k = 1 - ((time * 0.55 + i / 3) % 1), q = 0.34 + k * 0.66; m.visible = true; m.position.set(b.x, b.y + 0.55 - k * cao, b.z); m.scale.setScalar(r * q); });
      if ((this.cho -= dt) <= 0 && this.mon.length < TIA.mang) { this.cho = 0.12; this.tim(b); }
      this.mon.forEach((m, i) => {
        const a = time * 0.9 + (i / Math.max(1, this.mon.length)) * Math.PI * 2, q = this.mon.length > 1 ? 1.5 : 0, y = b.y - (m.lai ? 2.6 : 2.1) - i * 0.35, k = 1 - Math.exp(-4 * dt);
        m.x += (b.x + Math.sin(a) * q - m.x) * k; m.z += (b.z + Math.cos(a) * q - m.z) * k; m.y += Math.max(-12 * dt, Math.min(9 * dt, y - m.y)); m.y = Math.max(m.y, world.floor(m.x, m.z, m.y + 1)); m.ry += dt * 0.8; m.dat(m);
      });
    } else this.an();
    for (let i = this.roi.length - 1; i >= 0; i--) {
      const m = this.roi[i];
      // Rơi trúng nước thì đưa về chỗ cũ, không để ai ướt.
      if (isWater(m.x, m.z)) { [m.x, m.z] = m.goc; m.y = Math.min(m.y, world.floor(...m.goc) + 9); }
      const [a, c] = world.collision.resolve(m.x, m.z, m.lai ? 1.4 : 0.5, m.y); m.x = a; m.z = c;
      const san = world.floor(m.x, m.z, m.y + 0.5); m.y = haXuong(m.y, san, dt); m.dat(m);
      if (m.y <= san + 0.01) { this.roi.splice(i, 1); w.d.sound.kick(); m.xong(m); if (!this.van && v) return; }
    }
  }
  /** Xe hút từ ngoài đường mà người chơi đã đi xa thì dọn đi. */
  private don() { const p = this.w.d.player.pos; this.xeRoi = this.xeRoi.filter((q) => { if (!this.w.xe.parked.includes(q)) return false; if (q === this.w.driving) return false; if (Math.hypot(q.body.x - p.x, q.body.z - p.z) < 140) return true; this.w.xe.remove(q); return false; }); }
}
