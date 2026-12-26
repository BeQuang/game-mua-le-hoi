import * as T from 'three';
import { linesFor, looksFor, SCARED } from '../data/nguoi-di';
import { ROAD, regionAt } from '../data/the-gioi';
import { Person } from '../entities/Person';
import type { Circle } from '../shared/Collision';
import { field, inVillage, type Road } from '../shared/dia-hinh';
import { dang } from '../shared/lut';
import { layout } from '../shared/xay-dung';
import type { World } from './World';
import { soloMesh } from './DaiLuc';
import { lane, type Xe } from './XeCo';

const pick = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)], V = new T.Vector3();
export interface Walker { person: Person; x: number; z: number; y: number; ry: number; phase: number; walk: { road: Road; dir: 1 | -1; at: number; side: number } | null; /** Đang nhảy tránh xe. */ jump: number; jx: number; jz: number; speed: number; say: number; seed: number; umb?: T.Mesh; /** Vật cản mềm, chỉ người chơi đi bộ mới vướng. */ circle: Circle; /** Đà còn lại sau khi bị xô. */ dx: number; dz: number; vap: number; ngua: number; /** Giây từ lúc bị té, dưới 0 là đang đứng. */ te: number; cho: number }

/** Người đi bộ và người đứng chơi quanh người chơi, đi xa thì đổi sang chỗ mới. */
export class NguoiDi {
  readonly group = new T.Group();
  readonly list: Walker[] = [];
  crowd = 14;
  /** Mưa to cỡ nào: đủ to thì nhiều người mở ô. */
  rain = 0;
  onScare = (_: Walker, _hit: boolean) => {};
  /** Người chơi đi bộ tông trúng. */
  onBump = (_: Walker, _luc: number) => {};
  private roads: Road[];
  private wait = 0;
  constructor(private world: World) { this.roads = field().roads.filter((r) => !r.a.startsWith('lang')); }

  private spawn(at: T.Vector3) {
    const spots = layout().spots;
    for (let k = 0; k < 30; k++) {
      let x: number, z: number, ry = Math.random() * 6.28, walk: Walker['walk'] = null;
      if (k % 3 === 0 && spots.length) { const s = pick(spots); x = s.x + (Math.random() - 0.5) * 1.6; z = s.z + (Math.random() - 0.5) * 1.6; } else {
        const road = pick(this.roads), spec = ROAD[road.kind], dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1, d = Math.random() * road.length, side = road.w / 2 + (spec.walk ? spec.walk * (0.35 + Math.random() * 0.4) : 1.3);
        if (!spec.walk && Math.random() < 0.55) continue;
        ry = lane(road, dir, d, side, V); x = V.x; z = V.z; walk = { road, dir, at: d, side };
      }
      const d = Math.hypot(x - at.x, z - at.z);
      if (d < 26 || d > 80 || inVillage(x, z) || dang(x, z) > 1) continue;
      const y = this.world.floor(x, z);
      if (y < 0.3 || this.list.some((w) => Math.hypot(w.x - x, w.z - z) < 1.6)) continue;
      const person = new Person(pick(looksFor(regionAt(x, z)?.id)));
      person.scale.setScalar(0.92 + Math.random() * 0.14);
      person.position.set(x, y, z); person.rotation.y = ry;
      this.group.add(person);
      const w: Walker = { person, x, z, y, ry, phase: Math.random() * 6, walk, jump: 0, jx: 0, jz: 0, speed: 1.2 + Math.random() * 0.8, say: 0, seed: Math.random() * 9, circle: Object.assign(this.world.collision.addMover(x, z, 0.32), { nhe: true, nguoi: true }), dx: 0, dz: 0, vap: 0, ngua: 1, te: -1, cho: 0 };
      w.circle.day = (nx, nz, luc) => {
        const k = Math.min(3.6, 0.8 + luc * 0.45); w.dx = nx * k; w.dz = nz * k;
        if (luc < 3 || w.cho > 0) return;
        w.cho = 2; w.vap = Math.min(1, luc / 6.5); w.ngua = this.phia(w, nx, nz); this.onBump(w, luc);
      };
      this.list.push(w);
      return;
    }
  }
  /** Bị đẩy từ trước mặt thì ngả ra sau (1), từ sau lưng thì chúi tới (-1). */
  private phia(w: Walker, nx: number, nz: number) { const a = w.person.rotation.y; return Math.sin(a) * nx + Math.cos(a) * nz < 0 ? 1 : -1; }
  /** Bớt một người khỏi phố, trả lại sau bằng `them`. */
  bot(i: number) { const [w] = this.list.splice(i, 1); this.world.collision.removeMover(w.circle); return w; }
  them(w: Walker) { w.te = -1; w.vap = w.dx = w.dz = 0; w.person.rotation.x = 0; w.circle = this.world.collision.addMoverAgain(w.circle); this.list.push(w); }
  line(w: Walker) { return pick(linesFor(regionAt(w.x, w.z)?.id)); }

