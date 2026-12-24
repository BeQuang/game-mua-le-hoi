import * as T from 'three';
import { FINE, heroOf } from '../data/rong';
import { regionAt } from '../data/the-gioi';
import { wayTo, type Line } from '../shared/chi-duong';
import { field, inVillage } from '../shared/dia-hinh';
import { angle, newXe } from '../shared/xe';
import type { Xe } from '../world/XeCo';
import type { TheGioi } from './TheGioi';

interface Unit { xe: Xe; way: Line; wait: number; stuck: number; back: number }

/** Mức truy đuổi 1 đến 5 sao. Phá phách thì bị công an phường đuổi, bị giữ lại thì nộp phạt. */
export class TruyDuoi {
  readonly group = new T.Group();
  heat = 0;
  private units: Unit[] = [];
  private heli: Xe | null = null;
  private calm = 0;
  private hold = 0;
  private siren = 0;
  constructor(private w: TheGioi) {}
  get stars() { return Math.ceil(Math.max(0, this.heat - 0.4)); }

  /** Làm chuyện không hay: cộng thêm mức truy đuổi. */
  add(k: number, why?: string) { if (this.w.vui?.phim.busy || this.w.vui?.loa.busy) return;
    if ((this.w.xe.siren && k < 0.6) || this.w.dua.active || this.w.truyen.chasing || inVillage(this.w.d.player.pos.x, this.w.d.player.pos.z)) return;
    const was = this.stars;
    this.heat = Math.min(5, this.heat + k * (1 - (this.w.driving ? this.w.luyen.bac('lai') * 0.03 : 0)));
    this.calm = 0;
    if (this.stars > was) { this.w.d.sound.whistle(); this.w.d.ui.toast(was ? 'Công an phường gọi thêm người!' : `${why ?? 'Bị ghi biển số rồi!'} Chạy khuất tầm nhìn, hoặc dừng lại nộp phạt.`, 4); }
  }
  clear() { this.heat = 0; for (const u of this.units) this.w.xe.remove(u.xe); this.units = []; if (this.heli) { this.w.xe.remove(this.heli); this.heli = null; } }

  private spawn() {
    const p = this.w.d.player.pos, eye = this.w.d.view.camera, look = eye.getWorldDirection(new T.Vector3());
    const spots = field().roads.filter((r) => !r.a.startsWith('lang')).flatMap((r) => r.line.filter((s) => !s.bridge).map((s) => ({ s, d: Math.hypot(s.x - p.x, s.z - p.z) }))).filter((q) => q.d > 55 && q.d < 150);
    const hidden = spots.filter((q) => (q.s.x - eye.position.x) * look.x + (q.s.z - eye.position.z) * look.z < 0 || q.d > 110), q = (hidden.length ? hidden : spots)[Math.floor(Math.random() * (hidden.length || spots.length))];
    if (!q) return;
    const face = Math.atan2(p.x - q.s.x, p.z - q.s.z), along = Math.atan2(q.s.tx, q.s.tz), ry = Math.cos(face - along) > 0 ? along : along + Math.PI;
    const xe = this.w.xe.add('xe-cong-an', q.s.x, q.s.z, ry);
    xe.guard = true;
    this.units.push({ xe, way: [], wait: 0, stuck: 0, back: 0 });
  }

  private chase(u: Unit, dt: number, time: number) {
    const b = u.xe.body, me = this.w.driving?.body ?? this.w.d.player.body, px = this.w.d.player.pos.x, pz = this.w.d.player.pos.z, d = Math.hypot(px - b.x, pz - b.z);
    let tx = px, tz = pz;
    if (d > 28) {
      if ((u.wait -= dt) <= 0) { u.wait = 1 + Math.random() * 0.5; u.way = wayTo(b.x, b.z, px, pz).line; }
      let near = 0, k = 1e9;
      u.way.forEach(([x, z], i) => { const e = Math.hypot(x - b.x, z - b.z); if (i && e < k) { k = e; near = i; } });
      const ahead = 8 + Math.abs(b.v) * 0.55;
      let run = 0, i = near;
      while (i < u.way.length - 1 && run < ahead) { run += Math.hypot(u.way[i + 1][0] - u.way[i][0], u.way[i + 1][1] - u.way[i][1]); i++; }
      if (u.way[i]) [tx, tz] = u.way[i];
    }
    const turn = angle(Math.atan2(tx - b.x, tz - b.z) - b.heading), v = Math.abs(me && 'v' in me ? (me as { v: number }).v : 0);
    if (u.back > 0) u.back -= dt;
    u.stuck = Math.abs(b.v) < 1.2 && d > 10 ? u.stuck + dt : 0;
    if (u.stuck > 1.6) { u.back = 1.1; u.stuck = 0; }
    // Lại gần xe đang đứng yên thì phanh, không húc mãi.
    const stop = d < 11 && v < 4, gas = u.back > 0 ? -1 : stop ? (b.v > 2 ? -1 : 0) : Math.abs(turn) > 0.9 && b.v > 9 ? -0.6 : 1;
    u.xe.solid(false);
    const e = u.xe.step({ gas, steer: Math.max(-1, Math.min(1, -turn * 2.2)) * (u.back > 0 ? -1 : 1), up: false, down: false, boost: 0.9 + this.stars * 0.07 }, dt);
    if (e?.kind === 'chim') { const r = this.w.xe.roadside(b.x, b.z); Object.assign(b, newXe('xe-cong-an', r.x, r.z, r.heading, this.w.d.world.map)); }
    u.xe.solid(true);
    u.xe.draw(dt, time);
    u.xe.blink(time);
  }

