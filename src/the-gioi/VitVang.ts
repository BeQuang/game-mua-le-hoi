import * as T from 'three';
import { BAO_CAT, DOT, GOC_VIT, VIT, type GocVit } from '../data/vit-vang';
import { Person } from '../entities/Person';
import type { Circle } from '../shared/Collision';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

type Loai = 'linh' | 'nhanh' | 'xo' | 'trum';
interface Con { loai: Loai; p: Person; sung: T.Object3D; x: number; z: number; uot: number; mau: number; thua: number; ben: number; xa: number; ban: number; buoc: number; doi: number; nup: { x: number; z: number } | null; chay: { x: number; z: number } }
interface Bong { m: T.Object3D; vong: T.Mesh; v: T.Vector3; r: number }
interface Goc { d: GocVit; y: number; tuong: T.Object3D; co: T.Object3D; mau: string; can: Circle; con: Con[] }
const KEU = ['Quạc quạc! Đứng lại!', 'Quạc! Ướt lông tui rồi!', 'Bao vây nó, anh em vịt!', 'Đầu hàng đi, cho mượn cái phao!', 'Quạc! Đại ca ơi cứu em!', 'Né đi, né đi! Quạc!'], THUA = ['Quạc! Về nhà tắm đây!', 'Thôi thôi, chịu thua!', 'Ướt hết phao rồi, quạc!', 'Méc mẹ! Quạc quạc!'];
const CONG = { x: -304, z: 332, ry: Math.PI, /** Số chương phải xong. */ chuong: 40 }, V = new T.Vector3(), W = new T.Vector3(), XANH = '#3fae5a', VANG = '#ffd21f';

