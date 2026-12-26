import * as T from 'three';
import { vanNha } from '../world/ChatLieu';
import { model, type Tints } from './models';

/** Gộp nhiều khối màu và mô hình Blender vào một mesh duy nhất để giảm số lần vẽ. */
const cache = new Map<string, T.BufferGeometry>();
const cached = (key: string, make: () => T.BufferGeometry) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
};

/** Vật liệu của mọi mesh dựng bằng `Builder`: tường vôi, mái ngói, gỗ có vân; mảnh không ghi chất liệu thì trơn. */
export const solidMaterial = vanNha(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { value: 0 });

const m4 = new T.Matrix4(), quat = new T.Quaternion(), euler = new T.Euler(), n3 = new T.Matrix3();
const pos = new T.Vector3(), scl = new T.Vector3(), color = new T.Color(), V = new T.Vector3();

export interface Placement { x?: number; y?: number; z?: number; sx?: number; sy?: number; sz?: number; rx?: number; ry?: number; rz?: number }

/** Hộp vát cạnh, để góc bắt sáng mềm thay vì sắc lẹm. Mỗi mặt giữ pháp tuyến phẳng, đỉnh vát nghiêng dần. */
function chamfer(w: number, h: number, d: number): T.BufferGeometry {
  const half = [w / 2, h / 2, d / 2], b = Math.min(0.03, Math.min(...half) * 0.35), p: number[] = [], n: number[] = [], idx: number[] = [];
  const corner: Record<string, number> = {};
  for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, at = p.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const q = [0, 0, 0], sign = [0, 0, 0], k = [0, 0, 0];
      q[ax] = s * half[ax]; q[u] = su * (half[u] - b); q[v] = sv * (half[v] - b);
      sign[ax] = s; sign[u] = su; sign[v] = sv;
      k[ax] = s;
      corner[`${ax}${sign}`] = p.length / 3;
      p.push(...q);
      n.push(...k);
    }
    idx.push(...(s > 0 ? [at, at + 1, at + 2, at, at + 2, at + 3] : [at, at + 2, at + 1, at, at + 3, at + 2]));
  }
  const tri = (a: number, c: number, e: number) => {
    const [A, C, E] = [a, c, e].map((i) => new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]));
    const flip = C.clone().sub(A).cross(E.clone().sub(A)).dot(A) < 0;
    idx.push(a, flip ? e : c, flip ? c : e);
  };
  for (let ax = 0; ax < 3; ax++) for (const su of [1, -1]) for (const sv of [1, -1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, at = (face: number, end: number) => { const s = [0, 0, 0]; s[ax] = end; s[u] = su; s[v] = sv; return corner[`${face}${s}`]; };
    tri(at(u, 1), at(u, -1), at(v, -1));
    tri(at(u, 1), at(v, -1), at(v, 1));
  }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) tri(corner[`0${[x, y, z]}`], corner[`1${[x, y, z]}`], corner[`2${[x, y, z]}`]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setIndex(idx);
  return g;
}

export class Builder {
  private chunks: { p: Float32Array; n: Float32Array; c: Float32Array; i: ArrayLike<number>; lop: number | Uint8Array }[] = [];
  private frame = new T.Matrix4();

