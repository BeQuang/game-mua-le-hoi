import * as T from 'three';
import type { Input } from '../core/Input';
import type { World } from '../world/World';
import { PLAYER_LOOK } from '../data/trang-phuc-mau';
import { Person } from './Person';

/** Chỉnh cảm giác điều khiển ở đây. */
export const TUNING = { walk: 4.6, run: 7.6, wade: 0.7, jump: 6.6, gravity: 18, radius: 0.4, maxSlope: 1.25, deepest: -1.4 };

export class Player {
  readonly body = new Person(PLAYER_LOOK);
  readonly pos = new T.Vector3();
  speed = 0;
  grounded = true;
  private vy = 0;
  private heading = 0;
  private phase = 0;

  constructor(private world: World) { this.reset(); }

  reset() {
    const s = this.world.map.spawn;
    this.pos.set(s.x, this.world.floor(s.x, s.z), s.z);
    this.heading = s.ry;
    this.vy = 0;
  }

  update(dt: number, input: Input, cameraYaw: number, locked: boolean) {
    const mx = locked ? 0 : input.moveX, mz = locked ? 0 : input.moveZ, len = Math.hypot(mx, mz);
    this.speed = 0;
    if (len > 0) {
      const wading = this.pos.y < 0;
      this.speed = (input.down('ShiftLeft', 'ShiftRight') ? TUNING.run : TUNING.walk) * (wading ? TUNING.wade : 1);
      const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw), k = (this.speed * dt) / len;
      const dx = (mx * cos + mz * sin) * k, dz = (-mx * sin + mz * cos) * k;
      // Bị chặn thì thử trượt dọc từng trục.
      if (!this.tryMove(dx, dz) && !this.tryMove(dx, 0)) this.tryMove(0, dz);
      const diff = Math.atan2(dx, dz) - this.heading;
      this.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-12 * dt));
      this.phase += this.speed * dt * 2.1;
    }
    const floor = this.world.floor(this.pos.x, this.pos.z);
    this.grounded = this.pos.y <= floor + 0.05;
    if (!locked && this.grounded && input.hit('Space')) { this.vy = TUNING.jump; this.grounded = false; }
    this.vy -= TUNING.gravity * dt;
    this.pos.y += this.vy * dt;
    // Bám đất khi xuống dốc thoải để không bị nảy.
    if (this.pos.y <= floor || (this.vy <= 0 && this.pos.y - floor < 0.3)) { this.pos.y = floor; this.vy = 0; this.grounded = true; }
    this.body.position.copy(this.pos);
    this.body.rotation.y = this.heading;
    this.body.pose(this.phase, this.speed > 0 ? 0.75 : 0, !this.grounded);
  }

  private tryMove(dx: number, dz: number): boolean {
    const [x, z] = this.world.collision.resolve(this.pos.x + dx, this.pos.z + dz, TUNING.radius);
    const dist = Math.hypot(x - this.pos.x, z - this.pos.z);
    if (dist < 1e-5) return false;
    const now = this.world.height(this.pos.x, this.pos.z), next = this.world.height(x, z);
    if (next < TUNING.deepest || (next - now) / dist > TUNING.maxSlope) return false;
    this.pos.x = x;
    this.pos.z = z;
    return true;
  }
}
