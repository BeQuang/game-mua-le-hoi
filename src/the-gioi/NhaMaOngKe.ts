import * as T from 'three';
import { CAO_MA, CUA_NM, NHA_NM, NM, chayMa, diemNM, dungMa, dungNha, goiMa, moMa, tamNM, thongNM, trongNha, vuongNha, type Khach, type Ma, type NhaMa } from '../shared/nha-ma';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(1, 1, 1), W = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
const cho = (x: number, y: number, z: number, ry: number) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S);
const xuc = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const CUA = { x: NHA_NM.x + Math.sin(NHA_NM.ry) * 10.2, z: NHA_NM.z + Math.cos(NHA_NM.ry) * 10.2 }, [VX, VZ] = tamNM(CUA_NM.i, CUA_NM.j), MAU_MA = ['#fff6ea', '#cfe8ff', '#ffd9e6'], KEU = ['Ú OÀ!', 'HÙ!', 'Bắt được rồi nha!', 'Hi hi, giật mình hông?'];
/** Bạn bè cùng căn nhà: chỗ đứng, hướng rọi đèn, đang trốn không, và các lồng đèn đã lấy (mỗi đèn một bit). */
export interface BanMa { id: string; ten: string; x: number; z: number; h: number; den: boolean; nap: boolean; chay: boolean; lay: number }

