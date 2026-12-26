import * as T from 'three';
import { Builder } from '../core/Builder';
import { Person } from '../entities/Person';
import { startled } from '../shared/hoi';
import { points } from '../world/Effects';

const WATER = 0.2;
interface Fish { mesh: T.Group; tail: T.Mesh; heading: number; dart: number; tired: number; turn: number }

function carp(color: string): Fish {
  const mesh = new T.Group(), tail = new Builder().model('ca-duoi').build();
  tail.position.z = -0.36;
  mesh.add(new Builder().model('ca-chep', {}, { mau: color }).build(), tail);
  return { mesh, tail, heading: Math.random() * 6, dart: 0, tired: 0, turn: 0 };
}

/** Rồng vàng bay lên từ mặt ao, chở ông Táo về trời. */
class Dragon {
  readonly group = new T.Group();
  private parts: T.Mesh[] = [];
  private head: T.Mesh;
  private rider = new T.Group();

  constructor() {
    const lit = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#c98a1c', emissiveIntensity: 0.55, side: T.DoubleSide });
    for (let k = 0; k < 30; k++) {
      const f = k / 30, r = 0.62 * (1 - f * 0.78) * (k < 2 ? 0.85 : 1), b = new Builder();
      b.model(k === 4 || k === 15 ? 'rong-than-2' : 'rong-than-1', { sx: r, sy: r, sz: 0.62 });
      if (k === 29) b.model('rong-duoi', { z: -0.3 });
      const m = b.build();
      m.material = lit;
      m.castShadow = false;
      this.parts.push(m);
      this.group.add(m);
    }
    this.head = new Builder().model('rong-dau').build();
    this.head.material = lit;
    this.head.castShadow = false;
    // Ông Táo: áo đỏ, mũ cánh chuồn.
    const p = new Person({ outfit: 'ngu-than', top: '#d3222a', bottom: '#d3222a', accent: '#ffc933', beard: true, hat: 'canh-chuon' });
    p.sit(0, 0.9);
    p.position.y = -0.35;
    this.rider.add(p);
    this.group.add(this.head, this.rider);
    this.group.visible = false;
  }

  /** Vị trí trên đường bay sau t giây. */
  private at(t: number, o: T.Vector3) {
    const k = Math.max(0, t), a = 0.8 + k * 1.15, r = 1.2 + Math.min(4.6, k * 1.3) + Math.max(0, k - 6) * 2.2;
    return o.set(Math.sin(a) * r, -2.5 + k * 1.9 + Math.max(0, k - 5) ** 2 * 0.5 + Math.sin(k * 3) * 0.35, Math.cos(a) * r);
  }
  update(t: number, x: number, z: number) {
    this.group.position.set(x, WATER, z);
    const p = new T.Vector3(), q = new T.Vector3();
    [this.head, ...this.parts].forEach((m, k) => {
      this.at(t - k * 0.085, p);
      this.at(t - k * 0.085 + 0.05, q);
      m.position.copy(p);
      m.lookAt(q.add(this.group.position));
      m.visible = p.y > -2.4;
    });
    const seat = this.parts[5];
    this.rider.position.copy(seat.position);
    this.rider.quaternion.copy(seat.quaternion);
    this.rider.visible = seat.visible;
    return this.head.position;
  }
}

/** Ao cá chép: cá bơi, giật mình, và cảnh cá hoá rồng. */
export class CarpPond {
  readonly group = new T.Group();
  readonly focus = new T.Vector3();
  private fish = ['#ff4a26', '#ff6a1f', '#f0331f'].map(carp);
  private dragon = new Dragon();
  private sparks = points(150, 0.75);
  private rings: { mesh: T.Mesh; age: number }[] = [];
  /** Số giây đã trôi của cảnh hoá rồng. */
  scene: number | null = null;
  onSplash = () => {};

