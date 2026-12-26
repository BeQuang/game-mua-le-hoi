import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Spot } from '../data/map-thu-nghiem';
import type { World } from '../world/World';

/** Con gà trống của anh Hải: thấy người lại gần thì chạy, chạy một lúc phải đứng thở. */
export class Chicken extends T.Group {
  private legs: T.Mesh[];
  private heading = 0;
  private breath = 2.2;
  private tired = 0;
  private wander = 0;
  private phase = 0;

  constructor(private home: Spot, private world: World) {
    super();
    const b = new Builder();
    b.model('ga-trong');
    this.add(b.build());
    this.legs = [-0.08, 0.08].map((x) => {
      const m = new Builder().model('ga-chan').build();
      m.position.set(x, 0.27, 0);
      this.add(m);
      return m;
    });
    this.goHome();
  }

  goHome() { this.position.set(this.home.x, this.world.floor(this.home.x, this.home.z), this.home.z); }

  update(dt: number, player: T.Vector3, chased: boolean) {
    const dx = this.position.x - player.x, dz = this.position.z - player.z, near = Math.hypot(dx, dz);
    let speed = 0, want = this.heading;
    if (chased && near < 6 && this.tired <= 0) {
      const hx = this.home.x - this.position.x, hz = this.home.z - this.position.z, pull = Math.max(0, Math.hypot(hx, hz) - 7) * 0.12;
      want = Math.atan2(dx / near + hx * pull * 0.2, dz / near + hz * pull * 0.2) + Math.sin(this.phase * 0.35) * 0.7;
      speed = 6.9;
      this.breath -= dt;
      if (this.breath <= 0) { this.tired = 1.3; this.breath = 2.2; }
    } else {
      this.tired -= dt;
      this.wander -= dt;
      if (this.tired <= 0) this.breath = Math.min(2.2, this.breath + dt * 0.4);
      if (this.wander <= 0) { this.wander = 1 + Math.random() * 2; this.heading = Math.atan2(this.home.x - this.position.x, this.home.z - this.position.z) + (Math.random() - 0.5) * 3; want = this.heading; }
      if (this.tired <= 0 && this.wander > 1) speed = 0.8;
    }
    const diff = want - this.heading;
    this.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-10 * dt));
    const nx = this.position.x + Math.sin(this.heading) * speed * dt, nz = this.position.z + Math.cos(this.heading) * speed * dt;
    const [x, z] = this.world.collision.resolve(nx, nz, 0.3);
    // Không chạy xuống nước.
    if (this.world.height(x, z) > 0.25) { this.position.x = x; this.position.z = z; } else this.heading += Math.PI * 0.6;
    this.phase += speed * dt * 5;
    this.position.y = this.world.floor(this.position.x, this.position.z) + Math.abs(Math.sin(this.phase)) * speed * 0.012;
    this.rotation.y = this.heading;
    this.legs[0].rotation.x = Math.sin(this.phase) * (speed > 0 ? 0.8 : 0);
    this.legs[1].rotation.x = -this.legs[0].rotation.x;
  }

  distanceTo(p: T.Vector3) { return Math.hypot(this.position.x - p.x, this.position.z - p.z); }
}
