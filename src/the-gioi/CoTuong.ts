import { Person } from '../entities/Person';
import { TEN, banMoi, biChieu, di, mayDanh, nuocDi, toi, tu, type Ban, type Nuoc } from '../shared/co-tuong';
import type { Thing } from '../village/Village';
import * as T from 'three';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';
import { BAN_CO } from '../data/pho-vui';

const CO = 62, X0 = 42, Y0 = 76, W = 580, H = 720, CHU = [' ', '將', '士', '象', '馬', '車', '砲', '卒'], CHU_DO = [' ', '帥', '仕', '相', '傌', '俥', '炮', '兵'];
const MUC = [
  { name: 'Đánh chơi', note: 'Cụ vừa đánh vừa kể chuyện, hay đi nhầm', sau: 1, lo: 130, diem: 4 },
  { name: 'Đánh thiệt', note: 'Cụ tính trước hai nước', sau: 2, lo: 18, diem: 8 },
  { name: 'Đánh độ ly trà', note: 'Cụ là vô địch bờ hồ ba năm liền', sau: 5, lo: 0, diem: 14 },
];
const NOI = ['Nước này hay đa!', 'Từ từ, để tui nhấp miếng trà.', 'Coi chừng con pháo nha.', 'Hồi trẻ tui đánh mù mắt vẫn thắng.', 'Ừm... nước cờ này lạ à.', 'Đừng vội, cờ chậm mới vui.', 'Bà nhà tui đánh còn ác hơn.'];

