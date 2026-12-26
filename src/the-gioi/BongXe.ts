import * as T from 'three';
import { Person } from '../entities/Person';
import { SAN_XE as S, buocTran, choDung, diemTran, docTran, goiTran, tranMoi, xeMoi, type Doi, type Tran, type XeSan } from '../shared/bong-xe';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { Xe } from '../world/XeCo';
import { clockText } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

export const MAU_DOI = ['#ff7a2e', '#2f8fe8'] as const, TEN_DOI = ['Cam', 'Xanh'] as const;
const CUA = { x: S.x, z: S.z + S.rong + 7.5 }, V = new T.Vector3(), W = new T.Vector3(), GOC = 0.12;
/** Trận chơi chung: số lượt, ai giữ trận, mình thuộc đội nào. */
export interface SanBan { n: number; chu: string; doi: Doi }

/** Bóng đá xe: hai đội lái xe húc trái bóng khổng lồ vào khung thành. Chơi với máy hoặc với bạn bè. */
export class BongXe implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Bóng Đá Xe', note: 'Lái xe húc bóng khổng lồ, hai đấu hai, có ni-tơ', x: CUA.x, z: CUA.z, game: 'bong-xe' }];
  private quan = new Person({ outfit: 'hoodie', top: '#1f1f28', bottom: '#2b2b38', accent: '#ffd23f', hat: 'luoi-trai', hatColor: '#ffd23f' });
  private bong = soloMesh('bong-lon');
  private vet: T.Mesh;
  private sao: T.Object3D[] = [];
  private bang: T.Mesh; private ve: CanvasRenderingContext2D; private hinh: T.CanvasTexture; private bangKey = '';
  private giay: { p: T.Points; v: Float32Array; t: number };
  private el = document.createElement('div');
  private elKey = '';
  private nen: number;
  private xem = new Map<string, { xe: Xe; lua: T.Mesh; id: string }>();
  private t: Tran | null = null;
  private toi: XeSan | null = null;
  private truoc = '';
  private ban_ = 0;
  private theo = true;
  private cam = new T.Vector3();
  private nhin = new T.Vector3();
  private xong = 0; private quit = -9; private gio = 0; private rung = 0;
  /** Trận trưng bày: không ai chơi thì máy đá với máy cho người đi ngang xem. */
  private trung: Tran | null = null;
  ban: SanBan | null = null;
  /** Lượt chơi chung lớn nhất từng thấy. */
  daChoi = 0;
  constructor(private w: TheGioi) {
    const { world } = w.d; this.nen = world.height(S.x, S.z) + GOC;
    this.quan.position.set(CUA.x + 2, world.height(CUA.x + 2, CUA.z), CUA.z); world.collision.addCircle(CUA.x + 2, CUA.z, 0.4, this.nen + 2);
    this.bong.scale.setScalar(S.bong);
    this.vet = new T.Mesh(new T.RingGeometry(1.1, 1.45, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff8d8', transparent: true, opacity: 0.6, depthWrite: false }));
    for (let i = 0; i < 6; i++) { const m = soloMesh('manh-sao'); m.scale.setScalar(1.5); this.sao.push(m); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 208; this.ve = c.getContext('2d')!; this.hinh = new T.CanvasTexture(c); this.hinh.colorSpace = T.SRGBColorSpace;
    this.bang = new T.Mesh(new T.PlaneGeometry(12, 4.87), new T.MeshBasicMaterial({ map: this.hinh })); this.bang.position.set(S.x, world.height(S.x, S.z + S.rong + 5) + 9.6, S.z + S.rong + 4.68); this.bang.rotation.y = Math.PI;
    const n = 160, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const mau = new Float32Array(n * 3), cs = ['#ffd23f', '#ff7a2e', '#2f8fe8', '#ffffff', '#e0457b'].map((q) => new T.Color(q)); for (let i = 0; i < n; i++) cs[i % 5].toArray(mau, i * 3); g.setAttribute('color', new T.BufferAttribute(mau, 3));
    this.giay = { p: new T.Points(g, new T.PointsMaterial({ size: 0.42, vertexColors: true })), v: new Float32Array(n * 3), t: 0 }; this.giay.p.visible = false; this.giay.p.frustumCulled = false;
    this.el.id = 'bongxe'; this.el.hidden = true; document.body.append(this.el);
    this.group.add(this.quan, this.bong, this.vet, ...this.sao, this.bang, this.giay.p); this.group.visible = false;
  }
  get busy() { return !!this.t; }
  /** Xe mình đang lái trong sân, để máy bạn bè vẽ theo và để kêu tiếng máy. */
  get xe(): Xe | null { return this.toi ? this.xem.get(this.toi.id)?.xe ?? null : null; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.t || this.w.driving || Math.hypot(p.x - CUA.x, p.z - CUA.z) > 6 ? [] : [{ x: CUA.x, z: CUA.z, reach: 5, weight: 2, label: 'Chơi bóng đá xe', act: () => this.chon() }];
  }
  private chon() {
    const w = this.w; if (w.busyNow) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào sân.');
    const vao = (kho: number) => { w.closePicker(); w.fade('Vào sân!', () => this.start(kho)); };
    w.picker('Bóng đá xe, hai đấu hai', 'Đội cam là của bạn. W S A D lái, Shift ni-tơ, Space nhảy, C đổi góc máy.', [
      { text: 'Đá vui', note: 'Đội xanh chạy từ tốn', tag: 'Vào', act: () => vao(0.82) }, { text: 'Đá thật', note: 'Hai đội ngang sức', tag: 'Vào', act: () => vao(1) }, { text: 'Đá giải', note: 'Đội xanh chạy rất gắt', tag: 'Vào', act: () => vao(1.14) },
      ...(w.vui.chung.count ? [{ text: 'Rủ bạn bè trong phòng', note: 'Chia hai đội, thiếu người thì máy đá thay', tag: 'Rủ', act: () => { w.closePicker(); w.vui.chung.bongRu(); } }] : []),
    ]);
  }
  start(kho = 1) { this.vaoSan([xeMoi('toi', 0, false), xeMoi('may0', 0, true, 0.97), xeMoi('may1', 1, true, kho), xeMoi('may2', 1, true, kho * 0.97)], 'toi'); }
  /** Vào trận với bạn bè. Người rủ là máy giữ trận. */
  vaoChung(n: number, chu: string, doi: Doi, toi: string) { this.daChoi = Math.max(this.daChoi, n); this.ban = { n, chu, doi }; this.vaoSan([xeMoi(toi, doi, false)], toi); if (chu === toi) { this.t!.t = 6; } }
  private vaoSan(xe: XeSan[], toi: string) {
    const { player, view, input, ui, sound } = this.w.d;
    this.w.vui.sung.toggle(false); this.doc(); this.trung = null; this.t = tranMoi(xe); this.toi = this.t.xe.find((q) => q.id === toi)!; this.truoc = 'cho'; this.ban_ = 0; this.xong = 0; this.quit = -9; this.gio = 0; this.theo = true;
    this.veXe(0, 0); player.mount = this.xe; player.gesture = null; input.free = false; view.film = (c) => this.quay(c); this.datMay(); this.el.hidden = false; sound.horn();
    ui.toast('Shift: ni-tơ · Space: nhảy · C: đổi góc máy', 6);
  }
  hook() {
    if (!this.t) return false;
    if (this.xong) this.ketThuc(); else if (this.gio - this.quit < 2) { this.w.d.ui.toast('Rời sân rồi. Hẹn trận sau!'); this.ra(); } else { this.quit = this.gio; this.w.d.ui.toast('Bấm E lần nữa để rời sân.', 2); }
    return true;
  }
  hud() { return this.t && this.ban && this.t.pha === 'cho' && this.t.t > 3 ? 'Đang chờ mọi người vào sân...' : null; }
  /** Rời sân, trả người chơi ra cổng. */
  ra() {
    if (!this.t) return;
    const { player, view, world } = this.w.d; this.t = null; this.toi = null; this.ban = null; this.el.hidden = true; this.elKey = ''; view.film = null; player.mount = null; this.doc();
    const [x, z] = world.collision.resolve(CUA.x, CUA.z + 1, 0.45, world.floor(CUA.x, CUA.z + 1)); Object.assign(player.body, { x, z, y: world.floor(x, z), vy: 0, speed: 0, heading: Math.PI }); view.yaw = 0; view.pitch = 0.3;
  }
  private ketThuc() {
    const w = this.w, t = this.t!, me = this.toi!.doi, diem = diemTran(t, me, this.ban_), [a, b] = [t.tiSo[me], t.tiSo[1 - me]], truoc = w.state.coins, old = w.state.rong.games['bong-xe'] ?? 0, ban = this.ban_;
    this.ra(); if (diem) w.send({ type: 'tro-choi', id: 'bong-xe', score: diem });
    w.reward(`${a > b ? 'Thắng rồi' : a === b ? 'Hoà nhau' : 'Thua mất rồi'} ${a} : ${b}`, w.state.coins - truoc, `${ban ? `Bạn ghi ${ban} bàn. ` : ''}${diem > old ? 'Kỷ lục mới!' : `${diem} điểm, kỷ lục ${old}`}`); if (a >= b) w.d.sound.win(); else w.d.sound.bad();
  }
  private doc() { for (const q of this.xem.values()) { q.xe.dispose(); q.lua.removeFromParent(); } this.xem.clear(); }
  private no(x: number, y: number, z: number, vx: number) {
    const g = this.giay, a = g.p.geometry.getAttribute('position') as T.BufferAttribute; g.t = 2.6; g.p.visible = true;
    for (let i = 0; i < a.count; i++) { a.setXYZ(i, x, y, z); const r = Math.random() * 6.3, k = 3 + Math.random() * 11; g.v[i * 3] = Math.cos(r) * k - Math.sign(vx) * 6; g.v[i * 3 + 1] = 5 + Math.random() * 13; g.v[i * 3 + 2] = Math.sin(r) * k; } a.needsUpdate = true;
  }
  /** Vẽ xe theo trạng thái trận. Xe của bạn bè do phần chơi chung vẽ. */
  private veXe(dt: number, time: number) {
    const t = this.t ?? this.trung!, con = new Set<string>();
    for (const q of t.xe) {
      if (q.xa && !q.may) continue;
      con.add(q.id); let o = this.xem.get(q.id); const mau = MAU_DOI[q.doi];
      if (o && o.xe.tint !== mau) { o.xe.dispose(); this.xem.delete(q.id); o.lua.removeFromParent(); o = undefined; }
      if (!o) { const xe = new Xe(q.id === 'toi' || q === this.toi ? 'xe-the-thao' : 'xe-con', S.x + q.x, S.z + q.z, q.h, this.w.d.world, mau); xe.guard = true; xe.solid(false); const lua = new T.Mesh(new T.ConeGeometry(0.3, 1.9, 10).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.85 })); xe.root.add(lua); this.group.add(xe.root); o = { xe, lua, id: q.id }; this.xem.set(q.id, o); }
      const b = o.xe.body, k = Math.min(1, dt * 9); Object.assign(b, { x: S.x + q.x, y: this.nen + q.y, z: S.z + q.z, heading: q.h, v: q.v, steer: q.lenh.lai, pitch: b.pitch + ((q.y > 0.1 ? -q.vy * 0.045 : -q.lenh.ga * 0.03) - b.pitch) * k, roll: b.roll + (q.lenh.lai * Math.min(0.09, Math.abs(q.v) * 0.005) - b.roll) * k });
      o.xe.solid(false); o.xe.draw(dt, time, 1); o.xe.root.visible = true;
      o.lua.visible = (q.lenh.bom && q.nang > 0) || (q.xa && q.v > 21); if (o.lua.visible) { o.lua.position.set(0, 0.5, -3 + Math.sin(time * 40) * 0.1); o.lua.scale.z = 0.8 + Math.random() * 0.6; }
    }
    for (const [id, o] of this.xem) if (!con.has(id)) { o.xe.dispose(); o.lua.removeFromParent(); this.xem.delete(id); }
  }
  private datMay() { const q = this.toi!; this.cam.set(S.x + q.x - Math.sin(q.h) * 14, this.nen + 7, S.z + q.z - Math.cos(q.h) * 14); this.nhin.set(S.x + q.x, this.nen + 1, S.z + q.z); }
  private quay(c: T.PerspectiveCamera) {
    const q = this.toi, t = this.t; if (!q || !t) return;
    const dt = Math.min(0.05, this.nhip), b = t.bong, bx = b.x - q.x, bz = b.z - q.z, d = Math.hypot(bx, bz) || 1, [ux, uz] = this.theo && d > 1.5 ? [bx / d, bz / d] : [Math.sin(q.h), Math.cos(q.h)], lui = 8.6 + Math.abs(q.v) * 0.07;
    V.set(S.x + q.x - ux * lui, this.nen + q.y * 0.7 + 3.7, S.z + q.z - uz * lui); this.cam.lerp(V, 1 - Math.exp(-7 * dt));
    if (this.theo) W.set(S.x + q.x + ux * Math.min(d, 14) * 0.65, this.nen + 1.4 + Math.min(5, b.y * 0.42), S.z + q.z + uz * Math.min(d, 14) * 0.65); else W.set(S.x + q.x + ux * 7, this.nen + q.y * 0.6 + 1.6, S.z + q.z + uz * 7);
    this.nhin.lerp(W, 1 - Math.exp(-10 * dt)); c.position.copy(this.cam); if (this.rung > 0) c.position.y += Math.sin(this.gio * 60) * this.rung * 0.12; c.lookAt(this.nhin);
    const fov = 62 + Math.min(12, Math.max(0, Math.abs(q.v) - 12) * 0.8); if (Math.abs(c.fov - fov) > 0.05) { c.fov += (fov - c.fov) * Math.min(1, dt * 5); c.updateProjectionMatrix(); }
    this.w.d.view.yaw = Math.atan2(this.cam.x - this.nhin.x, this.cam.z - this.nhin.z);
  }
  private nhip = 0;
  private bangVe(t: Tran) {
    const key = `${t.tiSo}|${Math.ceil(t.con)}|${t.them}|${t.pha === 'ghi' ? t.lanGhi.doi : ''}`; if (key === this.bangKey) return; this.bangKey = key;
    const g = this.ve, chu = (s: string, x: number, y: number, px: number, m: string) => { g.font = `800 ${px}px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif`; g.fillStyle = m; g.fillText(s, x, y); };
    g.fillStyle = '#14161d'; g.fillRect(0, 0, 512, 208); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (t.pha === 'ghi') { g.fillStyle = MAU_DOI[t.lanGhi.doi]; g.fillRect(0, 0, 512, 208); chu('VÀO!!!', 256, 110, 120, '#fff'); } else {
      g.fillStyle = MAU_DOI[0]; g.fillRect(14, 44, 150, 150); g.fillStyle = MAU_DOI[1]; g.fillRect(348, 44, 150, 150); chu(String(t.tiSo[0]), 89, 124, 124, '#fff'); chu(String(t.tiSo[1]), 423, 124, 124, '#fff');
      chu(clockText(Math.max(0, Math.ceil(t.con))), 256, 122, 58, '#ffd23f'); chu(t.them ? 'BÀN THẮNG VÀNG' : 'BÓNG ĐÁ XE', 256, 23, 27, '#fff');
    }
    this.hinh.needsUpdate = true;
  }
  private hudVe(t: Tran) {
    const q = this.toi!, dem = t.pha === 'cho' ? String(Math.max(1, Math.min(3, Math.ceil(t.t)))) : t.pha === 'ghi' ? 'VÀO!!!' : t.pha === 'het' ? 'HẾT GIỜ' : '', n = Math.round(q.nang * 20), key = `${t.tiSo}|${Math.ceil(t.con)}|${dem}|${n}|${t.them}`; if (key === this.elKey) return; this.elKey = key;
    const o = (cls: string, text = '') => { const e = document.createElement('span'); e.className = cls; e.textContent = text; return e; }, top = o('bx-so'), a = o('bx-doi', String(t.tiSo[0])), b = o('bx-doi', String(t.tiSo[1])), nt = o('bx-nito'), thanh = o('bx-day');
    a.style.background = MAU_DOI[0]; b.style.background = MAU_DOI[1]; top.append(a, o('bx-gio', t.them ? `Vàng ${clockText(Math.max(0, Math.ceil(t.con)))}` : clockText(Math.max(0, Math.ceil(t.con)))), b); thanh.style.width = `${n * 5}%`; nt.append(thanh, o('bx-chu', 'Ni-tơ')); const giua = o('bx-dem', dem); if (t.pha === 'ghi') giua.style.color = MAU_DOI[t.lanGhi.doi];
    this.el.replaceChildren(top, nt, giua);
  }
  /** Nhận trạng thái từ máy giữ trận. */
  nghe(goi: unknown) { if (this.t && this.ban && this.ban.chu !== this.toi!.id) docTran(this.t, goi); }
  goi() { return this.t && this.ban && this.ban.chu === this.toi!.id ? goiTran(this.t) : null; }
  /** Cập nhật xe của bạn bè đang cùng trận; máy giữ trận thêm bớt xe máy cho đủ hai đội. */
  banBe(ds: { id: string; doi: Doi; x: number; y: number; z: number; h: number; v: number; vx: number; vz: number }[]) {
    const t = this.t; if (!t || !this.ban) return;
    for (const d of ds) { let q = t.xe.find((o) => o.id === d.id); if (!q) t.xe.push((q = xeMoi(d.id, d.doi, false))); Object.assign(q, { xa: true, doi: d.doi, x: d.x - S.x, y: Math.max(0, d.y - this.nen), z: d.z - S.z, h: d.h, v: d.v, vx: d.vx, vz: d.vz }); }
    t.xe = t.xe.filter((q) => q === this.toi || q.may || ds.some((d) => d.id === q.id));
    if (this.ban.chu !== this.toi!.id || t.pha !== 'cho') return;
    const nguoi = [0, 1].map((d) => t.xe.filter((q) => !q.may && q.doi === d).length), can = Math.max(2, ...nguoi);
    for (const d of [0, 1] as const) { const may = t.xe.filter((q) => q.may && q.doi === d); for (let i = may.length; i < can - nguoi[d]; i++) { let k = 0; while (t.xe.some((q) => q.id === `may${k}`)) k++; const q = xeMoi(`may${k}`, d, true, 0.97); Object.assign(q, choDung(d, nguoi[d] + i)); t.xe.push(q); } for (let i = may.length; i > can - nguoi[d] && i > 0; i--) t.xe.splice(t.xe.indexOf(may[i - 1]), 1); }
  }
  /** Lúc giao bóng, mỗi máy tự đưa xe mình về chỗ. */
  private veCho() { const t = this.t!, q = this.toi!, i = t.xe.filter((o) => o.doi === q.doi && !o.may).map((o) => o.id).sort().indexOf(q.id); Object.assign(q, choDung(q.doi, Math.max(0, i)), { y: 0, v: 0, vy: 0, truot: 0, vx: 0, vz: 0, nang: Math.max(0.5, q.nang) }); this.datMay(); }
  update(dt: number, time: number) {
    const { player, input, sound } = this.w.d, p = player.pos, xa = Math.hypot(p.x - S.x, p.z - S.z); this.nhip = dt; this.gio += dt;
    this.group.visible = xa < 260 || !!this.t; if (!this.group.visible) { if (this.trung) { this.trung = null; this.doc(); } return; }
    this.quan.visible = xa < 120 && !this.t; if (this.quan.visible) { this.quan.pose(0, 0); if (Math.sin(time * 0.6) > 0.5) this.quan.wave(time); }
    let t = this.t;
    if (!t) {
      if (xa > 150) { if (this.trung) { this.trung = null; this.doc(); } } else if (!this.trung || (this.trung.pha === 'het' && (this.trung.t -= dt) < -6)) this.trung = tranMoi([xeMoi('may0', 0, true), xeMoi('may1', 0, true), xeMoi('may2', 1, true), xeMoi('may3', 1, true)]);
      t = this.trung; if (!t) { this.bong.visible = this.vet.visible = false; for (const s of this.sao) s.visible = false; return; }
    } else if (this.toi) {
      const q = this.toi, khoa = this.w.busy || this.w.vui.chung.typing || t.pha === 'het';
      q.lenh = khoa ? { ga: 0, lai: 0, nhay: false, bom: false } : { ga: -input.moveZ, lai: input.moveX, nhay: input.hit('Space'), bom: input.down('ShiftLeft', 'ShiftRight') };
      if (!khoa && input.hit('KeyC')) { this.theo = !this.theo; this.w.d.ui.toast(this.theo ? 'Máy quay theo bóng' : 'Máy quay theo xe', 1.2); }
      if (!khoa && input.hit('KeyH')) sound.horn();
    }
    const e = buocTran(t, Math.min(dt, 0.1), !this.ban || this.ban.chu === this.toi?.id);
    const vua = this.t ? t.pha !== this.truoc : e.ghi || e.coi; if (this.t) this.truoc = t.pha; const to = this.t ? 1 : Math.max(0, 1 - xa / 60);
    if (vua && t.pha === 'ghi') { this.no(S.x + t.bong.x, this.nen + t.bong.y, S.z + t.bong.z, t.bong.x); if (to > 0.3) { sound.boom(); sound.win(); } if (this.t && t.lanGhi.ai === this.toi!.id && t.lanGhi.doi === this.toi!.doi) { this.ban_++; this.w.d.ui.toast('Bạn ghi bàn!', 2); } this.rung = 1; }
    if (vua && t.pha === 'da' && to > 0.3) sound.whistle();
    if (vua && t.pha === 'cho' && this.t && this.ban) this.veCho(); else if (vua && t.pha === 'cho' && this.t) this.datMay();
    if (vua && t.pha === 'het' && this.t) { this.xong = 3.2; sound.gong(1); }
    if (e.va > 4 && to > 0.2) { sound.kick(); if (e.va > 14) this.rung = Math.max(this.rung, 0.5); } if (e.nhat && e.nhat === this.toi?.id) sound.coin();
    this.rung = Math.max(0, this.rung - dt * 2.2);
    this.veXe(dt, time);
    const b = t.bong, an = t.pha === 'ghi'; this.bong.visible = !an; this.bong.position.set(S.x + b.x, this.nen + b.y, S.z + b.z); const l = Math.hypot(b.vx, b.vz); if (l > 0.05) this.bong.rotateOnWorldAxis(V.set(b.vz / l, 0, -b.vx / l), (l * dt) / S.bong);
    this.vet.visible = !an && b.y > S.bong + 0.3; this.vet.position.set(S.x + b.x, this.nen + 0.09, S.z + b.z); this.vet.scale.setScalar(1 + b.y * 0.05);
    t.sao.forEach((s, i) => { const m = this.sao[i]; m.visible = s.cho <= 0; m.position.set(S.x + s.x, this.nen + 0.9 + Math.sin(time * 2 + i) * 0.15, S.z + s.z); m.rotation.y = time * 1.8 + i; });
    if (this.giay.t > 0) { const g = this.giay, a = g.p.geometry.getAttribute('position') as T.BufferAttribute; g.t -= dt; for (let i = 0; i < a.count; i++) { g.v[i * 3 + 1] -= 12 * dt; a.setXYZ(i, a.getX(i) + g.v[i * 3] * dt, Math.max(this.nen + 0.1, a.getY(i) + g.v[i * 3 + 1] * dt), a.getZ(i) + g.v[i * 3 + 2] * dt); } a.needsUpdate = true; g.p.visible = g.t > 0; }
    this.bangVe(t); if (this.t) { this.hudVe(t); if (this.xong && (this.xong -= dt) <= 0) this.ketThuc(); }
  }
}