  update(dt: number, time: number) {
    const p = this.w.d.player.pos, stars = this.stars, { sound, ui } = this.w.d, x = this.w.driving;
    if (!stars) { this.heat = Math.max(0, this.heat - dt * 0.05); if (this.units.length || this.heli) this.clear(); this.hold = 0; return; }
    for (let i = this.units.length - 1; i >= 0; i--) { const u = this.units[i]; if (Math.hypot(u.xe.body.x - p.x, u.xe.body.z - p.z) > 210) { this.w.xe.remove(u.xe); this.units.splice(i, 1); } }
    if (this.units.length < stars && Math.random() < dt * 0.7 && !inVillage(p.x, p.z)) this.spawn();
    let close = 1e9;
    for (const u of this.units) { this.chase(u, dt, time); close = Math.min(close, Math.hypot(u.xe.body.x - p.x, u.xe.body.z - p.z)); }
    if (stars >= 4) {
      this.heli ??= this.w.xe.add('truc-thang', p.x - 90, p.z - 60, 0, '#f4f4f0');
      const h = this.heli.body, d = Math.hypot(h.x - p.x, h.z - p.z), k = Math.min(1, (d > 9 ? 27 : 6) * dt / Math.max(1, d));
      h.x += (p.x - h.x) * k; h.z += (p.z - h.z) * k; h.y += (Math.max(p.y, this.w.d.world.height(h.x, h.z)) + 24 - h.y) * Math.min(1, 1.2 * dt);
      h.heading += angle(Math.atan2(p.x - h.x, p.z - h.z) - h.heading) * Math.min(1, 2 * dt); h.pitch = Math.min(0.25, d * 0.006); h.grounded = false;
      this.heli.solid(false); this.heli.draw(dt, time, 1);
      if (d < 60) close = Math.min(close, 40);
    }
    // Khuất tầm nhìn đủ lâu thì nguôi dần.
    const gift = heroOf(this.w.state.rong.hero).calm ?? 1, hidden = close > 68 || (!!x && x.body.y - this.w.d.world.height(x.body.x, x.body.z) > 26 && stars < 4) || inVillage(p.x, p.z);
    this.calm = hidden ? this.calm + dt * gift : 0;
    if (this.calm > 7) { this.calm = 2.5; this.heat = Math.max(0, this.heat - 1); if (!this.stars) { this.heat = 0; this.clear(); this.w.send({ type: 'thoat-duoi' }); sound.good(); ui.toast('Cắt đuôi thành công! Đi đứng cẩn thận hơn nhé.', 3.5); return; } }
    // Bị áp sát lúc đang đứng yên thì bị giữ lại.
    const still = x ? Math.abs(x.body.v) < 2.5 && x.body.grounded : !this.w.d.player.body.swim;
    this.hold = still && close < (x ? 8.5 : 4.2) ? this.hold + dt : Math.max(0, this.hold - dt);
    if (this.hold > (x ? 1.8 : 1.1)) return this.caught(stars);
    if ((this.siren -= dt) <= 0 && close < 90) { this.siren = 1.15; sound.siren(Math.min(1, 25 / close)); }
  }
  private caught(stars: number) {
    const before = this.w.state.coins;
    this.hold = 0;
    this.clear();
    this.w.viec.quit();
    this.w.send({ type: 'nop-phat', stars });
    const paid = before - this.w.state.coins;
    this.w.fade('Mời về phường làm việc...', () => {
      this.w.warp(437, -96.5, Math.PI);
      this.w.d.ui.say('Đại uý Thắng', [`Lần này nhắc nhở và phạt ${paid ? `${paid} xu` : 'nhẹ thôi vì cháu chẳng còn xu nào'}. Mỗi sao ${FINE} xu, nhớ cho kỹ!`, 'Lái xe phải nhìn trước ngó sau. Về đi, đường ở phố còn đông lắm.']);
    });
  }
  marks() { return this.units.map((u) => ({ x: u.xe.body.x, z: u.xe.body.z, kind: 'cong-an' as const })); }
  /** Đang ở vùng nào, để xe tuần tra không bám vào làng. */
  get region() { return regionAt(this.w.d.player.pos.x, this.w.d.player.pos.z)?.id; }
}
