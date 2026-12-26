import * as T from 'three';
import { Builder } from '../core/Builder';
import { modelGeometry } from '../core/models';
import type { MapData } from '../data/map-thu-nghiem';
import type { Collision } from '../shared/Collision';
import { buildCollision, placeAt } from '../shared/layout';
import { floorHeight, groundHeight } from '../shared/terrain';
import { CAO_HANG, cachVach, nenHang, tranHang } from '../shared/hang';
import { CAO_MA, NM } from '../shared/nha-ma';
import { CAO_VU_TRU, caoTrang } from '../shared/mat-trang';
import { DaiLuc } from './DaiLuc';
import { groundMaterial, pavingTexture, plazaTexture, waterMaterial } from './MatDat';
import { matNuoc } from '../shared/lut';
import { house } from './props';
import { ThienNhien } from './ThienNhien';

/** Dựng địa hình, nước, công trình và cây từ dữ liệu map. */
export class World {
  readonly group = new T.Group();
  readonly collision: Collision;
  readonly nature: ThienNhien;
  readonly land: DaiLuc;
  private waters: T.ShaderMaterial[] = [];
  /** Nhà cửa, cây cối trong làng; cất đi khi người chơi ở rất xa. */
  private homes: T.Object3D[];

  constructor(readonly map: MapData) {
    this.collision = buildCollision(map);
    this.group.add(this.terrain());
    this.group.add(
      this.water([0.01, 2, 3.5, 4.5, 5.5, 6.5, 7.2, 8, 8.8, 9.5], 48, map.pond.x, 0.18, map.pond.z, waterMaterial('#7ac0a4', '#2f8f8c', 0.25)),
    );
    const before = this.group.children.length;
    this.buildings();
    this.nature = new ThienNhien(map, this.collision);
    this.group.add(this.nature.group);
    this.homes = this.group.children.slice(before);
    this.land = new DaiLuc(map, this.collision);
    this.group.add(this.land.group);
  }

  distant(away: boolean) { for (const o of this.homes) o.visible = !away; }

  height(x: number, z: number) { return groundHeight(this.map, x, z); }
  floor(x: number, z: number, from?: number) { return floorHeight(this.map, x, z, from); }

  /** Căn nhà người chơi đang ở trong. */
  room(p: { x: number; z: number }) { return placeAt(this.map, p.x, p.z); }
  /** Người chơi đang lặn: máy quay được ở dưới mặt nước. */
  diving = false;
  /** Đang ở trong Nhà Ma: vách nào che máy quay. */
  vachMa: ((x: number, z: number) => boolean) | null = null;
  /** Máy quay không được chui vào đây. */
  blocksView(p: T.Vector3, inside: string | undefined) {
    if (p.y > CAO_MA) return p.y < NM.y + 0.3 || p.y > NM.y + NM.cao - 0.25 || !!this.vachMa?.(p.x, p.z);
    if (p.y > CAO_HANG) return cachVach(p.x, p.z) < 0.7 || p.y < (nenHang(p.x, p.z) ?? 0) + 0.4 || p.y > tranHang(p.x, p.z) - 0.5;
    if (p.y > CAO_VU_TRU) return p.y < (caoTrang(p.x, p.z) ?? 0) + 0.4;
    if (p.y < (this.diving ? this.height(p.x, p.z) : Math.max(this.height(p.x, p.z), matNuoc(p.x, p.z))) + 0.4 || this.collision.insideBox(p) || this.underRoof(p, inside)) return true;
    const r = p.y < this.map.groundY + 4.6 ? this.room(p) : undefined;
    return !!r && r.id !== inside;
  }

