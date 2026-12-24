import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { DO_PK, DT, RO } from '../data/the-thao';
import { Person } from '../entities/Person';
import { bigHeight } from '../shared/dia-hinh';
import { bongRo, buocPk, buocRo, buocTruot, choRo, CHO_NEM, danhPk, diemPk, diemRo, diemTruot, donBong, GIAY_RO, lucChuan, MANG, matMang, MOI_CHO, moiPk, moiPkMang, nhanPk, type TinPk, moiRo, moiTruot, NGON, PK, type Bong, type Ro, type TranPk, type Truot, VUA } from '../shared/the-thao';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), KEP = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), QUAY = Math.PI;
/** Đảo Thể Thao: đánh pickleball với ba đối thủ, ném bóng rổ ba điểm, trượt ván máng chữ U. */
export class TheThao implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Đánh pickleball', note: 'Ba đối thủ, ai tới bảy điểm trước thì thắng', x: DT.pk.x, z: DT.pk.z + 10.6, game: 'pickleball' },
    { name: 'Ném bóng rổ ba điểm', note: 'Hai mươi quả trong sáu mươi giây, thả tay đúng vạch xanh', x: DT.br.x, z: DT.br.z + 5, game: 'bong-ro' },
    { name: 'Trượt ván máng chữ U', note: 'Nhún lấy đà, bay lên thì xoay, lật, nắm ván', x: DT.vt.x - 6.5, z: DT.vt.z, game: 'truot-van' },
  ];
  pk: TranPk | null = null; ro: Ro | null = null; van: Truot | null = null;
  /** Chơi với bạn bè: cuộc số mấy, mình là người thứ mấy; `bong` gửi cú đánh pickleball sang máy bên kia. */
  chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number; person: Person }[] = () => []; guiBong: (n: number, t: TinPk) => void = () => {}; private gap = 0; private vang = 0; private doiVot: { p: Person; vot: T.Mesh } | null = null;
  private het = 0; private dem = 0; private quit = -9; private huong = 0; private pha = 0; private cu: [number, number] = [0, 0]; private may = new T.Vector3(); private nhin = new T.Vector3();
  private ypk = bigHeight(DT.pk.x, DT.pk.z) + 0.06; private ybr = bigHeight(DT.br.x, DT.br.z) + 0.06; private yvt = bigHeight(DT.vt.x, DT.vt.z) + 0.02;
  private bong = soloMesh('pk-bong'); private bongM: T.Mesh; private dich: T.Mesh; private vot = soloMesh('pk-vot', '#38c6d8'); private doi: Person[] = []; private dan: { p: Person; vot: T.Mesh }[] = []; private banDan: Bong = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0 }; private bongDan = soloMesh('pk-bong'); private ai2 = 0; private xem: Person[] = [];
  private bongRo = soloMesh('br-bong', '#e8722a'); private roGia: T.Mesh[] = []; private vanM = soloMesh('vt-van', '#ff5fa8'); private bang = document.createElement('div'); private thanh = document.createElement('div');
  constructor(private w: TheGioi) {
    const l = [...looksFor('the-thao')], bien = bangDen('ĐẢO THỂ THAO', '#ff8a2e', 8.6, 1.7); bien.position.set(DT.nha.x, bigHeight(DT.nha.x, DT.nha.z) + 5.05, DT.nha.z - 5.7); bien.rotation.y = QUAY; this.group.add(bien);
    this.bongM = new T.Mesh(new T.CircleGeometry(0.11, 14).rotateX(-QUAY / 2), new T.MeshBasicMaterial({ color: '#10202a', transparent: true, opacity: 0.45, depthWrite: false })); this.dich = new T.Mesh(new T.RingGeometry(0.32, 0.42, 26).rotateX(-QUAY / 2), new T.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.85, depthWrite: false }));
    this.bong.scale.setScalar(1.25); this.bongDan.scale.setScalar(1.25); this.group.add(this.bong, this.bongM, this.dich, this.bongDan, this.bongRo, this.vanM);
    DO_PK.forEach((d, i) => { const p = new Person({ ...l[(i * 4 + 1) % l.length], top: d.mau, hat: i === 2 ? 'khan' : 'luoi-trai', hatColor: '#fbf7ee' }), v = soloMesh('pk-vot', d.mau); p.cam(v); this.doi.push(p); this.group.add(p); });
    for (let i = 0; i < 2; i++) { const p = new Person(l[(i * 5 + 2) % l.length]), v = soloMesh('pk-vot', ['#ffb347', '#8f6bff'][i]); p.cam(v); this.dan.push({ p, vot: v }); this.group.add(p); }
    for (let i = 0; i < 6; i++) { const p = new Person(l[(i * 3) % l.length]), x = DT.pk.x + 6.2 + (i % 2) * 0.9, z = DT.pk.z - 6 + i * 2.3; p.position.set(x, bigHeight(x, z), z); p.rotation.y = -QUAY / 2; this.xem.push(p); this.group.add(p); }
    for (let i = 0; i < 4; i++) { const b = soloMesh('br-bong', i === 3 ? '#ffd23f' : '#e8722a'); this.roGia.push(b); this.group.add(b); }
    this.bang.className = 'bangky'; this.thanh.className = 'lucgon thevat'; this.thanh.innerHTML = '<i></i><b></b>'; this.bang.hidden = this.thanh.hidden = true; document.body.append(this.bang, this.thanh); this.don();
  }
  get busy() { return !!(this.pk || this.ro || this.van); }
  things(): Thing[] {
    const w = this.w, p = w.d.player.pos, r: Thing[] = []; if (this.busy || w.driving || Math.hypot(p.x - DT.x, p.z - DT.z) > 90) return r; const them = (x: number, z: number, reach: number, label: string, act: () => void) => { if (Math.hypot(p.x - x, p.z - z) < reach) r.push({ x, z, reach, weight: 1, label, act }); };
    them(DT.pk.x, DT.pk.z + 6, 6, 'Đánh pickleball', () => this.menu()); them(DT.br.x, DT.br.z, 7.5, 'Ném bóng rổ', () => this.vaoRo()); them(DT.vt.x, DT.vt.z, 7.4, 'Trượt ván', () => this.vaoVan()); return r;
  }
  hud() {
    const g = this.pk, r = this.ro, v = this.van;
    if (g?.mang && !g.xong && !this.gap) return 'Đợi bạn kia vào sân...'; if (g) return g.xong ? (g.diem[0] > g.diem[1] ? 'Thắng rồi!' : 'Thua mất rồi!') : g.pha === 'nghi' ? g.loi : g.pha === 'giao' ? (g.giao ? 'Đối thủ sắp giao bóng...' : 'Tới lượt bạn giao: bấm Space') : 'WASD chạy · Space đánh · Shift bỏ nhỏ · giữ A D để nhắm góc';
    if (r) return this.dem > 0 ? `Chuẩn bị... ${Math.ceil(this.dem)}` : `Giữ Space rồi thả ở vạch xanh · ${Math.max(0, Math.ceil(GIAY_RO - r.t))} giây · ${r.diem} điểm${r.chuoi > 2 ? ` · ${r.chuoi} quả liền` : ''}`;
    if (v) return this.dem > 0 ? `Đứng vững nghen... ${Math.ceil(this.dem)}` : v.te > 0 ? 'Úi da! Đứng dậy nào' : v.bay ? 'A D xoay · W lật ván · S nắm ván, nhớ đáp cho kịp' : `Space nhún ở đáy máng · ${Math.max(0, Math.ceil(MANG.giay - v.t))} giây · ${v.diem} điểm`; return null;
  }
  hook() { if (!this.busy) return false; const t = performance.now() / 1000; if (this.het) return true; if (t - this.quit < 2) { this.dong(); this.w.d.ui.toast('Nghỉ xả hơi chút nha!'); } else { this.quit = t; this.w.d.ui.toast('Bấm E lần nữa để nghỉ chơi.', 2); } return true; }
  private mo(film: (c: T.PerspectiveCamera) => void) { const { player, view, input, sound } = this.w.d; if (this.w.busyNow) { this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); return false; } this.w.vui.sung.toggle(false); player.busy = true; input.free = false; this.het = 0; this.quit = -9; this.dem = 2; this.may.copy(view.camera.position); this.nhin.copy(player.pos).y += 1.2; view.film = film; sound.whistle(); return true; }
  private don() { this.bong.visible = this.bongM.visible = this.dich.visible = this.vanM.visible = false; this.bongRo.position.set(DT.br.x + 3, this.ybr + 0.12, DT.br.z - 1); for (let i = 0; i < 4; i++) this.roGia[i].position.set(DT.br.x + 6.6 + (i - 1.5) * 0.2, this.ybr + 0.87, DT.br.z + 5.4 - (i - 1.5) * 0.17); }
  private dong() {
    const { player, view } = this.w.d, x = this.pk ? DT.pk.x : this.ro ? DT.br.x : DT.vt.x - 6.8, z = this.pk ? DT.pk.z + 9.8 : this.ro ? DT.br.z + 4 : DT.vt.z; const huong = this.van ? 1.5 : QUAY; this.pk = this.ro = this.van = null; this.chung = null; this.doiVot?.vot.removeFromParent(); this.doiVot = null; view.film = null; player.busy = false; player.body3d.rotation.set(0, 0, 0); player.body3d.position.set(0, 0, 0); this.vot.removeFromParent(); this.bang.hidden = this.thanh.hidden = true; this.don(); this.w.warp(x, z, huong);
  }
  private thuong(id: string, score: number, ten: string, dep: boolean) { const w = this.w, cu = w.state.rong.games[id] ?? 0, xu = w.state.coins; if (score) w.send({ type: 'tro-choi', id, score }); if (dep) { w.celebrate(); w.d.sound.win(); } else w.d.sound.bad(); w.reward(ten, w.state.coins - xu, score > cu ? `${score} điểm, kỷ lục mới!` : `${score} điểm, kỷ lục ${cu}`); }
  private quay(c: T.PerspectiveCamera, x: number, y: number, z: number, a: number, b: number, d: number, k: number, fov = 50) { this.may.lerp(V.set(x, y, z), k); this.nhin.lerp(V.set(a, b, d), k * 1.3); c.position.copy(this.may); c.lookAt(this.nhin); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }

  // ===== PICKLEBALL =====
  vaoChungPk(n: number, lan: number) { this.w.warp(DT.pk.x, DT.pk.z + (lan ? -9.8 : 9.8), lan ? 0 : QUAY); this.vaoPk(0); if (!this.pk) return; this.pk = moiPkMang(lan ? 1 : 0); this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.gap = this.vang = 0; this.ghiPk(); }
  vaoChungRo(n: number, lan: number, qua: number) { this.w.warp(DT.br.x, DT.br.z + 4, QUAY); this.vaoRo(); if (!this.ro) return; this.ro = moiRo(lan); this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.dem = Math.max(0.5, 9 - qua); this.bang.hidden = false; }
  goi(): unknown[] | null { const c = this.chung, g = this.pk, r = this.ro; return !c ? null : g ? ['pk', c.n, c.lan, g.diem[0], g.diem[1], g.xong ? 1 : 0, []] : r ? ['br', c.n, c.lan, r.diem, r.vao, r.xong ? 1 : 0, []] : null; }
  nhanBong(n: number, t: TinPk) { const g = this.pk, { sound } = this.w.d; if (!g || this.chung?.n !== n) return; const k = nhanPk(g, t); if (k === 'doi') sound.wood(); else if (k === 'diem') sound.good(); else if (k === 'thua') sound.bad(); }
  private menu() { const w = this.w, hon = w.state.rong.games.pickleball ?? 0; w.picker('Sân pickleball', 'Ai tới bảy điểm trước thì thắng. Đứng trong ô cam sát lưới (gọi là bếp) thì phải chờ bóng nảy một cái mới được đánh.', DO_PK.map((d, i) => ({ text: d.ten, note: `${d.loi}${hon < [0, 58, 70][i] ? ` · cần ${[0, 58, 70][i]} điểm pickleball` : ''}`, tag: 'Đấu', off: hon < [0, 58, 70][i], act: () => { w.closePicker(); this.vaoPk(i); } }))); }
  vaoPk(i: number) { if (!this.mo((c) => { const g = this.pk; if (g) { const s = this.chung?.lan ? -1 : 1; this.quay(c, DT.pk.x + g.me.x * 0.45 * s, this.ypk + 5.3, DT.pk.z + 12.6 * s, DT.pk.x + g.me.x * 0.2 * s, this.ypk + 0.4, DT.pk.z - 0.8 * s, 0.1); } })) return; this.pk = moiPk(i); this.dem = 0; this.w.d.player.body3d.cam(this.vot); this.cu = [0, 0]; this.ghiPk(); this.bang.hidden = false; }
  private ghiPk() { const g = this.pk!; this.bang.textContent = `Pickleball, tới ${PK.het}\nBạn: ${g.diem[0]}\n${this.tenDoi}: ${g.diem[1]}\nPha dài nhất: ${g.day} cú`; }
  private get tenDoi() { const g = this.pk!; return g.mang ? this.banBe(this.chung?.n ?? 0)[0]?.ten ?? 'Bạn bè' : DO_PK[g.do].ten; }
  private chayPk(dt: number, time: number) {
    const g = this.pk!, { input, player, sound } = this.w.d; if (input.hit('KeyX')) return this.dong(); const phia = this.chung?.lan ? -1 : 1, ban = g.mang ? this.banBe(this.chung?.n ?? 0)[0] : undefined;
    if (g.mang && !g.xong) { // Chờ bạn vào sân; bạn đã vào rồi mà rời đi thì nghỉ trận.
      if (ban) { if (!this.gap) this.ghiPk(); this.gap = 1; this.vang = 0; if (this.doiVot?.p !== ban.person) { this.doiVot?.vot.removeFromParent(); this.doiVot = { p: ban.person, vot: soloMesh('pk-vot', '#ff8a2e') }; ban.person.cam(this.doiVot.vot); } } else if ((this.vang += dt) > (this.gap ? 4 : 45)) { this.w.d.ui.toast(this.gap ? 'Bạn kia rời sân rồi, trận dừng ở đây.' : 'Chờ hoài không thấy ai vào sân.', 3); return this.dong(); }
      if (!ban) g.t = 0; }
    const mx = +input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft'), mz = +input.down('KeyS', 'ArrowDown') - +input.down('KeyW', 'ArrowUp'); this.huong += (mx - this.huong) * Math.min(1, dt * 9);
    if (g.xong) { if ((this.het += dt) > 2.2) { const thang = g.diem[0] > g.diem[1], s = !g.mang ? diemPk(g) : thang ? 60 + (PK.het - g.diem[1]) * 2 : 30, ten = this.tenDoi, ti = `${g.diem[0]}-${g.diem[1]}`; this.dong(); this.thuong('pickleball', s, thang ? `Thắng ${ten} ${ti}!` : `Thua ${ten} ${ti}`, thang); return; } }
    else {
      const manh = input.hit('Space') || input.clicked, nhe = [input.hit('ShiftLeft'), input.hit('ShiftRight')].includes(true); if ((manh || nhe) && (!g.mang || ban)) { const k = danhPk(g, nhe && !manh, this.huong, Math.random); if (k === 'giao') sound.wood(); else if (k === 'dep') { sound.wood(); sound.tickTock(); } else if (k === 'duoc') sound.wood(); else if (k === 'bep') sound.bad(); else if (g.pha === 'choi') g.vung[0] = 1; }
      const e = buocPk(g, mx, mz, dt, Math.random); if (e === 'nay') sound.tickTock(); else if (e === 'doi' || e === 'giao') sound.wood(); else if (e === 'diem') sound.good(); else if (e === 'thua') sound.bad();
      if (g.diem[0] !== this.cu[0] || g.diem[1] !== this.cu[1]) { this.cu = [...g.diem]; this.ghiPk(); if (g.xong) sound.boom(); }
    }
    if (g.tin) { if (this.chung) this.guiBong(this.chung.n, g.tin); g.tin = null; }
    const X = DT.pk.x, Z = DT.pk.z, y = this.ypk, b = g.bong, di = Math.hypot(mx, mz) > 0 && !g.xong && (g.pha !== 'giao' || !!g.giao); this.pha += (di ? 9 : 0) * dt;
    player.hold(X + g.me.x * phia, y, Z + g.me.z * phia, phia > 0 ? QUAY : 0, false, (q) => { q.pose(this.pha, di ? 0.8 : 0); q.vot(g.vung[0]); });
    if (!g.mang) { const d = this.doi[g.do], dx = X + g.doi.x - d.position.x, dz = Z + g.doi.z - d.position.z, chay = Math.hypot(dx, dz) > 0.012; d.position.set(X + g.doi.x, y, Z + g.doi.z); d.rotation.y = 0; if (g.xong && g.diem[1] > g.diem[0]) d.wave(time); else { d.pose(time * 9, chay ? 0.75 : 0); d.vot(g.vung[1]); } } else if (ban && g.vung[1] > 0) ban.person.vot(g.vung[1]);
    this.bong.visible = this.bongM.visible = true; this.bong.position.set(X + b.x * phia, y + b.y, Z + b.z * phia); this.bong.rotation.x += dt * 9; this.bongM.position.set(X + b.x * phia, y + 0.02, Z + b.z * phia);
    // Vòng vàng báo chỗ nên đứng đón khi bóng bay về phía mình.
    this.dich.visible = g.pha === 'choi' && g.ai === 1; if (this.dich.visible) { const [a, c] = donBong(b); this.dich.position.set(X + a * phia, y + 0.025, Z + Math.max(0.4, c) * phia); const gan = Math.hypot(b.x - g.me.x, b.z - g.me.z) < PK.tam && b.y < 2.4 && (g.nay > 0 || g.me.z > PK.bep); (this.dich.material as T.MeshBasicMaterial).color.set(gan ? '#58ff8a' : '#fff27a'); }
  }

  // ===== BÓNG RỔ =====
  vaoRo() { if (!this.mo((c) => { const r = this.ro; if (!r) return; const q = CHO_NEM[choRo(r)], l = Math.hypot(q.x - RO.x, q.z - RO.z), a = (q.x - RO.x) / l, b = (q.z - RO.z) / l; this.quay(c, DT.br.x + q.x + a * 4.4 + b * 1.3, this.ybr + 3.3, DT.br.z + q.z + b * 4.4 - a * 1.3, DT.br.x + RO.x, this.ybr + 2.5, DT.br.z + RO.z, 0.08); })) return; this.ro = moiRo(); this.thanh.classList.remove('thang'); this.thanh.hidden = false; }
  private chayRo(dt: number) {
    const r = this.ro!, { input, player, sound } = this.w.d; if (input.hit('KeyX')) return this.dong(); const X = DT.br.x, Z = DT.br.z, tren = V.set(X, this.ybr + 3.9, Z + RO.z).clone(), ban = this.chung ? this.banBe(this.chung.n) : []; if (this.chung) this.bang.textContent = `Thi ném ba điểm\n${[{ ten: 'Bạn', a: r.diem, b: r.vao }, ...ban].sort((a, b) => b.a - a.a).map((f) => `${f.ten}: ${f.a} (vào ${f.b})`).join('\n')}`;
    if (this.dem > 0) this.dem -= dt; else if (r.xong) { if ((this.het += dt) > 1.6 && (this.het > 14 || ban.every((f) => f.c))) { const s = diemRo(r), n = r.vao, hang = 1 + ban.filter((f) => f.a > r.diem).length, dong = ban.length + 1; this.dong(); this.thuong('bong-ro', s, `Vào ${n}/${CHO_NEM.length * MOI_CHO} quả${dong > 1 ? `, hạng ${hang}/${dong}` : ''}`, dong > 1 ? hang === 1 : n >= 12); return; } }
    else { const k = buocRo(r, input.down('Space') || input.mouse, dt, Math.random); if (k === 'nem') sound.squirt(); else if (k === 'xoet') { sound.good(); this.w.shout(r.chuoi > 2 ? `Xoẹt! ${r.chuoi} quả liền` : 'Xoẹt!', tren); } else if (k === 'vao') { sound.coin(); this.w.shout('Vô rồi!', tren); } else if (k === 'truot') { sound.kick(); this.w.shout('Đập vành!', tren); } }
    const cho = choRo(r), q = CHO_NEM[cho], h = Math.atan2(RO.x - q.x, RO.z - q.z), b = r.bay, giu = r.giu ? Math.min(1, r.luc * 1.4) : b && b.t < 0.3 ? 1.35 : 0, nhay = b && b.t < 0.42 ? Math.sin((b.t / 0.42) * QUAY) * 0.35 : 0;
    player.hold(X + q.x, this.ybr + nhay, Z + q.z, h, false, (p) => { p.pose(0, 0); p.nem(giu); }); if (b) { const [x, y, z] = bongRo(b); this.bongRo.position.set(X + x, this.ybr + y, Z + z); this.bongRo.rotation.x -= dt * 8; } else this.bongRo.position.set(X + q.x + Math.sin(h) * 0.36, this.ybr + 1.05 + giu * 1.0, Z + q.z + Math.cos(h) * 0.36); this.bongRo.visible = true; const vang = b ? b.vang : r.qua === MOI_CHO - 1; this.mauBong(vang);
    this.roGia.forEach((m, i) => { m.visible = !r.xong && i >= r.qua + (b ? 0 : 1) && r.cho < 5; m.position.set(X + q.x + Math.cos(h) * 1.1 + Math.sin(h) * (i - 1.5) * 0.27, this.ybr + 0.13, Z + q.z - Math.sin(h) * 1.1 + Math.cos(h) * (i - 1.5) * 0.27); });
    this.thanh.hidden = r.xong || this.dem > 0; const c = lucChuan(cho) / 1.12; this.thanh.style.background = `linear-gradient(90deg,#3a4660 0 ${(c - VUA) * 100}%,#ffc93a ${(c - VUA) * 100}% ${(c - NGON) * 100}%,#3fd07a ${(c - NGON) * 100}% ${(c + NGON) * 100}%,#ffc93a ${(c + NGON) * 100}% ${(c + VUA) * 100}%,#3a4660 ${(c + VUA) * 100}%)`; (this.thanh.children[1] as HTMLElement).style.left = `${KEP(r.luc / 1.12, 0, 1) * 100}%`;
  }
  private vangCu = false;
  private mauBong(vang: boolean) { if (vang === this.vangCu) return; this.vangCu = vang; const c = new T.Color(vang ? '#ffd23f' : '#e8722a'), a = this.bongRo.geometry.getAttribute('iTint') as T.BufferAttribute; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; }

  // ===== MÁNG TRƯỢT =====
  vaoVan() { if (!this.mo((c) => { const v = this.van; if (!v) return; const m = matMang(v.u), y = v.bay ? MANG.r + v.bay.y : m.y; this.quay(c, DT.vt.x - 11.5, this.yvt + 3.6 + y * 0.35, DT.vt.z + m.z * 0.35, DT.vt.x, this.yvt + 1.5 + y * 0.55, DT.vt.z + m.z * 0.55, 0.12, 54); })) return; this.van = moiTruot(); this.vanM.visible = true; }
  private chayVan(dt: number) {
    const v = this.van!, { input, player, sound } = this.w.d; if (input.hit('KeyX')) return this.dong(); const b2 = (a: string, c: string) => { const p = input.hit(a), q = input.hit(c); return p || q; };
    if (this.dem > 0) this.dem -= dt; else if (v.xong) { if ((this.het += dt) > 1.4) { const s = diemTruot(v), cao = v.cao; this.dong(); this.thuong('truot-van', s, `Bay cao nhất ${cao.toFixed(1).replace('.', ',')} mét`, s >= 60); return; } }
    else {
      const cu = v.diem, k = buocTruot(v, { day: input.hit('Space') || input.clicked, trai: b2('KeyA', 'ArrowLeft'), phai: b2('KeyD', 'ArrowRight'), lat: b2('KeyW', 'ArrowUp'), nam: input.down('KeyS', 'ArrowDown') }, dt), o = matMang(v.u), tren = V.set(DT.vt.x, this.yvt + o.y + 2.6, DT.vt.z + o.z).clone();
      if (k === 'day') { sound.kick(); } else if (k === 'hut') sound.tickTock(); else if (k === 'bay') sound.squirt(); else if (k === 'te') { sound.bad(); sound.boom(); this.w.shout('Té rồi!', tren); } else if (k === 'dap') { sound.wood(); if (v.diem > cu) { sound.good(); this.w.shout(`${v.cuoi}! +${v.diem - cu}`, tren); } }
    }
    // Ván vuông góc với mặt máng; người đứng nghiêng theo, xoay quanh thân khi bay.
    const m = matMang(v.u), bay = v.bay, y = this.yvt + (bay ? MANG.r + bay.y : m.y), z = DT.vt.z + m.z, a = bay ? Math.sign(v.u) * (QUAY / 2) * Math.max(0.25, 1 - bay.y * 0.35) : m.a, te = v.te > 0 ? Math.min(1, (1.5 - v.te) / 0.3) : 0, n = this.vanM; n.position.set(DT.vt.x, te ? this.yvt + 0.03 : y, te ? DT.vt.z + m.z * 0.3 : z); n.rotation.set(-a * (te ? 0 : 1), 0, 0, 'XYZ'); n.rotateY(v.xoay); n.rotateZ(v.lat);
    const len = Math.sin(a) * 0.13; player.hold(DT.vt.x, te ? this.yvt + 0.1 : y + Math.cos(a) * 0.13, te ? DT.vt.z + m.z * 0.3 : z - len, 0, false, (q) => { q.rotation.set(0, 0, 0, 'XYZ'); if (te) { q.rotation.x = -te * 1.4; q.pose(0, 0); return; } q.rotation.set(-a, 0, 0, 'XYZ'); q.rotateY(QUAY / 2 + v.xoay); q.truot(bay ? (v.muc.nam ? 1 : 0.55) : v.bay2 > 0 ? 0.8 : 0.25); if (bay && v.muc.lat * QUAY * 2 - v.lat > 0.1) q.translateY(0.25); });
  }

  update(dt: number, time: number) {
    const { player } = this.w.d, p = player.pos, xa = Math.hypot(p.x - DT.x, p.z - DT.z); this.group.visible = xa < 190; if (!this.group.visible) return;
    if (this.pk) this.chayPk(dt, time); if (this.ro) this.chayRo(dt); if (this.van) this.chayVan(dt); const gan = xa < 110;
    // Ba đối thủ đứng chờ bên sân; hai người dân đánh qua đánh lại ở sân bên.
    this.doi.forEach((d, i) => { d.visible = gan; if ((this.pk && !this.pk.mang && this.pk.do === i) || !gan) return; const x = DT.pk.x - 5.6, z = DT.pk.z + 5 - i * 2; d.position.set(x, bigHeight(x, z), z); d.rotation.y = QUAY / 2; d.pose(0, 0); if (Math.sin(time * 0.6 + i * 2) > 0.8) d.wave(time); });
    this.xem.forEach((q, i) => { q.visible = gan; if (!gan) return; q.pose(0, 0); if (this.pk && (this.pk.pha === 'nghi' || Math.sin(time + i) > 0.7)) q.wave(time + i); }); for (const q of this.dan) q.p.visible = gan; this.bongDan.visible = gan; if (!gan) return;
    const b = this.banDan, X = DT.pk2.x, Z = DT.pk2.z, T1 = 1.15; if ((this.ai2 += dt) > T1) { this.ai2 -= T1; const s = b.vz > 0 ? 1 : -1, x0 = b.x + b.vx * T1; b.x = KEP(x0, -2.4, 2.4); b.z = s * 5.4; b.vx = (Math.random() * 4.4 - 2.2 - b.x) / T1; b.vz = (-s * 10.8) / T1; if (xa < 45) this.w.d.sound.tickTock(); } if (!b.vz) { b.vz = 9.4; b.z = -5.4; }
    const t = this.ai2, nay = 0.86, h = t < nay ? 0.9 + 4.35 * t - 4.9 * t * t * 1.08 : 3.2 * (t - nay) - 4.9 * (t - nay) ** 2; this.bongDan.position.set(X + b.x + b.vx * t, this.ypk + Math.max(0.08, h), Z + b.z + b.vz * t); this.dan.forEach((q, i) => { const s = i ? 1 : -1, nhan = b.vz * s > 0, x = X + (nhan ? b.x + b.vx * T1 : b.x * Math.max(0, 1 - t * 1.6)) * 1 - s * 0.3, o = q.p.position, z = Z + s * 5.9; o.x += (x - (o.x || X)) * Math.min(1, dt * 5); if (Math.abs(o.x - X) > 6) o.x = X; o.y = this.ypk; o.z = z; q.p.rotation.y = i ? QUAY : 0; q.p.pose(time * 9, Math.abs(x - o.x) > 0.25 ? 0.6 : 0); q.p.vot(nhan ? 0 : Math.max(0, 1 - t * 3)); });
  }
}
