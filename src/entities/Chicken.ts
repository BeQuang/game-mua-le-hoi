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
    b.ball('#b5482a', 0, 0.42, 0, 0.2, 0.2, 0.29).ball('#d9822b', 0, 0.62, 0.22, 0.11, 0.17, 0.11).ball('#d9822b', 0, 0.76, 0.27, 0.095);
    b.box('#e0202a', 0, 0.88, 0.27, 0.03, 0.1, 0.15).box('#e0202a', 0, 0.66, 0.36, 0.05, 0.08, 0.03).add(new T.ConeGeometry(0.035, 0.1, 5), '#f2b632', { y: 0.76, z: 0.4, rx: Math.PI / 2 });
    for (const s of [-1, 1]) b.box('#1a1212', 0.085 * s, 0.79, 0.31, 0.02, 0.03, 0.03).ball('#8f3a20', 0.19 * s, 0.44, -0.02, 0.05, 0.13, 0.2);
    ['#1f4d3a', '#2c6b4f', '#163a2c'].forEach((c, k) => b.gem(c, { x: (k - 1) * 0.07, y: 0.62, z: -0.33, sx: 0.04, sy: 0.27, sz: 0.1, rx: -0.6 - k * 0.12 }));
    this.add(b.build());
    this.legs = [-0.08, 0.08].map((x) => {
      const lb = new Builder().tube('#f2b632', 0, -0.13, 0, 0.018, 0.018, 0.26, 5).box('#f2b632', 0, -0.26, 0.04, 0.09, 0.02, 0.12), m = lb.build();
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
