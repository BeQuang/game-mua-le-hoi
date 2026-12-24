import * as T from 'three';
import { Builder } from '../core/Builder';
import { bodice, flap, headwear, quaiThao, scarf, skirt, SLIM } from './trang-phuc';

export interface Look {
  top: string;
  bottom: string;
  hat?: 'non' | 'khan' | 'man' | 'mo-qua' | 'pieu';
  hatColor?: string;
  beard?: boolean;
  /** Trang phục truyền thống, xem `src/data/trang-phuc-mau.ts`. Bỏ trống là áo trơn. */
  outfit?: 'tu-than' | 'ngu-than' | 'ao-dai' | 'ba-ba' | 'thai';
  /** Màu phụ: yếm, hoa văn, viền. */
  accent?: string;
  sash?: string;
  hair?: 'ngan' | 'dai' | 'bui';
  scarf?: 'ran';
  /** Cầm nón quai thao ở tay trái. */
  quaiThao?: boolean;
}

/** Nhân vật khối: thân gộp một mesh, tay chân và tà áo tách riêng để cử động. Mặt nhìn về +z. */
export class Person extends T.Group {
  private legs: T.Mesh[];
  private arms: T.Mesh[];
  private flaps: T.Mesh[] = [];
  private skirt?: T.Mesh;

  constructor(look: Look) {
    super();
    const b = new Builder(), skin = '#f0bd8f', slim = !!look.outfit && SLIM.has(look.outfit);
    if (look.outfit) bodice(b, look);
    else b.tube(look.top, 0, 1.05, 0, 0.2, 0.27, 0.62, 8);
    b.tube(skin, 0, 1.4, 0, 0.08, 0.1, 0.12, 6);
    b.ball(skin, 0, 1.6, 0, 0.23, 0.25, 0.23).ball(look.beard ? '#f4f4f4' : '#22181a', 0, 1.67, -0.05, 0.245, 0.22, 0.235);
    for (const x of [-0.08, 0.08]) b.box('#1a1212', x, 1.6, 0.203, 0.04, 0.06, 0.03);
    if (look.outfit) b.box('#b5483f', 0, 1.49, 0.197, 0.07, 0.022, 0.03);
    if (look.hair === 'dai') b.box('#22181a', 0, 1.4, -0.22, 0.3, 0.62, 0.09, { rx: 0.08 });
    if (look.hair === 'bui') b.ball('#22181a', 0, 1.6, -0.3, 0.13);
    if (look.beard) b.add(new T.ConeGeometry(0.1, 0.34, 5), '#f4f4f4', { y: 1.35, z: 0.2, rx: Math.PI + 0.2 });
    headwear(b, look);
    if (look.scarf) scarf(b);
    this.add(b.build());

    if (look.outfit === 'tu-than' || look.outfit === 'thai') {
      this.skirt = skirt(look);
      this.add(this.skirt);
    }
    if (look.outfit === 'tu-than' || look.outfit === 'ngu-than' || look.outfit === 'ao-dai') {
      this.flaps = [1, -1].map((side) => flap(look, side as 1 | -1));
      this.add(...this.flaps);
    }

    const legColor = this.skirt ? skin : look.bottom, wide = look.outfit === 'ao-dai' || look.outfit === 'ba-ba';
    this.legs = [-1, 1].map((side) => this.skirt
      ? this.limb(legColor, '#3b2a20', 0.09 * side, 0.76, 0.68, 0.08)
      : this.limb(legColor, '#3b2a20', 0.12 * side, 0.78, 0.7, 0.12, wide ? 0.15 : undefined));
    const shoulder = slim ? 0.225 : look.outfit ? 0.26 : 0.3, sleeve = slim ? 0.07 : 0.085, cuff = look.outfit === 'ngu-than' || look.outfit === 'ba-ba' ? 0.11 : undefined;
    this.arms = [-shoulder, shoulder].map((x) => this.limb(look.top, skin, x, 1.3, 0.55, sleeve, cuff, !!look.outfit));
    if (look.quaiThao) this.arms[1].add(quaiThao());
    this.arms[0].rotation.z = -0.15;
    this.arms[1].rotation.z = 0.15;
  }

  private limb(color: string, end: string, x: number, y: number, length: number, r: number, endRadius = r * 0.85, round = false) {
    const b = new Builder();
    b.tube(color, 0, -length / 2, 0, r, endRadius, length, 6).ball(end, 0, -length, 0.02, r * 1.15);
    if (round) b.ball(color, 0, 0, 0, r * 1.05);
    const m = b.build();
    m.position.set(x, y, 0);
    this.add(m);
    return m;
  }

  /** phase tăng theo quãng đường; amount 0 là đứng yên. */
  pose(phase: number, amount: number, airborne = false) {
    const s = Math.sin(phase) * amount;
    // Mặc váy thì bước ngắn hơn, váy phồng theo bước chân.
    const step = this.skirt ? s * 0.4 : s;
    this.legs[0].rotation.x = step;
    this.legs[1].rotation.x = -step;
    this.arms[0].rotation.x = airborne ? -2.2 : -s * 0.8;
    this.arms[1].rotation.x = airborne ? -2.2 : s * 0.8;
    if (this.skirt) this.skirt.scale.z = 1 + Math.abs(step) * 0.9;
    // Tà trước và tà sau bật ra theo chân, để chân không đâm xuyên áo.
    this.flaps.forEach((f, i) => { f.rotation.x = (i ? 1 : -1) * (this.skirt ? 0.04 + Math.abs(step) * 0.5 : Math.abs(step) * 0.75 + (airborne ? 0.25 : 0)); });
  }

  /** Ngồi ghế thấp; người gọi tự hạ thấp cả nhân vật. */
  sit(time: number, reach = 0.7) {
    this.pose(0, 0);
    for (const l of this.legs) l.rotation.x = -1.4;
    this.arms.forEach((a, i) => { a.rotation.x = -reach + Math.sin(time * 2 + i * 2) * 0.12; });
    this.flaps.forEach((f, i) => { f.rotation.x = i ? 0.2 : -1.2; });
  }
  /** Đạp xe. */
  ride(phase: number) {
    this.pose(0, 0);
    this.legs.forEach((l, i) => { l.rotation.x = -0.75 + Math.sin(phase + i * Math.PI) * 0.35; });
    for (const a of this.arms) a.rotation.x = -1.05;
    this.flaps.forEach((f, i) => { f.rotation.x = i ? 0.25 : -0.9; });
  }
  /** Đánh trống: left, right là 1 lúc vừa gõ, giảm dần về 0. */
  drum(left: number, right: number) {
    this.pose(0, 0);
    this.arms[1].rotation.x = -1.75 + left * 0.75;
    this.arms[0].rotation.x = -1.75 + right * 0.75;
  }
  /** Cúi xuống làm ruộng. */
  stoop(time: number) {
    this.pose(0, 0);
    for (const a of this.arms) a.rotation.x = -1.1 + Math.sin(time * 3) * 0.5;
  }

  dispose() { this.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); }

  wave(time: number) { this.arms[1].rotation.x = -2.6 + Math.sin(time * 5) * 0.3; }
}
