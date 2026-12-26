import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Collision } from '../shared/Collision';
import { plant } from './ThienNhien';
import type { MapData, Spot } from '../data/map-thu-nghiem';

/** Trang trí và đồ dùng mùa Tết: cây nêu, đào mai, đèn lồng, bếp, bàn gói bánh, sạp vải. */
export class TetDecor {
  readonly group = new T.Group();
  /** Vật liệu đèn lồng, sáng lên khi trời tối. */
  private glow = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ff5a1f', emissiveIntensity: 0.05, side: T.DoubleSide });
  private lanterns: T.Mesh;
  private leaves = new Map<string, T.Mesh>();
  private cakes: T.Mesh;

  constructor(map: MapData, height: (x: number, z: number) => number, collision: Collision) {
    const b = new Builder(), lights = new Builder(), t = map.tet, y = map.groundY + 0.1;
    const put = (s: Spot, ry: number, draw: () => void, r?: number) => {
      b.at(s.x, height(s.x, s.z) + (Math.hypot(s.x, s.z) < map.plazaRadius ? 0.1 : 0), s.z, ry, draw);
      if (r) collision.addCircle(s.x, s.z, r);
    };
    put(t.pot, 0, () => b.model('bep-nau'), 1.15);
    put(t.table, 0.6, () => b.model('ban-goi'), 1.3);
    put(t.wood, 0.4, () => b.model('dong-cui'), 1);
    put(t.jar, 0, () => b.model('chum-nuoc'), 0.75);
    put(t.stall, t.stall.ry, () => b.model('sap-vai'), 1.2);
    put(t.pole, 0, () => { b.model('cay-neu'); lantern(lights, 1.15, 5.9, 0, 0.8); }, 0.3);
    for (const s of t.blossoms) collision.addCircle(s.x, s.z, 0.4 * s.s);

    // Cột tre và dây đèn lồng quanh sân đình.
    const R = map.plazaRadius + 0.4, posts = 10;
    const post = (k: number) => { const a = ((k + 0.5) / posts) * Math.PI * 2; return new T.Vector3(Math.sin(a) * R, y + 3.5, Math.cos(a) * R); };
    for (let k = 0; k < posts; k++) {
      const p = post(k), q = post(k + 1);
      b.tube('#9aa552', p.x, y + 1.7, p.z, 0.06, 0.08, 3.6, 6);
      collision.addCircle(p.x, p.z, 0.12);
      // Chừa lối vào phía nam và phía bắc.
      if (k === posts - 1 || k === posts / 2 - 1) continue;
      let last = p;
      for (let i = 1; i <= 6; i++) {
        const f = i / 6, c = p.clone().lerp(q, f);
        c.y -= Math.sin(f * Math.PI) * 0.55;
        rope(b, last, c);
        if (i === 2 || i === 4) lantern(lights, c.x, c.y - 0.05, c.z, 0.75);
        last = c;
      }
    }
    // Đèn lồng và câu đối trước đình.
    b.at(map.dinh.x, map.groundY, map.dinh.z, map.dinh.ry, () => {
      for (const x of [-1.6, 1.6]) {
        b.box('#d3222a', x, 2.5, 3.76, 0.5, 2.5, 0.05);
        for (let k = 0; k < 6; k++) b.box('#ffd23f', x, 3.45 - k * 0.38, 3.8, 0.24, 0.2, 0.02);
      }
    });
    lights.at(map.dinh.x, map.groundY, map.dinh.z, map.dinh.ry, () => { for (const x of [-5.1, -2.8, 2.8, 5.1]) lantern(lights, x, 3.6, 3.7, 1.1); });

    this.lanterns = lights.build();
    this.lanterns.material = this.glow;
    this.lanterns.castShadow = false;

    t.leaves.forEach(([x, z], i) => {
      const m = plant('la-dong', [{ x, y: height(x, z), z, ry: i, s: 1.25 }], { shadow: true });
      this.leaves.set(`la-${i}`, m);
      this.group.add(m);
    });

    const cb = new Builder();
    for (let k = 0; k < 3; k++) cb.model('banh-chung', { x: (k - 1) * 0.55, y: 1.02, ry: k * 0.2 });
    this.cakes = cb.build();
    this.cakes.position.set(t.table.x, y, t.table.z);
    this.cakes.rotation.y = 0.6;
    this.group.add(b.build(), this.lanterns, this.cakes);
  }

  /** Ẩn hiện đồ vật theo tiến độ. */
  sync(picked: string[], cakes: boolean) {
    for (const [id, m] of this.leaves) m.visible = !picked.includes(id);
    this.cakes.visible = cakes;
  }

  /** night: 0 là ban ngày, 1 là đêm. */
  update(time: number, night: number) {
    this.glow.emissiveIntensity = 0.05 + night * (0.62 + Math.sin(time * 2.3) * 0.05);
  }
}

function rope(b: Builder, p: T.Vector3, q: T.Vector3) {
  const d = q.clone().sub(p), flat = Math.hypot(d.x, d.z);
  b.box('#6b5a3a', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, 0.03, 0.03, d.length(), { ry: Math.atan2(d.x, d.z), rx: -Math.atan2(d.y, flat) });
}

function lantern(b: Builder, x: number, y: number, z: number, s: number) { b.model('long-den', { x, y, z, sx: s }); }
