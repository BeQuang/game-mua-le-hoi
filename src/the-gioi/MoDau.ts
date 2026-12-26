import type * as T from 'three';
import { REGIONS } from '../data/the-gioi';
import { TRUYEN } from '../data/cot-truyen';
import { phanTram } from '../shared/rong';
import type { TheGioi } from './TheGioi';


const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
/** Một cảnh trong phim giới thiệu: máy quay lượn quanh điểm (x, z) từ góc a tới góc b (độ). */
interface Canh { ten: string; note: string; x: number; z: number; /** Độ cao điểm ngắm so với mặt đất. */ y: number; r: number; cao: number; a: number; b: number; gio: number; giay?: number }
export const CANH_PHIM: Canh[] = [
  { ten: 'Làng cổ Đường Lâm', note: 'Nơi mọi chuyện bắt đầu', x: 0, z: 2, y: 4, r: 38, cao: 15, a: 20, b: -25, gio: 8 },
  { ten: 'Sài Gòn', note: 'Lái xe, chạy việc, đua đường phố', x: 350, z: -55, y: 18, r: 135, cao: 78, a: 300, b: 340, gio: 9 },
  { ten: 'Bóng Đá Xe', note: 'Một mình đá với máy, hoặc rủ bạn vô phòng', x: 507, z: -20, y: 2, r: 46, cao: 22, a: 200, b: 160, gio: 10 },
  { ten: 'Hội Chợ Đêm', note: 'Lô tô, múa lân trên cột, xe loa rước khách', x: 382, z: 162, y: 3, r: 34, cao: 13, a: 215, b: 170, gio: 17.8 },
  { ten: 'Nhà Truyền Thống', note: 'Đi càng nhiều, nhà càng đầy', x: 386, z: 88, y: 5, r: 34, cao: 13, a: 30, b: -20, gio: 15 },
  { ten: 'Phố cổ Hội An', note: 'Đêm nào cũng có người kể chuyện', x: 262, z: 278, y: 3, r: 40, cao: 17, a: 60, b: 20, gio: 18.4 },
  { ten: 'Cần Thơ', note: 'Chợ nổi, câu cá, mùa nước lên, trồng rau', x: -354, z: 28, y: 2, r: 44, cao: 15, a: 60, b: 20, gio: 7 },
  { ten: 'Vũng Tàu', note: 'Khu vui chơi, lặn biển, băng Vịt Vàng', x: -312, z: 306, y: 9, r: 62, cao: 24, a: 110, b: 150, gio: 16 },
  { ten: 'Sa Pa', note: 'Ruộng bậc thang, cáp treo, đỉnh Fansipan', x: -20, z: -300, y: 12, r: 85, cao: 38, a: 60, b: 20, gio: 7.5 },
  { ten: 'Làng Noel trên Mẫu Sơn', note: 'Tranh quà rơi từ xe tuần lộc', x: 112, z: -640, y: 6, r: 48, cao: 18, a: 40, b: 0, gio: 18.8 },
  { ten: 'Kinh thành Huế', note: 'Cưỡi ngựa bắn cung, thi Trạng Nguyên', x: 812, z: -700, y: 10, r: 112, cao: 42, a: 25, b: -20, gio: 9 },
  { ten: 'Tuyên Quang', note: 'Rước đèn, phá cỗ, đấu Lươn Máy', x: 172, z: 706, y: 6, r: 66, cao: 24, a: 140, b: 180, gio: 20 },
  { ten: 'Bãi phóng Hoà Lạc', note: 'Từ đây bay lên Mặt Trăng', x: 652, z: 782, y: 16, r: 74, cao: 26, a: 200, b: 160, gio: 17.4 },
  { ten: 'Bây giờ tới lượt bạn', note: 'Đi đâu trước cũng được', x: 0, z: 2, y: 5, r: 30, cao: 11, a: 0, b: 22, gio: 17.6 },
];

