import * as T from 'three';
import { SEA } from '../data/the-gioi';
import { GN, chayGhe, diemGhe, gheMay, lanZ, mayVeDich, nhipO, vanGhe, type Ben, type VanGhe } from '../shared/ghe-ngo';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import { Khung } from './khung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const HANG = 9, MAU = ['#d8322c', '#2f8fd6', '#ffb52e', '#3f9f5a'], TEN = ['Ghe Rắn Thần', 'Ghe Sóng Biếc', 'Ghe Nắng Vàng', 'Ghe Lúa Xanh'], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(1, 1, 1), C = new T.Matrix4(), W = 640, H = 128, VACH = 150;
/** Bạn bè cùng cuộc đua: làn nào, đang ở đâu, về đích lúc mấy giây. */
export interface BanGhe { id: string; ten: string; lan: number; s: number; xong: number }

/** Đua ghe ngo phía sau đình làng: gõ trống A trái, D phải cho cả ghe chèo đều. Bốn làn, thiếu bạn thì ghe máy thế. */
export class GheNgo implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Đua ghe ngo', note: 'Gõ trống giữ nhịp cho mười tám tay chèo, dồn đà rồi bấm Space nước rút; rủ bạn bè được', x: GN.bo.x, z: GN.bo.z, game: 'ghe-ngo' }];
  van: (VanGhe & { lan: number; chung: boolean; trai: number; phai: number; cham: string; chamT: number; ket: number; nhip: number }) | null = null;
  daChoi = 0; banBe: () => BanGhe[] = () => [];
  private ghe: T.Group[] = []; private cheo: T.InstancedMesh[]; private trong = new T.Group(); private ong = new Person({ outfit: 'ba-ba', top: '#d8322c', bottom: '#1e1b22', hat: 'non', beard: true }); private ui = new Khung(W, H, 'Nhịp trống ghe ngo'); private s = [0, 0, 0, 0]; private v = [0, 0, 0, 0]; private pha = [0, 1, 2, 3]; private nga: T.Mesh; private may = new T.Vector3();
  constructor(private w: TheGioi) {
    for (let k = 0; k < 4; k++) { const g = new T.Group(); g.add(soloMesh('gn-ghe', MAU[k])); g.rotation.order = 'YXZ'; this.ghe.push(g); this.group.add(g); const t = soloMesh('gn-trong', MAU[k]); t.scale.setScalar(0.8); t.position.set(0, 0.42, -7.6); g.add(t); if (k) { const p = new Person({ top: MAU[k], bottom: '#1e1b22', hat: 'khan', hatColor: '#ffc93a' }); p.position.set(0, 0.62, -8.5); p.userData.trong = true; g.add(p); } }
    this.cheo = ['gn-cheo-t', 'gn-cheo-p'].map((m) => { const q = soMesh(m, HANG * 4, (i) => MAU[Math.floor(i / HANG)]); q.frustumCulled = false; this.group.add(q); return q; });
    // Phao phân làn, cổng đích, bè khán giả hai bên.
    const phao = soMesh('gn-phao', 5 * 13); let n = 0; for (let l = 0; l < 5; l++) for (let i = 0; i < 13; i++) phao.setMatrixAt(n++, M.makeTranslation(GN.x0 + 8 + i * 14.6, SEA, GN.z + (2 - l) * GN.lan)); phao.frustumCulled = false; this.trong.add(phao);
    const dich = soloMesh('gn-dich'); dich.position.set(GN.x0 + GN.dai + 8.5, SEA, GN.z); dich.rotation.y = Math.PI / 2; this.trong.add(dich); for (const [x, s] of [[-40, 1], [2, 1], [44, 1], [-20, -1], [26, -1], [70, -1]]) { const b = soloMesh('gn-be'); b.position.set(x, SEA, GN.z + s * (s > 0 ? 24 : 18.5)); b.rotation.y = (s * Math.PI) / 2; this.trong.add(b); }
    this.nga = new T.Mesh(new T.PlaneGeometry(1, GN.lan * 4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff6e4', transparent: true, opacity: 0.55, depthWrite: false })); this.nga.position.set(GN.x0 + GN.dai + 8.5, SEA + 0.09, GN.z); this.trong.add(this.nga); this.group.add(this.trong, this.ong);
    this.ong.position.set(GN.bo.x + 1.4, w.d.world.height(GN.bo.x + 1.4, GN.bo.z + 1), GN.bo.z + 1); this.ui.el.style.top = 'auto'; this.ui.el.style.bottom = '26px'; this.ui.el.style.translate = '-50% 0'; this.ui.el.style.cursor = 'default'; this.xep();
  }
  get busy() { return !!this.van; }
  hook() { return this.busy; }
  hud(): string | null { const v = this.van; if (!v) return null; if (v.t < 0) return `Đua ghe ngo · chuẩn bị ${Math.ceil(-v.t)}`; return v.xong ? 'Về đích!' : `Hạng ${this.hang()} · còn ${Math.max(0, Math.round(GN.dai - v.s))} m · ${(v.v * 3.6).toFixed(0)} km/giờ${v.chuoi > 4 ? ` · chuỗi ${v.chuoi}` : ''}`; }
  things(): Thing[] { const p = this.w.d.player.pos, n = this.ong.position; return this.van || this.w.driving || Math.hypot(p.x - n.x, p.z - n.z) > 8 ? [] : [{ x: n.x, z: n.z, reach: 3.6, weight: 2.4, label: 'Đua ghe ngo', act: () => this.menu() }]; }
  menu() { const w = this.w, n = w.vui.chung.count, vao = () => { w.closePicker(); this.vao(1 + Math.floor(Math.random() * 1e6), 0, false); }; if (!n) return vao(); w.picker('Đua ghe ngo', 'Bốn làn, một trăm tám mươi mét. Gõ A bên trái, D bên phải đúng nhịp.', [{ text: 'Đua với ghe trong vùng', tag: 'Đua', act: vao }, { text: 'Rủ cả phòng', note: 'Tối đa bốn người, làn trống thì ghe máy thế', tag: 'Rủ', act: () => { w.closePicker(); w.vui.chung.gheRu(); } }]); }
  vao(n: number, lan: number, chung: boolean, t = -GN.dem) {
    const w = this.w; if (this.van) return; if (w.busyNow) return w.d.ui.toast('Làm xong việc đang dở đã nhé.'); if (w.driving) w.leave(); w.vui.sung.toggle(false); if (chung) this.daChoi = n;
    this.van = { ...vanGhe(n, t), lan, chung, trai: 0, phai: 0, cham: '', chamT: 0, ket: 0, nhip: 0 }; if (t > 0) { this.van.s = t * 3.4; this.van.i = this.van.bai.findIndex((q) => q.t > t); } this.s.fill(0); this.may.set(0, 0, 0);
    w.d.player.busy = true; w.d.view.film = (c) => this.quay(c); this.ui.show(true); w.d.sound.horn(); w.d.ui.toast('Nốt trống chạy tới vạch thì gõ: A là tay trái, D là tay phải. Đầy đà thì bấm Space.', 5);
  }
  private thoat() { const { player, view } = this.w.d; this.van = null; view.film = null; player.busy = false; player.root.quaternion.identity(); this.ui.show(false); this.w.warp(GN.bo.x, GN.bo.z, 0); this.xep(); }
  /** Các ghe khác: bạn bè theo làn của họ, làn trống là ghe máy. */
  private doi() { const v = this.van!, bn = v.chung ? this.banBe() : []; return [0, 1, 2, 3].filter((k) => k !== v.lan).map((k) => { const f = bn.find((q) => q.lan === k); return f ? { k, ten: f.ten, s: f.xong ? GN.dai + 12 : f.s, xong: f.xong } : { k, ten: TEN[k], s: gheMay(v.n, k, Math.max(0, v.t)), xong: v.t > 30 && gheMay(v.n, k, v.t) >= GN.dai ? mayVeDich(v.n, k) : 0 }; }); }
  private hang() { const v = this.van!; return 1 + this.doi().filter((q) => (v.xong ? q.xong > 0 && q.xong < v.xong : q.xong > 0 || q.s > v.s)).length; }
  private ketThuc() {
    const v = this.van!, w = this.w, h = this.hang(), score = diemGhe(v, h), truoc = w.state.coins, cu = w.state.rong.games['ghe-ngo'] ?? 0; this.thoat(); w.send({ type: 'tro-choi', id: 'ghe-ngo', score }); if (h === 1) w.celebrate(); w.d.sound[h < 3 ? 'win' : 'good']();
    w.reward(h === 1 ? 'Nhất hội đua ghe ngo!' : `Về thứ ${h}`, w.state.coins - truoc, `${v.xong.toFixed(1).replace('.', ',')} giây · ${v.chuan} nhịp chuẩn · chuỗi dài nhất ${v.dai} · ${score} điểm${score > cu ? ' · Kỷ lục mới!' : ''}`);
  }
  /** Đặt ghe và tay chèo theo quãng đường `s` của từng làn. */
  private xep(time = 0, dt = 0) {
    const v = this.van; for (let k = 0; k < 4; k++) {
      const x = GN.x0 + this.s[k], g = this.ghe[k], chay = this.v[k]; if (v?.lan === k) this.pha[k] = v.nhip; else this.pha[k] += dt * (chay > 0.4 ? Math.PI * 2 / 1.2 * (0.6 + chay * 0.1) : 0); const keo = Math.sin(this.pha[k]); g.position.set(x, SEA + 0.02 + Math.sin(time * 1.7 + k * 2) * 0.05, lanZ(k)); g.rotation.set(-0.008 * chay + Math.sin(time * 1.3 + k) * 0.008, Math.PI / 2, Math.sin(time * 1.1 + k) * 0.03); g.updateMatrixWorld();
      for (let i = 0; i < HANG; i++) for (const b of [0, 1]) { const nghi = chay < 0.4 && !v, nga = nghi ? 0 : 0.26 + keo * 0.42; M.compose(V.set(b ? 0.3 : -0.3, 0.36, -5.6 + i * 1.6), Q.setFromEuler(E.set(nga, 0, nghi ? 0 : (b ? -1 : 1) * 0.1 * Math.cos(this.pha[k]))), S); const n = k * HANG + i; this.cheo[b].setMatrixAt(n, C.multiplyMatrices(g.matrixWorld, M)); }
      for (const p of g.children) if (p instanceof Person) { p.drum(Math.max(0, keo), Math.max(0, -keo)); p.visible = v?.lan !== k; }
    }
    for (const c of this.cheo) c.instanceMatrix.needsUpdate = true;
  }
  private quay(c: T.PerspectiveCamera) {
    const v = this.van; if (!v) return; const x = GN.x0 + v.s, z = lanZ(v.lan), rut = v.rut > 0 ? 1 : 0; if (this.may.lengthSq() === 0) this.may.set(x - 16, 8, z + 11);
    const cho = v.t < 0 ? V.set(x + 15, 4.4, z + 9 + v.t) : v.xong ? V.set(GN.x0 + GN.dai + 20, 5, z + 12) : V.set(x - 15.5 - rut * 2, 5.6 + rut, z + 6.2); this.may.lerp(cho, v.t < 0 ? 0.03 : 0.07); c.position.copy(this.may); c.lookAt(x + (v.t < 0 ? -2 : v.xong ? 0 : 7), 0.2, z - (v.t < 0 || v.xong ? 0 : 2.6)); const f = 55 + rut * 9; if (Math.abs(c.fov - f) > 0.1) { c.fov += (f - c.fov) * 0.08; c.updateProjectionMatrix(); }
  }
  private chay(dt: number, time: number) {
    const v = this.van!, { player, input, sound, ui } = this.w.d; if (input.hit('KeyX')) return this.thoat(); const go: Ben[] = []; if (input.hit('KeyA') || input.hit('ArrowLeft')) go.push(0); if (input.hit('KeyD') || input.hit('ArrowRight')) go.push(1); const truoc = v.t;
    for (let q = this.ui.tap(); q; q = this.ui.tap()) go.push(q[0] < W / 2 ? 0 : 1); for (const b of go) { if (b) v.phai = 1; else v.trai = 1; sound.hitDrum(b ? 1 : 0, true); }
    for (const q of chayGhe(v, dt, go, input.hit('Space'))) { if (q.v === 'cham') { v.cham = ['', 'Được', 'Đều!', 'CHUẨN!'][q.diem]; v.chamT = 0.5; } else if (q.v === 'hut') { v.cham = 'Lỡ nhịp'; v.chamT = 0.5; } else if (q.v === 'rut') { sound.horn(); this.w.shout('Dô ta! Nước rút!', player.pos.clone()); } else { sound.gong(2); } }
    if (truoc < 0 && Math.ceil(-truoc) !== Math.ceil(-v.t)) { if (v.t >= 0) { sound.whistle(); ui.toast('Dô ta! Chèo!', 1.6); } else sound.tickTock(); } v.trai = Math.max(0, v.trai - dt * 5); v.phai = Math.max(0, v.phai - dt * 5); v.chamT -= dt; if (v.t > 0 && !v.xong) v.nhip += (dt * Math.PI) / nhipO(v.t); else if (v.v > 0.4) v.nhip += dt * 2;
    this.s[v.lan] = v.s; this.v[v.lan] = v.v; for (const q of this.doi()) { const cu = this.s[q.k]; this.s[q.k] += (Math.min(q.s, GN.dai + 14) - cu) * Math.min(1, dt * 6); this.v[q.k] = Math.max(0, (this.s[q.k] - cu) / Math.max(dt, 0.001)); } this.xep(time, dt);
    const g = this.ghe[v.lan]; V.set(0, 0.62, -8.5).applyMatrix4(g.matrixWorld); player.hold(V.x, V.y, V.z, Math.PI / 2, false, (p) => p.drum(v.trai, v.phai)); this.ve(v); if (v.xong && (v.ket += dt) > 2.6) this.ketThuc();
  }
  private ve(v: VanGhe & { cham: string; chamT: number }) {
    const u = this.ui, c = u.g; c.clearRect(0, 0, W, H); u.box(0, 0, W, H, 18, '#2a0f12d9', '#ffc93a', 2); u.box(20, 18, W - 40, 58, 14, '#4a1a1ecc');
    c.strokeStyle = '#fff6e4'; c.lineWidth = 4; c.beginPath(); c.arc(VACH, 47, 25, 0, 7); c.stroke(); for (let i = v.i; i < v.bai.length; i++) { const n = v.bai[i], x = VACH + (n.t - v.t) * 190; if (x > W - 34) break; if (x < 34) continue; c.fillStyle = n.ben ? '#2f8fd6' : '#e8443a'; c.beginPath(); c.arc(x, 47, 20, 0, 7); c.fill(); u.text(n.ben ? 'D' : 'A', x, 48, 19, '#fff'); }
    if (v.chamT > 0) u.text(v.cham, 84, 48, 17, v.cham === 'Lỡ nhịp' ? '#ff9a8a' : '#ffe08a'); u.box(20, 90, 250, 20, 10, '#1b0a0c'); u.box(20, 90, 250 * Math.max(0.03, v.luc), 20, 10, '#7de06a'); u.text('Sức chèo', 145, 101, 13, '#fff'); u.box(W - 270, 90, 250, 20, 10, '#1b0a0c'); u.box(W - 270, 90, 250 * Math.max(0.03, v.rut ? v.rut / 4 : v.da), 20, 10, v.da >= 1 || v.rut ? '#ffc93a' : '#c98b2e'); u.text(v.rut ? 'NƯỚC RÚT!' : v.da >= 1 ? 'Bấm Space nước rút!' : 'Đà', W - 145, 101, 13, v.da >= 1 || v.rut ? '#2a0f12' : '#fff');
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, d = Math.max(0, Math.abs(p.x) - 90) + Math.abs(p.z - GN.z); this.group.visible = d < 210 || !!this.van; if (!this.group.visible) return; this.trong.visible = d < 170 || !!this.van; if (d < 60) { this.ong.pose(0, 0); if (!this.van) this.ong.wave(time); }
    if (this.van) this.chay(dt, time); else { for (let k = 0; k < 4; k++) { this.s[k] += (0 - this.s[k]) * Math.min(1, dt); this.v[k] = 0; } this.xep(time, dt); }
  }
}
