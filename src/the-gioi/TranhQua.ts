import * as T from 'three';
import { DIEM_QUA, SAN_QUA as S, TQ, caoQua, goi, moGoi, rai, xeBay, type Qua } from '../shared/tranh-qua';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const MAU = ['#e2574c', '#3f9f5a', '#2f8fd6', '#a45fd0', '#ff8a3c'], TEN = ['Tí Nhanh', 'Na Lém', 'Bi Tròn', 'Sóc Nâu'];
interface May { ten: string; p: Person; x: number; z: number; ry: number; diem: number; nghi: number; toc: number; pha: number; dich: Qua | null }
interface Ban { id: string; ten: string; diem: number; nhat: Set<number> }

/** Tranh Quà Noel: chạy theo xe tuần lộc hứng quà thả dù. Một mình thì tranh với bốn đứa nhỏ, có bạn thì tranh với bạn. */
export class TranhQua implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Tranh Quà Noel', note: 'Hứng quà từ xe tuần lộc, né cục than; rủ bạn bè chơi chung được', x: S.x, z: S.z + S.r + 2, game: 'tranh-qua' }];
  /** Lượt đang chơi; `t` chạy đồng bộ giữa các máy. */
  luot: { n: number; t: number; chung: boolean; diem: number; nhat: Set<number>; qua: Qua[] } | null = null;
  daChoi = 0;
  private hop = new Map<number, T.Group>();
  private may: May[] = [];
  private ban = new Map<string, Ban>();
  private xe = new T.Group();
  private noel = new Person({ top: '#d92b3a', bottom: '#d92b3a', hat: 'khan', hatColor: '#d92b3a', beard: true });
  private bang = document.createElement('div');
  constructor(private w: TheGioi) {
    const h = w.d.world.height(S.x, S.z + S.r + 1), sled = soloMesh('xe-qua'); this.xe.add(sled);
    for (const s of [-1, 1]) for (const z of [3.2, 5.4]) { const q = soloMesh('tuan-loc'); q.position.set(s * 0.62, 0, z); this.xe.add(q); }
    this.xe.visible = false; this.noel.position.set(S.x, h, S.z + S.r + 1); this.group.add(this.xe, this.noel);
    w.d.world.collision.addCircle(S.x, S.z + S.r + 1, 0.4, h + 2);
    this.bang.className = 'bangqua'; this.bang.hidden = true; document.body.append(this.bang);
  }
  get busy() { return !!this.luot; }
  nghi() { if (this.luot) this.xong(); }
  hook() { return false; }
  hud() { const l = this.luot; return l && (l.t < 0 ? `Chuẩn bị... ${Math.ceil(-l.t)}` : `Tranh Quà Noel · còn ${Math.max(0, Math.ceil(TQ.giay - l.t))} giây · ${l.diem} điểm · hộp vàng 3 điểm, né cục than`); }
  things(): Thing[] {
    const p = this.w.d.player.pos, n = this.noel.position;
    return this.luot || this.w.driving || Math.hypot(p.x - n.x, p.z - n.z) > 6 ? [] : [{ x: n.x, z: n.z, reach: 3.4, weight: 3, label: 'Chơi Tranh Quà Noel', act: () => this.vao(1 + Math.floor(Math.random() * 1e6), false) }];
  }
  /** Vào một lượt; `t` là lượt đó đã chạy được bao lâu. */
  vao(n: number, chung: boolean, t = -3) {
    const w = this.w; if (this.luot) return; if (w.busyNow || w.viec.job || w.dua.active) return w.d.ui.toast('Làm xong việc đang dở đã nhé.');
    if (w.driving) w.leave();
    this.luot = { n, t, chung, diem: 0, nhat: new Set(), qua: rai(n) }; if (chung) this.daChoi = n; this.ban.clear();
    const a = Math.random() * 6.28, [x, z] = [S.x + Math.sin(a) * 6, S.z + Math.cos(a) * 6]; w.warp(x, z, a);
    if (!chung) TEN.forEach((ten, i) => { const p = new Person(pick(looksFor('lang'))), g = i * 1.57 + 0.6; p.scale.setScalar(0.86); this.group.add(p); this.may.push({ ten, p, x: S.x + Math.sin(g) * 9, z: S.z + Math.cos(g) * 9, ry: 0, diem: 0, nghi: 0, toc: 5.1 + i * 0.3, pha: 0, dich: null }); });
    this.xe.visible = true; w.d.sound.whistle(); w.d.ui.toast('Ông già Noel bay tới rồi! Chạy theo xe tuần lộc mà hứng quà.', 4);
  }
  /** Tin của bạn bè trong cùng lượt. */
  nghe(id: string, ten: string, t: number, diem: number, nhat: string) {
    const l = this.luot; if (!l?.chung) return; if (t > l.t + 0.5 && t < TQ.giay) l.t = t;
    this.ban.set(id, { id, ten, diem, nhat: moGoi(nhat) });
  }
  /** Bạn bỏ cuộc giữa chừng; gần hết giờ thì giữ lại để xếp hạng cho đủ người. */
  roi(id: string) { if (this.luot && this.luot.t < TQ.giay - 5) this.ban.delete(id); }
  /** Gói gửi cho bạn bè: lượt, giây, điểm, quà đã nhặt. */
  get goi() { const l = this.luot; return l?.chung ? [l.n, Math.round(l.t * 10) / 10, l.diem, goi(l.nhat)] : null; }
  private xepHang() { const l = this.luot!; return [{ ten: 'Bạn', diem: l.diem, toi: true }, ...this.may.map((m) => ({ ten: m.ten, diem: m.diem, toi: false })), ...[...this.ban.values()].map((b) => ({ ten: b.ten, diem: b.diem, toi: false }))].sort((a, b) => b.diem - a.diem); }
  thoat() { if (this.luot) this.don(); }
  private don() { this.luot = null; for (const g of this.hop.values()) g.removeFromParent(); this.hop.clear(); for (const m of this.may) { m.p.removeFromParent(); m.p.dispose(); } this.may = []; this.xe.visible = false; this.bang.hidden = true; }
  private xong() {
    const l = this.luot!, w = this.w, h = this.xepHang(), hang = h.findIndex((q) => q.toi) + 1, score = Math.max(0, l.diem) + (hang === 1 && h.length > 1 ? 10 : 0), truoc = w.state.coins, cu = w.state.rong.games['tranh-qua'] ?? 0;
    this.don(); if (score) w.send({ type: 'tro-choi', id: 'tranh-qua', score }); if (hang === 1) w.celebrate(); w.d.sound.win();
    w.reward(hang === 1 ? 'Nhiều quà nhất xóm!' : `Về thứ ${hang}, ${l.diem} điểm`, w.state.coins - truoc, `${h.slice(0, 3).map((q, i) => `${i + 1}. ${q.ten} ${q.diem}`).join(' · ')}${score > cu ? ' · Kỷ lục mới!' : ''}`);
  }
  private mat(q: Qua) { const l = this.luot!; if (l.nhat.has(q.i)) return true; for (const b of this.ban.values()) if (b.nhat.has(q.i)) return true; return false; }
  private chay(dt: number, time: number) {
    const l = this.luot!, { world, player, sound, ui } = this.w.d, p = player.pos; l.t += dt;
    const x = xeBay(l.n, Math.max(0, l.t)), y0 = world.height(S.x, S.z); this.xe.position.set(S.x + x.x, y0 + S.cao + Math.sin(time * 2) * 0.4, S.z + x.z); this.xe.rotation.set(Math.sin(time * 3) * 0.05, x.ry, 0);
    this.xe.children.forEach((q, i) => { if (i) q.position.y = Math.sin(time * 9 + i * 1.7) * 0.16; });
    for (const q of l.qua) {
      const cao = this.mat(q) ? null : caoQua(q, l.t); let g = this.hop.get(q.i);
      if (cao === null) { if (g) { g.removeFromParent(); this.hop.delete(q.i); } continue; }
      if (!g) { g = new T.Group(); g.add(soloMesh(q.loai === 'vang' ? 'qua-vang' : q.loai === 'than' ? 'cuc-than' : 'qua-noel', MAU[q.mau]), soloMesh('du-qua')); this.group.add(g); this.hop.set(q.i, g); }
      const dat = world.height(q.x, q.z), con = q.t + TQ.roi + TQ.nam - l.t; g.position.set(q.x + (cao ? Math.sin(time * 1.6 + q.i) * cao * 0.07 : 0), dat + cao + (cao ? 0 : Math.abs(Math.sin(time * 2.4 + q.i)) * 0.12), q.z); g.rotation.y = time * 0.7 + q.i; g.children[1].visible = cao > 0; g.visible = con > 2 || Math.sin(time * 18) > -0.2;
      if (cao < 1.8 && Math.hypot(q.x - p.x, q.z - p.z) < TQ.cham && Math.abs(p.y - dat) < 3.5) {
        l.nhat.add(q.i); const d = DIEM_QUA[q.loai]; l.diem += d; if (d < 0) { sound.bad(); this.w.shout('Ui da, cục than!'); } else { sound.coin(); if (d > 1) { sound.good(); ui.toast('Hộp vàng! +3 điểm', 1.3); } }
      }
    }
    for (const m of this.may) {
      m.nghi -= dt; if (m.dich && (this.mat(m.dich) || caoQua(m.dich, l.t) === null)) m.dich = null;
      if (!m.dich && m.nghi <= 0) { m.nghi = 0.2; m.dich = l.qua.filter((q) => { const c = caoQua(q, l.t); return c !== null && c < 11 && !this.mat(q) && (q.loai !== 'than' || q.i % 11 === 0); }).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[this.may.indexOf(m) % 2] ?? null; }
      const q = m.dich, d = q ? Math.hypot(q.x - m.x, q.z - m.z) : 0, di = !!q && d > 0.5 && l.t > 0;
      if (q && di) { m.ry = Math.atan2(q.x - m.x, q.z - m.z); m.x += Math.sin(m.ry) * m.toc * dt; m.z += Math.cos(m.ry) * m.toc * dt; m.pha += dt * m.toc * 1.9; }
      if (q && d < 1.1 && (caoQua(q, l.t) ?? 9) < 1.4) { l.nhat.add(q.i); m.diem += DIEM_QUA[q.loai]; m.dich = null; m.nghi = 0.15 + Math.random() * 0.3; }
      m.p.position.set(m.x, world.floor(m.x, m.z), m.z); m.p.rotation.y = m.ry; m.p.pose(m.pha, di ? 1 : 0);
    }
    const h = this.xepHang().slice(0, 6).map((q, i) => `${i + 1}. ${q.ten} · ${q.diem}`).join('\n'); if (this.bang.textContent !== h) this.bang.textContent = h; this.bang.hidden = false;
    if (Math.hypot(p.x - S.x, p.z - S.z) > S.r + 30) { this.don(); ui.toast('Bạn rời sân nên bỏ cuộc.', 3); return; }
    if (l.t >= TQ.giay) this.xong();
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, d = Math.hypot(p.x - S.x, p.z - S.z); this.group.visible = d < 130 || !!this.luot; if (!this.group.visible) return;
    this.noel.pose(0, 0); if (d < 45) { const n = this.noel.position; this.noel.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); if (!this.luot && Math.hypot(p.x - n.x, p.z - n.z) > 4) this.noel.wave(time); }
    if (this.luot) this.chay(dt, time);
  }
}
