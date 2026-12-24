import { bacCua, HE_SO, KY_NANG, type NangId } from '../data/ky-nang';
import type { Command } from '../shared/game';
import type { Xe } from '../world/XeCo';
import type { TheGioi } from './TheGioi';

const NGHI = 12;
/** Theo dõi người chơi đang làm gì để cộng điểm kỹ năng, gom lại mỗi mười mấy giây mới ghi một lần. */
export class LuyenTap {
  private gom: Partial<Record<NangId, number>> = {};
  private cho = NGHI;
  private x = 0; private y = 0; private z = 0;
  constructor(private w: TheGioi) {}
  bac(id: NangId) { return bacCua(this.w.state.rong.nang, id); }
  he(id: NangId, moi: number) { return 1 + this.bac(id) * moi; }
  xe(x: Xe) { const s = x.spec; return s.way === 'nuoc' ? this.he('nuoc', HE_SO.thuyen) : s.way !== 'bo' ? this.he('bay', HE_SO.bay) : s.chan || x.id === 'voi' ? this.he('cuoi', HE_SO.cuoi) : this.he('lai', HE_SO.lai); }
  private them(id: NangId, n: number) { this.gom[id] = (this.gom[id] ?? 0) + n; }
  /** Làm việc, giúp người, chơi trò chơi thì thêm điểm Mát tay. */
  lam(c: Command) {
    if (c.type === 'xong-chuyen' || c.type === 'giup-nguoi' || c.type === 'chuyen-phu') this.them('kheo', 2); else if (c.type === 'tro-choi' && c.score > 0) this.them('kheo', 1); else if (c.type === 'phi-vu' || c.type === 'xong-canh') this.them('kheo', 3);
    if (c.type === 'tro-choi' && c.id === 'ky-xa') this.them('cuoi', c.score * 2);
    if (c.type === 'tro-choi' && c.id === 'bong-xe') this.them('lai', c.score * 6);
  }
  /** Tông xe thì chuyến lái vừa rồi coi như bỏ. */
  tong() { delete this.gom.lai; }
  update(dt: number) {
    const { player } = this.w.d, p = player.pos, b = player.body, d = Math.hypot(p.x - this.x, p.y - this.y, p.z - this.z), x = this.w.driving;
    this.x = p.x; this.y = p.y; this.z = p.z;
    // Bị đưa đi chỗ khác (xe buýt, sang cảnh) thì không tính quãng đường đó.
    if (d < 4 && d > 0) {
      if (x) { const s = x.spec, v = Math.abs(x.body.v); if (s.way === 'nuoc') this.them('nuoc', d * 0.5); else if (s.way !== 'bo') this.them('bay', d); else if (s.chan || x.id === 'voi') this.them('cuoi', d); else if (v > 9) this.them('lai', d); }
      else if (b.swim) this.them('nuoc', d * 2); else if (!player.busy && b.speed > 6) this.them('chay', d);
    }
    if ((this.cho -= dt) > 0) return;
    this.cho = NGHI;
    for (const k of KY_NANG) {
      const n = Math.min(2000, this.gom[k.id] ?? 0); if (n < 0.01) continue;
      const cu = this.bac(k.id); delete this.gom[k.id];
      if (!this.w.send({ type: 'luyen', id: k.id, n })) continue;
      const moi = this.bac(k.id); if (moi > cu) { this.w.d.ui.toast(`${k.name} lên bậc ${moi}: ${k.duoc(moi)}`, 4); this.w.d.sound.win(); this.w.nangLen(); }
    }
  }
}
