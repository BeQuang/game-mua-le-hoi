import * as T from 'three';
import { heroOf } from '../data/rong';
import { BAC, DINH, DM, DUONG, SAN, SO_TRAM, TEN_TANG, choBac, diemLeo, gocQuet, trungQuet, type KieuBac } from '../shared/duong-may';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const phut = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Đường Lên Mây: leo các bậc bay xoắn giữa vịnh. Bậc chạy theo đồng hồ thật nên bạn bè thấy cùng một nhịp. */
export class DuongMay implements TroNho {
  readonly group = new T.Group();
  readonly busy = false;
  readonly places: Place[] = [{ name: 'Đường Lên Mây', note: 'Leo lá sen, nón lá, mây tan, mâm quay lên tới đỉnh; bạn bè leo chung được', x: DM.bao.x + 1.6, z: DM.bao.z, game: 'duong-may' }];
  /** Lượt đang leo: trạm cao nhất đã tới, số giây, số lần ngã. */
  luot: { tram: number; giay: number; nga: number; xong: boolean } | null = null;
  private bac: T.Mesh[] = [];
  private quet: { i: number; m: T.Mesh }[] = [];
  /** Mây tan: đã bị giẫm bao nhiêu giây. */
  private giam = new Map<number, number>();
  /** Đang đứng trên bậc nào. */
  tren = -1;
  private day = { x: 0, z: 0, t: 0 };
  private chi: Person;
  constructor(private w: TheGioi) {
    const khuon = new Map<KieuBac | 'quet', T.Mesh>(), lay = (k: KieuBac | 'quet', model: string) => { let m = khuon.get(k); if (!m) khuon.set(k, m = soloMesh(model)); return new T.Mesh(m.geometry, m.material); };
    for (const b of DUONG) {
      const m = lay(b.kieu, BAC[b.kieu].model); m.position.set(b.x, b.y, b.z); m.rotation.y = b.ry; m.castShadow = m.receiveShadow = true; this.bac.push(m); this.group.add(m);
      if (b.kieu === 'mam') for (let k = 0; k < 2; k++) { const q = lay('quet', 'thanh-quet'); q.castShadow = true; q.position.copy(m.position); this.quet.push({ i: b.i, m: q }); this.group.add(q); }
    }
    this.chi = new Person(heroOf('te-thien').look!); const h = w.d.world.height(DM.bao.x, DM.bao.z);
    this.chi.position.set(DM.bao.x, h, DM.bao.z); this.group.add(this.chi); w.d.world.collision.addCircle(DM.bao.x, DM.bao.z, 0.4, h + 2);
  }
  hook() { return false; }
  hud() { const l = this.luot; return l && !l.xong ? `Đường Lên Mây · ${TEN_TANG[l.tram].name} · trạm ${l.tram + 1}/${SO_TRAM} · ${phut(l.giay)}${l.nga ? ` · ngã ${l.nga} lần` : ''}` : null; }
  things(): Thing[] {
    const { player, ui } = this.w.d, p = player.pos, o: Thing[] = []; if (this.w.driving || player.chute) return o;
    if (Math.hypot(p.x - DM.bao.x, p.z - DM.bao.z) < 5 && p.y < 6) { const cu = this.w.state.rong.games['duong-may'] ?? 0; o.push({ x: DM.bao.x, z: DM.bao.z, reach: 3, weight: 3, label: 'Hỏi Tề Thiên về Đường Lên Mây', act: () => ui.toast(cu >= 100 ? `Kỷ lục của bạn là ${cu} điểm. Lên nhanh hơn nữa thì điểm cao hơn!` : 'Nhảy từ lá sen này sang lá sen kia, cứ thế lên tới đỉnh. Lên được thì ta cho mượn mây mà cưỡi!', 6) }); }
    const b = DUONG[this.tren]; if (b?.tram) o.push({ x: b.x, z: b.z, reach: 4, weight: 1, label: 'Nhảy dù xuống đất', act: () => this.xuong() });
    return o;
  }
  private xuong() {
    const { player, sound, ui } = this.w.d, b = player.body, l = this.luot; if (l && !l.xong) this.ghi(l.tram, l.giay); this.luot = null;
    b.x += Math.sin(1.57) * (DM.r + 6); b.vy = 0; b.grounded = false; player.chute = true; sound.whistle(); ui.toast('Bung dù! WASD để lái, giữ Shift để xuống nhanh.', 4);
  }
  private ghi(tram: number, giay: number) {
    const w = this.w, score = diemLeo(tram, giay), cu = w.state.rong.games['duong-may'] ?? 0, truoc = w.state.coins, coMay = w.state.rong.cars.includes('can-dau-van'); if (score <= 0) return;
    w.send({ type: 'tro-choi', id: 'duong-may', score });
    w.reward(tram >= SO_TRAM ? `Lên tới đỉnh trong ${phut(giay)}!` : `Leo tới ${TEN_TANG[tram].name}`, w.state.coins - truoc, tram >= SO_TRAM && !coMay ? 'Được tặng Cân Đẩu Vân, bấm G để gọi' : score > cu ? 'Kỷ lục mới!' : `Kỷ lục: ${cu} điểm`);
  }
  /** Đưa về trạm gần nhất. */
  private ve() {
    const l = this.luot!, s = DUONG.find((b) => b.tram === l.tram)!, k = DUONG[s.i + 1]; l.nga++;
    this.w.warp(s.x, s.z, Math.atan2(k.x - s.x, k.z - s.z), s.y + 0.6); this.w.d.sound.pour(); this.day.t = 0;
    if (l.nga % 5 === 1) this.w.d.ui.toast(TEN_TANG[l.tram].meo, 3.5);
  }
  private dung(i: number) {
    const b = DUONG[i], { ui, sound } = this.w.d, l = this.luot;
    if (!l) { if (b.tram !== DUONG[0].tram && b.kieu !== 'dinh') { this.luot = { tram: 0, giay: 0, nga: 0, xong: false }; for (const q of DUONG) if (q.tram && q.i < i) this.luot.tram = q.tram; ui.toast(`Bắt đầu leo! ${TEN_TANG[this.luot.tram].meo}`, 4); } return; }
    if (b.tram === undefined || b.tram <= l.tram || l.xong) return;
    l.tram = b.tram;
    if (b.kieu !== 'dinh') { sound.good(); ui.toast(`Trạm ${b.tram + 1}: ${TEN_TANG[b.tram].name}. ${TEN_TANG[b.tram].meo}`, 4.5); return; }
    l.xong = true; sound.win(); this.w.celebrate(); this.ghi(SO_TRAM, l.giay);
    const xe = this.w.xe; if (!xe.parked.some((x) => x.id === 'can-dau-van' && Math.hypot(x.body.x - DINH.x, x.body.z - DINH.z) < 12 && x.body.y > DINH.y - 2)) xe.add('can-dau-van', DINH.x + 3.6, DINH.z, 1.57);
  }
  update(dt: number, time: number) {
    const { player, sound, world } = this.w.d, b = player.body, d = Math.hypot(b.x - DM.x, b.z - DM.z);
    this.group.visible = d < 420; if (d > 420) { this.luot = null; return; }
    const t = (Date.now() / 1000) % 86400, gan = d < DM.r + 14 && !player.mount && !player.chute, truoc = this.tren; this.tren = -1;
    for (let i = 0; i < DUONG.length; i++) {
      const q = DUONG[i], s = SAN[i], m = this.bac[i], x0 = s.x, y0 = s.y, z0 = s.z;
      if (q.dong) { Object.assign(s, choBac(q, t)); m.position.set(s.x, s.y, s.z); if (truoc === i && gan && b.vy <= 0.01) { b.x += s.x - x0; b.z += s.z - z0; if (q.dong.kieu === 'doc') b.y += s.y - y0; } }
      if (q.kieu === 'may') {
        let g = this.giam.get(i); if (g !== undefined) { g += dt; if (g > DM.tan + DM.moc) { this.giam.delete(i); g = undefined; s.y = q.y; sound.pour(); } else { this.giam.set(i, g); if (g > DM.tan) s.y = -999; } }
        const k = g === undefined ? 1 : g < DM.tan ? 1 - (g / DM.tan) * 0.25 : 0; m.visible = k > 0; m.scale.setScalar(k || 1); m.position.x = q.x + (g && k ? Math.sin(time * 50) * 0.05 : 0);
      }
      if (gan && b.grounded && b.vy < 0.01 && Math.abs(b.y - s.y) < 0.12 && Math.hypot(b.x - s.x, b.z - s.z) < Math.max(BAC[q.kieu].d, BAC[q.kieu].w) / 2 + 0.3) this.tren = i;
    }
    for (let k = 0; k < this.quet.length; k++) { const q = this.quet[k]; q.m.rotation.y = gocQuet(DUONG[q.i], t) + (k % 2) * Math.PI; }
    if (d < DM.r + 40) { this.chi.rotation.y = Math.atan2(b.x - DM.bao.x, b.z - DM.bao.z); this.chi.pose(0, 0); this.chi.wave(time); }
    if (!gan) { if (this.luot && (player.mount || player.chute || d > 60)) this.luot = null; return; }
    const i = this.tren, o = DUONG[i], l = this.luot; if (l && !l.xong) l.giay += dt;
    if (o) {
      if (i !== truoc) { this.dung(i); if (o.kieu === 'may' && !this.giam.has(i)) this.giam.set(i, 0); }
      if (o.kieu === 'trong') { b.vy = DM.nhun; b.grounded = false; sound.kick(); this.bac[i].scale.y = 0.8; }
      if (o.kieu === 'mam' && this.day.t <= 0 && trungQuet(o, t, b.x, b.z, b.y - o.y)) { const r = Math.hypot(b.x - o.x, b.z - o.z) || 1, c = o.i % 2 ? 1 : -1; this.day = { x: ((b.z - o.z) / r) * c * 6 + ((b.x - o.x) / r) * 4, z: (-(b.x - o.x) / r) * c * 6 + ((b.z - o.z) / r) * 4, t: 0.7 }; b.vy = 4.6; b.grounded = false; sound.wood(); }
    }
    for (const [j, m] of this.bac.entries()) if (DUONG[j].kieu === 'trong' && m.scale.y < 1) m.scale.y = Math.min(1, m.scale.y + dt * 0.8);
    if (this.day.t > 0) { this.day.t -= dt; const [x, z] = world.collision.resolve(b.x + this.day.x * dt, b.z + this.day.z * dt, 0.4, b.y); b.x = x; b.z = z; }
    const l2 = this.luot; if (l2 && !l2.xong) { const s = DUONG.find((q) => q.tram === l2.tram)!; if (b.y < s.y - 9 || (b.y < s.y - 0.9 && (b.swim || (b.grounded && i < 0)))) { if (d > DM.r + 5 && !b.swim && l2.tram === 0) this.luot = null; else this.ve(); } }
  }
}
