import * as T from 'three';
import { bigHeight } from '../shared/dia-hinh';
import { HC } from '../shared/hoi-cho';
import { CHAT, HANG, danh, danhDuoc, diemBai, goiY, hang, hetVan, laChat, mayBai, nhanBo, tenBo, toiTrang, vanMoi, chiaBai, type BanBai, type Bo } from '../shared/tien-len';
import { Person, type Look } from '../entities/Person';
import type { Thing } from '../village/Village';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

export const CHIEU = { x: HC.x - 11, z: HC.z + 12 };
const W = 900, H = 600, CO = 62, CAO = 88, GIAY = 30, CHO_BAN = 14, MAY: { ten: string; look: Look }[] = [
  { ten: 'Bác Tư Xích Lô', look: { top: '#3f6f8a', bottom: '#2b2b34', hat: 'luoi-trai', hatColor: '#d9a441', beard: true } }, { ten: 'Dì Chín Chè', look: { outfit: 'ba-ba', top: '#c8487a', bottom: '#1e1b22', hair: 'bui' } }, { ten: 'Thằng Cu Tèo', look: { outfit: 'hoodie', top: '#ffb02e', bottom: '#3a4660', hair: 'xoan' } },
];
const VUI = ['Hà hà, đỡ nè!', 'Bài này mới gọi là bài!', 'Thử chặn coi!'], CHET = ['Trời ơi, con heo của tui!', 'Chặt vậy ai chơi lại!'], NHAT = ['Tới rồi! Khỏi nói nhiều.', 'Bữa nay vía tốt.'];
/** Tin gửi cho bạn cùng bàn. `ghe` có khi là người rủ; `nuoc` là các nước mình đã đánh trong ván `v`. */
export interface TinBai { n: number; v: number; hat: number; dau: number; ghe: string[]; nuoc: string[]; dong: boolean }
export interface MangBai { me: string; ten: string; ban: { id: string; ten: string; tin: TinBai | null }[]; gui: (t: TinBai | null) => void }
interface Van { b: BanBai; t: number; chon: Set<number>; goi: number; loi: string[]; bo: (Bo | 'bo' | null)[]; ghi: boolean; cho: number; vet: string }

