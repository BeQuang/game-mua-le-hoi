import { HANG, nenHang, tranHang } from './hang.ts';

/** Luật chơi xe goòng lao hang: đường ray khép kín chạy qua sáu phòng, nghiêng người nhặt ngọc, nhảy qua đá chắn, cúi đầu né nhũ đá. Không dùng Three.js. */
/** Các chốt của đường ray: [x, z, cao hơn nền] tính từ gốc hang. */
const CHOT: [number, number, number][] = [
  [2, 121, 0.3], [-8, 114, 0.3], [-10.6, 100, 0.4], [-11, 88, 0.6], [-8.5, 73, 1.4], [-6, 58, 3], [-14, 36, 2.4], [-27, 20, 1], [-48, 14, 2.5], [-63, -4, 5], [-56, -26, 4], [-46, -46, 1.2], [-32, -66, 2.5],
  [-30, -92, 5.5], [-8, -106, 6.5], [13, -98, 4], [18, -78, 1.6], [32, -68, 1], [50, -68, 2.2], [58, -50, 1.6], [56, -26, 0.8], [56, -4, 1.4], [44, 18, 1.6], [28, 30, 1], [20, 46, 4.2], [8, 64, 3.6], [-4, 78, 1.4], [-5, 90, 0.6], [4, 101, 0.4], [10, 112, 0.3],
];
export interface DiemRay { x: number; y: number; z: number; /** Hướng chạy. */ h: number; /** Dốc xuống là số âm. */ doc: number; /** Cua gắt cỡ nào, dương là rẽ trái. */ cua: number }
const BUOC = 0.5;
let day: DiemRay[] | undefined;
/** Đường ray chia đều mỗi nửa mét. */
export function ray(): DiemRay[] {
  if (day) return day;
  const n = CHOT.length, P = CHOT.map(([x, z, c]) => { const X = HANG.x + x, Z = HANG.z + z; return [X, nenHang(X, Z)! + c, Z]; }), tho: number[][] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]]; tho.push([0, 1, 2].map((q) => cr(a[q], b[q], c[q], d[q], k / 40))); }
  // Ray không được chìm xuống nền hay chạm trần.
  for (const q of tho) q[1] = Math.min(Math.max(q[1], nenHang(q[0], q[2])! + 0.22), tranHang(q[0], q[2]) - 3.4);
  for (let r = 0; r < 12; r++) { const y = tho.map((q) => q[1]); tho.forEach((q, i) => { const m = tho.length; q[1] = Math.max((y[(i + m - 1) % m] + y[i] * 2 + y[(i + 1) % m]) / 4, nenHang(q[0], q[2])! + 0.2); }); }
  const far = [0]; for (let i = 1; i <= tho.length; i++) { const a = tho[i - 1], b = tho[i % tho.length]; far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const dai = far.at(-1)!, m = Math.round(dai / BUOC), o: DiemRay[] = []; let j = 0;
  for (let i = 0; i < m; i++) { const s = (i / m) * dai; while (far[j + 1] < s) j++; const t = (s - far[j]) / (far[j + 1] - far[j]), a = tho[j], b = tho[(j + 1) % tho.length]; o.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, h: 0, doc: 0, cua: 0 }); }
  o.forEach((q, i) => { const a = o[(i + m - 2) % m], b = o[(i + 2) % m], l = Math.hypot(b.x - a.x, b.z - a.z); q.h = Math.atan2(b.x - a.x, b.z - a.z); q.doc = (b.y - a.y) / l; });
  o.forEach((q, i) => { const a = o[(i + m - 6) % m].h, b = o[(i + 6) % m].h; q.cua = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 6; });
  return (day = o);
}
export const dai = () => ray().length * BUOC;
/** Chỗ trên ray cách ga `s` mét. */
export function trenRay(s: number): DiemRay {
  const r = ray(), u = ((s / BUOC) % r.length + r.length) % r.length, i = Math.floor(u), t = u - i, a = r[i], b = r[(i + 1) % r.length], dh = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, h: a.h + dh * t, doc: a.doc + (b.doc - a.doc) * t, cua: a.cua + (b.cua - a.cua) * t };
}