interface Noi { /** Đặt giờ trong game và ánh trời theo ngay. */ gio: (h: number) => void; sound: () => void; vao: () => void }
/** Màn hình mở đầu và phim giới thiệu một vòng thế giới. */
export class MoDau {
  /** Đang chiếu phim: mọi thay đổi trạng thái bị chặn lại, xong phim trả về y như cũ. */
  phim = false;
  private i = 0;
  private t = 0;
  private cu: { x: number; y: number; z: number; ry: number; gio: number; ngay: number; at: [number, number] | null; menu: boolean } | null = null;
  constructor(private w: TheGioi, private noi: Noi) {
    $('vaochoi').onclick = () => this.vao();
    $('xemphim').onclick = () => this.chieu();
    $('choiban').onclick = () => { this.vao(); w.vui.chung.open(); };
    $('modautro').onclick = () => { this.vao(); w.phone.games(); };
    $('modauphim').onclick = () => w.phim.toggle(true);
    $('boquaphim').onclick = () => this.het();
    addEventListener('keydown', (e) => {
      if (this.phim && ['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); this.het(); }
      else if (this.on && !this.phim && w.phim.open && ['Escape', 'KeyK'].includes(e.code)) { e.stopImmediatePropagation(); w.phim.toggle(false); } else if (this.on && !this.phim && ['Enter', 'Space'].includes(e.code) && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); this.vao(); }
    }, true);
  }
  get on() { return !$('modau').hidden || this.phim; }
  /** Hiện màn hình mở đầu, máy quay lượn quanh sân đình. */
  mo() {
    const r = this.w.state.rong, p = phanTram(r), moi = !r.story[0] && !r.story[1] && p < 1;
    $('vaochoi').textContent = moi ? 'Bắt đầu chơi' : 'Chơi tiếp';
    $('modaunote').textContent = moi ? `${REGIONS.length} vùng đất, ${TRUYEN.length} chương truyện, hơn 40 trò chơi. Đi đâu trước cũng được.` : `Đã khám phá ${p}% · ${r.story[0] < TRUYEN.length ? `đang ở chương ${r.story[0] + 1}: ${TRUYEN[r.story[0]].ten}` : 'đã đi hết cốt truyện'}`;
    $('modau').hidden = false; document.body.classList.add('modau'); this.w.d.view.film = (c) => this.quay(c, CANH_PHIM[0], performance.now() / 60000 % 1, true); $('vaochoi').focus({ preventScroll: true });
  }
  private dong() { $('modau').hidden = true; document.body.classList.remove('modau'); this.w.d.view.film = null; $<HTMLCanvasElement>('c').focus(); }
  private vao() { this.noi.sound(); this.dong(); this.noi.vao(); }
  /** Chiếu phim; mở từ màn hình đầu thì xem xong quay lại đó. */
  chieu() {
    const { player, view } = this.w.d, s = this.w.state, b = player.body; if (this.phim) return;
    if (this.w.driving) this.w.leave();
    this.noi.sound(); this.cu = { x: b.x, y: b.y, z: b.z, ry: b.heading, gio: s.village.clock, ngay: s.village.days, at: s.rong.at, menu: !$('modau').hidden };
    this.phim = true; $('modau').hidden = true; $('phim').hidden = false; document.body.classList.add('modau'); player.an = true; this.i = -1; this.doi();
    view.film = (c) => { const q = CANH_PHIM[this.i]; if (q) this.quay(c, q, this.t / (q.giay ?? 6.5), false); };
  }
  private doi() {
    const q = CANH_PHIM[++this.i]; if (!q) return this.het(); this.t = 0; this.noi.gio(q.gio);
    // Người chơi đứng ẩn ở đó để vùng đất hiện đủ người, xe và đồ đạc.
    this.w.warp(q.x, q.z, 0);
    $('phimten').textContent = q.ten; $('phimnote').textContent = q.note; const e = $('phimchu'); e.getAnimations().forEach((a) => a.cancel()); e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, fill: 'both', easing: 'ease-out' });
    $('phimden').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'both' });
  }
  private het() {
    if (!this.phim || !this.cu) return; const q = this.cu, { player, view } = this.w.d, s = this.w.state;
    this.w.warp(q.x, q.z, q.ry, q.y + 1); s.village.days = q.ngay; s.rong.at = q.at; this.noi.gio(q.gio); player.an = false; view.film = null;
    this.phim = false; this.cu = null; $('phim').hidden = true; document.body.classList.remove('modau'); if (q.menu) this.mo();
  }
  private quay(c: T.PerspectiveCamera, q: Canh, k: number, vong: boolean) {
    const e = k * k * (3 - 2 * k), a = ((vong ? 200 + k * 360 : q.a + (q.b - q.a) * (k * 0.6 + e * 0.4)) * Math.PI) / 180, { world } = this.w.d, y = Math.max(0, world.height(q.x, q.z)), x = q.x + Math.sin(a) * q.r, z = q.z + Math.cos(a) * q.r;
    c.position.set(x, Math.max(y + q.cao * (1.08 - 0.12 * k), world.height(x, z) + 3), z); c.lookAt(q.x, y + q.y, q.z);
  }
  update(dt: number) { if (!this.phim) return; this.t += dt; const q = CANH_PHIM[this.i]; if (q && this.t >= (q.giay ?? 6.5)) this.doi(); }
}
