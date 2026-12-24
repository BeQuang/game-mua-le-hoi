import { LONG_CUNG, VUC } from '../data/lan-bien.ts';
import { CELL, CROSS, DUNES, FLATS, HALF, LAKES, LAND, LINKS_BIG, PEAKS, RIVERS, ROAD, SEA, TERRACES, type RoadKind } from '../data/the-gioi.ts';

/**
 * Lưới độ cao của thế giới và mạng đường. Tính một lần lúc mở game, không dùng Three.js.
 * Đường tự san đất hai bên; chỗ nào bên dưới là nước thì mặt đường thành cầu.
 */
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (x: number, a: number, b: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Nhiễu mượt từ 0 đến 1. */
export function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
}
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 5) * 0.15;

export const N = (HALF * 2) / CELL + 1;

/** Khoảng cách tới đoạn thẳng và vị trí dọc theo đoạn (0 đến 1). */
export function toSegment(x: number, z: number, ax: number, az: number, bx: number, bz: number): [number, number] {
  const dx = bx - ax, dz = bz - az, t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
  return [Math.hypot(x - ax - dx * t, z - az - dz * t), t];
}

/** Những thứ có ảnh hưởng tới một khoảnh đất, để mỗi ô lưới khỏi xét cả thế giới. */
interface Near { land: typeof LAND; peaks: typeof PEAKS; flats: typeof FLATS; rivers: typeof RIVERS; lakes: typeof LAKES }
function around(x0: number, z0: number, size: number): Near {
  const cx = x0 + size / 2, cz = z0 + size / 2, R = size * 0.71 + CELL, d = (x: number, z: number) => Math.hypot(x - cx, z - cz) - R;
  return {
    land: LAND.filter(([x, z, r]) => d(x, z) < r + 60), peaks: PEAKS.filter((p) => d(p.x, p.z) < p.w * 2.65), lakes: LAKES.filter((l) => d(l.x, l.z) < l.r + 3),
    flats: FLATS.filter((f) => Math.hypot(Math.max(f.x0 - cx, 0, cx - f.x1), Math.max(f.z0 - cz, 0, cz - f.z1)) - R < f.soft),
    rivers: RIVERS.filter((r) => r.points.some((p, i) => i > 0 && toSegment(cx, cz, ...r.points[i - 1], ...p)[0] - R < 45)),
  };
}
/** Bờ biển: dương là trong đất, âm là ngoài khơi. */
function inland(x: number, z: number, LAND: Near['land']) {
  let d = -60;
  for (const [cx, cz, r] of LAND) { const k = r - Math.hypot(x - cx, z - cz); if (k > -60) d = d > k + 24 ? d : k > d + 24 ? k : Math.max(d, k) + (24 - Math.abs(d - k)) ** 2 / 96; }
  return d <= -60 ? d : d + (noise(x * 0.022, z * 0.022) - 0.5) * 26 + (noise(x * 0.08 + 3, z * 0.08) - 0.5) * 7;
}

