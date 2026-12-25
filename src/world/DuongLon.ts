import * as T from 'three';
import { CROSS, ROAD, RUNWAY, RUNWAY2, SEA, type RoadKind } from '../data/the-gioi';
import type { Collision } from '../shared/Collision';
import { vanDuong } from './ChatLieu';
import { bigHeight, field, inVillage, ROAD_LIFT, type Road } from '../shared/dia-hinh';

const TONE: Record<RoadKind, string> = { 'dai-lo': '#4d4f57', pho: '#53555c', 'cao-toc': '#575960', dat: '#b98f5c', gach: '#b5a488' };
const WALK = '#c9c1b0', KERB = '#e4ddcb', PAINT = '#f4efdf', SUN = '#f2c23a', CONCRETE = '#cfc6b3', RAIL = '#f1ece0';

/** Gom tứ giác màu thành một hình. */
export class Quads {
  private p: number[] = [];
  private c: number[] = [];
  private tone = new T.Color();
  /** Bốn góc theo vòng: a b c d. */
  add(hex: string, ...q: [number, number, number][]) { this.tone.set(hex); for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i]); this.c.push(this.tone.r, this.tone.g, this.tone.b); } }
  box(hex: string, x: number, y0: number, y1: number, z: number, w: number, d: number, tx = 1, tz = 0) {
    const at = (u: number, v: number, y: number): [number, number, number] => [x + tx * u * w - tz * v * d, y, z + tz * u * w + tx * v * d];
    for (const [a, b] of [[[-0.5, -0.5], [0.5, -0.5]], [[0.5, -0.5], [0.5, 0.5]], [[0.5, 0.5], [-0.5, 0.5]], [[-0.5, 0.5], [-0.5, -0.5]]]) this.add(hex, at(a[0], a[1], y0), at(b[0], b[1], y0), at(b[0], b[1], y1), at(a[0], a[1], y1));
    this.add(hex, at(-0.5, -0.5, y1), at(0.5, -0.5, y1), at(0.5, 0.5, y1), at(-0.5, 0.5, y1));
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    return m;
  }
  get empty() { return !this.p.length; }
}

const flat = (k: number) => new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, specular: '#000000', shininess: 38, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
const ground = vanDuong(flat(1), 'nhua-duong'), paint = flat(3);
/** Trời mưa thì mặt đường sẫm và bóng lên. */
export function wetRoads(k: number) { for (const m of [ground, paint]) { m.color.setScalar(1 - 0.4 * k); m.specular.set('#aebccc').multiplyScalar(k * 0.9); } }

