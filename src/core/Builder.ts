import * as T from 'three';

/** Gộp nhiều khối màu vào một mesh duy nhất để giảm số lần vẽ. */
const cache = new Map<string, T.BufferGeometry>();
const cached = (key: string, make: () => T.BufferGeometry) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
};

export const solidMaterial = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

const m4 = new T.Matrix4(), quat = new T.Quaternion(), euler = new T.Euler();
const pos = new T.Vector3(), scl = new T.Vector3(), color = new T.Color();
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), E = new T.Vector3();

export interface Placement { x?: number; y?: number; z?: number; sx?: number; sy?: number; sz?: number; rx?: number; ry?: number; rz?: number }

export class Builder {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private frame = new T.Matrix4();

  add(geo: T.BufferGeometry, hex: string, o: Placement = {}): this {
    const sx = o.sx ?? 1;
    euler.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ');
    m4.compose(pos.set(o.x ?? 0, o.y ?? 0, o.z ?? 0), quat.setFromEuler(euler), scl.set(sx, o.sy ?? sx, o.sz ?? sx)).premultiply(this.frame);
    const P = geo.getAttribute('position'), I = geo.index, count = I ? I.count : P.count;
    color.set(hex);
    for (let i = 0; i < count; i += 3) {
      [A, B, C].forEach((v, j) => v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(m4));
      N.subVectors(B, A).cross(E.subVectors(C, A)).normalize();
      for (const v of [A, B, C]) {
        this.p.push(v.x, v.y, v.z);
        this.n.push(N.x, N.y, N.z);
        this.c.push(color.r, color.g, color.b);
      }
    }
    return this;
  }

  box(hex: string, x: number, y: number, z: number, w: number, h: number, d: number, r: Pick<Placement, 'rx' | 'ry' | 'rz'> = {}) {
    return this.add(cached('box', () => new T.BoxGeometry(1, 1, 1)), hex, { x, y, z, sx: w, sy: h, sz: d, ...r });
  }
  /** Trụ tròn: bán kính trên, bán kính dưới, chiều cao. */
  tube(hex: string, x: number, y: number, z: number, top: number, bottom: number, h: number, sides = 7) {
    return this.add(cached(`t${top}_${bottom}_${sides}`, () => new T.CylinderGeometry(top, bottom, 1, sides)), hex, { x, y, z, sx: 1, sy: h, sz: 1 });
  }
  ball(hex: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
    return this.add(cached('ico', () => new T.IcosahedronGeometry(1, 1)), hex, { x, y, z, sx: rx, sy: ry, sz: rz });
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
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const mesh = new T.Mesh(g, solidMaterial);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Mái ngói bốn mặt; `up` là độ cong vểnh của bốn góc. */
export function roofGeometry(w: number, d: number, h: number, ridge: number, up = 0): T.BufferGeometry {
  const x = w / 2, z = d / 2, r = ridge / 2;
  const a = [-x, up, z], m = [0, 0, z], b = [x, up, z], c = [x, up, -z], n = [0, 0, -z], e = [-x, up, -z];
  const p = [x, 0, 0], q = [-x, 0, 0], L = [-r, h, 0], R = [r, h, 0];
  const tris = [a, m, L, m, R, L, m, b, R, b, p, R, p, c, R, c, n, R, n, L, R, n, e, L, e, q, L, q, a, L];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(), 3));
  return g;
}