function wild(x: number, z: number, n: Near) {
  const d = inland(x, z, n.land);
  if (d < -45) return -7;
  const shore = d < 0 ? Math.max(-7, -0.45 + d * 0.16) : -0.45 + Math.min(2, d * 0.11);
  if (d < -4) return shore;
  const inside = smooth(d, 4, 48), hilly = smooth(z, -170, -260), west = smooth(x, -170, -240) * (1 - hilly);
  let y = shore + inside * fbm(x * 0.018, z * 0.018) * lerp(lerp(2.4, 0.7, west), 9, hilly);
  for (const p of n.peaks) {
    const q = ((x - p.x) ** 2 + (z - p.z) ** 2) / p.w ** 2;
    if (q < 7) y += p.h * Math.exp(-q) * (p.h > 22 ? 0.82 + 0.36 * Math.abs(noise(x * 0.035, z * 0.035) * 2 - 1) : 1) * smooth(d, -4, 14);
  }
  for (const s of DUNES) {
    const k = 1 - Math.hypot(x - s.x, z - s.z) / s.r;
    // Gờ cát: một mặt thoải, một mặt dốc, uốn theo gió.
    if (k > 0) { const w = (x * 0.62 + z * 0.78 + noise(x * 0.012, z * 0.012) * 90) / 46, f = w - Math.floor(w), ridge = f < 0.7 ? smooth(f, 0, 0.7) : 1 - smooth(f, 0.7, 1); y += ridge * s.h * smooth(k, 0, 0.45) * (0.45 + noise(x * 0.016 + 30, z * 0.016) * 0.8) * smooth(d, 4, 30); }
  }
  for (const f of n.flats) {
    const out = Math.hypot(Math.max(f.x0 - x, 0, x - f.x1), Math.max(f.z0 - z, 0, z - f.z1));
    if (out < f.soft) y = lerp(Math.min(y, d < 6 ? y : 999), f.y, (1 - smooth(out, 0, f.soft)) * smooth(d, -2, 10));
  }
  for (const t of TERRACES) {
    const k = 1 - smooth(Math.hypot(x - t.x, z - t.z), t.r * 0.82, t.r);
    if (k > 0) { const q = y / t.step, i = Math.floor(q); y = lerp(y, (i + smooth(q - i, 0.72, 1)) * t.step, k); }
  }
  for (const r of n.rivers) for (let i = 1; i < r.points.length; i++) {
    const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i];
    if (x < Math.min(ax, bx) - 30 || x > Math.max(ax, bx) + 30 || z < Math.min(az, bz) - 30 || z > Math.max(az, bz) + 30) continue;
    const q = toSegment(x, z, ax, az, bx, bz)[0] + (noise(x * 0.09, z * 0.09) - 0.5) * 3;
    y = Math.min(y, lerp(-2.6, y, smooth(q, r.w * 0.3, r.w * 0.5 + 4)));
  }
  for (const l of n.lakes) y = Math.min(y, lerp(-2.4, y, smooth(Math.hypot(x - l.x, z - l.z), l.r * 0.6, l.r + 3)));
  return y;
}

// ----- Đường sá -----
/** Một mẫu trên đường, cách nhau khoảng 4 m. */
export interface Sample { x: number; z: number; y: number; bridge: boolean; /** Hướng đi, đơn vị. */ tx: number; tz: number }
export interface Road { id: number; a: string; b: string; kind: RoadKind; w: number; length: number; line: Sample[] }