export const VONG = 2, NHAY = 7.2, NGHIENG = 1.35;
/** Đồ trên đường: ngọc (lệch trái -1, giữa 0, phải 1, `cao` là phải nhảy), đá lăn chắn ray phải nhảy qua, nhũ thấp phải cúi. */
export interface DoRay { s: number; kieu: 'ngoc' | 'da' | 'nhu'; lech: number; cao: boolean; xong: boolean }
export function bayRay(rnd: () => number = Math.random): DoRay[] {
  const o: DoRay[] = [], het = dai() * VONG - 14; let truoc = 0;
  for (let s = 34; s < het;) {
    const k = rnd();
    if (k < 0.24 && truoc !== 1) { o.push({ s, kieu: 'da', lech: 0, cao: false, xong: false }, { s: s + 0.6, kieu: 'ngoc', lech: 0, cao: true, xong: false }); truoc = 1; s += 15; }
    else if (k < 0.48 && truoc !== 2) { o.push({ s, kieu: 'nhu', lech: 0, cao: false, xong: false }); truoc = 2; s += 14; }
    else { const l = Math.floor(rnd() * 3) - 1; for (let i = 0; i < 3; i++) o.push({ s: s + i * 3, kieu: 'ngoc', lech: l, cao: false, xong: false }); truoc = 0; s += 15; }
  }
  return o;
}
export interface VanGoong { s: number; v: number; x: number; y: number; vy: number; cui: number; run: number; diem: number; ngoc: number; ne: number; va: number; do: DoRay[]; het: boolean }
export const moiGoong = (rnd?: () => number): VanGoong => ({ s: 0, v: 0, x: 0, y: 0, vy: 0, cui: 0, run: 0, diem: 0, ngoc: 0, ne: 0, va: 0, do: bayRay(rnd), het: false });
export interface PhimGoong { /** -1 nghiêng trái, 1 nghiêng phải. */ nghieng: number; nhay: boolean; cui: boolean }
export type ChuyenGoong = 'ngoc' | 'ne' | 'va' | 'nhay' | 'dap' | 'het';
/** Chạy một bước, trả về những chuyện vừa xảy ra. */
export function buocGoong(v: VanGoong, p: PhimGoong, dt: number): ChuyenGoong[] {
  const o: ChuyenGoong[] = [], q = trenRay(v.s), vong = Math.floor(v.s / dai()), muon = 12.5 + vong * 3 + Math.max(-4, Math.min(6, -q.doc * 14)) - (v.run > 0 ? 5 : 0);
  if (v.het) return o;
  v.v += (muon - v.v) * (1 - Math.exp(-1.1 * dt)); v.s += v.v * dt; v.run = Math.max(0, v.run - dt);
  v.x += (p.nghieng * NGHIENG - v.x) * (1 - Math.exp(-9 * dt)); v.cui += ((p.cui && v.y <= 0.05 ? 1 : 0) - v.cui) * (1 - Math.exp(-14 * dt));
  if (p.nhay && v.y <= 0) { v.vy = NHAY; v.y = 0.001; o.push('nhay'); }
  if (v.y > 0) { v.vy -= 19 * dt; v.y += v.vy * dt; if (v.y <= 0) { v.y = 0; v.vy = 0; o.push('dap'); } }
  for (const d of v.do) {
    if (d.xong || d.s > v.s) continue; d.xong = true; if (v.s - d.s > 3) continue;
    if (d.kieu === 'ngoc') { if (d.cao ? v.y > 0.55 : Math.abs(v.x - d.lech * NGHIENG) < 0.62 && v.y < 1) { v.ngoc++; v.diem += d.cao ? 4 : 2; o.push('ngoc'); } }
    else if (d.kieu === 'da' ? v.y > 0.3 : v.cui > 0.6) { v.ne++; v.diem += 5; o.push('ne'); }
    else { v.va++; v.diem = Math.max(0, v.diem - 4); v.run = 1; v.v *= 0.55; o.push('va'); }
  }
  if (v.s >= dai() * VONG) { v.het = true; o.push('het'); }
  return o;
}
/** Về đích mà không va lần nào thì được thưởng thêm. */
export const diemGoong = (v: VanGoong) => v.diem + (v.het && !v.va ? 30 : 0);
/** Máy lái thử: nhìn trước đường, dùng cho kiểm thử. */
export function mayGoong(v: VanGoong): PhimGoong {
  const t = v.do.find((d) => !d.xong && d.s > v.s), n = t ? (t.s - v.s) / Math.max(4, v.v) : 9, g = v.do.find((d) => !d.xong && d.s > v.s && d.kieu !== 'ngoc'), k = g ? (g.s - v.s) / Math.max(4, v.v) : 9;
  return { nghieng: t && t.kieu === 'ngoc' && !t.cao && n < 0.9 ? t.lech : 0, nhay: g?.kieu === 'da' && k < 0.24, cui: g?.kieu === 'nhu' && k < 0.4 };
}