  private place(o: Placement) {
    const sx = o.sx ?? 1;
    euler.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ');
    m4.compose(pos.set(o.x ?? 0, o.y ?? 0, o.z ?? 0), quat.setFromEuler(euler), scl.set(sx, o.sy ?? sx, o.sz ?? sx)).premultiply(this.frame);
    n3.getNormalMatrix(m4);
  }
  private push(P: ArrayLike<number>, N: ArrayLike<number>, index: ArrayLike<number>, tone: (i: number, k: number) => number, lop: number | Uint8Array = 0) {
    const p = new Float32Array(P.length), n = new Float32Array(P.length), c = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) {
      V.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m4).toArray(p, i);
      V.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(n3).normalize().toArray(n, i);
      for (let k = 0; k < 3; k++) c[i + k] = tone(i, k);
    }
    this.chunks.push({ p, n, c, i: index, lop });
  }

  add(geo: T.BufferGeometry, hex: string, o: Placement = {}): this {
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const P = geo.getAttribute('position').array;
    this.place(o);
    color.set(hex);
    const tone = [color.r, color.g, color.b];
    this.push(P, geo.getAttribute('normal').array, geo.index?.array ?? Uint32Array.from({ length: P.length / 3 }, (_, i) => i), (_, k) => tone[k]);
    return this;
  }

  /** Đặt một mô hình Blender; `tints` là màu cho từng ô, ví dụ { tuong: '#f3dca0' }. */
  model(name: string, o: Placement = {}, tints: Tints = {}): this {
    this.place(o);
    for (const part of model(name)) {
      color.set(tints[part.slot] ?? '#ffffff');
      const tone = [color.r, color.g, color.b];
      this.push(part.position, part.normal, part.index, (i, k) => part.color[i + k] * tone[k], part.lops ?? part.lop);
    }
    return this;
  }

  box(hex: string, x: number, y: number, z: number, w: number, h: number, d: number, r: Pick<Placement, 'rx' | 'ry' | 'rz'> = {}) {
    // Miếng mỏng như vạch sơn, nan gỗ thì không cần vát.
    if (Math.min(w, h, d) < 0.05) return this.add(cached('box', () => new T.BoxGeometry(1, 1, 1)), hex, { x, y, z, sx: w, sy: h, sz: d, ...r });
    return this.add(cached(`b${w}_${h}_${d}`, () => chamfer(w, h, d)), hex, { x, y, z, ...r });
  }
  /** Trụ tròn: bán kính trên, bán kính dưới, chiều cao. */
  tube(hex: string, x: number, y: number, z: number, top: number, bottom: number, h: number, sides = 7) {
    const n = Math.max(sides, Math.max(top, bottom) > 0.12 ? 16 : 8);
    return this.add(cached(`t${top}_${bottom}_${n}`, () => new T.CylinderGeometry(top, bottom, 1, n)), hex, { x, y, z, sx: 1, sy: h, sz: 1 });
  }
  ball(hex: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
    const fine = Math.max(rx, ry, rz) > 0.12;
    return this.add(cached(fine ? 'ball' : 'bead', () => (fine ? new T.SphereGeometry(1, 16, 11) : new T.SphereGeometry(1, 8, 6))), hex, { x, y, z, sx: rx, sy: ry, sz: rz });
  }
  gem(hex: string, o: Placement) {
    return this.add(cached('oct', () => new T.OctahedronGeometry(1, 0)), hex, o);
  }

  /** Vẽ một cụm trong hệ toạ độ riêng (vị trí, hướng, tỉ lệ). */
  at(x: number, y: number, z: number, ry: number, draw: (b: this) => void, s = 1): this {
    const old = this.frame;
    const local = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));
    this.frame = old.clone().multiply(local);
    draw(this);
    this.frame = old;
    return this;
  }

  build(): T.Mesh {
    const nv = this.chunks.reduce((s, c) => s + c.p.length, 0), ni = this.chunks.reduce((s, c) => s + c.i.length, 0);
    const p = new Float32Array(nv), n = new Float32Array(nv), c = new Float32Array(nv), dau = new Uint8Array((nv / 3) * 4), idx = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const k of this.chunks) {
      p.set(k.p, v);
      n.set(k.n, v);
      c.set(k.c, v);
      if (k.lop) for (let j = v / 3; j < (v + k.p.length) / 3; j++) dau[j * 4 + 2] = typeof k.lop === 'number' ? k.lop : k.lop[j - v / 3];
      for (let j = 0; j < k.i.length; j++) idx[i++] = k.i[j] + v / 3;
      v += k.p.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(n, 3));
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('aMark', new T.BufferAttribute(dau, 4));
    g.setIndex(new T.BufferAttribute(idx, 1));
    const mesh = new T.Mesh(g, solidMaterial);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
