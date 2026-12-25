import * as T from 'three';
import { bigHeight } from '../shared/dia-hinh';
import { CHAI, COT, HC, HANG_VE, LO_TO, MANG, NEM, NHIP, RAO, SO_HANG, SO_TO, SO_VONG, buocLoTo, daKeu, diemLoTo, diemThung, hoKinh, lucDung, moiLoTo, moiThung, nhayThung, roiVong, thangBang, totNhat, trungChai, type VanLoTo, type VanThung } from '../shared/hoi-cho';
import { Person, type Look } from '../entities/Person';
import { Lion } from '../festival/Lion';
import type { Thing } from '../village/Village';
import { soloMesh, soMesh } from '../world/DaiLuc';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const W = 720, H = 600, V = new T.Vector3(), M = new T.Matrix4(), BI = ['#d8362f', '#e8a01f', '#2f8fd0', '#3f9f4a', '#b04fc0', '#ef7fa6'], TEN_BAN = ['Bà Sáu Trầu', 'Anh Ba Gác', 'Bé Na'];
const O = 74, VX = 26, VY = 300; // vé dò trên bảng
interface VanNem { con: number; diem: number; co: Set<number>; goc: number; luc: number; giu: boolean; bay: { t: number; x: number; z: number; tai: number } | null; cho: number }
const DAN: { at: [number, number]; ry: number; look: Look }[] = [
  { at: [-2.4, 3.4], ry: 0, look: { outfit: 'ba-ba', top: '#7a4fb0', bottom: '#1e1b22', hair: 'bui', hairColor: '#efe9df' } }, { at: [2.4, 3.4], ry: 0, look: { top: '#2f8fb8', bottom: '#3a4660', hat: 'luoi-trai', hatColor: '#d8362f' } }, { at: [4, 4.2], ry: -0.3, look: { top: '#ffd23f', bottom: '#ef7fa6', hair: 'be' } },
  { at: [7.4, -4.2], ry: 1.3, look: { outfit: 'hoodie', top: '#3f9f4a', bottom: '#23242c' } }, { at: [8, -1.6], ry: 1.6, look: { outfit: 'ao-dai', top: '#f3a6c0', bottom: '#fffaf0', hair: 'dai' } }, { at: [-8.4, -6.6], ry: -1.2, look: { top: '#e8722a', bottom: '#2b2b34', hair: 'xoan' } },
];

