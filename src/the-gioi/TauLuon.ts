import * as T from 'three';
import { bigHeight } from '../shared/dia-hinh';
import { BUOC, DUNG_GA, GA_TL as GA, SAO_TL, cotTL, diemTay, rayTL, tauO, trenRayTL, vongGio } from '../shared/tau-luon';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const TOA = 4, CACH = 2.9, M = new T.Matrix4(), V = new T.Vector3(), W = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3();
/** Ghế trong toa: lệch ngang, lệch dọc. Hai hàng, mỗi hàng hai ghế; ghế 0 và 1 là hàng đầu của toa đầu. */
const ghe = (i: number): { toa: number; x: number; z: number } => ({ toa: Math.floor(i / 4), x: i % 2 ? -0.33 : 0.33, z: i % 4 < 2 ? 0.42 : -0.72 });
const HET = ['Áaaaaa!', 'Trời ơi cứu tui!', 'Nữa đi! Nữa đi!', 'Cái nón của tui!'];

/** Tàu lượn Rồng Lửa ở Bãi Biển Nắng: leo dốc ra biển, lao dốc, lộn một vòng. Hai đoàn tàu chạy theo đồng hồ nên bạn bè ngồi chung tàu được. */
export class TauLuon implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Tàu lượn Rồng Lửa', note: 'Leo ba mươi mét rồi lao xuống biển, lộn một vòng; giơ tay đúng vòng sao để lấy điểm', x: GA.x - 9, z: GA.z, game: 'tau-luon' }];
  /** Đang chờ tàu hoặc đang đi: đoàn nào, ghế nào. */
  di: { k: 0 | 1 | -1; ghe: number; diem: number; dung: number; qua: number; tay: number; chup: boolean; la: number; cho: number; may: number } | null = null;
  private doan: { xe: T.Object3D[]; khach: Person[] }[] = [];
  private lech = 0; private sao: T.InstancedMesh; private ray = new T.Group(); private up = new T.Vector3(0, 1, 0); private ban = new Person({ top: '#e02f2a', bottom: '#2b2b38', hat: 'luoi-trai', hatColor: '#ffc93a' });
 
  constructor(private w: TheGioi) {
    for (let k = 0; k < 2; k++) { const xe: T.Object3D[] = [], khach: Person[] = []; for (let i = 0; i < TOA; i++) { const g = new T.Group(); g.add(soloMesh(i ? 'tl-toa' : 'tl-dau')); g.matrixAutoUpdate = false; xe.push(g); this.group.add(g); } for (const i of k ? [5, 6, 9, 11, 14] : [4, 7, 8, 13, 15]) { const p = new Person(looksFor('bien')[i % looksFor('bien').length]), q = ghe(i); p.position.set(q.x, LEN_GHE, q.z); p.scale.setScalar(0.92); p.userData.ghe = i; xe[q.toa].add(p); khach.push(p); } this.doan.push({ xe, khach }); }
    this.sao = soMesh('tl-sao', SAO_TL.length); this.sao.frustumCulled = false; SAO_TL.forEach((s, i) => { this.dat(s, 0, 0.9); this.sao.setMatrixAt(i, M); }); this.sao.instanceMatrix.needsUpdate = true;
    this.duongRay(); this.group.add(this.ray, this.sao); const x = GA.x - 2.7, z = GA.z + 6; this.ban.position.set(x, GA.san, z); this.ban.rotation.y = -Math.PI / 2; this.group.add(this.ban);
  }
  /** Ma trận của một điểm trên ray: trục z theo hướng chạy, trục y theo hướng lên. */
  private dat(s: number, ngang = 0, cao = 0) { const q = trenRayTL(s); Z.set(...q.t); Y.set(...q.u); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z).setPosition(V.set(...q.p).addScaledVector(X, ngang).addScaledVector(Y, cao)); return M; }
  private duongRay() {
    const { d } = rayTL(), n = d.length, ong = (ngang: number, cao: number, r: number, mau: string, canh: number) => {
      const p: number[] = [], nor: number[] = [], ix: number[] = [], dem = n / 2; for (let i = 0; i < dem; i++) { this.dat(i * 2 * BUOC, ngang, cao); const o = V.setFromMatrixPosition(M).clone(); for (let k = 0; k < canh; k++) { const a = (k / canh) * Math.PI * 2; W.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)); nor.push(W.x, W.y, W.z); p.push(o.x + W.x * r, o.y + W.y * r, o.z + W.z * r); } for (let k = 0; k < canh; k++) { const a = i * canh + k, b = i * canh + ((k + 1) % canh), c = ((i + 1) % dem) * canh + k, e = ((i + 1) % dem) * canh + ((k + 1) % canh); ix.push(a, b, c, b, e, c); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: mau })); m.castShadow = true; this.ray.add(m);
    };
    ong(0.5, -0.02, 0.07, '#ffc93a', 6); ong(-0.5, -0.02, 0.07, '#ffc93a', 6); ong(0, -0.5, 0.2, '#e02f2a', 8);
    const so = Math.floor(rayTL().L), ta = new T.InstancedMesh(new T.BoxGeometry(1.1, 0.07, 0.12), new T.MeshLambertMaterial({ color: '#c4231f' }), so * 2), Q2 = new T.Matrix4(); for (let i = 0; i < so; i++) { ta.setMatrixAt(i * 2, this.dat(i, 0, -0.07)); this.dat(i, 0, -0.28); ta.setMatrixAt(i * 2 + 1, M.multiply(Q2.makeScale(0.12, 6, 0.9))); } ta.frustumCulled = false; this.ray.add(ta);
    const cot = cotTL(bigHeight), c = soMesh('tl-cot', cot.length); cot.forEach((q, i) => c.setMatrixAt(i, M.compose(V.set(q.x, q.y, q.z), Q.identity(), S.set(1.25, q.h - 0.35, 1.25)))); c.frustumCulled = false; this.ray.add(c);
  }
  get busy() { return !!this.di; }
  hook() { return this.busy; }
  hud(): string | null { const d = this.di; if (!d) return null; if (d.k < 0) return 'Đang đợi tàu vào ga · X để thôi'; const t = tauO(this.gio, d.k as 0 | 1); return t.dau ? `Tàu rời ga sau ${Math.ceil(t.con)} giây · chuột trái đổi góc nhìn · X để xuống` : `Rồng Lửa · ${d.diem} điểm · tới vòng sao thì bấm Space giơ tay · chuột trái đổi góc nhìn`; }
  things(): Thing[] {
    const p = this.w.d.player.pos; if (this.di || this.w.driving || Math.hypot(p.x - GA.x, p.z - GA.z) > 16) return [];
    const len = { label: 'Đi tàu lượn Rồng Lửa', act: () => this.xin() }; return [{ x: GA.x - 9, z: GA.z, reach: 4, weight: 2, ...len }, { x: GA.x - 2.4, z: Math.max(GA.z - 9, Math.min(GA.z + 9, p.z)), reach: 2.6, weight: 2, ...len }];
  }
  private get gio() { return (this.w.vui.chung.count ? 0 : this.lech) + Date.now() / 1000; }
  xin() {
    if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); if (this.w.driving) this.w.leave(); this.w.vui.sung.toggle(false);
    this.di = { k: -1, ghe: 0, diem: 0, dung: 0, qua: 0, tay: 0, chup: false, la: 0, cho: 0, may: 0 }; this.w.d.player.busy = true; this.w.d.sound.good();
    // Đi một mình thì vặn đồng hồ cho tàu vào ga ngay, khỏi chờ.
    if (!this.w.vui.chung.count) { const T = vongGio(), a = [0, 1].map((k) => { const t = tauO(this.gio, k as 0 | 1); return t.dau ? (t.con > 4 ? 0 : t.con + T - DUNG_GA) : t.con; }), c = Math.min(...a); if (c > 1.5) this.lech += c - 1.5; }
  }
  private xuong(bo = false) {
    const d = this.di!, w = this.w, { player, view } = w.d; this.di = null; view.film = null; view.camera.up.set(0, 1, 0); player.busy = false; player.root.quaternion.identity(); w.warp(GA.x - 16, GA.z, -Math.PI / 2); if (bo) return;
    const truoc = w.state.coins, cu = w.state.rong.games['tau-luon'] ?? 0, het = d.dung === SAO_TL.length; w.send({ type: 'tro-choi', id: 'tau-luon', score: d.diem }); if (het) w.celebrate(); w.d.sound.win(); w.reward(`Rồng Lửa về ga, ${d.diem} điểm!`, w.state.coins - truoc, `Giơ tay đúng ${d.dung}/${SAO_TL.length} vòng sao${d.diem > cu ? ' · Kỷ lục mới!' : ''}${d.chup ? ' · Ảnh lao dốc nằm trong Album' : ''}`);
  }
  /** Ghế trống đầu tiên: bỏ ghế có khách và ghế bạn bè đang ngồi. */
  private gheTrong(k: 0 | 1) { const co = new Set(this.doan[k].khach.map((p) => p.userData.ghe as number)), ban = this.w.vui.chung.cho(); for (let i = 0; i < TOA * 4; i++) { if (co.has(i)) continue; this.choNgoi(k, i, W); if (!ban.some((q) => Math.hypot(q.x - W.x, q.z - W.z) < 0.4 && Math.abs(q.y - W.y) < 2)) return i; } return 0; }
  private choNgoi(k: 0 | 1, i: number, ra: T.Vector3) { const q = ghe(i); this.dat(tauO(this.gio, k).s - q.toa * CACH + q.z, 0, 0); return ra.set(q.x, LEN_GHE, 0).applyMatrix4(M); }
  private chay(dt: number, time: number) {
    const d = this.di!, { player, input, sound, view, ui } = this.w.d; if (d.k < 0) {
      player.hold(GA.x - 2.4, GA.san, GA.z + 1, Math.PI / 2); if (input.hit('KeyX')) return this.xuong(true); const k = ([0, 1] as const).find((q) => { const t = tauO(this.gio, q); return t.dau && t.con > 1.5 && t.con < DUNG_GA - 0.3; }); if (k === undefined) return;
      d.k = k; d.ghe = this.gheTrong(k); this.up.set(0, 1, 0); view.film = (c) => this.quay(c); sound.door(); ui.toast('Kéo thanh chắn xuống! Ngồi chắc nha.', 2.5);
    }
    const k = d.k as 0 | 1, t = tauO(this.gio, k), q = ghe(d.ghe), s = t.s - q.toa * CACH + q.z; this.choNgoi(k, d.ghe, W); const h = trenRayTL(s); d.tay = Math.max(0, d.tay - dt);
    player.hold(W.x, W.y, W.z, Math.atan2(h.t[0], h.t[2]), true, (p) => p.ngoiTau(time, Math.min(1, d.tay * 4))); this.dat(s); player.root.quaternion.setFromRotationMatrix(M);
    if (input.clicked || input.hit('KeyV')) d.may = (d.may + 1) % 3; if (t.dau) { if (d.la) return this.xuong(); if (input.hit('KeyX')) return this.xuong(true); return; }
    if (!d.la) { d.la = 1; sound.whistle(); this.w.shout('Đi thôi!', W.clone()); } const { dinh } = rayTL();
    if (t.s < dinh) { if (Math.floor(time * 7) !== Math.floor((time - dt) * 7)) sound.rail(0.8); } else { if (d.la === 1) { d.la = 2; sound.siren(1); this.w.shout(HET[Math.floor(time) % HET.length], W.clone()); } if (Math.floor(time * 5) !== Math.floor((time - dt) * 5)) sound.squirt(); if (!d.chup && t.s > dinh + 17) this.chup(s); }
    // Vòng sao: bấm sớm hay trễ đều tính theo khoảng cách giây tới vòng gần nhất.
    if (input.hit('Space') && d.tay < 0.25) { d.tay = 0.6; const i = SAO_TL.findIndex((v, j) => j >= d.qua && (t.s - v) / h.v > -0.55 && (t.s - v) / h.v < 0.5); if (i >= 0) { const m = diemTay((t.s - SAO_TL[i]) / h.v); d.qua = i + 1; if (m) { d.diem += m; d.dung++; if (m === 10) sound.good(); else sound.coin(); ui.toast(m === 10 ? 'Giơ tay chuẩn! +10' : `+${m}`, 0.9); } } }
    while (d.qua < SAO_TL.length && t.s - SAO_TL[d.qua] > h.v * 0.5) d.qua++;
  }
  private chup(s: number) { const d = this.di!, a = this.w.anh, c = this.w.d.view.camera; d.chup = true; this.dat(s + 6.4, 1.1, 1.9); c.position.setFromMatrixPosition(M); c.up.set(0, 1, 0); this.dat(s - 1.5, 0, 1); c.lookAt(V.setFromMatrixPosition(M)); c.updateMatrixWorld(); a.shots.unshift({ url: a.shoot(), name: 'Rồng Lửa lao dốc' }); a.shots.length = Math.min(a.shots.length, 12); this.w.d.sound.shutter(); const e = document.getElementById('flash')!; e.style.background = '#fff'; e.animate([{ opacity: 0.5 }, { opacity: 0 }], 350); }
  private quay(c: T.PerspectiveCamera) {
    const d = this.di; if (!d || d.k < 0) return; const t = tauO(this.gio, d.k as 0 | 1), q = ghe(d.ghe), s = t.s - q.toa * CACH + q.z; if (c.fov !== 68) { c.fov = 68; c.updateProjectionMatrix(); }
    if (d.may === 2) { this.dat(s + 9); const p = W.setFromMatrixPosition(M).clone(); this.dat(s - 5); c.up.set(0, 1, 0); this.up.set(0, 1, 0); c.position.set((p.x - 208) / 2 + 8, Math.max(9, p.y + 3), (p.z + 268) / 2); c.lookAt(V.setFromMatrixPosition(M)); return; }
    this.dat(d.may ? s + 0.25 : s - 5.2, d.may ? q.x * 0.6 : 0, d.may ? 1.62 : 3.3); c.position.setFromMatrixPosition(M); this.up.lerp(Y, d.may ? 1 : 0.35).normalize(); c.up.copy(this.up); this.dat(s + (d.may ? 9 : 6), 0, d.may ? 0.9 : 1.1); c.lookAt(V.setFromMatrixPosition(M)); player0(this.w, d.may !== 1);
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, xa = Math.hypot(p.x + 205, p.z - 260); this.group.visible = xa < 460; if (!this.group.visible) return;
    for (const k of [0, 1] as const) { const t = tauO(this.gio, k), doc = !t.dau && t.s > rayTL().dinh && t.con > 5; this.doan[k].xe.forEach((g, i) => { g.matrix.copy(this.dat(t.s - i * CACH)); g.matrixWorldNeedsUpdate = true; }); if (xa < 160) this.doan[k].khach.forEach((q, i) => q.ngoiTau(time + i, doc ? 0.6 + 0.4 * Math.sin(time * 5 + i * 2) : 0)); }
    this.sao.visible = !!this.di && this.di.k >= 0; if (xa < 90) { this.ban.pose(0, 0); this.ban.wave(time); }
    if (this.di) this.chay(dt, time); else player0(this.w, true, true);
  }
}
const LEN_GHE = 0.34; let an = false;
/** Ngồi hàng đầu thì ẩn người mình đi cho khỏi che mắt. */
function player0(w: TheGioi, hien: boolean, het = false) { if (het && !an) return; an = !hien; w.d.player.root.visible = hien; }
