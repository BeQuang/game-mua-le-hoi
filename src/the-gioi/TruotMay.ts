import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { CAN_TUYET, CONG_TUYET, MO_NHAY, TT } from '../data/truot-tuyet';
import { Person } from '../entities/Person';
import { bigHeight } from '../shared/dia-hinh';
import { buocLao, choTuyet, DAI_TUYET, diemLao, moiLao, type Lao } from '../shared/truot-tuyet';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import { bangDen } from './PhoBien';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), HAT = 90;
/** Dải tuyết: mặt trên, hai mép tuyết ụ, và bụng dưới xanh nhạt. */
function daiTuyet() {
  const p: number[] = [], c: number[] = [], f: number[] = [], n = TT.nua, cat: [number, number, string][] = [[-n - 1.1, -0.5, '#dbe9f5'], [-n - 0.7, 0.42, '#ffffff'], [-n, 0.1, '#eef5fb'], [-n * 0.5, 0, '#ffffff'], [0, 0, '#f3f8fd'], [n * 0.5, 0, '#ffffff'], [n, 0.1, '#eef5fb'], [n + 0.7, 0.42, '#ffffff'], [n + 1.1, -0.5, '#dbe9f5'], [n * 0.45, -1.7, '#9fc6e6'], [-n * 0.45, -1.7, '#9fc6e6'], [-n - 1.1, -0.5, '#dbe9f5']], mau = new T.Color(), m = cat.length;
  const quang: number[] = []; for (let s = 0; s < DAI_TUYET; s += MO_NHAY.some((q) => s > q - 11 && s < q + 2) ? 0.5 : 2) quang.push(s); quang.push(DAI_TUYET);
  quang.forEach((s, i) => { cat.forEach(([l, y, m0]) => { const q = choTuyet(s, l); p.push(q.x, q.y + y, q.z); mau.set(m0); if (y === 0 && MO_NHAY.some((k) => s > k - 7 && s <= k)) mau.set('#a9d8ff'); c.push(mau.r, mau.g, mau.b); }); if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j, b = i * m + j; f.push(a, a + 1, b, a + 1, b + 1, b); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(f); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); o.receiveShadow = true; return o;
}
/** Đường Trượt Mây: lao ván tuyết trên dải tuyết treo giữa trời, qua cổng cờ, nhảy mô, né người tuyết. */
export class TruotMay implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Đường Trượt Mây', note: 'Lao ván tuyết từ Đỉnh Tuyết xuống Làng Noel, qua cổng, nhảy mô, né người tuyết', x: TT.choi.x + 1, z: TT.choi.z + 3.4, game: 'truot-may' }];
  g: Lao | null = null; chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number; person: Person }[] = () => [];
  private dem = 0; private het = 0; private quit = -9; private may = new T.Vector3(); private nhin = new T.Vector3(); private van = soloMesh('ts-van', '#ff5fa8'); private bui: T.Points; private hat = new Float32Array(HAT * 3); private toc = new Float32Array(HAT * 3); private ke = 0; private bang = document.createElement('div'); private vanBan = new Map<Person, T.Mesh>(); private co: T.Mesh[][] = []; private thay: Person; private coMau: number[] = [];
  constructor(private w: TheGioi) {
    const { x, z } = TT.choi, y = bigHeight(x, z), leu = soloMesh('ts-leu'), bien = bangDen('ĐƯỜNG TRƯỢT MÂY', '#2f8fd6', 4.4, 0.8), d = choTuyet(DAI_TUYET - 8), dich = soloMesh('ts-dich'); leu.position.set(x, y - 0.1, z); w.d.world.collision.addCircle(x, z - 0.6, 1.9, y + 3); bien.position.set(x, y + 3, z + 2.05); dich.position.set(d.x, d.y, d.z); dich.rotation.y = d.ry; dich.scale.x = 1.5; this.group.add(daiTuyet(), leu, bien, dich);
    CONG_TUYET.forEach(([s, l], i) => { this.co.push([-1, 1].map((e) => { const q = choTuyet(s, l + e * TT.rong), m = soloMesh('ts-coc', i % 2 ? '#2f7fd6' : '#e8425a'); m.position.set(q.x, q.y, q.z); m.rotation.y = q.ry + (e > 0 ? Math.PI : 0); this.group.add(m); return m; })); });
    for (const [s, l] of CAN_TUYET) { const q = choTuyet(s, l), m = soloMesh('nguoi-tuyet'); m.position.set(q.x, q.y, q.z); m.rotation.y = q.ry + Math.PI; this.group.add(m); }
    const cum = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.93 }), 120), O = new T.Object3D(); for (let i = 0; i < 120; i++) { const s = 12 + (Math.floor(i / 4) / 30) * (DAI_TUYET - 40), q = choTuyet(s, Math.sin(i * 7.3) * 7), r = 2.2 + Math.abs(Math.sin(i * 3.1)) * 2.4; O.position.set(q.x + Math.sin(i * 2.1) * 3, q.y - 3.4 - r * 0.45, q.z + Math.cos(i * 1.7) * 3); O.scale.set(r * 1.35, r * 0.75, r * 1.2); O.updateMatrix(); cum.setMatrixAt(i, O.matrix); } cum.computeBoundingSphere(); this.group.add(cum);
    this.thay = new Person({ ...looksFor('dinh-tuyet')[0], top: '#2f8fd6', hat: 'len', hatColor: '#ff5fa8', glasses: 'ram' }); this.thay.position.set(x - 0.6, y + 0.14, z + 0.4); this.group.add(this.thay);
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(this.hat, 3)); this.bui = new T.Points(h, new T.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.85, depthWrite: false })); this.bui.frustumCulled = false; this.bui.visible = this.van.visible = false; this.group.add(this.bui, this.van); this.bang.className = 'bangky'; this.bang.hidden = true; document.body.append(this.bang);
  }
  get busy() { return !!this.g; }
  things(): Thing[] { const p = this.w.d.player.pos, x = TT.choi.x, z = TT.choi.z + 2.6; return this.busy || this.w.driving || Math.hypot(p.x - x, p.z - z) > 4.5 ? [] : [{ x, z, reach: 4.5, weight: 2, label: 'Trượt tuyết', act: () => this.vao() }]; }
  hud() { const g = this.g; return !g ? null : this.dem > 0 ? `Sẵn sàng... ${Math.ceil(this.dem)}` : g.xong ? 'Tới đích!' : g.te > 0 ? g.cuoi : g.bay > 0.12 ? 'A D xoay · S nắm ván' : `A D lượn · W khom · S thắng · Space nhảy · ${Math.min(99, Math.round((g.s / DAI_TUYET) * 100))}%`; }
  hook() { if (!this.g) return false; const t = performance.now() / 1000; if (t - this.quit < 2) this.dong(); else { this.quit = t; this.w.d.ui.toast('Bấm E lần nữa để nghỉ.', 2); } return true; }
  nghi() { this.dong(); }
  vaoChung(n: number, lan: number, qua: number) { this.vao(); if (!this.g) return; this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.g.l = [0, 3, -3][lan]; this.dem = Math.max(0.5, 9 - qua); }
  goi(): unknown[] | null { const c = this.chung, g = this.g; return c && g ? ['tt', c.n, c.lan, g.xong ? diemLao(g) : 0, Math.round(g.s), g.xong ? 1 : 0, []] : null; }
  vao() {
    const { player, view, input, sound, ui } = this.w.d; if (this.w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.'); this.w.vui.sung.toggle(false); this.w.warp(TT.choi.x + 4, TT.choi.z + 4, 0); const g = this.g = moiLao(); player.busy = true; input.free = false; this.dem = 3; this.het = 0; this.quit = -9; this.van.visible = this.bui.visible = true; this.hat.fill(-99); this.bang.hidden = false; this.coMau = []; sound.whistle();
    const p = choTuyet(g.s, g.l); this.may.set(p.x - Math.sin(p.ry) * 8, p.y + 4, p.z - Math.cos(p.ry) * 8); this.nhin.set(p.x, p.y + 1, p.z);
    view.film = (c) => { const q = choTuyet(g.s, g.l), sau = choTuyet(g.s - 6.5, g.l * 0.85), xa = choTuyet(g.s + 9, g.l * 0.7), h = g.y - q.y, k = 0.2; this.may.lerp(V.set(sau.x, Math.max(sau.y, q.y) + 3.3 + h * 0.8, sau.z), k); this.nhin.lerp(V.set(xa.x, xa.y + 0.9 + h * 0.6, xa.z), k); c.position.copy(this.may); c.lookAt(this.nhin); c.rotateZ(-g.nghieng * 0.14); const f = 56 + Math.min(16, g.v * 0.7); c.fov += (f - c.fov) * 0.06; c.updateProjectionMatrix(); };
  }
  private dong() { const { player, view, world } = this.w.d, xong = this.g?.xong, d = choTuyet(DAI_TUYET - 1); this.g = null; this.chung = null; view.film = null; player.busy = false; player.body3d.rotation.set(0, 0, 0, 'XYZ'); player.body3d.position.set(0, 0, 0); this.van.visible = this.bui.visible = false; this.bang.hidden = true; for (const m of this.vanBan.values()) m.removeFromParent(); this.vanBan.clear(); this.co.forEach((c) => c.forEach((m) => { m.scale.setScalar(1); })); const [x, z] = xong ? world.collision.resolve(d.x, d.z, 0.6) : [TT.choi.x + 1, TT.choi.z + 4]; this.w.warp(x, z, xong ? d.ry : Math.PI); }
  private phun(x: number, y: number, z: number, n: number, manh: number) { for (let i = 0; i < n; i++) { const o = (this.ke++ % HAT) * 3; this.hat[o] = x + (Math.random() - 0.5) * 0.7; this.hat[o + 1] = y + 0.05; this.hat[o + 2] = z + (Math.random() - 0.5) * 0.7; this.toc[o] = (Math.random() - 0.5) * manh; this.toc[o + 1] = Math.random() * manh * 0.7 + 0.6; this.toc[o + 2] = (Math.random() - 0.5) * manh; } }
  private truot(dt: number, time: number) {
    const g = this.g!, { player, input, sound } = this.w.d, ban = this.chung ? this.banBe(this.chung.n) : [], d = (...k: string[]) => input.down(...k), tren = V.set(0, 0, 0).clone();
    if (this.dem > 0) { this.dem -= dt; if (this.dem <= 0) sound.gong(2); } else if (g.xong) {
      if ((this.het += dt) > 1.5 && (this.het > 30 || ban.every((f) => f.c))) { const s = diemLao(g), hang = 1 + ban.filter((f) => f.a > s).length, dong = ban.length + 1, n = g.cong.filter((c) => c === 1).length, w = this.w, cu = w.state.rong.games['truot-may'] ?? 0, xu = w.state.coins, t = g.t; this.dong(); if (s) w.send({ type: 'tro-choi', id: 'truot-may', score: s }); if (s >= 60) { w.celebrate(); sound.win(); } else sound.good(); w.reward(`${t.toFixed(1).replace('.', ',')} giây, qua ${n}/10 cổng${dong > 1 ? `, hạng ${hang}/${dong}` : ''}`, w.state.coins - xu, s > cu ? `${s} điểm, kỷ lục mới!` : `${s} điểm, kỷ lục ${cu}`); return; }
    } else {
      const tro = g.tro, k = buocLao(g, { trai: d('KeyA', 'ArrowLeft'), phai: d('KeyD', 'ArrowRight'), khom: d('KeyW', 'ArrowUp'), ham: d('KeyS', 'ArrowDown'), nhay: input.hit('Space') || input.clicked, nam: d('KeyS', 'ArrowDown') }, dt), q = choTuyet(g.s, g.l); tren.set(q.x, g.y + 2.5, q.z);
      if (k === 'cong') { sound.coin(); this.w.shout(`Cổng ${g.cong.filter((c) => c === 1).length}!`, tren); } else if (k === 'hut') sound.bad(); else if (k === 'te') { sound.boom(); this.w.shout(g.cuoi, tren); this.phun(q.x, q.y, q.z, 40, 5); } else if (k === 'dap') { sound.wood(); this.phun(q.x, q.y, q.z, 14, 3); } else if (k === 'tro') { sound.good(); this.w.shout(`${g.cuoi}! +${g.tro - tro}`, tren); this.phun(q.x, q.y, q.z, 18, 3); } else if (k === 'bay') sound.squirt(); else if (k === 'dich') { sound.whistle(); this.phun(q.x, q.y, q.z, 40, 6); }
    }
    g.cong.forEach((c, i) => { if (c && this.coMau[i] !== c) { this.coMau[i] = c; for (const m of this.co[i]) m.scale.setScalar(c === 1 ? 1.25 : 0.7); } });
    const p = choTuyet(g.s, g.l), h = p.ry + g.h, y = Math.max(g.y, p.y), te = g.te > 0, tr = choTuyet(g.s + 0.8, g.l), sa = choTuyet(g.s - 0.8, g.l), doc = g.bay ? -g.vy * 0.018 : Math.atan2(sa.y - tr.y, 1.6), n = this.van; n.position.set(p.x, y, p.z); n.rotation.set(0, h, 0, 'YXZ'); n.rotateX(doc); n.rotateZ(-g.nghieng * 0.8); n.rotateY(g.xoay + (g.xong ? 1.4 : 0));
    player.hold(p.x, y + 0.13, p.z, h, false, (q) => { q.rotation.set(0, 0, 0, 'YXZ'); if (te) { q.rotation.x = -1.35; q.position.y = 0.15; q.pose(0, 0); return; } if (g.xong) { q.wave(time); return; } q.rotation.set(doc * 0.55, 0, -g.nghieng); q.rotateY(Math.PI / 2 + g.xoay); q.truot(g.bay ? (d('KeyS', 'ArrowDown') ? 1 : 0.6) : d('KeyW', 'ArrowUp') ? 0.85 : 0.4); });
    if (!g.bay && !te && !g.xong && this.dem <= 0 && Math.random() < 0.25 + g.v / 26 + Math.abs(g.nghieng)) this.phun(p.x - Math.sin(h) * 0.6, p.y, p.z - Math.cos(h) * 0.6, 1 + Math.round(Math.abs(g.nghieng) * 6), 1.4 + Math.abs(g.nghieng) * 4);
    for (let i = 0; i < HAT * 3; i += 3) { this.toc[i + 1] -= 7 * dt; this.hat[i] += this.toc[i] * dt; this.hat[i + 1] += this.toc[i + 1] * dt; this.hat[i + 2] += this.toc[i + 2] * dt; } this.bui.geometry.getAttribute('position').needsUpdate = true;
    this.bang.textContent = `Đường Trượt Mây\n${g.t.toFixed(1).replace('.', ',')} giây · ${Math.round(g.v * 3.6)} km/h\nCổng ${g.cong.filter((c) => c === 1).length}/10 · nhào lộn ${g.tro}${ban.map((f) => `\n${f.ten}: ${f.c ? `${f.a} điểm` : `${Math.round((f.b / DAI_TUYET) * 100)}%`}`).join('')}`;
    for (const f of ban) if (!this.vanBan.has(f.person)) { const m = soloMesh('ts-van', '#38c6d8'); m.position.y = -0.13; m.rotation.y = Math.PI / 2; f.person.add(m); this.vanBan.set(f.person, m); }
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, xa = Math.hypot(p.x - TT.choi.x, p.z - TT.choi.z); this.group.visible = Math.hypot(p.x - 120, p.z + 740) < 420; if (!this.group.visible && !this.g) return; this.thay.visible = xa < 70; if (this.thay.visible) { this.thay.pose(0, 0); if (Math.sin(time * 0.8) > 0.5) this.thay.wave(time); } if (this.g) this.truot(dt, time);
  }
}
