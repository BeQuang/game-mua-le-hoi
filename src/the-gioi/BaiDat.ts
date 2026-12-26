import * as T from 'three';
import type { Box, Circle } from '../shared/Collision';
import { addPlatform, removePlatform, type Platform } from '../shared/san';
import { CAO_MAX, DAT, MAU_NHA, MAU_SON, MON_XAY, NHOM_XAY, XAY_MAX, giaXay, hopLe, mo, toaDo, vienMau, type Vien } from '../shared/xay';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh, soMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3(1, 1, 1);

/** Bãi Đất Trống: chế độ xây dựng. Dựng nhà từ mảnh ghép, bày đồ đạc, trồng cây; bạn bè trong phòng ghé xem được. */
export class BaiDat implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Bãi Đất Trống', note: 'Tự tay dựng nhà, trồng cây, bày đồ chơi rồi mời bạn bè ghé xem', x: DAT.bang.x, z: DAT.bang.z - 2.5 }];
  /** Đang cầm món nào, màu, hướng, nâng cao thêm. */
  tay: { m: number; c: number; r: number; y: number; nhom: number } | null = null;
  /** Đang xem đất của bạn nào, trống là đất của mình. */
  khach = ''; private maKhach = '';
  /** Đất của bạn bè trong phòng, do phần chơi chung điền vào. */
  banBe: () => { id: string; ten: string; dat: string }[] = () => [];
  private ve = ''; private meshes: T.Object3D[] = []; private hop: (Box | Circle)[] = []; private san: Platform[] = []; private ds: Vien[] = [];
  private bong: T.Mesh | null = null; private bongKey = ''; private vach: T.Mesh; private chon: T.Mesh; private o = document.createElement('div'); private oKey = ''; private at: Vien | null = null; private trung = -1; private nhun = 0; private bat = 0; private phaoCho = 0;
  private bac = new Person({ outfit: 'ba-ba', top: '#5a7a4a', bottom: '#1e1b22', hat: 'non', beard: true, scarf: 'ran' });
  constructor(private w: TheGioi) {
    this.bac.position.set(DAT.bang.x + 2.2, w.d.world.height(DAT.bang.x + 2.2, DAT.bang.z), DAT.bang.z); this.bac.rotation.y = Math.PI; this.group.add(this.bac);
    this.vach = new T.Mesh(new T.RingGeometry(DAT.r - 0.25, DAT.r, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.7, depthWrite: false })); this.vach.position.set(DAT.x, DAT.y + 0.12, DAT.z);
    this.chon = new T.Mesh(new T.RingGeometry(0.9, 1.05, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.95, depthTest: false })); this.chon.renderOrder = 6; this.group.add(this.vach, this.chon); this.vach.visible = this.chon.visible = false;
    this.o.className = 'xaybang'; this.o.hidden = true; document.body.append(this.o);
  }
  get busy() { return !!this.tay; }
  private get ma() { return this.khach ? this.maKhach : this.w.state.rong.dat; }

  things(): Thing[] {
    const w = this.w, p = w.d.player.pos; if (this.tay || w.driving || Math.hypot(p.x - DAT.x, p.z - DAT.z) > DAT.r + 8) return [];
    const o: Thing[] = [{ x: DAT.bang.x, z: DAT.bang.z, reach: 3.4, weight: 2, label: 'Bãi Đất Trống', act: () => this.menu() }];
    for (const v of this.ds) { if (MON_XAY[v.m].id !== 'phao') continue; const [x, , z] = toaDo(v); o.push({ x, z, reach: 2.4, weight: 1.2, label: 'Bắn pháo bông', act: () => { if (this.phaoCho > 0) return w.d.ui.toast('Pháo đang nạp, chờ chút xíu.', 1.5); this.phaoCho = 3; w.celebrate(); w.d.sound.boom(); } }); }
    return o;
  }
  private menu() {
    const w = this.w, ds = mo(w.state.rong.dat), ban = this.banBe().filter((q) => q.dat);
    w.picker('Bãi Đất Trống', `"Đất này để không, con muốn dựng gì thì dựng!" Đã dùng ${ds.length}/${XAY_MAX} món, bạn có ${w.state.coins} xu. Dỡ món nào lấy lại đủ xu món đó.`, [
      { text: 'Bắt đầu xây', note: 'Đi tới đâu đặt món tới đó', tag: 'Xây', act: () => { w.closePicker(); this.vao(); } },
      ...MAU_NHA.map((q) => { const v = vienMau(q.id, 63, 63)!; return { text: `Mẫu: ${q.ten}`, note: q.note, tag: `${giaXay(v)} xu`, act: () => this.dungMau(q.id) }; }),
      ...ban.map((f) => ({ text: `Ghé đất của ${f.ten}`, note: `${mo(f.dat).length} món`, tag: this.khach === f.id ? 'Đang xem' : 'Xem', act: () => { this.khach = f.id; this.maKhach = f.dat; w.closePicker(); w.d.ui.toast(`Đây là khu đất của ${f.ten}.`, 3); } })),
      ...(this.khach ? [{ text: 'Về lại đất của mình', tag: 'Về', act: () => { this.khach = ''; w.closePicker(); } }] : []),
      ...(ds.length ? [{ text: 'Dỡ hết làm lại', note: `Lấy lại ${giaXay(ds)} xu`, tag: 'Dỡ', act: () => w.picker('Dỡ hết mọi thứ trên bãi?', 'Không lấy lại được cách bày cũ, chỉ lấy lại xu.', [{ text: 'Khoan, để yên đó', tag: 'Giữ', act: () => this.menu() }, { text: 'Dỡ hết', note: `Lấy lại ${giaXay(ds)} xu`, tag: 'Dỡ', act: () => { w.closePicker(); w.send({ type: 'don-dat' }); w.d.sound.wood(); } }]) }] : []),
    ]);
  }
  /** Dựng cả mẫu: thử vài chỗ quanh tâm bãi, lấy chỗ đầu tiên còn trống. */
  private dungMau(id: string) {
    const w = this.w, cu = mo(w.state.rong.dat); this.khach = '';
    const cho = [[63, 63], [63, 87], [39, 63], [87, 63], [63, 39], [42, 84], [84, 84], [42, 42], [84, 42]].map(([x, z]) => ({ v: vienMau(id, x, z), x, z })).filter((q) => q.v && !cu.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < 17));
    if (!cho.length) return w.d.ui.toast('Bãi chật quá, dỡ bớt vài món rồi dựng mẫu nhé.', 3); if (!w.send({ type: 'xay', ds: cho[0].v! })) return w.d.ui.toast(cu.length + cho[0].v!.length > XAY_MAX ? 'Quá số món cho phép rồi.' : 'Chưa đủ xu cho mẫu này.', 3);
    w.closePicker(); w.d.sound.win(); w.d.ui.toast('Dựng xong! Vào bãi coi thử đi.', 3);
  }
  vao() { const w = this.w; if (w.busyNow) return; this.khach = ''; w.vui.sung.toggle(false); this.tay = { m: 0, c: 0, r: 0, y: 0, nhom: 0 }; this.bat = 0.3; w.warp(DAT.x, DAT.z - DAT.r + 5, 0); this.vach.visible = true; this.o.hidden = false; this.oKey = ''; w.d.sound.good(); w.d.ui.toast('Đi lại bình thường, món đang cầm hiện ngay trước mặt. E đặt, R xoay, F dỡ món đang khoanh đỏ.', 7); }
  ra() { this.tay = null; this.vach.visible = this.chon.visible = false; this.o.hidden = true; if (this.bong) this.bong.visible = false; this.w.d.sound.good(); }
  hook() { if (!this.tay) return false; this.dat(); return true; }
  hud() { return null; }

  private monTrong(nhom: number) { return MON_XAY.map((q, i) => ({ q, i })).filter((k) => k.q.nhom === NHOM_XAY[nhom].id); }
  private doiNhom(n: number) { const t = this.tay!; t.nhom = n; t.m = this.monTrong(n)[0].i; t.y = 0; this.w.d.sound.coin(); }
  private doiMon(d: number) { const t = this.tay!, l = this.monTrong(t.nhom), k = l.findIndex((q) => q.i === t.m); t.m = l[(k + d + l.length) % l.length].i; this.w.d.sound.tickTock(); }
  private dat() {
    const w = this.w, v = this.at; if (!v || this.bat > 0) return; if (!hopLe(v)) return w.d.ui.toast('Ra khỏi vạch vàng rồi, lùi vô một chút.', 2);
    if (w.send({ type: 'xay', ds: [v] })) { w.d.sound.wood(); return; } w.d.sound.bad(); w.d.ui.toast(this.ds.length >= XAY_MAX ? `Bãi chứa tối đa ${XAY_MAX} món.` : w.state.coins < MON_XAY[v.m].gia ? 'Chưa đủ xu. Nhớ chừa tiền mua thịt gói bánh.' : 'Chỗ này có món y hệt rồi.', 2.5);
  }
  private pha() { if (this.trung < 0) return this.w.d.ui.toast('Đứng gần món muốn dỡ, thấy vòng đỏ rồi bấm F.', 2); if (this.w.send({ type: 'pha', i: this.trung })) { this.w.d.sound.box(3); } }

  /** Dựng lại hình và vật cản mỗi khi danh sách đổi. */
  private bay() {
    if (this.ma === this.ve) return; this.ve = this.ma; this.ds = mo(this.ma); const { collision } = this.w.d.world, tint = (v: Vien) => MAU_SON[v.c];
    for (const m of this.meshes) { m.removeFromParent(); (m as T.InstancedMesh).dispose?.(); } for (const h of this.hop) collision.remove(h); for (const p of this.san) removePlatform(p); this.meshes = []; this.hop = []; this.san = [];
    const nhom = new Map<string, Vien[]>(); for (const v of this.ds) { const k = MON_XAY[v.m].model; nhom.set(k, [...(nhom.get(k) ?? []), v]); }
    for (const [model, l] of nhom) { const m = soMesh(model, l.length, (i) => tint(l[i])); m.castShadow = true; l.forEach((v, i) => { const [x, y, z, ry] = toaDo(v); m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, ry), S)); }); this.meshes.push(m); this.group.add(m); }
    for (const v of this.ds) {
      const q = MON_XAY[v.m], [x, y, z, ry] = toaDo(v), c = Math.cos(ry), s = Math.sin(ry);
      for (const [dx, w, d, h, chan] of q.hop ?? []) this.hop.push(collision.addBox(x + dx * c, z - dx * s, w, d, ry, y + chan + h - 0.25, d < 0.5, y + chan - 1.2));
      if (q.tron) this.hop.push(collision.addCircle(x, z, q.tron[0], y + q.tron[1], y - 1.2));
      if (q.san) { const p: Platform = { x, z, w: q.san[0], d: q.san[1], ry, y: y + q.san[2], rise: q.san[3] }; addPlatform(p); this.san.push(p); }
    }
  }
  private veBang() {
    const t = this.tay!, key = [t.m, t.c, t.r, t.y, t.nhom, this.ds.length, this.w.state.coins].join(); if (key === this.oKey) return; this.oKey = key; const e = this.o, q = MON_XAY[t.m]; e.textContent = '';
    const nut = (cha: HTMLElement, chu: string, chon: boolean, act: () => void, mau?: string) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = chu; if (chon) b.className = 'chon'; if (mau) { b.style.background = mau; b.setAttribute('aria-label', `Màu ${chu}`); b.textContent = ''; } b.onclick = () => { act(); b.blur(); }; cha.append(b); };
    const hang = (cls: string) => { const d = document.createElement('div'); d.className = cls; e.append(d); return d; };
    const a = hang('xb-nhom'); NHOM_XAY.forEach((n, i) => nut(a, `${i + 1} ${n.ten}`, i === t.nhom, () => this.doiNhom(i)));
    const b = hang('xb-mon'); this.monTrong(t.nhom).forEach((k) => nut(b, `${k.q.ten} · ${k.q.gia}`, k.i === t.m, () => { t.m = k.i; }));
    const c = hang('xb-mau'); MAU_SON.forEach((m, i) => nut(c, String(i + 1), i === t.c, () => { t.c = i; }, m));
    const d = hang('xb-chu'); d.textContent = `${q.ten}: ${q.gia} xu · cao ${(this.at?.y ?? 0) / 2} m · ${this.ds.length}/${XAY_MAX} món · có ${this.w.state.coins} xu\nE đặt · R xoay · Q C đổi món · G đổi màu · Z V hạ nâng · F dỡ · X xong`;
  }
  update(dt: number, time: number, _night: number) {
    const w = this.w, { player, input, view } = w.d, p = player.pos, xa = Math.hypot(p.x - DAT.x, p.z - DAT.z), t = this.tay; this.phaoCho -= dt; this.nhun -= dt; this.bat -= dt;
    if (this.khach) { const f = this.banBe().find((q) => q.id === this.khach); if (f) this.maKhach = f.dat; else this.khach = ''; }
    this.group.visible = xa < 260; if (xa < 300 || this.ds.length) this.bay(); if (xa > 260 && !t) return;
    if (xa < 40) this.bac.wave(time);
    // Nệm nhún: đáp xuống là bật lên.
    if (xa < DAT.r + 2 && this.nhun <= 0 && player.body.grounded && !w.driving) for (const v of this.ds) if (MON_XAY[v.m].id === 'nem') { const [x, y, z] = toaDo(v); if (Math.hypot(p.x - x, p.z - z) < 1 && Math.abs(p.y - y - 0.46) < 0.25) { player.body.vy = 12.5; player.body.grounded = false; player.body.y += 0.08; this.nhun = 0.25; w.d.sound.kick(); break; } }
    if (!t) return; if (w.driving || xa > DAT.r + 14) return this.ra();
    if (!w.busy) {
      if (input.hit('KeyX')) return this.ra(); const q = MON_XAY[t.m]; if (input.hit('KeyR')) t.r = (t.r + (q.xoay ?? 1)) % 8; if (input.hit('KeyC')) this.doiMon(1); if (input.hit('KeyQ')) this.doiMon(-1); if (input.hit('KeyG')) t.c = (t.c + 1) % MAU_SON.length;
      if (input.hit('KeyV')) t.y = Math.min(CAO_MAX, t.y + (q.luoi === 3 ? 6 : 1)); if (input.hit('KeyZ')) t.y = Math.max(-CAO_MAX, t.y - (q.luoi === 3 ? 6 : 1)); for (let i = 0; i < NHOM_XAY.length; i++) if (input.hit(`Digit${i + 1}`)) this.doiNhom(i); if (input.hit('KeyF')) this.pha();
    }
    const q = MON_XAY[t.m], luoi = q.luoi ?? 1, h = view.yaw + Math.PI, d = 2.2 + (q.co ?? 0.7), tron = (n: number) => Math.round(((n * 2) / luoi)) * luoi + 63, san = Math.max(0, Math.round((p.y - DAT.y) * 2 - 0.4)), nen = luoi === 3 ? Math.round(san / 6) * 6 : san;
    if (q.xoay === 2) t.r -= t.r % 2; const v: Vien = { m: t.m, x: tron(p.x + Math.sin(h) * d - DAT.x), z: tron(p.z + Math.cos(h) * d - DAT.z), y: Math.max(0, Math.min(CAO_MAX, nen + t.y)), r: t.r, c: t.c }; this.at = v;
    if (this.bongKey !== q.model + t.c) { this.bongKey = q.model + t.c; this.bong?.removeFromParent(); const m = soloMesh(q.model, MAU_SON[t.c]), g = m.material as T.MeshLambertMaterial, k = g.clone(); k.onBeforeCompile = g.onBeforeCompile; k.transparent = true; k.opacity = 0.62; m.material = k; m.castShadow = false; this.bong = m; this.group.add(m); }
    const [x, y, z, ry] = toaDo(v), b = this.bong!; b.visible = true; b.position.set(x, y + 0.02, z); b.rotation.y = ry; b.scale.setScalar(1 + Math.sin(time * 5) * 0.006);
    let gan = 2.6; this.trung = -1; this.ds.forEach((k, i) => { const [kx, ky, kz] = toaDo(k), e = Math.hypot(kx - x, kz - z) + Math.abs(ky - y) * 0.9; if (e < gan) { gan = e; this.trung = i; } }); this.chon.visible = this.trung >= 0; if (this.trung >= 0) { const [kx, ky, kz] = toaDo(this.ds[this.trung]); this.chon.position.set(kx, ky + 0.25, kz); }
    this.veBang();
  }
}
