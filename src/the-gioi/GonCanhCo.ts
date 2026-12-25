import * as T from 'three';
import { heroOf } from '../data/rong';
import { bigHeight } from '../shared/dia-hinh';
import { GAY, LO, PAR, QUAY, SAN_RONG, TEN_CO, danh, datBong, diemGon, goiTen, lan, matCo, nenDung, raNgoai, type Bong } from '../shared/gon';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

/** Trải một mảng cỏ sát mặt đất: `diem` trả về điểm ở tỉ lệ (u, v) trong ô [0, 1]. */
function traiCo(diem: (u: number, v: number) => [number, number], nu: number, nv: number, mau: (u: number, v: number) => string, cao: number): T.BufferGeometry {
  const p: number[] = [], c: number[] = [], k = new T.Color(), id: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, z] = diem(i / nu, j / nv); p.push(x, bigHeight(x, z) + cao, z); k.set(mau(i / nu, j / nv)); c.push(k.r, k.g, k.b); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
const tron = (x: number, z: number, r: number, meo: number) => (u: number, v: number): [number, number] => { const a = u * Math.PI * 2, q = r * v * (1 + Math.sin(a * 3 + meo) * 0.05 + Math.sin(a * 2 + meo * 2) * 0.05); return [x + Math.sin(a) * q, z + Math.cos(a) * q]; };

type Pha = 'ngam' | 'luc' | 'vung' | 'bay' | 'cho';
interface Van { n: number; gay: number; chon: boolean; bong: Bong; truoc: [number, number]; pha: Pha; t: number; luc: number; danh: number; ket: number[]; goiY: number; huong: number; xem: string }

