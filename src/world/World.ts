import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Collision } from '../shared/Collision';
import { buildCollision, placeAt } from '../shared/layout';
import { floorHeight, groundHeight } from '../shared/terrain';
import type { MapData } from '../data/map-thu-nghiem';
import { dinhLang, house, tree } from './props';
import { nhaOng, nhaSan } from './nha';

/** Dựng địa hình, nước, công trình và cây từ dữ liệu map. */
export class World {
  readonly group = new T.Group();
  readonly collision: Collision;
  private sea: T.Mesh;

  constructor(readonly map: MapData) {
    this.collision = buildCollision(map);
    this.group.add(this.terrain());
    // Biển là hình vành khăn để không lộ dưới đáy ao.
    this.sea = this.water(new T.RingGeometry(map.radius - 11, 260, 72, 24), '#2a9bb5', map.center.x, map.seaY, map.center.z);
    this.group.add(this.sea, this.water(new T.CircleGeometry(map.pond.r + 1.5, 26), '#3f9c9a', map.pond.x, 0.18, map.pond.z));
    this.buildings();
  }

  height(x: number, z: number) { return groundHeight(this.map, x, z); }
  floor(x: number, z: number) { return floorHeight(this.map, x, z); }

  /** Căn nhà người chơi đang ở trong. */
  room(p: { x: number; z: number }) { return placeAt(this.map, p.x, p.z); }
  /** Máy quay không được chui vào đây. */
  blocksView(p: T.Vector3, inside: string | undefined) {
    if (p.y < this.height(p.x, p.z) + 0.4 || this.collision.insideBox(p)) return true;
    const r = p.y < this.map.groundY + 4.6 ? this.room(p) : undefined;
    return !!r && r.id !== inside;
  }

  /** Khung dây để xem vùng va chạm (F3). */
  debugLines(): T.Group {
    const g = new T.Group(), mat = new T.LineBasicMaterial({ color: '#ff00aa' });
    const add = (geo: T.BufferGeometry, x: number, y: number, z: number) => {
      const l = new T.LineSegments(new T.EdgesGeometry(geo), mat);
      l.position.set(x, y, z);
      g.add(l);
    };
    for (const b of this.collision.boxes) add(new T.BoxGeometry(b.x1 - b.x0, 4, b.z1 - b.z0), (b.x0 + b.x1) / 2, 2.6, (b.z0 + b.z1) / 2);
    for (const c of this.collision.circles) add(new T.CylinderGeometry(c.r, c.r, 3, 10), c.x, this.height(c.x, c.z) + 1.5, c.z);
    return g;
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
    const g = new T.PlaneGeometry(size, size, 108, 108).rotateX(-Math.PI / 2).translate(this.map.center.x, 0, this.map.center.z).toNonIndexed();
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
    for (const r of m.roads) for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], l = Math.hypot(bx - ax, bz - az);
      b.box(r.paved ? '#b7ad9c' : '#c9ae7e', (ax + bx) / 2, y + (r.paved ? 0.015 : 0), (az + bz) / 2, r.width, 0.1, l + (r.paved ? 0 : r.width * 0.5), { ry: Math.atan2(bx - ax, bz - az) });
    }
    for (const h of m.houses) b.at(h.x, y, h.z, h.ry, () => (h.kind === 'ong' ? nhaOng(b, h.wall, h.floors ?? 2) : h.kind === 'san' ? nhaSan(b, h.wall) : house(b, h.wall)));
    b.at(m.dinh.x, y, m.dinh.z, m.dinh.ry, () => dinhLang(b));
    m.trees.forEach((t, i) => b.at(t.x, this.height(t.x, t.z) - 0.1, t.z, i, () => tree(b, t.kind, i), t.s));
    this.group.add(b.build());
  }
}