/** Cờ tướng bờ hồ: đánh với Cụ Quế, ba mức. */
export class CoTuong implements TroNho {
  readonly places: Place[] = [{ name: 'Bàn cờ tướng bờ hồ', note: 'Đấu cờ với Cụ Quế, ba mức dễ khó', x: BAN_CO.x + 2.4, z: BAN_CO.z, game: 'co-tuong' }];
  readonly group = new T.Group();
  private ui = new Khung(W, H, 'Bàn cờ tướng');
  private cu = new Person({ outfit: 'ngu-than', top: '#5a4a3a', bottom: '#f5f1e6', accent: '#d9a441', hat: 'khan', hatColor: '#2a1a12', beard: true, glasses: 'tron' });
  private g: { b: Ban; muc: number; chon: number; nuoc: Nuoc[]; last: Nuoc; wait: number; end: string; lui: { b: Ban; last: Nuoc }[]; quit: number; t: number; noi: string } | null = null;
  constructor(private w: TheGioi) {
    const y = w.d.world.height(BAN_CO.x, BAN_CO.z);
    this.cu.position.set(BAN_CO.x, y, BAN_CO.z - 1.02); this.group.add(this.cu);
  }
  get busy() { return !!this.g; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.g || this.w.driving || Math.hypot(p.x - BAN_CO.x, p.z - BAN_CO.z) > 4 ? [] : [{ x: BAN_CO.x, z: BAN_CO.z, reach: 3.2, weight: 5, label: 'Đánh cờ với Cụ Quế', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w;
    w.picker('Cụ Quế', 'Bàn đá này tui ngồi ba chục năm rồi. Bạn cầm quân đỏ, đi trước. Đánh cỡ nào đây?', MUC.map((m, i) => ({ text: m.name, note: m.note, tag: `${m.diem} xu`, act: () => { w.closePicker(); this.start(i); } })));
  }
  start(muc: number) {
    this.g = { b: banMoi(), muc, chon: -1, nuoc: nuocDi(banMoi(), 1), last: -1, wait: 0, end: '', lui: [], quit: -9, t: 0, noi: 'Mời bạn đi trước.' };
    this.w.d.player.busy = true; this.w.d.player.hold(BAN_CO.x, this.w.d.world.height(BAN_CO.x, BAN_CO.z), BAN_CO.z + 1.02, Math.PI, true); this.ui.show(true); this.w.d.sound.wood();
  }
  hook() {
    const g = this.g; if (!g) return false;
    if (g.end || g.t - g.quit < 2) { this.close(); return true; }
    g.quit = g.t; this.w.d.ui.toast('Bấm E lần nữa để xin thua.', 2); return true;
  }
  private close() {
    const { player } = this.w.d; this.g = null; this.ui.show(false); player.busy = false;
    Object.assign(player.body, { x: BAN_CO.x + 1.9, z: BAN_CO.z + 1.4 });
  }
  hud() { return null; } // chữ hướng dẫn nằm ngay dưới bàn cờ
  private finish(win: number) {
    const g = this.g!, w = this.w, before = w.state.coins, m = MUC[g.muc];
    g.end = win > 0 ? 'Bạn thắng! Cụ Quế chắp tay chào thua.' : win < 0 ? 'Cụ Quế thắng. Thua cờ không thua chí!' : 'Hoà! Hai bên cùng nhấp trà.';
    const s = win > 0 ? m.diem : win < 0 ? 1 : Math.ceil(m.diem / 2); w.send({ type: 'tro-choi', id: 'co-tuong', score: s });
    w.reward(win > 0 ? `Thắng cờ (${m.name.toLowerCase()})` : win < 0 ? 'Ván cờ vui' : 'Hoà cờ', w.state.coins - before, win > 0 && g.muc === 2 ? 'Bờ hồ có vô địch mới!' : 'Muốn gỡ thì ngồi xuống đánh tiếp');
    if (win > 0) w.d.sound.win(); else w.d.sound.bad();
  }
  private move(m: Nuoc) {
    const g = this.g!, an = di(g.b, m), { sound } = this.w.d; g.last = m; g.chon = -1; sound.wood(); if (an) sound.kick();
  }
  /** Đi lại một nước (cả nước của cụ), để tập đánh cho vui. */
  private undo() { const g = this.g!, q = g.lui.pop(); if (!q || g.end || g.wait > 0) return; g.b = q.b; g.last = q.last; g.chon = -1; g.nuoc = nuocDi(g.b, 1); g.noi = 'Cho đi lại đó, lần sau nghĩ kỹ nha.'; }

  update(dt: number, time: number) {
    const { player, input } = this.w.d, p = player.pos, g = this.g, d = Math.hypot(p.x - BAN_CO.x, p.z - BAN_CO.z);
    this.group.visible = d < 90; if (!this.group.visible) return;
    this.cu.sit(time, g?.wait ? 0.9 : 0.4); this.cu.rotation.y = 0;
    if (!g) return;
    g.t += dt; player.hold(BAN_CO.x, this.w.d.world.height(BAN_CO.x, BAN_CO.z), BAN_CO.z + 1.02, Math.PI, true);
    if (input.hit('KeyZ')) this.undo();
    if (g.wait > 0 && !g.end) {
      g.wait -= dt;
      if (g.wait <= 0) {
        const m = MUC[g.muc], q = mayDanh(g.b, -1, m.sau, 260, m.lo);
        if (q === null) this.finish(1); else {
          this.move(q); g.nuoc = nuocDi(g.b, 1); if (Math.random() < 0.3) g.noi = NOI[Math.floor(Math.random() * NOI.length)];
          if (!g.nuoc.length) this.finish(-1); else if (biChieu(g.b, 1)) { g.noi = 'Chiếu tướng!'; this.w.d.sound.bad(); }
        }
      }
    }
    for (let q = this.ui.tap(); q; q = this.ui.tap()) this.tap(q[0], q[1]);
    if (this.g) this.paint();
  }
  private tap(x: number, y: number) {
    const g = this.g!; if (g.end) { if (y > H - 60) { if (x < W / 2) this.start(g.muc); else this.close(); } return; }
    if (g.wait > 0) return;
    const i = Math.round((x - X0 - 4) / CO), j = Math.round((y - Y0 - 4) / CO), o = j * 9 + i; if (i < 0 || i > 8 || j < 0 || j > 9) return;
    const m = g.chon * 100 + o;
    if (g.chon >= 0 && g.nuoc.includes(m)) {
      g.lui.push({ b: g.b.slice(), last: g.last }); this.move(m);
      if (g.b.every((q) => q >= 0 || [1, 2, 3].includes(-q)) && g.b.every((q) => q <= 0 || [1, 2, 3].includes(q))) return this.finish(0);
      if (g.lui.length > 150) return this.finish(0);
      if (!nuocDi(g.b, -1).length) return this.finish(1);
      if (biChieu(g.b, -1)) { g.noi = 'Ủa, chiếu tui hả?'; this.w.d.sound.good(); }
      g.wait = 0.55 + Math.random() * 0.5; return;
    }
    if (g.b[o] > 0) { g.chon = o; this.w.d.sound.tickTock(); if (!g.nuoc.some((q) => tu(q) === o)) g.noi = `Con ${TEN[g.b[o]].toLowerCase()} đó đang bị kẹt.`; } else g.chon = -1;
  }
  private paint() {
    const g = this.g!, u = this.ui, c = u.g, at = (o: number): [number, number] => [X0 + (o % 9) * CO, Y0 + ((o / 9) | 0) * CO];
    c.clearRect(0, 0, W, H); u.box(0, 0, W, H, 18, '#3a2416'); u.box(8, 44, W - 16, H - 110, 12, '#e6bd78');
    u.text('Cụ Quế', 20, 24, 17, '#ffd98a', 'left'); u.text(g.wait > 0 ? 'đang nghĩ...' : `"${g.noi}"`, 92, 24, 16, '#f6ead6', 'left', 500);
    c.strokeStyle = '#6b4322'; c.lineWidth = 1.6; c.beginPath();
    const R = X0 + 8 * CO, B = Y0 + 9 * CO, line = (a: number, b: number, d: number, e: number) => { c.moveTo(a, b); c.lineTo(d, e); };
    for (let j = 0; j < 10; j++) line(X0, Y0 + j * CO, R, Y0 + j * CO);
    for (let i = 0; i < 9; i++) if (i % 8) { line(X0 + i * CO, Y0, X0 + i * CO, Y0 + 4 * CO); line(X0 + i * CO, Y0 + 5 * CO, X0 + i * CO, B); } else line(X0 + i * CO, Y0, X0 + i * CO, B);
    for (const y of [Y0, Y0 + 7 * CO]) { line(X0 + 3 * CO, y, X0 + 5 * CO, y + 2 * CO); line(X0 + 5 * CO, y, X0 + 3 * CO, y + 2 * CO); }
    c.stroke(); c.lineWidth = 3; c.strokeRect(X0 - 5, Y0 - 5, 8 * CO + 10, 9 * CO + 10);
    u.text('S Ô N G', X0 + 2 * CO, Y0 + 4.5 * CO, 22, '#8a5a30'); u.text('B Ờ   H Ồ', X0 + 6 * CO, Y0 + 4.5 * CO, 22, '#8a5a30');
    if (g.last >= 0) for (const o of [tu(g.last), toi(g.last)]) { const [x, y] = at(o); c.fillStyle = '#ffef8a90'; c.beginPath(); c.arc(x, y, 30, 0, 7); c.fill(); }
    for (let o = 0; o < 90; o++) {
      const q = g.b[o]; if (!q) continue; const [x, y0] = at(o), y = y0 - (o === g.chon ? 4 : 0), red = q > 0, tone = red ? '#c22a24' : '#1f3a2c';
      c.fillStyle = '#5a361a'; c.beginPath(); c.arc(x + 1, y + 3 + (o === g.chon ? 4 : 0), 26, 0, 7); c.fill();
      c.fillStyle = o === g.chon ? '#fff6dc' : '#f7e2b6'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.strokeStyle = tone; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 22.5, 0, 7); c.stroke();
      c.font = '700 25px "KaiTi", "STKaiti", "Noto Serif CJK SC", "MS Mincho", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = tone; c.fillText((red ? CHU_DO : CHU)[Math.abs(q)], x, y - 4);
      u.text(TEN[Math.abs(q)], x, y + 14, 9.5, tone, 'center', 800);
    }
    if (g.chon >= 0) for (const m of g.nuoc) if (tu(m) === g.chon) { const [x, y] = at(toi(m)), an = g.b[toi(m)]; c.beginPath(); c.arc(x, y, an ? 28 : 9, 0, 7); if (an) { c.strokeStyle = '#2f9f4a'; c.lineWidth = 4; c.stroke(); } else { c.fillStyle = '#2f9f4ac0'; c.fill(); } }
    if (g.end) { u.box(12, H - 58, W / 2 - 18, 46, 10, u.over(12, H - 58, W / 2 - 18, 46) ? '#ffdf6a' : '#ffd23f'); u.text('Đánh ván nữa', W / 4, H - 35, 18, '#3a2416'); u.box(W / 2 + 6, H - 58, W / 2 - 18, 46, 10, '#7a5030'); u.text('Đứng dậy (E)', (W * 3) / 4, H - 35, 18, '#f6ead6'); u.box(W / 2 - 220, H / 2 - 34, 440, 68, 14, '#2a1a10ee', '#ffd23f'); u.text(g.end, W / 2, H / 2, 18, '#fff4dc'); } else u.text(biChieu(g.b, 1) ? 'Bạn đang bị chiếu! Phải gỡ ngay.' : 'Bạn cầm quân đỏ · bấm quân rồi bấm chỗ đi · Z đi lại · E nghỉ', W / 2, H - 34, 16, biChieu(g.b, 1) ? '#ff9a7a' : '#f6ead6');
  }
}