  /** Phần mái chìa ra ngoài tường: máy quay lọt vào đây sẽ bị mái che kín. */
  private underRoof(p: T.Vector3, inside: string | undefined) {
    const m = this.map, up = p.y - m.groundY;
    const under = (q: { x: number; z: number; ry: number }, w: number, back: number, front: number, y0: number, y1: number) => {
      if (up < y0 || up > y1) return false;
      const c = Math.cos(q.ry), s = Math.sin(q.ry), dx = p.x - q.x, dz = p.z - q.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      return Math.abs(lx) < w && lz > -back && lz < front;
    };
    return under(m.dinh, 10.2, 6.6, 6.6, 3.2, 10) || m.houses.some((h) => h.kind !== 'ong' && under(h, 5.5, 4.6, 4.6, h.kind === 'san' ? 3.4 : 2.6, 6.4))
      || m.places.some((q) => q.id !== inside && under(q, 5.5, 4.6, 5.4, 2, 5.6));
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

  /** light: màu ánh sáng chung lên mặt nước; sky: màu trời phản chiếu. */
  update(dt: number, time: number, night: number, at: T.Vector3, camera: T.PerspectiveCamera, light: T.Color, sky: T.Color) {
    for (const m of this.waters) { m.uniforms.uTime.value = time; m.uniforms.uLight.value.copy(light); m.uniforms.uSky.value.copy(sky); }
    this.nature.update(time, night, at, camera.position.distanceTo(at));
    this.land.update(dt, time, night, at, camera, light, sky);
  }

  /** Mặt nước nhiều vòng: gần bờ chia dày để bọt sóng ôm đúng mép nước. */
  private water(radii: number[], sides: number, x: number, y: number, z: number, mat: T.ShaderMaterial) {
    const p: number[] = [], depth: number[] = [], idx: number[] = [];
    radii.forEach((r, i) => {
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2, px = Math.sin(a) * r, pz = Math.cos(a) * r;
        p.push(px, 0, pz);
        depth.push(y - this.height(x + px, z + pz));
        if (i && k) { const q = i * (sides + 1) + k; idx.push(q, q - 1, q - sides - 1, q - 1, q - sides - 2, q - sides - 1); }
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('depth', new T.Float32BufferAttribute(depth, 1));
    g.setIndex(idx);
    mat.side = T.DoubleSide;
    this.waters.push(mat);
    const mesh = new T.Mesh(g, mat);
    mesh.position.set(x, y, z);
    return mesh;
  }

  private terrain() {
    const m = this.map, size = m.radius * 2 + 24, g = new T.PlaneGeometry(size, size, 180, 180).rotateX(-Math.PI / 2).translate(m.center.x, 0, m.center.z);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, this.height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, groundMaterial(m, size));
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildings() {
    const m = this.map, y = m.groundY, put = (o: T.Object3D, s: { x: number; z: number; ry: number }) => { o.position.set(s.x, y, s.z); o.rotation.y = s.ry; this.group.add(o); };
    // Sân đình lát hình mặt trống đồng.
    const R = m.plazaRadius, sides = new T.MeshLambertMaterial({ color: '#a5663f' });
    const plaza = new T.Mesh(new T.CylinderGeometry(R, R + 0.25, 0.16, 72), [sides, new T.MeshLambertMaterial({ map: plazaTexture() }), sides]);
    plaza.position.y = y + 0.02;
    plaza.receiveShadow = true;
    this.group.add(plaza);
    // Phố lát đá, có bó vỉa hai bên.
    const paving = new T.MeshLambertMaterial({ map: pavingTexture() }), kerb = new Builder();
    for (const r of m.roads) if (r.paved) for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], l = Math.hypot(bx - ax, bz - az), g = new T.PlaneGeometry(r.width, l).rotateX(-Math.PI / 2), uv = g.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * r.width) / 3, (uv.getY(k) * l) / 3);
      const s = new T.Mesh(g, paving);
      s.position.set((ax + bx) / 2, y + 0.06, (az + bz) / 2);
      s.rotation.y = Math.atan2(bx - ax, bz - az);
      s.receiveShadow = true;
      this.group.add(s);
      kerb.at(s.position.x, y, s.position.z, s.rotation.y, () => { for (const e of [-1, 1]) for (let d = -l / 2 + 0.5; d < l / 2; d += 1) kerb.box(Math.round(d) % 2 ? '#c9c0ae' : '#bdb3a0', (e * r.width) / 2, 0.02, d, 0.2, 0.12, 0.97); });
    }
    this.group.add(kerb.build());
    // Mỗi căn nhà một mesh, để căn nào khuất thì khỏi vẽ.
    for (const h of m.houses) { const b = new Builder(); house(b, h); put(b.build(), h); }
    const dinh = new T.Mesh(modelGeometry('dinh'), kerb.build().material);
    dinh.castShadow = dinh.receiveShadow = true;
    put(dinh, m.dinh);
  }
}
