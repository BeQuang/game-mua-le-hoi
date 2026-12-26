import * as T from 'three';
import { NGUYEN_LIEU, PHO_GIAY, XE_PHO, giongMon, goiMon } from '../data/pho-vui';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const W = 860, H = 500, KIEN = 24;
interface Khach { mon: number[]; cho: number; het: number; look: number; vui: number }

/** Phụ bếp xe phở Hội An: khách gọi gì thì cho đúng thứ đó vào tô rồi bưng ra. */
export class NauPho implements TroNho {
  readonly places: Place[] = [{ name: 'Phụ bếp xe phở cô Mận', note: 'Nấu đúng món khách gọi trong 80 giây', x: XE_PHO.x, z: XE_PHO.z + 2.6, game: 'nau-pho' }];
  readonly group = new T.Group();
  private ui = new Khung(W, H, 'Bếp phở');
  private co = new Person({ outfit: 'ba-ba', top: '#7a3f8a', bottom: '#1e1b22', hat: 'dau-bep', hatColor: '#f6f2e8', hair: 'bui' });
  private guests: Person[] = [];
  private steam: T.Mesh[] = [];
  private g: { t: number; khach: (Khach | null)[]; wait: number[]; to: number[]; score: number; chuoi: number; ban: number; quit: number; noi: string; noiAt: number; xong: boolean; rung: number } | null = null;
  constructor(private w: TheGioi) {
    const y = w.d.world.height(XE_PHO.x, XE_PHO.z); this.co.position.set(XE_PHO.x - 0.7, y, XE_PHO.z - 1.1); this.group.add(this.co);
    const m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false }); for (let i = 0; i < 6; i++) { const q = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), m); this.steam.push(q); this.group.add(q); }
  }
  get busy() { return !!this.g; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.g || this.w.driving || Math.hypot(p.x - XE_PHO.x, p.z - XE_PHO.z) > 6 ? [] : [{ x: XE_PHO.x, z: XE_PHO.z + 1.6, reach: 3.6, weight: 2, label: 'Phụ cô Mận bán phở', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w, best = w.state.rong.games['nau-pho'] ?? 0;
    w.picker('Cô Mận', `Trời ơi khách đông quá mà cô có hai tay! Con phụ cô một lát nha.${best ? ` Lần nhanh nhất con được ${best} điểm đó.` : ''}`, [
      { text: 'Đeo tạp dề vô làm', note: 'Phím 1 tới 8 hoặc bấm chuột để bỏ đồ vào tô, Space bưng ra, X đổ tô làm lại', tag: 'Nấu', act: () => { w.closePicker(); this.start(); } },
      { text: 'Con ăn phở thôi', note: 'Cô cười, múc cho một tô', tag: 'Thôi', act: () => { w.closePicker(); w.d.ui.toast('Phở nóng hổi! Ngon quá trời.'); w.d.sound.pour(); } },
    ]);
  }
  start() {
    this.g = { t: 0, khach: [null, null, null], wait: [0.4, 2.2, 5], to: [], score: 0, chuoi: 0, ban: 0, quit: -9, noi: 'Khách tới rồi kìa!', noiAt: 2, xong: false, rung: 0 };
    const { player, view, sound } = this.w.d; player.busy = true; view.yaw = 0.25; view.pitch = 0.22; view.distance = 7; this.ui.show(true); sound.good();
  }
  hook() { const g = this.g; if (!g) return false; if (g.xong) this.close(); else if (g.t - g.quit < 2) this.over(); else { g.quit = g.t; this.w.d.ui.toast('Bấm E lần nữa để nghỉ bán.', 2); } return true; }
  private close() { this.g = null; this.ui.show(false); const { player } = this.w.d; player.busy = false; Object.assign(player.body, { x: XE_PHO.x + 2.6, z: XE_PHO.z + 1.8 }); }
  hud() { const g = this.g; return g ? (g.xong ? 'Bấm E để cởi tạp dề' : `Bán phở · ${g.ban} tô · ${g.score} điểm · còn ${Math.max(0, Math.ceil(PHO_GIAY - g.t))}s`) : null; }
  private over() {
    const g = this.g!, old = this.w.state.rong.games['nau-pho'] ?? 0, before = this.w.state.coins; g.xong = true;
    if (g.score) this.w.send({ type: 'tro-choi', id: 'nau-pho', score: g.score });
    this.w.reward(`Bán được ${g.ban} tô phở, ${g.score} điểm`, this.w.state.coins - before, g.score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); this.w.d.sound.win();
  }
  private add(i: number) { const g = this.g!; if (g.to.includes(i)) return; g.to.push(i); if (i) this.w.d.sound.tickTock(); else this.w.d.sound.pour(); }
  private serve() {
    const g = this.g!, { sound } = this.w.d; if (!g.to.length) return;
    let k = -1; g.khach.forEach((q, i) => { if (q && !q.vui && giongMon(g.to, q.mon) && (k < 0 || q.cho < g.khach[k]!.cho)) k = i; });
    if (k < 0) { g.noi = 'Ủa, đâu ai gọi tô này!'; g.noiAt = 1.6; g.chuoi = 0; g.to = []; g.rung = 0.35; sound.bad(); return; }
    const q = g.khach[k]!, nhanh = q.cho / q.het > 0.55; g.chuoi++; g.ban++; const them = 3 + q.mon.length + (nhanh ? 3 : 0) + Math.min(4, g.chuoi - 1); g.score += them;
    q.vui = 0.9; g.to = []; g.noi = `+${them}${nhanh ? ' · nhanh tay!' : ''}${g.chuoi > 2 ? ` · chuỗi ${g.chuoi}` : ''}`; g.noiAt = 1.4; sound.coin();
  }
  update(dt: number, time: number) {
    const { player, input, world, sound } = this.w.d, p = player.pos, g = this.g;
    this.group.visible = Math.hypot(p.x - XE_PHO.x, p.z - XE_PHO.z) < 90; if (!this.group.visible) return;
    const y = world.height(XE_PHO.x, XE_PHO.z);
    if (!this.guests.length) for (let i = 0; i < 3; i++) { const q = new Person(looksFor('pho-co')[i % looksFor('pho-co').length]); q.position.set(XE_PHO.x - 1.2 + i * 1.2, y, XE_PHO.z + 1.25); q.rotation.y = Math.PI; this.guests.push(q); this.group.add(q); }
    this.guests.forEach((q, i) => { q.visible = !g || !!g.khach[i]; if (g?.khach[i]?.vui) q.wave(time); else q.sit(time + i, 0.7); });
    this.co.pose(0, 0); if (!g && Math.hypot(p.x - XE_PHO.x, p.z - XE_PHO.z) < 16) this.co.wave(time);
    this.steam.forEach((m, i) => { const k = (time * 0.35 + i / 6) % 1; m.position.set(XE_PHO.x + 1.05 + Math.sin(i * 2 + time) * 0.14, y + 1.7 + k * 1.1, XE_PHO.z + Math.cos(i * 3) * 0.12); m.scale.setScalar(0.5 + k * 1.3); });
    if (!g) return;
    player.hold(XE_PHO.x + 0.5, y, XE_PHO.z - 1.1, 0, false, (q) => q.drum(-0.9 + Math.sin(time * 9) * 0.2, -0.9 - Math.sin(time * 9) * 0.2));
    if (g.xong) { this.paint(time); if (this.ui.tap()) this.close(); return; }
    g.t += dt; g.noiAt -= dt; g.rung = Math.max(0, g.rung - dt);
    const k = g.t / PHO_GIAY;
    g.khach.forEach((q, i) => {
      if (!q) { if ((g.wait[i] -= dt) <= 0 && g.t < PHO_GIAY - 5) { const het = KIEN - k * 9; g.khach[i] = { mon: goiMon(k, Math.random), cho: het, het, look: Math.floor(Math.random() * 5), vui: 0 }; sound.talk(); } return; }
      if (q.vui) { if ((q.vui -= dt) <= 0) { g.khach[i] = null; g.wait[i] = 1.6 - k; } return; }
      if ((q.cho -= dt) <= 0) { g.khach[i] = null; g.wait[i] = 1.2; g.chuoi = 0; g.noi = 'Khách đợi lâu quá, bỏ đi rồi!'; g.noiAt = 1.6; sound.bad(); }
    });
    for (let i = 0; i < 8; i++) if (input.hit(`Digit${i + 1}`)) this.add(i);
    if (input.hit('Space')) this.serve(); if (input.hit('KeyX')) g.to = [];
    for (let q = this.ui.tap(); q; q = this.ui.tap()) { const [x, yy] = q; if (yy > 392) { const i = Math.floor((x - 14) / 104); if (i >= 0 && i < 8) this.add(i); } else if (yy > 236) { if (x > 560) this.serve(); else if (x < 270) g.to = []; } }
    if (g.t >= PHO_GIAY) this.over();
    this.paint(time);
  }
  private paint(time: number) {
    const g = this.g!, u = this.ui, c = u.g;
    c.clearRect(0, 0, W, H); u.box(0, 0, W, H, 18, '#4a2a1a'); u.box(8, 8, W - 16, 218, 12, '#f3dfb8');
    const dot = (i: number, x: number, y: number, r: number) => { c.fillStyle = NGUYEN_LIEU[i].color; c.strokeStyle = '#5a361a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
    g.khach.forEach((q, i) => {
      const x = 18 + i * 278; u.box(x, 18, 268, 198, 12, q ? (q.vui ? '#c9f0c0' : '#fffaf0') : '#e6cfa2', '#b98a52');
      if (!q) return u.text('Ghế trống', x + 134, 117, 18, '#a98a5c');
      const f = q.cho / q.het; c.fillStyle = '#f2c79a'; c.beginPath(); c.arc(x + 40, 58, 24, 0, 7); c.fill(); c.fillStyle = ['#2a1a12', '#5a3a22', '#1e1b22', '#8a8a8a', '#3a2416'][q.look]; c.beginPath(); c.arc(x + 40, 50, 25, Math.PI, 0); c.fill();
      c.strokeStyle = '#5a2a1a'; c.lineWidth = 2.5; c.beginPath(); if (q.vui || f > 0.5) c.arc(x + 40, 62, 9, 0.3, 2.8); else c.arc(x + 40, 74, 9, 3.6, 5.8); c.stroke(); c.fillStyle = '#2a1a12'; for (const s of [-8, 8]) { c.beginPath(); c.arc(x + 40 + s, 57, 2.6, 0, 7); c.fill(); }
      u.text(q.vui ? 'Ngon quá!' : 'Cho một tô:', x + 78, 44, 17, '#5a361a', 'left'); u.box(x + 78, 60, 176, 9, 4, '#00000020'); u.box(x + 78, 60, Math.max(1, 176 * f), 9, 4, f > 0.5 ? '#4fae4a' : f > 0.25 ? '#ffb02e' : '#e23a2a');
      q.mon.forEach((m, k) => { const X = x + 24 + (k % 2) * 126, Y = 104 + Math.floor(k / 2) * 36; dot(m, X, Y, 10); u.text(NGUYEN_LIEU[m].name, X + 17, Y + 1, 15, g.to.includes(m) ? '#2f8a4a' : '#3a2416', 'left', g.to.includes(m) ? 800 : 600); });
    });
    // Tô phở đang làm.
    const bx = W / 2 + (g.rung ? Math.sin(time * 60) * 6 : 0), by = 318;
    c.fillStyle = '#fff'; c.strokeStyle = '#2f5fa0'; c.lineWidth = 5; c.beginPath(); c.ellipse(bx, by, 122, 58, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#e0a860'; c.beginPath(); c.ellipse(bx, by, 104, 46, 0, 0, 7); c.fill();
    for (const m of g.to) for (let k = 0; k < (m ? 6 : 14); k++) { const a = k * 2.4 + m * 1.3, r = (m ? 0.35 : 0.5) + ((k * 37 + m * 11) % 40) / 80, X = bx + Math.cos(a) * 88 * r, Y = by + Math.sin(a) * 36 * r; c.fillStyle = NGUYEN_LIEU[m].color; if (!m) { c.strokeStyle = '#fbf6e8'; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, 15, a, a + 2.4); c.stroke(); } else { c.beginPath(); c.ellipse(X, Y, m < 4 ? 13 : 6, m < 4 ? 8 : 4, a, 0, 7); c.fill(); } }
    const over = u.over(570, 262, 270, 100); u.box(570, 262, 270, 100, 14, over ? '#ffdf6a' : '#ffd23f'); u.text('Bưng ra!', 705, 300, 26, '#4a2a1a', 'center', 800); u.text('Space', 705, 334, 15, '#7a5030');
    u.box(20, 262, 240, 100, 14, '#6a4028'); u.text('Đổ làm lại', 140, 300, 20, '#f3dfb8'); u.text('X', 140, 332, 15, '#c9a27a');
    if (g.noiAt > 0) u.text(g.noi, W / 2, 246, 19, '#ffe9b0');
    NGUYEN_LIEU.forEach((m, i) => { const x = 14 + i * 104, on = g.to.includes(i); u.box(x, 396, 98, 92, 12, on ? '#8ac07a' : u.over(x, 396, 98, 92) ? '#ffedc8' : '#f3dfb8', on ? '#2f8a4a' : '#b98a52'); dot(i, x + 49, 426, 15); u.text(m.name, x + 49, 456, 14, '#3a2416'); u.text(String(i + 1), x + 49, 474, 12, '#8a6a42'); });
    if (g.xong) { u.box(W / 2 - 250, 180, 500, 120, 18, '#2a1a10f2', '#ffd23f', 3); u.text(`${g.ban} tô phở · ${g.score} điểm`, W / 2, 222, 30, '#ffd23f', 'center', 800); u.text(g.score >= 90 ? 'Cô Mận: Con mở quán riêng được rồi đó!' : 'Cô Mận: Cảm ơn con nghen, đỡ quá trời!', W / 2, 264, 17, '#fff'); }
  }
}