/** Sân gôn Tân Sơn Nhất: đi sáu lỗ, ngắm bằng chuột, canh thanh lực rồi đánh. */
export class GonCanhCo implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Sân gôn Tân Sơn Nhất', note: 'Sáu lỗ trên đồi cỏ cạnh sân bay, bốn loại gậy, hố cát và chim non', x: QUAY.x, z: QUAY.z - 2.4, game: 'gon' }];
  van: Van | null = null;
  private bong = new T.Mesh(new T.IcosahedronGeometry(0.085, 2), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#777777' }));
  private vet = new T.InstancedMesh(new T.SphereGeometry(0.09, 8, 6), new T.MeshBasicMaterial({ color: '#fff3a0' }), 40);
  private dich = new T.Mesh(new T.RingGeometry(0.55, 0.75, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffcf3f', depthTest: false, transparent: true, opacity: 0.9 }));
  private co: T.Mesh[] = [];
  private gay: T.Group[] = [];
  private thay: Person;
  private may = new T.Vector3();
  private nhin = new T.Vector3();
  private bang = document.createElement('div');
  private thanh = document.createElement('div');
  constructor(private w: TheGioi) {
    const lop = (cao: number, thu: number) => { const m = new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 * thu, polygonOffsetUnits: -8 * thu, side: T.DoubleSide }); return (g: T.BufferGeometry) => { const q = new T.Mesh(g, m); q.receiveShadow = true; q.renderOrder = thu; this.group.add(q); return cao; }; };
    const san = lop(0.03, 1), min = lop(0.05, 2), cat = lop(0.06, 3);
    for (const [n, l] of LO.entries()) {
      const dx = l.lo[0] - l.phat[0], dz = l.lo[1] - l.phat[1], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      san(traiCo((u, v) => { const k = u * d, e = (v - 0.5) * 2 * SAN_RONG * (0.8 + 0.2 * Math.sin(k * 0.11 + n)) * Math.min(1, 0.35 + k * 0.08); return [l.phat[0] + ux * k + uz * e, l.phat[1] + uz * k - ux * e]; }, Math.ceil(d / 1.5), 8, (u) => (Math.floor((u * d) / 6) % 2 ? '#79c447' : '#6cb83c'), 0.03));
      min(traiCo(tron(l.lo[0], l.lo[1], l.r + 1, n), 36, 8, (_, v) => (v > 0.88 ? '#74c24a' : '#93dc62'), 0.05)); min(traiCo(tron(l.phat[0], l.phat[1], 2.5, n), 20, 3, () => '#8ed45e', 0.05));
      for (const c of l.cat) cat(traiCo(tron(c[0], c[1], c[2], n * 2 + c[2]), 26, 4, (_, v) => (v > 0.8 ? '#d8bd7e' : '#f1dfae'), 0.06));
      const co = soloMesh('co-gon', ['#d8302f', '#ffb52e', '#2f7fd6', '#e6478f', '#8a5fd0', '#ff7a2e'][n]); co.position.set(l.lo[0], bigHeight(...l.lo) + 0.05, l.lo[1]); this.co.push(co); this.group.add(co);
    }
    this.thay = new Person(heroOf('gon-thu').look!); this.thay.position.set(QUAY.x, w.d.world.height(QUAY.x, QUAY.z), QUAY.z); this.group.add(this.thay); w.d.world.collision.addCircle(QUAY.x, QUAY.z, 0.4, 9);
    // Gậy buộc vào người chơi: tay nắm trước bụng, đầu gậy chạm đất chỗ bóng nằm.
    for (const g of GAY) { const q = new T.Group(), n = new T.Group(); n.rotation.x = -0.44; n.add(soloMesh(g.model)); q.add(n); q.position.set(0, 0.93, 0.32); q.visible = false; w.d.player.root.add(q); this.gay.push(q); }
    this.bong.castShadow = true; this.bong.visible = this.vet.visible = this.dich.visible = false; this.vet.frustumCulled = false; this.dich.renderOrder = 5; this.group.add(this.bong, this.vet, this.dich);
    this.bang.className = 'bangqua'; this.thanh.className = 'lucgon'; this.thanh.innerHTML = '<i></i><b></b>'; this.bang.hidden = this.thanh.hidden = true; document.body.append(this.bang, this.thanh);
  }
  get busy() { return !!this.van; }
  things(): Thing[] {
    const p = this.w.d.player.pos; if (this.van || this.w.driving || Math.hypot(p.x - QUAY.x, p.z - QUAY.z) > 6) return [];
    return [{ x: QUAY.x, z: QUAY.z, reach: 3.2, weight: 3, label: 'Chơi gôn sáu lỗ', act: () => this.vao() }];
  }
  hud() {
    const v = this.van; if (!v) return null; const l = LO[v.n], b = v.bong;
    if (v.pha === 'cho' || v.pha === 'bay' || v.pha === 'vung') return `Lỗ ${v.n + 1} · ${l.ten} · chuẩn ${l.par} · đã đánh ${v.danh} gậy`;
    return `Lỗ ${v.n + 1} · chuẩn ${l.par} · gậy thứ ${v.danh + 1} · còn ${Math.hypot(l.lo[0] - b.x, l.lo[1] - b.z).toFixed(0)} m · ${TEN_CO[matCo(v.n, b.x, b.z)]} · ${GAY[v.gay].ten} · ${v.pha === 'luc' ? 'E để đánh!' : 'chuột ngắm, 1 tới 4 đổi gậy, E để vung'}`;
  }
  vao() {
    const { ui, sound, player } = this.w.d; if (this.w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.');
    this.w.vui.sung.toggle(false); this.van = { n: 0, gay: 0, chon: false, bong: datBong(...LO[0].phat), truoc: LO[0].phat, pha: 'ngam', t: 0, luc: 0, danh: 0, ket: [], goiY: 0.5, huong: 0, xem: '' };
    player.busy = true; this.bong.visible = true; this.bang.hidden = false; this.w.d.view.film = (c) => this.quay(c); this.denLo(0); sound.good();
    ui.toast('Kéo chuột hoặc A D để ngắm. E bắt đầu vung, E lần nữa lúc thanh lực tới vạch trắng. X để nghỉ.', 7);
  }
  private denLo(n: number) { const v = this.van!; Object.assign(v, { n, bong: datBong(...LO[n].phat), truoc: LO[n].phat, danh: 0 }); this.ngamLai(true); if (n) this.w.d.ui.toast(`Lỗ ${n + 1}: ${LO[n].ten}, chuẩn ${LO[n].par} gậy`, 3); this.ghiBang(); }
  /** Đứng vào chỗ bóng, quay về phía lỗ, chọn gậy hợp. */
  private ngamLai(gan = false) {
    const v = this.van!, l = LO[v.n], b = v.bong, d = Math.hypot(l.lo[0] - b.x, l.lo[1] - b.z); v.pha = 'ngam'; v.t = 0; v.xem = '';
    v.huong = Math.atan2(l.lo[0] - b.x, l.lo[1] - b.z); v.gay = nenDung(d, matCo(v.n, b.x, b.z)); v.truoc = [b.x, b.z]; if (gan) this.may.set(b.x - Math.sin(v.huong) * 14, b.y + 7, b.z - Math.cos(v.huong) * 14);
  }
  private vuong = (x: number, z: number, y: number): [number, number] => this.w.d.world.collision.resolve(x, z, 0.05, y);
  /** Đánh thử trong đầu với sức `suc`, trả về đường bóng. */
  private thu(suc: number, het = false) { const v = this.van!, b = { ...v.bong }, o: T.Vector3[] = []; danh(b, v.n, v.gay, v.huong, suc); for (let i = 0; i < 260 && !b.dung; i++) { lan(b, v.n, 1 / 24, het ? undefined : this.vuong); if (i % 3 === 0) o.push(new T.Vector3(b.x, b.y, b.z)); } return { b, o }; }
  private xemTruoc() {
    const v = this.van!, khoa = `${v.gay} ${v.huong.toFixed(3)} ${v.danh} ${v.n}`; if (khoa === v.xem) return; v.xem = khoa;
    // Sức nên đánh: thử dần rồi giữ mức đưa bóng tới gần lỗ nhất.
    const l = LO[v.n]; let hay = 1e9; for (let s = 0.08; s <= 1.001; s += 0.04) { const { b } = this.thu(s), d = b.vao ? 0 : Math.hypot(b.x - l.lo[0], b.z - l.lo[1]); if (d < hay) { hay = d; v.goiY = s; } }
    const { b, o } = this.thu(v.goiY), m = new T.Matrix4(); this.vet.count = Math.min(40, Math.ceil(o.length)); const buoc = o.length / this.vet.count; for (let i = 0; i < this.vet.count; i++) { const q = o[Math.floor(i * buoc)]; m.makeTranslation(q.x, q.y + 0.12, q.z); this.vet.setMatrixAt(i, m); }
    this.vet.instanceMatrix.needsUpdate = true; this.dich.position.set(b.x, bigHeight(b.x, b.z) + 0.12, b.z); (this.thanh.children[1] as HTMLElement).style.left = `${v.goiY * 100}%`;
  }
  hook() {
    const v = this.van; if (!v) return false; const { sound } = this.w.d;
    if (v.pha === 'ngam' && v.t > 0.25) { v.pha = 'luc'; v.t = 0; v.luc = 0; sound.tickTock(); } else if (v.pha === 'luc' && v.t > 0.12) { v.pha = 'vung'; v.t = 0; } else if (v.pha === 'cho') v.t = 9;
    return true;
  }
  private ghiBang() { const v = this.van!; let tong = 0; this.bang.textContent = ['Sân gôn Tân Sơn Nhất', ...LO.map((l, i) => { const k = v.ket[i]; if (k) tong += k - l.par; return `${i === v.n && !k ? '› ' : ''}${i + 1}. ${l.ten} (${l.par})  ${k ?? (i === v.n ? v.danh || '·' : '·')}`; }), `So với chuẩn: ${tong > 0 ? '+' : ''}${tong}`].join('\n'); }
  private vaoLo() {
    const v = this.van!, { sound, ui } = this.w.d, l = LO[v.n]; v.ket[v.n] = v.danh; sound.win(); if (v.danh < l.par) this.w.celebrate(); ui.toast(goiTen(v.danh, l.par), 3); v.pha = 'cho'; v.t = 0; this.ghiBang();
  }
  private ra(xong: boolean) {
    const w = this.w, v = this.van!, { player, view } = w.d; this.van = null; view.film = null; player.busy = false; player.gesture = null; this.bong.visible = this.vet.visible = this.dich.visible = false; this.bang.hidden = this.thanh.hidden = true; for (const g of this.gay) g.visible = false; for (const c of this.co) c.visible = true;
    if (!xong) { w.warp(QUAY.x, QUAY.z - 2.4, 0); return; }
    const gay = v.ket.reduce((a, b) => a + b, 0), score = diemGon(gay), cu = w.state.rong.games.gon ?? 0, truoc = w.state.coins; w.warp(QUAY.x, QUAY.z - 2.4, 0);
    w.send({ type: 'tro-choi', id: 'gon', score }); w.d.sound.win(); if (gay <= PAR) w.celebrate();
    w.reward(gay === PAR ? 'Ngang gậy chuẩn!' : gay < PAR ? `Dưới chuẩn ${PAR - gay} gậy!` : `Hết sáu lỗ, ${gay} gậy`, w.state.coins - truoc, score > cu ? 'Kỷ lục mới!' : `Kỷ lục: ${cu} điểm`);
  }
  private quay(c: T.PerspectiveCamera) {
    const v = this.van; if (!v) return; const b = v.bong, l = LO[v.n], bay = v.pha === 'bay' || v.pha === 'cho', gat = v.gay === 3, h = bay ? Math.atan2(l.lo[0] - v.truoc[0], l.lo[1] - v.truoc[1]) : v.huong, lui = bay ? (gat ? 4.5 : 8) : gat ? 4.2 : 6, cao = bay ? (gat ? 2.4 : 3.4) : gat ? 2.1 : 2.7, sx = Math.sin(h), sz = Math.cos(h);
    const k = bay ? 0.06 : 0.16, x = b.x - sx * lui, z = b.z - sz * lui; this.may.x += (x - this.may.x) * k; this.may.z += (z - this.may.z) * k; this.may.y += (Math.max(b.y + cao, bigHeight(this.may.x, this.may.z) + 1) - this.may.y) * k;
    c.position.copy(this.may); this.nhin.set(b.x + (bay ? 0 : sx * (gat ? 3 : 9)), b.y + (bay ? 0.4 : 0.9), b.z + (bay ? 0 : sz * (gat ? 3 : 9))); c.lookAt(this.nhin); if (c.fov !== 55) { c.fov = 55; c.updateProjectionMatrix(); }
  }
  update(dt: number, time: number) {
    const { player, input, sound, ui } = this.w.d, p = player.pos; this.group.visible = Math.hypot(p.x - 425, p.z + 318) < 260; if (!this.group.visible) return;
    this.thay.pose(0, 0); if (!this.van) { const n = this.thay.position; if (Math.hypot(p.x - n.x, p.z - n.z) < 30) { this.thay.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); this.thay.wave(time); } return; }
    const v = this.van, b = v.bong, l = LO[v.n]; v.t += dt; if (input.hit('KeyX')) return this.ra(false);
    if (v.pha === 'ngam') {
      v.huong -= input.dragX * 0.0032 + (+input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft')) * dt * (v.gay === 3 ? 0.35 : 0.6);
      for (let i = 0; i < 4; i++) if (input.hit(`Digit${i + 1}`)) { v.gay = i; sound.tickTock(); }
      if (input.hit('Space')) this.hook();
    } else if (v.pha === 'luc') { const k = v.t / 1.15; v.luc = k < 1 ? k : 2 - k; if (k >= 2) { v.pha = 'ngam'; v.t = 0; } else if (input.hit('Space') || input.clicked) this.hook(); }
    // Vung gậy: đưa lên theo sức, quật xuống rồi mới chạm bóng.
    const len = v.gay === 3 ? 0.5 : 2.1; let g = 0;
    if (v.pha === 'luc') g = -len * v.luc; else if (v.pha === 'vung') { g = -len * v.luc + (v.t / 0.16) * len * (v.luc + 0.1); if (v.t > 0.16) { danh(b, v.n, v.gay, v.huong + (v.luc > 0.96 && v.gay < 3 ? (Math.random() - 0.5) * 0.12 : 0), Math.max(0.05, v.luc)); v.danh++; v.pha = 'bay'; v.t = 0; if (v.gay === 3) sound.tickTock(); else sound.kick(); this.ghiBang(); } } else if (v.pha === 'bay') g = Math.min(1, 0.4 + v.t * 3) * len * 0.8 * Math.max(0, 1 - Math.max(0, v.t - 1));
    if (v.pha !== 'cho' && (v.pha !== 'bay' || v.t < 60)) {
      const [x0, z0] = v.pha === 'bay' ? v.truoc : [b.x, b.z], f = v.huong - Math.PI / 2, x = x0 - Math.sin(f) * 0.75, z = z0 - Math.cos(f) * 0.75;
      player.hold(x, bigHeight(x, z), z, f, false, (q) => q.gon(g)); this.gay.forEach((q, i) => { q.visible = i === v.gay; q.rotation.z = g; });
    }
    if (v.pha === 'ngam') this.xemTruoc(); this.vet.visible = this.dich.visible = v.pha === 'ngam' || v.pha === 'luc'; this.thanh.hidden = v.pha !== 'luc' && v.pha !== 'ngam'; (this.thanh.firstElementChild as HTMLElement).style.width = `${(v.pha === 'luc' ? v.luc : 0) * 100}%`;
    this.co[v.n].visible = !(v.gay === 3 && Math.hypot(b.x - l.lo[0], b.z - l.lo[1]) < 1.5);
    if (v.pha === 'bay') {
      const tin = lan(b, v.n, dt, this.vuong); if (tin === 'cay') { sound.wood(); ui.toast('Trúng cây rồi!', 1.5); } else if (tin === 'cham') sound.tickTock();
      if (b.vao) this.vaoLo(); else if (raNgoai(b.x, b.z)) { v.danh++; sound.bad(); ui.toast('Bóng ra ngoài sân. Cộng một gậy, đánh lại chỗ cũ.', 3); v.bong = datBong(...v.truoc); this.ghiBang(); this.het() || this.ngamLai(true); } else if (b.dung && v.t > 0.7) { if (!this.het()) this.ngamLai(); }
    } else if (v.pha === 'cho' && v.t > 2.6) { if (v.n + 1 < LO.length) this.denLo(v.n + 1); else return this.ra(true); }
    const q = v.bong; this.bong.position.set(q.x, q.y + 0.12, q.z); this.bong.visible = !q.vao;
  }
  /** Quá mười gậy thì bế bóng sang lỗ sau. */
  private het() { const v = this.van!; if (v.danh < 10) return false; v.ket[v.n] = 10; v.pha = 'cho'; v.t = 0; this.w.d.ui.toast('Mười gậy rồi, mình qua lỗ sau nhé.', 3); this.ghiBang(); return true; }
}
