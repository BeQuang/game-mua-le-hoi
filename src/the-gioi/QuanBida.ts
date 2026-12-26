import * as T from 'three';
import { bigHeight } from '../shared/dia-hinh';
import { BAN, buocBida, conLai, danhBi, dangLan, diemBida, duocDanh, mayDanh, ngam, nhomCua, xepBan, xetCu, type Bi, type KetCu, type VanBida } from '../shared/bida';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

export const BIDA = { x: 280, z: -72 };
const MAU = ['#fffdf4', '#f2c230', '#2356b8', '#cf2f2a', '#5b2f8c', '#ef7a22', '#1f7a46', '#7d1f2b', '#17171b'], CAO = 0.15 + 0.8 + BAN.r;
/** Mặt bi: màu, khoang trắng hai đầu và con số. */
function matBi(i: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 128; c.height = 64; const m = MAU[i > 8 ? i - 8 : i], k = i > 8;
  x.fillStyle = k ? MAU[0] : m; x.fillRect(0, 0, 128, 64); if (k) { x.fillStyle = m; x.fillRect(0, 17, 128, 30); }
  if (i) for (const u of [32, 96]) { x.fillStyle = MAU[0]; x.beginPath(); x.ellipse(u, 32, 9, 11, 0, 0, 7); x.fill(); x.fillStyle = '#17171b'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i), u, 33); }
  else { x.fillStyle = '#d8302f'; x.beginPath(); x.arc(32, 32, 4, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
type Pha = 'cho-ban' | 'ngam' | 'luc' | 'thoc' | 'lan' | 'doi' | 'xong';
/** Tin của bạn chơi cùng: ván, phe, số cú, lượt, nhóm, chỗ các bi, và cú đánh gần nhất [số, góc, sức]. */
export interface TinBida { n: number; vai: 0 | 1; so: number; luot: 0 | 1; nhom: number; bi: number[]; cu: [number, number, number] | null }
const V = new T.Vector3(), Q = new T.Quaternion(), so5 = (v: number) => Math.round(v * 1e5) / 1e5;

/** Quán Bida Cô Ba: đánh lỗ tám bóng với cô chủ quán, hoặc với bạn bè trong phòng. */
export class QuanBida implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Quán Bida Cô Ba', note: 'Bida lỗ tám bóng sau cây xăng Sài Gòn, đánh với cô chủ quán hoặc rủ bạn bè', x: BIDA.x, z: BIDA.z + 5.6, game: 'bida' }];
  van: VanBida | null = null;
  pha: Pha = 'ngam';
  /** Ván với bạn: số ván, mình là bên nào, tên bạn. */
  ban: { n: number; vai: 0 | 1; ten: string } | null = null;
  daChoi = 0;
  private toi: 0 | 1 = 0; private goc = Math.PI / 2; private luc = 0; private t = 0; private ke = 0; private k: KetCu = { cham: null, roi: [], bang: false }; private truoc: number[] = []; private cu: [number, number, number] | null = null; private tin: TinBida | null = null; private tay = 0.02; private tren = false; private bo = 0; private chon: { goc: number; suc: number } | null = null;
  private bi: T.Mesh[] = []; private co = soloMesh('co-bida'); private vach: T.Line; private vach2: T.Line; private bong: T.Mesh; private may = new T.Vector3(); private nhin = new T.Vector3(); private bang = document.createElement('div'); private thanh = document.createElement('div'); private coBa: Person; private y: number;
  constructor(private w: TheGioi) {
    this.y = bigHeight(BIDA.x, BIDA.z); this.group.position.set(BIDA.x, this.y, BIDA.z); const g = new T.SphereGeometry(BAN.r, 20, 14);
    for (let i = 0; i < 16; i++) { const m = new T.Mesh(g, new T.MeshPhongMaterial({ map: matBi(i), shininess: 90, specular: '#666666' })); m.castShadow = true; m.rotation.set(i, i * 2, 0); this.bi.push(m); this.group.add(m); }
    const day = (c: string) => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: c, transparent: true, opacity: 0.85 })); l.frustumCulled = false; l.visible = false; this.group.add(l); return l; };
    this.vach = day('#ffffff'); this.vach2 = day('#ffe27a'); this.bong = new T.Mesh(new T.RingGeometry(BAN.r * 0.82, BAN.r, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); this.bong.visible = this.co.visible = false; this.group.add(this.bong, this.co);
    this.coBa = new Person({ outfit: 'ba-ba', top: '#c8487a', bottom: '#1e1b22', hair: 'dai' }); this.coBa.position.set(-2.6, 0.15, 1.6); this.group.add(this.coBa);
    this.bang.className = 'bangqua'; this.thanh.className = 'lucgon'; this.thanh.innerHTML = '<i></i>'; this.bang.hidden = this.thanh.hidden = true; document.body.append(this.bang, this.thanh); this.veBi(xepBan().bi);
  }
  get busy() { return !!this.van; }
  things(): Thing[] {
    const p = this.w.d.player.pos; if (this.van || this.w.driving || Math.hypot(p.x - BIDA.x, p.z - BIDA.z) > 7) return [];
    return [{ x: BIDA.x, z: BIDA.z, reach: 4.6, weight: 2, label: 'Đánh bida', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w, ca = (text: string, note: string, tay: number) => ({ text, note, tag: 'Chơi', act: () => { w.closePicker(); this.vao(tay); } });
    w.picker('Quán Bida Cô Ba', 'Lỗ tám bóng: ai cho hết nhóm bi của mình rồi tới bi đen số 8 trước là thắng. Muốn đánh với bạn thì vào phòng chơi chung rồi bấm Rủ.', [ca('Cô Ba đánh nhường', 'Tay còn run vì mới bưng cà phê', 0.045), ca('Cô Ba đánh thật', 'Dân khu này chưa ai dám cá với cô', 0.016), ca('Cô Ba không nể ai', 'Cô vừa thay đầu cơ mới', 0.004)]);
  }
  hud() {
    const v = this.van; if (!v) return null; const n = v.nhom[this.toi], ten = this.ban?.ten ?? 'Cô Ba', bi = n ? (conLai(v, this.toi) ? `bi ${n === 'tron' ? 'trơn' : 'khoang'}` : 'bi đen số 8') : 'bi nào cũng được, trừ số 8';
    if (this.pha === 'cho-ban') return 'Đang chờ bạn vào bàn... (X để thôi)'; if (this.pha === 'xong') return 'Bấm E để ra khỏi bàn';
    return this.pha === 'ngam' ? `Lượt bạn · đánh ${bi} · A D ngắm, E đánh, C đổi góc nhìn, X nghỉ` : this.pha === 'luc' ? 'E để đánh! Thanh càng dài càng mạnh' : v.luot === this.toi ? 'Bi đang lăn...' : `Lượt ${ten}`;
  }
  vao(tay: number) { if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.ban = null; this.tay = tay; this.toi = 0; this.mo(); }
  /** Ngồi vào bàn với bạn bè; người rủ là bên 0 và phá bàn trước. */
  vaoChung(n: number, vai: 0 | 1, ten: string) { this.daChoi = Math.max(this.daChoi, n); this.ban = { n, vai, ten }; this.toi = vai; this.mo(); if (vai === 0) this.pha = 'cho-ban'; }
  private mo() {
    const { player, view, sound, input } = this.w.d; if (this.w.driving) this.w.leave(); this.w.vui.sung.toggle(false); this.van = xepBan(0); this.cu = this.tin = null; this.tren = false; this.bo = 0; this.goc = Math.PI / 2; player.busy = true; input.free = false;
    this.w.warp(BIDA.x, BIDA.z + 3, Math.PI); player.busy = true; this.may.set(BIDA.x - 2.6, this.y + 2.6, BIDA.z + 1.4); this.nhin.set(BIDA.x, this.y + 0.9, BIDA.z); view.film = (c) => this.quay(c); this.bang.hidden = false; this.veBi(this.van.bi); this.sangLuot(); sound.good();
  }
  private sangLuot() { const v = this.van!; this.t = 0; this.luc = 0; this.chon = null; this.pha = v.thang !== null ? 'xong' : v.luot === this.toi ? 'ngam' : 'doi'; this.ghi(); }
  private ghi() {
    const v = this.van!, dong = (b: 0 | 1, ten: string) => `${v.luot === b && v.thang === null ? '› ' : ''}${ten}: ${v.nhom[b] ? `${v.nhom[b] === 'tron' ? 'trơn' : 'khoang'}, còn ${conLai(v, b) || 'bi 8'}` : 'chưa chia bi'}`;
    this.bang.textContent = ['Bida lỗ tám bóng', dong(this.toi, 'Bạn'), dong((1 - this.toi) as 0 | 1, this.ban?.ten ?? 'Cô Ba'), v.vua].filter(Boolean).join('\n');
  }
  hook() {
    if (!this.van) return false;
    if (this.pha === 'xong') this.ketThuc(); else if (this.pha === 'ngam' && this.t > 0.25) { this.pha = 'luc'; this.t = 0; } else if (this.pha === 'luc' && this.t > 0.1) this.thoc(this.goc, Math.max(0.05, this.luc));
    return true;
  }
  /** Bắt đầu thọc cơ; cú đánh thật xảy ra khi đầu cơ chạm bi. */
  private thoc(goc: number, suc: number) { const v = this.van!; this.goc = so5(goc); this.luc = so5(suc); this.pha = 'thoc'; this.t = 0; for (const b of v.bi) { b.x = so5(b.x); b.z = so5(b.z); } }
  private danh() {
    const v = this.van!; this.truoc = duocDanh(v, v.luot); this.k = { cham: null, roi: [], bang: false }; if (v.luot === this.toi) this.cu = [v.so, this.goc, this.luc]; danhBi(v, this.goc, this.luc); this.pha = 'lan'; this.t = 0; this.ke = 0; this.w.d.sound.tickTock();
  }
  private ketThuc() {
    const w = this.w, v = this.van!, thang = v.thang === this.toi, score = diemBida(v, this.toi), cu = w.state.rong.games.bida ?? 0, truoc = w.state.coins, kho = !this.ban && this.tay < 0.01 ? 20 : !this.ban && this.tay > 0.03 ? -20 : 0; this.ra(); const diem = Math.max(0, score + (thang ? kho : 0)); if (diem) w.send({ type: 'tro-choi', id: 'bida', score: diem });
    if (thang) { w.celebrate(); w.d.sound.win(); } else w.d.sound.bad(); w.reward(thang ? 'Bi đen vào lỗ, bạn thắng!' : 'Thua một ván', w.state.coins - truoc, diem > cu ? 'Kỷ lục mới!' : `${diem} điểm, kỷ lục ${cu}`);
  }
  ra() { if (!this.van) return; const { player, view } = this.w.d; this.van = null; this.ban = null; view.film = null; player.busy = false; player.root.visible = true; this.coBa.visible = true; this.bang.hidden = this.thanh.hidden = true; this.vach.visible = this.vach2.visible = this.bong.visible = this.co.visible = false; this.w.warp(BIDA.x, BIDA.z + 5.6, 0); this.veBi(xepBan().bi); }
  /** Gói gửi cho bạn chơi cùng. */
  goi(): unknown[] | null { const b = this.ban, v = this.van; if (!b || !v) return null; const yen = this.pha !== 'lan' && this.pha !== 'thoc'; return [b.n, b.vai, yen ? v.so : -1, v.luot, v.nhom[0] === 'tron' ? 1 : v.nhom[0] ? 2 : 0, yen ? v.bi.flatMap((q) => (q.roi ? [9, 9] : [so5(q.x), so5(q.z)])) : [], this.cu ?? 0]; }
  nghe(t: TinBida | null) { this.tin = t; }
  private datBi(o: number[]) { if (o.length === 32) this.van!.bi.forEach((b, i) => { b.roi = o[i * 2] > 5; if (!b.roi) { b.x = o[i * 2]; b.z = o[i * 2 + 1]; } }); }
  private choBan(dt: number) {
    const b = this.ban!, t = this.tin, v = this.van!; if (!t || t.n !== b.n || t.vai === b.vai) { if (this.pha !== 'cho-ban' && this.pha !== 'xong' && (this.bo += dt) > 6) { this.w.d.ui.toast(`${b.ten} rời bàn rồi. Hẹn ván sau!`, 4); this.ra(); } return; }
    this.bo = 0; if (this.pha === 'cho-ban') { this.sangLuot(); this.w.d.sound.whistle(); this.w.d.ui.toast('Bạn vào bàn rồi, phá bàn đi!', 3); }
    if (this.pha === 'lan' || this.pha === 'thoc' || this.pha === 'xong') return;
    // Bạn vừa đánh cú kế tiếp: đánh lại y hệt trên bàn của mình.
    if (t.cu && t.cu[0] === v.so && v.luot !== this.toi) return this.thoc(t.cu[1], t.cu[2]);
    // Hai bàn lệch nhau chút nào thì theo bàn của người rủ.
    if (b.vai === 1 && t.so === v.so && t.bi.length === 32 && (t.luot !== v.luot || (t.nhom === 1) !== (v.nhom[0] === 'tron') || !!t.nhom !== !!v.nhom[0])) { this.datBi(t.bi); v.luot = t.luot; v.nhom = t.nhom ? (t.nhom === 1 ? ['tron', 'khoang'] : ['khoang', 'tron']) : [null, null]; this.veBi(v.bi); this.sangLuot(); }
  }
  private veBi(bi: Bi[], dt = 0) { for (const [i, b] of bi.entries()) { const m = this.bi[i]; if (dt && !b.roi) { const v = Math.hypot(b.vx, b.vz); if (v) m.quaternion.premultiply(Q.setFromAxisAngle(V.set(b.vz / v, 0, -b.vx / v), (v * dt) / BAN.r)); } if (b.roi) { m.position.y -= dt * 0.6; m.visible = m.position.y > CAO - 0.12 && dt > 0; if (dt === 0) m.visible = false; } else { m.visible = true; m.position.set(b.x, CAO, b.z); } } }
  private quay(c: T.PerspectiveCamera) {
    const v = this.van; if (!v) return; const b = v.bi[0], cua = v.luot === this.toi && (this.pha === 'ngam' || this.pha === 'luc'), sx = Math.sin(this.goc), sz = Math.cos(this.goc);
    if (this.tren) { V.set(BIDA.x, this.y + 2.32, BIDA.z + 0.02); this.may.lerp(V, 0.14); this.nhin.lerp(V.set(BIDA.x, this.y + 0.9, BIDA.z), 0.2); } else if (cua && !b.roi) { V.set(BIDA.x + b.x - sx * 1.25, this.y + 1.62, BIDA.z + b.z - sz * 1.25); this.may.lerp(V, 0.14); this.nhin.lerp(V.set(BIDA.x + b.x + sx * 0.6, this.y + 0.95, BIDA.z + b.z + sz * 0.6), 0.2); } else { V.set(BIDA.x + 0.2, this.y + 2.35, BIDA.z + 1.75); this.may.lerp(V, 0.06); this.nhin.lerp(V.set(BIDA.x, this.y + 0.85, BIDA.z), 0.08); }
    c.position.copy(this.may); c.lookAt(this.nhin); const rong = this.tren ? 74 : 55; if (c.fov !== rong) { c.fov = rong; c.updateProjectionMatrix(); }
  }
  /** Chỗ người cầm cơ đứng: phía sau bi trắng, ngoài mép bàn. */
  private dung(): [number, number, number] { const b = this.van!.bi[0], dx = -Math.sin(this.goc), dz = -Math.cos(this.goc), X = BAN.dai + 0.42, Z = BAN.rong + 0.42, tx = dx > 0 ? (X - b.x) / dx : dx < 0 ? (-X - b.x) / dx : 9, tz = dz > 0 ? (Z - b.z) / dz : dz < 0 ? (-Z - b.z) / dz : 9, t = Math.min(tx, tz); return [b.x + dx * t, b.z + dz * t, this.goc]; }
  update(dt: number, time: number) {
    const { player, input, sound } = this.w.d, d = Math.hypot(player.pos.x - BIDA.x, player.pos.z - BIDA.z); this.group.visible = d < 90; if (!this.group.visible && !this.van) return; const v = this.van;
    if (!v) { this.coBa.position.set(-2.6, 0.15, 1.6); this.coBa.pose(0, 0); if (d < 25) { this.coBa.rotation.y = Math.atan2(player.pos.x - BIDA.x + 2.6, player.pos.z - BIDA.z - 1.6); this.coBa.wave(time); } return; }
    this.t += dt; if (input.hit('KeyC')) this.tren = !this.tren; if (input.hit('KeyX') && this.pha !== 'lan') { this.w.d.ui.toast('Gác cơ. Hẹn ván sau!'); return this.ra(); }
    if (this.ban) { this.choBan(dt); if (!this.van) return; }
    if (this.pha === 'ngam') { this.goc -= input.dragX * 0.0026 + (+input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft')) * dt * (input.down('ShiftLeft') ? 0.08 : 0.5); if (input.hit('Space')) this.hook(); }
    else if (this.pha === 'luc') { const k = (this.t / 1.1) % 2; this.luc = k < 1 ? k : 2 - k; if (input.hit('Space') || input.clicked) this.hook(); }
    else if (this.pha === 'doi' && !this.ban) { this.chon ??= mayDanh(v, this.tay, Math.random); const l = this.chon.goc - this.goc; this.goc += Math.atan2(Math.sin(l), Math.cos(l)) * Math.min(1, dt * 4); if (this.t > 1.7) this.thoc(this.chon.goc, this.chon.suc); }
    else if (this.pha === 'thoc' && this.t > 0.13) this.danh();
    if (this.pha === 'lan') {
      this.ke = Math.min(0.1, this.ke + dt); let to = 0; const roi0 = this.k.roi.length; while (this.ke >= BAN.buoc) { this.ke -= BAN.buoc; to = Math.max(to, buocBida(v.bi, this.k)); }
      if (to > 1.2) sound.kick(); else if (to > 0.12) sound.tickTock(); if (this.k.roi.length > roi0) sound.coin(); this.veBi(v.bi, dt);
      if (!dangLan(v) && this.t > 0.4) { xetCu(v, this.k, this.truoc); this.veBi(v.bi); if (v.vua && v.thang === null) this.w.d.ui.toast(`${v.luot === this.toi ? 'Lượt bạn' : `Lượt ${this.ban?.ten ?? 'Cô Ba'}`} · ${v.vua}`, 2); if (this.k.roi.some((i) => nhomCua(i))) sound.good(); this.sangLuot(); }
    }
    const cam = this.pha === 'ngam' || this.pha === 'luc' || this.pha === 'thoc' || (this.pha === 'doi' && !this.ban), b = v.bi[0]; this.co.visible = cam && !b.roi; this.thanh.hidden = this.pha !== 'luc'; (this.thanh.firstElementChild as HTMLElement).style.width = `${this.luc * 100}%`;
    if (cam) { const lui = BAN.r + 0.02 + (this.pha === 'thoc' ? Math.max(0, 1 - this.t / 0.13) * this.luc * 0.35 : this.pha === 'luc' ? this.luc * 0.35 : 0.04 + Math.sin(time * 3) * 0.012); this.co.position.set(b.x - Math.sin(this.goc) * lui, CAO + 0.012, b.z - Math.cos(this.goc) * lui); this.co.rotation.set(0.075, this.goc, 0, 'YXZ'); }
    const xem = (this.pha === 'ngam' || this.pha === 'luc') && !b.roi; this.vach.visible = this.bong.visible = xem; this.vach2.visible = false;
    if (xem) { const n = ngam(v, this.goc), y = CAO, set = (l: T.Line, x0: number, z0: number, x1: number, z1: number) => { const p = l.geometry.getAttribute('position') as T.BufferAttribute; p.setXYZ(0, x0, y, z0); p.setXYZ(1, x1, y, z1); p.needsUpdate = true; }; set(this.vach, b.x, b.z, n.x, n.z); this.bong.position.set(n.x, y, n.z); if (n.bi !== null) { const q = v.bi[n.bi], dai = this.ban ? 0.22 : 0.16 + this.tay * 4; this.vach2.visible = true; set(this.vach2, q.x, q.z, q.x + n.hx * dai, q.z + n.hz * dai); } (this.bong.material as T.MeshBasicMaterial).color.set(n.bi !== null && !duocDanh(v, this.toi).includes(n.bi) ? '#ff5a4a' : '#ffffff'); }
    // Ai tới lượt thì cúi xuống cầm cơ, người kia đứng xem.
    const [px, pz, ph] = b.roi ? [0, BAN.rong + 1.2, Math.PI] : this.dung(), luotToi = v.luot === this.toi && this.pha !== 'xong' && this.pha !== 'cho-ban', y = this.y + 0.15;
    if (luotToi && cam) player.hold(BIDA.x + px, y, BIDA.z + pz, ph, false, (q) => q.bida(this.pha === 'thoc' ? 1 : 0)); else player.hold(BIDA.x - 2.7, y, BIDA.z + 0.9, 1.9, false);
    player.root.visible = !(luotToi && (this.pha === 'ngam' || this.pha === 'luc') && !this.tren);
    this.coBa.visible = !this.ban; if (!this.ban) { if (!luotToi && cam) { this.coBa.position.set(px, 0.15, pz); this.coBa.rotation.y = ph; this.coBa.bida(this.pha === 'thoc' ? 1 : 0); } else { this.coBa.position.set(1.0, 0.15, -1.75); this.coBa.rotation.y = 0; this.coBa.pose(0, 0); } }
  }
}
