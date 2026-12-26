import * as T from 'three';
import { BOM, BOM_GIA, CAN, CAY, cayOf, CHO, giaNong, heGia, LUONG, moGia, TRAI } from '../data/nong-trai';
import { Person } from '../entities/Person';
import { conOf, khatOf, lonOf, type LuongTrong } from '../shared/nong-trai';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { clockText } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { Item, TheGioi } from './TheGioi';

const gan = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
interface O { nen: T.Mesh; cay: T.Object3D | null; ten: string; y: number }

/** Nông trại Dì Tư: gieo hạt, tưới nước, gặt rồi mang ra vựa hoặc ra Chợ Bến Thành bán. Cây lớn theo thời gian chơi, kể cả lúc đi chỗ khác. */
export class NongTrai implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Nông trại Dì Tư', note: 'Trồng bảy loại cây, bán theo giá chợ mỗi ngày', x: CAN.x, z: CAN.z - 3 }];
  readonly busy = false;
  private o: O[] = [];
  private di = new Person({ outfit: 'ba-ba', top: '#3f9f5a', bottom: '#1e1b22', hat: 'non', hair: 'bui', scarf: 'ran' });
  private lai = new Person({ top: '#e8882e', bottom: '#33405c', hat: 'luoi-trai', hatColor: '#3f9f5a' });
  private bom = soloMesh('may-bom');
  private voi: T.Object3D[] = [];
  private nuoc: { p: T.Points; v: Float32Array; t: number };
  private cho = 0; private bao = 0; private daBao = new Set<LuongTrong>(); private giongCu = 'rau';
  constructor(private w: TheGioi) {
    const { world } = w.d;
    LUONG.forEach(([x, z]) => { const nen = soloMesh('luong-dat') as T.Mesh, y = world.height(x, z); nen.position.set(x, y, z); this.o.push({ nen, cay: null, ten: '', y }); this.group.add(nen); });
    const dung = (p: Person, x: number, z: number, ry: number) => { const y = world.height(x, z); p.position.set(x, y, z); p.rotation.y = ry; this.group.add(p); };
    dung(this.di, CAN.x, CAN.z + 0.9, Math.PI); dung(this.lai, CHO.x, CHO.z - 3.3, 0);
    this.bom.position.set(BOM.x, world.height(BOM.x, BOM.z), BOM.z); this.bom.rotation.y = 1.2; this.group.add(this.bom);
    for (const [x, z] of [[-511, -131.5], [-499, -131.5], [-511, -126.5], [-499, -126.5]]) { const m = soloMesh('voi-tuoi'); m.position.set(x, world.height(x, z), z); this.voi.push(m); this.group.add(m); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(90 * 3), 3)); this.nuoc = { p: new T.Points(g, new T.PointsMaterial({ color: '#8fd8ff', size: 0.11, transparent: true, opacity: 0.9 })), v: new Float32Array(90 * 3), t: 0 }; this.nuoc.p.visible = false; this.nuoc.p.frustumCulled = false; this.group.add(this.nuoc.p);
  }
  private get v() { return this.w.state.rong.vuon; }
  private get t() { return this.w.state.rong.time; }
  hook() { return false; }
  hud() { return null; }
  things(): Thing[] {
    if (this.w.driving) return [];
    const p = this.w.d.player.pos, v = this.v, out: Thing[] = [];
    if (gan(CHO, p.x, p.z) < 5) out.push({ ...CHO, reach: 4, weight: 2, label: 'Bán nông sản ở Chợ Bến Thành', act: () => this.ban(true) });
    if (gan(TRAI, p.x, p.z) > 45) return out;
    out.push({ x: CAN.x, z: CAN.z - 1.4, reach: 3.4, weight: 2, label: 'Ghé vựa Dì Tư', act: () => this.vua() });
    if (!v.bom) out.push({ x: BOM.x, z: BOM.z, reach: 3, label: `Mua máy bơm (${BOM_GIA} xu)`, act: () => this.muaBom() });
    LUONG.forEach(([x, z], i) => {
      if (Math.hypot(p.x - x, p.z - z) > 3.6) return;
      const at = { x, z, reach: 3.4 };
      if (i >= v.mo) { if (i === v.mo) out.push({ ...at, label: `Vỡ thêm luống này (${moGia(v.mo)} xu)`, act: () => this.moLuong() }); return; }
      const q = v.o[i]; if (!q) return void out.push({ ...at, weight: 1.4, label: 'Gieo hạt', act: () => this.gieo(i) });
      const c = cayOf(q.c)!, k = lonOf(v, q, this.t);
      if (k >= 1) out.push({ ...at, weight: 1.5, label: `Thu hoạch ${c.name.toLowerCase()}`, act: () => this.gat(i) });
      else if (khatOf(v, q, this.t) || (!v.bom && this.t - q.at > q.am * 0.5)) out.push({ ...at, weight: 1.3, label: `Tưới ${c.name.toLowerCase()} (đã lớn ${Math.floor(k * 100)}%)`, act: () => this.tuoi(i) });
      else out.push({ ...at, weight: 0.9, label: `Xem luống ${c.name.toLowerCase()}`, act: () => this.w.d.ui.toast(`${c.name} lớn được ${Math.floor(k * 100)}%, còn khoảng ${clockText(conOf(v, q, this.t))} nữa.${v.bom ? '' : ' Đất còn ẩm, chưa cần tưới.'}`, 3) });
    });
    return out;
  }
  private het() { this.w.d.sound.bad(); this.w.d.ui.toast('Chưa đủ xu. Nhớ chừa tiền mua thịt gói bánh.'); }
  private moLuong() { if (this.w.send({ type: 'mo-luong' })) { this.w.d.sound.wood(); this.w.d.ui.toast('Đất tơi xốp rồi, gieo thôi!'); } else this.het(); }
  private muaBom() { if (this.w.send({ type: 'mua-bom' })) { this.w.d.sound.win(); this.w.d.ui.toast('Máy bơm chạy rồi! Từ nay cả ruộng tự có nước.', 4); } else this.het(); }
  private gieo(i: number) {
    const w = this.w, v = this.v, trong = v.o.slice(0, v.mo).map((q, k) => (q ? -1 : k)).filter((k) => k >= 0), cu = cayOf(this.giongCu)!, lam = (c: string, ks: number[]) => { let n = 0; for (const k of ks) if (w.send({ type: 'gieo', o: k, c })) n++; this.giongCu = c; w.closePicker(); if (!n) return this.het(); w.d.sound.kick(); w.d.ui.toast(n > 1 ? `Gieo ${cayOf(c)!.name.toLowerCase()} kín ${n} luống.` : `Đã gieo ${cayOf(c)!.name.toLowerCase()}.`); };
    w.picker('Gieo gì đây?', `Bạn có ${w.state.coins} xu. Giá hôm nay tính theo Chợ Bến Thành.`, [
      ...(trong.length > 1 ? [{ text: `Gieo ${cu.name.toLowerCase()} vào cả ${trong.length} luống trống`, note: 'Giống bạn vừa gieo lần trước', tag: `${cu.giong * trong.length} xu`, act: () => lam(cu.id, trong) }] : []),
      ...CAY.map((c) => { const k = heGia(w.state.rong.ngay.d, c.id); return { text: c.name, note: `Chín sau ${clockText(c.lon)} · một giỏ bán ${giaNong(w.state.rong.ngay.d, c.id, true)} xu${k > 1.25 ? ', đang được giá' : k < 0.85 ? ', đang rớt giá' : ''}`, tag: `${c.giong} xu`, act: () => lam(c.id, [i]) }; }),
    ]);
  }
  private tuoi(i: number) { if (!this.w.send({ type: 'tuoi', o: i })) return; this.w.d.sound.pour(); this.phun(LUONG[i][0], this.o[i].y + 1.2, LUONG[i][1]); }
  private gat(i: number) {
    const w = this.w, q = this.v.o[i]!, c = cayOf(q.c)!, vang = Math.random() < 0.08; if (!w.send({ type: 'gat', o: i, vang })) return;
    const n = this.v.kho[c.id]; w.d.sound.good(); if (vang) w.d.sound.win(); w.d.ui.toast(vang ? `Trúng mùa! Luống này được tới 3 giỏ ${c.name.toLowerCase()}.` : `Được 1 giỏ ${c.name.toLowerCase()}. Trong kho có ${n} giỏ.`, 3);
  }
  private phun(x: number, y: number, z: number) { const g = this.nuoc, a = g.p.geometry.getAttribute('position') as T.BufferAttribute; g.t = 1; g.p.visible = true; for (let i = 0; i < a.count; i++) { a.setXYZ(i, x + (Math.random() - 0.5) * 3, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 2.2); g.v[i * 3] = (Math.random() - 0.5) * 1.4; g.v[i * 3 + 1] = Math.random() * 1.2; g.v[i * 3 + 2] = (Math.random() - 0.5) * 1.4; } a.needsUpdate = true; }
  private vua() {
    const w = this.w, v = this.v;
    w.picker('Vựa Dì Tư', `"Con cứ trồng, dì cân hết!" Đã gặt ${v.gat} luống. Bạn có ${w.state.coins} xu.`, [
      { text: 'Bán cho Dì Tư', note: 'Gần ruộng, giá thấp hơn Chợ Bến Thành một chút', tag: 'Cân', act: () => this.ban(false) },
      ...(v.bom ? [] : [{ text: 'Máy bơm và cần tưới', note: 'Khỏi phải tưới tay, cây không bao giờ khát', tag: `${BOM_GIA} xu`, act: () => { this.muaBom(); this.vua(); } }]),
      ...(v.mo < LUONG.length ? [{ text: 'Vỡ thêm một luống', note: `Đang có ${v.mo} trên ${LUONG.length} luống`, tag: `${moGia(v.mo)} xu`, act: () => { this.moLuong(); this.vua(); } }] : []),
      { text: 'Xem giá chợ hôm nay', tag: 'Xem', act: () => this.bangGia() },
    ]);
  }
  private bangGia() { const d = this.w.state.rong.ngay.d; this.w.picker('Giá chợ hôm nay', 'Mỗi ngày trong game giá một khác. Giữ trong kho chờ được giá cũng hay.', CAY.map((c) => { const k = heGia(d, c.id); return { text: `${k > 1.12 ? '▲' : k < 0.95 ? '▼' : '■'} ${c.name}`, note: `Chợ Bến Thành trả ${giaNong(d, c.id, true)} xu, Dì Tư trả ${giaNong(d, c.id, false)} xu`, tag: `${Math.round(k * 100)}%`, off: true, act: () => {} }; })); }
  private ban(cho: boolean) {
    const w = this.w, v = this.v, d = w.state.rong.ngay.d, co = CAY.filter((c) => v.kho[c.id]);
    if (!co.length) return w.d.ui.toast('Kho chưa có giỏ nào. Ra ruộng gặt đã nha.', 3);
    const ds: Item[] = co.map((c) => ({ text: `${v.kho[c.id]} giỏ ${c.name.toLowerCase()}`, note: `${giaNong(d, c.id, cho)} xu một giỏ${heGia(d, c.id) > 1.25 ? ', đang được giá!' : heGia(d, c.id) < 0.85 ? ', đang rớt giá, để dành cũng được' : ''}`, tag: `+${v.kho[c.id] * giaNong(d, c.id, cho)} xu`, act: () => { if (w.send({ type: 'ban-nong', c: c.id, cho })) { w.d.sound.coin(); if (Object.keys(this.v.kho).length) this.ban(cho); else w.closePicker(); } } }));
    if (co.length > 1) ds.push({ text: 'Bán hết', tag: `+${co.reduce((s, c) => s + v.kho[c.id] * giaNong(d, c.id, cho), 0)} xu`, act: () => { for (const c of co) w.send({ type: 'ban-nong', c: c.id, cho }); w.d.sound.win(); w.closePicker(); } });
    w.picker(cho ? 'Sạp nông sản Chợ Bến Thành' : 'Cân cho Dì Tư', 'Giá đổi theo ngày trong game.', ds);
  }
  /** Bảng trong điện thoại. */
  xem() {
    const w = this.w, v = this.v, t = this.t, dem = (f: (q: LuongTrong) => boolean) => v.o.filter((q) => q && f(q)).length, chin = dem((q) => lonOf(v, q, t) >= 1), khat = dem((q) => khatOf(v, q, t)), trong = v.mo - v.o.filter(Boolean).length;
    w.picker('Nông trại Dì Tư', `${chin} luống chín, ${khat} luống khát nước, ${trong} luống trống.`, [
      { text: 'Chỉ đường tới nông trại', tag: 'Đi', act: () => { w.pinTo({ x: CAN.x, z: CAN.z - 3 }); w.closePicker(); } }, { text: 'Xem giá chợ hôm nay', tag: 'Xem', act: () => this.bangGia() },
      ...v.o.slice(0, v.mo).flatMap((q, i) => (q ? [{ text: `Luống ${i + 1}: ${cayOf(q.c)!.name}`, note: lonOf(v, q, t) >= 1 ? 'Chín rồi, về gặt thôi' : khatOf(v, q, t) ? 'Đang khát nước, ngừng lớn' : `Còn khoảng ${clockText(conOf(v, q, t))}`, tag: `${Math.floor(lonOf(v, q, t) * 100)}%`, off: true, act: () => {} }] : [])),
    ]);
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, v = this.v, t = this.t, d = gan(TRAI, p.x, p.z);
    // Báo một tiếng khi có luống vừa chín, dù đang ở xa.
    if ((this.bao -= dt) <= 0) {
      this.bao = 4; if (this.w.mua > 0.4 && d < 700) this.w.send({ type: 'tuoi', o: -1 });
      const moi = v.o.filter((q): q is LuongTrong => !!q && !this.daBao.has(q) && lonOf(v, q, t) >= 1);
      if (moi.length) { const dau = !this.daBao.size && t < 20; for (const q of moi) this.daBao.add(q); if (!dau && d > 45 && !this.w.busy && !this.w.vui.playing) this.w.d.ui.toast(`Ngoài ruộng: ${cayOf(moi[0].c)!.name.toLowerCase()} chín rồi!`, 3); }
    }
    this.lai.visible = gan(CHO, p.x, p.z) < 90; if (this.lai.visible) this.lai.pose(0, 0);
    const thay = d < 230; this.group.visible = thay || this.lai.visible; if (!this.group.visible) return;
    this.di.visible = d < 120; if (this.di.visible) { this.di.pose(0, 0); if (Math.sin(time * 0.5) > 0.5) this.di.wave(time); }
    this.bom.position.y = this.o[0].y + (v.bom ? Math.sin(time * 38) * 0.008 : 0); for (const m of this.voi) { m.visible = v.bom && thay; m.rotation.y = time * 2.4; }
    if (v.bom && d < 60 && this.nuoc.t <= 0) { const m = this.voi[Math.floor(time) % 4].position; this.phun(m.x, m.y + 1.4, m.z); }
    if (this.nuoc.t > 0) { const g = this.nuoc, a = g.p.geometry.getAttribute('position') as T.BufferAttribute; g.t -= dt; for (let i = 0; i < a.count; i++) { g.v[i * 3 + 1] -= 7 * dt; a.setXYZ(i, a.getX(i) + g.v[i * 3] * dt, a.getY(i) + g.v[i * 3 + 1] * dt, a.getZ(i) + g.v[i * 3 + 2] * dt); } a.needsUpdate = true; g.p.visible = g.t > 0; }
    if ((this.cho -= dt) > 0) return; this.cho = 0.25;
    this.o.forEach((o, i) => {
      const q = i < v.mo ? v.o[i] : null, k = q ? lonOf(v, q, t) : 0, ten = !q ? '' : k < 0.3 ? 'cay-mam' : `cay-${q.c}-${k < 1 ? 'lon' : 'chin'}`;
      o.nen.visible = i < v.mo; o.nen.scale.y = q && khatOf(v, q, t) ? 0.8 : 1;
      if (ten !== o.ten) { o.ten = ten; o.cay?.removeFromParent(); o.cay = ten ? soloMesh(ten) : null; if (o.cay) { o.cay.position.copy(o.nen.position); this.group.add(o.cay); } }
      if (o.cay) { const s = k < 0.3 ? 0.7 + k * 2 : k < 1 ? 0.55 + (k - 0.3) * 0.64 : 1; o.cay.scale.set(1, s, 1); o.cay.rotation.z = q && khatOf(v, q, t) ? 0.12 : 0; }
    });
  }
}
