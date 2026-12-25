import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import { buocLieu, dangTroi, diemThi, moiLieu, nhanLieu } from '../shared/lieu';
import type { Thing } from '../village/Village';
import type { Xe } from '../world/XeCo';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const CHO = { x: 398, z: -284 }, XUAT = { x: 408, z: -274, ry: Math.PI / 2 }, VET = 700, KHOI = 36, GIAY = 75, V = new T.Vector3(), O = new T.Object3D();
/** Lái xe liều: chạy đâu cũng tính điểm trôi bánh, lách xe, bay xa; đầy điểm thì đầy ni-tơ. Tám Cua Khét ở sân bay cho thi 75 giây. */
export class LaiLieu implements TroNho {
  readonly group = new T.Group(); readonly busy = false;
  readonly places: Place[] = [{ name: 'Lái Liều Cua Khét', note: '75 giây trôi bánh, lách sát xe, bay xa khắp thành phố', x: CHO.x + 1.6, z: CHO.z + 1.6, game: 'lai-lieu' }];
  chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number }[] = () => []; private cuoi = { n: 0, lan: 0, diem: 0, giay: 0 };
  thi: { con: number; dem: number; tong: number; tot: number; het: boolean } | null = null;
  private quay = new T.Group(); private g = moiLieu(); private dung = false; private xe: Xe | null = null; private tam: Person; private o = document.createElement('div'); private bang = document.createElement('div'); private gan = new Map<object, { min: number; cho: number }>(); private vet: T.Mesh; private vi = new Float32Array(VET * 12); private ke = 0; private cu: number[] | null = null; private khoi: T.InstancedMesh; private bui = Array.from({ length: KHOI }, () => ({ x: 0, y: 0, z: 0, t: 9 })); private kb = 0; private nha = 0; private keu = 0; private hien = 0;
  constructor(private w: TheGioi) {
    const y = w.d.world.height(CHO.x, CHO.z), bien = bangDen('LÁI LIỀU CUA KHÉT', '#ff5a2e', 5, 0.95); bien.position.set(CHO.x, y + 3.5, CHO.z - 1.2); this.tam = new Person({ ...looksFor('pho-thi')[0], outfit: 'hoodie', top: '#ff5a2e', bottom: '#22202b', hat: 'luoi-trai', hatColor: '#22202b', glasses: 'ram' }); this.tam.position.set(CHO.x, y, CHO.z); w.d.world.collision.addCircle(CHO.x, CHO.z, 0.4, y + 2);
    const cot = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.09, 4, 8), new T.MeshLambertMaterial({ color: '#33302e' }), 2); [-2.3, 2.3].forEach((s, i) => cot.setMatrixAt(i, new T.Matrix4().makeTranslation(CHO.x + s, y + 2, CHO.z - 1.25))); this.quay.add(bien, cot, this.tam);
    const h = new T.BufferGeometry(), id: number[] = []; for (let i = 0; i < VET; i++) id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); h.setAttribute('position', new T.BufferAttribute(this.vi, 3)); h.setIndex(id); this.vet = new T.Mesh(h, new T.MeshBasicMaterial({ color: '#141210', transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.vet.frustumCulled = false; this.vet.visible = false;
    this.khoi = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.17, depthWrite: false }), KHOI); this.khoi.frustumCulled = false; this.khoi.visible = false; this.group.add(this.vet, this.khoi, this.quay);
    this.o.className = 'lieu'; this.o.hidden = true; this.bang.className = 'bangky'; this.bang.hidden = true; document.body.append(this.o, this.bang);
  }
  things(): Thing[] { const p = this.w.d.player.pos; return this.thi || this.w.driving || Math.hypot(p.x - CHO.x, p.z - CHO.z) > 3.6 ? [] : [{ x: CHO.x, z: CHO.z, reach: 3.6, weight: 2, label: 'Gặp Tám Cua Khét', act: () => this.moi() }]; }
  hook() { return false; }
  hud() { const t = this.thi; return t ? (t.dem > 0 ? `Sẵn sàng... ${Math.ceil(t.dem)}` : t.het ? 'Hết giờ, đợi bạn chốt điểm...' : `Vừa ga vừa giữ Space khi cua · X bỏ cuộc`) : null; }
  /** Xe vừa đụng thứ gì đó. */
  va(force: number) { if (force > 6.5) this.dung = true; }
  private moi() { const r = this.w.state.rong.games['lai-lieu']; this.w.picker('Tám Cua Khét', `Cho mượn chiếc thể thao, 75 giây. Vừa ga vừa giữ Space lúc cua là trôi bánh, lách sát xe người ta, phóng qua dốc. Nối liền nhau thì điểm nhân lên, đụng là mất sạch.${r ? ` Kỷ lục của bạn ${r} điểm.` : ''}`, [{ text: 'Thi liền', note: 'Bắt đầu trên sân bay, muốn chạy đi đâu cũng được', tag: 'Chạy', act: () => { this.w.closePicker(); this.vao(); } }, { text: 'Để sau', tag: 'Thôi', act: () => this.w.closePicker() }]); }
  vao() {
    const w = this.w, { world, player, view, sound, ui } = w.d; if (w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.'); if (w.driving) w.leave(); if (this.xe) w.xe.remove(this.xe); const x = this.xe = w.xe.add('xe-the-thao', XUAT.x, XUAT.z, XUAT.ry, '#ff5a2e'); w.enter(x);
    Object.assign(x.body, { ...XUAT, heading: XUAT.ry, y: world.floor(XUAT.x, XUAT.z), v: 0, slip: 0, vy: 0, grounded: true }); player.pos.set(XUAT.x, x.body.y, XUAT.z); view.yaw = XUAT.ry + Math.PI; this.thi = { con: GIAY, dem: 3, tong: 0, tot: 0, het: false }; this.g = moiLieu(); this.bang.hidden = false; sound.whistle();
  }
  vaoChung(n: number, lan: number, qua: number) { this.vao(); const t = this.thi, x = this.xe; if (!t || !x) return; this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); t.dem = Math.max(0.5, 9 - qua); x.body.x += lan * 7; }
  /** Xong rồi vẫn báo điểm thêm một lúc để máy bạn thấy kết quả cuối. */
  goi(): unknown[] | null { const c = this.chung, t = this.thi, r = this.cuoi; return c && t ? ['ll', c.n, c.lan, t.tong, Math.max(0, Math.ceil(t.con)), t.het ? 1 : 0, []] : r.giay > 0 ? ['ll', r.n, r.lan, r.diem, 0, 1, []] : null; }
  private xong(bo = false) {
    const t = this.thi!, w = this.w, { sound, ui } = w.d, ban = this.chung ? this.banBe(this.chung.n) : []; if (this.chung) this.cuoi = { ...this.chung, diem: t.tong, giay: 20 }; this.chung = null; this.thi = null; this.bang.hidden = true; if (bo) { ui.toast('Nghỉ thi. Xe cứ chạy tiếp, trả lúc nào cũng được.', 3); return; }
    const s = diemThi(t.tong), cu = w.state.rong.games['lai-lieu'] ?? 0, xu = w.state.coins; w.send({ type: 'tro-choi', id: 'lai-lieu', score: s }); if (s >= 60) { w.celebrate(); sound.win(); } else sound.good(); w.reward(`${ban.length ? `Hạng ${1 + ban.filter((f) => f.a > t.tong).length}/${ban.length + 1}, ` : ''}${t.tong.toLocaleString('vi-VN')} điểm liều, pha hay nhất ${t.tot.toLocaleString('vi-VN')}`, w.state.coins - xu, s > cu ? `${s} điểm, kỷ lục mới!` : `${s} điểm, kỷ lục ${cu}`);
  }
  update(dt: number, time: number) {
    const w = this.w, { player, input, sound, world } = w.d, p = player.pos, xa = Math.hypot(p.x - CHO.x, p.z - CHO.z), x = w.driving, b = x?.body, lai = !!x && !!b && x.spec.way === 'bo' && !!x.spec.hum && (x.spec.wheels?.at.length ?? 0) >= 4, t = this.thi;
    this.quay.visible = xa < 260; if (xa < 60) { this.tam.pose(0, 0); if (Math.sin(time * 0.9) > 0.4) this.tam.wave(time); }
    if (t) { if (input.hit('KeyX')) { input.nuot('KeyX'); this.xong(true); } else if (!lai) this.xong(true); else if (t.dem > 0) { b!.v = 0; if ((t.dem -= dt) <= 0) sound.gong(2); } else { t.con -= dt; if ((t.con <= 0 && !this.g.diem) || t.con < -4) t.het = true; if (t.het && (!this.chung || t.con < -9 || this.banBe(this.chung.n).every((f) => f.c))) this.xong(); } }
    this.cuoi.giay -= dt; this.khoiBay(dt); if (!lai) { this.o.hidden = true; this.cu = null; this.g = moiLieu(); this.dung = false; this.gan.clear(); return; }
    // Lách sát: khoảng cách nhỏ nhất với từng xe, tính lúc đã vượt qua mà không chạm.
    let sat = false; for (const { xe } of w.xe.traffic) { const q = xe.body, d = Math.hypot(q.x - b!.x, q.z - b!.z), k = this.gan.get(xe); if (d > 14 || Math.abs(q.y - b!.y) > 2) { if (k && k.cho <= 0) this.gan.delete(xe); else if (k) k.cho -= dt; continue; } const nhanh = Math.hypot(Math.sin(b!.heading) * b!.v - Math.sin(q.heading) * q.v, Math.cos(b!.heading) * b!.v - Math.cos(q.heading) * q.v) > 9; if (!k) { this.gan.set(xe, { min: d, cho: 0 }); continue; } if (k.cho > 0) { k.cho -= dt; continue; } k.min = Math.min(k.min, d); if (d > k.min + 1.2 && k.min < x!.spec.half + xe.spec.half + 1.7 && nhanh) { sat = true; k.cho = 5; k.min = 99; } }
    if (this.dung) for (const k of this.gan.values()) { k.cho = 3; k.min = 99; }
    const q = { slip: b!.slip, v: b!.v, datDuoc: b!.grounded, dung: this.dung, sat }, k = buocLieu(this.g, q, dt), g = this.g, troi = dangTroi(q); this.dung = false; const tren = V.set(b!.x, b!.y + 2.6, b!.z).clone();
    if (k?.k === 'sat') { sound.coin(); w.shout('Lách sát rạt!', tren); } else if (k?.k === 'bay') { sound.good(); w.shout(`Bay ${k.giay.toFixed(1).replace('.', ',')} giây!`, tren); }
    else if (k?.k === 'chot') { w.nitro = Math.min(1, w.nitro + k.diem / 1500); if (t && !t.het) { t.tong += k.diem; t.tot = Math.max(t.tot, k.diem); } this.hien = 1.6; this.o.textContent = `+${k.diem.toLocaleString('vi-VN')} điểm liều${k.diem >= 1500 ? ' · Quá dữ!' : k.diem >= 700 ? ' · Bén ghê!' : ''}`; this.o.dataset.k = 'chot'; if (k.diem >= 700) sound.good(); else sound.coin(); } else if (k?.k === 'mat') { this.hien = 1.6; this.o.textContent = `Đụng rồi! Mất ${k.diem.toLocaleString('vi-VN')} điểm`; this.o.dataset.k = 'mat'; }
    this.hien -= dt; if (g.diem >= 20 && this.hien <= 0.6) { this.o.dataset.k = ''; this.o.textContent = `${g.pha} · ${Math.round(g.diem)} × ${nhanLieu(g)}`; this.o.style.setProperty('--n', String(Math.max(0, Math.min(1, g.con / 2.2)))); this.o.hidden = false; } else this.o.hidden = this.hien <= 0;
    if (t) this.bang.textContent = `Lái Liều Cua Khét\n${Math.max(0, Math.ceil(t.con))} giây\n${t.tong.toLocaleString('vi-VN')} điểm · hay nhất ${t.tot.toLocaleString('vi-VN')}${this.chung ? this.banBe(this.chung.n).map((f) => `\n${f.ten}: ${f.a.toLocaleString('vi-VN')}`).join('') : ''}`;
    // Vệt bánh và khói ở hai bánh sau.
    if (!troi) { this.cu = null; return; } const s = Math.sin(b!.heading), c = Math.cos(b!.heading), moi: number[] = []; for (const [wx, , wz] of x!.spec.wheels!.at.slice(2, 4)) { const X = b!.x + c * wx + s * wz, Z = b!.z - s * wx + c * wz, Y = world.floor(X, Z, b!.y + 0.9) + 0.03, dl = Math.hypot(b!.v, b!.slip), nx = (c * b!.v - s * b!.slip) / dl * 0.13, nz = -(s * b!.v + c * b!.slip) / dl * 0.13; moi.push(X - nx, Y, Z - nz, X + nx, Y, Z + nz); }
    const cu = this.cu; if (cu && Math.hypot(moi[0] - cu[0], moi[2] - cu[2]) < 0.35) return; if (cu && Math.hypot(moi[0] - cu[0], moi[2] - cu[2]) < 4) for (const i of [0, 6]) { this.vi.set([...cu.slice(i, i + 6), ...moi.slice(i, i + 6)], (this.ke++ % VET) * 12); this.vet.visible = true; } this.vet.geometry.getAttribute('position').needsUpdate = true; this.cu = moi;
    if ((this.nha -= 1) <= 0) { this.nha = 2; for (const i of [0, 6]) this.bui[this.kb++ % KHOI] = { x: moi[i] + (Math.random() - 0.5) * 0.4, y: moi[i + 1] + 0.25, z: moi[i + 2] + (Math.random() - 0.5) * 0.4, t: 0 }; } if (time - this.keu > 0.16) { this.keu = time; sound.squirt(); }
  }
  private khoiBay(dt: number) { let song = false; this.bui.forEach((q, i) => { q.t += dt; const k = q.t / 1.1; if (k < 1) { song = true; q.y += dt * 0.9; } O.position.set(q.x, q.y, q.z); O.scale.setScalar(k < 1 ? 0.25 + Math.sqrt(k) * 0.7 * (1 - k * k) + 0.001 : 0.0001); O.updateMatrix(); this.khoi.setMatrixAt(i, O.matrix); }); this.khoi.visible = song; if (song) this.khoi.instanceMatrix.needsUpdate = true; }
}