function curve(points: [number, number][]) {
  const out: [number, number][] = [], at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)], l = Math.hypot(r[0] - q[0], r[1] - q[1]), n = Math.max(2, Math.round(l / 1.5));
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t ** 3);
      out.push(points.length === 2 ? [lerp(q[0], r[0], t), lerp(q[1], r[1], t)] : [f(0), f(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
/** Chia đều đường cong thành các mẫu cách nhau khoảng `gap` mét. */
function resample(p: [number, number][], gap: number) {
  let total = 0;
  for (let i = 1; i < p.length; i++) total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const n = Math.max(1, Math.round(total / gap)), step = total / n, out: [number, number][] = [p[0]];
  let want = step, run = 0;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    while (out.length < n && run + l >= want) { const t = (want - run) / l; out.push([lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]); want += step; }
    run += l;
  }
  out.push(p[p.length - 1]);
  return { line: out, total };
}

export interface Field { y: Float32Array; roads: Road[]; /** Ô lưới nào thuộc mặt đường (chỉ số đường + 1). */ onRoad: Uint8Array; /** Cách mép vỉa hè bao xa, 99 là không có đường gần. */ near: Float32Array }

/** Độ cao mặt cầu nối vào làng: hai đầu cầu phải khớp nền phố làng. */
const FIXED: Record<string, number> = { langD: 0.66, langT: 0.66, tuyetC: 9, tuyet1: 21, tuyet3: 18, tuyet4: 46, tuyet5: 76, tuyet6: 110, tuyetD: 126 };
/** Đảo làng có địa hình riêng; lưới lớn né ra ngoài vòng này. */
export const VILLAGE = { x: 0, z: 14, r: 74 };
export const inVillage = (x: number, z: number) => (x - VILLAGE.x) ** 2 + (z - VILLAGE.z) ** 2 < VILLAGE.r ** 2;

/** Lòng vịnh Thuỷ Cung: sườn thoải xuống đáy sâu, gò san hô nhấp nhô, chừa nền phẳng cho Long Cung. */
function abyss(x: number, z: number) {
  const d = Math.hypot(x - VUC.x, z - VUC.z);
  if (d > VUC.r) return -7;
  const y = lerp(VUC.day, -7, smooth(d + (noise(x * 0.05, z * 0.05) - 0.5) * 16, 44, VUC.r - 6)) + (noise(x * 0.07 + 40, z * 0.07) - 0.4) * 6 * smooth(VUC.r - d, 4, 24);
  return Math.min(-7, lerp(VUC.day + 1, y, smooth(Math.hypot(x - LONG_CUNG.x, z - LONG_CUNG.z), LONG_CUNG.r - 6, LONG_CUNG.r + 8)));
}

function bake(): Field {
  const y = new Float32Array(N * N), onRoad = new Uint8Array(N * N);
  const B = 24;
  for (let bj = 0; bj < N; bj += B) for (let bi = 0; bi < N; bi += B) {
    const n = around(bi * CELL - HALF, bj * CELL - HALF, B * CELL);
    for (let j = bj; j < Math.min(N, bj + B); j++) for (let i = bi; i < Math.min(N, bi + B); i++) y[j * N + i] = n.land.length ? wild(i * CELL - HALF, j * CELL - HALF, n) : -7;
  }
  for (let j = Math.ceil((VUC.z - VUC.r + HALF) / CELL); j <= (VUC.z + VUC.r + HALF) / CELL; j++) for (let i = Math.ceil((VUC.x - VUC.r + HALF) / CELL); i <= (VUC.x + VUC.r + HALF) / CELL; i++) y[j * N + i] = Math.min(y[j * N + i], abyss(i * CELL - HALF, j * CELL - HALF));
  const at = (x: number, z: number) => y[Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL)];
  // Độ cao chung ở ngã rẽ để các đường gặp nhau khớp.
  const height = new Map<string, number>();
  for (const [id, [x, z]] of Object.entries(CROSS)) { let s = 0; for (const [dx, dz] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) s += at(x + dx, z + dz); height.set(id, FIXED[id] ?? Math.max(1.2, s / 5)); }
  const roads = LINKS_BIG.map((l, id): Road => {
    const { line, total } = resample(curve([CROSS[l.a], ...(l.via ?? []), CROSS[l.b]]), 4), spec = ROAD[l.kind], n = line.length, gap = total / (n - 1);
    const wet = line.map(([x, z]) => at(x, z) < -0.3 && !inVillage(x, z)), h = line.map(([x, z], i) => (wet[i] ? 3.4 : Math.max(1.2, inVillage(x, z) ? 0.66 : at(x, z))));
    h[0] = height.get(l.a)!; h[n - 1] = height.get(l.b)!;
    const step = spec.slope * gap;
    // Trải mượt rồi giới hạn độ dốc từ hai đầu vào.
    for (let pass = 0; pass < 14; pass++) for (let i = 1; i < n - 1; i++) h[i] = wet[i] ? Math.max(3.2, (h[i - 1] + h[i] * 2 + h[i + 1]) / 4) : (h[i - 1] + h[i] * 2 + h[i + 1]) / 4;
    for (let i = 1; i < n - 1; i++) h[i] = Math.min(Math.max(h[i], h[i - 1] - step), h[i - 1] + step);
    for (let i = n - 2; i > 0; i--) h[i] = Math.min(Math.max(h[i], h[i + 1] - step), h[i + 1] + step);
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < n - 1; i++) h[i] = (h[i - 1] + h[i] * 2 + h[i + 1]) / 4;
    const samples = line.map(([x, z], i): Sample => {
      const p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return { x, z, y: h[i], bridge: inVillage(x, z) || at(x, z) < 0.1, tx: (q[0] - p[0]) / d, tz: (q[1] - p[1]) / d };
    });
    return { id, a: l.a, b: l.b, kind: l.kind, w: spec.w, length: total, line: samples };
  });
  // San đất theo đường.
  const near = new Float32Array(N * N).fill(99), level = new Float32Array(N * N);
  for (const r of roads) {
    const flat = r.w / 2 + ROAD[r.kind].walk + 1.6, reach = flat + 12;
    for (let k = 1; k < r.line.length; k++) {
      const a = r.line[k - 1], b = r.line[k];
      if (a.bridge && b.bridge) continue;
      const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach + HALF) / CELL)), i1 = Math.min(N - 1, Math.ceil((Math.max(a.x, b.x) + reach + HALF) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach + HALF) / CELL)), j1 = Math.min(N - 1, Math.ceil((Math.max(a.z, b.z) + reach + HALF) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const [d, t] = toSegment(i * CELL - HALF, j * CELL - HALF, a.x, a.z, b.x, b.z), q = j * N + i, e = d - flat;
        if (e < near[q]) { near[q] = e; level[q] = lerp(a.y, b.y, t); }
        if (d < r.w / 2 + 0.5) onRoad[q] = r.id % 250 + 1;
      }
    }
  }
  for (let q = 0; q < y.length; q++) if (near[q] < 12) {
    const k = 1 - smooth(near[q], 0, 12);
    // Bờ sông dưới gầm cầu vẫn giữ nguyên lòng nước.
    y[q] = y[q] < -0.8 ? y[q] : lerp(y[q], level[q], k);
  }
  return { y, roads, onRoad, near };
}

