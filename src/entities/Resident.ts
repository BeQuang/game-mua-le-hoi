import { LINKS, NODES, STOPS, chatterOf, type ResidentData, type Stop } from '../data/lang';
import type { Spot } from '../data/map-thu-nghiem';
import type { Circle } from '../shared/Collision';
import { route } from '../shared/graph';
import { toWorld } from '../shared/layout';
import type { World } from '../world/World';
import { Person } from './Person';

/** Điểm dừng tính ra toạ độ thế giới. */
export function stopAt(world: World, s: Stop): Spot & { ry: number } {
  const p = s.place && world.map.places.find((x) => x.id === s.place);
  return p ? { ...toWorld(p, s.x, s.z), ry: p.ry + s.turn } : { x: s.x, z: s.z, ry: s.turn };
}

/** Người làng sống theo giờ giấc: tới giờ thì đi bộ theo đường làng tới chỗ kế tiếp. */
export class Resident extends Person {
  private path: (Spot & { id?: string })[] = [];
  /** Điểm trên đường làng mà người này vừa rời, hoặc sắp tới nếu đang đi. */
  private node: string;
  private phase = Math.random() * 6;
  stop: string;
  hiddenAtHome = false;
  /** Vật cản mềm quanh người: người chơi va vào thì cả hai cùng khựng, người này bị đẩy lệch rồi bước tiếp. */
  private circle: Circle;
  private day = { x: 0, z: 0, vap: 0, ngua: 1, cho: 0 };
  /** Bị người chơi tông mạnh. */
  onBump = () => {};

  constructor(readonly data: ResidentData, private world: World, clock: number) {
    super(data.look);
    this.name = data.name;
    this.scale.setScalar(data.scale ?? 1);
    this.stop = this.planned(clock);
    this.node = STOPS[this.stop].node;
    this.settle(clock);
    this.circle = Object.assign(world.collision.addMover(1e6, 1e6, 0.3 * (data.scale ?? 1)), { nhe: true, nguoi: true });
    this.circle.day = (nx, nz, luc) => {
      const d = this.day, k = Math.min(3.2, 0.7 + luc * 0.4); d.x = nx * k; d.z = nz * k;
      if (luc < 3 || d.cho > 0) return;
      d.vap = Math.min(1, luc / 6.5); d.ngua = Math.sin(this.rotation.y) * nx + Math.cos(this.rotation.y) * nz < 0 ? 1 : -1; d.cho = 2.5; this.onBump();
    };
  }

  private planned(clock: number) {
    const past = this.data.day.filter(([h]) => h <= clock);
    return (past.at(-1) ?? this.data.day.at(-1)!)[1];
  }

  /** Đặt ngay vào đúng chỗ của giờ này (lúc mở game hoặc sau khi ngủ dậy). */
  settle(clock: number) {
    this.stop = this.planned(clock);
    const s = STOPS[this.stop], at = stopAt(this.world, s);
    this.path = [];
    this.node = s.node;
    this.position.set(at.x, 0, at.z);
    this.rotation.y = at.ry;
  }

  get walking() { return this.path.length > 0; }
  /** Câu nói hợp với việc đang làm. */
  line(night: boolean) {
    const from = this.walking ? chatterOf('di') : night && Math.random() < 0.4 ? chatterOf('toi') : chatterOf(this.stop);
    return from[Math.floor(Math.random() * from.length)];
  }

  update(dt: number, time: number, clock: number, player: Spot, hold = false) {
    const want = this.planned(clock);
    if (want !== this.stop) {
      this.stop = want;
      // Đổi ý giữa đường thì đi tiếp tới ngã rẽ gần nhất rồi mới rẽ, không cắt ngang qua nhà.
      const s = STOPS[want], way = route(NODES, LINKS, this.node, s.node);
      this.path = [...way, stopAt(this.world, s)];
    }
    const s = STOPS[this.stop], away = Math.hypot(player.x - this.position.x, player.z - this.position.z);
    let turn = this.rotation.y;
    if (this.path.length) {
      const to = this.path[0], dx = to.x - this.position.x, dz = to.z - this.position.z, d = Math.hypot(dx, dz), step = this.data.pace * dt;
      // Có người chắn ngay trước mặt thì đứng lại nhìn.
      const ahead = (player.x - this.position.x) * dx + (player.z - this.position.z) * dz > 0;
      if (hold || (away < 1.2 && ahead)) { turn = Math.atan2(player.x - this.position.x, player.z - this.position.z); this.pose(0, 0); }
      else {
        turn = Math.atan2(dx, dz);
        this.phase += this.data.pace * dt * this.nhip(this.data.pace);
        this.di(this.phase, this.data.pace);
        if (d <= step) { this.position.x = to.x; this.position.z = to.z; this.path.shift(); this.node = this.path[0]?.id ?? s.node; } else { this.position.x += (dx / d) * step; this.position.z += (dz / d) * step; }
      }
    } else {
      const at = stopAt(this.world, s);
      turn = !s.sit && !s.work && away < 3 ? Math.atan2(player.x - this.position.x, player.z - this.position.z) : at.ry;
      if (s.sit) this.sit(time + this.phase, this.stop.startsWith('net') ? 0.95 : 0.7); else if (s.work) this.stoop(time + this.phase); else this.pose(0, 0);
    }
    // Dư âm cú va: trượt đi một chút, loạng choạng; đang đứng một chỗ thì tự bước về chỗ cũ.
    const q = this.day, ngoi = !this.walking && (!!s.sit || !!s.work);
    q.cho -= dt;
    if (!ngoi) {
      if (Math.abs(q.x) + Math.abs(q.z) > 0.05) { const [x, z] = this.world.collision.resolve(this.position.x + q.x * dt, this.position.z + q.z * dt, 0.3, this.position.y); this.position.x = x; this.position.z = z; q.x *= Math.exp(-5 * dt); q.z *= Math.exp(-5 * dt); } else if (!this.walking) {
        const at = stopAt(this.world, s), dx = at.x - this.position.x, dz = at.z - this.position.z, d = Math.hypot(dx, dz);
        if (d > 0.02 && away > 1.3) { const b = Math.min(d, 1.1 * dt); this.position.x += (dx / d) * b; this.position.z += (dz / d) * b; if (d > 0.25) { turn = Math.atan2(dx, dz); this.phase += 1.1 * dt * this.nhip(1.1); this.di(this.phase, 1.1); } }
      }
      if (q.vap > 0) { this.vap(q.vap, q.ngua); q.vap -= dt * 1.7; }
    }
    const diff = turn - this.rotation.y;
    this.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-8 * dt));
    this.rotation.x = s.work && !this.walking ? 0.45 : 0;
    this.hiddenAtHome = !this.walking && !!s.home;
    this.position.y = this.world.floor(this.position.x, this.position.z) - (s.sit && !this.walking ? 0.34 * this.scale.y : 0);
    this.visible = !this.hiddenAtHome && away < 80;
    const can = this.visible && !ngoi; this.circle.x = can ? this.position.x : 1e6; this.circle.z = can ? this.position.z : 1e6; this.circle.top = this.position.y + 1.7;
    // Người ở xa không cần đổ bóng.
    const near = away < 32;
    for (const m of this.children) m.castShadow = near;
  }
}
