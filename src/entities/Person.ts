import * as T from 'three';
import { Builder } from '../core/Builder';

export interface Look { top: string; bottom: string; hat?: 'non' | 'khan'; hatColor?: string; beard?: boolean; aoDai?: boolean }

/** Nhân vật khối: thân gộp một mesh, tay chân tách riêng để cử động. Mặt nhìn về +z. */
export class Person extends T.Group {
  private legs: T.Mesh[];
  private arms: T.Mesh[];

  constructor(look: Look) {
    super();
    const b = new Builder(), skin = '#f0bd8f';
    b.tube(look.top, 0, 1.05, 0, 0.2, 0.27, 0.62, 8).tube(skin, 0, 1.4, 0, 0.08, 0.1, 0.12, 6);
    b.ball(skin, 0, 1.6, 0, 0.23, 0.25, 0.23).ball(look.beard ? '#f4f4f4' : '#22181a', 0, 1.67, -0.05, 0.245, 0.22, 0.235);
    for (const x of [-0.08, 0.08]) b.box('#1a1212', x, 1.6, 0.215, 0.04, 0.06, 0.03);
    if (look.beard) b.add(new T.ConeGeometry(0.1, 0.34, 5), '#f4f4f4', { y: 1.35, z: 0.2, rx: Math.PI + 0.2 });
    if (look.aoDai) for (const s of [-1, 1]) b.box(look.top, 0, 0.55, 0.16 * s, 0.4, 0.75, 0.05, { rx: -0.1 * s });
    if (look.hat === 'non') b.add(new T.ConeGeometry(0.52, 0.4, 12), look.hatColor ?? '#f1dc9f', { y: 1.86 });
    if (look.hat === 'khan') b.add(new T.TorusGeometry(0.25, 0.06, 5, 12), look.hatColor ?? '#1b1b2f', { y: 1.74, rx: Math.PI / 2, sz: 2 });
    this.add(b.build());
    this.legs = [-0.12, 0.12].map((x) => this.limb(look.bottom, '#3b2a20', x, 0.78, 0.7, 0.12));
    this.arms = [-0.3, 0.3].map((x) => this.limb(look.top, skin, x, 1.3, 0.55, 0.085));
    this.arms[0].rotation.z = -0.15;
    this.arms[1].rotation.z = 0.15;
  }

  private limb(color: string, end: string, x: number, y: number, length: number, r: number) {
    const b = new Builder();
    b.tube(color, 0, -length / 2, 0, r, r * 0.85, length, 6).ball(end, 0, -length, 0.02, r * 1.15);
    const m = b.build();
    m.position.set(x, y, 0);
    this.add(m);
    return m;
  }

  /** phase tăng theo quãng đường; amount 0 là đứng yên. */
  pose(phase: number, amount: number, airborne = false) {
    const s = Math.sin(phase) * amount;
    this.legs[0].rotation.x = s;
    this.legs[1].rotation.x = -s;
    this.arms[0].rotation.x = airborne ? -2.2 : -s * 0.8;
    this.arms[1].rotation.x = airborne ? -2.2 : s * 0.8;
  }

  wave(time: number) { this.arms[1].rotation.x = -2.6 + Math.sin(time * 5) * 0.3; }
}