/** Chiếu bài Tiến lên ở Hội Chợ Đêm: chơi với ba người trong xóm, hoặc với bạn bè trong phòng; thiếu người thì máy ngồi thế. */
export class TienLen implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Tiến lên miền Nam', note: 'Đánh bài lấy điểm với ba người trong xóm, hoặc rủ bạn bè trong phòng', x: CHIEU.x, z: CHIEU.z - 2.6, game: 'tien-len' }];
  van: Van | null = null; mang: () => MangBai | null = () => null;
  /** Bàn chơi chung: số bàn, ván thứ mấy, ghế của từng người ('' là máy), mình ngồi ghế nào. */
  chung: { n: number; v: number; ghe: string[]; ten: string[]; toi: number; hat: number; dau: number; nuoc: string[]; doc: number[]; vang: number[]; chu: boolean; sanh: number } | null = null;
  daChoi = 0;
  private ui = new Khung(W, H, 'Bàn bài Tiến lên'); private ng: Person[] = []; private y = bigHeight(CHIEU.x, CHIEU.z); private bat = 0;
  constructor(private w: TheGioi) { this.group.position.set(CHIEU.x, this.y, CHIEU.z); MAY.forEach((q, i) => { const p = new Person(q.look), a = [Math.PI / 2, 0, -Math.PI / 2][i]; p.position.set(Math.sin(a) * 1.18, 0, Math.cos(a) * 1.18); p.rotation.y = a + Math.PI; this.ng.push(p); this.group.add(p); }); }
  get busy() { return !!this.van || !!this.chung; }
  private get toi() { return this.chung?.toi ?? 0; }
  things(): Thing[] { const p = this.w.d.player.pos; if (this.busy || this.w.driving || Math.hypot(p.x - CHIEU.x, p.z - CHIEU.z) > 7) return []; return [{ x: CHIEU.x, z: CHIEU.z - 1, reach: 3.2, weight: 2, label: 'Đánh Tiến lên', act: () => this.menu() }]; }
  menu() {
    const w = this.w, m = this.mang(); w.picker('Tiến lên miền Nam', 'Đánh lấy điểm cho vui, không ăn xu của ai. Ba bích đi trước, heo to nhất, tứ quý và ba đôi thông chặt được heo.', [
      { text: 'Ngồi vào bàn', note: 'Đánh với Bác Tư, Dì Chín và Tèo', tag: 'Chơi', act: () => { w.closePicker(); this.vao(); } },
      ...(m ? [{ text: 'Rủ cả phòng', note: m.ban.length ? `${m.ban.map((q) => q.ten).slice(0, 3).join(', ')}. Thiếu người thì máy ngồi thế` : 'Trong phòng chưa có ai khác', tag: 'Rủ', off: !m.ban.length, act: () => { w.closePicker(); this.ru(); } }] : []),
    ]);
  }
  private ngoi() { if (this.w.driving) this.w.leave(); this.w.vui.sung.toggle(false); this.w.warp(CHIEU.x, CHIEU.z - 1.2, 0); this.w.d.player.busy = true; this.ui.show(true); this.bat = 0.3; this.w.d.sound.good(); }
  vao() { if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.ngoi(); this.moVan(1 + Math.floor(Math.random() * 2e9), -1); }
  private moVan(hat: number, dau: number) {
    const b = vanMoi(hat, dau); this.van = { b, t: 0, chon: new Set(), goi: -1, loi: ['', '', '', ''], bo: [null, null, null, null], ghi: false, cho: 0, vet: '' }; this.w.d.sound.wood(); if (b.trang) { const ai = b.xong[0], bai = chiaBai(hat)[ai]; this.van.vet = `${this.ten(ai)} tới trắng: ${toiTrang(bai)}!`; b.tay[ai] = bai; }
  }
  ra() { const m = this.mang(); if (this.chung && m) m.gui(null); this.van = null; this.chung = null; this.ui.show(false); this.w.d.player.busy = false; this.w.warp(CHIEU.x, CHIEU.z - 2.6, 0); }
  hook() { return this.busy; }
  hud() { return null; }
  private ten(i: number) { if (i === this.toi) return 'Bạn'; const c = this.chung; if (c?.ghe[i]) return c.ten[i]; return MAY[(i - this.toi + 3) % 4].ten; }

  // ----- Chơi với bạn bè: ai cũng tự chia bài theo cùng hạt giống, chỉ gửi nước đánh của mình -----
  ru() { const m = this.mang(); if (!m || this.w.busyNow) return; const n = Math.max(this.daChoi, ...m.ban.map((q) => q.tin?.n ?? 0)) + 1 + Math.floor(Math.random() * 9); this.daChoi = n; this.ngoi(); this.chung = { n, v: 0, ghe: [m.me, '', '', ''], ten: [m.ten, '', '', ''], toi: 0, hat: 0, dau: -1, nuoc: [], doc: [0, 0, 0, 0], vang: [0, 0, 0, 0], chu: true, sanh: CHO_BAN }; this.gui(); }
  /** Nhận lời rủ của `chu`. */
  nhanLoi(n: number, chu: string, ten: string) { if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.daChoi = n; this.ngoi(); this.chung = { n, v: 0, ghe: [chu, '', '', ''], ten: [ten, '', '', ''], toi: -1, hat: 0, dau: -1, nuoc: [], doc: [0, 0, 0, 0], vang: [0, 0, 0, 0], chu: false, sanh: CHO_BAN + 12 }; this.gui(); }
  private gui() { const c = this.chung; if (c) this.mang()?.gui({ n: c.n, v: c.v, hat: c.hat, dau: c.dau, ghe: c.chu ? c.ghe : [], nuoc: c.nuoc, dong: false }); }
  private vanChung(hat: number, dau: number, v: number) { const c = this.chung!; Object.assign(c, { hat, dau, v, nuoc: [], doc: [0, 0, 0, 0], vang: [0, 0, 0, 0] }); this.moVan(hat, dau); this.gui(); }
  private nghe(dt: number) {
    const c = this.chung!, m = this.mang(); if (!m) { this.w.d.ui.toast('Mất phòng rồi, bàn bài giải tán.', 3); return this.ra(); }
    if (c.chu && c.v === 0) {
      const co = m.ban.filter((q) => q.tin?.n === c.n).slice(0, 3); c.sanh -= dt; c.ghe = [m.me, ...co.map((q) => q.id), '', '', ''].slice(0, 4); c.ten = [m.ten, ...co.map((q) => q.ten), '', '', ''].slice(0, 4);
      if (c.sanh <= 0 || co.length >= Math.min(3, m.ban.length)) { if (!co.length) { this.w.d.ui.toast('Chưa ai rảnh, đánh với bà con trước nha.', 3); this.chung = null; m.gui(null); return this.moVan(1 + Math.floor(Math.random() * 2e9), -1); } this.vanChung(1 + Math.floor(Math.random() * 2e9), -1, 1); } return;
    }
    if (!c.chu) {
      const t = m.ban.find((q) => q.id === c.ghe[0])?.tin; if (t?.n !== c.n) { if (c.v === 0 || !this.van || hetVan(this.van.b)) { if ((c.sanh -= dt) < (c.v ? 20 : 0)) { this.w.d.ui.toast('Chủ bàn nghỉ rồi. Hẹn ván sau!', 3); this.ra(); } } }
      else if (t.v > c.v) { const i = t.ghe.indexOf(m.me); if (i < 0) { this.w.d.ui.toast('Bàn đủ người rồi, hẹn ván sau nha.', 3); return this.ra(); } c.ghe = t.ghe.slice(0, 4); while (c.ghe.length < 4) c.ghe.push(''); c.ten = c.ghe.map((id) => m.ban.find((q) => q.id === id)?.ten ?? ''); c.toi = i; this.vanChung(t.hat, t.dau, t.v); }
    }
  }
  private luotBan(i: number, dt: number) {
    const c = this.chung!, m = this.mang(), v = this.van!, t = m?.ban.find((q) => q.id === c.ghe[i])?.tin; if (!t || t.n !== c.n || (t.v !== c.v && t.v < c.v)) { if ((c.vang[i] += dt) > 6) { this.w.d.ui.toast(`${c.ten[i]} rời bàn, máy ngồi thế.`, 3); c.ghe[i] = ''; } return; }
    c.vang[i] = 0; if (t.v !== c.v || t.nuoc.length <= c.doc[i]) { if (v.t > GIAY + 12) c.ghe[i] = ''; return; } const s = t.nuoc[c.doc[i]++]; this.di(i, s ? s.split('.').map(Number) : []);
  }

  private di(i: number, la: number[]): boolean {
    const v = this.van!, truoc = v.b.ban, ai = v.b.ai, vong = v.b.ban ? null : 1, q = danh(v.b, i, la), { sound } = this.w.d; if (!q) { if (this.chung && i !== this.toi) { const l = mayBai(v.b, i); danh(v.b, i, l); v.t = 0; } return false; }
    if (vong) v.bo = [null, null, null, null]; v.bo[i] = q; v.t = 0; v.goi = -1; if (i === this.toi) { v.chon.clear(); if (this.chung) { this.chung.nuoc = [...this.chung.nuoc, la.join('.')]; this.gui(); } }
    if (q === 'bo') { sound.tickTock(); return true; } sound.kick(); v.loi = ['', '', '', '']; const noi = (a: string[]) => a[(v.b.nuoc + i) % a.length];
    if (laChat(truoc, q)) { sound.boom(); v.loi[ai] = noi(CHET); v.loi[i] = 'Chặt nè!'; } else if (!v.b.tay[i].length) { sound.win(); v.loi[i] = noi(NHAT); } else if ((q.la.length > 4 || hang(q.to) === 12) && i !== this.toi) v.loi[i] = noi(VUI); return true;
  }
  private ketVan() { const v = this.van!, w = this.w, d = diemBai(v.b, this.toi), cu = w.state.rong.games['tien-len'] ?? 0, truoc = w.state.coins; v.ghi = true; w.send({ type: 'tro-choi', id: 'tien-len', score: d }); const them = w.state.coins - truoc; if (v.b.xong[0] === this.toi) { w.d.sound.win(); w.celebrate(); } if (!v.vet) v.vet = `Bạn về ${['nhất', 'nhì', 'ba', 'chót'][v.b.xong.indexOf(this.toi)]}, được ${d} điểm${them ? `, thêm ${them} xu` : ''}${d > cu && d >= 35 ? '. Kỷ lục mới!' : ''}`; }
  private choi(goi: boolean) {
    const v = this.van!, b = v.b, { ui, sound } = this.w.d; if (b.luot !== this.toi || hetVan(b)) return;
    if (goi) { const l = goiY(b, this.toi); if (!l.length) return ui.toast('Không có bộ nào chặn được, bỏ lượt thôi.', 2); v.goi = (v.goi + 1) % l.length; v.chon = new Set(l[v.goi]); sound.tickTock(); return; }
    const la = [...v.chon]; if (!la.length) return ui.toast('Bấm vào lá muốn đánh, hoặc bấm Gợi ý.', 2); if (!danhDuoc(b, this.toi, la)) { sound.bad(); const q = nhanBo(la); return ui.toast(!q ? 'Mấy lá này chưa thành bộ.' : b.phai >= 0 ? 'Nước đầu phải có ba bích.' : `${tenBo(q)} không chặn được ${tenBo(b.ban!).toLowerCase()}.`, 2.5); } this.di(this.toi, la);
  }
  private boLuot() { const v = this.van!; if (v.b.luot === this.toi && v.b.ban && !hetVan(v.b)) this.di(this.toi, []); }

  update(dt: number, time: number, _night: number) {
    const { player, input } = this.w.d, d = Math.hypot(player.pos.x - CHIEU.x, player.pos.z - CHIEU.z); this.group.visible = d < 90; this.bat -= dt; if (d < 60) this.ng.forEach((p, i) => p.sit(time + i * 2, 0.55 + 0.2 * Math.sin(time * 0.6 + i)));
    if (!this.busy) return; player.hold(CHIEU.x, this.y, CHIEU.z - 1.18, 0, true); if (input.hit('KeyX')) return this.ra(); if (this.chung) { this.nghe(dt); if (!this.busy) return; }
    const v = this.van; if (!v) return this.veSanh(); const b = v.b; v.t += dt;
    if (hetVan(b)) { if (!v.ghi && v.t > 0.8) this.ketVan(); }
    else { const c = this.chung, i = b.luot; if (i === this.toi) { if (this.bat <= 0) { if (input.hit('KeyE') || input.hit('Enter')) this.choi(false); if (input.hit('Space')) this.boLuot(); if (input.hit('KeyG')) this.choi(true); } if (c && v.t > GIAY) this.di(i, mayBai(b, i)); } else if (c?.ghe[i]) this.luotBan(i, dt); else if (v.t > 0.85) this.di(i, mayBai(b, i)); }
    for (let q = this.ui.tap(); q; q = this.ui.tap()) { this.bam(q[0], q[1]); if (!this.van) return; }
    this.ve();
  }
  private nut: { x: number; y: number; w: number; h: number; act: () => void }[] = [];
  private bam(x: number, y: number) {
    const v = this.van!; for (const n of this.nut) if (x >= n.x && x < n.x + n.w && y >= n.y && y < n.y + n.h) return n.act();
    const tay = v.b.tay[this.toi], g = this.xep(tay.length); for (let i = tay.length - 1; i >= 0; i--) { const lx = g.x + i * g.g, ly = H - CAO - 18 - (v.chon.has(tay[i]) ? 20 : 0); if (x >= lx && x < lx + CO && y >= ly && y < H) { if (v.chon.has(tay[i])) v.chon.delete(tay[i]); else v.chon.add(tay[i]); v.goi = -1; this.w.d.sound.tickTock(); return; } }
  }
  private xep(n: number) { const g = Math.min(CO + 4, 520 / Math.max(1, n - 1)); return { g, x: W / 2 - (g * (n - 1) + CO) / 2 }; }
  private la(l: number, x: number, y: number, s = 1, mo = false) {
    const u = this.ui, c = u.g, w = CO * s, h = CAO * s, m = (l & 3) >= 2 ? '#c8262c' : '#1f2430'; c.globalAlpha = mo ? 0.55 : 1; u.box(x, y, w, h, 7 * s, '#fffdf6', '#c9b48a', 1.5); u.text(HANG[l >> 2], x + 13 * s, y + 17 * s, 21 * s, m, 'center', 800); u.text(CHAT[l & 3], x + 13 * s, y + 36 * s, 18 * s, m); u.text(CHAT[l & 3], x + w - 21 * s, y + h - 24 * s, 34 * s, m); c.globalAlpha = 1;
  }
  private nutBam(t: string, x: number, y: number, w: number, on: boolean, act: () => void, mau = '#ffd23f') { const u = this.ui; u.box(x, y, w, 42, 11, on ? (u.over(x, y, w, 42) ? '#fff0b0' : mau) : '#5a6a58'); u.text(t, x + w / 2, y + 22, 17, on ? '#2a1c14' : '#a9b5a4'); if (on) this.nut.push({ x, y, w, h: 42, act }); }
  private nen() { const u = this.ui, c = u.g; c.clearRect(0, 0, W, H); u.box(0, 0, W, H, 22, '#3b2415'); u.box(10, 10, W - 20, H - 20, 16, '#b8893e'); c.save(); c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 16); c.clip(); c.strokeStyle = '#a87a33'; c.lineWidth = 3; for (let i = 0; i < W + H; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i - H, H); c.stroke(); } c.restore(); u.box(34, 34, W - 68, H - 68, 16, '#2f6a45'); this.nut = []; }
  private veSanh() {
    const c = this.chung!, u = this.ui; this.nen(); u.text(c.chu ? 'Đang chờ bạn bè vào bàn' : 'Đã vào bàn, chờ chủ bàn chia bài', W / 2, 210, 30, '#fff6e4'); u.text(c.chu ? `Bắt đầu sau ${Math.max(0, Math.ceil(c.sanh))} giây, thiếu ai thì máy ngồi thế` : `Bàn của ${c.ten[0]}`, W / 2, 254, 18, '#d9ead9', 'center', 500);
    if (c.chu) c.ten.forEach((t, i) => u.text(t ? `Ghế ${i + 1}: ${t}` : `Ghế ${i + 1}: trống`, W / 2, 306 + i * 30, 19, t ? '#ffd98a' : '#8fb59a')); this.nutBam('Thôi, đứng dậy (X)', W / 2 - 110, 460, 220, true, () => this.ra(), '#e8d9b8'); for (let q = u.tap(); q; q = u.tap()) for (const n of this.nut) if (q[0] >= n.x && q[0] < n.x + n.w && q[1] >= n.y && q[1] < n.y + n.h) return n.act();
  }
  private ve() {
    const v = this.van!, b = v.b, u = this.ui, c = u.g, me = this.toi, het = hetVan(b); this.nen();
    // Ghế theo góc nhìn của mình: phải, trên, trái.
    const cho: [number, number][] = [[W / 2, H - 150], [W - 130, 210], [W / 2, 78], [130, 210]];
    for (let k = 1; k < 4; k++) {
      const i = (me + k) % 4, [x, y] = cho[k], n = b.tay[i].length, luot = b.luot === i && !het, hx = b.xong.indexOf(i); u.box(x - 88, y - 30, 176, 58, 12, luot ? '#ffd23f' : '#1f4a30', luot ? '#fff6e4' : undefined); u.text(this.ten(i), x, y - 12, 16, luot ? '#2a1c14' : '#fff6e4'); u.text(hx >= 0 ? `Về ${['nhất', 'nhì', 'ba', 'chót'][hx]}` : b.bo[i] ? `Bỏ lượt · ${n} lá` : `${n} lá`, x, y + 11, 14, luot ? '#5a3a14' : '#bfe0c6', 'center', 600);
      for (let q = 0; q < Math.min(n, 13); q++) { c.save(); c.translate(x + (q - (Math.min(n, 13) - 1) / 2) * 9, y + 54); c.rotate((q - 6) * 0.03); u.box(-11, -16, 22, 32, 3, '#c8262c', '#fff6e4', 1.5); c.restore(); }
      if (v.loi[i] && !het) { c.font = '700 14px sans-serif'; const lw = Math.min(210, c.measureText(v.loi[i]).width + 34), lx = Math.max(40, Math.min(W - 40 - lw, x - lw / 2)); u.box(lx, y + 74, lw, 28, 12, '#fffdf6'); u.text(v.loi[i], lx + lw / 2, y + 89, 14, '#2a1c14', 'center', 600); }
    }
    if (b.ban && !het) { const l = b.ban.la, s = 1.05, g = Math.min(CO * s + 6, 400 / Math.max(1, l.length - 1)), x0 = W / 2 - (g * (l.length - 1) + CO * s) / 2, ro = Math.min(1, v.t * 6); l.forEach((q, i) => this.la(q, x0 + i * g, 226 - (1 - ro) * 18, s)); u.text(`${this.ten(b.ai)}: ${tenBo(b.ban)}`, W / 2, 342, 16, '#ffe6b8'); } else if (!het) u.text(b.luot === me ? (b.phai >= 0 ? 'Bạn cầm ba bích, đánh trước đi!' : 'Tới bạn ra bài mới') : 'Đang chờ ra bài...', W / 2, 270, 22, '#cfe6d2');
    const tay = b.tay[me], p = this.xep(tay.length); if (!het) tay.forEach((l, i) => { const chon = v.chon.has(l), x = p.x + i * p.g, y = H - CAO - 18 - (chon ? 20 : 0); this.la(l, x, y, 1, b.luot !== me && !tay.length); if (chon) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 1, y - 1, CO + 2, CAO + 2, 8); c.stroke(); } });
    if (het) { u.box(150, 170, W - 300, 250, 20, '#1f3a2ae8', '#ffd98a', 3); b.xong.forEach((i, k) => { u.text(`${['Nhất', 'Nhì', 'Ba', 'Chót'][k]}: ${this.ten(i)}`, 220, 212 + k * 32, 20, i === me ? '#ffd23f' : '#fff6e4', 'left'); u.text(`${diemBai(b, i)} điểm${b.chat[i] ? ` (chặt ${b.chat[i]})` : ''}`, W - 220, 212 + k * 32, 18, '#d9ead9', 'right', 600); }); u.text(v.vet, W / 2, 346, 16, '#ffe6b8', 'center', 600);
      const chu = !this.chung || this.chung.chu; this.nutBam(chu ? 'Ván nữa' : 'Chờ chủ bàn chia ván mới', W / 2 - 240, 368, 230, chu && v.ghi, () => { const dau = b.xong[0], hat = 1 + Math.floor(Math.random() * 2e9); if (this.chung) this.vanChung(hat, dau, this.chung.v + 1); else this.moVan(hat, dau); }); this.nutBam('Đứng dậy (X)', W / 2 + 10, 368, 230, true, () => this.ra(), '#e8d9b8'); return; }
    const toi = b.luot === me; if (tay.length) { this.nutBam('Đánh (E)', W / 2 + 60, 392, 130, toi && v.chon.size > 0, () => this.choi(false)); this.nutBam('Bỏ lượt (Space)', W / 2 - 108, 392, 158, toi && !!b.ban, () => this.boLuot(), '#e8d9b8'); this.nutBam('Gợi ý (G)', W / 2 - 248, 392, 130, toi, () => this.choi(true), '#bfe0c6'); if (b.bo[me]) u.text('Bạn đã bỏ lượt vòng này', W / 2, 376, 14, '#cfe6d2', 'center', 500); } else u.text(`Bạn về ${['nhất', 'nhì', 'ba', 'chót'][b.xong.indexOf(me)]}! Chờ mọi người đánh nốt.`, W / 2, 440, 22, '#ffd98a');
    if (toi && this.chung) { u.box(W / 2 + 206, 408, 120, 10, 5, '#1f4a30'); u.box(W / 2 + 206, 408, 120 * Math.max(0.02, 1 - v.t / GIAY), 10, 5, '#ffd23f'); }
  }
}
