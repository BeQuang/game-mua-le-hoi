import { NHAC, PHIM_TAT, type Luc } from '../data/phim-tat';
import type { TheGioi } from './TheGioi';

const $ = (id: string) => document.getElementById(id)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const KHOA = 'lang-mua-hoi.nhac-phim';

/** Bảng phím tắt (phím K) và dòng nhắc phím dưới màn hình, đổi theo việc đang làm. */
export class HuongDan {
  /** Có hiện dòng nhắc phím dưới màn hình không. */
  private nhac = (() => { try { return localStorage.getItem(KHOA) !== 'tat'; } catch { return true; } })();
  private cu = '';
  constructor(private w: TheGioi) {}
  get open() { return !$('phimtat').hidden; }

  /** Đang làm gì, để đưa phần cần đọc lên đầu. */
  private get luc(): Luc {
    const x = this.w.driving, b = this.w.d.player.body;
    if (this.w.duoi.stars) return 'truy-na';
    if (x) return x.chim >= 0 || (x.bietHu && x.ben < 40) ? 'hu-xe' : x.spec.way === 'bo' ? 'lai-xe' : x.spec.way === 'nuoc' ? 'nuoc' : 'bay';
    return b.swim ? 'nuoc' : 'di-bo';
  }

  toggle(on = !this.open) {
    if (on === this.open) return;
    $('phimtat').hidden = !on;
    if (!on) return $('c').focus();
    const luc = this.luc, co = this.w.moDau?.on ? null : luc, nhom = [...PHIM_TAT].sort((a, b) => +(b.id === co) - +(a.id === co));
    $('phimnhom').replaceChildren(...nhom.map((n) => {
      const s = el('section', '', n.cach ? 'cach' : ''), h = el('h3', n.ten);
      if (n.id === co) { s.classList.add('dang'); h.append(el('small', 'đang cần')); }
      s.append(h);
      if (n.phim) { const d = el('dl'); for (const [k, t] of n.phim) { const dt = el('dt'); dt.append(...k.map((q) => (q === '…' ? el('span', q) : el('kbd', q)))); d.append(dt, el('dd', t)); } s.append(d); }
      if (n.cach) { const u = el('ul'); u.append(...n.cach.map((t) => el('li', t))); s.append(u); }
      return s;
    }));
    const b = $('phimnhac'); const ve = () => { b.textContent = this.nhac ? 'Ẩn dòng nhắc phím dưới màn hình' : 'Hiện dòng nhắc phím dưới màn hình'; }; ve();
    b.onclick = () => { this.nhac = !this.nhac; try { localStorage.setItem(KHOA, this.nhac ? 'bat' : 'tat'); } catch { /* trình duyệt chặn lưu thì chỉ nhớ trong lần chơi này */ } ve(); };
    const dong = $('phimdong'); dong.onclick = () => this.toggle(false); $('phimtat').scrollTop = 0; dong.focus();
  }

  /** Dòng nhắc phím; `tat` là đang mở bảng khác hoặc đang ngồi trong trò chơi nhỏ. */
  dong(tat: boolean) {
    const x = this.w.driving, p = this.w.d.player, way = x?.spec.way;
    const k: keyof typeof NHAC | '' = tat || !this.nhac ? '' : x && x.chim >= 0 ? 'chim' : this.w.duoi.stars && !p.body.swim && (!x || way === 'bo') ? (x ? 'truy-na-xe' : 'truy-na-bo') : x ? (x.spec.chan || x.id === 'voi' ? 'cuoi' : way === 'bo' ? 'lai-xe' : way === 'nuoc' ? 'thuyen' : way === 'len-thang' ? 'truc-thang' : 'bay') : p.chute ? 'du' : p.body.swim ? 'boi' : 'di-bo';
    if (k === this.cu) return; this.cu = k;
    $('keys').replaceChildren(...(k ? [...NHAC[k], ['K', 'mọi phím tắt'] as const].flatMap(([a, b]) => { const s = el('span'); s.append(el('kbd', a), ` ${b}`); return [s]; }) : []));
  }
}
