import * as T from 'three';
import type { Input } from './Input';
import type { World } from '../world/World';

/** Máy quay góc nhìn thứ ba: xoay quanh nhân vật, tự lại gần khi bị nhà hoặc đồi chắn. */
export class FollowCamera {
  readonly camera = new T.PerspectiveCamera(55, 1, 0.1, 400);
  yaw = 0;
  pitch = 0.36;
  distance = 11;
  private actual = 11;

  update(dt: number, target: T.Vector3, input: Input, world: World) {
    this.yaw -= input.dragX * 0.006;
    this.pitch = T.MathUtils.clamp(this.pitch + input.dragY * 0.004, 0.08, 1.25);
    this.distance = T.MathUtils.clamp(this.distance + input.wheel * 0.01, 4, 24);
    const dir = new T.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    const eye = target.clone().add(new T.Vector3(0, 1.7, 0));
    let d = this.distance;
    for (let i = 1; i <= 14; i++) {
      const k = (this.distance * i) / 14, p = eye.clone().addScaledVector(dir, k);
      if (p.y < world.height(p.x, p.z) + 0.4 || world.collision.insideBox(p)) { d = Math.max(1.8, k - this.distance / 14); break; }
    }
    this.actual = T.MathUtils.lerp(this.actual, d, 1 - Math.exp(-10 * dt));
    this.camera.position.copy(eye).addScaledVector(dir, this.actual);
    this.camera.lookAt(eye);
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}