/** Giành lại tám góc bị băng Vịt Vàng chiếm: rút súng nước, bắn ướt ba đợt vịt rồi tới tên trùm. Tượng vịt sau đó thành đài phun nước. */
export class VitVang implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [];
  readonly busy = false;
  private goc: Goc[];
  private g: { o: Goc; dot: number; kho: number; ne: number; hoi: number; cho: number; t: number; noi: number } | null = null;
  private bong: Bong[] = [];
  private phun = 0;
  /** Công viên mở lại sau khi xong phần sáu của cốt truyện: cổng đèn và ban nhạc vịt. */
  private vien = new T.Group();
  private ban: Person[] = [];
  constructor(private w: TheGioi) {
    const { world } = w.d;
    this.goc = GOC_VIT.map((d) => {
      const y = world.height(d.x, d.z), tuong = soloMesh('vit-khong-lo'), can = world.collision.addMover(d.x, d.z, 2.1), co = soloMesh('co-vit', VANG); can.top = y + 4;
      tuong.position.set(d.x, y, d.z); co.position.set(d.x + 3.4, world.height(d.x + 3.4, d.z - 1.4), d.z - 1.4); this.group.add(tuong, co); tuong.visible = co.visible = false;
      return { d, y, tuong, co, mau: VANG, can, con: [] };
    });
    const cong = soloMesh('cong-vit'); cong.position.set(CONG.x, world.height(CONG.x, CONG.z), CONG.z); cong.rotation.y = CONG.ry; this.vien.add(cong);
    for (let i = 0; i < 4; i++) { const c = this.nhac(i), x = CONG.x + Math.sin(CONG.ry) * 3 + (i - 1.5) * 1.7 * Math.cos(CONG.ry), z = CONG.z + Math.cos(CONG.ry) * 3 - (i - 1.5) * 1.7 * Math.sin(CONG.ry); c.position.set(x, world.floor(x, z), z); c.rotation.y = CONG.ry; this.vien.add(c); }
    this.vien.visible = false; this.group.add(this.vien);
    this.places.push({ name: 'Băng Vịt Vàng', note: 'Tám góc phố chờ bạn giành lại bằng súng nước', x: GOC_VIT[0].x, z: GOC_VIT[0].z + 14 });
  }
  private get xong() { return this.w.state.rong.pho; }
  get on() { return !!this.g; }
  hook() { return false; }
  marks(all: boolean) { const p = this.w.d.player.pos; return GOC_VIT.filter((q) => all || Math.hypot(q.x - p.x, q.z - p.z) < 170).filter((q) => all || !this.xong.includes(q.id)).map((q) => ({ x: q.x, z: q.z, kind: 'vit' as const, name: this.xong.includes(q.id) ? `${q.name} (đã giành lại)` : `Vịt Vàng: ${q.name}`, color: this.xong.includes(q.id) ? XANH : '#ffb800' })); }
  hud(): string | null {
    const g = this.g; if (!g) return null;
    const song = g.o.con.filter((c) => !c.thua), t = song.find((c) => c.loai === 'trum');
    return `${g.o.d.name} · đợt ${g.dot}/3 · ${g.cho > 0 && !song.length ? 'sắp có thêm vịt...' : t ? `${g.o.d.trum} ${'▰'.repeat(Math.ceil((1 - t.uot / t.mau) * 8))}${'▱'.repeat(8 - Math.ceil((1 - t.uot / t.mau) * 8))}` : `còn ${song.length} vịt`} · bạn khô ${'●'.repeat(g.kho)}${'○'.repeat(VIT.kho - g.kho)}`;
  }
  things(): Thing[] {
    if (this.w.driving || this.g) return [];
    const p = this.w.d.player.pos, o = this.goc.find((q) => Math.hypot(q.d.x - p.x, q.d.z - p.z) < 12); if (!o || (this.xong.includes(o.d.id) && !this.hen(o))) return [];
    return [{ x: o.d.x, z: o.d.z, reach: 12, weight: 1.2, label: 'Thách băng Vịt Vàng đấu súng nước', act: () => this.batDau(o) }];
  }
  /** Cốt truyện đang hẹn đấu ở góc này, dù đã giành lại rồi. */
  private hen(o: Goc) { return this.w.truyen.henVit(o.d.id); }
  /** Danh sách trong điện thoại. */
  xem() {
    const w = this.w, n = this.xong.length;
    w.picker('Băng Vịt Vàng', n < GOC_VIT.length ? `Giành lại được ${n} trên ${GOC_VIT.length} góc. Xong hết thì Xe Vịt là của bạn.` : 'Tám góc đều bình yên. Xe Vịt đang chờ trong gara của bạn!', GOC_VIT.map((q) => { const ok = this.xong.includes(q.id); return { text: q.name, note: ok ? `${q.trum} đã chịu thua, tượng vịt thành đài phun nước` : `Trùm: ${q.trum} · ${['dễ', 'vừa', 'khó', 'rất khó'][q.kho - 1]} · thưởng ${q.xu} xu`, tag: ok ? 'Xong' : 'Chỉ đường', off: ok, act: () => { w.pinTo({ x: q.x, z: q.z + 12 }); w.closePicker(); } }; }));
  }

  private them(o: Goc, loai: Loai, x: number, z: number): Con {
    const { world } = this.w.d, to = loai === 'trum' ? 1.55 : loai === 'xo' ? 1.12 : loai === 'nhanh' ? 0.85 : 0.98, mau = { linh: VANG, nhanh: '#ff9a3c', xo: '#7fd0ff', trum: '#ffffff' }[loai];
    const p = new Person({ top: loai === 'trum' ? '#1b1b22' : '#f2f0ea', bottom: loai === 'trum' ? '#1b1b22' : '#2f6fb0', outfit: loai === 'trum' ? 'vest' : undefined, shorts: loai !== 'trum' }), mu = soloMesh('mu-vit'), phao = soloMesh('phao-vit'), sung = soloMesh(loai === 'xo' ? 'xo-nuoc' : 'sung-nuoc', mau);
    mu.scale.setScalar(1.62); p.deo(mu, 'dau', 0, 1.72, 0); phao.scale.setScalar(1.15); p.deo(phao, 'hong', 0, 0.86, 0); sung.position.set(0.02, 1.02, 0.52); p.add(sung); p.scale.setScalar(to);
    p.position.set(x, world.floor(x, z), z); this.group.add(p);
    const c: Con = { loai, p, sung, x, z, uot: 0, mau: loai === 'trum' ? VIT.trum + o.d.kho * 14 : loai === 'xo' ? VIT.mau + 4 : loai === 'nhanh' ? VIT.mau - 2 : VIT.mau, thua: 0, ben: Math.random() < 0.5 ? 1 : -1, xa: loai === 'nhanh' ? 4.5 : loai === 'xo' ? 10 : loai === 'trum' ? 8 : 6 + Math.random() * 4, ban: 1.2 + Math.random() * 1.6, buoc: Math.random() * 6, doi: 0, nup: null, chay: { x: 0, z: 0 } };
    o.con.push(c); return c;
  }
  private nhac(i: number) {
    const p = new Person({ top: '#f2f0ea', bottom: ['#2f6fb0', '#c9304b', '#2f8f4f', '#7a4fb0'][i], shorts: true }), mu = soloMesh('mu-vit'), phao = soloMesh('phao-vit'); mu.scale.setScalar(1.62); p.deo(mu, 'dau', 0, 1.72, 0); phao.scale.setScalar(1.15); p.deo(phao, 'hong', 0, 0.86, 0); this.ban.push(p); return p;
  }
  private don(o: Goc) { for (const c of o.con) { c.p.removeFromParent(); c.p.dispose(); } o.con = []; for (const b of this.bong) { b.m.removeFromParent(); b.vong.removeFromParent(); } this.bong = []; }
  batDau(o: Goc) {
    const w = this.w; if (w.busyNow || w.vui.sung.fighting) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy qua đây.');
    if (!w.vui.sung.on) w.vui.sung.toggle(true); if (!w.vui.sung.on) return;
    this.g = { o, dot: 0, kho: VIT.kho, ne: 1.5, hoi: 0, cho: 0, t: 0, noi: 2 }; w.d.sound.cluck(); w.shout('Trả lại chỗ này cho bà con!'); w.d.ui.toast(`${o.d.trum}: "${o.d.loi}"`, 4); this.dot();
  }
  private dot() {
    const g = this.g!, o = g.o, k = o.d.kho, n = DOT(k)[g.dot]; g.dot++; g.cho = 0;
    if (g.dot === 1) for (const c of o.con) { c.mau = VIT.mau; c.ban = 1.4 + Math.random(); }
    const p = this.w.d.player.pos, a0 = Math.atan2(o.d.x - p.x, o.d.z - p.z);
    for (let i = o.con.filter((c) => !c.thua).length; i < n; i++) { const a = a0 + (Math.random() - 0.5) * 2.6, r = 9 + Math.random() * 4, l: Loai = Math.random() < 0.12 + k * 0.05 ? 'xo' : Math.random() < 0.12 + k * 0.07 ? 'nhanh' : 'linh', [x, z] = this.w.d.world.collision.resolve(o.d.x + Math.sin(a) * r, o.d.z + Math.cos(a) * r, 0.5, o.y + 0.4); this.them(o, l, x, z); }
    if (g.dot === 3) { const a = a0; this.them(o, 'trum', o.d.x + Math.sin(a) * 4, o.d.z + Math.cos(a) * 4); this.w.d.sound.gong(1); this.w.d.ui.toast(`${o.d.trum} xuất hiện!`, 2.5); } else if (g.dot > 1) { this.w.d.sound.horn(); this.w.d.ui.toast(`Đợt ${g.dot}! Thêm vịt kéo tới, quạc quạc!`, 2); }
  }
  private ketThuc(thang: boolean, loi: string) {
    const g = this.g!, w = this.w, o = g.o; this.g = null; for (const b of this.bong) { b.m.removeFromParent(); b.vong.removeFromParent(); } this.bong = [];
    if (!thang) { w.d.sound.bad(); w.d.ui.toast(loi, 4); this.don(o); if (w.vui.sung.on) w.vui.sung.toggle(false); return; }
    const hen = this.hen(o), truoc = w.state.coins; w.send({ type: 'giai-phong', id: o.d.id }); if (w.vui.sung.on) w.vui.sung.toggle(false);
    const n = this.xong.length; w.d.sound.win(); w.celebrate?.(); w.reward(`Giành lại ${o.d.name}!`, w.state.coins - truoc, n === GOC_VIT.length ? 'Cả tám góc đã yên bình. Xe Vịt là của bạn, bấm G để gọi!' : `Còn ${GOC_VIT.length - n} góc nữa.`);
    if (hen) this.w.truyen.onVit(o.d.id);
  }
  /** Giọt nước của người chơi có trúng con vịt nào không. */
  hit(p: T.Vector3): boolean {
    for (const o of this.goc) for (const c of o.con) {
      const s = c.p.scale.x; if (c.thua || Math.hypot(p.x - c.x, p.z - c.z) > 0.5 * s || p.y < c.p.position.y - 0.1 || p.y > c.p.position.y + 2.1 * s) continue;
      if (!this.g) { if (!this.w.busyNow) this.batDau(o); return true; }
      c.uot++; if (c.uot >= c.mau) this.ha(c); else if (c.uot === 3 && Math.random() < 0.3) this.keu(c, pick(KEU));
      return true;
    }
    return false;
  }
  private ha(c: Con) {
    const g = this.g!, { sound } = this.w.d; c.thua = 0.01; const a = Math.atan2(c.x - g.o.d.x, c.z - g.o.d.z); c.chay = { x: Math.sin(a), z: Math.cos(a) }; sound.good(); sound.cluck(); c.sung.visible = false; this.keu(c, pick(THUA));
    if (c.loai === 'trum') for (const q of g.o.con) if (!q.thua) { q.thua = 0.01; q.chay = c.chay; q.sung.visible = false; }
    if (g.o.con.every((q) => q.thua)) g.cho = 2.2;
  }
  private el = document.createElement('p'); private elCon: { c: Con; t: number } | null = null;
  private keu(c: Con, t: string) { this.elCon = { c, t: 2.4 }; this.el.textContent = t; }
  /** Nước của vịt có trúng người chơi không. */
  trung(p: T.Vector3): boolean { const g = this.g, b = this.w.d.player.pos; if (!g || Math.hypot(p.x - b.x, p.z - b.z) > 0.5 || p.y < b.y - 0.1 || p.y > b.y + 1.75) return false; this.uot(1); return true; }
  private uot(n: number) {
    const g = this.g!; if (g.ne > 0) return; g.kho -= n; g.ne = 0.9; g.hoi = 0; const { sound } = this.w.d; sound.pour(); const e = document.getElementById('flash')!; e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.4 }, { opacity: 0 }], 500);
    if (g.kho <= 0) this.ketThuc(false, 'Ướt nhẹp rồi! Hong khô người rồi quay lại nha.');
  }
  private nem(c: Con, tx: number, tz: number, r: number) {
    const { world, sound } = this.w.d, m = soloMesh('bong-nuoc', '#4fc3ff'), y = c.p.position.y + 1.7 * c.p.scale.x, d = Math.hypot(tx - c.x, tz - c.z), T0 = 0.75 + d * 0.05, ty = world.floor(tx, tz), vong = new T.Mesh(new T.RingGeometry(r - 0.14, r, 30).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.8, depthWrite: false }));
    m.scale.setScalar(r * 0.42); m.position.set(c.x, y, c.z); vong.position.set(tx, ty + 0.1, tz); this.group.add(m, vong); this.bong.push({ m, vong, v: new T.Vector3((tx - c.x) / T0, (ty - y) / T0 + 4.9 * T0, (tz - c.z) / T0), r }); sound.wood();
  }
  private danh(dt: number) {
    const g = this.g!, o = g.o, { player, world, sound } = this.w.d, p = player.pos, k = o.d.kho; g.t += dt; g.ne -= dt; if ((g.hoi += dt) > 9 && g.kho < VIT.kho) { g.kho++; g.hoi = 4; }
    if (Math.hypot(p.x - o.d.x, p.z - o.d.z) > VIT.xa || player.busy || this.w.driving) return this.ketThuc(false, 'Bỏ chạy rồi! Băng vịt cười ầm lên phía sau.');
    if (!this.w.vui.sung.on && this.w.vui.sung.fighting === false && g.t > 1 && !this.w.busy) { if ((g.noi -= dt) < 0) { g.noi = 6; this.w.d.ui.toast('Bấm X để rút súng nước ra!', 2); } }
    if (o.con.every((c) => c.thua)) { if ((g.cho -= dt) <= 0) { if (g.dot >= 3) return this.ketThuc(true, ''); this.dot(); } }
    for (const c of o.con) {
      if (c.thua) continue;
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz), tr = c.loai === 'trum';
      if ((c.doi -= dt) <= 0) {
        c.doi = 1.3 + Math.random() * 1.9; if (Math.random() < 0.6) c.ben *= -1; c.nup = null;
        // Vịt lính hay chạy ra sau bao cát, phía khuất người chơi.
        if (!tr && c.loai !== 'nhanh' && Math.random() < 0.45) { let best = 99; for (const [bx, bz] of BAO_CAT) { const x = o.d.x + bx, z = o.d.z + bz, e = Math.hypot(x - c.x, z - c.z), l = Math.hypot(x - p.x, z - p.z) || 1; if (e < best && l > 4) { best = e; c.nup = { x: x + ((x - p.x) / l) * 1.1, z: z + ((z - p.z) / l) * 1.1 }; } } }
      }
      let vx: number, vz: number; const go = (c.loai === 'nhanh' ? 4.4 : tr ? 2 : 2.5) + k * 0.18;
      if (c.nup) { const ex = c.nup.x - c.x, ez = c.nup.z - c.z, e = Math.hypot(ex, ez); const q = e < 0.35 ? 0 : 1.2 / e; vx = ex * q; vz = ez * q; } else { const push = Math.max(-1, Math.min(1, d - c.xa)); vx = (dx / d) * push + (dz / d) * c.ben * 0.75; vz = (dz / d) * push - (dx / d) * c.ben * 0.75; }
      for (const q of o.con) if (q !== c && !q.thua) { const ex = c.x - q.x, ez = c.z - q.z, e = Math.hypot(ex, ez) || 1; if (e < 1.7) { vx += (ex / e) * (1.7 - e); vz += (ez / e) * (1.7 - e); } }
      const y0 = c.p.position.y, [nx, nz] = world.collision.resolve(c.x + vx * go * dt, c.z + vz * go * dt, 0.42 * c.p.scale.x, y0 + 0.4), y = world.floor(nx, nz, y0 + 1);
      const di = Math.hypot(nx - c.x, nz - c.z) / Math.max(dt, 1e-3); if (Math.abs(y - y0) < 1.2 && y > 0.2 && Math.hypot(nx - o.d.x, nz - o.d.z) < 22) { c.x = nx; c.z = nz; c.p.position.set(nx, y, nz); } else c.ben *= -1;
      c.buoc += di * 2.4 * dt / c.p.scale.x; c.p.rotation.y = a; c.p.pose(c.buoc, di > 0.4 ? (c.loai === 'nhanh' ? 1 : 0.7) : 0); c.p.aim(0); const nup = !!c.nup && di < 0.4 && c.ban > 0.4; c.p.scale.y += ((nup ? 0.62 : 1) * c.p.scale.x - c.p.scale.y) * Math.min(1, dt * 9);
      if ((c.ban -= dt) > 0) continue;
      const phunNuoc = (lech: number, to: number) => { const v = 11.5 + k * 0.5, T0 = d / v, b = a + lech; V.set(Math.sin(b) * d, 0.5 + 4.5 * T0 * T0 - 0.5 * c.p.scale.x + 0.3, Math.cos(b) * d); this.w.vui.sung.shoot(W.set(c.x + Math.sin(a) * 0.7, c.p.position.y + 1.05 * c.p.scale.x, c.z + Math.cos(a) * 0.7).clone(), V, V.length() / T0, 'vit', to, 0.05); };
      if (c.loai === 'xo') { c.ban = 2.8 + Math.random() * 1.4 - k * 0.15; this.nem(c, p.x + (Math.random() - 0.5) * 2, p.z + (Math.random() - 0.5) * 2, 1.7); }
      else if (tr) { c.ban = 1.7 - k * 0.12; if (Math.random() < 0.45) { for (let i = 0; i < 3; i++) this.nem(c, p.x + (Math.random() - 0.5) * 6, p.z + (Math.random() - 0.5) * 6, 1.9); } else { for (let i = -2; i <= 2; i++) phunNuoc(i * 0.17, 3); sound.pour(); } }
      else { c.ban = (c.loai === 'nhanh' ? 1.1 : 1.9) + Math.random() * 1.3 - k * 0.1; phunNuoc((Math.random() - 0.5) * 0.14, 2.6); sound.squirt(); }
    }
    for (let i = this.bong.length - 1; i >= 0; i--) {
      const b = this.bong[i], m = b.m.position; b.v.y -= 9.8 * dt; m.addScaledVector(b.v, dt); (b.vong.material as T.MeshBasicMaterial).opacity = 0.5 + Math.sin(g.t * 18) * 0.3;
      if (m.y > b.vong.position.y) continue;
      sound.pour(); for (let j = 0; j < 14; j++) this.w.vui.sung.shoot(m.clone().setY(b.vong.position.y + 0.15), V.set(Math.random() - 0.5, 0.9 + Math.random(), Math.random() - 0.5), 3 + Math.random() * 3, 'ban', 1.6);
      if (Math.hypot(p.x - m.x, p.z - m.z) < b.r + 0.2 && p.y < b.vong.position.y + 1.5 && this.g) this.uot(1);
      b.m.removeFromParent(); b.vong.removeFromParent(); this.bong.splice(this.bong.indexOf(b), 1); if (!this.g) return;
    }
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos;
    if (!this.el.parentNode) { this.el.className = 'nametag'; this.el.hidden = true; this.el.style.color = VANG; document.body.append(this.el); }
    const vien = this.w.state.rong.story[0] >= CONG.chuong && Math.hypot(CONG.x - p.x, CONG.z - p.z) < 160; this.vien.visible = vien; if (vien) this.ban.forEach((q, i) => q.dance(time * 1.1 + (i % 2) * 0.5, Math.floor(time / 4 + i / 4) % 3));
    for (const o of this.goc) {
      const d = Math.hypot(o.d.x - p.x, o.d.z - p.z), xong = this.xong.includes(o.d.id), dau = this.g?.o === o;
      o.tuong.visible = o.co.visible = d < 280; if (d > 280) { if (o.con.length && !dau) this.don(o); continue; }
      const mau = xong ? XANH : VANG; if (mau !== o.mau) { o.mau = mau; o.co.removeFromParent(); const q = o.co.position.clone(); o.co = soloMesh('co-vit', mau); o.co.position.copy(q); this.group.add(o.co); }
      o.co.rotation.y = Math.sin(time * 1.1 + o.d.x) * 0.25; o.co.scale.x = 1 + Math.sin(time * 3 + o.d.z) * 0.04;
      if (xong) { if (d < 60 && (this.phun -= dt) <= 0) { this.phun = 0.07; for (let i = 0; i < 2; i++) this.w.vui.sung.shoot(W.set(o.d.x, o.y + 4, o.d.z + 1.9).clone(), V.set((Math.random() - 0.5) * 0.3, 1.1, 0.75), 6.5, 'ban', 1.7, 0.12); } }
      else if (!dau && d < 90 && !o.con.length && !this.g) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.5, [x, z] = this.w.d.world.collision.resolve(o.d.x + Math.sin(a) * 4.6, o.d.z + Math.cos(a) * 4.6, 0.5, o.y + 0.4), c = this.them(o, 'linh', x, z); c.p.rotation.y = a; }
      if (!dau && d > 110 && o.con.length) this.don(o);
      if (!dau) for (const c of o.con) if (!c.thua) { if (Math.sin(time * 0.7 + c.z) > 0.55) c.p.dance(time * 2 + c.x, 1); else { c.p.pose(0, 0); c.p.aim(0.25); } if (d < 14 && !this.elCon && Math.random() < dt * 0.25) this.keu(c, pick(['Đi chỗ khác chơi, quạc!', 'Đất này của băng Vịt Vàng!', 'Nhìn gì mà nhìn, quạc!', 'Có súng nước không mà đòi vô đây?'])); }
      for (let i = o.con.length - 1; i >= 0; i--) { const c = o.con[i]; if (!c.thua) continue; c.thua += dt; c.x += c.chay.x * 7 * dt; c.z += c.chay.z * 7 * dt; c.buoc += 16 * dt; c.p.scale.y = c.p.scale.x; c.p.rotation.y = Math.atan2(c.chay.x, c.chay.z); c.p.position.set(c.x, this.w.d.world.floor(c.x, c.z, c.p.position.y + 1) + Math.abs(Math.sin(c.buoc * 0.6)) * 0.2, c.z); c.p.pose(c.buoc, 1, true); if (c.thua > 2.4) { c.p.removeFromParent(); c.p.dispose(); o.con.splice(i, 1); if (this.elCon?.c === c) this.elCon = null; } }
    }
    if (this.g) this.danh(dt);
    const e = this.elCon, cam = this.w.d.view.camera; if (e && (e.t -= dt) <= 0) this.elCon = null;
    this.el.hidden = !this.elCon; if (e && this.elCon) { V.copy(e.c.p.position).setY(e.c.p.position.y + 2.5 * e.c.p.scale.x).project(cam); this.el.hidden = V.z > 1 || Math.abs(V.x) > 0.98; this.el.style.transform = `translate(-50%, -100%) translate(${(((V.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - V.y) / 2) * innerHeight).toFixed(1)}px)`; }
  }
}