let made: Field | undefined;
export const field = (): Field => (made ??= bake());

/** Cách mép vỉa hè gần nhất (tối đa 12 m, xa hơn trả về 99). */
export const roadGap = (x: number, z: number) => { const f = field(), i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? 99 : f.near[j * N + i]; };

/** Độ cao đất tự nhiên trên lưới lớn, khớp đúng với tam giác được vẽ. */
export function bigHeight(x: number, z: number): number {
  const f = field(), u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -7;
  const fx = u - i, fz = v - j, q = j * N + i, a = f.y[q], b = f.y[q + 1], c = f.y[q + N], d = f.y[q + N + 1];
  return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}

// ----- Mặt cầu -----
export interface Deck { ax: number; az: number; ay: number; bx: number; bz: number; by: number; w: number; road: number }
const BOX = 32, cells = new Map<number, Deck[]>();
const key = (x: number, z: number) => (Math.floor(x / BOX) + 500) * 1000 + Math.floor(z / BOX) + 500;
let ready = false;
function decks() {
  if (ready) return cells;
  ready = true;
  for (const r of field().roads) for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1], b = r.line[i];
    if (!a.bridge && !b.bridge) continue;
    const d: Deck = { ax: a.x, az: a.z, ay: a.y, bx: b.x, bz: b.z, by: b.y, w: r.w, road: r.id };
    for (const k of new Set([-8, 8].flatMap((p) => [-8, 8].map((q) => key((a.x + b.x) / 2 + p, (a.z + b.z) / 2 + q))))) cells.set(k, [...(cells.get(k) ?? []), d]);
  }
  return cells;
}
/** Mặt cầu ở điểm này: độ cao và khoảng cách tới tim cầu. */
export function deckHeight(x: number, z: number): { y: number; side: number; deck: Deck } | null {
  let best: { y: number; side: number; deck: Deck } | null = null;
  for (const d of decks().get(key(x, z)) ?? []) {
    const [q, t] = toSegment(x, z, d.ax, d.az, d.bx, d.bz);
    if (q < d.w / 2 && (!best || q < best.side)) best = { y: lerp(d.ay, d.by, t), side: q, deck: d };
  }
  return best;
}
/** Mặt đường vẽ cao hơn đất một chút; chân người và bánh xe cũng tính theo mức này. */
export const ROAD_LIFT = 0.08;
/** Có thuyền bè hoặc bơi được ở đây không. */
export const isWater = (x: number, z: number) => bigHeight(x, z) < SEA - 0.35;
