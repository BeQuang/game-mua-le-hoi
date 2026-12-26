import * as T from 'three';
import { BAO_TANG as N, BE, HIEN_VAT, MOC, SONG } from '../data/bao-tang';
import { heroOf } from '../data/rong';
import { Person } from '../entities/Person';
import { phanTram, tienDo } from '../shared/rong';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

interface Be { goc: T.Group; vat: T.Mesh; that: T.Material | T.Material[]; vien: T.Mesh; tang: number }
interface Con { m: T.Object3D; x: number; z: number; huong: number; nhip: number; doi: number; bat: boolean }
const DEM = (gio: number) => gio >= 18.5 || gio < 5;
const vuaBe = (m: T.Mesh, to: number) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, c = b.getSize(new T.Vector3()), k = to / Math.max(c.x, c.y, c.z); m.scale.setScalar(k); m.position.set(-(b.min.x + b.max.x) / 2 * k, -b.min.y * k, -(b.min.z + b.max.z) / 2 * k); return m; };

/** Nhà Truyền Thống: đi vào được, bệ nào cũng ứng với một mục khám phá; ban đêm hiện vật sống dậy chạy trốn. */
export class BaoTang implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Nhà Truyền Thống', note: 'Trưng bày chiến tích của bạn, lãnh thưởng theo phần trăm khám phá', x: N.x + 3, z: N.z + 5 },
    { name: 'Đêm hiện vật chạy trốn', note: 'Từ 18 giờ 30 tới 5 giờ sáng, gặp Cô Lan để đi bắt', x: N.x + 3, z: N.z + 5, game: 'hien-vat' },
  ];
  private be: Be[] = [];
  private lan = new Person({ outfit: 'ao-dai', top: '#7c1f23', bottom: '#f6f1e4', hair: 'dai', glasses: 'tron' });
  private tuong: Person | null = null;
  private vai = '';
  private vang = new T.MeshStandardMaterial({ color: '#e8b93a', metalness: 0.55, roughness: 0.34, emissive: '#6b4a08', emissiveIntensity: 0.35 });
  private bong = new T.MeshLambertMaterial({ color: '#4a4038', transparent: true, opacity: 0.55 });
  private cho = 0;
  private g: { con: Con[]; con_lai: number; bat: number } | null = null;
  constructor(private w: TheGioi) {
    const { collision } = w.d.world, vien = new T.TorusGeometry(0.66, 0.035, 6, 28);
    HIEN_VAT.forEach((h, i) => {
      const [x, z, ry] = BE[i], goc = new T.Group(), vat = vuaBe(soloMesh(h.m, h.mau), 1.25), v = new T.Mesh(vien, this.vang);
      goc.position.set(N.x + x, N.san + 1, N.z + z); goc.rotation.y = ry; v.rotation.x = Math.PI / 2; v.position.y = 0.04; const xoay = new T.Group(); xoay.add(vat); goc.add(xoay, v); this.group.add(goc);
      this.be.push({ goc: xoay, vat, that: vat.material, vien: v, tang: -1 });
    });
    this.lan.position.set(N.x + 5.6, N.san, N.z + 6.6); this.group.add(this.lan); collision.addCircle(N.x + 5.6, N.z + 6.6, 0.4, N.san + 2);
    // Mái: chỉ cản máy quay, người đi dưới không vướng.
    for (const [x, z, a, b] of [[0, -7.4, 33, 8.2], [0, 7.4, 33, 8.2], [-10.5, 0, 12, 7], [10.5, 0, 12, 7]]) collision.addBox(N.x + x, N.z + z, a, b, 0, N.san + 9, false, N.san + 6.2);
    this.bay();
  }
  get busy() { return !!this.g; }
  hook() { return false; }
  hud() { const g = this.g; return g && `Đêm hiện vật chạy trốn · còn ${Math.ceil(g.con_lai)} giây · bắt được ${g.bat}/${SONG.con} · chạm vào là bắt, Shift để chạy nhanh`; }
  things(): Thing[] {
    const w = this.w, p = w.d.player.pos; if (w.driving || this.g || Math.hypot(p.x - N.x, p.z - N.z) > 22) return [];
    const td = tienDo(w.state.rong);
    return [{ x: this.lan.position.x, z: this.lan.position.z, reach: 3, weight: 3, label: 'Nói chuyện với Cô Lan', act: () => this.quay() },
      ...BE.map(([x, z], i): Thing => ({ x: N.x + x, z: N.z + z, reach: 1.9, weight: 1.5, label: `Ngắm: ${td[i].name}`, act: () => w.d.ui.toast(`${td[i].name} ${td[i].have}/${td[i].all}. ${td[i].have ? HIEN_VAT[i].loi : 'Bệ này còn trống, hiện vật đang chờ bạn mang về.'}`, 4.5) }))];
  }
  private get duoc() { const r = this.w.state.rong, p = phanTram(r); return MOC.map((m, i) => ({ ...m, i })).filter((m) => p >= m.p && !r.moc.includes(m.i)); }
  private quay() {
    const w = this.w, r = w.state.rong, p = phanTram(r), moi = this.duoc, sau = MOC.find((m) => m.p > p), dem = DEM(w.state.village.clock);
    this.lan.wave(0);
    w.picker('Cô Lan thuyết minh', sau ? `Nhà mình đã đầy ${p}%. Tới ${sau.p}% có thưởng ${sau.xu} xu.` : 'Nhà mình đã đầy, cô thuyết minh không hết chuyện luôn!', [
      { text: moi.length ? `Lãnh ${moi.length} phần thưởng` : 'Lãnh thưởng khám phá', note: moi.length ? `Mốc ${moi.map((m) => `${m.p}%`).join(', ')}` : 'Chưa tới mốc mới', tag: moi.length ? `${moi.reduce((s, m) => s + m.xu, 0)} xu` : 'Chưa có', off: !moi.length, act: () => this.lanh() },
      { text: 'Đêm hiện vật chạy trốn', note: dem ? `Bắt ${SONG.con} hiện vật trong ${SONG.giay} giây · kỷ lục ${r.games['hien-vat'] ?? 0}` : 'Chỉ có từ 18 giờ 30 tới 5 giờ sáng. Tối quay lại nhé!', tag: dem ? 'Đi bắt' : 'Chờ tối', off: !dem, act: () => { w.closePicker(); this.batDau(); } },
    ]);
  }
  private lanh() {
    const w = this.w, truoc = w.state.coins, moi = this.duoc, mo = w.state.rong.moc.length; if (!moi.length) return;
    w.closePicker(); for (const m of moi) w.send({ type: 'moc', i: m.i });
    if (w.state.rong.moc.length > mo) { w.celebrate(); w.reward('Phần thưởng của Nhà Truyền Thống', w.state.coins - truoc, `Đã khám phá ${phanTram(w.state.rong)}% thế giới`); }
  }
  private batDau() {
    const w = this.w; if (w.viec.job || w.dua.active) return w.d.ui.toast('Làm xong việc đang dở đã nhé.');
    const con = HIEN_VAT.map((h, i) => ({ h, i })).sort(() => Math.random() - 0.5).slice(0, SONG.con).map(({ h }, i): Con => {
      const a = (i / SONG.con) * 6.28 + Math.random() * 0.5, r = 17 + Math.random() * 13, goc = new T.Group(), [x, z] = i < 3 ? [N.x + (i - 1) * 7, N.z - 5] : w.d.world.collision.resolve(N.x + Math.sin(a) * r * 0.9, N.z + 18 + Math.cos(a) * r * 0.5, 0.6);
      goc.add(vuaBe(soloMesh(h.m, h.mau), 0.95)); this.group.add(goc); return { m: goc, x, z, huong: a, nhip: Math.random() * 6, doi: 0, bat: false };
    });
    this.g = { con, con_lai: SONG.giay, bat: 0 }; w.d.sound.gong(1); w.d.ui.say('Cô Lan thuyết minh', ['Trời ơi, chúng nó lại sổng ra rồi! Con chạy quanh sân bắt giùm cô với, chạm nhẹ thôi kẻo vỡ!']);
  }
  private xong() {
    const g = this.g!, w = this.w; this.g = null; for (const c of g.con) c.m.removeFromParent();
    const score = g.bat * 10 + (g.bat === SONG.con ? Math.ceil(g.con_lai) : 0), truoc = w.state.coins;
    if (score) w.send({ type: 'tro-choi', id: 'hien-vat', score });
    if (g.bat === SONG.con) w.celebrate();
    w.reward(g.bat === SONG.con ? 'Bắt đủ hiện vật!' : `Bắt được ${g.bat}/${SONG.con} hiện vật`, w.state.coins - truoc, `${score} điểm`);
  }
  private chay(dt: number, time: number) {
    const g = this.g!, { world, player, sound } = this.w.d, p = player.pos;
    if (!this.w.d.ui.talking) g.con_lai -= dt;
    for (const c of g.con) {
      if (c.bat) continue;
      const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz), so = d < SONG.xa;
      if (d < SONG.tam && Math.abs(p.y - c.m.position.y) < 2.4) { c.bat = true; c.m.visible = false; g.bat++; sound.good(); this.w.d.ui.toast(`Bắt được rồi! Còn ${SONG.con - g.bat}`, 1.4); continue; }
      c.doi -= dt; if (c.doi <= 0) { c.doi = 0.5 + Math.random() * 0.9; c.huong = so ? Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.5 : c.huong + (Math.random() - 0.5) * 2; if (Math.hypot(c.x - N.x, c.z - N.z - 8) > 34) c.huong = Math.atan2(N.x - c.x, N.z + 12 - c.z) + (Math.random() - 0.5); }
      const v = so ? SONG.toc : 1.5, nx = c.x + Math.sin(c.huong) * v * dt, nz = c.z + Math.cos(c.huong) * v * dt, [x, z] = world.collision.resolve(nx, nz, 0.5, world.floor(nx, nz) + 0.6);
      if (Math.hypot(x - nx, z - nz) > 0.02) c.doi = Math.min(c.doi, 0.12);
      if (world.height(x, z) > 0.5) { c.x = x; c.z = z; } else c.doi = 0;
      c.nhip += dt * (so ? 13 : 7); c.m.position.set(c.x, world.floor(c.x, c.z) + Math.abs(Math.sin(c.nhip)) * (so ? 0.55 : 0.25), c.z); c.m.rotation.y = c.huong; c.m.rotation.z = Math.sin(c.nhip) * 0.16;
    }
    if (g.bat === SONG.con || g.con_lai <= 0 || Math.hypot(p.x - N.x, p.z - N.z) > 95) this.xong(); void time;
  }
  update(dt: number, time: number) {
    const w = this.w, p = w.d.player.pos, xa = Math.hypot(p.x - N.x, p.z - N.z); this.group.visible = xa < 110; if (this.g) this.chay(dt, time); if (xa > 110) return;
    this.lan.pose(0, 0); if (xa < 24) this.lan.rotation.y = Math.atan2(p.x - this.lan.position.x, p.z - this.lan.position.z);
    this.be.forEach((b, i) => { b.goc.rotation.y = b.tang === 2 ? time * 0.6 : b.tang === 1 ? Math.sin(time * 0.5 + i) * 0.35 : 0; });
    if ((this.cho -= dt) > 0) return; this.cho = 1.5;
    this.bay();
  }
  /** Bày hiện vật theo tiến độ và dựng tượng theo nhân vật đang chơi. Gọi ngay lúc dựng nhà để vật liệu nằm sẵn trên card. */
  private bay() {
    const w = this.w;
    tienDo(w.state.rong).forEach((q, i) => { const b = this.be[i], t = q.have >= q.all ? 2 : q.have ? 1 : 0; if (!b || b.tang === t) return; b.tang = t; b.vat.material = t ? b.that : this.bong; b.vat.castShadow = !!t; b.vien.visible = t === 2; });
    if (this.vai !== w.state.rong.hero) {
      this.vai = w.state.rong.hero; this.tuong?.removeFromParent(); const q = (this.tuong = new Person(heroOf(this.vai).look ?? w.look)); q.traverse((o) => { if ((o as T.Mesh).isMesh) (o as T.Mesh).material = this.vang; });
      q.scale.setScalar(1.75); q.position.set(N.x, N.san + 0.98, N.z); q.pose(0, 0); this.group.add(q);
    }
  }
}
