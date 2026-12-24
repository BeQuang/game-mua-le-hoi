import * as T from 'three';
import { Builder } from '../core/Builder';

/** Con lân hai người múa. Các khúc dựng trong Blender (le_hoi.py), đầu nhìn về +z, gốc toạ độ ở mặt đất giữa hai người. */
export class Lion extends T.Group {
  private head = new T.Group();
  private jaw: T.Mesh;
  private body: T.Mesh[] = [];
  private tail: T.Mesh;
  private legs: T.Mesh[] = [];
  private walk = 0;

  constructor() {
    super();
    this.jaw = new Builder().model('lan-ham').build();
    this.jaw.position.set(0, -0.2, 0.26);
    this.head.add(new Builder().model('lan-dau').build(), this.jaw);
    for (let k = 0; k < 6; k++) this.body.push(new Builder().model(k % 2 ? 'lan-than-2' : 'lan-than-1').build());
    this.tail = new Builder().model('lan-duoi').build();
    this.add(this.head, this.tail, ...this.body);
    for (const z of [0.55, -0.75]) for (const x of [-0.17, 0.17]) {
      const m = new Builder().model(z > 0 ? 'lan-chan-1' : 'lan-chan-2').build();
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
