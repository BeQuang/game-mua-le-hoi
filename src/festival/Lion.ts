import * as T from 'three';
import { Builder } from '../core/Builder';

/** Con lân hai người múa. Đầu nhìn về +z, gốc toạ độ ở mặt đất giữa hai người. */
export class Lion extends T.Group {
  private head = new T.Group();
  private jaw: T.Mesh;
  private body: T.Mesh[] = [];
  private tail: T.Mesh;
  private legs: T.Mesh[] = [];
  private walk = 0;

  constructor() {
    super();
    const b = new Builder(), red = '#e0262c', gold = '#ffc933', white = '#fff8ea';
    b.ball(red, 0, 0.12, 0, 0.6, 0.5, 0.55).ball(gold, 0, 0.42, 0.2, 0.42, 0.22, 0.36).box(red, 0, -0.06, 0.5, 0.86, 0.2, 0.36);
    // Lông mày, mắt tròn, gương trừ tà, sừng.
    for (const s of [-1, 1]) {
      b.ball(white, 0.27 * s, 0.2, 0.47, 0.19).ball('#17131a', 0.27 * s, 0.19, 0.61, 0.1).ball(white, 0.31 * s, 0.24, 0.69, 0.03);
      b.box(white, 0.28 * s, 0.42, 0.52, 0.36, 0.09, 0.14, { rz: 0.25 * s }).ball('#2f9e44', 0.36 * s, -0.02, 0.6, 0.12, 0.08, 0.12);
      b.add(new T.ConeGeometry(0.15, 0.34, 6), gold, { x: 0.55 * s, y: 0.4, z: -0.05, rz: -0.9 * s }).ball(white, 0.63 * s, 0.14, -0.02, 0.09);
      b.box(gold, 0.2 * s, 0.75, 0.12, 0.025, 0.35, 0.025, { rz: -0.35 * s }).ball('#59c3e3', 0.27 * s, 0.94, 0.12, 0.09);
    }
    b.add(new T.CylinderGeometry(0.11, 0.11, 0.04, 12), '#e6e9ee', { y: 0.47, z: 0.53, rx: 1.1 }).add(new T.ConeGeometry(0.11, 0.42, 7), '#2f9e44', { y: 0.78, z: 0.05, rx: -0.3 });
    b.ball('#2f9e44', 0, 0.06, 0.7, 0.11, 0.08, 0.08);
    for (let k = 0; k < 14; k++) { const a = Math.PI * 0.62 + (k / 13) * Math.PI * 0.76 * 2 - Math.PI * 0.14; b.gem(k % 2 ? white : gold, { x: Math.sin(a) * 0.6, y: 0.1 - Math.abs(Math.sin(k * 5)) * 0.08, z: Math.cos(a) * 0.52, sx: 0.09, sy: 0.24, sz: 0.09 }); }
    this.head.add(b.build());
    const j = new Builder().box(red, 0, 0, 0.24, 0.76, 0.11, 0.46).box('#ff9db0', 0, 0.07, 0.26, 0.4, 0.03, 0.42);
    for (let k = 0; k < 7; k++) j.gem(white, { x: -0.33 + k * 0.11, y: -0.14, z: 0.44, sx: 0.06, sy: 0.2, sz: 0.05 });
    this.jaw = j.build();
    this.jaw.position.set(0, -0.2, 0.26);
    this.head.add(this.jaw);

    for (let k = 0; k < 6; k++) {
      const c = new Builder(), r = 0.47 - k * 0.012;
      c.add(new T.CylinderGeometry(r, r + 0.03, 0.34, 9, 1, true, -Math.PI * 0.62, Math.PI * 1.24).rotateX(Math.PI / 2).rotateZ(Math.PI), k % 2 ? gold : red);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.gem(white, { x: 0.44 * s, y: -0.24, z: -0.11 + i * 0.11, sx: 0.045, sy: 0.15, sz: 0.06 });
      for (let i = 0; i < 3; i++) c.gem(k % 2 ? red : gold, { x: (i - 1) * 0.22, y: r - Math.abs(i - 1) * 0.05, sx: 0.09, sy: 0.05, sz: 0.1 });
      const m = c.build();
      this.body.push(m);
      this.add(m);
    }
    const t = new Builder();
    for (let k = 0; k < 5; k++) t.gem(k % 2 ? gold : white, { x: (k - 2) * 0.07, y: 0.2, z: -0.1, sx: 0.07, sy: 0.32, sz: 0.07, rz: -(k - 2) * 0.25, rx: -0.5 });
    this.tail = t.build();
    this.add(this.head, this.tail);
    for (const z of [0.55, -0.75]) for (const x of [-0.17, 0.17]) {
      const l = new Builder().tube(z > 0 ? gold : red, 0, -0.35, 0, 0.13, 0.15, 0.72, 7).ball('#17131a', 0, -0.78, 0.05, 0.13, 0.09, 0.19);
      for (let i = 0; i < 6; i++) l.gem(white, { x: Math.sin(i) * 0.14, y: -0.66, z: Math.cos(i) * 0.14, sx: 0.06, sy: 0.1, sz: 0.06 });
      const m = l.build();
      m.position.set(x, 0.87, z);
      this.legs.push(m);
      this.add(m);
    }
  }

  /** energy: 0 nằm nghỉ, 1 múa hết mình. beat: số phách đã qua, để nhún đúng nhịp trống. */
  update(dt: number, beat: number, energy: number, speed: number) {
    const bounce = Math.abs(Math.sin(beat * Math.PI)), rest = 1 - Math.min(1, energy * 4);
    this.walk += dt * (3 + speed * 3);
    const hy = 1.62 - rest * 0.62 + bounce * 0.3 * energy, sway = Math.sin(beat * Math.PI * 0.5);
    this.head.position.set(sway * 0.22 * energy, hy, 1.02);
    this.head.rotation.set(-0.12 + Math.sin(beat * Math.PI) * 0.28 * energy + rest * 0.25, sway * 0.55 * energy, Math.sin(beat * Math.PI * 0.5 + 1) * 0.3 * energy);
    this.jaw.rotation.x = 0.1 + Math.max(0, Math.sin(beat * Math.PI * 2)) * 0.6 * energy;
    this.body.forEach((m, k) => {
      m.position.set(Math.sin(beat * Math.PI * 0.5 - k * 0.5) * 0.12 * energy, 1.3 - rest * 0.5 + Math.sin(beat * Math.PI - k * 0.7) * 0.08 * energy - k * 0.015, 0.62 - k * 0.31);
      m.rotation.y = Math.cos(beat * Math.PI * 0.5 - k * 0.5) * 0.12 * energy;
    });
    this.tail.position.set(0, 1.42 - rest * 0.5, -1.12);
    this.tail.rotation.z = Math.sin(beat * Math.PI * 2) * 0.5 * Math.max(0.15, energy);
    this.legs.forEach((l, i) => {
      l.scale.y = 1 - rest * 0.55;
      l.position.y = 0.87 - rest * 0.45;
      l.rotation.x = Math.sin(this.walk + (i % 2) * Math.PI + (i > 1 ? 1 : 0)) * 0.55 * Math.min(1, energy + speed * 0.3);
    });
  }
}
