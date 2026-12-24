import * as T from 'three';
import { RACES, type Race } from '../data/rong';
import { SEA } from '../data/the-gioi';
import { Person } from '../entities/Person';
import { wayTo } from '../shared/chi-duong';
import { waterWay } from '../shared/duong-nuoc';
import { medalOf, racePay } from '../shared/rong';
import { angle } from '../shared/xe';
import type { Thing } from '../village/Village';
import { RIDERS, type Xe } from '../world/XeCo';
import { clockText, column, hoop } from './chung';
import type { TheGioi } from './TheGioi';

interface Rival { xe: Xe; at: number; v: number; pace: number; side: number; done: number; name: string }
interface Run { race: Race; gates: T.Vector3[]; i: number; time: number; ready: number; path: T.Vector3[]; far: number[]; marks: number[]; rivals: Rival[]; loan: Xe | null; lost: number }
const NAMES = ['Tư Phóng', 'Hai Lốp', 'Chị Năm Ga'], MEDAL = ['', 'huy chương đồng', 'huy chương bạc', 'huy chương vàng'], V = new T.Vector3();

/** Các cuộc đua: xe trên đường, thuyền trên nước, máy bay và diều trên trời. */
export class DuaXe {
  readonly group = new T.Group();
  run: Run | null = null;
  private posts: { race: Race; mark: T.Group }[];
  private now = column('#ff9f2e', 6, 9);
  private next = column('#ffd98a', 5, 5);
  private rings = [hoop(), hoop()];
  constructor(private w: TheGioi) {
    this.group.add(this.now, this.next, ...this.rings);
    this.posts = RACES.map((race) => { const mark = column('#ff9f2e', 3, 6), [x, z] = race.at; mark.position.set(x, race.way === 'nuoc' ? SEA : w.d.world.floor(x, z), z); this.group.add(mark); return { race, mark }; });
  }
  get active() { return !!this.run; }

  things(): Thing[] {
    if (this.run) return [];
    const p = this.w.d.player.pos, out: Thing[] = [];
    for (const { race } of this.posts) { const [x, z] = race.at, reach = race.way === 'nuoc' ? 9 : 5; if (Math.hypot(x - p.x, z - p.z) < reach) out.push({ x, z, reach, weight: 2, label: `Đua: ${race.name}`, act: () => this.offer(race) }); }
    return out;
  }
  private offer(r: Race) {
    const s = this.w.state.rong, best = s.best[r.id], won = medalOf(r.id, best);
    this.w.picker(r.name, `${r.note}. ${best ? `Kỷ lục của bạn: ${clockText(best)}${won ? `, ${MEDAL[won]}` : ''}.` : 'Bạn chưa đua lần nào.'}`, [
      { text: 'Vào cuộc đua', note: `Vàng ${clockText(r.medal[0])} · Bạc ${clockText(r.medal[1])} · Đồng ${clockText(r.medal[2])} · về nhất được ${racePay(s, r.id, 1)} xu`, tag: 'Đua', act: () => { this.w.closePicker(); this.start(r); } },
    ]);
  }
  start(r: Race) {
    const w = this.w, { world, player } = w.d, [x, z, ry] = r.at;
    w.viec.quit();
    let mine = w.driving, loan: Xe | null = null;
    if (!mine || mine.spec.way !== r.way) { if (mine) w.leave(); loan = mine = w.xe.add(r.xe, x, z, ry); w.enter(loan); }
    Object.assign(mine.body, { x, z, heading: ry, v: 0, slip: 0, vy: 0, pitch: 0, roll: 0, y: r.way === 'nuoc' ? SEA : world.floor(x, z), grounded: true });
    player.pos.set(x, mine.body.y, z);
    w.d.view.yaw = ry + Math.PI;
    const all = Array.from({ length: r.laps ?? 1 }, () => r.gates).flat(), gates = all.map(([gx, gz, up]) => new T.Vector3(gx, r.way === 'nuoc' ? SEA : world.floor(gx, gz) + (up ?? 0), gz));
    // Đường chạy của đối thủ: nối các cổng, đi theo mặt đường nếu là đua xe.
    const path: T.Vector3[] = [], marks: number[] = [], far = [0];
    let from = new T.Vector3(x, mine.body.y, z);
    for (const g of gates) { const l = r.way === 'bo' ? wayTo(from.x, from.z, g.x, g.z).line : r.way === 'nuoc' ? waterWay(from.x, from.z, g.x, g.z).line : [[from.x, from.z], [g.x, g.z]]; for (const [px, pz] of l.slice(path.length ? 1 : 0)) { const last = path.at(-1); if (!last || Math.hypot(px - last.x, pz - last.z) > 2) path.push(new T.Vector3(px, 0, pz)); } marks.push(path.length - 1); from = g; }
    for (let i = 1; i < path.length; i++) far.push(far[i - 1] + path[i].distanceTo(path[i - 1]));
    const total = far.at(-1)!, rivals: Rival[] = r.way === 'bo' || r.way === 'nuoc' ? NAMES.map((name, k) => {
      const side = (k - 1) * 2.4 || 1.2, xe = w.xe.add(r.way === 'bo' ? (['xe-the-thao', 'xe-con', 'xe-jeep'] as const)[k] : (['ca-no', 'moto-nuoc', 'ca-no'] as const)[k], x, z, ry);
      if (xe.spec.seat) { xe.driver = new Person(RIDERS[k]); xe.seat(xe.driver); xe.root.add(xe.driver); }
      return { xe, at: -6 - k * 5, v: 0, pace: total / (r.medal[1] * [0.98, 1.06, 1.16][k]), side, done: 0, name };
    }) : [];
    this.run = { race: r, gates, i: 0, time: 0, ready: 3.2, path, far, marks, rivals, loan, lost: 0 };
    for (const q of rivals) this.move(q, 0, 0);
    w.d.ui.toast('Chuẩn bị... Đi qua lần lượt từng cổng sáng. Bấm J để bỏ cuộc.', 3);
  }
  quit(text?: string) {
    const r = this.run;
    if (!r) return;
    for (const q of r.rivals) this.w.xe.remove(q.xe);
    this.run = null;
    this.w.d.ui.big('');
    if (text) this.w.d.ui.toast(text, 4);
  }

