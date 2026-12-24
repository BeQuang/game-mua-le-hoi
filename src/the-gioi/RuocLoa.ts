import * as T from 'three';
import { wayTo } from '../shared/chi-duong';
import { CACH, CHAY_THEO, CONG_HC, DUOI, DUT, GIAY_RUOC, MOI_NHOM, NGHE, NHOM, Vet, cumKhach, diemRuoc } from '../shared/ruoc-loa';
import { Person, type Look } from '../entities/Person';
import type { Thing } from '../village/Village';
import type { Xe } from '../world/XeCo';
import { clockText, column, pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

interface Khach { p: Person; x: number; z: number; ry: number; cum: number; /** Đứng nghe, nối đuôi, hay đã tới cổng. */ o: 'dung' | 'theo' | 've'; s: number; nghi: number }
const AO: Look[] = [
  { top: '#e8722a', bottom: '#2b2b34', hat: 'luoi-trai', hatColor: '#2f7fd6' }, { outfit: 'ba-ba', top: '#7a4fb0', bottom: '#1e1b22', hat: 'non', scarf: 'ran', hair: 'bui' }, { outfit: 'hoodie', top: '#3f9f4a', bottom: '#23242c', hair: 'xoan' }, { outfit: 'ao-dai', top: '#f3a6c0', bottom: '#fffaf0', hair: 'dai' },
  { top: '#2f8fb8', bottom: '#f2f0ea', beard: true }, { top: '#ffd23f', bottom: '#ef7fa6', hair: 'be' }, { outfit: 'ngu-than', top: '#23415e', bottom: '#f2f0ea', hat: 'khan', hatColor: '#23415e' }, { outfit: 'thai', top: '#20203a', bottom: '#1a1a24', accent: '#c9304b', sash: '#ffd23f' },
];
const RU = ['Nhạc bốc quá, đi luôn!', 'Hội chợ hả? Chờ tui với!', 'Nối đuôi bà con ơi!', 'Lâu rồi mới nghe lô tô!'], MET = ['Chạy lẹ quá, thở không nổi!', 'Từ từ thôi bác tài ơi!', 'Thôi tui đứng đây chờ chuyến sau.'];
const V = new T.Vector3(), NHAC = [69, 72, 74, 76, 74, 72, 69, 67, 69, 74, 72, 76, 79, 76, 74, 72];

/** Rước khách về hội: lái xe loa quanh Phố Thị và Phố Cổ, dắt cả đoàn người nhảy múa về cổng Hội Chợ Đêm. */
export class RuocLoa implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Thi rước khách bằng xe loa', note: 'Lái xe loa dạo phố, bà con nối đuôi nhảy theo về Hội Chợ Đêm', x: CONG_HC.x + 6, z: CONG_HC.z + 3, game: 'ruoc-loa' }];
  van: { con: number; ve: number; xe: Xe; vet: Vet } | null = null;
  private khach: Khach[] = []; private cot = column('#ffd23f', CONG_HC.r, 9); private nhip = 0; private noi = 0; private co: Person;
  constructor(private w: TheGioi) {
    this.cot.position.set(CONG_HC.x, w.d.world.height(CONG_HC.x, CONG_HC.z), CONG_HC.z); this.group.add(this.cot);
    this.co = new Person({ outfit: 'ao-dai', top: '#e0338a', bottom: '#fffaf0', accent: '#ffd23f', hair: 'bui', hat: 'hoa', hatColor: '#ffd23f' }); this.co.position.set(0, 1.1, -1.3); this.co.rotation.y = Math.PI;
  }
  get busy() { return !!this.van; }
  private get duoi() { return this.khach.filter((k) => k.o === 'theo'); }
  things(): Thing[] {
    const p = this.w.d.player.pos, q = this.places[0]; if (this.van || (this.w.driving && this.w.driving.id !== 'xe-loa') || Math.hypot(p.x - q.x, p.z - q.z) > 14) return [];
    return [{ x: q.x, z: q.z, reach: this.w.driving ? 9 : 3.4, weight: 2, label: 'Lái xe loa đi rước khách', act: () => this.vao() }];
  }
  hud() { const v = this.van; return v && `Rước khách về hội · đã về ${v.ve}/${NHOM * MOI_NHOM} · đang theo ${this.duoi.length} · còn ${clockText(Math.max(0, v.con))} · chạy chậm thôi kẻo rớt khách · F nghỉ`; }
  hook() { return this.busy; }
  /** Chỉ tới mép đường ngay trước mặt nhóm khách gần nhất, đuôi dài rồi thì chỉ về cổng. */
  aim(): { x: number; z: number } | null {
    if (!this.van) return null; const p = this.w.d.player.pos, cho = this.khach.filter((k) => k.o === 'dung').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; return this.duoi.length >= 12 || !cho ? CONG_HC : { x: cho.x + Math.sin(cho.ry) * 4.5, z: cho.z + Math.cos(cho.ry) * 4.5 };
  }
  private vao() {
    const w = this.w; if (w.vui.playing) return;
    w.fade('Lên xe loa của Hội Chợ Đêm', () => {
      if (w.driving) w.leave(); const c = cumKhach(), l = wayTo(CONG_HC.x, CONG_HC.z, c[0].x, c[0].z).line, h = Math.atan2(l[1][0] - l[0][0], l[1][1] - l[0][1]), xe = w.xe.add('xe-loa', CONG_HC.x, CONG_HC.z, h, w.state.rong.paint['xe-loa'] ?? '#d8362f'); w.enter(xe); w.duoi.clear(); w.d.view.yaw = h + Math.PI; xe.root.add(this.co);
      this.don(); let i = 0; c.forEach((q, cum) => { for (let k = 0; k < MOI_NHOM; k++) { const p = new Person(AO[i++ % AO.length]), x = q.x + Math.cos(q.ry) * (k - 1) * 1.1, z = q.z - Math.sin(q.ry) * (k - 1) * 1.1; p.position.set(x, w.d.world.floor(x, z), z); p.rotation.y = q.ry; this.group.add(p); this.khach.push({ p, x, z, ry: q.ry, cum, o: 'dung', s: 0, nghi: 0 }); } });
      this.van = { con: GIAY_RUOC, ve: 0, xe, vet: new Vet() }; this.cot.visible = true; w.d.ui.toast('Chạy tới gần các nhóm bà con đứng lề đường, họ sẽ nối đuôi nhảy theo. Có đuôi rồi thì đi chậm, dắt về cột sáng ở cổng hội chợ.', 8);
    });
  }
  private don() { for (const k of this.khach) { k.p.removeFromParent(); k.p.dispose(); } this.khach = []; }
  private het() {
    const v = this.van!, w = this.w, score = diemRuoc(v.ve, v.con), cu = w.state.rong.games['ruoc-loa'] ?? 0, truoc = w.state.coins, chua = !w.state.rong.cars.includes('xe-loa'), du = v.ve >= NHOM * MOI_NHOM; this.van = null; this.cot.visible = false;
    w.fade('Về cổng hội chợ', () => {
      this.co.removeFromParent(); if (w.driving) w.leave(); if (w.xe.parked.includes(v.xe)) w.xe.remove(v.xe); this.don(); w.warp(this.places[0].x, this.places[0].z, 0); if (score <= 0) return; w.send({ type: 'tro-choi', id: 'ruoc-loa', score }); w.d.sound.win(); if (du) w.celebrate();
      w.reward(du ? 'Cả phố kéo về hội!' : `Rước được ${v.ve} người về hội`, w.state.coins - truoc, chua && w.state.rong.cars.includes('xe-loa') ? 'Được tặng xe loa, bấm G để gọi' : score > cu ? 'Kỷ lục mới!' : `Kỷ lục: ${cu} điểm`);
    });
  }
  /** Nhạc của xe loa: trống giữ nhịp và một câu hát lô tô lặp lại. */
  private hat(dt: number) { const t = this.nhip; this.nhip += dt * 4.4; if (Math.floor(t) === Math.floor(this.nhip)) return; const n = Math.floor(this.nhip), { sound } = this.w.d; if (n % 4 === 0) sound.hitDrum(0, true); else if (n % 4 === 2) sound.hitDrum(1, true); if (n % 2 === 0) sound.sing(NHAC[(n / 2) % NHAC.length], 0.22, 0.5); }
  update(dt: number, time: number, _night: number) {
    const w = this.w, xe = w.driving?.id === 'xe-loa' ? w.driving : null, v = this.van; if (xe) this.hat(dt);
    if (!v) { if (xe && Math.abs(xe.body.v) < 5) for (const q of w.nguoi.list) if (q.jump <= 0 && Math.hypot(q.x - xe.body.x, q.z - xe.body.z) < 13) q.person.dance(time * 2 + q.seed, 1); return; }
    if (xe !== v.xe) return this.het(); v.con -= dt; const b = v.xe.body; v.vet.them(b.x, b.z); this.noi -= dt; this.co.dance(time * 2, 1);
    let thu = 0;
    for (const k of this.khach) {
      const p = k.p;
      if (k.o === 'dung') {
        k.nghi -= dt; const d = Math.hypot(b.x - k.x, b.z - k.z); if (d < 130) { if (d < 30) p.dance(time * 2 + k.cum, 1); else p.wave(time + k.cum); } p.visible = d < 170;
        if (d < NGHE && Math.abs(b.v) < 15 && k.nghi <= 0) { k.o = 'theo'; k.s = -1; w.d.sound.coin(); if (this.noi <= 0) { this.noi = 2; w.shout(pick(RU), V.set(k.x, p.position.y + 2.2, k.z)); } }
        continue;
      }
      if (k.o === 've') { k.s += dt; const [tx, tz] = [CONG_HC.x + Math.sin(k.cum * 2.1 + k.ry) * 3.5, CONG_HC.z + 9 + (k.cum % 5) * 1.6], d = Math.hypot(tx - k.x, tz - k.z); if (d > 0.4) { const m = Math.min(d, dt * 4.5); k.x += ((tx - k.x) / d) * m; k.z += ((tz - k.z) / d) * m; p.rotation.y = Math.atan2(tx - k.x, tz - k.z); p.pose(k.s * 10, 1); } else p.dance(time * 2 + k.cum, 1); p.position.set(k.x, w.d.world.floor(k.x, k.z), k.z); continue; }
      const dich = Math.max(0, v.vet.s - DUOI - thu * CACH), cho = v.vet.tai(k.s < 0 ? dich : k.s); thu++; if (!cho) continue;
      if (k.s < 0) { const [x, z] = cho, d = Math.hypot(x - k.x, z - k.z), m = Math.min(d, dt * CHAY_THEO); if (d < 0.5) k.s = dich; else { k.x += ((x - k.x) / d) * m; k.z += ((z - k.z) / d) * m; p.rotation.y = Math.atan2(x - k.x, z - k.z); p.pose(time * 12, 1); if (d > DUT + 6) this.rot(k); } }
      else {
        const lui = dich - k.s; k.s += Math.max(-1, Math.min(dt * CHAY_THEO, lui)); const q = v.vet.tai(k.s)!, lac = Math.sin(time * 5 + thu) * 0.35; k.x = q[0] + Math.cos(q[2]) * lac; k.z = q[1] - Math.sin(q[2]) * lac; p.rotation.y = q[2];
        if (lui > 1.2 || Math.abs(b.v) > 5) p.pose(time * 12 + thu, 1); else p.dance(time * 2 + thu * 0.15, 1); if (lui > DUT) this.rot(k);
      }
      p.position.set(k.x, w.d.world.floor(k.x, k.z, p.position.y + 1), k.z); p.visible = true;
    }
    if (Math.hypot(b.x - CONG_HC.x, b.z - CONG_HC.z) < CONG_HC.r) { const d = this.duoi; if (d.length) { for (const k of d) { k.o = 've'; k.s = 0; } v.ve += d.length; w.d.sound.good(); w.shout(`+${d.length} khách!`, V.set(b.x, b.y + 4, b.z)); if (v.ve >= NHOM * MOI_NHOM) return this.het(); } }
    if (v.con <= 0) this.het();
  }
  private rot(k: Khach) { k.o = 'dung'; k.nghi = 1.5; if (this.noi <= 0) { this.noi = 2; this.w.shout(pick(MET), V.set(k.x, k.p.position.y + 2.2, k.z)); } }
}
