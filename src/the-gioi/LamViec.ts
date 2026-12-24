import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { BEN, KHACH, VIEC_XE, viecOfXe, type ViecXe } from '../data/rong';
import { POIS, regionAt, SEA, ROAD } from '../data/the-gioi';
import { Person } from '../entities/Person';
import { nearestRoad, wayTo } from '../shared/chi-duong';
import { waterWay } from '../shared/duong-nuoc';
import { field, inVillage, ROAD_LIFT } from '../shared/dia-hinh';
import type { XeEvent } from '../shared/xe';
import type { Xe } from '../world/XeCo';
import { clockText, column, hoop, pick } from './chung';
import type { TheGioi } from './TheGioi';

interface Stop { x: number; y: number; z: number; name: string; kind: 'don' | 'tra' | 'tram' | 'giao' | 'tha' }
interface Job { kind: ViecXe; stops: Stop[]; i: number; left: number; metres: number; care: number; hold: number; chase?: Xe }

/** Việc làm theo loại xe đang lái: bấm J để nhận, làm liên tiếp thì tiền công tăng dần. */
export class LamViec {
  readonly group = new T.Group();
  job: Job | null = null;
  private mark = column('#ffd23f');
  private ring = hoop();
  private guest: { person: Person; on: boolean; x: number; z: number; bye: number } | null = null;
  constructor(private w: TheGioi) { this.group.add(this.mark, this.ring); }

  /** Điểm dừng trên mép đường gần một nơi cho trước. */
  private kerb(x: number, z: number): { x: number; y: number; z: number } {
    const n = nearestRoad(x, z, (r) => !r.a.startsWith('lang')), s = n.road.line[Math.min(n.road.line.length - 2, Math.max(1, n.i))], e = Math.sign((x - s.x) * -s.tz + (z - s.z) * s.tx) || 1, o = n.road.w * 0.25;
    return { x: s.x - s.tz * e * o, y: s.y + ROAD_LIFT, z: s.z + s.tx * e * o };
  }
  private places(kind: Stop['kind'], n: number, from: { x: number; z: number }, lo: number, hi: number): Stop[] {
    const out: Stop[] = [], pool = POIS.filter((p) => !inVillage(p.x, p.z) && !['ho', 'dao-bau', 'cho-noi', 'dinh-co', 'ben-tau'].includes(p.id));
    let at = from;
    for (let k = 0; k < n; k++) {
      const far = pool.filter((p) => !out.some((o) => o.name === p.name)).map((p) => ({ p, d: Math.hypot(p.x - at.x, p.z - at.z) })), ok = far.filter((q) => q.d > lo && q.d < hi), c = ok.length ? pick(ok).p : far.sort((a, b) => Math.abs(a.d - lo) - Math.abs(b.d - lo))[0].p;
      out.push({ ...this.kerb(c.x, c.z), name: c.name, kind });
      at = c;
    }
    return out;
  }