/** Hội Chợ Đêm cạnh Hội An: chơi lô tô với bà con, múa lân trên Mai Hoa Thung, ném vòng cổ chai. */
export class HoiCho implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Thi lô tô Hội Chợ Đêm', note: 'Nghe kêu số, dò vé, đủ một hàng thì hô Kinh', x: LO_TO.x, z: LO_TO.z, game: 'lo-to' },
    { name: 'Thi múa lân Mai Hoa Thung', note: 'Giữ thăng bằng, canh sức nhảy qua mười hai cột thép', x: COT[0].x - 2.5, z: COT[0].z, game: 'mai-hoa' },
    { name: 'Thi ném vòng cổ chai', note: 'Mười vòng, chai càng xa điểm càng cao', x: NEM.x + 1, z: NEM.z, game: 'nem-vong' },
  ];
  lo: VanLoTo | null = null; thung: VanThung | null = null; nem: VanNem | null = null;
  private y = bigHeight(HC.x, HC.z); private ui = new Khung(W, H, 'Vé lô tô'); private thanh = document.createElement('div'); private bang = document.createElement('div');
  private long = soloMesh('long-cau'); private lan = new Lion(); private keu: Person; private dan: Person[] = []; private vong: T.Mesh[] = []; private chai: T.Mesh[] = []; private vach: T.Mesh; private cauRao = ''; private quayLong = 0; private het = 0; private bat = 0; private may = new T.Vector3(); private nhin = new T.Vector3(); private phach = 0; private ho = 0;
  constructor(private w: TheGioi) {
    const g = this.group, y = this.y; g.position.set(HC.x, y, HC.z);
    this.long.position.set(-1.5, 0.75 + 1.55, 12.4); this.long.rotation.y = Math.PI; g.add(this.long);
    this.keu = new Person({ outfit: 'ao-dai', top: '#ffd23f', bottom: '#fffaf0', hair: 'bui', hat: 'hoa', hatColor: '#d8362f' }); this.keu.position.set(0.6, 0.75, 11.8); this.keu.rotation.y = Math.PI; g.add(this.keu);
    for (const d of DAN) { const p = new Person(d.look); p.position.set(d.at[0], bigHeight(HC.x + d.at[0], HC.z + d.at[1]) - y, d.at[1]); p.rotation.y = d.ry; this.dan.push(p); g.add(p); }
    const cot = soMesh('cot-thung', COT.length), dia = soMesh('dia-thung', COT.length), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), s = new T.Vector3();
    COT.forEach((c, i) => { q.setFromAxisAngle(up, this.huong(i)); V.set(c.x - HC.x, this.caoCot(i) - y, c.z - HC.z); dia.setMatrixAt(i, M.compose(V, q, s.set(1, 1, 1))); cot.setMatrixAt(i, M.compose(V, q, s.set(1.3, c.y + 2.6, 1.3))); });
    cot.computeBoundingSphere(); dia.computeBoundingSphere(); g.add(cot, dia);
    CHAI.forEach((c, i) => { const m = soloMesh('chai-nem', BI[(i * 5) % 6]); this.chai.push(m); m.position.copy(this.oQuay(c.x, c.z, this.bac(c.x))); g.add(m); });
    for (let i = 0; i < SO_VONG; i++) { const m = soloMesh('vong-nem'); m.visible = false; this.vong.push(m); g.add(m); }
    this.vach = new T.Mesh(new T.PlaneGeometry(0.09, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), new T.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.85, depthTest: false })); this.vach.renderOrder = 5; this.vach.visible = false; g.add(this.vach);
    g.add(this.lan); this.datLan(0, 0); this.thanh.className = 'lucgon'; this.thanh.innerHTML = '<i></i><b></b>'; this.bang.className = 'bangqua'; this.thanh.hidden = this.bang.hidden = true; document.body.append(this.thanh, this.bang);
  }
  get busy() { return !!(this.lo || this.thung || this.nem); }
  /** Nóc cột thứ `i` cao bao nhiêu. */
  private caoCot(i: number) { return this.y + 0.4 + COT[i].y; }
  private huong(i: number) { const a = COT[Math.max(0, Math.min(COT.length - 2, i))], b = COT[Math.max(0, Math.min(COT.length - 2, i)) + 1]; return Math.atan2(b.x - a.x, b.z - a.z); }
  /** Quầy ném vòng quay mặt về hướng tây: đổi toạ độ quầy ra toạ độ của nhóm. */
  private oQuay(x: number, z: number, y: number) { return new T.Vector3(NEM.x - HC.x - x, bigHeight(NEM.x - 3, NEM.z) - this.y + y, NEM.z - HC.z - z); }
  private bac(x: number) { return x < 2.85 ? 0 : x < 3.95 ? 0.5 : x < 5.05 ? 0.75 : x < 6.15 ? 1 : 0; }

  things(): Thing[] {
    const p = this.w.d.player.pos; if (this.busy || this.w.driving || Math.hypot(p.x - HC.x, p.z - HC.z) > HC.r + 6) return [];
    return [
      { x: LO_TO.x, z: LO_TO.z, reach: 3.6, weight: 2, label: 'Mua vé lô tô', act: () => this.vaoLo() },
      { x: this.places[1].x, z: this.places[1].z, reach: 3, weight: 2, label: 'Múa lân Mai Hoa Thung', act: () => this.vaoThung() },
      { x: NEM.x + 0.8, z: NEM.z, reach: 2.8, weight: 2, label: 'Ném vòng cổ chai', act: () => this.vaoNem() },
    ];
  }
  private mo() { if (this.w.busyNow) { this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); return false; } this.w.vui.sung.toggle(false); this.het = 0; this.bat = 0.3; this.w.d.sound.good(); return true; }
  private dong(id: string, score: number, thang: boolean, loi: string) {
    const w = this.w, cu = w.state.rong.games[id] ?? 0, truoc = w.state.coins; this.ra(); if (score > 0) w.send({ type: 'tro-choi', id, score }); if (thang) { w.celebrate(); w.d.sound.win(); } else w.d.sound.bad();
    w.reward(loi, w.state.coins - truoc, score > cu ? 'Kỷ lục mới!' : `${score} điểm, kỷ lục ${cu}`);
  }
  ra() {
    const { player, view } = this.w.d; if (this.thung) { this.w.warp(this.places[1].x, this.places[1].z, 1.5); this.datLan(0, 0); } this.lo = this.thung = this.nem = null; view.film = null; player.busy = false; player.root.visible = true; this.ui.show(false); this.thanh.hidden = this.bang.hidden = true; this.vach.visible = false; for (const m of this.vong) m.visible = false;
  }

  // ----- Lô tô -----
  vaoLo() { if (!this.mo()) return; this.lo = moiLoTo(); this.cauRao = 'Cờ ra con mấy, con mấy gì đây...'; this.w.warp(LO_TO.x, LO_TO.z, 0); this.w.d.player.busy = true; this.ui.show(true); }
  private kinh() { const v = this.lo!; if (hoKinh(v)) { this.cauRao = 'Kinh rồi bà con ơi! Vé này trúng thiệt!'; this.w.d.sound.win(); } else if (v.thang === null) { this.w.d.sound.bad(); this.cauRao = 'Kinh hụt! Ngồi yên nghe thêm mấy số nữa nghen.'; } }
  private veLo(dt: number) {
    const v = this.lo!, u = this.ui, { sound, input } = this.w.d, so = v.thang === null ? buocLoTo(v, dt) : null;
    if (so !== null) { sound.tickTock(); this.quayLong = 1; this.cauRao = RAO[so % 10]; }
    if (v.thang === null && this.bat <= 0 && input.hit('KeyE')) this.kinh();
    for (let q = u.tap(); q; q = u.tap()) {
      if (v.thang !== null) { if (q[1] > H - 66) return this.xongLo(q[0] < W / 2); continue; }
      const i = Math.floor((q[0] - VX) / O), j = Math.floor((q[1] - VY) / O); if (i >= 0 && i < SO_HANG && j >= 0 && j < HANG_VE) { const n = v.ve[j][i]; if (v.dau.has(n)) v.dau.delete(n); else v.dau.add(n); sound.coin(); }
      else if (q[0] > 420 && q[1] > VY && q[1] < VY + 96) this.kinh(); else if (q[0] > 420 && q[1] > VY + 170) return this.ra();
    }
    const c = u.g, cuoi = v.so[v.keu - 1]; c.clearRect(0, 0, W, H); u.box(0, 0, W, H, 20, '#5a1220'); u.box(8, 8, W - 16, 272, 14, '#7f1c2c');
    u.text('LÔ TÔ HỘI CHỢ', 24, 32, 20, '#ffd98a', 'left'); u.text(`Đã kêu ${v.keu}/${SO_TO} số`, W - 24, 32, 15, '#f6d9c4', 'right', 500);
    const to = v.keu ? 1 + Math.max(0, 0.35 - v.t) : 1, mau = BI[Math.floor(((cuoi ?? 1) - 1) / 10)]; c.beginPath(); c.arc(104, 124, 58 * to, 0, 7); c.fillStyle = mau; c.fill(); c.beginPath(); c.arc(104, 124, 42 * to, 0, 7); c.fillStyle = '#fffaf0'; c.fill(); u.text(v.keu ? String(cuoi) : '?', 104, 127, 44 * to, '#3a1016', 'center', 800);
    u.text(v.keu ? `Con mấy? Con số ${cuoi}!` : 'Sắp kêu số đầu tiên', 186, 92, 21, '#ffffff', 'left'); u.text(`"${this.cauRao}"`, 186, 124, 15, '#ffe6b8', 'left', 500);
    c.fillStyle = '#4a0f1a'; c.fillRect(186, 146, 300, 8); c.fillStyle = '#ffd23f'; c.fillRect(186, 146, 300 * Math.max(0, Math.min(1, v.t / NHIP)), 8);
    TEN_BAN.forEach((t, i) => { const n = totNhat(v.may[i], (q) => daKeu(v, q)); u.box(506, 58 + i * 34, 196, 28, 8, '#4a0f1a'); u.text(t, 516, 73 + i * 34, 14, '#f6d9c4', 'left', 600); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(630 + k * 15, 72 + i * 34, 5, 0, 7); c.fillStyle = k < n ? (n >= 4 ? '#ff7a5a' : '#ffd23f') : '#7f1c2c'; c.fill(); } });
    u.text('Mới kêu:', 24, 216, 14, '#f6d9c4', 'left', 500); for (let i = 0; i < Math.min(v.keu, 15); i++) { const n = v.so[v.keu - 1 - i], x = 106 + i * 40; c.beginPath(); c.arc(x, 216, 17, 0, 7); c.globalAlpha = 1 - i * 0.045; c.fillStyle = BI[Math.floor((n - 1) / 10)]; c.fill(); u.text(String(n), x, 217, 15, '#fff'); c.globalAlpha = 1; }
    u.text('Bấm vào số trên vé khi nghe kêu trúng. Đủ năm số một hàng thì hô Kinh ngay, bà con cũng đang dò đó!', W / 2, 260, 13, '#f6d9c4', 'center', 500);
    v.ve.forEach((h, j) => h.forEach((n, i) => {
      const x = VX + i * O, y = VY + j * O, d = v.dau.has(n), k = daKeu(v, n); u.box(x + 2, y + 2, O - 4, O - 4, 9, u.over(x, y, O, O) ? '#fff3cf' : '#fffaf0', BI[Math.floor((n - 1) / 10)], 3); u.text(String(n), x + O / 2, y + O / 2 + 1, 30, '#3a1016', 'center', 800);
      if (d) { c.beginPath(); c.arc(x + O / 2, y + O / 2, 28, 0, 7); c.fillStyle = k ? '#2f9f4ab0' : '#8a8a8ab0'; c.fill(); u.text(k ? '✓' : '?', x + O - 15, y + 17, 17, '#ffffff'); }
    }));
    const san = v.phat <= 0 && v.thang === null; u.box(420, VY, 280, 96, 18, san ? (u.over(420, VY, 280, 96) ? '#ffe27a' : '#ffd23f') : '#8a6a4a'); u.text(v.phat > 0 ? `Chờ ${v.phat} số nữa` : 'KINH! (E)', 560, VY + 49, v.phat > 0 ? 22 : 34, '#5a1220', 'center', 800);
    u.text('Hô trật thì phải im ba số.', 560, VY + 122, 14, '#f6d9c4', 'center', 500); if (v.thang === null) { u.box(420, VY + 170, 280, 46, 12, '#7f1c2c'); u.text('Nghỉ chơi', 560, VY + 194, 16, '#f6d9c4'); }
    if (v.thang !== null) { u.box(110, 150, W - 220, 100, 18, v.thang ? '#23384a' : '#1f6f3a', '#ffd98a', 3); u.text(v.thang ? `${TEN_BAN[v.thang - 1]} kinh rồi!` : 'Bạn KINH rồi!', W / 2, 186, 30, '#fff'); u.text(`${diemLoTo(v)} điểm, sau ${v.keu} số`, W / 2, 224, 17, '#ffe6b8', 'center', 500); u.box(12, H - 62, W / 2 - 18, 50, 12, '#ffd23f'); u.text('Mua vé khác', W / 4, H - 36, 19, '#5a1220'); u.box(W / 2 + 6, H - 62, W / 2 - 18, 50, 12, '#8a3a44'); u.text('Lãnh thưởng rồi về', (W * 3) / 4, H - 36, 19, '#fff'); }
  }
  private xongLo(nua: boolean) { const v = this.lo!, ho = v.thang === 0; this.dong('lo-to', diemLoTo(v), ho, ho ? 'Trúng lô tô!' : 'Người khác kinh trước'); if (nua) this.vaoLo(); }

  // ----- Mai Hoa Thung -----
  vaoThung() { if (!this.mo()) return; const { player, view, input } = this.w.d; this.thung = moiThung(); player.busy = true; player.root.visible = false; input.free = false; this.may.set(0, 0, 0); view.film = (c) => this.quayLan(c); this.thanh.hidden = this.bang.hidden = false; this.w.d.ui.toast('Giữ Space lấy đà, thả ra lúc thanh tới vạch trắng. Lân nghiêng bên nào thì bấm A hoặc D để kéo lại.', 7); }
  /** Lân đứng ở cột `i`, hoặc đang trên đường tới cột kế, `k` từ 0 tới 1. */
  private datLan(i: number, k: number, lech = 0) {
    const j = Math.min(COT.length - 1, i + 1), a = COT[i], b = COT[j], q = k + lech, y = this.caoCot(i) + (this.caoCot(j) - this.caoCot(i)) * k + Math.sin(Math.PI * Math.min(1, k)) * 1.1, h0 = this.huong(i), h1 = this.huong(j);
    this.lan.position.set(a.x + (b.x - a.x) * q - HC.x, y - this.y, a.z + (b.z - a.z) * q - HC.z); this.lan.rotation.set(0, h0 + Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) * k, 0);
  }
  private quayLan(c: T.PerspectiveCamera) {
    const p = this.lan.position, i = Math.min(COT.length - 2, this.thung?.i ?? 0), h = this.huong(i), out = Math.atan2(COT[i].x - HC.x, COT[i].z - HC.z); V.set(HC.x + p.x - Math.sin(h) * 5.2 - Math.sin(out) * 3.4, this.y + Math.max(1, p.y) + 2.5, HC.z + p.z - Math.cos(h) * 5.2 - Math.cos(out) * 3.4);
    if (!this.may.lengthSq()) { this.may.copy(V); this.nhin.set(HC.x + p.x, this.y + p.y + 1.2, HC.z + p.z); } this.may.lerp(V, 0.06); this.nhin.lerp(V.set(HC.x + p.x + Math.sin(h) * 1.4, this.y + p.y + 0.9, HC.z + p.z + Math.cos(h) * 1.4), 0.12); c.position.copy(this.may); c.lookAt(this.nhin);
  }
  private chayThung(dt: number, time: number) {
    const v = this.thung!, { input, sound, ui } = this.w.d, cuoi = COT.length - 1; v.t += dt; let suc = 0.35;
    if (v.xong || v.mang <= 0) { this.het += dt; if (v.pha !== 'nga') this.datLan(v.i, 0); suc = v.xong ? 1 : 0; if (this.het > 2.6) this.dong('mai-hoa', diemThung(v), v.xong, v.xong ? 'Hái được lộc trên cột cuối!' : `Té ở cột số ${v.i + 1}`); }
    else if (v.pha === 'dung') {
      this.datLan(v.i, 0); const giu = this.bat <= 0 && input.down('Space', 'KeyE');
      if (v.t > 0.5 && thangBang(v, input.moveX, Math.sin(time * 1.3 + v.i), dt)) this.te();
      else if (giu && v.t > 0.25) { v.luc = Math.min(1, v.luc + dt * 0.62); suc = 0.1; if (v.luc >= 1) this.nhay(); } else if (v.luc > 0) this.nhay();
      this.lan.rotation.z = v.lac * 0.42;
    } else if (v.pha === 'bay') {
      const k = Math.min(1, v.t / 0.62), d = v.toi ? 0 : Math.max(-0.45, Math.min(0.45, (v.luc - lucDung(v.i)) * 2)) * k; this.datLan(v.i, k, d); suc = 0.8;
      if (k >= 1) { if (v.toi) { v.i++; v.pha = 'dung'; v.t = v.luc = 0; v.lac = (Math.random() < 0.5 ? -1 : 1) * 0.12; v.vl = 0; sound.kick(); if (v.i === cuoi) { v.xong = true; sound.win(); this.w.celebrate(); } } else this.te(); }
    } else { this.lan.position.y = Math.max(0.1, this.lan.position.y - dt * (2 + v.t * 9)); this.lan.rotation.z += (this.lan.rotation.z < 0 ? -1 : 1) * dt * 1.6 * (this.lan.position.y > 0.1 ? 1 : 0); suc = 0; if (v.t > 1.3 && v.mang > 0) { v.pha = 'dung'; v.t = v.luc = v.lac = v.vl = 0; this.datLan(v.i, 0); ui.toast(`Còn ${v.mang} lượt, đứng lại cột ${v.i + 1} nào!`, 3); } }
    this.phach += dt * 2.3; if (Math.floor(this.phach) !== Math.floor(this.phach - dt * 2.3) && v.pha !== 'nga') sound.hitDrum(Math.floor(this.phach) % 4 === 0 ? 0 : 1, true);
    this.lan.update(dt, this.phach, suc, 0); const o = this.thanh; o.hidden = v.pha !== 'dung' || v.xong; (o.children[0] as HTMLElement).style.width = `${v.luc * 100}%`; (o.children[1] as HTMLElement).hidden = false; (o.children[1] as HTMLElement).style.left = `${lucDung(Math.min(cuoi - 1, v.i)) * 100}%`;
    if (this.thung) this.bang.textContent = `Mai Hoa Thung\nCột ${v.i + 1}/${COT.length}\nLượt: ${'♥'.repeat(v.mang)}${'·'.repeat(MANG - v.mang)}\nNhảy đẹp: ${v.dep}`;
  }
  private nhay() { const v = this.thung!, k = nhayThung(v); this.w.d.sound.wood(); if (k === 'dep') this.w.shout('Đẹp!', V.set(HC.x + this.lan.position.x, this.y + this.lan.position.y + 2.6, HC.z + this.lan.position.z)); }
  private te() { const v = this.thung!; v.pha = 'nga'; v.t = 0; v.mang--; this.w.d.sound.bad(); }

  // ----- Ném vòng -----
  vaoNem() { if (!this.mo()) return; const { player, view, input } = this.w.d; this.nem = { con: SO_VONG, diem: 0, co: new Set(), goc: 0, luc: 0, giu: false, bay: null, cho: 0 }; this.w.warp(NEM.x + 0.5, NEM.z, -Math.PI / 2); player.busy = true; input.free = false; view.film = (c) => { c.position.set(NEM.x + 0.9, this.y + 2.25, NEM.z); c.lookAt(NEM.x - 4.2, this.y + 0.75, NEM.z); }; player.root.visible = false; this.bang.hidden = false; this.w.d.ui.toast('A D để ngắm, giữ Space lấy đà rồi thả. Hàng xa hai mươi điểm một chai.', 6); }
  private chayNem(dt: number, time: number) {
    const g = this.nem!, { input, sound, player } = this.w.d; player.hold(NEM.x + 0.5, this.w.d.world.floor(NEM.x + 0.5, NEM.z, this.y + 1), NEM.z, -Math.PI / 2 - g.goc, false);
    if (g.bay) {
      const b = g.bay; b.t += dt; const m = this.vong[SO_VONG - 1 - g.con], k = Math.min(1, b.t / 0.7), p0 = this.oQuay(0.1, 0, 1.35), y1 = this.bac(b.x) + (b.tai >= 0 ? 0.32 : 0.04), p1 = this.oQuay(b.x, b.z, y1); if (b.tai >= 0) { const c = CHAI[b.tai]; p1.copy(this.oQuay(c.x, c.z, y1)); }
      m.visible = true; m.position.lerpVectors(p0, p1, k); m.position.y += Math.sin(Math.PI * k) * 0.9; m.rotation.set(k < 1 ? 0.3 : 0, time * 9, 0);
      if (k >= 1) { g.bay = null; g.cho = 0.35; if (b.tai >= 0) { const c = CHAI[b.tai]; g.co.add(b.tai); g.diem += c.diem; sound.coin(); this.w.shout(`+${c.diem}`, V.copy(p1).add(this.group.position).setY(this.y + p1.y + 0.9)); } else sound.wood(); }
    } else if (g.con <= 0) { this.het += dt; if (this.het > 1) return this.dong('nem-vong', g.diem, g.diem >= 60, g.diem >= 60 ? 'Trúng gấu bông bự!' : 'Hết vòng rồi'); }
    else if ((g.cho -= dt) <= 0 && this.bat <= 0) {
      g.goc = Math.max(-0.55, Math.min(0.55, g.goc + input.moveX * dt * 0.42)); const giu = input.down('Space', 'KeyE');
      if (giu) { g.giu = true; g.luc = Math.min(1, g.luc + dt * 0.6); }
      if (g.giu && (!giu || g.luc >= 1)) { const [x, z] = roiVong(-g.goc, g.luc); g.con--; g.bay = { t: 0, x, z: -z, tai: trungChai(x, -z, g.co) }; g.giu = false; g.luc = 0; sound.squirt(); }
    }
    const ngam = !g.bay && g.con > 0; this.vach.visible = ngam; if (ngam) { this.vach.position.copy(this.oQuay(0.7, 0, 1.06)); this.vach.rotation.y = Math.PI / 2 - g.goc; this.vach.scale.set(1, 1, 5.6); }
    this.thanh.hidden = !ngam; (this.thanh.children[0] as HTMLElement).style.width = `${g.luc * 100}%`; (this.thanh.children[1] as HTMLElement).hidden = true; this.bang.textContent = `Ném vòng cổ chai\nCòn ${g.con} vòng\n${g.diem} điểm`;
  }

  hook() { if (!this.busy) return false; return true; }
  hud() { return this.lo ? null : this.thung ? (this.thung.xong ? 'Hái lộc đầu xuân!' : 'Giữ Space lấy đà, thả ở vạch trắng · A D giữ thăng bằng · X nghỉ') : this.nem ? 'A D ngắm · giữ Space rồi thả để ném · X nghỉ' : null; }
  update(dt: number, time: number, _night: number) {
    const { player, input } = this.w.d, d = Math.hypot(player.pos.x - HC.x, player.pos.z - HC.z); this.group.visible = d < 110; if (!this.group.visible && !this.busy) return; this.bat -= dt;
    if (this.busy && input.hit('KeyX')) return this.ra();
    if (d < 60) {
      this.quayLong = Math.max(0, this.quayLong - dt * 0.8); this.long.rotation.x += dt * (0.6 + this.quayLong * 9); this.keu.wave(time);
      this.dan.forEach((p, i) => { if (i < 3 && !this.lo) p.pose(0, 0); else p.dance(time + i * 0.7, 0.4); });
      if (!this.thung) { this.phach += dt * 1.2; this.lan.update(dt, this.phach, d < 30 ? 0.5 : 0.2, 0); }
      if (d < 30 && !this.busy && (this.ho -= dt) < 0) { this.ho = 9 + Math.random() * 6; this.w.shout(RAO[Math.floor(Math.random() * 10)], V.set(HC.x + 0.6, this.y + 3, HC.z + 11.8)); }
    }
    if (this.lo) this.veLo(dt); else if (this.thung) this.chayThung(dt, time); else if (this.nem) this.chayNem(dt, time);
  }
}
