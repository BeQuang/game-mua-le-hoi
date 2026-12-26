import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { BAI_DAP, CHOI_DU } from '../data/nhay-du';
import { Person } from '../entities/Person';
import { bigHeight, isWater } from '../shared/dia-hinh';
import { buocNhay, CAO, diemNhay, moiNhay, VONG, type Nhay } from '../shared/nhay-du';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), HUONG = ['bắc', 'đông bắc', 'đông', 'đông nam', 'nam', 'tây nam', 'tây', 'tây bắc'];
/** Nhảy dù từ máy bay: rơi tự do qua sáu vòng khói, bung dù, rồi lái vào giữa bia đáp. */
export class NhayDu implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Nhảy dù', note: 'Rơi tự do qua vòng khói, bung dù, đáp trúng bia; ba bãi đáp', x: CHOI_DU.x + 4, z: CHOI_DU.z, game: 'nhay-du' }];
  g: Nhay | null = null; chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number; person: Person }[] = () => [];
  private dem = 0; private het = 0; private quit = -9; private gio = 0; private lac = 0; private may = new T.Vector3(); private nhin = new T.Vector3(); private dat = 0;
  private du = soloMesh('nd-du', '#ff5fa8'); private balo = soloMesh('nd-balo', '#ff5fa8'); private bia: T.Mesh[] = []; private vong: T.Mesh[] = []; private khoi: T.Points; private hat = new Float32Array(180); private phiCo = soloMesh('may-bay', '#ffd23f'); private bang = document.createElement('div'); private thay: Person; private duBan = new Map<Person, T.Mesh>();
  constructor(private w: TheGioi) {
    const y = bigHeight(CHOI_DU.x, CHOI_DU.z), choi = soloMesh('nd-quay'), bien = bangDen('NHẢY DÙ', '#ff8a2e', 4.2, 1); choi.position.set(CHOI_DU.x, y, CHOI_DU.z); choi.rotation.y = CHOI_DU.ry; bien.position.set(CHOI_DU.x + 2.55, y + 3.3, CHOI_DU.z); bien.rotation.y = CHOI_DU.ry;
    this.thay = new Person({ ...looksFor('san-bay')[1], top: '#ff8a2e', bottom: '#33405c', hat: 'bao-hiem', hatColor: '#2f7fd6', glasses: 'ram' }); this.thay.position.set(CHOI_DU.x - 0.4, y + 0.2, CHOI_DU.z); this.thay.rotation.y = CHOI_DU.ry; this.group.add(choi, bien, this.thay);
    for (const b of BAI_DAP) { const m = soloMesh('nd-dich'); m.position.set(b.x, bigHeight(b.x, b.z), b.z); m.castShadow = false; this.bia.push(m); this.group.add(m); }
    const hinh = new T.TorusGeometry(VONG, 0.55, 8, 36).rotateX(Math.PI / 2); for (let i = 0; i < 6; i++) { const m = new T.Mesh(hinh, new T.MeshBasicMaterial({ color: '#ffd23f', fog: false, transparent: true, opacity: 0.9 })); m.visible = false; this.vong.push(m); this.group.add(m); }
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(this.hat, 3)); this.khoi = new T.Points(h, new T.PointsMaterial({ color: '#ffffff', size: 0.22, transparent: true, opacity: 0.55, depthWrite: false })); this.khoi.frustumCulled = false; this.khoi.visible = this.phiCo.visible = false; this.group.add(this.khoi, this.phiCo);
    this.bang.className = 'bangky'; this.bang.hidden = true; document.body.append(this.bang);
  }
  get busy() { return !!this.g; }
  things(): Thing[] { const p = this.w.d.player.pos, x = CHOI_DU.x + 2.6, z = CHOI_DU.z; return this.busy || this.w.driving || Math.hypot(p.x - x, p.z - z) > 4 ? [] : [{ x, z, reach: 4, weight: 1, label: 'Nhảy dù', act: () => this.menu() }]; }
  hud() {
    const g = this.g; if (!g) return null; if (this.dem > 0) return `Cửa máy bay mở rồi... ${Math.ceil(this.dem)}`; const cao = Math.max(0, Math.round(g.y - this.dat));
    return g.pha === 'roi' ? `Cao ${cao} m · A D xoay · W lao xuống · S dang tay hãm · Space bung dù${cao < 130 ? ' NGAY!' : ''}` : g.pha === 'du' ? `Cao ${cao} m · cách bia ${Math.round(Math.hypot(g.x - BAI_DAP[g.bai].x, g.z - BAI_DAP[g.bai].z))} m · A D lái · W lao tới · S kéo phanh, giữ S lúc chạm đất` : 'Chạm đất!';
  }
  hook() { if (!this.g) return false; const t = performance.now() / 1000; if (t - this.quit < 2) { const b = BAI_DAP[this.g.bai]; this.dong(); this.w.warp(b.x, b.z, 0); } else { this.quit = t; this.w.d.ui.toast('Bấm E lần nữa để bỏ lượt nhảy này.', 2); } return true; }
  private menu() { const w = this.w; w.picker('Nhảy dù ở đâu?', 'Máy bay thả bạn ở độ cao 400 mét. Chui qua vòng khói, bung dù trên 62 mét, đáp càng gần tâm bia càng nhiều điểm.', BAI_DAP.map((b, i) => ({ text: b.ten, note: b.note, tag: 'Nhảy', act: () => { w.closePicker(); this.vao(i); } }))); }
  vaoChung(n: number, lan: number, qua: number) { let s = (n * 7919) % 2147483647 || 7; this.vao(n % BAI_DAP.length, () => ((s = (s * 16807) % 2147483647) / 2147483647)); if (!this.g) return; this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.dem = Math.max(0.5, 9 - qua); const a = this.g.h + Math.PI / 2; this.g.x += Math.sin(a) * [0, 5, -5][lan]; this.g.z += Math.cos(a) * [0, 5, -5][lan]; }
  goi(): unknown[] | null { const c = this.chung, g = this.g; return c && g ? ['nd', c.n, c.lan, diemNhay(g), g.n, g.pha === 'dat' ? 2 : g.pha === 'du' ? 1 : 0, []] : null; }
  vao(bai: number, rnd?: () => number) {
    const { player, view, input, sound, ui } = this.w.d; if (this.w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.'); this.w.vui.sung.toggle(false); const g = moiNhay(bai, rnd); this.w.warp(BAI_DAP[bai].x, BAI_DAP[bai].z + 12, 0); this.g = g; player.busy = true; input.free = false; this.dem = 3; this.het = 0; this.gio = 0; this.lac = 0; this.quit = -9;
    this.may.set(g.x - Math.sin(g.h) * 14, g.y + 7, g.z - Math.cos(g.h) * 14); this.nhin.set(g.x, g.y, g.z); player.body3d.deo(this.balo, 'hong', 0, 1.18, -0.16); this.phiCo.visible = true; this.bang.hidden = false; sound.whistle();
    g.vong.forEach((q, i) => { this.vong[i].position.set(q.x, q.y, q.z); this.vong[i].visible = true; });
    view.film = (c) => { const roi = g.pha === 'roi', s = Math.sin(g.h), k = Math.cos(g.h), rung = roi && this.dem <= 0 ? Math.min(1, -g.vy / 40) * 0.07 : 0, xa = roi ? 7.5 : g.pha === 'du' ? 16 : 9, len = roi ? 7.2 : g.pha === 'du' ? 5.2 : 3.4; this.may.lerp(V.set(g.x - s * xa, g.y + len, g.z - k * xa), 0.16); if (roi && this.dem <= 0) this.may.y = Math.min(this.may.y, g.y + 9.5); this.nhin.lerp(V.set(g.x + s * (roi ? 3 : 6), g.y - (roi ? 1.5 : 1), g.z + k * (roi ? 3 : 6)), 0.25); c.position.set(this.may.x + (Math.random() - 0.5) * rung, Math.max(this.dat + 1.2, this.may.y) + (Math.random() - 0.5) * rung, this.may.z); c.lookAt(this.nhin); const f = roi ? 62 + Math.min(12, -g.vy * 0.3) : 55; c.fov += (f - c.fov) * 0.08; c.updateProjectionMatrix(); };
    ui.toast(`Gió ${Math.hypot(...BAI_DAP[bai].gio) < 0.5 ? 'lặng' : `thổi về hướng ${HUONG[Math.round(((Math.PI - Math.atan2(...BAI_DAP[bai].gio)) / (Math.PI * 2)) * 8) % 8]}`}. Bung dù trên 62 mét nghen!`, 4);
  }
  private dong() { const { player, view } = this.w.d; this.g = null; this.chung = null; view.film = null; player.busy = false; player.body3d.rotation.set(0, 0, 0); player.body3d.position.set(0, 0, 0); this.balo.removeFromParent(); this.du.removeFromParent(); this.phiCo.visible = this.khoi.visible = false; this.bang.hidden = true; for (const m of this.vong) m.visible = false; for (const m of this.duBan.values()) m.removeFromParent(); this.duBan.clear(); }
  private xong() {
    const g = this.g!, w = this.w, b = BAI_DAP[g.bai], ban = this.chung ? this.banBe(this.chung.n) : [], score = diemNhay(g), hang = 1 + ban.filter((f) => f.a > score).length, dong = ban.length + 1, uot = isWater(g.x, g.z), cu = w.state.rong.games['nhay-du'] ?? 0, xu = w.state.coins; this.dong();
    if (uot) w.warp(b.x, b.z + 11, Math.PI); else w.warp(g.x, g.z, g.h); if (score) w.send({ type: 'tro-choi', id: 'nhay-du', score }); if (score >= 60) { w.celebrate(); w.d.sound.win(); } else w.d.sound.good();
    w.reward(`${uot ? 'Ùm! Đáp xuống nước' : g.xa < 1.2 ? 'Ngay hồng tâm' : `Đáp cách tâm ${g.xa.toFixed(1).replace('.', ',')} m`}${dong > 1 ? `, hạng ${hang}/${dong}` : ''}`, w.state.coins - xu, score > cu ? `${score} điểm, kỷ lục mới!` : `${score} điểm, kỷ lục ${cu}`);
  }
  private nhay(dt: number, time: number) {
    const g = this.g!, { player, input, sound, ui } = this.w.d, b = BAI_DAP[g.bai], ban = this.chung ? this.banBe(this.chung.n) : [], trai = input.down('KeyA', 'ArrowLeft'), phai = input.down('KeyD', 'ArrowRight'), toi = input.down('KeyW', 'ArrowUp'), ham = input.down('KeyS', 'ArrowDown'), bung = input.hit('Space') || input.clicked;
    this.dat = Math.max(isWater(g.x, g.z) ? 0 : -9, this.w.d.world.floor(g.x, g.z, g.pha === 'du' ? g.y + 0.6 : undefined)); const tren = V.set(g.x, g.y + 2.4, g.z).clone();
    if (this.dem > 0) { this.dem -= dt; if (this.dem <= 0) sound.gong(2); } else if (g.pha === 'dat') { if ((this.het += dt) > 1.7 && (this.het > 25 || ban.every((f) => f.c === 2))) return this.xong(); }
    else {
      const [x0, y0, z0] = [g.x, g.y, g.z], k = buocNhay(g, { trai, phai, toi, ham, bung }, this.dat, dt); V.set(g.x - x0, g.y - y0, g.z - z0); this.may.add(V); this.nhin.add(V); if (k === 'vong') { sound.coin(); this.w.shout(`Vòng ${g.n}!`, tren); } else if (k === 'hut') sound.tickTock(); else if (k === 'bung') { sound.boom(); sound.squirt(); player.root.add(this.du); if (g.tu) ui.toast('Dù phụ tự bung! Lần sau nhớ bấm Space sớm hơn.', 3); } else if (k === 'dap') { sound.wood(); if (isWater(g.x, g.z)) sound.squirt(); this.w.shout(g.em ? 'Êm ru!' : 'Ui da, cái mông!', tren); }
      if ((this.gio -= dt) < 0) { this.gio = g.pha === 'roi' ? 0.5 : 1.4; sound.squirt(); }
    }
    this.lac += ((+trai - +phai) * (g.pha === 'du' ? 0.42 : 0.3) - this.lac) * Math.min(1, dt * 3); const roi = g.pha === 'roi', cho = this.dem > 0;
    player.hold(g.x, g.y, g.z, g.h, false, (q) => { q.position.set(0, 0, 0); if (cho) { q.rotation.set(0.15, 0, 0); q.pose(0, 0); } else if (roi) { q.position.set(0, -0.2, 0.5); q.rotation.set(toi ? 1.95 : ham ? 1.15 : 1.42, 0, -this.lac); q.roiDu(time, toi); } else if (g.pha === 'du') { q.rotation.set(0.1 + (ham ? -0.18 : 0), 0, -this.lac * 0.8); q.treoDu(time, +trai, +phai, ham); } else { q.rotation.set(0, 0, 0); if (g.em) q.wave(time); else q.sit(time); } });
    // Dù phồng dần ra rồi xẹp xuống khi chạm đất.
    const mo = roi ? 0 : Math.min(1, (this.du.userData.mo ?? 0) + dt * 1.8); this.du.userData.mo = mo; const xep = g.pha === 'dat' ? Math.max(0.05, 1 - this.het * 1.4) : 1, p = Math.sin(Math.min(1, mo * 1.05) * Math.PI * 0.5) * (1 + Math.sin(mo * Math.PI) * 0.12); this.du.visible = !roi; this.du.position.set(0, 1.45, 0); this.du.scale.set(Math.max(0.05, p), Math.max(0.05, p * xep), Math.max(0.05, p)); this.du.rotation.set((ham ? 0.14 : toi ? -0.14 : 0) + (g.pha === 'dat' ? -this.het : 0), 0, -this.lac);
    // Máy bay bay thẳng đi tiếp sau khi thả người.
    const phi = this.phiCo, tq = cho ? 0 : g.t; phi.visible = tq < 7; const gx = Math.sin(b.h), gz = Math.cos(b.h); if (tq < 7) { const [x0, z0] = [b.x - gx * 215, b.z - gz * 215], d = tq * 34 + (cho ? 0 : 1); phi.position.set(x0 + gx * d + gz * 2.6, CAO + 0.6 + tq * tq * 0.5, z0 + gz * d - gx * 2.6); phi.rotation.set(0, b.h, 0); }
    g.vong.forEach((q, i) => { const m = this.vong[i], ke = !q.qua && g.vong.findIndex((o) => !o.qua) === i; m.visible = !q.qua || (q.an && m.scale.x < 1.8); if (q.an) m.scale.addScalar(dt * 3); else m.scale.setScalar(ke ? 1 + Math.sin(time * 6) * 0.04 : 1); (m.material as T.MeshBasicMaterial).color.set(q.an ? '#7de06a' : ke ? '#ff8a2e' : '#ffd23f'); });
    // Hạt mây lao ngược lên cho thấy đang rơi nhanh.
    const kh = this.khoi; kh.visible = roi && !cho; if (kh.visible) { for (let i = 0; i < 60; i++) { const o = i * 3; if (this.hat[o + 1] > g.y + 14 || Math.abs(this.hat[o + 1] - g.y) > 60) { const a = Math.random() * 6.28, r = 3 + Math.random() * 12; this.hat[o] = g.x + Math.sin(a) * r; this.hat[o + 1] = g.y - 12 - Math.random() * 30; this.hat[o + 2] = g.z + Math.cos(a) * r; } } kh.geometry.getAttribute('position').needsUpdate = true; }
    this.bang.textContent = `${b.ten}\nVòng khói: ${g.n}/6\n${roi ? `Rơi ${Math.round(-g.vy * 3.6)} km/h` : `Xuống ${Math.max(0, -g.vy).toFixed(1).replace('.', ',')} m/giây`}${ban.map((f) => `\n${f.ten}: ${f.c === 2 ? `${f.a} điểm` : f.c ? 'đang lái dù' : 'đang rơi'}`).join('')}`;
    for (const f of ban) { let m = this.duBan.get(f.person); if (!m) { m = soloMesh('nd-du', '#38c6d8'); m.position.y = 1.45; f.person.add(m); this.duBan.set(f.person, m); } m.visible = f.c === 1; }
  }
  update(dt: number, time: number) {
    if (this.g) this.nhay(dt, time); const p = this.w.d.player.pos, gan = Math.hypot(p.x - CHOI_DU.x, p.z - CHOI_DU.z) < 90; this.thay.visible = gan; if (gan) { this.thay.pose(0, 0); if (Math.sin(time * 0.7) > 0.6) this.thay.wave(time); }
    BAI_DAP.forEach((b, i) => { this.bia[i].visible = this.g ? this.g.bai === i : Math.hypot(p.x - b.x, p.z - b.z) < 240; });
  }
}