  start(x: Xe): boolean {
    const kind = viecOfXe(x.id), { ui, sound } = this.w.d, b = x.body;
    if (!kind) return false;
    const at = { x: b.x, z: b.z };
    let stops: Stop[] = [], chase: Xe | undefined;
    if (kind === 'cho-khach') {
      // Khách đứng ở mép một con đường gần đây.
      const roads = field().roads.filter((r) => !r.a.startsWith('lang') && ROAD[r.kind].w > 5), near = roads.flatMap((r) => r.line.filter((s, i) => i % 6 === 3 && !s.bridge).map((s) => ({ s, r, d: Math.hypot(s.x - at.x, s.z - at.z) }))).filter((q) => q.d > 60 && q.d < 260);
      const q = near.length ? pick(near) : roads.flatMap((r) => r.line.filter((s) => !s.bridge).map((s) => ({ s, r, d: Math.hypot(s.x - at.x, s.z - at.z) }))).sort((a, b2) => a.d - b2.d)[0], o = q.r.w * 0.25;
      const p: Stop = { x: q.s.x - q.s.tz * o, y: q.s.y + ROAD_LIFT, z: q.s.z + q.s.tx * o, name: 'chỗ khách', kind: 'don' };
      stops = [p, ...this.places('tra', 1, p, 220, 700)];
      const person = new Person(pick(looksFor(regionAt(p.x, p.z)?.id))), side = q.r.w / 2 + 1.1;
      this.dismiss();
      this.guest = { person, on: false, x: q.s.x - q.s.tz * side, z: q.s.z + q.s.tx * side, bye: 0 };
      person.position.set(this.guest.x, this.w.d.world.floor(this.guest.x, this.guest.z), this.guest.z);
      person.rotation.y = Math.atan2(p.x - this.guest.x, p.z - this.guest.z);
      this.group.add(person);
    } else if (kind === 'cho-hang') stops = this.places('giao', 3, at, 150, 600);
    else if (kind === 'xe-buyt') {
      let from = at; const pool = POIS.filter((p) => p.bus && !inVillage(p.x, p.z));
      for (let k = 0; k < 4 && pool.length; k++) { pool.sort((p, q) => Math.hypot(p.bus![0] - from.x, p.bus![1] - from.z) - Math.hypot(q.bus![0] - from.x, q.bus![1] - from.z)); const p = pool.splice(k ? 0 : +(Math.hypot(pool[0].bus![0] - from.x, pool[0].bus![1] - from.z) < 40), 1)[0]; stops.push({ ...this.kerb(...p.bus!), name: p.name, kind: 'tram' }); from = { x: p.bus![0], z: p.bus![1] }; }
    } else if (kind === 'thuyen') {
      const pool = [...BEN].sort((p, q) => Math.hypot(p.x - at.x, p.z - at.z) - Math.hypot(q.x - at.x, q.z - at.z)).filter((p) => Math.hypot(p.x - at.x, p.z - at.z) > 40), first = pool.shift()!, second = pick(pool.slice(0, 5));
      stops = [first, second].map((p, k) => ({ x: p.x, y: SEA, z: p.z, name: p.name, kind: k ? 'tra' : 'don' }));
    } else if (kind === 'bay') stops = this.places('tha', 4, at, 180, 620).map((s) => { const p = POIS.find((q) => q.name === s.name)!; return { ...s, x: p.x, z: p.z, y: this.w.d.world.floor(p.x, p.z) + 26 }; });
    else {
      const d = this.w.xe.traffic.map((t) => ({ t, d: Math.hypot(t.xe.body.x - at.x, t.xe.body.z - at.z) })).filter((q) => q.d > 40 && q.d < 260 && !q.t.xe.driver).sort((p, q) => p.d - q.d)[0];
      if (!d) { ui.toast('Chưa thấy xe nào vi phạm. Chạy thêm một vòng rồi bấm J.'); return false; }
      d.t.flee = true;
      chase = d.t.xe;
    }
    let metres = 0, last = at;
    for (const s of stops) { metres += kind === 'thuyen' ? waterWay(last.x, last.z, s.x, s.z).length : kind === 'bay' ? Math.hypot(s.x - last.x, s.z - last.z) : wayTo(last.x, last.z, s.x, s.z).length; last = s; }
    const pace = Math.min(15, x.spec.top * 0.62);
    this.job = { kind, stops, i: 0, left: chase ? 120 : Math.ceil(28 + metres / pace + stops.length * 6), metres, care: 1, hold: 0, chase };
    ui.toast(VIEC_XE[kind].start, 4);
    sound.good();
    return true;
  }
  quit(text?: string) {
    const j = this.job;
    if (!j) return;
    if (j.chase) for (const t of this.w.xe.traffic) if (t.xe === j.chase) t.flee = false;
    this.job = null; this.dismiss();
    this.w.send({ type: 'hong-chuyen' });
    if (text) { this.w.d.sound.bad(); this.w.d.ui.toast(text, 3.5); }
  }
  private dismiss() { if (this.guest) { this.guest.person.removeFromParent(); this.guest.person.dispose(); this.guest = null; } }

  onEvent(e: XeEvent) { if (this.job && e && e.kind !== 'chim') { this.job.care = Math.max(0, this.job.care - 0.16); if (this.guest?.on && e.force > 7) this.w.shout(pick(KHACH.xoc)); } }

  private finish(j: Job) {
    const before = this.w.state.coins, rong = this.w.state.rong;
    this.job = null;
    if (!this.w.send({ type: 'xong-chuyen', viec: j.kind, metres: j.metres, care: j.care })) return;
    this.w.reward(j.kind === 'tuan-tra' ? 'Đã giữ được xe vi phạm!' : `${VIEC_XE[j.kind].name} xong!`, this.w.state.coins - before, rong.streak > 1 ? `Chuỗi ${rong.streak} chuyến liên tiếp` : 'Bấm J để nhận chuyến tiếp theo');
  }

