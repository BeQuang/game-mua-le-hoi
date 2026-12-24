import { GA, RAY, TAU } from '../data/duong-sat.ts';
import { SEA } from '../data/the-gioi.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';

/** Bước chia đường ray, độ cao mặt ray so với đất, độ dốc lớn nhất. */
const BUOC = 2, CAO = 9.6, DOC = 0.045;
export interface MocRay { x: number; y: number; z: number; /** Hướng chạy (đơn vị). */ tx: number; tz: number }
export interface Ga { id: string; name: string; noi: string; ben: 1 | -1; /** Nền cửa ga dưới đất. */ nen: number; /** Thứ tự điểm trên ray, và số mét tính từ gốc. */ i: number; s: number; x: number; y: number; z: number; ry: number }
interface DuongSat { line: MocRay[]; dai: number; ga: Ga[]; tru: { x: number; z: number; y: number; low: number; ry: number }[] }
let made: DuongSat | undefined;

/** Đường ray khép kín chia đều khoảng `BUOC` mét, tính một lần rồi giữ lại. */
export function duongSat(): DuongSat {
  if (made) return made;
  const raw: [number, number][] = [], n = RAY.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => RAY[(i + k + n) % n]), m = 40;
    for (let k = 0; k < m; k++) { const t = k / m, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); raw.push([f(0), f(1)]); }
  }
  let dai = 0; const at = raw.map((p, i) => { const s = dai, q = raw[(i + 1) % raw.length]; dai += Math.hypot(q[0] - p[0], q[1] - p[1]); return s; });
  const count = Math.round(dai / BUOC), step = dai / count, line: MocRay[] = [];
  for (let i = 0, j = 0; i < count; i++) {
    const s = i * step; while (j < raw.length - 1 && at[j + 1] <= s) j++;
    const p = raw[j], q = raw[(j + 1) % raw.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = (s - at[j]) / l;
    line.push({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, y: 0, tx: 0, tz: 1 });
  }
  const of = (i: number) => line[(i + count) % count];
  line.forEach((p, i) => { const a = of(i - 1), b = of(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
  // Cao hơn đất và nước một khoảng cố định, rồi vuốt thoai thoải cho tàu khỏi leo dốc gắt.
  const want = line.map((p) => Math.max(SEA + 2, ...[-5, 0, 5].map((o) => bigHeight(p.x - p.tz * o, p.z + p.tx * o))) + CAO);
  // Chỗ ga phải bằng phẳng nên lấy chung một độ cao cho cả đoạn sân ga.
  const ga = GA.map((g) => {
    let i = 0, best = 1e9; line.forEach((p, k) => { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < best) { best = d; i = k; } });
    let y = 0; for (let k = -24; k <= 24; k++) y = Math.max(y, want[(i + k + count) % count]); for (let k = -24; k <= 24; k++) want[(i + k + count) % count] = y;
    return { id: g.id, name: g.name, noi: g.noi, ben: g.ben, nen: g.nen ?? 0, i, s: i * step, x: line[i].x, y, z: line[i].z, ry: Math.atan2(line[i].tx, line[i].tz) };
  });
  const top = line.map((_, i) => { let y = 0; for (let k = -90; k <= 90; k++) y = Math.max(y, want[(i + k + count) % count] - Math.abs(k) * step * DOC); return y; });
  line.forEach((p, i) => { let y = 0, w = 0; for (let k = -12; k <= 12; k++) { const e = 13 - Math.abs(k); y += top[(i + k + count) % count] * e; w += e; } p.y = y / w; });
  ga.forEach((g, k) => { g.y = line[g.i].y; if (GA[k].nen === undefined) g.nen = Math.max(0.45, ...[7, 9, 11, 13].flatMap((r) => [-2, 2].map((d) => bigHeight(...trongGa(g, r, d))))) + 0.05; });
  const tru: DuongSat['tru'] = [];
  for (let i = 0, last = -99; i < count; i++) {
    if (i - last < 9) continue;
    const p = line[i], low = bigHeight(p.x, p.z);
    // Không cắm trụ giữa đường xe chạy; xa quá thì đành chịu nhịp dài.
    if (roadGap(p.x, p.z) < 2.2 && i - last < 20) continue;
    tru.push({ x: p.x, z: p.z, y: p.y, low, ry: Math.atan2(p.tx, p.tz) }); last = i;
  }
  return (made = { line, dai, ga, tru });
}
/** Điểm trên ray cách gốc s mét (s lớn bao nhiêu cũng được, đường khép kín). */
export function trenRay(s: number): MocRay {
  const { line, dai } = duongSat(), n = line.length, u = ((((s % dai) + dai) % dai) / dai) * n, i = Math.floor(u) % n, t = u - Math.floor(u), a = line[i], b = line[(i + 1) % n], tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, l = Math.hypot(tx, tz) || 1;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: tx / l, tz: tz / l };
}
/** Còn bao nhiêu mét nữa thì tới `to`, đi theo chiều tàu chạy. */
export const conBao = (s: number, to: number) => { const { dai } = duongSat(); return (((to - s) % dai) + dai) % dai; };
const o = new Map<number, true>();
/** Gần đường ray thì không trồng cây cao. */
export function ganRay(x: number, z: number): boolean {
  if (!o.size) for (const p of duongSat().line) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (Math.hypot(i, j) * 4 < 5) o.set((Math.round(p.x / 4) + i) * 4000 + Math.round(p.z / 4) + j, true);
  return o.has(Math.round(x / 4) * 4000 + Math.round(z / 4));
}
/** Cho điểm lái tàu ở mỗi ga: dừng lệch bao nhiêu mét so với vạch. */
export const diemDung = (lech: number) => (Math.abs(lech) < 0.8 ? 3 : Math.abs(lech) < 2 ? 2 : Math.abs(lech) < 5 ? 1 : 0);

/** Toạ độ trong ga đổi ra toạ độ thế giới: `ra` là ngang ra phía sân ga, `doc` là dọc theo chiều tàu. */
export const trongGa = (g: Ga, ra: number, doc: number): [number, number] => { const u = ra * g.ben, c = Math.cos(g.ry), s = Math.sin(g.ry); return [g.x + u * c + doc * s, g.z - u * s + doc * c]; };

// ----- Giờ tàu chạy: vị trí tính thẳng từ đồng hồ, nên máy nào cũng thấy tàu ở cùng một chỗ. -----
const GA_TOC = 1.5;
interface Chang { ga: number; toi: number; tu: number; den: number; chay: number; /** Tốc độ cao nhất trên chặng: ga gần nhau thì chưa kịp chạy hết tốc. */ v: number; bat: number }
let lichTau: { chang: Chang[]; vong: number } | undefined;
export function lich() {
  if (lichTau) return lichTau;
  const { ga, dai } = duongSat(), xep = ga.map((g, i) => ({ s: g.s, i })).sort((a, b) => a.s - b.s);
  let bat = 0;
  const chang = xep.map((g, k) => { const n = xep[(k + 1) % xep.length], d = (n.s - g.s + dai) % dai, v = Math.min(TAU.v, Math.sqrt(d * GA_TOC)), chay = d / v + v / GA_TOC, c = { v, ga: g.i, toi: n.i, tu: g.s, den: g.s + d, chay, bat }; bat += TAU.dung + chay; return c; });
  return (lichTau = { chang, vong: bat });
}
/** Tàu ở đâu vào giây thứ t: số mét trên ray, tốc độ, đang đỗ ở ga nào (-1 là đang chạy), ga kế tiếp. */
export function tauLuc(t: number): { s: number; v: number; do: number; toi: number } {
  const { chang, vong } = lich(), u = ((t % vong) + vong) % vong;
  let c = chang[0]; for (const q of chang) if (q.bat <= u) c = q;
  const k = u - c.bat - TAU.dung;
  if (k < 0) return { s: c.tu, v: 0, do: c.ga, toi: c.toi };
  const lay = c.v / GA_TOC, nua = (0.5 * c.v * c.v) / GA_TOC, r = c.chay - k;
  return k < lay ? { s: c.tu + 0.5 * GA_TOC * k * k, v: GA_TOC * k, do: -1, toi: c.toi } : r < lay ? { s: c.den - 0.5 * GA_TOC * r * r, v: GA_TOC * r, do: -1, toi: c.toi } : { s: c.tu + nua + (k - lay) * c.v, v: c.v, do: -1, toi: c.toi };
}
/** Bao nhiêu giây nữa thì có tàu tới ga này. */
export function choTau(t: number, ga: number): number {
  const { chang, vong } = lich(), c = chang.find((q) => q.toi === ga)!, den = c.bat + TAU.dung + c.chay;
  return Math.min(...Array.from({ length: TAU.doan }, (_, k) => { const u = (((t + (k * vong) / TAU.doan) % vong) + vong) % vong; return (den - u + vong) % vong; }));
}
