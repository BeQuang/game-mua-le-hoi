import { tanLa } from './TanLa';
import { VAN_GLSL, soLop, vanChung } from './ChatLieu';
import * as T from 'three';
import { model, mergeParts } from '../core/models';
import type { MapData } from '../data/map-thu-nghiem';
import type { Collision } from '../shared/Collision';
import { placeAt } from '../shared/layout';
import { deckAt, groundHeight } from '../shared/terrain';

/** Gió thổi chung cho cây cỏ; `gust` là gió giật từng cơn. */
const wind = { time: { value: 0 }, reach: { value: 0 } };

/** Vật liệu cho cây: đỉnh càng cao càng đưa theo gió, lá rung nhẹ. Hai mặt lá sáng như nhau. */
function plantMaterial(bend: number) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = wind.time;
    Object.assign(s.uniforms, vanChung, { uReach: wind.reach });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vCho, vHuong;').replace('#include <color_vertex>', `#include <color_vertex>
      // Lá trong kho mô hình có màu thật rất sẫm, dưới nắng cần nâng lên cho khỏi đen.
      vColor.rgb *= mix(vec3(2.9, 3.3, 2.7), vec3(1.0), smoothstep(0.0, 0.34, max(vColor.r, max(vColor.g, vColor.b))));`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vCho = position; vHuong = normal;
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float high = max(position.y, 0.0), push = ${bend.toFixed(3)} * pow(high, 1.35);
      float wave = sin(uTime * 1.25 + root.x * 0.16 + root.z * 0.11) + 0.45 * sin(uTime * 2.7 + root.x * 0.7 + high * 0.6);
      float shake = sin(uTime * 5.5 + position.x * 7.0 + position.z * 9.0 + position.y * 6.0) * 0.014 * min(high, 1.0);
      transformed.x += push * wave + shake;
      transformed.z += push * 0.6 * cos(uTime * 1.1 + root.z * 0.2) + shake;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // Cành lá chắn giữa máy quay và người chơi thì tan dần thành chấm.
      .replace('#include <common>', `#include <common>\nuniform float uReach; varying vec3 vCho, vHuong; ${VAN_GLSL}`)
      // Đốm sáng tối của tán lá, mượn vân cỏ trong bộ ảnh chung.
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${bend < 0.1 ? `{ float xa = 1.0 - smoothstep(50.0, 130.0, length(vViewPosition)); if (xa > 0.0) { float la = texture(uVan, vec3(chieu(vCho, normalize(vHuong)) * 0.8, ${soLop('co') - 1}.0)).a; diffuseColor.rgb *= mix(1.0, 0.4 + 1.2 * la, xa); } }` : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float gap = length(vViewPosition) / max(uReach, 0.01);
        if (gap < 0.85 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > smoothstep(0.5, 0.85, gap)) discard;`);
  };
  m.customProgramCacheKey = () => `cay${bend}`;
  return m;
}
export const TREE = plantMaterial(0.011), GRASS = plantMaterial(0.16);

export interface Planted { x: number; y: number; z: number; ry: number; s: number }

/** Vẽ nhiều bản của một mô hình trong một lần vẽ. */
export function plant(name: string, spots: Planted[], opts: { grass?: boolean; shadow?: boolean; vary?: number } = {}): T.InstancedMesh {
  const goc = model(name), la = opts.grass ? null : tanLa(name, goc), g = mergeParts([...goc, ...(la ? [la] : [])].map((part) => ({ part }))), mesh = new T.InstancedMesh(g, opts.grass ? GRASS : TREE, spots.length);
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c = new T.Color();
  spots.forEach((s, i) => {
    mesh.setMatrixAt(i, m.compose(new T.Vector3(s.x, s.y, s.z), q.setFromAxisAngle(up, s.ry), new T.Vector3(s.s, s.s, s.s)));
    const v = opts.vary ?? 0;
    mesh.setColorAt(i, c.setRGB(1 + Math.sin(i * 12.9) * v, 1 + Math.sin(i * 7.3) * v * 0.6, 1 + Math.cos(i * 5.1) * v));
  });
  if (la) { const het = g.index!.count; mesh.userData.la = [het - la.index.length, het]; }
  mesh.castShadow = !!opts.shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** Số ngẫu nhiên có hạt giống, để lần nào vào làng cây cỏ cũng mọc đúng chỗ cũ. */
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

const toSegment = (x: number, z: number, [ax, az]: number[], [bx, bz]: number[]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

/** Cây, hoa, cỏ, sen và đàn bướm. */
export class ThienNhien {
  readonly group = new T.Group();
  /** Cỏ và hoa nhỏ, bớt đi khi máy yếu. */
  private small: { mesh: T.InstancedMesh; vi: Float32Array; mau: Float32Array }[] = [];
  private dam = 1;
  /** Chỗ đứng và tầm nhìn lần xếp cỏ gần nhất. */
  private moc = { x: 1e9, z: 1e9, tam: 0 };
  private butterflies: { mesh: T.Group; wings: T.Mesh[]; home: T.Vector3; seed: number }[] = [];

  constructor(private map: MapData, collision: Collision) {
    const rnd = dice(2027), h = (x: number, z: number) => groundHeight(map, x, z), g = this.group;
    // Cây trong dữ liệu map.
    const trees = new Map<string, Planted[]>();
    map.trees.forEach((t, i) => {
      const name = t.kind === 'cay' ? `cay-${(i % 3) + 1}` : t.kind === 'rom' ? 'dong-rom' : t.kind;
      trees.set(name, [...(trees.get(name) ?? []), { x: t.x, y: h(t.x, t.z) - 0.08, z: t.z, ry: i * 1.7, s: t.s }]);
    });
    for (const b of map.tet.blossoms) trees.set(b.kind, [...(trees.get(b.kind) ?? []), { x: b.x, y: h(b.x, b.z), z: b.z, ry: b.x, s: b.s * 1.12 }]);
    for (const [name, spots] of trees) g.add(plant(name, spots, { shadow: true, vary: name === 'dao' || name === 'mai' ? 0.04 : 0.1 }));

    /** Chỗ trống để trồng thêm: không đè đường, nhà, ruộng, sân bóng, nước. */
    const free = (x: number, z: number, r: number) => {
      const y = h(x, z), inside = (q: { x0: number; x1: number; z0: number; z1: number }) => x > q.x0 - 0.6 - r && x < q.x1 + 0.6 + r && z > q.z0 - 0.6 - r && z < q.z1 + 0.6 + r;
      if (y < 0.36 || inside(map.field) || inside(map.pitch) || deckAt(map, x, z) || placeAt(map, x, z) || Math.hypot(x, z) < map.plazaRadius + 0.9 + r) return false;
      for (const road of map.roads) for (let i = 1; i < road.points.length; i++) if (toSegment(x, z, road.points[i - 1], road.points[i]) < road.width / 2 + 0.25 + r) return false;
      const [px, pz] = collision.resolve(x, z, r + 0.12);
      return Math.abs(px - x) + Math.abs(pz - z) < 1e-6;
    };
    const scatter = (count: number, r: number, s0: number, s1: number, where?: (i: number) => [number, number]) => {
      const out: Planted[] = [];
      for (let i = 0, tries = 0; i < count && tries < count * 6; tries++) {
        const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (map.radius - 4), [x, z] = where ? where(tries) : [map.center.x + Math.cos(a) * d, map.center.z + Math.sin(a) * d];
        if (!free(x, z, r)) continue;
        out.push({ x, y: h(x, z) - 0.02, z, ry: rnd() * 6.283, s: s0 + rnd() * (s1 - s0) });
        i++;
      }
      return out;
    };
    const little = (name: string, spots: Planted[], vary = 0.14) => { const m = plant(name, spots, { grass: true, vary }); m.frustumCulled = false; this.small.push({ mesh: m, vi: (m.instanceMatrix.array as Float32Array).slice(), mau: (m.instanceColor!.array as Float32Array).slice() }); g.add(m); };
    for (let k = 1; k <= 3; k++) little(`co-${k}`, scatter(2600, 0, 0.7, 1.5));
    // Hoa mọc thành khóm.
    for (let k = 1; k <= 4; k++) {
      const beds = Array.from({ length: 11 }, () => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (map.radius - 8); return [map.center.x + Math.cos(a) * d, map.center.z + Math.sin(a) * d]; });
      little(`hoa-${k}`, scatter(70, 0, 0.8, 1.4, (i) => { const [x, z] = beds[i % beds.length]; return [x + (rnd() + rnd() - 1) * 2.4, z + (rnd() + rnd() - 1) * 2.4]; }), 0.05);
    }
    // Bụi cây quanh rìa đảo và chân nhà, đá nằm rải rác.
    const rim = (i: number): [number, number] => { const a = i * 2.39996, d = map.radius - 7 - rnd() * 9; return [map.center.x + Math.cos(a) * d, map.center.z + Math.sin(a) * d]; };
    const corner = (i: number): [number, number] => { const q = map.houses[i % map.houses.length], s = i % 2 ? 1 : -1, c = Math.cos(q.ry), n = Math.sin(q.ry), lx = s * (3 + rnd() * 2), lz = -3.9 - rnd() * 0.8; return [q.x + lx * c + lz * n, q.z - lx * n + lz * c]; };
    for (const k of [1, 2]) g.add(plant(`bui-${k}`, [...scatter(22, 0.45, 0.7, 1.25, rim), ...scatter(11, 0.35, 0.6, 1, corner)], { shadow: true, vary: 0.1 }));
    for (const k of [1, 2, 3]) g.add(plant(`da-${k}`, scatter(11, 0.4, 0.4, 1.1, rim), { shadow: true, vary: 0.04 }));
    // Ruộng lúa: nửa xanh, nửa chín.
    const f = map.field, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2, rice: Record<'lua-xanh' | 'lua-chin', Planted[]> = { 'lua-xanh': [], 'lua-chin': [] };
    for (let x = f.x0 + 0.6; x < f.x1 - 0.3; x += 0.5) for (let z = f.z0 + 0.6; z < f.z1 - 0.3; z += 0.5) {
      if (Math.abs(x - cx) < 0.5 || Math.abs(z - cz) < 0.5) continue;
      rice[x > cx === z > cz ? 'lua-chin' : 'lua-xanh'].push({ x: x + (rnd() - 0.5) * 0.16, y: map.groundY, z: z + (rnd() - 0.5) * 0.16, ry: rnd() * 6, s: 0.85 + rnd() * 0.35 });
    }
    for (const [name, spots] of Object.entries(rice)) g.add(plant(name, spots, { grass: true, vary: 0.08 }));
    // Sen quanh mép ao, chừa giữa ao để bắt cá.
    const p = map.pond, ring = (n: number, r0: number, r1: number, k: number): Planted[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + k + rnd() * 0.5, r = p.r * (r0 + rnd() * (r1 - r0)); return { x: p.x + Math.cos(a) * r, y: 0.215, z: p.z + Math.sin(a) * r, ry: rnd() * 6, s: 0.75 + rnd() * 0.5 }; });
    g.add(plant('la-sen', ring(9, 0.78, 0.92, 0), { grass: true, vary: 0.08 }), plant('hoa-sen', ring(11, 0.74, 0.92, 0.3), { vary: 0.03 }));

    this.flutter(rnd, free);
  }

  private flutter(rnd: () => number, free: (x: number, z: number, r: number) => boolean) {
    const shape = new T.Shape().moveTo(0, -0.02).bezierCurveTo(0.05, 0.14, 0.17, 0.14, 0.16, 0.03).bezierCurveTo(0.15, -0.01, 0.12, -0.02, 0.1, -0.02).bezierCurveTo(0.15, -0.08, 0.08, -0.15, 0, -0.04);
    const wing = new T.ShapeGeometry(shape, 5).rotateX(-Math.PI / 2);
    const skins = ['#ffd23f', '#ffffff', '#ff9a4a', '#7fc4ff'].map((color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    for (let i = 0; i < 16; i++) {
      let x = 0, z = 0;
      do { const a = rnd() * 6.283, d = 12 + rnd() * 36; x = this.map.center.x + Math.cos(a) * d; z = this.map.center.z + Math.sin(a) * d; } while (!free(x, z, 0.5));
      const mesh = new T.Group(), wings = [1, -1].map((s) => { const w = new T.Mesh(wing, skins[i % 4]); w.scale.x = s; mesh.add(w); return w; });
      this.butterflies.push({ mesh, wings, home: new T.Vector3(x, groundHeight(this.map, x, z), z), seed: rnd() * 50 });
      this.group.add(mesh);
    }
  }

  /** Ở quá xa thì cỏ hoa nhỏ hơn một điểm ảnh, khỏi vẽ. */
  xa(away: boolean) {
    for (const m of this.group.children) {
      if (!(m instanceof T.InstancedMesh)) continue;
      if (m.userData.la) m.geometry.setDrawRange(0, m.userData.la[away ? 0 : 1]);
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.visible = !away || m.geometry.boundingSphere!.radius > 2.1; // lúa, sen, đá nhỏ: xa thế này không thấy nữa
    }
    for (const { mesh } of this.small) mesh.visible = !away;
  }
  /** Giữ lại bao nhiêu phần cỏ hoa (0 đến 1), dùng khi máy yếu. */
  density(k: number) { this.dam = k; this.moc.x = 1e9; }

  /** Chỉ vẽ cỏ hoa quanh người chơi; ra rìa thì thấp dần để không thấy cỏ mọc lên đột ngột. */
  private xepCo(x0: number, z0: number, tam: number) {
    this.moc = { x: x0, z: z0, tam };
    for (const { mesh, vi, mau } of this.small) {
      const m = mesh.instanceMatrix.array, c = mesh.instanceColor!.array, het = Math.floor((vi.length / 16) * this.dam); let n = 0;
      for (let i = 0; i < het; i++) {
        const p = i * 16, d = Math.hypot(vi[p + 12] - x0, vi[p + 14] - z0); if (d > tam) continue;
        const k = Math.min(1, (tam - d) / 9), o = n * 16;
        for (let j = 0; j < 12; j++) m[o + j] = vi[p + j] * k;
        for (let j = 12; j < 16; j++) m[o + j] = vi[p + j];
        for (let j = 0; j < 3; j++) c[n * 3 + j] = mau[i * 3 + j];
        n++;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
    }
  }

  /** reach: khoảng cách từ máy quay tới người chơi. */
  update(time: number, night: number, at: T.Vector3, reach: number) {
    wind.time.value = time;
    wind.reach.value = reach;
    const tam = Math.max(34, Math.min(80, reach * 1.8));
    if (this.small[0].mesh.visible && (Math.hypot(at.x - this.moc.x, at.z - this.moc.z) > 2.5 || Math.abs(tam - this.moc.tam) > 6)) this.xepCo(at.x, at.z, tam);
    for (const b of this.butterflies) {
      b.mesh.visible = night < 0.5 && Math.abs(b.home.x - at.x) + Math.abs(b.home.z - at.z) < 45;
      if (!b.mesh.visible) continue;
      const t = time * 0.7 + b.seed, x = b.home.x + Math.sin(t) * 1.6 + Math.sin(t * 2.3) * 0.5, z = b.home.z + Math.cos(t * 0.8) * 1.6 + Math.cos(t * 1.9) * 0.5;
      b.mesh.rotation.y = Math.atan2(x - b.mesh.position.x, z - b.mesh.position.z);
      b.mesh.position.set(x, b.home.y + 0.9 + Math.sin(t * 1.7) * 0.4 + Math.sin(time * 9 + b.seed) * 0.05, z);
      const f = Math.sin(time * 16 + b.seed) * 0.9;
      b.wings[0].rotation.z = f;
      b.wings[1].rotation.z = -f;
    }
  }
}
