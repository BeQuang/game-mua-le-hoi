import * as T from 'three';

const FLAME = new T.ConeGeometry(0.55, 1.7, 7, 1, true).translate(0, 0.85, 0), PUFF = new T.IcosahedronGeometry(0.6, 1), DROP = new T.IcosahedronGeometry(0.13, 0), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
const HOT = new T.MeshBasicMaterial({ color: '#ff8420', transparent: true, opacity: 0.82, depthWrite: false, side: T.DoubleSide, fog: false }), SMOKE = new T.MeshLambertMaterial({ color: '#5a5552', transparent: true, opacity: 0.32, depthWrite: false }), WATER = new T.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.8 });

/** Đám cháy nhỏ: lửa bập bùng, khói bay lên. `power` 1 là cháy to, 0 là đã tắt. */
export class Lua {
  readonly group = new T.Group();
  power = 1;
  private fire = new T.InstancedMesh(FLAME, HOT, 16);
  private smoke = new T.InstancedMesh(PUFF, SMOKE, 12);
  constructor() { this.fire.frustumCulled = this.smoke.frustumCulled = false; this.group.add(this.fire, this.smoke); this.group.visible = false; }
  place(x: number, y: number, z: number) { this.group.position.set(x, y, z); this.power = 1; this.group.visible = true; }
  update(time: number) {
    if (!this.group.visible) return;
    const k = Math.max(0, this.power);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 16) * 1.35, f = 0.65 + 0.5 * Math.sin(time * (9 + (i % 5)) + i * 1.7), s = k * (1.25 - r * 0.45);
      this.fire.setMatrixAt(i, M.compose(P.set(Math.cos(a) * r, 0.1, Math.sin(a) * r), Q.setFromEuler(E.set(Math.sin(time * 6 + i) * 0.18, a, Math.cos(time * 5 + i) * 0.18)), S.set(s, Math.max(0.001, s * (0.8 + f * 0.7)), s)));
    }
    for (let i = 0; i < 12; i++) {
      const t = (time * 0.22 + i / 12) % 1, s = (0.6 + t * 2.4) * (0.35 + k * 0.65) * Math.min(1, (1 - t) * 4);
      this.smoke.setMatrixAt(i, M.compose(P.set(Math.sin(i * 2.1) * 0.5 + t * 3, 1.2 + t * 9, Math.cos(i * 1.7) * 0.5 + t), Q.identity(), S.setScalar(Math.max(0.001, s))));
    }
    this.fire.instanceMatrix.needsUpdate = this.smoke.instanceMatrix.needsUpdate = true;
  }
  hide() { this.group.visible = false; }
}

/** Tia nước từ vòi phun tới đích, cong theo đường ném. */
export class TiaNuoc {
  readonly mesh = new T.InstancedMesh(DROP, WATER, 70);
  constructor() { this.mesh.frustumCulled = false; this.mesh.visible = false; }
  show(from: T.Vector3, to: T.Vector3, time: number) {
    this.mesh.visible = true;
    const arc = from.distanceTo(to) * 0.16;
    for (let i = 0; i < 70; i++) {
      const t = (i / 70 + time * 1.7) % 1, w = 0.05 + t * 0.55, a = i * 2.39;
      P.lerpVectors(from, to, t); P.y += Math.sin(t * Math.PI) * arc; P.x += Math.cos(a) * w * 0.6; P.z += Math.sin(a) * w * 0.6; P.y += Math.sin(a * 1.7) * w * 0.4;
      this.mesh.setMatrixAt(i, M.compose(P, Q.identity(), S.setScalar(0.7 + t * 1.6)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
