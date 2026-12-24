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
  /** Thân người, để gắn thêm đồ lên. */
  get body3d() { return this.person; }
  private phase = 0;
  /** Hệ số từ món ăn, do phố làng đặt. */
  speed = 1;
  spring = 1;
  /** Tài riêng của nhân vật đang chọn. */
  /** Đang giả làm đồ vật, người thật ẩn đi. */
  an = false;
  gift = { run: 1, jump: 1, swim: 1 };
  /** Đang ngồi trò chơi hoặc ngắm bắn: chỗ khác lo việc đặt vị trí. */
  busy = false;
  /** Đang bung dù. */
  chute = false;
  private canopy = new T.Group();
  /** Tư thế riêng khi đang làm trò gì đó, thay cho dáng đi. */
  gesture: ((p: Person) => void) | null = null;
  /** Hết hơi: tự ngoi lên mặt nước. */
  gasp = false;
  /** Luôn quay mặt về hướng này (lúc cầm súng nước), null là theo hướng đi. */
  face: number | null = null;
  /** Đang ngồi trên xe, thuyền hay máy bay nào. */
  mount: Xe | null = null;
  riding: false | 'xe-dap' | 'xe-may' = false;

  constructor(private world: World, look: Look) {
    this.person = new Person(look);
    this.root.add(this.person);
    this.body = spawnBody(world.map);
    this.pos.copy(this.body);
    const dome = new T.SphereGeometry(2.6, 16, 6, 0, Math.PI * 2, 0, 1.15), c: number[] = [], n = dome.getAttribute('position');
    for (let i = 0; i < n.count; i++) { const k = Math.floor(((Math.atan2(n.getZ(i), n.getX(i)) + Math.PI) / 6.284) * 8) % 2; c.push(...(k ? [0.85, 0.08, 0.1] : [1, 0.75, 0.12])); }
    dome.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const cloth = new T.Mesh(dome, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    cloth.position.y = 2.6; cloth.scale.y = 0.75; cloth.castShadow = true;
    const cords: number[] = [];
    for (let k = 0; k < 8; k++) cords.push(0, 1.4, 0, Math.sin(k * 0.785) * 2.3, 3.4, Math.cos(k * 0.785) * 2.3);
    this.canopy.add(cloth, new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cords, 3)), new T.LineBasicMaterial({ color: '#f4efe2' })));
    this.canopy.visible = false;
    this.root.add(this.canopy);
  }
  /** Dù rơi chậm, WASD để lái, Shift để xuống nhanh. */
  private float(dt: number, input: Input, yaw: number, locked: boolean) {
    const b = this.body, mx = locked ? 0 : input.moveX, mz = locked ? 0 : input.moveZ, sin = Math.sin(yaw), cos = Math.cos(yaw), dx = mx * cos + mz * sin, dz = -mx * sin + mz * cos, l = Math.hypot(dx, dz) || 1, v = 9;
    const [x, z] = this.world.collision.resolve(b.x + (dx / l) * v * dt, b.z + (dz / l) * v * dt, 0.5, b.y);
    b.x = x; b.z = z;
    b.vy += ((input.down('ShiftLeft', 'ShiftRight') ? -11 : -4.6) - b.vy) * Math.min(1, 2.5 * dt);
    b.y += b.vy * dt;
    if (mx || mz) { const t = Math.atan2(dx, dz) - b.heading; b.heading += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 4 * dt); }
    const floor = this.world.floor(b.x, b.z, b.y + 1);
    if (b.y <= Math.max(floor, -1.6)) { b.y = Math.max(floor, -1.6); b.vy = 0; this.chute = false; }
    this.pos.copy(b);
    this.root.position.copy(this.pos); this.root.rotation.set(0, b.heading, 0);
    this.person.visible = true; this.person.position.set(0, 0, 0); this.person.rotation.x = 0;
    this.person.pose(0, 0, true);
    this.canopy.visible = this.chute;
  }

  /** Giữ người chơi ở đúng một chỗ, đứng hoặc ngồi. */
  hold(x: number, y: number, z: number, heading: number, sit = false, act?: (p: Person) => void) {
    Object.assign(this.body, { x, y, z, heading, vy: 0, speed: 0, grounded: true });
    this.pos.copy(this.body); this.root.position.copy(this.pos); this.root.rotation.set(0, heading, 0);
    this.person.position.set(0, 0, 0); this.person.rotation.set(0, 0, 0);
    if (act) act(this.person); else if (sit) this.person.sit(0, 0.4); else this.person.pose(0, 0);
  }

  showChute(on: boolean) { this.canopy.visible = on; }
  reset() { this.body = spawnBody(this.world.map); }

  wear(look: Look) {
    this.person.removeFromParent();
    this.person.dispose();
    this.person = new Person(look);
    this.root.add(this.person);
  }

  update(dt: number, input: Input, cameraYaw: number, locked: boolean) {
    if (this.mount) return this.ride(dt);
    if (this.busy) return;
    if (this.chute) return this.float(dt, input, cameraYaw, locked);
    const mx = locked ? 0 : input.moveX, mz = locked ? 0 : input.moveZ, sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    const b = this.body;
    stepBody(b, {
      dx: mx * cos + mz * sin, dz: -mx * sin + mz * cos,
      run: input.down('ShiftLeft', 'ShiftRight'), jump: !locked && !this.riding && input.hit('Space'), dive: !locked && b.swim ? (this.gasp || input.down('Space') ? 1 : input.down('KeyX') ? -1 : 0) : 0, speed: this.speed * (this.body.swim ? this.gift.swim : this.gift.run), spring: this.spring * this.gift.jump,
    }, dt, this.world.map, this.world.collision);
    if (this.face !== null) { b.heading = this.face; this.face = null; }
    // Chạy thì sải chân dài hơn nên nhịp chậm lại so với tốc độ.
    this.phase += b.speed * dt * (b.speed > 6 ? 1.65 : 2.1);
    this.pos.copy(b);
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, b.heading, 0);
    this.person.visible = !this.an;
    const lie = b.swim && b.speed > 0 ? 1.15 - (b.under ? b.vy * 0.16 : 0) : b.under && b.vy < -0.5 ? 2.2 : 0, k = 1 - Math.exp(-7 * dt);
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
    if (this.gesture) this.gesture(this.person); else if (s.pose === 'lai') this.person.ride(s.hum ? 0 : this.phase); else if (s.pose === 'cuoi') this.person.gallop(this.phase * 0.9, Math.min(1, Math.abs(q.v) / 9)); else if (s.pose === 'ngoi') this.person.sit(0, 1); else if (s.pose === 'nam') this.person.pose(0, 0); else this.person.row(this.phase, Math.min(1, Math.abs(q.v) / 4));
  }
}
