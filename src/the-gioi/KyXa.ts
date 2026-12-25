import * as T from 'three';
import { BAN_CUNG, bayBia, duongNgua, KINH, MA_QUAN, VONG_DAI, type Bia } from '../data/kinh-thanh';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { Xe } from '../world/XeCo';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), W = new T.Vector3(), Z = new T.Vector3(0, 0, 1), TAM = 1.5;
interface Dich extends Bia { mesh: T.Object3D; p: T.Vector3; ry: number; trung: number }
interface Ten { mesh: T.Object3D; v: T.Vector3; t: number; dinh: number }
const XEP: [number, string][] = [[210, 'Thần tiễn'], [150, 'Cung thủ cấm vệ'], [90, 'Lính mới tài cao'], [0, 'Bắn cho ngựa vui']];

/** Cưỡi ngựa bắn cung quanh Kinh thành Huế: ngựa tự chạy theo đường, người chơi lo ngắm, giương cung và thả tên. */
export class KyXa implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Cưỡi ngựa bắn cung', note: 'Hai vòng quanh hoàng cung, ba mươi bia', x: MA_QUAN.x, z: MA_QUAN.z, game: 'ky-xa' }];
  private quan = new Person({ outfit: 'ngu-than', top: '#b3261e', bottom: '#2b2b38', accent: '#ffd23f', hat: 'khan', hatColor: '#7c1a16', face: 'rau' });
  private flag = soloMesh('co-ngu-sac');
  private bow = soloMesh('cung');
  private nock = soloMesh('mui-ten');
  private horse: Xe | null = null;
  private g: { t: number; s: number; v: number; lech: number; vong: number; diem: number; chuoi: number; dai: number; trung: number; ban: number; keo: number; giu: boolean; dich: Dich[]; het: number; quit: number; noi: { text: string; t: number } } | null = null;
  private ten: Ten[] = [];
  constructor(private w: TheGioi) {
    const { world } = w.d, y = world.height(MA_QUAN.x, MA_QUAN.z);
    this.quan.position.set(MA_QUAN.x, y, MA_QUAN.z); this.quan.rotation.y = Math.PI; world.collision.addCircle(MA_QUAN.x, MA_QUAN.z, 0.4, y + 2);
    this.flag.position.set(KINH.x + 38, world.height(KINH.x + 38, KINH.z + 90) + 21.2, KINH.z + 90);
    this.bow.visible = this.nock.visible = false;
    this.group.add(this.quan, this.flag, this.bow, this.nock);
  }
  get busy() { return !!this.g; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.g || this.w.driving || Math.hypot(p.x - MA_QUAN.x, p.z - MA_QUAN.z) > 6 ? [] : [{ x: MA_QUAN.x, z: MA_QUAN.z, reach: 4, weight: 2, label: 'Cưỡi ngựa bắn cung', act: () => { if (this.w.busyNow) this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy lên ngựa.'); else this.w.fade('Lên ngựa, đeo cung!', () => this.start()); } }];
  }
  start() {
    const { player, view, input, world, ui, sound } = this.w.d, p = duongNgua(0);
    this.w.vui.sung.toggle(false);
    this.horse ??= new Xe('bach-ma', p.x, p.z, p.ry, world); this.horse.solid(false); this.group.add(this.horse.root);
    this.g = { t: -3, s: 0, v: 0, lech: 0, vong: 0, diem: 0, chuoi: 0, dai: 0, trung: 0, ban: 0, keo: 0, giu: false, dich: [], het: 0, quit: -9, noi: { text: '', t: 0 } };
    this.dat(0);
    player.mount = this.horse; player.gesture = (q) => { const g = this.g; if (!g) return; q.gallop(g.s * 0.8, 0.6); q.bow(view.pitch, this.lech(), g.keo); };
    view.aim = true; view.cao = 1.25; input.free = true; view.yaw = p.ry + Math.PI; view.pitch = 0.05; document.body.classList.add('aim');
    this.bow.visible = true; sound.whistle(); ui.toast('Ngựa tự chạy. Giữ chuột để giương cung, thả ra để bắn. A D đổi làn, W S nhanh chậm.', 5);
  }
  /** Góc giữa hướng ngắm và hướng ngựa chạy, để người vặn mình theo. */
  private lech() { const a = this.w.d.view.yaw + Math.PI - this.horse!.body.heading; return T.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -2.3, 2.3); }
  private dat(vong: number) {
    const g = this.g!, { world } = this.w.d;
    for (const d of g.dich) d.mesh.removeFromParent();
    this.ten = this.ten.filter((t) => { t.mesh.removeFromParent(); return false; });
    g.dich = bayBia(vong).map((b) => {
      const p = duongNgua(b.s, b.lech), e = duongNgua(b.s - 15), mesh = new T.Group(), y = world.height(p.x, p.z); mesh.add(soloMesh(b.loai === 'den' ? 'den-bong' : 'bia-cung', '#ff5a3a'));
      if (b.loai === 'den') mesh.children[0].scale.setScalar(2.1);
      const ry = Math.atan2(e.x - p.x, e.z - p.z); mesh.position.set(p.x, y + b.cao, p.z); mesh.rotation.y = ry; this.group.add(mesh);
      return { ...b, mesh, p: mesh.position.clone(), ry, trung: 0 };
    });
  }
  hook() {
    const g = this.g; if (!g) return false;
    if (g.het || g.t - g.quit < 2) { if (!g.het) { this.w.d.ui.toast('Ngựa cũng thở phào. Lần sau bắn tiếp nha!'); this.xong(); } } else { g.quit = g.t; this.w.d.ui.toast('Bấm E lần nữa để xuống ngựa.', 2); }
    return true;
  }
  hud(): string | null {
    const g = this.g; if (!g) return null;
    if (g.t < 0) return `Chuẩn bị... ${Math.ceil(-g.t)}`;
    return `Vòng ${Math.min(g.vong + 1, BAN_CUNG.vong)}/${BAN_CUNG.vong} · ${g.diem} điểm · trúng ${g.trung}${g.chuoi > 2 ? ` · liền ${g.chuoi} mũi` : ''}${g.noi.t > 0 ? ` · ${g.noi.text}` : ''}`;
  }
  private xong() {
    const { player, view, input, world } = this.w.d, g = this.g!, p = duongNgua(g.s, -5);
    for (const d of g.dich) d.mesh.removeFromParent(); for (const t of this.ten) t.mesh.removeFromParent(); this.ten = [];
    this.g = null; player.mount = null; player.gesture = null; view.aim = false; view.cao = 0; view.pitch = 0.36; input.free = false; document.body.classList.remove('aim', 'charge');
    this.bow.visible = this.nock.visible = false; this.horse!.root.removeFromParent();
    const [x, z] = world.collision.resolve(p.x, p.z, 0.45, world.floor(p.x, p.z)); Object.assign(player.body, { x, z, y: world.floor(x, z), vy: 0, speed: 0 });
  }
  private cuoi() {
    const g = this.g!, w = this.w, before = w.state.coins, old = w.state.rong.games['ky-xa'] ?? 0, diem = g.diem;
    this.xong(); if (diem) w.send({ type: 'tro-choi', id: 'ky-xa', score: diem });
    w.reward(`${XEP.find(([n]) => diem >= n)![1]}: ${diem} điểm, trúng ${g.trung}/${g.ban} mũi`, w.state.coins - before, diem > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); w.d.sound.win();
  }
  private ghi(d: Dich, diem: number, at: T.Vector3) {
    const g = this.g!, { sound } = this.w.d;
    g.chuoi++; g.dai = Math.max(g.dai, g.chuoi); g.trung++; d.trung = 0.001; const them = Math.min(5, Math.floor(g.chuoi / 3)); g.diem += diem + them;
    g.noi = { text: `${diem >= 10 ? 'Hồng tâm!' : diem >= 8 ? 'Đẹp!' : 'Trúng!'} +${diem + them}`, t: 1.3 }; sound.wood(); if (diem >= 8) sound.good(); void at;
  }
  private thaTen(from: T.Vector3, dir: T.Vector3) {
    const g = this.g!, mesh = soloMesh('mui-ten'), { view, sound } = this.w.d, to = V.copy(dir).multiplyScalar(view.shoulder + 26).add(view.camera.position).sub(from), v = (0.45 + 0.55 * g.keo) * BAN_CUNG.ten, l = to.length();
    to.normalize(); to.y += (4.9 * l) / (v * v); mesh.scale.setScalar(1.25); mesh.position.copy(from); this.group.add(mesh); this.ten.push({ mesh, v: to.clone().normalize().multiplyScalar(v), t: 0, dinh: 0 }); g.ban++; sound.squirt(); sound.tickTock();
    if (this.ten.length > 40) this.ten.shift()!.mesh.removeFromParent();
  }
  update(dt: number, time: number) {
    const { player, input, view, world, sound } = this.w.d, p = player.pos, g = this.g, d = Math.hypot(p.x - KINH.x, p.z - KINH.z);
    this.group.visible = d < 420; if (!this.group.visible) return;
    this.flag.rotation.y = 0.5 + Math.sin(time * 0.7) * 0.22; this.flag.scale.x = 1 + Math.sin(time * 3.1) * 0.03; this.flag.rotation.x = Math.sin(time * 2.3) * 0.05;
    this.quan.visible = d < 130; if (this.quan.visible) { this.quan.pose(0, 0); if (d < 60 && Math.sin(time * 0.5) > 0.6) this.quan.wave(time); }
    if (!g) return;
    const h = this.horse!, b = h.body, truoc = g.s; g.t += dt; g.noi.t -= dt;
    const muon = g.t < 0 ? 0 : g.het ? 4 : BAN_CUNG.nhanh + (+input.down('KeyW', 'ArrowUp') - +input.down('KeyS', 'ArrowDown')) * 2.6;
    g.v += (muon - g.v) * Math.min(1, dt * 1.6); g.s += g.v * dt;
    g.lech = T.MathUtils.clamp(g.lech + (+input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft')) * 3 * dt, -2, 2);
    const at = duongNgua(g.s, g.lech); Object.assign(b, { x: at.x, z: at.z, y: world.floor(at.x, at.z), heading: at.ry, v: g.v, roll: 0, pitch: 0 }); h.draw(dt, time); h.sight(0);
    if (g.v > 3 && Math.floor(g.s / 2.4) !== Math.floor(truoc / 2.4)) sound.hitDrum(1, false);
    if (!g.het && g.s >= VONG_DAI * (g.vong + 1)) { g.vong++; if (g.vong >= BAN_CUNG.vong) { g.het = g.t; sound.gong(1); } else { this.dat(g.vong); sound.gong(3); this.w.d.ui.toast('Vòng cuối! Bia đã đổi chỗ.', 2); } }
    if (g.het && g.t - g.het > 1.6) return this.cuoi();
    // Giương cung và ngắm.
    const cp = Math.cos(view.pitch), dir = W.set(-Math.sin(view.yaw) * cp, -Math.sin(view.pitch), -Math.cos(view.yaw) * cp).clone(), a = view.yaw + Math.PI, from = new T.Vector3(b.x + Math.sin(a) * 0.5, b.y + 2.2, b.z + Math.cos(a) * 0.5);
    this.bow.position.copy(from); this.bow.rotation.set(view.pitch, a, 0.12, 'YXZ'); this.nock.visible = g.keo > 0.03; this.nock.position.copy(from).addScaledVector(dir, 0.22 - g.keo * 0.34); this.nock.quaternion.setFromUnitVectors(Z, dir);
    const giu = input.mouse && !this.w.busy && g.t >= 0 && !g.het;
    if (giu) g.keo = Math.min(1, g.keo + dt / 0.42); else if (g.giu && g.keo > 0.22) { this.thaTen(from, dir); g.keo = 0; } else g.keo = 0;
    g.giu = giu; document.getElementById('cross')!.style.setProperty('--p', String(g.keo)); document.body.classList.toggle('charge', giu);
    // Bia chạy, bia vừa trúng thì rung, bia bỏ lỡ thì mất chuỗi.
    for (const q of g.dich) {
      if (q.loai === 'chay' && !q.trung) { const r = Math.sin(g.t * 1.3 + q.s) * 2.2; q.mesh.position.set(q.p.x + Math.cos(q.ry) * r, q.p.y, q.p.z - Math.sin(q.ry) * r); }
      if (q.loai === 'den' && !q.trung) q.mesh.position.y = q.p.y + Math.sin(g.t * 1.6 + q.s) * 0.4;
      if (q.trung) { q.trung += dt; if (q.loai === 'den') { q.mesh.position.y -= q.trung * 6 * dt; q.mesh.scale.setScalar(Math.max(0.01, 1 - q.trung)); } else q.mesh.rotation.x = -Math.min(1.45, q.trung * q.trung * 3); }
      else if (g.s - g.vong * VONG_DAI > q.s + 9) { q.trung = 50; g.chuoi = 0; q.mesh.visible = false; }
    }
    for (const t of this.ten) {
      if (t.dinh) { t.dinh += dt; continue; }
      t.t += dt; const n = 3;
      for (let i = 0; i < n && !t.dinh; i++) {
        const m = t.mesh.position; V.copy(m); t.v.y -= (9.8 * dt) / n; m.addScaledVector(t.v, dt / n);
        for (const q of g.dich) if (!q.trung) {
          if (q.loai === 'den') { if (m.distanceTo(W.copy(q.mesh.position)) < 0.85) { this.ghi(q, 8, m); t.dinh = 1; t.mesh.visible = false; break; } continue; }
          // Mũi tên xuyên mặt phẳng của bia ở điểm nào.
          const nx = Math.sin(q.ry), nz = Math.cos(q.ry), k0 = (V.x - q.mesh.position.x) * nx + (V.z - q.mesh.position.z) * nz, k1 = (m.x - q.mesh.position.x) * nx + (m.z - q.mesh.position.z) * nz;
          if (k0 * k1 > 0 || Math.abs(k0 - k1) < 1e-6) continue;
          const f = k0 / (k0 - k1), x = V.x + (m.x - V.x) * f - q.mesh.position.x, y = V.y + (m.y - V.y) * f - q.mesh.position.y - TAM, z = V.z + (m.z - V.z) * f - q.mesh.position.z, r = Math.hypot(x * nz - z * nx, y);
          if (r > 0.86) continue;
          this.ghi(q, r < 0.22 ? 10 : r < 0.42 ? 8 : r < 0.62 ? 6 : 4, m); t.dinh = 1; q.mesh.attach(t.mesh); break;
        }
        if (!t.dinh && (m.y < world.height(m.x, m.z) || t.t > 3)) { t.dinh = 1; if (t.t > 3) t.mesh.visible = false; }
      }
      if (!t.dinh) t.mesh.quaternion.setFromUnitVectors(Z, W.copy(t.v).normalize());
    }
  }
}