  private move(q: Rival, dt: number, time: number) {
    const r = this.run!, b = q.xe.body, d = Math.max(0, Math.min(r.far.at(-1)! - 0.1, q.at));
    let i = 1;
    while (i < r.far.length - 1 && r.far[i] < d) i++;
    const a = r.path[i - 1], c = r.path[i], t = (d - r.far[i - 1]) / (r.far[i] - r.far[i - 1]), face = Math.atan2(c.x - a.x, c.z - a.z), back = Math.min(0, q.at);
    V.set(a.x + (c.x - a.x) * t - Math.cos(face) * q.side + Math.sin(face) * back, 0, a.z + (c.z - a.z) * t + Math.sin(face) * q.side + Math.cos(face) * back);
    const k = dt ? 1 - Math.exp(-5 * dt) : 1, turn = angle(face - b.heading), y0 = b.y;
    b.x += (V.x - b.x) * k; b.z += (V.z - b.z) * k;
    b.y = q.xe.spec.way === 'nuoc' ? SEA : this.w.d.world.floor(b.x, b.z, b.y + 2);
    if (dt) b.pitch += (-Math.atan2(b.y - y0, Math.max(0.1, q.v * dt)) - b.pitch) * Math.min(1, 6 * dt);
    b.heading += turn * (dt ? 1 - Math.exp(-6 * dt) : 1); b.v = q.v; b.steer = Math.max(-1, Math.min(1, -turn * 3));
    q.xe.solid(q.xe.spec.way !== 'nuoc'); q.xe.draw(dt, time);
    if (q.xe.driver) q.xe.driver.ride(0);
  }
  /** Người chơi đã đi được bao xa trên đường đua. */
  private progress() { const r = this.run!, b = this.w.driving?.body, g = r.gates[r.i], end = r.far[r.marks[r.i]] ?? 0, start = r.i ? r.far[r.marks[r.i - 1]] : 0; return !b || !g ? start : Math.max(start, end - Math.hypot(g.x - b.x, g.z - b.z)); }
  get place() { const r = this.run; if (!r) return 1; const me = this.progress(); return 1 + r.rivals.filter((q) => q.at > me).length; }
  get aim() { const r = this.run; return r ? r.gates[r.i] : null; }
  hud(): string | null { const r = this.run; return r ? `${r.race.name} · ${r.rivals.length ? `hạng ${this.place}/${r.rivals.length + 1} · ` : ''}cổng ${r.i}/${r.gates.length} · ${clockText(r.time)}` : null; }

