import * as T from 'three';
import { BAI, KARAOKE, type BaiHat } from '../data/pho-vui';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const W = 860, H = 430, LO = 59, HI = 79, NOW = 210, SPAN = 118, TOP = 70, LOW = 300, DAT = 1.25;
interface NotHat { chu: string; cao: number; tu: number; dai: number; an: number; keu: boolean }
const yOf = (cao: number) => LOW - ((cao - LO) / (HI - LO)) * (LOW - TOP);

/** Karaoke Sao Đêm: rê chuột lên xuống (hoặc W S) cho giọng khớp với từng chữ trên khuông. */
export class Karaoke implements TroNho {
  readonly places: Place[] = [{ name: 'Karaoke Sao Đêm', note: 'Ba bài, giữ giọng cho đúng cao độ', x: KARAOKE.x - 6.5, z: KARAOKE.z, game: 'karaoke' }];
  readonly group = new T.Group();
  private ui = new Khung(W, H, 'Karaoke');
  private fans: Person[] = [];
  private g: { bai: BaiHat; list: NotHat[]; t: number; giong: number; moi: number; end: number; tong: number; duoc: number; beat: number; vet: [number, number, boolean][]; quit: number; mouse: boolean; lx: number; xong: string } | null = null;
  private spot: [number, number];
  constructor(private w: TheGioi) { this.spot = [KARAOKE.x - 5.2, KARAOKE.z]; }
  get busy() { return !!this.g; }
  things(): Thing[] {
    const p = this.w.d.player.pos, [x, z] = this.spot;
    return this.g || this.w.driving || Math.hypot(p.x - x, p.z - z) > 7 ? [] : [{ x, z, reach: 5, weight: 2, label: 'Hát karaoke', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w, best = w.state.rong.games.karaoke ?? 0;
    w.picker('Karaoke Sao Đêm', `Chọn bài đi bạn ơi, hôm nay hát miễn phí nước mía!${best ? ` Kỷ lục của bạn: ${best} điểm.` : ''}`, BAI.map((b) => ({ text: b.name, note: b.note, tag: 'Hát', act: () => { w.closePicker(); this.start(b); } })));
  }
  start(bai: BaiHat) {
    const beat = 60 / bai.nhip, list: NotHat[] = []; let t = beat * 8;
    for (const [chu, cao, dai] of bai.not) { if (cao) list.push({ chu, cao, tu: t, dai: dai * beat, an: 0, keu: false }); t += dai * beat; }
    const { player, sound, view } = this.w.d;
    this.g = { bai, list, t: 0, giong: 67, moi: 67, end: t + 1, tong: list.reduce((s, n) => s + n.dai, 0), duoc: 0, beat: -1, vet: [], quit: -9, mouse: false, lx: -1, xong: '' };
    player.busy = true; view.yaw = -Math.PI / 2 + 0.6; view.pitch = 0.14; view.distance = 7; if (sound.station) sound.tune(-sound.station); this.ui.show(true); sound.good();
  }
  hook() {
    const g = this.g; if (!g) return false;
    if (g.xong || g.t - g.quit < 2) { if (!g.xong) this.w.d.ui.toast('Thôi để dành hơi lần sau hát.'); this.close(); } else { g.quit = g.t; this.w.d.ui.toast('Bấm E lần nữa để ngưng hát.', 2); }
    return true;
  }
  private close() { this.g = null; this.ui.show(false); this.w.d.player.busy = false; }
  private get diem() { const g = this.g!; return Math.round((g.duoc / g.tong) * 100); }
  hud() { const g = this.g; return g ? (g.xong ? 'Bấm E để ra' : `${g.bai.name} · rê chuột hoặc W S để giữ giọng · ${this.diem} điểm`) : null; }
  update(dt: number, time: number) {
    const { player, input, sound, world } = this.w.d, p = player.pos, [x, z] = this.spot, g = this.g, d = Math.hypot(p.x - x, p.z - z);
    this.group.visible = d < 90; if (!this.group.visible) return;
    if (!this.fans.length) for (let i = 0; i < 5; i++) { const q = new Person(looksFor('pho-thi')[(i * 3) % looksFor('pho-thi').length]), fx = x - 3 - (i % 2) * 1.1, fz = z - 3 + i * 1.5; q.position.set(fx, world.floor(fx, fz), fz); q.rotation.y = Math.PI / 2; this.fans.push(q); this.group.add(q); }
    this.fans.forEach((q, i) => { q.visible = !!g; if (g) q.dance((g.t * g.bai.nhip) / 60 + i * 0.1, i % 3); });
    if (!g) return;
    if (!g.xong) g.t += dt;
    player.hold(x + 0.6, world.floor(x, z), z, -Math.PI / 2, false, (q) => q.dance((g.t * g.bai.nhip) / 60 / 2, 1));
    if (g.xong) { this.paint(time); if (this.ui.tap()) this.close(); return; }
    // Giọng: chuột nằm trên bảng thì theo chuột, bấm W S thì theo phím.
    const key = +input.down('KeyW', 'ArrowUp') - +input.down('KeyS', 'ArrowDown');
    if (key) { g.mouse = false; g.moi = T.MathUtils.clamp(g.moi + key * 15 * dt, LO, HI); }
    if (this.ui.mx >= 0 && this.ui.my !== g.lx) { g.mouse = true; g.lx = this.ui.my; }
    if (g.mouse && this.ui.my >= 0) g.moi = T.MathUtils.clamp(LO + ((LOW - this.ui.my) / (LOW - TOP)) * (HI - LO), LO, HI);
    g.giong += (g.moi - g.giong) * Math.min(1, dt * 16);
    const n = g.list.find((q) => g.t >= q.tu && g.t < q.tu + q.dai), ok = !!n && Math.abs(g.giong - n.cao) < DAT;
    if (n && ok) { n.an += dt; g.duoc = Math.min(g.tong, g.duoc + dt * 1.06); }
    if (n && !n.keu) { n.keu = true; sound.sing(n.cao, n.dai, 1); } // nhạc nền dẫn giọng
    g.vet.push([g.t, g.giong, ok]); while (g.vet[0][0] < g.t - 2) g.vet.shift();
    const beat = Math.floor((g.t * g.bai.nhip) / 60); if (beat !== g.beat) { g.beat = beat; if (beat < 8 && beat > 3) sound.tickTock(); else sound.hitDrum(beat % 2 ? 1 : 0, beat % 4 === 0); if (beat % 4 === 0) sound.bass(beat / 4); }
    if (g.t > g.end) {
      const s = this.diem, old = this.w.state.rong.games.karaoke ?? 0, before = this.w.state.coins;
      this.w.send({ type: 'tro-choi', id: 'karaoke', score: s });
      g.xong = s >= 92 ? 'Ca sĩ đây chứ đâu! Cả phố đứng lại nghe.' : s >= 75 ? 'Hay quá! Hàng xóm xin thêm bài nữa.' : s >= 50 ? 'Cũng ngọt đó, uống miếng nước mía rồi hát tiếp.' : 'Con mèo nhà bên vừa dọn đi. Nhưng mà vui!';
      this.w.reward(`Hát được ${s} điểm`, this.w.state.coins - before, s > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); if (s >= 75) sound.win(); else sound.good();
    }
    this.paint(time);
  }
  private paint(time: number) {
    const g = this.g!, u = this.ui, c = u.g, X = (t: number) => NOW + (t - g.t) * SPAN;
    c.clearRect(0, 0, W, H); const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#2a1440'); bg.addColorStop(1, '#12203f'); c.beginPath(); c.roundRect(0, 0, W, H, 18); c.fillStyle = bg; c.fill();
    u.text(g.bai.name, 24, 34, 24, '#ffd23f', 'left'); u.text(`${this.diem}`, W - 24, 36, 34, '#8affc0', 'right', 800);
    u.box(24, 54, W - 48, 5, 2, '#ffffff20'); u.box(24, 54, Math.max(1, ((W - 48) * g.t) / g.end), 5, 2, '#ff7ad0');
    c.strokeStyle = '#ffffff14'; c.lineWidth = 1; c.beginPath(); for (let k = LO; k <= HI; k += 2) { c.moveTo(16, yOf(k)); c.lineTo(W - 16, yOf(k)); } c.stroke();
    c.save(); c.beginPath(); c.rect(12, 60, W - 24, LOW - 40); c.clip();
    for (const n of g.list) {
      const x = X(n.tu), w = n.dai * SPAN - 5, y = yOf(n.cao); if (x > W || x + w < 0) continue;
      const k = Math.min(1, n.an / n.dai); u.box(x, y - 9, w, 18, 9, '#5a4a8a'); if (k > 0.02) u.box(x, y - 9, Math.max(12, w * k), 18, 9, '#6affb0');
      if (n.chu) u.text(n.chu, x + w / 2, y - 23, 17, x < NOW && x + w > NOW ? '#ffffff' : '#c9bfe6');
    }
    c.lineWidth = 4; c.lineCap = 'round'; for (let i = 1; i < g.vet.length; i++) { const [a, b, ok] = g.vet[i], [e, f] = g.vet[i - 1]; c.strokeStyle = ok ? '#8affc0' : '#ff9a7a'; c.globalAlpha = Math.max(0, 1 - (g.t - a) / 1.7); c.beginPath(); c.moveTo(X(e), yOf(f)); c.lineTo(X(a), yOf(b)); c.stroke(); }
    c.globalAlpha = 1; c.restore();
    c.strokeStyle = '#ffffff60'; c.lineWidth = 2; c.beginPath(); c.moveTo(NOW, 66); c.lineTo(NOW, LOW + 12); c.stroke();
    c.fillStyle = '#ffd23f'; c.shadowColor = '#ffd23f'; c.shadowBlur = 16; c.beginPath(); c.arc(NOW, yOf(g.giong), 11 + Math.sin(time * 20), 0, 7); c.fill(); c.shadowBlur = 0;
    // Hai dòng lời, chữ đang hát thì sáng lên.
    const i = Math.max(0, g.list.findIndex((n) => g.t < n.tu + n.dai)), row = 11, s = Math.floor(i / row) * row;
    for (const r of [0, 1]) { const part = g.list.slice(s + r * row, s + (r + 1) * row); c.font = `700 ${r ? 19 : 25}px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif`; const ws = part.map((n) => c.measureText(`${n.chu} `).width); let x = W / 2 - ws.reduce((a, b) => a + b, 0) / 2; part.forEach((n, k) => { u.text(n.chu, x, 344 + r * 40, r ? 19 : 25, r ? '#8f86b8' : g.t >= n.tu ? '#ffd23f' : '#ffffff', 'left'); x += ws[k]; }); }
    if (g.t < g.list[0].tu) u.text(`Chuẩn bị... ${Math.ceil(((g.list[0].tu - g.t) * g.bai.nhip) / 60)}`, W / 2, 180, 40, '#ffffff');
    if (g.xong) { u.box(W / 2 - 300, 130, 600, 130, 18, '#1a0f2cf2', '#ffd23f', 3); u.text(`${this.diem} điểm`, W / 2, 172, 40, '#ffd23f', 'center', 800); u.text(g.xong, W / 2, 222, 19, '#fff'); }
  }
}
