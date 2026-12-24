import * as T from 'three';
import { DE_THI, KINH, QUAN_CHU_KHAO, VONG_THI, type CauHoi } from '../data/kinh-thanh';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const W = 860, H = 440, MANG = 3, GHE = { x: KINH.x + 27.4, z: KINH.z + 7.4 };
const tron = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Ngắt câu dài thành từng dòng vừa bề ngang. */
const dong = (c: CanvasRenderingContext2D, text: string, w: number) => { const out: string[] = []; let s = ''; for (const q of text.split(' ')) { const n = s ? `${s} ${q}` : q; if (c.measureText(n).width > w && s) { out.push(s); s = q; } else s = n; } return [...out, s]; };

/** Khoa thi Trạng Nguyên: ba vòng Hương, Hội, Đình, mỗi vòng bốn câu, càng lên cao càng ít giờ. */
export class ThiTrang implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Khoa thi Trạng Nguyên', note: 'Ba vòng thi, sai ba câu là về quê học tiếp', x: QUAN_CHU_KHAO.x, z: QUAN_CHU_KHAO.z, game: 'thi-trang' }];
  private ui = new Khung(W, H, 'Khoa thi');
  private quan = new Person({ outfit: 'ngu-than', top: '#3a2a6a', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#22242c', beard: true, hairColor: '#e8e4da' });
  private si: Person[] = [];
  private g: { de: CauHoi[]; i: number; o: string[]; con: number; diem: number; mang: number; dung: number; chon: number; cho: number; nghi: number; xong: string; quit: number; t: number } | null = null;
  constructor(private w: TheGioi) { const { world } = w.d, { x, z } = QUAN_CHU_KHAO, y = world.height(x, z); this.quan.position.set(x, y, z); world.collision.addCircle(x, z, 0.4, y + 2); this.group.add(this.quan); }
  get busy() { return !!this.g; }
  things(): Thing[] {
    const p = this.w.d.player.pos, { x, z } = QUAN_CHU_KHAO;
    return this.g || this.w.driving || Math.hypot(p.x - x, p.z - z) > 6 ? [] : [{ x, z, reach: 4, weight: 2, label: 'Xin dự thi Trạng Nguyên', act: () => { if (this.w.busyNow) this.w.d.ui.toast('Đang dở việc khác, tâm đâu mà thi.'); else this.w.fade('Trải chiếu, mài mực', () => this.start()); } }];
  }
  start() {
    const { player, view, sound } = this.w.d;
    this.g = { de: tron([...DE_THI]).slice(0, VONG_THI.reduce((s, v) => s + v.cau, 0)), i: -1, o: [], con: 0, diem: 0, mang: MANG, dung: 0, chon: -1, cho: 0, nghi: 0, xong: '', quit: -9, t: 0 };
    player.busy = true; view.yaw = 0.5; view.pitch = 0.3; view.distance = 8; this.ui.show(true); sound.gong(2); this.sau();
  }
  /** Câu này thuộc vòng nào, là câu thứ mấy trong vòng. */
  private vong(i: number) { let v = 0; while (v < VONG_THI.length - 1 && i >= VONG_THI[v].cau) i -= VONG_THI[v++].cau; return { ...VONG_THI[v], cau: i + 1, tong: VONG_THI[v].cau, bac: v }; }
  private sau() {
    const g = this.g!; g.i++;
    if (g.mang <= 0 || g.i >= g.de.length) return this.cham();
    const q = g.de[g.i], v = this.vong(g.i); g.o = tron([q.dung, ...q.sai]); g.con = v.giay; g.chon = -1; g.cho = 0; if (v.cau === 1) { g.nghi = 1.6; if (g.i) this.w.d.sound.gong(2 + v.bac); }
  }
  private chon(k: number) {
    const g = this.g!, q = g.de[g.i], v = this.vong(g.i), { sound } = this.w.d; g.chon = k; g.cho = 1.7;
    if (g.o[k] === q.dung) { g.dung++; g.diem += 5 + v.bac * 2 + Math.round((g.con / v.giay) * 3); sound.good(); } else { g.mang--; sound.bad(); }
  }
  private cham() {
    const g = this.g!, w = this.w, before = w.state.coins, old = w.state.rong.games['thi-trang'] ?? 0, het = g.mang > 0;
    g.xong = !het ? `Rớt ở vòng ${this.vong(g.i - 1).ten}. Về quê ôn thêm, khoa sau lại lên!` : g.dung >= 12 ? 'Đỗ Trạng Nguyên! Cả kinh thành ra xem mặt.' : g.dung === 11 ? 'Đỗ Bảng Nhãn! Chỉ kém một câu.' : 'Đỗ Thám Hoa! Võng lọng về làng thôi.';
    if (g.diem) w.send({ type: 'tro-choi', id: 'thi-trang', score: g.diem });
    w.reward(`${g.dung}/12 câu, ${g.diem} điểm`, w.state.coins - before, g.diem > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); if (het) w.d.sound.win(); else w.d.sound.bad();
  }
  hook() {
    const g = this.g; if (!g) return false;
    if (g.xong || g.t - g.quit < 2) this.dong(); else { g.quit = g.t; this.w.d.ui.toast('Bấm E lần nữa để nộp giấy trắng.', 2); }
    return true;
  }
  private dong() { this.g = null; this.ui.show(false); this.w.d.player.busy = false; Object.assign(this.w.d.player.body, { x: GHE.x + 1.6, z: GHE.z + 1.4 }); }
  hud() { const g = this.g; return g ? (g.xong ? 'Bấm E để đứng dậy' : 'Bấm 1 2 3 4 hoặc bấm chuột vào câu trả lời') : null; }
  update(dt: number, time: number) {
    const { player, input, world } = this.w.d, p = player.pos, g = this.g, d = Math.hypot(p.x - QUAN_CHU_KHAO.x, p.z - QUAN_CHU_KHAO.z);
    this.group.visible = d < 110; if (!this.group.visible) return;
    if (!this.si.length) { const l = looksFor('kinh-thanh'); for (const [i, j] of [[0, 0], [2, 0], [3, 1], [1, 2], [2, 2], [0, 2]]) { const q = new Person(l[(i * 2 + j) % 4]), x = KINH.x + 24 + i * 3.4, z = KINH.z + 7.4 - j * 3.4; q.position.set(x, world.height(x, z) - 0.32, z); this.si.push(q); this.group.add(q); } }
    this.si.forEach((q, i) => q.sit(time * 0.7 + i, 0.8 + Math.sin(time * 5 + i * 2) * 0.12));
    this.quan.rotation.y = Math.PI * 0 + Math.sin(time * 0.3) * 0.5; this.quan.pose(0, 0);
    if (!g) return;
    g.t += dt; player.hold(GHE.x, world.height(GHE.x, GHE.z) - 0.32, GHE.z, 0, false, (q) => q.sit(time, 0.8 + Math.sin(time * 6) * 0.1));
    const tap = this.ui.tap();
    if (g.xong) { if (tap) return this.dong(); } else if (g.nghi > 0) g.nghi -= dt;
    else if (g.cho > 0) { if ((g.cho -= dt) <= 0) this.sau(); } else {
      g.con -= dt; let k = [1, 2, 3, 4].findIndex((n) => input.hit(`Digit${n}`));
      if (tap) k = g.o.findIndex((_, i) => { const [x, y, w, h] = this.o(i); return tap[0] >= x && tap[0] < x + w && tap[1] >= y && tap[1] < y + h; });
      if (k >= 0) this.chon(k); else if (g.con <= 0) this.chon(4);
    }
    if (this.g) this.ve();
  }
  private o(i: number): [number, number, number, number] { return [30 + (i % 2) * 405, 250 + Math.floor(i / 2) * 88, 395, 74]; }
  private ve() {
    const g = this.g!, u = this.ui, c = u.g; c.clearRect(0, 0, W, H);
    u.box(0, 0, W, H, 16, '#f7ecd0', '#b3261e', 6); u.box(12, 12, W - 24, H - 24, 10, '#fbf3de', '#e0b04a', 2);
    const i = Math.min(g.i, g.de.length - 1), v = this.vong(i), q = g.de[i];
    if (g.xong) { u.text('Bảng vàng', W / 2, 90, 34, '#b3261e', 'center', 800); u.text(`${g.dung}/12 câu đúng · ${g.diem} điểm`, W / 2, 165, 30, '#3a2a1a', 'center', 800); u.text(g.xong, W / 2, 230, 21, '#3a2a1a'); u.box(W / 2 - 110, 300, 220, 60, 12, '#b3261e'); u.text('Đứng dậy', W / 2, 331, 22, '#fff6dc'); return; }
    u.text(`${v.ten} · câu ${v.cau}/${v.tong}`, 32, 42, 22, '#b3261e', 'left', 800); u.text(`${'●'.repeat(g.mang)}${'○'.repeat(MANG - g.mang)}   ${g.diem} điểm`, W - 32, 42, 20, '#5a3a1a', 'right');
    if (g.nghi > 0) { u.text(v.ten, W / 2, 190, 62, '#b3261e', 'center', 800); u.text(`${v.tong} câu, mỗi câu ${v.giay} giây`, W / 2, 255, 22, '#5a3a1a'); return; }
    u.box(30, 66, W - 60, 9, 4, '#e8d8b0'); const con = Math.max(0, g.con / v.giay); if (con > 0.01) u.box(30, 66, (W - 60) * con, 9, 4, con < 0.3 ? '#d9303a' : '#3f9f5a');
    c.font = '700 27px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif'; const l = dong(c, q.hoi, W - 90); l.forEach((t, k) => u.text(t, W / 2, 160 + (k - (l.length - 1) / 2) * 38, 27, '#2a1c10'));
    g.o.forEach((t, k) => { const [x, y, w, h] = this.o(k), dung = t === q.dung, ro = g.cho > 0; u.box(x, y, w, h, 12, ro && dung ? '#bfe8b8' : ro && k === g.chon ? '#f4b8a8' : u.over(x, y, w, h) && !ro ? '#ffe6a0' : '#fff9ea', ro && dung ? '#3f9f5a' : '#d9b46a', 3); u.box(x + 12, y + 19, 36, 36, 18, '#b3261e'); u.text(String(k + 1), x + 30, y + 38, 19, '#fff6dc', 'center', 800); u.text(t, x + 62, y + h / 2 + 1, t.length > 28 ? 17 : 20, '#2a1c10', 'left'); });
  }
}
