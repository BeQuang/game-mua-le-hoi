import * as T from 'three';
import { KL } from '../data/khung-long';
import { bigHeight } from '../shared/dia-hinh';
import { buocChay, choSafari, diemChay, diemHo, HO, HOA_THACH, mach, moiChay, moiHo, quet, type Chay, type Ho } from '../shared/khung-long';
import type { Thing } from '../village/Village';
import { soloMesh, soMesh } from '../world/DaiLuc';
import { Xe } from '../world/XeCo';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), M = new T.Matrix4(), HONG = 3.1, MAU_CON = ['#7fc6a0', '#f2a65a', '#9a8fe0', '#e88aa8', '#6fb8d9'], KEP = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Bạo chúa: thân lắc quanh hông, hai chân guồng, hàm há ngậm. Gốc nhóm ở mặt đất. */
class BaoChua {
  readonly root = new T.Group(); private than = new T.Group(); private ham = soloMesh('kl-bc-ham'); private chan = [soloMesh('kl-bc-chan'), soloMesh('kl-bc-chan')]; pha = 0; ha = 0;
  constructor() { this.ham.position.set(0, 1.55, 2.75); this.than.add(soloMesh('kl-bc-than'), this.ham); this.root.add(this.than, ...this.chan); this.root.rotation.order = 'YXZ'; }
  /** `v` là tốc độ chạy; `ha` từ 0 tới 1 là miệng há. */
  dat(x: number, y: number, z: number, ry: number, v: number, dt: number, time: number) {
    this.pha += v * dt * 0.62; const k = Math.min(1, v / 4), s = Math.sin(this.pha), nhun = Math.abs(Math.cos(this.pha)) * 0.16 * k; this.root.position.set(x, y, z); this.root.rotation.y = ry;
    this.than.position.y = HONG + nhun + Math.sin(time * 1.4) * 0.03; this.than.rotation.set(0.1 * k + Math.sin(this.pha * 2) * 0.03 * k - this.ha * 0.16, Math.sin(time * 0.8) * 0.06 * (1 - k), s * 0.05 * k); this.ham.rotation.x = this.ha * 0.62;
    this.chan.forEach((c, i) => { const q = this.pha + i * Math.PI; c.position.set(i ? -0.72 : 0.72, HONG + nhun + Math.max(0, Math.cos(q)) * 0.22 * k, 0); c.rotation.x = -Math.sin(q) * 0.62 * k; });
  }
}
/** Thung Lũng Khủng Long: bạo chúa trong chuồng, cổ dài, ba sừng cưỡi được, thằn lằn bay, hố khai quật và safari chạy trốn. */
export class KhungLong implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Khai quật hoá thạch', note: 'Hai mươi bốn nhát chổi, tìm đủ bốn bộ xương giấu trong hố', x: KL.ho.x, z: KL.ho.z + 5.4, game: 'khai-quat' },
    { name: 'Safari chạy trốn Bạo Chúa', note: 'Né gỗ đá, ném thịt câu giờ, chạy hơn một vòng thung lũng', x: KL.safari.x, z: KL.safari.z, game: 'safari' },
  ];
  /** Đoàn safari với bạn bè: số cuộc, số xe của mình. */
  chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number }[] = () => []; private doan: { xe: Xe; s: number }[] = [];
  ho: Ho | null = null; chay: Chay | null = null; o = 24;
  private y = bigHeight(KL.ho.x, KL.ho.z); private het = 0; private dem = 0; private quit = -9; private gam = 6; private may = new T.Vector3(); private nhin = new T.Vector3(); private nha = 0;
  private rex = new BaoChua(); private xR = { a: 0, x: KL.chuong.x + 12, z: KL.chuong.z, ry: 0, lech: 0, an: 0 };
  private co: { g: T.Group; co: T.Mesh; i: number }[] = []; private bay: { g: T.Group; canh: T.Mesh[] }[] = []; private con: { m: T.Mesh; x: number; z: number; ry: number; toi: [number, number]; cho: number; nhay: number }[] = []; private dan: Xe[] = []; private jeep: Xe | null = null;
  private dat = soMesh('kl-o-dat', HO * HO); private manh = new T.Group(); private tro: T.Mesh; private so: T.MeshBasicMaterial[]; private vat = new T.Group(); private vatM = new Map<number, T.Object3D>(); private mieng = soloMesh('kl-thit');
  constructor(private w: TheGioi) {
    const { world } = w.d, bien = bangDen('THUNG LŨNG KHỦNG LONG', '#ff9a2e', 8.9, 1.5), g = new T.Group(); g.position.set(KL.cong.x, bigHeight(KL.cong.x, KL.cong.z), KL.cong.z); g.rotation.y = KL.cong.ry; bien.position.set(0, 8.15, 0.2); g.add(bien); const sau = bien.clone(); sau.position.z = -0.2; sau.rotation.y = Math.PI; g.add(sau); this.group.add(g, this.rex.root);
    for (const [i, [x, z, ry, s]] of ([[KL.coDai.x - 5, KL.coDai.z - 5, 0.7, 1], [KL.coDai.x + 7, KL.coDai.z + 6, 2.4, 0.86], [KL.coDai.x - 5, KL.coDai.z + 10, 1.7, 0.42]] as const).entries()) { const q = new T.Group(), co = soloMesh('kl-cd-co'); co.position.set(0, 4.2, 1.75); co.rotation.order = 'YXZ'; q.add(soloMesh('kl-cd-than'), co); q.position.set(x, bigHeight(x, z), z); q.rotation.y = ry; q.scale.setScalar(s); this.co.push({ g: q, co, i }); this.group.add(q); world.collision.addCircle(x, z, 1.9 * s, q.position.y + 5); }
    for (let i = 0; i < 5; i++) { const q = new T.Group(), a = soloMesh('kl-bay-canh'), b = soloMesh('kl-bay-canh'); a.position.x = 0.14; b.position.x = -0.14; b.scale.x = -1; q.rotation.order = 'YXZ'; q.scale.setScalar(1.5 + (i % 3) * 0.35); q.add(soloMesh('kl-bay-than'), a, b); this.bay.push({ g: q, canh: [a, b] }); this.group.add(q); }
    for (let i = 0; i < 5; i++) { const m = soloMesh('kl-con', MAU_CON[i]), x = KL.o.x + Math.sin(i * 1.3) * 3, z = KL.o.z + Math.cos(i * 1.3) * 3; m.scale.setScalar(0.85 + i * 0.09); this.con.push({ m, x, z, ry: i, toi: [x, z], cho: i, nhay: 0 }); this.group.add(m); }
    for (let i = 0; i < 3; i++) { const x = new Xe('ba-sung', KL.dan.x + 12, KL.dan.z, 0, world); this.dan.push(x); this.group.add(x.root); }
    this.dat.frustumCulled = false; this.tro = new T.Mesh(new T.TorusGeometry(0.56, 0.05, 6, 4).rotateZ(Math.PI / 4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff27a' })); this.tro.visible = this.mieng.visible = false; this.group.add(this.dat, this.manh, this.tro, this.vat, this.mieng);
    this.so = Array.from({ length: 9 }, (_, i) => { const c = document.createElement('canvas'), q = c.getContext('2d')!; c.width = c.height = 64; q.font = '900 46px "Be Vietnam Pro", system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = i ? ['', '#fff3d9', '#ffd27a', '#ff9a4a', '#ff5a3a'][Math.min(4, i)] : '#8f7350'; q.fillText(i ? String(i) : '·', 32, 35); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }); }); this.xepHo();
  }
  get busy() { return !!(this.ho || this.chay); }
  things(): Thing[] {
    const w = this.w, p = w.d.player.pos, r: Thing[] = []; if (this.busy || w.driving || Math.hypot(p.x - KL.x, p.z - KL.z) > KL.r) return r; const them = (x: number, z: number, reach: number, label: string, act: () => void) => { if (Math.hypot(p.x - x, p.z - z) < reach) r.push({ x, z, reach, weight: 1.5, label, act }); };
    them(KL.ho.x, KL.ho.z, 6.6, 'Khai quật hoá thạch', () => this.vaoHo()); them(KL.safari.x, KL.safari.z, 4.2, 'Lên xe safari', () => this.vaoChay()); them(KL.chuong.x, KL.chuong.z + KL.chuong.r + 1.6, 4, 'Ném thịt cho Bạo Chúa', () => { if (this.xR.an <= 0) { this.xR.an = 7; w.d.sound.wood(); } });
    const c = this.con.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2); if (c) r.push({ x: c.x, z: c.z, reach: 2, weight: 1, label: 'Vuốt ve khủng long con', act: () => { c.nhay = 1.4; w.d.sound.cluck(); w.shout(['Gru gru!', 'Chíp!', 'Ngoao ngoao!', 'Rột rột... đói!'][Math.floor(Math.random() * 4)], V.set(c.x, bigHeight(c.x, c.z) + 1.5, c.z)); } }); return r;
  }
  hud() {
    const h = this.ho, c = this.chay; if (h) return h.xong ? 'Xong rồi, coi thành quả nào!' : `WASD chọn ô, Space quét · còn ${h.con} nhát · ${h.du.filter(Boolean).length}/4 bộ xương`;
    if (c) return this.dem > 0 ? this.chung ? `Chờ đoàn xe · ${Math.ceil(this.dem)}` : `Nổ máy... ${Math.ceil(this.dem)}` : c.xong ? (c.xong > 0 ? 'Thoát rồi!' : 'Hết xe để chạy!') : `A D né · Space ném thịt (${c.thit}) · Bạo Chúa cách ${Math.max(0, Math.round(c.gap))} m · xe còn ${'♥'.repeat(c.mang)} · ${Math.min(99, Math.round((c.s / c.dai) * 100))}%`; return null;
  }
  hook() {
    if (!this.busy) return false; const { ui } = this.w.d, t = performance.now() / 1000; if (this.het) return true; if (t - this.quit < 2) { this.dong(); ui.toast('Thôi để lần sau nha!'); } else { this.quit = t; ui.toast('Bấm E lần nữa để nghỉ chơi.', 2); } return true;
  }
  private mo(film: (c: T.PerspectiveCamera) => void) { const { player, view, input } = this.w.d; if (this.w.busyNow) { this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); return false; } this.w.vui.sung.toggle(false); player.busy = true; input.free = false; this.het = 0; this.quit = -9; this.may.copy(view.camera.position); this.nhin.copy(player.pos).y += 1.2; view.film = film; return true; }
  private dong() { const { player, view } = this.w.d, la = !!this.chay; this.ho = this.chay = null; this.chung = null; for (const d of this.doan) d.xe.root.visible = false; view.film = null; player.busy = false; player.mount = null; player.gesture = null; this.tro.visible = this.mieng.visible = false; this.jeep?.root.removeFromParent(); for (const m of this.vatM.values()) m.removeFromParent(); this.vatM.clear(); if (la) this.w.warp(KL.safari.x - 4, KL.safari.z + 3, -1.2); else this.w.warp(KL.ho.x, KL.ho.z + 5.6, Math.PI); if (!la) this.xepHo(); this.xR.x = KL.chuong.x; this.xR.z = KL.chuong.z; }
  private thuong(id: string, score: number, ten: string, dep: boolean) { const w = this.w, cu = w.state.rong.games[id] ?? 0, xu = w.state.coins; if (score) w.send({ type: 'tro-choi', id, score }); if (dep) { w.celebrate(); w.d.sound.win(); } else w.d.sound.bad(); w.reward(ten, w.state.coins - xu, score > cu ? `${score} điểm, kỷ lục mới!` : `${score} điểm, kỷ lục ${cu}`); }
  private quay(c: T.PerspectiveCamera, a: T.Vector3Like, b: T.Vector3Like, k: number, fov = 52) { this.may.lerp(V.copy(a as T.Vector3), k); this.nhin.lerp(V.copy(b as T.Vector3), k * 1.3); c.position.copy(this.may); c.lookAt(this.nhin); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }

  // ===== KHAI QUẬT =====
  private cho(o: number): [number, number] { return [KL.ho.x + (o % HO) - 3, KL.ho.z + Math.floor(o / HO) - 3]; }
  private xepHo() {
    const h = this.ho; this.manh.clear();
    for (let o = 0; o < HO * HO; o++) {
      const [x, z] = this.cho(o), dao = h?.dao[o]; this.dat.setMatrixAt(o, dao ? M.makeScale(0, 0, 0) : M.makeTranslation(x, this.y + 0.4, z)); if (!h || !dao) continue; const i = h.an[o];
      if (i < 0) { const s = new T.Mesh(SO, this.so[mach(h, o)]); s.position.set(x, this.y + 0.1, z); this.manh.add(s); }
      else { const t = HOA_THACH[i], m = soloMesh(t.model); m.position.set(x, this.y + 0.08, z); m.rotation.y = h.ngang[i] ? Math.PI / 2 : 0; if (h.du[i]) m.position.y += 0.22; this.manh.add(m); }
    }
    this.dat.instanceMatrix.needsUpdate = true;
  }
  vaoHo() { if (!this.mo((c) => this.quay(c, { x: KL.ho.x, y: this.y + 9.2, z: KL.ho.z + 6.2 }, { x: KL.ho.x, y: this.y, z: KL.ho.z + 0.4 }, 0.09))) return; this.ho = moiHo(Math.random); this.o = 24; this.tro.visible = true; this.xepHo(); this.w.d.ui.toast('Con số trên ô trống là số mảnh xương nằm sát quanh nó. Bốn bộ dài 4, 3, 2 và 2 ô, xếp thẳng hàng.', 6); }
  /** Quét ô đang trỏ. */
  quet() {
    const h = this.ho!, k = quet(h, this.o), { sound } = this.w.d; if (k === 'cu') return sound.wood(); const [x, z] = this.cho(this.o); this.xepHo(); if (k === 'dat') sound.kick(); else if (k === 'manh') { sound.coin(); this.w.shout('Có xương!', V.set(x, this.y + 1.3, z)); } else { sound.good(); this.w.shout(`Trọn bộ: ${HOA_THACH[h.an[this.o]].ten}!`, V.set(x, this.y + 1.5, z)); }
    if (h.xong) { this.het = 0.01; if (!h.du.every(Boolean)) { h.an.forEach((a, o) => { if (a >= 0 && !h.dao[o]) { const [q, r] = this.cho(o), m = soloMesh(HOA_THACH[a].model); m.position.set(q, this.y + 0.42, r); m.rotation.y = h.ngang[a] ? Math.PI / 2 : 0; m.scale.setScalar(0.8); this.manh.add(m); } }); } }
  }
  private chayHo(dt: number, time: number) {
    const h = this.ho!, { input, player } = this.w.d; if (input.hit('KeyX')) return this.dong();
    if (h.xong) { if ((this.het += dt) > 2.6) { const s = diemHo(h), n = h.du.filter(Boolean).length; this.dong(); this.thuong('khai-quat', s, n === 4 ? `Đủ bốn bộ xương, dư ${h.con} nhát!` : `Tìm được ${n} bộ xương`, n >= 3); return; } }
    else { const b = (a: string, c: string) => { const p = input.hit(a), q = input.hit(c); return p || q; }, x = this.o % HO, y = Math.floor(this.o / HO), nx = KEP(x + +b('KeyD', 'ArrowRight') - +b('KeyA', 'ArrowLeft'), 0, HO - 1), ny = KEP(y + +b('KeyS', 'ArrowDown') - +b('KeyW', 'ArrowUp'), 0, HO - 1); if (nx !== x || ny !== y) { this.o = ny * HO + nx; this.w.d.sound.tickTock(); } if (input.hit('Space') || input.clicked) this.quet(); }
    const [x, z] = this.cho(this.o); this.tro.position.set(x, this.y + (h.dao[this.o] ? 0.16 : 0.52) + Math.sin(time * 5) * 0.03, z); const px = KL.ho.x + (x - KL.ho.x) * 0.8; player.hold(px, this.y, KL.ho.z + 4.5, Math.PI, false, (q) => q.pose(0, 0));
  }

  // ===== SAFARI =====
  vaoChay(rnd: () => number = Math.random) {
    const { player, world, sound } = this.w.d; if (!this.mo((c) => { const q = this.chay; if (!q) return; const lui = this.dem > 0 ? 13 : 14 + Math.max(0, 6 - q.gap) * 0.5, a = choSafari(q.s - lui, q.lech * 0.5 + 3), b = choSafari(q.s + 9, q.lech * 0.4), y = world.floor(b.x, b.z), rung = q.va && q.bom > 1 ? Math.sin(performance.now() * 0.06) * 0.25 : 0; this.quay(c, { x: a.x, y: y + 10.4 + rung, z: a.z }, { x: b.x, y: y + 0.6, z: b.z }, this.dem > 1.8 ? 0.06 : 0.14, 60); })) return;
    this.chay = moiChay(rnd); this.dem = 3; const p = choSafari(0); this.jeep ??= new Xe('xe-jeep', p.x, p.z, p.ry, world, '#7a8a4a'); this.jeep.solid(false); this.group.add(this.jeep.root); player.mount = this.jeep; this.xR.lech = 0; this.keu(); sound.horn(); this.w.d.ui.toast('Bạo Chúa xổng chuồng! A D né gỗ đá, nhặt thịt rồi bấm Space ném cho nó nhai.', 5);
  }
  vaoChung(n: number, lan: number, qua: number) { let g = (n * 7919) % 2147483647 || 7; this.vaoChay(() => ((g = (g * 16807) % 2147483647) / 2147483647)); if (!this.chay) return; this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.chay.lech = [0, -2, 2][lan]; this.dem = Math.max(0.5, 10 - qua); }
  goi(): unknown[] | null { const c = this.chung, k = this.chay, r = (x: number) => Math.round(x * 100) / 100; return c && k ? ['sf', c.n, c.lan, r(k.lech), r(this.dem > 0 ? 0 : k.s), k.xong > 0 ? r(k.t) : k.xong < 0 ? 9000 : 0, []] : null; }
  private keu() { const { sound } = this.w.d; sound.gam(); this.gam = 8; this.nha = 1.5; }
  private chayTron(dt: number, time: number) {
    const c = this.chay!, { input, world, sound, ui } = this.w.d; if (input.hit('KeyX')) return this.dong(); const ban = this.chung ? this.banBe(this.chung.n) : [], j = this.jeep!, b = j.body, cu = c.lech;
    if (this.dem > 0) this.dem -= dt; else if (!c.xong) {
      const k = buocChay(c, +input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft'), input.hit('Space') || input.clicked, dt), dau = V.set(b.x, b.y + 3, b.z).clone();
      if (k === 'go' || k === 'da') { sound.boom(); this.w.shout('Rầm!', dau); } else if (k === 'thit') { sound.coin(); this.w.shout('+1 thịt', dau); } else if (k === 'gio') { sound.good(); this.w.shout('Vọt lẹ!', dau); } else if (k === 'nem') { sound.squirt(); this.w.shout('Ăn đi nè!', dau); } else if (k === 'ngoam') { sound.bad(); sound.boom(); this.keu(); ui.toast(c.mang === 2 ? 'Nó ngoạm mất cái bánh dự phòng rồi!' : 'Nó ngoạm mất cái cản sau rồi!', 2.4); } else if (k === 'dich') { sound.whistle(); this.het = 0.01; } else if (k === 'thua') { sound.bad(); this.keu(); this.het = 0.01; ui.toast('Nó tha luôn chiếc xe về làm đồ chơi!', 3); }
    } else { this.het += dt; if (c.xong > 0) { c.s += c.v * dt; c.gap += 9 * dt; } else c.v *= 1 - dt * 3; if (this.het > 2.4) { const s = diemChay(c), thang = c.xong > 0, m = c.mang, hang = 1 + ban.filter((f) => f.c > 0 && f.c < c.t).length, dong = ban.length + 1; this.dong(); this.thuong('safari', s, thang ? dong > 1 ? `Thoát Bạo Chúa, về thứ ${hang}/${dong}!` : `Thoát Bạo Chúa, xe còn ${m} mạng!` : 'Bị Bạo Chúa bắt kịp', thang); return; } }
    // Đoàn xe của bạn bè: ai chạy cuối thì Bạo Chúa rượt người đó, người chạy trước được thở một chút.
    ban.forEach((f, i) => { const d = (this.doan[i] ??= (() => { const xe = new Xe('xe-jeep', b.x, b.z, 0, world, ['#c98f4e', '#4f6f8a'][i]); xe.solid(false); this.group.add(xe.root); return { xe, s: 0 }; })()); d.s = Math.abs(f.b - d.s) > 25 ? f.b : d.s + (f.b - d.s) * Math.min(1, dt * 7) + (f.b > 0 && !f.c ? 13 * dt * 0.4 : 0); const q = choSafari(d.s, f.a), e = d.xe.body; Object.assign(e, { v: f.b > 0 ? 14 : 0, x: q.x, z: q.z, y: world.floor(q.x, q.z), heading: q.ry }); d.xe.root.visible = f.c < 9000; d.xe.draw(dt, time); d.xe.sight(0); d.xe.root.visible = f.c < 9000; }); this.doan.forEach((d, i) => { if (i >= ban.length) d.xe.root.visible = false; });
    if (!c.xong && this.dem <= 0 && ban.some((f) => !f.c && f.b > 0 && f.b < c.s - 4)) c.gap = Math.min(30, c.gap + 1.1 * dt);
    const at = choSafari(c.s, c.lech); Object.assign(b, { x: at.x, z: at.z, y: world.floor(at.x, at.z), heading: at.ry - KEP((c.lech - cu) / Math.max(0.001, dt) * 0.045, -0.35, 0.35), v: c.v, roll: 0, pitch: c.cham > 0 ? Math.sin(time * 40) * 0.03 : 0 }); j.draw(dt, time); j.sight(0);
    // Bạo chúa bám theo lòng đường, lệch dần về phía xe.
    this.xR.lech += (c.lech - this.xR.lech) * Math.min(1, dt * 1.5); const cach = c.xong < 0 ? 3.6 : c.gap + 5.5, r = choSafari(c.s - cach, this.xR.lech), nhai = c.nhai > 0; this.rex.ha = nhai ? Math.abs(Math.sin(time * 7)) * 0.5 : this.nha > 0 ? 1 : c.gap < 6 ? 0.55 + Math.sin(time * 9) * 0.3 : 0.15; this.rex.dat(r.x, world.floor(r.x, r.z), r.z, r.ry, this.dem > 0 ? 0.1 : c.xong < 0 ? 0.5 : nhai ? 8 : 15, dt, time); if (this.dem <= 0 && !c.xong && Math.floor(this.rex.pha / Math.PI) !== Math.floor((this.rex.pha - 15 * dt * 0.62) / Math.PI) && c.gap < 14) sound.kick();
    this.mieng.visible = nhai; if (nhai) this.mieng.position.set(r.x + Math.sin(r.ry) * 4.2, r.x ? world.floor(r.x, r.z) + 3.4 : 0, r.z + Math.cos(r.ry) * 4.2);
    c.vat.forEach((o, i) => { const thay = o.s > c.s - 14 && o.s < c.s + 95 && !(o.an && (o.k === 'thit' || o.k === 'gio')); let m = this.vatM.get(i); if (!thay) { if (m) { m.removeFromParent(); this.vatM.delete(i); } return; } if (!m) { m = soloMesh({ go: 'kl-khuc-go', da: 'kl-tang-da', thit: 'kl-thit', gio: 'kl-tia-chop' }[o.k]); const q = choSafari(o.s, o.lech); m.position.set(q.x, world.floor(q.x, q.z), q.z); m.rotation.y = q.ry + (o.k === 'gio' ? Math.PI : 0); if (o.k === 'thit') m.scale.setScalar(1.25); if (o.k === 'gio') m.scale.setScalar(1.3); this.vatM.set(i, m); this.vat.add(m); } if (o.k === 'thit') m.rotation.y = time * 2; if (o.an) { m.position.y += dt * 5; m.rotation.x += dt * 6; } });
  }

  // ===== CẢNH SỐNG =====
  private canh(dt: number, time: number, xa: number) {
    const { player, sound, world } = this.w.d, p = player.pos, R = this.xR, C = KL.chuong; this.nha = Math.max(0, this.nha - dt);
    if (!this.chay) {
      R.an = Math.max(0, R.an - dt); let tx: number, tz: number, v = 1.7; if (R.an > 0) { tx = C.x; tz = C.z + C.r - 7; v = 5; } else { R.a += dt * 0.12; const q = Math.sin(time * 0.13) > 0.75 ? 0 : 1; v *= q; tx = C.x + Math.sin(R.a) * 11.5; tz = C.z + Math.cos(R.a) * 11.5; }
      const d = Math.hypot(tx - R.x, tz - R.z), di = d > 1 && v > 0; if (di) { const g = Math.atan2(tx - R.x, tz - R.z), l = Math.atan2(Math.sin(g - R.ry), Math.cos(g - R.ry)); R.ry += KEP(l, -1.6 * dt, 1.6 * dt); const b = Math.min(d, v * dt) * Math.max(0, Math.cos(l)); R.x += Math.sin(R.ry) * b; R.z += Math.cos(R.ry) * b; } else if (R.an > 0) R.ry += Math.atan2(Math.sin(-R.ry), Math.cos(-R.ry)) * Math.min(1, dt * 3);
      const an = R.an > 0 && R.an < 5; if ((this.gam -= dt) < 0 && xa < 90) this.keu(); this.rex.ha = this.nha > 0 ? 1 : an ? Math.abs(Math.sin(time * 6)) * 0.6 : 0.08; this.mieng.visible = R.an > 1.5; if (R.an > 1.5) this.mieng.position.set(C.x, world.height(C.x, C.z) + (an ? 0.1 : KEP((R.an - 5) * 1.6, 0.1, 3)), C.z + C.r - 4.5);
      this.rex.dat(R.x, world.height(R.x, R.z), R.z, R.ry, di ? v : 0, dt, time);
      // Ai lọt vào chuồng thì bị liếm một phát rồi thổi bay ra cổng.
      if (!this.w.driving && !player.busy && p.y < 9 && Math.hypot(p.x - R.x - Math.sin(R.ry) * 2.5, p.z - R.z - Math.cos(R.ry) * 2.5) < 3.2 && Math.hypot(p.x - C.x, p.z - C.z) < C.r) { this.keu(); this.w.d.ui.toast('Bạo Chúa liếm bạn một phát ướt nhẹp rồi hắt hơi, bay vèo ra ngoài!', 4); this.w.warp(C.x, C.z + C.r + 4, Math.PI); }
    }
    for (const q of this.co) { const t = time * 0.35 + q.i * 2.1, an = Math.max(0, Math.sin(t)); q.co.rotation.set(an * 0.75 + Math.sin(time * 0.9 + q.i) * 0.03, Math.sin(t * 0.7) * 0.4, 0); q.g.position.y = bigHeight(q.g.position.x, q.g.position.z) + Math.sin(time * 0.8 + q.i) * 0.02; }
    this.bay.forEach((q, i) => { const a = time * (0.11 + i * 0.013) + i * 1.26, r = 38 + i * 13, luon = Math.sin(time * 0.5 + i * 2) > 0.3 ? 0.12 : 0.62; q.g.position.set(KL.x + Math.sin(a) * r, 30 + i * 4 + Math.sin(time * 0.4 + i) * 4, KL.z + Math.cos(a) * r); q.g.rotation.set(0, a + Math.PI / 2, -0.28); const f = Math.sin(time * 5 + i) * luon; q.canh[0].rotation.z = f + 0.1; q.canh[1].rotation.z = -f - 0.1; });
    this.dan.forEach((x, i) => { const a = -time * 0.075 - i * 0.75, r = 10 + i * 2, b = x.body; b.x = KL.dan.x + Math.sin(a) * r; b.z = KL.dan.z + Math.cos(a) * r; b.y = world.height(b.x, b.z); b.heading = a - Math.PI / 2; b.v = 0.075 * r; x.solid(true); x.draw(dt, time); x.sight(xa); });
    for (const q of this.con) { if ((q.cho -= dt) < 0) { const gan = !player.busy && Math.hypot(p.x - KL.o.x, p.z - KL.o.z) < 14 && Math.random() < 0.6, a = Math.random() * 6.28, r = gan ? 1.6 : 2 + Math.random() * 5; q.toi = [(gan ? p.x : KL.o.x) + Math.sin(a) * r, (gan ? p.z : KL.o.z) + Math.cos(a) * r]; q.cho = 1.2 + Math.random() * 3; } const dx = q.toi[0] - q.x, dz = q.toi[1] - q.z, d = Math.hypot(dx, dz), di = d > 0.2; if (di) { const g = Math.atan2(dx, dz); q.ry += Math.atan2(Math.sin(g - q.ry), Math.cos(g - q.ry)) * Math.min(1, dt * 7); const b = Math.min(d, 2.3 * dt); q.x += (dx / d) * b; q.z += (dz / d) * b; } q.nhay = Math.max(0, q.nhay - dt); const n = q.nhay ? Math.abs(Math.sin(time * 9)) * 0.45 : di ? Math.abs(Math.sin(time * 11 + q.cho)) * 0.1 : 0; q.m.position.set(q.x, bigHeight(q.x, q.z) + n, q.z); q.m.rotation.set(0, q.ry + (q.nhay ? Math.sin(time * 6) * 0.5 : 0), di ? Math.sin(time * 11 + q.cho) * 0.12 : 0); }
    void sound;
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, xa = Math.hypot(p.x - KL.x, p.z - KL.z); this.group.visible = xa < 330 || this.busy; if (!this.group.visible) return; this.dat.visible = this.manh.visible = xa < 200; this.canh(dt, time, xa); if (this.ho) this.chayHo(dt, time); if (this.chay) this.chayTron(dt, time);
  }
}
const SO = new T.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2);
