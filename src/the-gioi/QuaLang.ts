import * as T from 'three';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { cayNoel } from './CayNoel';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const CAY = { x: 5.8, z: 10.4 }, SO = 10, GIAY = 150, MAU = ['#e8425a', '#2f9e62', '#2f7fd6', '#ffb02e', '#a05fe0'], V = new T.Vector3();
/** Mùa Giáng sinh theo lịch thật: từ 18 tháng 12 tới hết 2 tháng 1. */
export const muaNoel = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 18) || (d.getMonth() === 0 && d.getDate() <= 2);
interface Hop { x: number; y: number; z: number; m: T.Group; roi: boolean }
/** Giáng sinh trong làng: cây thông giữa sân, ông già Noel làm rơi mười gói quà, chạy nhặt giùm trước khi hết giờ. */
export class QuaLang implements TroNho {
  readonly group = new T.Group(); readonly mua = muaNoel();
  readonly places: Place[] = this.mua ? [{ name: 'Quà Giáng Sinh trong làng', note: 'Ông già Noel làm rơi mười gói quà quanh làng, nhặt giùm trong 150 giây', x: CAY.x - 2.6, z: CAY.z + 3.4, game: 'qua-lang' }] : [];
  private hop: Hop[] = []; private con = 0; private het = 0; private quit = -9; private ong: Person | null = null; private o = { x: CAY.x - 2.3, z: CAY.z + 1.5 }; private den: T.InstancedMesh | null = null;
  constructor(private w: TheGioi) {
    if (!this.mua) return; const { world } = w.d, y = world.height(CAY.x, CAY.z), cay = cayNoel(), bien = bangDen('GIÁNG SINH AN LÀNH', '#e8425a', 3.6, 0.62), hop = [[2.1, 0.6], [1.5, 1.9], [-0.2, 2.4], [-1.6, 1.7], [2.3, -0.9]]; cay.position.set(CAY.x, y - 0.05, CAY.z); cay.scale.setScalar(0.6); bien.position.set(CAY.x, y + 2.5, CAY.z + 2.7); this.group.add(cay, bien); world.collision.addCircle(CAY.x, CAY.z, 1.4, y + 10);
    hop.forEach(([dx, dz], i) => { const m = soloMesh('qua-noel', MAU[i % 5]); m.position.set(CAY.x + dx, y, CAY.z + dz); m.rotation.y = i * 1.3; this.group.add(m); });
    this.ong = new Person({ top: '#d92b3a', bottom: '#d92b3a', hat: 'khan', hatColor: '#d92b3a', beard: true }); this.ong.position.set(this.o.x, y, this.o.z); this.group.add(this.ong); world.collision.addCircle(this.o.x, this.o.z, 0.4, y + 2);
    this.den = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 14, 12, 1, true).translate(0, 7, 0), new T.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false, fog: false }), SO); this.den.frustumCulled = false; this.den.visible = false; this.group.add(this.den);
  }
  get busy() { return this.con > 0 || this.het > 0; }
  things(): Thing[] { const p = this.w.d.player.pos; return !this.mua || this.busy || this.w.driving || Math.hypot(p.x - this.o.x, p.z - this.o.z) > 3.2 ? [] : [{ x: this.o.x, z: this.o.z, reach: 3.2, weight: 3, label: 'Chúc Giáng sinh ông già Noel', act: () => this.moi() }]; }
  private moi() { const r = this.w.state.rong.games['qua-lang']; this.w.picker('Ông già Noel', `Hô hô hô, Giáng sinh vui vẻ! Xe tuần lộc xóc quá, ông làm rơi mười gói quà quanh làng rồi. Con chạy nhặt giùm ông trong 150 giây nha.${r ? ` Kỷ lục của con: ${r} điểm.` : ''}`, [{ text: 'Để con nhặt', note: 'Chạy theo cột sáng vàng, tới gần là nhặt được', tag: 'Đi liền', act: () => { this.w.closePicker(); this.vao(); } }, { text: 'Để con chơi đã', tag: 'Thôi', act: () => this.w.closePicker() }]); }
  hud() { if (!this.busy) return null; const p = this.w.d.player.pos, con = this.hop.filter((h) => !h.roi), gan = Math.min(...con.map((h) => Math.hypot(h.x - p.x, h.z - p.z))); return con.length ? `Quà ${SO - con.length}/${SO} · còn ${Math.ceil(this.con)} giây · gói gần nhất ${Math.round(gan)} m` : 'Đủ quà rồi!'; }
  hook() { if (!this.busy) return false; const t = performance.now() / 1000; if (t - this.quit < 2) this.xong(); else { this.quit = t; this.w.d.ui.toast('Bấm E lần nữa để đưa lại quà cho ông.', 2); } return true; }
  nghi() { this.xong(); }
  vao() {
    const { world, sound, ui } = this.w.d; if (this.w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.'); this.doi(); const goc = Math.random() * 6.28;
    // Rải theo hình xoắn quanh làng, chỗ nào vướng nhà hay xuống ao thì xích ra.
    for (let k = 0; this.hop.length < SO && k < 400; k++) { const a = goc + k * 2.4, r = 14 + ((k * 7.3) % 40), [x, z] = world.collision.resolve(Math.sin(a) * r, 4 + Math.cos(a) * r * 0.85, 0.9), y = world.floor(x, z), [qx, qz] = world.collision.resolve(x, z, 0.7); if (y < 0.3 || y > 3 || Math.hypot(qx - x, qz - z) > 0.05 || this.hop.some((h) => Math.hypot(h.x - x, h.z - z) < 9)) continue; const m = new T.Group(), q = soloMesh('qua-noel', MAU[this.hop.length % 5]); q.scale.setScalar(1.15); m.add(q); m.position.set(x, y, z); this.group.add(m); this.hop.push({ x, y, z, m, roi: false }); }
    this.con = GIAY; this.het = 0; this.den!.visible = true; sound.whistle(); ui.toast('Chạy đi con! Chỗ có cột sáng vàng là có quà.', 3);
  }
  private doi() { for (const h of this.hop) h.m.removeFromParent(); this.hop = []; if (this.den) this.den.visible = false; this.con = this.het = 0; }
  private xong() { const w = this.w, n = this.hop.filter((h) => h.roi).length, s = Math.round(n * 8 + (n === SO ? Math.min(20, this.con / 3) : 0)), cu = w.state.rong.games['qua-lang'] ?? 0, xu = w.state.coins; this.doi(); w.send({ type: 'tro-choi', id: 'qua-lang', score: s }); if (n === SO) { w.celebrate(); w.d.sound.win(); } else w.d.sound.good(); w.reward(`Nhặt được ${n}/${SO} gói quà`, w.state.coins - xu, n === SO ? 'Giáng sinh an lành!' : s > cu ? `${s} điểm, kỷ lục mới!` : `${s} điểm, kỷ lục ${cu}`); }
  update(dt: number, time: number) {
    if (!this.ong) return; const { player, sound } = this.w.d, p = player.pos, xa = Math.hypot(p.x - CAY.x, p.z - CAY.z); this.group.visible = xa < 170 || this.busy; if (xa < 50) { this.ong.pose(0, 0); this.ong.rotation.y = Math.atan2(p.x - this.o.x, p.z - this.o.z); if (xa > 4 && Math.sin(time * 0.8) > 0) this.ong.wave(time); }
    if (!this.busy) return; if (this.het > 0) { if ((this.het -= dt) <= 0) this.xong(); return; } if ((this.con -= dt) <= 0) { this.con = 0; return this.xong(); }
    const o = new T.Object3D(); this.hop.forEach((h, i) => { h.m.rotation.y = time * 1.5 + i; h.m.position.y = h.y + 0.25 + Math.sin(time * 3 + i) * 0.12; if (!h.roi && Math.hypot(h.x - p.x, h.z - p.z) < 1.9 && Math.abs(h.y - p.y) < 2.5) { h.roi = true; h.m.visible = false; const n = this.hop.filter((q) => q.roi).length; sound.coin(); this.w.shout(`${n}/${SO}!`, V.set(h.x, h.y + 2, h.z).clone()); if (n === SO) { sound.good(); this.het = 1; } } o.position.set(h.x, h.y, h.z); o.scale.setScalar(h.roi ? 0.0001 : 1); o.updateMatrix(); this.den!.setMatrixAt(i, o.matrix); }); this.den!.count = this.hop.length; this.den!.instanceMatrix.needsUpdate = true;
  }
}