  constructor(private pond: { x: number; z: number; r: number }) {
    this.fish.forEach((f, i) => { const a = i * 2.1; f.mesh.position.set(pond.x + Math.sin(a) * 3, WATER, pond.z + Math.cos(a) * 3); this.group.add(f.mesh); });
    for (let i = 0; i < 8; i++) {
      const mesh = new T.Mesh(new T.RingGeometry(0.82, 1, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
      this.rings.push({ mesh, age: 9 });
      this.group.add(mesh);
    }
    this.group.add(this.dragon.group, this.sparks);
  }

  private splash(x: number, z: number) {
    const r = this.rings.reduce((a, b) => (a.age > b.age ? a : b));
    r.age = 0;
    r.mesh.position.set(x, WATER + 0.03, z);
  }

  /** Các con còn dưới ao, theo số con đã bắt. */
  left(caught: number) { return this.fish.slice(caught).map((f) => f.mesh.position); }
  /** Con vừa vớt được thì đổi chỗ lên đầu hàng. */
  take(p: T.Vector3, caught: number) {
    const i = this.fish.findIndex((f) => f.mesh.position === p);
    if (i < 0) return;
    this.splash(p.x, p.z);
    [this.fish[i], this.fish[caught]] = [this.fish[caught], this.fish[i]];
  }

  play() { this.scene = 0; }

  update(dt: number, time: number, player: T.Vector3, speed: number, hunting: boolean, caught: number) {
    for (const r of this.rings) { r.age += dt; r.mesh.visible = r.age < 1.1; r.mesh.scale.setScalar(0.3 + r.age * 2); (r.mesh.material as T.MeshBasicMaterial).opacity = Math.max(0, 0.7 - r.age * 0.65); }
    if (this.scene !== null) return this.playScene(dt, time);
    this.dragon.group.visible = this.sparks.visible = false;
    this.fish.forEach((f, i) => {
      f.mesh.visible = i >= caught;
      if (!f.mesh.visible) return;
      const p = f.mesh.position, dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz), hx = this.pond.x - p.x, hz = this.pond.z - p.z, out = Math.hypot(hx, hz);
      let want = f.heading, v = 0.9;
      f.tired -= dt;
      if (f.dart > 0) {
        f.dart -= dt;
        v = 6;
        if (f.dart <= 0) f.tired = 1.5;
      } else if (f.tired > 0) v = 0.25;
      else if (hunting && startled(d, speed, caught)) {
        f.dart = 0.65;
        f.heading = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.1;
        this.splash(p.x, p.z);
        this.onSplash();
      } else if ((f.turn -= dt) <= 0) { f.turn = 1 + Math.random() * 2; f.heading += (Math.random() - 0.5) * 2; }
      want = f.heading;
      // Không bơi vào bờ.
      if (out > this.pond.r * 0.68) want = f.heading = Math.atan2(hx, hz) + Math.sin(i * 3 + time) * 0.5;
      p.x += Math.sin(want) * v * dt;
      p.z += Math.cos(want) * v * dt;
      p.y = WATER - 0.05 + Math.sin(time * 2 + i) * 0.03;
      const turn = want - f.mesh.rotation.y;
      f.mesh.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
      f.tail.rotation.y = Math.sin(time * (4 + v * 4) + i) * 0.6;
    });
  }

  private playScene(dt: number, time: number) {
    const t = (this.scene! += dt), { x, z } = this.pond;
    this.sparks.visible = true;
    // Ba con cá bơi quanh rồi nhảy vọt lên.
    this.fish.forEach((f, i) => {
      const a = time * 3 + (i * Math.PI * 2) / 3, r = Math.max(0.6, 3.4 - t), jump = T.MathUtils.clamp((t - 2.2) / 0.9, 0, 1);
      f.mesh.visible = t < 3.1;
      f.mesh.position.set(x + Math.sin(a) * r, WATER + Math.sin(jump * Math.PI * 0.7) * 3, z + Math.cos(a) * r);
      f.mesh.rotation.set(-jump * 1.1, a + Math.PI / 2, 0);
      f.tail.rotation.y = Math.sin(time * 20 + i) * 0.7;
      if (Math.floor(t * 3) !== Math.floor((t - dt) * 3) && t < 3) this.splash(f.mesh.position.x, f.mesh.position.z);
    });
    const flying = t > 3;
    this.dragon.group.visible = flying;
    const head = flying ? this.dragon.update((t - 3) * 1.05, x, z) : new T.Vector3(0, 0, 0);
    const p = this.sparks.geometry.getAttribute('position'), c = this.sparks.geometry.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      const k = (time * 0.7 + i / p.count) % 1, a = i * 2.4, burst = Math.max(0, 1 - Math.abs(t - 3.3)), r = 0.6 + k * (2 + burst * 5);
      p.setXYZ(i, x + (flying ? head.x * (1 - k * 0.4) : 0) + Math.cos(a) * r, WATER + (flying ? Math.max(0, head.y) * (1 - k * 0.5) : 0) + Math.sin(i * 7) * r * 0.5 + burst * k * 3, z + (flying ? head.z * (1 - k * 0.4) : 0) + Math.sin(a) * r);
      const glow = (1 - k) * T.MathUtils.clamp(t / 2, 0, 1);
      c.setXYZ(i, glow, glow * 0.75, glow * 0.25);
    }
    p.needsUpdate = c.needsUpdate = true;
    this.focus.set(x + head.x * 0.4, Math.max(0.2, T.MathUtils.lerp(0.2, head.y * 0.62, T.MathUtils.clamp((t - 3) / 2, 0, 1))), z + head.z * 0.4);
    if (t > 12) {
      this.scene = null;
      this.fish.forEach((f, i) => { f.mesh.rotation.set(0, 0, 0); f.mesh.position.set(x + Math.sin(i * 2.1) * 3, WATER, z + Math.cos(i * 2.1) * 3); });
    }
  }
}

/** Vợt cá cầm tay, và xô cá đã bắt. */
export function net(): T.Mesh {
  const b = new Builder();
  b.box('#9aa552', 0.32, 1.1, 0.75, 0.04, 0.04, 1.5, { rx: 0.35 }).add(new T.TorusGeometry(0.28, 0.025, 5, 14), '#8b5a2e', { x: 0.32, y: 0.78, z: 1.66, rx: Math.PI / 2 + 0.35 });
  b.add(new T.ConeGeometry(0.27, 0.4, 8, 1, true).rotateX(Math.PI), '#dfe9e4', { x: 0.32, y: 0.6, z: 1.72, rx: 0.35 });
  return b.build();
}