/** Nhà Ma Ông Kẹ: vào nhà tối với cây đèn pin, tìm sáu lồng đèn rồi chạy ra cửa. Đi chung thì máy của người rủ giữ lũ ma. */
export class NhaMaOngKe implements TroNho {
  readonly places: Place[] = [{ name: 'Nhà Ma Ông Kẹ', note: 'Rọi đèn pin tìm sáu lồng đèn cá chép; ma Ú Oà sợ ánh đèn, Ông Kẹ thì không', x: CUA.x, z: CUA.z, game: 'nha-ma' }];
  trong = false;
  van: { n: number; chu: string; m: NhaMa; ma: Ma[]; tim: number; pin: number; den: boolean; nap: number; lay: number; minh: number; che: number; t: number; xa: number; lac: number; tieng: number; het: boolean } | null = null;
  daChoi = 0; banBe: () => BanMa[] = () => [];
  private nha = new T.Group(); private vach: T.InstancedMesh[] = []; private cot!: T.InstancedMesh; private tu!: T.InstancedMesh; private ghe!: T.InstancedMesh; private cua!: T.Mesh; private long: T.Mesh[] = []; private con: T.Mesh[] = []; private quang: T.Mesh[] = [];
  private pin = new T.SpotLight('#ffe9bd', 90, 21, 0.5, 0.55, 1.25); private luong: T.Mesh[] = []; private cu = 11; private cua0 = new T.Mesh(new T.RingGeometry(1, 1.25, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#7fe07a', transparent: true, opacity: 0.7, depthWrite: false }));
  constructor(private w: TheGioi) { this.nha.visible = false; w.group.add(this.nha); }
  get busy() { return !!this.van; }

  private dung() {
    if (this.cot) return; const o = NM.o, L = NM.n * o, them = <K extends T.Object3D>(m: K) => { this.nha.add(m); return m; }, nhieu = (ten: string, n: number) => { const m = soMesh(ten, n); m.frustumCulled = false; m.count = 0; return them(m); };
    this.vach = ['nm-vach', 'nm-vach-tranh', 'nm-vach-nen'].map((t) => nhieu(t, 180)); this.cot = nhieu('nm-cot', (NM.n + 1) ** 2); this.tu = nhieu('nm-tu', NM.tu); this.ghe = nhieu('nm-ghe', 5);
    const san = nhieu('nm-san', NM.n ** 2), tham = nhieu('nm-tham', 12); for (let j = 0, k = 0; j < NM.n; j++) for (let i = 0; i < NM.n; i++, k++) { const [x, z] = tamNM(i, j); san.setMatrixAt(k, cho(x, NM.y, z, ((i + j) % 2) * Math.PI / 2)); if (tham.count < 12 && xuc(k) < 0.17) tham.setMatrixAt(tham.count++, cho(x, NM.y, z, xuc(k + 9) < 0.5 ? 0 : Math.PI / 2)); } san.count = NM.n ** 2;
    let c = 0; for (let j = 0; j <= NM.n; j++) for (let i = 0; i <= NM.n; i++) this.cot.setMatrixAt(c++, cho(NM.x - L / 2 + i * o, NM.y, NM.z - L / 2 + j * o, 0)); this.cot.count = c;
    const tran = them(new T.Mesh(new T.PlaneGeometry(L, L).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ color: '#2a2230' }))); tran.position.set(NM.x, NM.y + 4, NM.z);
    this.cua = them(soloMesh('nm-cua')); this.cua.position.set(VX, NM.y, VZ + o / 2); this.cua.rotation.y = Math.PI; this.cua0.position.set(VX, NM.y + 0.05, VZ + 1.2); them(this.cua0);
    for (let i = 0; i < NM.den; i++) { const m = them(soloMesh('nm-long-den')), h = them(new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: 0.13, depthWrite: false, blending: T.AdditiveBlending }))); this.long.push(m); this.quang.push(h); }
    for (let i = 0; i < 4; i++) this.con.push(them(i < 3 ? soloMesh('nm-ma', MAU_MA[i]) : soloMesh('nm-ke')));
    them(this.pin); them(this.pin.target); for (let i = 0; i < 8; i++) { const q = them(new T.Mesh(new T.ConeGeometry(Math.tan(0.4) * 7, 7, 24, 1, true).translate(0, -3.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffe9bd', transparent: true, opacity: 0.045, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }))); q.visible = false; this.luong.push(q); }
  }
  /** Xếp vách, tủ, lồng đèn theo căn nhà của lượt này. */
  private xep(m: NhaMa, n: number) {
    const o = NM.o, x0 = NM.x - (NM.n * o) / 2, z0 = NM.z - (NM.n * o) / 2; for (const v of this.vach) v.count = 0; let k = n % 997;
    const dat = (x: number, z: number, ry: number) => { const u = xuc(k++), v = this.vach[u < 0.62 ? 0 : u < 0.8 ? 1 : 2]; v.setMatrixAt(v.count++, cho(x, NM.y, z, ry)); };
    for (let j = 0; j < NM.n; j++) for (let i = 0; i < NM.n; i++) { const x = x0 + i * o, z = z0 + j * o; if (!thongNM(m, i, j, i + 1, j)) dat(x + o, z + o / 2, Math.PI / 2); if (!thongNM(m, i, j, i, j + 1) && !(i === CUA_NM.i && j === CUA_NM.j)) dat(x + o / 2, z + o, 0); if (!i) dat(x, z + o / 2, Math.PI / 2); if (!j) dat(x + o / 2, z, 0); }
    m.tu.forEach(([x, z, h], i) => this.tu.setMatrixAt(i, cho(x, NM.y, z, h))); this.tu.count = m.tu.length; this.ghe.count = 0; for (let q = 0; q < 60 && this.ghe.count < 5; q++) { const i = Math.floor(xuc(k++) * NM.n), j = Math.floor(xuc(k++) * (NM.n - 2)), [x, z] = tamNM(i, j); if (!thongNM(m, i, j, i + 1, j) && !m.tu.some((t) => Math.hypot(t[0] - x, t[1] - z) < 4)) this.ghe.setMatrixAt(this.ghe.count++, cho(x + 2.2, NM.y, z + 1.6, -1.9)); }
    for (const v of [...this.vach, this.tu, this.ghe]) v.instanceMatrix.needsUpdate = true; m.den.forEach(([x, z], i) => { this.long[i].position.set(x, NM.y + 0.4, z); this.quang[i].position.set(x, NM.y + 1, z); });
  }
  things(): Thing[] { const p = this.w.d.player.pos; return this.van || this.w.driving || Math.hypot(p.x - CUA.x, p.z - CUA.z) > 8 ? [] : [{ ...CUA, reach: 4.6, weight: 3, label: 'Vào Nhà Ma Ông Kẹ', act: () => this.menu() }]; }
  menu() {
    const w = this.w, c = w.vui.chung.count, cu = w.state.rong.games['nha-ma'] ?? 0;
    w.picker('Nhà Ma Ông Kẹ', `Ông Kẹ giấu sáu lồng đèn cá chép của đám nhỏ. Tìm đủ rồi ra cửa. Vách nhà đổi chỗ mỗi lần vào.${cu ? ` Kỷ lục của bạn: ${cu} điểm.` : ''}`, [{ text: 'Vào một mình', note: 'Ba trái tim, một cây đèn pin', tag: 'Vào', act: () => { w.closePicker(); this.vao(1 + Math.floor(Math.random() * 1e6), ''); } }, ...(c ? [{ text: 'Rủ cả phòng', note: 'Chung một căn nhà, ai tìm được đèn cũng tính cho cả nhóm', tag: 'Rủ', act: () => { w.closePicker(); w.vui.chung.maRu(); } }] : [])]);
  }
  vao(n: number, chu: string) {
    const w = this.w; if (this.van) return; if (w.busyNow || w.vui.sung.fighting) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào.'); if (w.driving) w.leave(); w.vui.sung.toggle(false); this.daChoi = Math.max(this.daChoi, n);
    this.dung(); const m = dungNha(n); this.xep(m, n); this.van = { n, chu, m, ma: dungMa(n), tim: NM.tim, pin: 100, den: true, nap: -1, lay: 0, minh: 0, che: 5, t: 0, xa: 0, lac: 0, tieng: 0, het: false };
    w.fade('Két... két... két...', () => { if (!this.van) return; this.cu = w.d.view.distance; w.d.view.lech = 1.15; w.d.world.vachMa = (x, z) => !!this.van && vuongNha(this.van.m, x, z, 0.16); this.veCua(); w.d.view.pitch = 0.3; w.d.sound.door(); w.d.ui.toast('Xoay chuột để rọi đèn, F tắt mở. Ma Ú Oà bị rọi là bỏ chạy, còn nghe tiếng chân thình thịch thì trốn vào tủ.', 7); });
  }
  private veCua() { this.w.warp(VX, VZ + 1.2, Math.PI, NM.y + 0.5); this.w.d.view.yaw = 0; }
  private ra(thoat: boolean, loi = '') {
    const v = this.van, w = this.w; if (!v || v.het) return; v.het = true; const so = this.dem(v.lay), score = diemNM(so, v.tim, thoat), cu = w.state.rong.games['nha-ma'] ?? 0;
    w.fade(thoat ? 'Ra ngoài rồi, hú hồn!' : 'Chạy ra ngoài', () => {
      this.van = null; w.d.player.busy = false; w.d.player.body3d.visible = true; w.d.world.vachMa = null; w.d.view.distance = this.cu; w.d.view.lech = 0; w.warp(CUA.x + Math.sin(NHA_NM.ry) * 1.4, CUA.z + Math.cos(NHA_NM.ry) * 1.4, NHA_NM.ry); const truoc = w.state.coins;
      if (score) { w.send({ type: 'tro-choi', id: 'nha-ma', score }); if (thoat) { w.d.sound.win(); w.celebrate(); } w.reward(thoat ? 'Đem đủ lồng đèn về cho đám nhỏ!' : `Tìm được ${so} trên ${NM.den} lồng đèn`, w.state.coins - truoc, `${score} điểm · ${score > cu ? 'Kỷ lục mới!' : `kỷ lục ${cu}`}`); } else w.d.ui.toast(loi || 'Lần sau rọi đèn cho kỹ nhé.', 3);
    });
  }
  private dem = (b: number) => { let s = 0; for (let i = 0; i < NM.den; i++) s += (b >> i) & 1; return s; };
  /** Tủ hoặc cửa đang ở sát bên. */
  private gan(): { tu: number; cua: boolean } { const v = this.van!, p = this.w.d.player.pos; return { tu: v.m.tu.findIndex(([x, z]) => Math.hypot(x - p.x, z - p.z) < 2.3), cua: Math.hypot(p.x - VX, p.z - VZ - 1.6) < 2.4 }; }
  hook() {
    const v = this.van; if (!v || v.het || !this.trong) return !!v; const { player, sound } = this.w.d; if (v.nap >= 0) { const [x, z, h] = v.m.tu[v.nap]; v.nap = -1; player.busy = false; player.body3d.visible = true; this.w.warp(x + Math.sin(h) * 1.2, z + Math.cos(h) * 1.2, h, NM.y + 0.5); sound.door(); return true; }
    const g = this.gan(); if (g.tu >= 0) { v.nap = g.tu; player.busy = true; sound.door(); return true; }
    if (g.cua) { if (this.dem(v.lay) === NM.den) this.ra(true); else this.w.picker('Bỏ cuộc hả?', `Mới tìm được ${this.dem(v.lay)} trên ${NM.den} lồng đèn.`, [{ text: 'Ở lại tìm tiếp', tag: 'Ở lại', act: () => this.w.closePicker() }, { text: 'Ra ngoài', note: 'Vẫn tính điểm các lồng đèn đã tìm', tag: 'Ra', act: () => { this.w.closePicker(); this.ra(false); } }]); } return true;
  }
  hud() {
    const v = this.van; if (!v || !this.trong) return null; const so = this.dem(v.lay), p = this.w.d.player.pos, g = this.gan(), xa = Math.min(...v.m.den.map(([x, z], i) => ((v.lay >> i) & 1 ? 99 : Math.hypot(x - p.x, z - p.z))));
    return `${'♥'.repeat(v.tim)}${'♡'.repeat(NM.tim - v.tim)} · lồng đèn ${so}/${NM.den} · pin ${Math.round(v.pin)}% · ${v.nap >= 0 ? 'đang trốn, E chui ra' : g.tu >= 0 ? 'E trốn vào tủ' : so === NM.den ? (g.cua ? 'E mở cửa' : 'chạy ra cửa!') : g.cua ? 'E bỏ cuộc' : `đèn gần nhất cách ${Math.round(xa)} m`}`;
  }
  /** Gửi cho bạn bè: phần của mình, và lũ ma nếu máy này giữ nhà. */
  get tin() { const v = this.van; return v && this.trong ? [v.n, Math.round((this.w.d.view.yaw + Math.PI) * 100) / 100, v.den ? 1 : 0, v.nap >= 0 ? 1 : 0, this.w.d.player.body.speed > 6 ? 1 : 0, v.minh] : v ? [v.n, 0, 0, 1, 0, 0] : null; }
  get goi() { const v = this.van; return v && !v.chu ? goiMa(v.ma) : null; }
  nghe(g: unknown) { const v = this.van; if (v?.chu && moMa(v.ma, g)) v.xa = 0; }

  private hu(k: number) {
    const v = this.van!, w = this.w, p = w.d.player.pos, q = v.ma[k]; if (v.che > 0 || v.nap >= 0 || v.het) return; v.tim--; v.che = 5; v.lac = 0.9; w.d.sound.bad(); w.d.sound.boom(); w.shout(k === 3 ? 'BẮT ĐƯỢC RỒI NHA!' : KEU[Math.floor(Math.random() * KEU.length)], this.con[k].position); q.tt = 'cuoi'; q.t = 3.4; q.h = Math.atan2(p.x - q.x, p.z - q.z);
    if (v.tim <= 0) { setTimeout(() => this.ra(false, 'Bị hù chạy mất dép!'), 1100); return; } w.d.ui.toast(`Giật cả mình! Còn ${v.tim} trái tim, chạy lẹ đi!`, 2.6);
  }
  update(dt: number, time: number) {
    const { player, world, input, sound, view, ui } = this.w.d, b = player.body, trong = b.y > CAO_MA;
    if (trong !== this.trong) { this.trong = trong; world.group.visible = !trong; this.nha.visible = trong; document.body.classList.toggle('space', trong); }
    const v = this.van; if (!trong || !v) return; v.t += dt; v.che = Math.max(0, v.che - dt); v.lac = Math.max(0, v.lac - dt);
    if (v.nap < 0) { [b.x, b.z] = trongNha(v.m, b.x, b.z); } else { const [x, z, h] = v.m.tu[v.nap]; player.hold(x, NM.y, z, h); player.body3d.visible = false; }
    if (input.hit('KeyF') && !this.w.busy) { v.den = !v.den && v.pin > 3; sound.shutter(); } if (v.den && v.nap < 0) { v.pin -= dt * 2.6; if (v.pin <= 0) { v.pin = 0; v.den = false; ui.toast('Đèn pin hết hơi rồi, chờ nó sạc lại chút.', 2.6); } } else v.pin = Math.min(100, v.pin + dt * 9);
    view.distance = Math.min(view.distance, 5.2); const ban = this.banBe(), h = view.yaw + Math.PI, den = v.den && v.nap < 0;
    // Lồng đèn: ai lấy cũng tính cho cả nhóm.
    v.m.den.forEach(([x, z], i) => { if (!((v.lay >> i) & 1) && v.nap < 0 && Math.hypot(x - b.x, z - b.z) < 1.5) { v.minh |= 1 << i; } }); const cu = v.lay; v.lay |= v.minh; for (const f of ban) v.lay |= f.lay; if (v.lay !== cu) { sound.good(); const so = this.dem(v.lay), moi = v.lay & ~cu, ai = moi & v.minh ? '' : ban.find((f) => f.lay & moi)?.ten; ui.toast(so === NM.den ? 'Đủ sáu lồng đèn! Chạy về cửa đỏ!' : `${ai ? `${ai} tìm được` : 'Tìm được'} lồng đèn thứ ${so}. Ông Kẹ bắt đầu nôn rồi đó.`, 3); }
    this.long.forEach((m, i) => { const con = !((v.lay >> i) & 1); m.visible = this.quang[i].visible = con; m.rotation.y = time * 0.9 + i; m.position.y = NM.y + 0.42 + Math.sin(time * 2 + i) * 0.1; this.quang[i].scale.setScalar(1 + Math.sin(time * 3 + i) * 0.12); });
    // Lũ ma: máy giữ nhà tính, máy khác trượt theo chỗ được báo.
    const minh: Khach = { id: '', x: b.x, z: b.z, h, den, nap: v.nap >= 0 || v.che > 0 || Math.hypot(b.x - VX, b.z - VZ) < 2.6, on: b.speed };
    if (!v.chu) { for (const e of chayMa(v.m, v.ma, [minh, ...ban.map((f) => ({ id: f.id, x: f.x, z: f.z, h: f.h, den: f.den, nap: f.nap || Math.hypot(f.x - VX, f.z - VZ) < 2.6, on: f.chay ? 7.6 : 3 }))], this.dem(v.lay), dt)) if (!e.ai) this.hu(e.ma); }
    else { if ((v.xa += dt) > 6) { v.chu = ''; for (const q of v.ma) q.toi = null; } const k = 1 - Math.exp(-dt * 9); v.ma.forEach((q, i) => { if (q.ox !== undefined) { q.x += (q.ox - q.x) * k; q.z += (q.oz! - q.z) * k; } if (!minh.nap && q.tt !== 'so' && Math.hypot(q.x - b.x, q.z - b.z) < 1.1) this.hu(i); }); }
    let gan = 99; v.ma.forEach((q, i) => {
      const m = this.con[i], ke = i === 3, so = q.tt === 'so', cuoi = q.tt === 'cuoi', nhun = ke ? Math.abs(Math.sin(time * (q.tt === 'duoi' ? 9 : 4.5))) * 0.14 : 0.28 + Math.sin(time * 2.4 + i * 2) * 0.13, d = Math.hypot(q.x - b.x, q.z - b.z); if (q.tt === 'duoi' || ke) gan = Math.min(gan, d);
      m.position.set(q.x, NM.y + nhun + (cuoi ? Math.abs(Math.sin(time * 11)) * 0.3 : 0), q.z); m.rotation.set(q.tt === 'duoi' ? 0.22 : 0, q.h, ke ? Math.sin(time * (q.tt === 'duoi' ? 9 : 4.5)) * 0.09 : so ? Math.sin(time * 26) * 0.12 : Math.sin(time * 1.7 + i) * 0.07); m.scale.setScalar((ke ? 0.95 : 1) * (cuoi ? 1.25 : so ? 0.82 : 1));
    });
    const kx = v.ma[3], dk = Math.hypot(kx.x - b.x, kx.z - b.z); if (dk < 20 && (v.tieng -= dt) <= 0) { v.tieng = kx.tt === 'duoi' ? 0.36 : 0.72; if (dk < 8) sound.boom(); else sound.tickTock(); }
    // Đèn pin rọi theo hướng nhìn, thấy cả luồng sáng của bạn bè.
    const doc = Math.max(-0.35, Math.min(0.5, view.pitch - 0.12)), yeu = v.pin < 15 && Math.sin(time * 31) > 0.3 ? 0.35 : 1; this.pin.visible = den; this.pin.intensity = 90 * yeu; this.pin.position.set(b.x + Math.sin(h) * 0.35, NM.y + 1.25, b.z + Math.cos(h) * 0.35); this.pin.target.position.set(b.x + Math.sin(h) * 8, NM.y + 1.25 - Math.tan(doc) * 5, b.z + Math.cos(h) * 8);
    const tia = [{ x: b.x, z: b.z, h, den, y: doc }, ...ban.map((f) => ({ ...f, den: f.den && !f.nap, y: 0.1 }))]; this.luong.forEach((q, i) => { const f = tia[i]; q.visible = !!f?.den; if (!q.visible) return; q.position.set(f.x + Math.sin(f.h) * 0.3, NM.y + 1.25, f.z + Math.cos(f.h) * 0.3); q.rotation.set(f.y * 0.6, f.h, 0, 'YXZ'); });
    (this.cua0.material as T.MeshBasicMaterial).opacity = this.dem(v.lay) === NM.den ? 0.55 + Math.sin(time * 6) * 0.35 : 0.12; if (gan < 7 && v.nap < 0) view.camera.position.add(W.set(0, Math.sin(time * 40) * 0.012 * (7 - gan) / 7, 0)); if (v.lac > 0) view.camera.position.addScaledVector(UP, Math.sin(time * 70) * v.lac * 0.12);
  }
}
