import * as T from 'three';
import { Builder } from '../core/Builder';
import { Collision } from '../systems/Collision';
import type { MapData } from '../data/map-thu-nghiem';
import { TREE_RADIUS, dinhLang, house, tree } from './props';

const smooth = T.MathUtils.smoothstep;
const lerp = T.MathUtils.lerp;

/** Dựng địa hình, nước, công trình và cây từ dữ liệu map. */
export class World {
  readonly group = new T.Group();
  readonly collision = new Collision();
  private sea: T.Mesh;

  constructor(readonly map: MapData) {
    this.group.add(this.terrain());
    // Biển là hình vành khăn để không lộ dưới đáy ao.
    this.sea = this.water(new T.RingGeometry(map.radius - 11, 260, 72, 24), '#2a9bb5', 0, map.seaY, 0);
    this.group.add(this.sea, this.water(new T.CircleGeometry(map.pond.r + 1.5, 26), '#3f9c9a', map.pond.x, 0.18, map.pond.z));
    this.buildings();
  }

  /** Độ cao mặt đất tự nhiên. */
  height(x: number, z: number): number {
    const m = this.map;
    let y = m.groundY;
    for (const h of m.hills) y += h.h * Math.exp(-(((x - h.x) ** 2 + (z - h.z) ** 2) / h.w ** 2));
    const edge = m.radius + Math.sin(Math.atan2(z, x) * 5) * 2;
    y = lerp(y, -4, smooth(Math.hypot(x, z), edge - 9, edge + 5));
    return lerp(-0.9, y, smooth(Math.hypot(x - m.pond.x, z - m.pond.z), m.pond.r * 0.55, m.pond.r + 1));
  }

  /** Mặt đứng được: thêm phần nền sân đình. */
  floor(x: number, z: number): number {
    const y = this.height(x, z);
    return Math.hypot(x, z) < this.map.plazaRadius ? Math.max(y, this.map.groundY + 0.1) : y;
  }

  update(time: number) {
    const p = this.sea.geometry.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 0.08 + time) * 0.15 + Math.cos(p.getZ(i) * 0.1 + time * 0.8) * 0.15);
    p.needsUpdate = true;
  }

  private water(geo: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const mesh = new T.Mesh(geo.rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ color, transparent: true, opacity: 0.8, shininess: 80, flatShading: true }));
    mesh.position.set(x, y, z);
    return mesh;
  }

  private terrain() {
    const size = this.map.radius * 2 + 24;
    const g = new T.PlaneGeometry(size, size, 90, 90).rotateX(-Math.PI / 2).toNonIndexed();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, this.height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const grass = ['#7fb54a', '#8cc152', '#73a942'].map((c) => new T.Color(c));
    const sand = new T.Color('#ecd9a0'), mud = new T.Color('#8a7a4d'), colors: number[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      const nearPond = Math.hypot(p.getX(i) - this.map.pond.x, p.getZ(i) - this.map.pond.z) < this.map.pond.r + 3;
      const c = y < 0.3 ? (nearPond ? mud : sand) : grass[Math.floor((i * 7) / 3) % 3];
      for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildings() {
    const m = this.map, b = new Builder(), y = m.groundY;
    b.tube('#d9c5a0', 0, y + 0.02, 0, m.plazaRadius, m.plazaRadius + 0.3, 0.16, 26);
    // Đường đất nối sân đình với cửa từng nhà.
    const doors = [...m.houses.map((h) => [h.x + Math.sin(h.ry) * 4.5, h.z + Math.cos(h.ry) * 4.5]), [m.dinh.x, m.dinh.z + 6], [m.spawn.x, m.spawn.z + 4]];
    for (const [x, z] of doors) b.box('#c9ae7e', x / 2, y, z / 2, 2.4, 0.1, Math.hypot(x, z), { ry: Math.atan2(x, z) });
    for (const h of m.houses) {
      b.at(h.x, y, h.z, h.ry, () => house(b, h.wall));
      this.collision.addBox(h.x, h.z, 8.6, 6.8, h.ry, y + 5.5);
    }
    b.at(m.dinh.x, y, m.dinh.z, m.dinh.ry, () => dinhLang(b));
    this.collision.addBox(m.dinh.x, m.dinh.z, 16, 9.4, m.dinh.ry, y + 8);
    m.trees.forEach((t, i) => {
      b.at(t.x, this.height(t.x, t.z) - 0.1, t.z, i, () => tree(b, t.kind, i), t.s);
      this.collision.addCircle(t.x, t.z, TREE_RADIUS[t.kind] * t.s);
    });
    this.group.add(b.build());
  }
}