  update(dt: number, time: number) {
    const r = this.run, p = this.w.d.player.pos;
    for (const { race, mark } of this.posts) { mark.visible = !r && Math.hypot(race.at[0] - p.x, race.at[1] - p.z) < 220; if (mark.visible) mark.rotation.y = time; }
    this.now.visible = this.next.visible = this.rings[0].visible = this.rings[1].visible = false;
    if (!r) return;
    const { ui, sound } = this.w.d, x = this.w.driving, air = r.race.way !== 'bo';
    [0, 1].forEach((k) => {
      const g = r.gates[r.i + k];
      if (!g) return;
      if (!air) { const m = k ? this.next : this.now; m.visible = true; m.position.copy(g); return; }
      const h = this.rings[k], big = r.race.way === 'nuoc' ? 1.7 : 2.6, to = r.gates[r.i + k + 1] ?? g, from = r.gates[r.i + k - 1] ?? p;
      h.visible = true; h.position.copy(g); if (r.race.way === 'nuoc') h.position.y += 2.5;
      h.scale.setScalar(big * (k ? 0.7 : 1 + Math.sin(time * 5) * 0.03));
      h.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    });
    if (r.ready > 0) {
      const was = Math.ceil(r.ready);
      r.ready -= dt;
      if (x) x.body.v = 0;
      const s = Math.ceil(r.ready);
      if (s !== was && s <= 3) { ui.big(s > 0 ? String(s) : 'ĐUA!'); if (s > 0) sound.tickTock(); else { sound.win(); setTimeout(() => ui.big(''), 900); } }
      for (const q of r.rivals) q.xe.draw(dt, time);
      return;
    }
    r.time += dt;
    const me = this.progress();
    for (const q of r.rivals) {
      // Níu nhau: bỏ xa thì đối thủ chạy nhanh hơn chút, tụt lại thì chậm hơn.
      const want = q.pace * (1 + Math.max(-0.16, Math.min(0.12, (me - q.at) / 420))) * (q.done ? 0.6 : 1);
      q.v += (want - q.v) * Math.min(1, 0.9 * dt);
      q.at += q.v * dt;
      if (!q.done && q.at >= r.far.at(-1)!) q.done = r.time;
      this.move(q, dt, time);
    }
    if (!x) { if ((r.lost += dt) > 12) this.quit('Rời xe lâu quá, coi như bỏ cuộc.'); return; }
    r.lost = 0;
    const g = r.gates[r.i], d = Math.hypot(g.x - x.body.x, g.z - x.body.z);
    if (d > (r.race.way === 'bo' ? 8.5 : r.race.way === 'nuoc' ? 9 : 13) || (air && r.race.way !== 'nuoc' && Math.abs(x.body.y - g.y) > 13)) return;
    sound.coin();
    if (++r.i < r.gates.length) return;
    this.finish(r);
  }
  private finish(r: Run) {
    const medal = medalOf(r.race.id, r.time), place = r.rivals.length ? 1 + r.rivals.filter((q) => q.done).length : 4 - medal, before = this.w.state.coins, old = this.w.state.rong.best[r.race.id];
    this.w.send({ type: 'xong-dua', race: r.race.id, seconds: r.time, place });
    this.quit();
    this.w.reward(r.rivals.length ? (place === 1 ? 'Về nhất!' : `Về thứ ${place}`) : medal ? 'Hoàn thành!' : 'Tới đích!', this.w.state.coins - before, `${clockText(r.time)}${medal ? ` · ${MEDAL[medal]}` : ''}${old && r.time < old ? ' · kỷ lục mới' : ''}`);
  }
}
