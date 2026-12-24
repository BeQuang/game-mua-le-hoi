import * as T from 'three';
import { CC, MAU_DOI_CO as MAU, SAN_CO as S, TEN_DOI_CO as TEN, capNhatNguoi, chayTran, choVao, deCo, diemCo, goiTran, lamUot, moTran, tranCo, uotNhep, type DoiCo, type NguoiCo, type TranCo, type ViecCo } from '../shared/cuop-co';
import { Person, type Look } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

export const CONG_CO = { x: S.x - 22, z: S.z };
const V = new T.Vector3(), W = new T.Vector3(), TOC: Look['hair'][] = ['dai', 'ngan', 'bui', 'xoan'], KEU = ['Ướt nhẹp rồi!', 'Ối mát quá!', 'Trúng tui rồi!', 'Hu hu, áo mới!'];
interface Hinh { p: Person; sung: T.Object3D; doi: DoiCo; phat: number; buoc: number; noi: number }
/** Bạn bè cùng trận: chỗ đứng trong sân, số lần bị ướt, và tổng giọt đã bắn trúng từng máy. */
export interface BanCo { id: string; ten: string; doi: DoiCo; x: number; z: number; h: number; ra: number; trung: number[] }

/** Cướp Cờ súng nước ở Công viên Té Nước: bốn đấu bốn, thiếu người thì máy đá thế. Máy của người rủ giữ trận, mỗi người tự báo mình bị ướt. */
export class CuopCo implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Cướp Cờ súng nước', note: 'Bốn đấu bốn, lấy cờ đội kia mang về đế nhà; rủ bạn bè cùng đội hoặc chia phe', x: CONG_CO.x, z: CONG_CO.z, game: 'cuop-co' }];
  ban: { n: number; chu: string; toi: string; doi: DoiCo; t: TranCo; cho: number; diem: number; tra: number; ha: number; ra: number; uot: number; che: number; raCon: number; kho: number; ket: number; trung: number[]; cham: number[]; xa: number } | null = null;
  daChoi = 0; banBe: () => BanCo[] = () => [];
  private hinh = new Map<string, Hinh>(); private co: T.Object3D[] = []; private den: T.Mesh[] = []; private xo = soloMesh('cc-xo'); private vong: T.InstancedMesh; private do = 0; private y: number; private trongTai = new Person({ top: '#ffd23f', bottom: '#2b2b38', shorts: true, hat: 'luoi-trai', hatColor: '#2fb8d6' }); private bang = document.createElement('div'); private tatNuoc: { m: T.Mesh; v: T.Vector3; t: number }[] = [];
  private trongSan = new T.Group();
  constructor(private w: TheGioi) {
    this.y = w.d.world.height(S.x, S.z);
    for (const d of [0, 1] as const) { const c = soloMesh('cc-co', MAU[d]), l = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 22, 10, 1, true), new T.MeshBasicMaterial({ color: MAU[d], transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide })); l.position.y = 11; this.co.push(c); this.den.push(l); this.trongSan.add(c, l); }
    this.vong = new T.InstancedMesh(new T.RingGeometry(0.42, 0.56, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), 24); this.vong.count = 0; this.vong.frustumCulled = false; this.trongSan.add(this.vong);
    this.xo.position.set(S.x, this.y + 3.5, S.z); this.group.add(this.xo, this.trongSan, this.trongTai); const t = CONG_CO.x - 0.5; this.trongTai.position.set(t, w.d.world.height(t, CONG_CO.z + 4.6), CONG_CO.z + 4.6); this.trongTai.rotation.y = -Math.PI / 2;
    this.bang.className = 'bangqua'; this.bang.hidden = true; document.body.append(this.bang); this.datCo();
  }
  get busy() { return false; }
  get on() { return !!this.ban; }
  hook() { return false; }
  hud(): string | null {
    const b = this.ban; if (!b) return null; const t = b.t, con = Math.max(0, Math.ceil(CC.giay - t.t)); if (b.cho > 0) return `Đội ${TEN[b.doi]} chuẩn bị... ${Math.ceil(b.cho)}`; if (b.raCon > 0) return `Ướt nhẹp! Hong khô ${Math.ceil(b.raCon)} giây`;
    const mang = t.co[1 - b.doi].giu === b.toi, mat = t.co[b.doi].giu; return `${TEN[b.doi]} ${t.tiSo[b.doi]} : ${t.tiSo[1 - b.doi]} ${TEN[1 - b.doi]} · ${Math.floor(con / 60)}:${String(con % 60).padStart(2, '0')} · khô ${'●'.repeat(3 - Math.min(3, Math.floor(b.uot / 34)))}${'○'.repeat(Math.min(3, Math.floor(b.uot / 34)))}${mang ? ' · bạn đang cầm cờ, chạy về đế!' : mat ? ' · cờ nhà bị lấy rồi!' : ''}`;
  }
  things(): Thing[] { const p = this.w.d.player.pos, n = this.trongTai.position; return this.ban || this.w.driving || Math.hypot(p.x - n.x, p.z - n.z) > 9 ? [] : [{ x: n.x, z: n.z, reach: 5, weight: 2, label: 'Chơi Cướp Cờ súng nước', act: () => this.menu() }]; }
  menu() {
    const w = this.w, c = w.vui.chung.count, vao = (kho: number) => () => { w.closePicker(); this.vao(this.daChoi + 1, '', Math.random() < 0.5 ? 0 : 1, 'toi', kho); };
    w.picker('Cướp Cờ súng nước', 'Bốn đấu bốn trong ba phút. Chạy vào đế đội kia lấy cờ, mang về đế của mình. Ai mang được ba lần trước thì thắng.', [{ text: 'Vừa vừa thôi', note: 'Đội kia bắn chậm', tag: 'Chơi', act: vao(0.7) }, { text: 'Chơi thiệt', note: 'Đội kia lẹ và lì', tag: 'Chơi', act: vao(1) }, ...(c ? [{ text: 'Rủ cả phòng, chung một đội', note: 'Bạn bè cùng đội Ớt, đấu với máy', tag: 'Rủ', act: () => { w.closePicker(); w.vui.chung.coRu(false); } }, { text: 'Rủ cả phòng, chia hai đội', note: 'Đội Ớt đấu đội Biển, thiếu người thì máy thế', tag: 'Rủ', act: () => { w.closePicker(); w.vui.chung.coRu(true); } }] : [])]);
  }
  /** Vào trận số `n`; `chu` là người giữ trận, trống hoặc trùng mình thì máy này giữ. */
  vao(n: number, chu: string, doi: DoiCo, toi: string, kho = 0.85) {
    const w = this.w; if (this.ban) return; if (w.busyNow || w.vui.sung.fighting) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào sân.'); if (w.driving) w.leave();
    this.daChoi = Math.max(this.daChoi, n); this.ban = { n, chu: chu === toi ? '' : chu, toi, doi, t: tranCo(kho), cho: 4, diem: 0, tra: 0, ha: 0, ra: 0, uot: 0, che: 2, raCon: 0, kho: 0, ket: 0, trung: Array(8).fill(0), cham: Array(8).fill(9), xa: 0 };
    if (!this.ban.chu) capNhatNguoi(this.ban.t, [{ id: toi, doi }]); this.veDe(); if (!w.vui.sung.on) w.vui.sung.toggle(true); this.huong(); w.d.sound.whistle(); w.d.ui.toast(`Bạn ở đội ${TEN[doi]}. Giữ chuột để phun nước, cột sáng ${doi ? 'đỏ' : 'xanh'} là cờ cần lấy.`, 5);
  }
  private huong() { const d = this.ban!.doi, a = d ? Math.PI : 0; this.w.d.view.yaw = a + Math.PI; this.w.d.player.body.heading = a; }
  private veDe() { const b = this.ban!, [x, z] = choVao(b.doi, 0); this.w.warp(S.x + x * 0.4, S.z + z, b.doi ? Math.PI : 0); }
  /** Rời sân: hết trận, bấm cất súng, hay mất người giữ trận. */
  ra(loi = '') {
    if (!this.ban) return; this.ban = null; for (const h of this.hinh.values()) { h.p.removeFromParent(); h.p.dispose(); } this.hinh.clear(); this.vong.count = 0; this.bang.hidden = true; this.datCo(); this.w.nangLen(); if (this.w.vui.sung.on) this.w.vui.sung.toggle(false);
    this.w.warp(CONG_CO.x - 2, CONG_CO.z, -Math.PI / 2); if (loi) this.w.d.ui.toast(loi, 4);
  }
  private datCo() { for (const d of [0, 1] as const) { const c = deCo(d); this.co[d].position.set(S.x + c.x, this.y + 0.2, S.z + c.z); this.den[d].position.set(S.x + c.x, this.y + 11, S.z + c.z); } }
  get goi() { const b = this.ban; return b && !b.chu ? goiTran(b.t) : null; }
  nghe(g: unknown[]) { const b = this.ban; if (b?.chu) { const cu = b.t.tiSo.join(), giu = b.t.co.map((c) => c.giu); if (!moTran(b.t, g)) return; b.xa = 0; if (b.t.tiSo.join() !== cu) this.bao({ v: 'diem', doi: b.t.tiSo[0] > Number(cu.split(',')[0]) ? 0 : 1, ai: giu[b.t.tiSo[0] > Number(cu.split(',')[0]) ? 1 : 0] }); else b.t.co.forEach((c, i) => { if (c.giu !== giu[i]) this.bao(c.giu ? { v: 'lay', doi: (1 - i) as DoiCo, ai: c.giu } : { v: c.dat < 0 ? 've' : 'roi', doi: (c.dat < 0 ? i : 1 - i) as DoiCo, ai: giu[i] }); }); } }
  cungDoi(id: string) { const b = this.ban; return !!b && this.banBe().some((q) => q.id === id && q.doi === b.doi); }
  private ten(id: string) { if (id === this.ban?.toi) return 'Bạn'; return this.banBe().find((q) => q.id === id)?.ten ?? (id.startsWith('b') && id.length === 2 ? ['Tí Khô', 'Na Lẹ', 'Bi Lì', 'Sóc Con', 'Mập Ú', 'Lan Nhí', 'Tèo Em', 'Cún'][Number(id[1])] : 'Ai đó'); }
  private bao(v: ViecCo) {
    const b = this.ban!, { ui, sound } = this.w.d, ta = v.doi === b.doi, toi = v.ai === b.toi;
    if (v.v === 'diem') { if (toi) b.diem++; if (ta) { sound.win(); this.w.celebrate(); } else sound.bad(); ui.toast(`${this.ten(v.ai)} mang cờ về! Đội ${TEN[v.doi]} ghi điểm`, 3); } else if (v.v === 'lay') { sound.horn(); ui.toast(toi ? 'Lấy được cờ rồi, chạy về đế mau!' : ta ? `${this.ten(v.ai)} lấy được cờ, che cho bạn ấy!` : `${this.ten(v.ai)} lấy cờ của đội mình rồi!`, 2.4); } else if (v.v === 'roi') ui.toast(`${this.ten(v.ai)} làm rớt cờ!`, 1.8); else if (v.v === 've') { if (toi) b.tra++; if (ta) sound.good(); ui.toast(`Cờ đội ${TEN[v.doi]} đã về đế`, 1.8); }
  }
  /** Giọt nước của mình trúng máy đội kia. */
  hit(p: T.Vector3): boolean {
    const b = this.ban; if (!b || b.cho > 0) return false; for (const q of b.t.ng) { if (!q.may || q.doi === b.doi || q.ra) continue; const h = this.hinh.get(q.id); if (!h || Math.hypot(p.x - h.p.position.x, p.z - h.p.position.z) > 0.55 || p.y < this.y - 0.1 || p.y > this.y + 1.9) continue; const k = Number(q.id[1]); b.trung[k]++; b.cham[k] = 0; if (!b.chu) this.uotMay(q, 1); return true; } return false;
  }
  private uotMay(q: NguoiCo, n: number) { const b = this.ban!, viec: ViecCo[] = []; lamUot(b.t, q, n * CC.giot, viec); this.xem(viec); }
  private xem(viec: ViecCo[]) { const b = this.ban!; for (const v of viec) { this.bao(v); if (v.v === 'ra') { this.raSan(v.ai); if (v.ai === b.toi && !b.raCon) this.tuUot(200); } } }
  /** Máy nào vừa ướt nhẹp: mình bắn trúng trong ba giây gần đây thì tính công cho mình. */
  private raSan(id: string) { const b = this.ban!, k = Number(id[1]); if (id.length !== 2 || id[0] !== 'b') return; if (b.cham[k] < 3) { b.ha++; b.cham[k] = 9; this.w.d.sound.good(); this.w.d.ui.toast(`${this.ten(id)}: "${KEU[b.ha % KEU.length]}"`, 1.4); } const h = this.hinh.get(id); if (h) this.te(h.p.position); }
  /** Bạn bè đội kia bắn trúng mình. */
  biBan(id: string) { const b = this.ban, q = this.banBe().find((f) => f.id === id); if (b && q && q.doi !== b.doi) this.tuUot(CC.trung); }
  /** Giọt nước của máy trúng mình. */
  trung(p: T.Vector3): boolean { const b = this.ban, q = this.w.d.player.pos; if (!b || b.raCon > 0 || Math.hypot(p.x - q.x, p.z - q.z) > 0.5 || p.y < q.y - 0.1 || p.y > q.y + 1.75) return false; this.tuUot(CC.trung); return true; }
  private tuUot(n: number) {
    const b = this.ban!, { sound } = this.w.d; if (b.che > 0 || b.raCon > 0 || b.t.het || b.cho > 0) return; b.uot += n; b.kho = 2.5; if (n < 100) b.che = 0.35; sound.pour(); const e = document.getElementById('flash')!; e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.4 }, { opacity: 0 }], 500);
    if (b.uot >= 100) { b.uot = 0; b.ra++; b.raCon = CC.ra; b.che = CC.ra + CC.che; sound.bad(); this.te(this.w.d.player.pos); if (!b.chu) { const q = b.t.ng.find((p) => p.id === b.toi), viec: ViecCo[] = []; if (q) uotNhep(b.t, q, viec); for (const v of viec) if (v.v !== 'ra') this.bao(v); } this.veDe(); this.huong(); }
  }
  private te(p: T.Vector3) { for (let i = 0; i < 7; i++) { const m = new T.Mesh(GIOT, NUOC), a = i * 0.9; m.position.copy(p).add(V.set(0, 1, 0)); this.group.add(m); this.tatNuoc.push({ m, v: new T.Vector3(Math.sin(a) * 2.6, 3 + (i % 3), Math.cos(a) * 2.6), t: 0.8 }); } }
  private ketThuc() {
    const b = this.ban!, w = this.w, t = b.t.tiSo, thang = t[b.doi] > t[1 - b.doi], hoa = t[0] === t[1], score = diemCo({ diem: b.diem, tra: b.tra, ha: b.ha, thang }), truoc = w.state.coins, cu = w.state.rong.games['cuop-co'] ?? 0; w.send({ type: 'tro-choi', id: 'cuop-co', score }); const xu = w.state.coins - truoc; this.ra(); if (thang) { w.celebrate(); w.d.sound.win(); }
    w.reward(thang ? `Đội ${TEN[b.doi]} thắng ${t[b.doi]} : ${t[1 - b.doi]}!` : hoa ? `Hoà ${t[0]} : ${t[1]}` : `Thua ${t[b.doi]} : ${t[1 - b.doi]}, lần sau gỡ lại`, xu, `Bạn mang ${b.diem} cờ, trả ${b.tra} cờ, làm ướt ${b.ha} người${score > cu ? ' · Kỷ lục mới!' : ''}`);
  }
  private ve(q: { id: string; doi: DoiCo; x: number; z: number; h: number; ra: number; phat: number; ngam: string; di: boolean }, dt: number, time: number) {
    const b = this.ban!; let h = this.hinh.get(q.id); if (!h) { const k = Number(q.id[1]), p = new Person({ top: MAU[q.doi], bottom: q.doi ? '#1f3f6a' : '#5a1f1f', shorts: true, hair: TOC[k % 4], hat: k % 4 === 0 ? 'luoi-trai' : undefined, hatColor: MAU[q.doi] }), sung = soloMesh('sung-nuoc', MAU[q.doi]); p.scale.setScalar(0.92); sung.position.set(0.02, 1.02, 0.5); p.add(sung); p.position.set(S.x + q.x, this.y, S.z + q.z); this.trongSan.add(p); h = { p, sung, doi: q.doi, phat: q.phat, buoc: k, noi: 0 }; this.hinh.set(q.id, h); }
    const g = h.p.position, x = S.x + q.x, z = S.z + q.z, xa = Math.hypot(x - g.x, z - g.z); if (xa > 5) g.set(x, this.y, z); else { const k = b.chu ? Math.min(1, dt * 9) : 1; g.x += (x - g.x) * k; g.z += (z - g.z) * k; } g.y = this.w.d.world.floor(g.x, g.z, this.y + 0.5);
    h.p.visible = q.ra <= 0 || Math.sin(time * 20) > 0; h.p.rotation.y += Math.atan2(Math.sin(q.h - h.p.rotation.y), Math.cos(q.h - h.p.rotation.y)) * Math.min(1, dt * 12); h.buoc += dt * (q.di ? 11 : 0); h.p.pose(h.buoc, q.di && !q.ra ? 0.9 : 0); h.p.aim(0); h.noi -= dt;
    if (q.phat !== h.phat) { h.phat = q.phat; const toi = q.ngam === b.toi, f = toi ? null : this.banBe().find((p) => p.id === q.ngam), m = this.hinh.get(q.ngam)?.p.position, e = toi ? this.w.d.player.pos : f ? { x: S.x + f.x, z: S.z + f.z } : m; if (e) { const dx = e.x - g.x, dz = e.z - g.z, d = Math.hypot(dx, dz) || 1, v = 13.5, T0 = d / v; V.set(dx, 0.3 + 4.5 * T0 * T0, dz); this.w.vui.sung.shoot(W.set(g.x + (dx / d) * 0.7, g.y + 1.05, g.z + (dz / d) * 0.7).clone(), V, V.length() / T0, 'co', 2.4, 0.06); if (d < 16) this.w.d.sound.squirt(); } }
  }
  private M = new T.Matrix4(); private C = new T.Color();
  private chay(dt: number, time: number) {
    const b = this.ban!, { player, ui } = this.w.d, p = player.pos, bn = this.banBe(), t = b.t;
    if (!this.w.vui.sung.on && !this.w.busy) { this.ra('Bạn cất súng nên rời sân. Hẹn trận sau!'); return; }
    if (b.cho > 0) { const cu = Math.ceil(b.cho); b.cho -= dt; if (Math.ceil(b.cho) !== cu) { if (b.cho <= 0) { this.w.d.sound.whistle(); ui.toast('Xông lên!', 1.4); } else this.w.d.sound.tickTock(); } }
    // Giữ mình trong sân, và trong đế khi chưa được ra.
    const body = player.body, het = (v: number, m: number) => Math.max(-m, Math.min(m, v)); body.x = S.x + het(body.x - S.x, S.rong - 0.5); body.z = S.z + het(body.z - S.z, S.dai - 0.5);
    if (b.cho > 0 || b.raCon > 0) { const n = deCo(b.doi), dx = body.x - S.x - n.x, dz = body.z - S.z - n.z, d = Math.hypot(dx, dz); if (d > 4.5) { body.x = S.x + n.x + (dx / d) * 4.5; body.z = S.z + n.z + (dz / d) * 4.5; } }
    b.raCon = Math.max(0, b.raCon - dt); b.che = Math.max(0, b.che - dt); if ((b.kho -= dt) <= 0) b.uot = Math.max(0, b.uot - CC.kho * dt); b.cham.forEach((_, i) => (b.cham[i] += dt));
    const mang = t.co[1 - b.doi].giu === b.toi; this.w.nangLen(); player.gift.run = Math.min(player.gift.run, 1.1) * (mang ? 0.76 : 1); player.gift.jump = Math.min(player.gift.jump, 1);
    if (!b.chu) {
      const that: { id: string; doi: DoiCo }[] = [{ id: b.toi, doi: b.doi }, ...bn.map((q) => ({ id: q.id, doi: q.doi }))]; capNhatNguoi(t, that);
      const dat = (id: string, x: number, z: number, h: number, ra: boolean) => { const q = t.ng.find((r) => r.id === id)!; q.x = x; q.z = z; q.h = h; q.uot = 0; if (ra && !q.ra) { const viec: ViecCo[] = []; uotNhep(t, q, viec); this.xem(viec); } };
      dat(b.toi, p.x - S.x, p.z - S.z, body.heading, false); for (const f of bn) { const cu = this.soRa.get(f.id) ?? f.ra; this.soRa.set(f.id, f.ra); dat(f.id, f.x, f.z, f.h, f.ra > cu); const g = this.soTrung.get(f.id) ?? [...f.trung]; f.trung.forEach((v, k) => { const n = Math.min(60, v - (g[k] ?? 0)); if (n > 0) { const q = t.ng.find((r) => r.id === `b${k}`); if (q && q.doi !== f.doi) this.uotMay(q, n); } }); this.soTrung.set(f.id, [...f.trung]); }
      if (b.cho <= 0) this.xem(chayTran(t, Math.min(dt, 0.1)));
    } else { b.xa += dt; for (const q of t.ng) { const h = this.hinh.get(q.id), cu = h?.noi ?? 0; if (q.ra > 0 && h && cu <= 0) this.raSan(q.id); if (h) h.noi = q.ra > 0 ? 0.5 : 0; const k = Math.min(1, dt * 10); q.x += (q.dich[0] - q.x) * k; q.z += (q.dich[1] - q.z) * k; } }
    const thay = new Set<string>(); for (const q of t.ng) if (q.may) { thay.add(q.id); this.ve(q, dt, time); } for (const [id, h] of this.hinh) if (!thay.has(id)) { h.p.removeFromParent(); h.p.dispose(); this.hinh.delete(id); }
    // Cờ, cột sáng, vòng màu đội dưới chân.
    t.co.forEach((c, i) => { let x = S.x + c.x, z = S.z + c.z, y = this.y + (c.dat < 0 ? 0.2 : 0); const toi = c.giu === b.toi, f = bn.find((q) => q.id === c.giu), h = this.hinh.get(c.giu); if (toi) { x = p.x - Math.sin(body.heading) * 0.35; z = p.z - Math.cos(body.heading) * 0.35; y = p.y + 0.5; } else if (f) { x = S.x + f.x; z = S.z + f.z; y += 0.5; } else if (h) { x = h.p.position.x - Math.sin(h.p.rotation.y) * 0.35; z = h.p.position.z - Math.cos(h.p.rotation.y) * 0.35; y += 0.5; } this.co[i].position.set(x, y, z); this.co[i].rotation.set(c.dat >= 0 && !c.giu ? 0.5 : 0, Math.sin(time * 1.6 + i) * 0.25, 0); this.den[i].position.set(x, this.y + 11, z); (this.den[i].material as T.MeshBasicMaterial).opacity = toi ? 0.06 : 0.16 + 0.08 * Math.sin(time * 4); });
    let n = 0; const vong = (x: number, z: number, d: DoiCo) => { if (n > 23) return; this.vong.setMatrixAt(n, this.M.makeTranslation(x, this.w.d.world.floor(x, z, this.y + 0.5) + 0.06, z)); this.vong.setColorAt(n++, this.C.set(MAU[d])); }; for (const q of t.ng) if (q.may && !q.ra) { const h = this.hinh.get(q.id)!; vong(h.p.position.x, h.p.position.z, q.doi); } for (const f of bn) vong(S.x + f.x, S.z + f.z, f.doi); vong(p.x, p.z, b.doi); this.vong.count = n; this.vong.instanceMatrix.needsUpdate = true; if (this.vong.instanceColor) this.vong.instanceColor.needsUpdate = true;
    const tx = [`${TEN[0]} ${t.tiSo[0]} : ${t.tiSo[1]} ${TEN[1]}`, ...([0, 1] as const).map((d) => `Đội ${TEN[d]}: ${[b.doi === d ? 'Bạn' : '', ...bn.filter((q) => q.doi === d).map((q) => q.ten), `${t.ng.filter((q) => q.may && q.doi === d).length} máy`].filter(Boolean).join(', ')}`), 'Bấm X để rời sân'].join('\n'); if (this.bang.textContent !== tx) this.bang.textContent = tx; this.bang.hidden = false;
    if (t.het && (b.ket += dt) > 1.6) return this.ketThuc(); if (b.chu && b.xa > 6) return this.ra('Người giữ trận rời sân rồi. Hẹn trận sau!');
  }
  private soRa = new Map<string, number>(); private soTrung = new Map<string, number[]>();
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, d = Math.hypot(p.x - S.x, p.z - S.z); this.group.visible = d < 170 || this.on; if (!this.group.visible) return;
    if (d < 60) { const n = this.trongTai.position; this.trongTai.pose(0, 0); if (Math.hypot(p.x - n.x, p.z - n.z) < 25 && !this.ban) this.trongTai.wave(time); }
    // Xô nước giữa sân cứ mười hai giây lại lật.
    const k = time % 12; this.xo.rotation.x = k > 10.4 ? Math.min(1, (k - 10.4) * 1.6) * 2.2 : k < 1 ? 2.2 * (1 - k) : 0; if (k > 10.9 && k < 11.8 && d < 70) { this.do += dt * 40; for (; this.do > 1; this.do--) this.w.vui.sung.shoot(V.set(S.x + (Math.random() - 0.5) * 1.2, this.y + 3.6, S.z + 0.9 + Math.random() * 0.4).clone(), W.set((Math.random() - 0.5) * 0.7, 0.2, 1), 3 + Math.random() * 2, 'ban', 2.2, 0.3); }
    for (const q of this.tatNuoc) { q.t -= dt; q.v.y -= 12 * dt; q.m.position.addScaledVector(q.v, dt); if (q.t <= 0) q.m.removeFromParent(); } this.tatNuoc = this.tatNuoc.filter((q) => q.t > 0); if (this.ban) this.chay(dt, time);
  }
}
const GIOT = new T.IcosahedronGeometry(0.14, 0), NUOC = new T.MeshLambertMaterial({ color: '#8fe0ff', emissive: '#1f6f9f', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 });
