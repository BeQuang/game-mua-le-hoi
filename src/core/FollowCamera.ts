import * as T from 'three';
import type { Input } from './Input';
import { SEA } from '../data/the-gioi';
import type { World } from '../world/World';

/** Máy quay góc nhìn thứ ba: xoay quanh nhân vật, tự lại gần khi bị nhà hoặc đồi chắn. */
export class FollowCamera {
  readonly camera = new T.PerspectiveCamera(55, 1, 0.2, 1100);
  yaw = 0;
  pitch = 0.36;
  distance = 11;
  /** Dịch máy quay sang phải người chơi bao nhiêu mét, để nhìn được phía trước trong chỗ hẹp. */
  lech = 0;
  private vai = 0;
  private actual = 11;
  /** Đang lái thì máy quay tự vòng ra sau xe; kéo chuột thì nhường người chơi một lúc. */
  drive: { heading: number; speed: number; back: number; up: number; tilt: number } | null = null;
  /** Rung máy quay sau cú va, 0 tới 1. Ai chỉnh máy giảm chuyển động thì không rung. */
  private rung = 0; private dem = 0; private readonly diu = matchMedia('(prefers-reduced-motion: reduce)').matches;
  lac(k: number) { if (!this.diu) this.rung = Math.min(1, Math.max(this.rung, k)); }
  private free = 0;
  /** Nhìn bằng mắt nhân vật: lúc ngắm bắn hoặc chụp ảnh; số là góc nhìn (độ), 0 là tắt. */
  first = 0;
  /** Ngắm qua vai: máy quay sát sau lưng, lệch phải, nhìn thẳng tới trước. */
  aim = false;
  readonly shoulder = 4.4;
  /** Ngồi trên lưng ngựa thì máy quay ngắm nâng cao thêm bấy nhiêu mét. */
  cao = 0;
  /** Tự xoay chầm chậm, dùng cho đu quay. */
  sweep = 0;
  /** 0 là ngoài trời, 1 là trong nhà: máy quay nâng lên nhìn từ trên xuống. */
  private indoor = 0;