  update(dt: number, time: number, at: T.Vector3, car: Xe | null, others: Xe[]) {
    this.wait -= dt;
    if (this.list.length < this.crowd && this.wait <= 0) { this.wait = 0.2; this.spawn(at); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i], d = Math.hypot(w.x - at.x, w.z - at.z), p = w.person;
      if (d > 105 || this.list.length > this.crowd || dang(w.x, w.z) > 1.5) { p.removeFromParent(); p.dispose(); this.bot(i); continue; }
      w.say = Math.max(0, w.say - dt); w.cho -= dt;
      const cao = w.te < 0; w.circle.x = cao ? w.x : 1e6; w.circle.z = cao ? w.z : 1e6; w.circle.top = w.y + 1.7;
      if (Math.abs(w.dx) + Math.abs(w.dz) > 0.05) { [w.x, w.z] = this.world.collision.resolve(w.x + w.dx * dt, w.z + w.dz * dt, 0.3, w.y); w.dx *= Math.exp(-4.5 * dt); w.dz *= Math.exp(-4.5 * dt); }
      // Bị xe quệt: té lăn ra rồi tự bò dậy phủi bụi.
      if (w.te >= 0) {
        w.te += dt; w.y = this.world.floor(w.x, w.z, w.y + 1);
        const n = p.nga(w.te, w.ngua); p.rotation.x = n; p.position.set(w.x + Math.sin(p.rotation.y) * Math.sin(-n) * 0.7, w.y + Math.abs(Math.sin(n)) * 0.03, w.z + Math.cos(p.rotation.y) * Math.sin(-n) * 0.7);
        if (w.te > Person.NGA) { w.te = -1; p.rotation.x = 0; }
        continue;
      }
      const wet = this.rain > 0.3 && w.seed < 6.5;
      if (wet && !w.umb) { w.umb = soloMesh('o-che', pick(['#d9483b', '#2f7fd6', '#ffd23f', '#8a6fd0', '#3f9f6a', '#f2f0ea'])); w.umb.position.set(0.27, 0.86, 0.16); w.umb.rotation.z = -0.1; p.add(w.umb); } else if (!wet && w.umb) { w.umb.removeFromParent(); w.umb = undefined; }
      // Tránh xe đang lao tới.
      if (w.jump <= 0) for (const x of car ? [car, ...others] : others) {
        const b = x.body, f = Math.abs(b.v);
        if (f < 3.5 || Math.abs(b.y - w.y) > 2.5) continue;
        const dx = w.x - b.x, dz = w.z - b.z, l = Math.hypot(dx, dz), sin = Math.sin(b.heading), cos = Math.cos(b.heading), ahead = (dx * sin + dz * cos) * Math.sign(b.v), side = dx * cos - dz * sin, reach = x.spec.long + 1.5 + f * 0.32;
        if (ahead < -1 || ahead > reach || Math.abs(side) > x.spec.half + 0.7) continue;
        const s = Math.sign(side || 1), hit = l < x.spec.long + 0.5;
        if (hit) { w.te = 0; w.jump = 0; const k = Math.min(7, 2.5 + f * 0.25); w.dx = cos * s * k + Math.sin(b.heading) * b.v * 0.25; w.dz = -sin * s * k + Math.cos(b.heading) * b.v * 0.25; w.ngua = this.phia(w, w.dx, w.dz); if (x === car) { this.onScare(w, true); w.say = 2; } break; }
        w.jump = 1.1; w.jx = cos * s * 3.4; w.jz = -sin * s * 3.4;
        if (x === car) { this.onScare(w, false); w.say = 2; }
        break;
      }
      if (w.te >= 0) continue;
      if (w.jump > 0) {
        w.jump -= dt;
        const k = Math.max(0, w.jump - 0.4);
        if (k > 0) { const [nx, nz] = this.world.collision.resolve(w.x + w.jx * dt, w.z + w.jz * dt, 0.35, w.y); w.x = nx; w.z = nz; }
        w.y = this.world.floor(w.x, w.z) + Math.max(0, Math.sin((k / 0.7) * Math.PI)) * 0.8;
        p.position.set(w.x, w.y, w.z);
        if (k > 0) p.bay(k > 0.35 ? 3 : -3, w.seed); else p.di(0, 0, { nen: w.jump * 1.6 });
        if (w.jump <= 0) w.y = this.world.floor(w.x, w.z);
        continue;
      }
      if (w.walk && !(d < 2.4 && !car)) {
        const q = w.walk;
        q.at += w.speed * dt;
        if (q.at >= q.road.length - 3) { q.dir = -q.dir as 1 | -1; q.at = 3; }
        const face = lane(q.road, q.dir, q.at, q.side, V), k = Math.min(1, 2.5 * dt), turn = face - p.rotation.y;
        w.x += (V.x - w.x) * (Math.hypot(V.x - w.x, V.z - w.z) > 0.6 ? k : 1); w.z += (V.z - w.z) * (Math.hypot(V.x - w.x, V.z - w.z) > 0.6 ? k : 1);
        w.y = d < 60 ? this.world.floor(w.x, w.z, w.y + 1.2) : V.y;
        w.phase += w.speed * dt * p.nhip(w.speed);
        p.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 6 * dt);
        p.di(w.phase, w.speed);
      } else {
        const turn = (d < 6 ? Math.atan2(at.x - w.x, at.z - w.z) : w.ry) - p.rotation.y;
        p.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 5 * dt);
        p.pose(0, 0);
        if ((time + w.seed * 3) % 11 < 1.6) p.wave(time);
      }
      if (w.vap > 0) { p.vap(w.vap, w.ngua); w.vap -= dt * 1.7; }
      p.position.set(w.x, w.y, w.z);
    }
  }
  scared() { return pick(SCARED); }
}
