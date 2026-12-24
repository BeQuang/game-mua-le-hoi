import * as T from 'three';
import type { Input } from '../core/Input';
import type { World } from '../world/World';
import { spawnBody, stepBody, type Body } from '../shared/movement';
import type { Xe } from '../world/XeCo';
import { Person, type Look } from './Person';

/** Nhân vật người chơi: đọc phím, chạy luật di chuyển chung rồi vẽ lại. */
export class Player {
  readonly root = new T.Group();
  readonly pos = new T.Vector3();
  body: Body;
  private person: Person;
  private phase = 0;
  /** Hệ số từ món ăn, do phố làng đặt. */
  speed = 1;
  spring = 1;
  /** Tư thế riêng khi đang làm trò gì đó, thay cho dáng đi. */
  gesture: ((p: Person) => void) | null = null;
  /** Đang ngồi trên xe, thuyền hay máy bay nào. */
  mount: Xe | null = null;
  riding: false | 'xe-dap' | 'xe-may' = false;

  constructor(private world: World, look: Look) {
    this.person = new Person(look);
    this.root.add(this.person);
    this.body = spawnBody(world.map);
    this.pos.copy(this.body);
  }

  reset() { this.body = spawnBody(this.world.map); }

  wear(look: Look) {
    this.person.removeFromParent();
    this.person.dispose();
    this.person = new Person(look);
    this.root.add(this.person);
  }

  update(dt: number, input: Input, cameraYaw: number, locked: boolean) {
    if (this.mount) return this.ride(dt);
    const mx = locked ? 0 : input.moveX, mz = locked ? 0 : input.moveZ, sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    const b = this.body;
    stepBody(b, {
      dx: mx * cos + mz * sin, dz: -mx * sin + mz * cos,
      run: input.down('ShiftLeft', 'ShiftRight'), jump: !locked && !this.riding && input.hit('Space'), speed: this.speed, spring: this.spring,
    }, dt, this.world.map, this.world.collision);
    // Chạy thì sải chân dài hơn nên nhịp chậm lại so với tốc độ.
    this.phase += b.speed * dt * (b.speed > 6 ? 1.65 : 2.1);
    this.pos.copy(b);
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, b.heading, 0);
    this.person.visible = true;
    const lie = b.swim && b.speed > 0 ? 1.15 : 0, k = 1 - Math.exp(-7 * dt);
    this.person.rotation.x += (lie - this.person.rotation.x) * k;
    this.person.position.set(0, this.riding ? 0.28 : this.person.rotation.x * 0.95, -this.person.rotation.x * 0.7);
    if (b.swim) this.person.swim(this.phase, b.speed > 0);
    else if (this.riding) this.person.ride(this.riding === 'xe-may' ? 0 : this.phase * 0.7);
    else if (this.gesture) this.gesture(this.person);
    else this.person.pose(this.phase, b.speed > 0 ? (b.speed > 6 ? 1 : 0.68) : 0, !b.grounded);
  }

  private ride(dt: number) {
    const x = this.mount!, s = x.spec, b = this.body, q = x.body;
    Object.assign(b, { x: q.x, y: q.y, z: q.z, heading: q.heading, speed: 0, vy: 0, grounded: true, swim: false });
    this.pos.copy(b);
    this.root.position.copy(x.root.position);
    this.root.rotation.copy(x.root.rotation);
    this.person.visible = !!s.seat;
    this.person.rotation.x = s.pose === 'nam' ? 1.25 : 0;
    if (!s.seat) return;
    this.person.position.set(...s.seat);
    this.phase += Math.abs(q.v) * dt * 0.9;
    if (s.pose === 'lai') this.person.ride(s.hum ? 0 : this.phase); else if (s.pose === 'ngoi') this.person.sit(0, 1); else if (s.pose === 'nam') this.person.pose(0, 0); else this.person.row(this.phase, Math.min(1, Math.abs(q.v) / 4));
  }
}