  /** Đổi nhân vật kiểu nhìn từ trên trời: bay vút lên, lướt sang chỗ mới rồi hạ xuống. */
  sky: { t: number; at: T.Vector3; half: (() => void) | null } | null = null;
  switchTo(half: () => void) { this.sky = { t: 0, at: this.camera.position.clone(), half }; }
  update(dt: number, target: T.Vector3, input: Input, world: World) {
    if (this.film) return this.film(this.camera);
    this.track(dt, target, input, world);
    if (this.rung > 0.01) { const r = this.rung * this.rung * 0.42, t = (this.dem += dt) * 38; this.camera.position.x += Math.sin(t * 1.1) * r; this.camera.position.y += Math.sin(t * 1.7 + 1) * r * 0.8; this.camera.position.z += Math.cos(t * 1.3) * r; this.rung *= Math.exp(-6.5 * dt); } else this.rung = 0;
    const s = this.sky; if (!s) return;
    s.t += dt;
    const c = this.camera, k = s.t / 3.6, top = 230, ease = (v: number) => { v = T.MathUtils.clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    if (k > 0.5 && s.half) { s.half(); s.half = null; return; }
    if (k >= 1) { this.sky = null; return; }
    const up = k < 0.5 ? ease(k / 0.32) : 1 - ease((k - 0.62) / 0.38), low = k < 0.5 ? s.at : c.position.clone(), q = c.quaternion.clone();
    c.position.set(low.x, low.y + (top - low.y) * up, low.z);
    c.lookAt(low.x, 0, low.z - 1); c.quaternion.slerp(q, (1 - up) ** 2);
  }
  /** Máy quay do nơi khác điều khiển, như lúc chiếu lại cảnh phim. */
  film: ((camera: T.PerspectiveCamera) => void) | null = null;
  private track(dt: number, target: T.Vector3, input: Input, world: World) {
    const car = this.drive;
    if (this.first) {
      this.first = T.MathUtils.clamp(this.first + input.wheel * 0.03, 14, 62);
      const k = this.first / 55;
      this.yaw -= input.dragX * 0.0042 * k; this.pitch = T.MathUtils.clamp(this.pitch + input.dragY * 0.0036 * k, -1.1, 1.1);
      const c = Math.cos(this.pitch);
      this.camera.position.set(target.x - Math.sin(this.yaw) * 0.45, target.y + (car ? 2.6 : 1.62), target.z - Math.cos(this.yaw) * 0.45);
      this.camera.lookAt(this.camera.position.x - Math.sin(this.yaw) * c, this.camera.position.y - Math.sin(this.pitch), this.camera.position.z - Math.cos(this.yaw) * c);
      if (this.camera.fov !== this.first) { this.camera.fov = this.first; this.camera.updateProjectionMatrix(); }
      return;
    }
    if (this.aim) {
      this.yaw -= input.dragX * 0.0032; this.pitch = T.MathUtils.clamp(this.pitch + input.dragY * 0.0026, -0.75, 0.8);
      const c = Math.cos(this.pitch), s = Math.sin(this.yaw), k = Math.cos(this.yaw), dir = new T.Vector3(s * c, Math.sin(this.pitch), k * c), eye = target.clone().add(new T.Vector3(k * 0.85, 1.72 + this.cao, -s * 0.85));
      let d = this.shoulder;
      for (let i = 1; i <= 8; i++) if (world.blocksView(eye.clone().addScaledVector(dir, (this.shoulder * i) / 8), world.room(target)?.id)) { d = Math.max(0.5, (this.shoulder * (i - 1)) / 8); break; }
      this.actual += (d - this.actual) * (1 - Math.exp(-14 * dt));
      this.camera.position.copy(eye).addScaledVector(dir, this.actual); this.camera.lookAt(eye);
      if (Math.abs(this.camera.fov - 55) > 0.05) { this.camera.fov = 55; this.camera.updateProjectionMatrix(); }
      return;
    }
    this.yaw -= this.sweep * dt;
    if (input.dragX || input.dragY) this.free = 2.2; else this.free -= dt;
    if (car && this.free <= 0) {
      const turn = car.heading + (car.speed < -2 ? 0 : Math.PI) - this.yaw, k = 1 - Math.exp(-(1.2 + Math.min(2.6, Math.abs(car.speed) * 0.14)) * dt);
      this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      this.pitch += (Math.max(0.1, 0.24 + car.tilt * 0.5) - this.pitch) * k * 0.8;
    }
    const wide = 55 + (car ? Math.min(17, Math.abs(car.speed) * 0.42) : 0);
    if (Math.abs(this.camera.fov - wide) > 0.05) { this.camera.fov += (wide - this.camera.fov) * (1 - Math.exp(-3 * dt)); this.camera.updateProjectionMatrix(); }
    this.yaw -= input.dragX * 0.006;
    this.pitch = T.MathUtils.clamp(this.pitch + input.dragY * 0.004, world.diving ? -0.7 : 0.08, 1.25);
    this.distance = T.MathUtils.clamp(this.distance + input.wheel * 0.01, 4, 24);
    const wish = car ? car.back + this.distance - 11 + Math.min(5, Math.abs(car.speed) * 0.08) : this.distance;
    const room = world.room(target)?.id;
    this.indoor += (+!!room - this.indoor) * (1 - Math.exp(-6 * dt));
    const pitch = T.MathUtils.lerp(this.pitch, Math.max(this.pitch, 0.82), this.indoor), far = T.MathUtils.lerp(Math.max(4, wish), Math.min(this.distance, 8.5), this.indoor);
    const dir = new T.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
    const eye = target.clone().add(new T.Vector3(0, car ? car.up : world.diving ? 0.9 : 1.7, 0));
    if (this.lech) { const p = new T.Vector3(), a = new T.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); let k = this.lech; while (k > 0.1 && world.blocksView(p.copy(eye).addScaledVector(a, k + 0.2), room)) k -= 0.2; this.vai += (Math.max(0, k) - this.vai) * (1 - Math.exp(-9 * dt)); eye.addScaledVector(a, this.vai); }
    let d = far;
    for (let i = 1; i <= 14; i++) {
      const k = (far * i) / 14, p = eye.clone().addScaledVector(dir, k);
      if (world.blocksView(p, room)) { d = Math.max(1.8, k - far / 14); break; }
    }
    this.actual = T.MathUtils.lerp(this.actual, d, 1 - Math.exp(-10 * dt));
    this.camera.position.copy(eye).addScaledVector(dir, this.actual);
    if (world.diving) this.camera.position.y = Math.min(this.camera.position.y, SEA - 0.35);
    this.camera.lookAt(eye);
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}