/** Mặt đường, vỉa hè, vạch sơn, cầu, đường băng. Mỗi con đường một mesh để khuất thì khỏi vẽ. */
export function buildRoads(collision: Collision): T.Group {
  const group = new T.Group(), { roads } = field();
  const solid = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Mỗi ngã rẽ: đường nào đi vào, để cắt vỉa hè và vạch sơn đúng chỗ.
  const ends = new Map<string, Road[]>();
  for (const r of roads) for (const n of [r.a, r.b]) ends.set(n, [...(ends.get(n) ?? []), r]);
  const cut = (r: Road, n: string) => { const o = ends.get(n)!.filter((q) => q !== r); return o.length > 1 || o.some((q) => q.kind !== r.kind) ? Math.max(...o.map((q) => q.w / 2)) : 0; };
  /** Đường đất gặp đường nhựa thì dừng ở mép nhựa, không phủ lên trên. */
  const nhuong = (r: Road, n: string) => (r.kind === 'dat' ? Math.max(0, ...ends.get(n)!.filter((q) => q.kind !== 'dat').map((q) => q.w / 2 - 0.4)) : 0);
  const L = ROAD_LIFT, nhua = roads.filter((q) => q.kind !== 'dat');

  for (const r of roads) {
    const s = r.line, n = s.length, spec = ROAD[r.kind], half = r.w / 2, base = new Quads(), marks = new Quads(), bridge = new Quads(), from = cut(r, r.a), to = r.length - cut(r, r.b), gap = r.length / (n - 1), dau = nhuong(r, r.a), cuoi = r.length - nhuong(r, r.b);
    /** Điểm cách đầu đường d mét, lệch sang phải o mét. */
    const at = (d: number, o: number, up = L): [number, number, number] => {
      const u = Math.max(0, Math.min(n - 1.001, d / gap)), i = Math.floor(u), t = u - i, a = s[i], b = s[i + 1], tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, l = Math.hypot(tx, tz) || 1;
      return [a.x + (b.x - a.x) * t - (tz / l) * o, a.y + (b.y - a.y) * t + up, a.z + (b.z - a.z) * t + (tx / l) * o];
    };
    // Đoạn đường đất nằm gọn trên mặt nhựa thì bỏ, khỏi vẽ đè.
    const de = r.kind === 'dat' ? s.map((a) => nhua.some((q) => q.line.some((b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < (q.w / 2 - 2) ** 2))) : null;
    const strip = (q: Quads, hex: string, d0: number, d1: number, o0: number, o1: number, up = L) => { if (d1 > d0 + 0.05) q.add(hex, at(d0, o0, up), at(d0, o1, up), at(d1, o1, up), at(d1, o0, up)); };
    for (let i = 0; i < n - 1; i++) {
      const d0 = i * gap, d1 = d0 + gap, w0 = Math.max(d0, from), w1 = Math.min(d1, to), over = s[i].bridge || s[i + 1].bridge, home = inVillage(s[i].x, s[i].z) && r.a.startsWith('lang');
      if (!de?.[i] || !de[i + 1]) strip(base, over && home ? '#a48a68' : TONE[r.kind], Math.max(d0, dau), Math.min(d1, cuoi), -half, half, r.kind === 'dat' ? L - 0.045 : L);
      if (spec.walk && !over) for (const e of [-1, 1]) { strip(base, WALK, w0, w1, e * (half + 0.25), e * (half + spec.walk)); strip(base, KERB, w0, w1, e * half, e * (half + 0.25)); }
      if (!over) continue;
      // Cầu: sườn, gầm, lan can, trụ.
      for (const e of [-1, 1]) {
        const o = e * (half + 0.12);
        bridge.add(CONCRETE, at(d0, o, L), at(d1, o, L), at(d1, o, -0.65), at(d0, o, -0.65));
        bridge.add(RAIL, at(d0, o, 0.98), at(d1, o, 0.98), at(d1, o, 0.82), at(d0, o, 0.82));
        bridge.add(RAIL, at(d0, o, 0.62), at(d1, o, 0.62), at(d1, o, 0.52), at(d0, o, 0.52));
        const [x, y, z] = at(d0, o, 0);
        bridge.box(e > 0 ? '#d9584a' : '#d9584a', x, y, y + 1.08, z, 0.16, 0.16, s[i].tx, s[i].tz);
        const [mx, my, mz] = at((d0 + d1) / 2, o, 0);
        collision.addBox(mx, mz, gap + 0.1, 0.24, -Math.atan2(s[i].tz, s[i].tx), my + 1.1, true, my - 0.8);
      }
      bridge.add('#a89f8d', at(d0, -half, -0.65), at(d1, -half, -0.65), at(d1, half, -0.65), at(d0, half, -0.65));
      if (i % 5 === 2) { const [x, y, z] = at(d0, 0, -0.65), low = Math.min(bigHeight(x, z), SEA) - 1; if (y - low > 1.6) for (const e of [-1, 1]) { const [px, , pz] = at(d0, e * (half - 1.1), 0); bridge.box(CONCRETE, px, low, y, pz, 0.8, 0.8, s[i].tx, s[i].tz); } }
    }
    // Vạch sơn.
    if (r.kind !== 'dat' && r.kind !== 'gach') {
      const up = L + 0.015, wide = r.kind === 'dai-lo', city = spec.walk > 0, d0 = from + (from ? 3.4 : 0), d1 = to - (to < r.length ? 3.4 : 0);
      for (let i = 0; i < n - 1; i++) {
        const a = Math.max(d0, i * gap), b = Math.min(d1, (i + 1) * gap);
        if (wide) for (const e of [-0.14, 0.14]) strip(marks, SUN, a, b, e - 0.07, e + 0.07, up);
        if (!city) for (const e of [-1, 1]) strip(marks, PAINT, a, b, e * (half - 0.35) - 0.06, e * (half - 0.35) + 0.06, up);
      }
      if (!wide) for (let d = d0 + 1.5; d < d1 - 2; d += 7) strip(marks, city ? PAINT : SUN, d, d + 3, -0.08, 0.08, up);
      if (wide) for (let d = d0 + 1.5; d < d1 - 2; d += 7) for (const e of [-3, 3]) strip(marks, PAINT, d, d + 3, e - 0.07, e + 0.07, up);
      // Vạch qua đường ở ngã tư phố.
      if (city) for (const [d, ok] of [[from + 0.5, from > 0], [to - 2.7, to < r.length]] as const) if (ok) for (let o = -half + 0.5; o < half - 0.4; o += 1) strip(marks, PAINT, d, d + 2.2, o, o + 0.5, up);
    } else if (r.kind === 'dat') for (let i = 0; i < n - 1; i++) for (const e of [-1, 1]) if (!de![i] && !de![i + 1]) strip(base, '#a57d4d', Math.max(i * gap, dau), Math.min((i + 1) * gap, cuoi), e * 0.85 - 0.28, e * 0.85 + 0.28, L - 0.03);
    group.add(base.mesh(ground));
    if (!marks.empty) group.add(marks.mesh(paint));
    if (!bridge.empty) { const m = bridge.mesh(solid); m.castShadow = true; group.add(m); }
  }

  // Tấm vá tròn ở ngã rẽ để che chỗ các dải đường chồng lên nhau.
  const patch = new Quads();
  for (const [id, list] of ends) {
    const [x, z] = CROSS[id], big = list.reduce((a, b) => (b.w > a.w ? b : a)), y = (big.a === id ? big.line[0] : big.line[big.line.length - 1]).y + L + 0.006, rad = big.w / 2, tone = TONE[list.some((q) => q.kind === 'gach') ? 'gach' : big.kind];
    for (let k = 0; k < 16; k += 2) { const p = (q: number): [number, number, number] => [x + Math.sin((q / 16) * 6.2832) * rad, y, z + Math.cos((q / 16) * 6.2832) * rad]; patch.add(tone, [x, y, z], p(k), p(k + 1), p(k + 2)); }
  }
  group.add(patch.mesh(vanDuong(flat(2), 'nhua-duong')));

  // Đường băng.
  const run = new Quads(), lines = new Quads(), { x0, x1, z, w } = RUNWAY, slab = (q: Quads, hex: string, a: number, b: number, c: number, d: number, up: number) => q.add(hex, [a, 2.6 + up, c], [b, 2.6 + up, c], [b, 2.6 + up, d], [a, 2.6 + up, d]);
  slab(run, '#4a4c54', x0 - 4, x1 + 4, z - w / 2, z + w / 2, L);
  slab(run, '#5a5c63', 366, 452, -258, -233, L);
  slab(run, '#5a5c63', 372, 386, -260, -258, L);
  slab(run, '#5a5c63', 436, 450, -260, -258, L);
  for (let x = x0 + 14; x < x1 - 14; x += 10) slab(lines, PAINT, x, x + 5, z - 0.22, z + 0.22, L + 0.015);
  for (const e of [x0, x1 - 7]) for (let k = -6; k < 6.5; k += 1.7) slab(lines, PAINT, e, e + 7, z + k - 0.45, z + k + 0.45, L + 0.015);
  for (const e of [-1, 1]) slab(lines, PAINT, x0, x1, z + e * (w / 2 - 0.6) - 0.1, z + e * (w / 2 - 0.6) + 0.1, L + 0.015);
  // Đường băng thứ hai và đường lăn nối hai đường băng với sân đỗ.
  { const r = RUNWAY2; slab(run, '#4a4c54', r.x0 - 4, r.x1 + 4, r.z - r.w / 2, r.z + r.w / 2, L); for (let x = r.x0 + 14; x < r.x1 - 14; x += 10) slab(lines, PAINT, x, x + 5, r.z - 0.22, r.z + 0.22, L + 0.015); for (const e of [r.x0, r.x1 - 7]) for (let k = -6; k < 6.5; k += 1.7) slab(lines, PAINT, e, e + 7, r.z + k - 0.45, r.z + k + 0.45, L + 0.015); for (const e of [-1, 1]) slab(lines, PAINT, r.x0, r.x1, r.z + e * (r.w / 2 - 0.6) - 0.1, r.z + e * (r.w / 2 - 0.6) + 0.1, L + 0.015); }
  for (const x of [472, 566, 660]) { slab(run, '#5a5c63', x - 5, x + 5, -260, -256, L); slab(lines, SUN, x - 0.15, x + 0.15, -260, -256, L + 0.015); }
  // Lối nối đường lớn với hai chân dốc cầu cạn trước ga quốc tế.
  for (const [a, b, c, d] of [[[479, -180.5], [498.5, -182], [498.5, -173.5], [494, -168.5]], [[661.5, -182], [685, -175.5], [670, -168], [661.5, -173.5]]]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const p = (u: number, v: number): [number, number, number] => { const e = (k: number) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v; return [e(0), bigHeight(e(0), e(1)) + L - 0.015, e(1)]; };
    run.add('#4a4c54', p(i / 5, (j + 1) / 4), p((i + 1) / 5, (j + 1) / 4), p((i + 1) / 5, j / 4), p(i / 5, j / 4));
  }
  slab(run, '#5a5c63', 654, 666, -382, -276, L); slab(lines, SUN, 659.85, 660.15, -382, -276, L + 0.015);
  slab(lines, SUN, 379, 443, -254.1, -253.8, L + 0.015);
  group.add(run.mesh(ground), lines.mesh(paint));
  return gomO(group);
}

/** Cỡ ô gom đường: đứng giữa phố chỉ còn vài chục lần vẽ thay cho vài trăm. */
const O_GOM = 240;
/** Gom mọi mảnh cùng vật liệu trong một ô vuông thành một mesh; ô khuất hay quá xa thì khỏi vẽ. */
function gomO(tu: T.Group): T.Group {
  const o = new Map<string, { m: T.Mesh; tam: [T.BufferGeometry, number][] }>();
  for (const m of tu.children as T.Mesh<T.BufferGeometry, T.Material>[]) {
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
      const k = `${m.material.uuid} ${Math.floor(p.getX(i) / O_GOM)} ${Math.floor(p.getZ(i) / O_GOM)}`;
      let q = o.get(k); if (!q) o.set(k, (q = { m, tam: [] })); q.tam.push([m.geometry, i]);
    }
  }
  const ra = new T.Group();
  for (const { m, tam } of o.values()) {
    const g = new T.BufferGeometry();
    for (const ten of ['position', 'normal', 'color']) { const a = new Float32Array(tam.length * 9); tam.forEach(([h, i], k) => a.set((h.getAttribute(ten).array as Float32Array).subarray(i * 3, i * 3 + 9), k * 9)); g.setAttribute(ten, new T.BufferAttribute(a, 3)); }
    g.computeBoundingSphere();
    const n = new T.Mesh(g, m.material); n.receiveShadow = true; n.castShadow = m.castShadow; n.matrixAutoUpdate = false; ra.add(n);
  }
  for (const m of tu.children as T.Mesh[]) m.geometry.dispose();
  return ra;
}