  /** Nơi phải tới bây giờ. */
  get aim() { const j = this.job; return !j ? null : j.chase ? { x: j.chase.body.x, z: j.chase.body.z } : j.stops[j.i]; }
  hud(): string | null {
    const j = this.job;
    if (!j) return null;
    if (j.chase) return `Bám sát xe vi phạm ${Math.min(100, Math.round((j.hold / 3) * 100))}% · còn ${Math.ceil(j.left)}s`;
    const s = j.stops[j.i], what = { don: 'Tới', tra: 'Đưa tới', tram: 'Trạm kế:', giao: 'Giao hàng ở', tha: 'Thả quà ở' }[s.kind];
    return `${what} ${s.name}${j.stops.length > 2 ? ` (${j.i + 1}/${j.stops.length})` : ''} · còn ${clockText(j.left)}`;
  }

  update(dt: number, time: number) {
    const j = this.job, x = this.w.driving, g = this.guest;
    if (g && !g.on) {
      g.person.pose(0, 0);
      if (g.bye > 0) { g.person.wave(time); if ((g.bye -= dt) <= 0) this.dismiss(); } else if (j) g.person.wave(time);
    }
    this.mark.visible = this.ring.visible = false;
    if (!j) return;
    if (!x || viecOfXe(x.id) !== j.kind) { if ((j.left -= dt * 4) <= 0) this.quit('Bỏ dở chuyến rồi. Lên xe bấm J để nhận chuyến khác.'); return; }
    if ((j.left -= dt) <= 0) return this.quit('Hết giờ mất rồi! Chuỗi chuyến tính lại từ đầu.');
    const b = x.body;
    if (j.chase) {
      const t = this.w.xe.traffic.find((q) => q.xe === j.chase);
      if (!t) return this.quit('Xe vi phạm chạy mất hút rồi.');
      const d = Math.hypot(j.chase.body.x - b.x, j.chase.body.z - b.z);
      j.hold = Math.max(0, j.hold + (d < 13 ? dt : -dt * 0.3));
      if (j.hold >= 3) { t.flee = false; t.stun = 6; this.w.d.sound.win(); this.finish(j); }
      return;
    }
    const s = j.stops[j.i], d = Math.hypot(s.x - b.x, s.z - b.z);
    if (s.kind === 'tha') {
      this.ring.visible = true;
      this.ring.position.set(s.x, s.y, s.z); this.ring.scale.setScalar(2.6);
      this.ring.rotation.y = Math.atan2(b.x - s.x, b.z - s.z);
      if (d < 13 && Math.abs(b.y - s.y) < 14) { this.w.d.sound.win(); this.w.drop(s.x, b.y, s.z); if (++j.i >= j.stops.length) this.finish(j); else this.w.d.ui.toast(`Thả trúng ${s.name}! Còn ${j.stops.length - j.i} nơi.`); }
      return;
    }
    this.mark.visible = true;
    this.mark.position.set(s.x, s.y, s.z);
    this.mark.scale.setScalar(1 + Math.sin(time * 4) * 0.05);
    if (d > 6.5 || Math.abs(b.v) > 2.2) { j.hold = 0; return; }
    if ((j.hold += dt) < 0.7) return;
    j.hold = 0;
    this.w.d.sound.door();
    if (s.kind === 'don' && g) {
      g.on = true;
      this.w.shout(pick(KHACH.len).replace('{noi}', j.stops[1].name));
      if (x.spec.pose === 'lai' && x.spec.hum) { x.root.add(g.person); g.person.position.set(0, 0.34, -0.62); g.person.rotation.set(0, 0, 0); g.person.sit(0, 0.4); } else if (x.id === 'xich-lo') { x.root.add(g.person); g.person.position.set(0, 0.32, 0.62); g.person.rotation.set(0, 0, 0); g.person.sit(0, 0.3); } else g.person.visible = false;
    } else if (s.kind === 'don') this.w.d.ui.toast(`Hàng lên thuyền rồi, chở tới ${j.stops[1].name}.`);
    if (++j.i < j.stops.length) { if (s.kind === 'giao' || s.kind === 'tram') { this.w.d.sound.good(); this.w.d.ui.toast(s.kind === 'tram' ? 'Khách lên đủ rồi, đi trạm kế!' : 'Giao xong một nơi!'); } return; }
    if (g) {
      const side = b.heading - Math.PI / 2, gx = b.x + Math.sin(side) * 2.4, gz = b.z + Math.cos(side) * 2.4;
      this.group.add(g.person); g.person.visible = true; g.on = false; g.bye = 5;
      g.person.position.set(gx, this.w.d.world.floor(gx, gz, b.y + 1.5), gz); g.person.rotation.set(0, side + Math.PI, 0);
      this.w.shout(pick(j.care > 0.6 ? KHACH.xuong : KHACH.xoc));
    }
    this.finish(j);
  }
}
