/** Tàu lượn Rồng Lửa trên Bãi Biển Nắng: đường ray, tốc độ và giờ chạy. Tàu chạy theo đồng hồ thật nên máy nào cũng thấy nó ở cùng một chỗ. Không dùng Three.js. */
export type V3 = [number, number, number];
export const GA_TL = { x: -252, z: 229, y: 4.75, san: 1.75 + 3.3 };
/** Mỗi mốc: x, y, z; ba số sau là hướng lên cố định, chỉ có ở vòng lộn. */
const MOC: number[][] = [
  [-252, 4.75, 217], [-252, 4.75, 223], [-252, 4.75, 229], [-252, 4.75, 236], [-250.6, 5, 242.6], [-245.4, 5.6, 246.6], [-238, 6.6, 247.4], [-227, 9.8, 247.4], [-213, 15.4, 247.4], [-199, 21, 247.4], [-186, 26.2, 247.4], [-175, 30, 247.8],
  [-166.4, 31.4, 251], [-161.6, 29, 258], [-160, 21, 267], [-160, 11.4, 276], [-160.4, 5.6, 286], [-162.4, 7, 297], [-167, 12.6, 307], [-175, 16.6, 312.6], [-185, 15.6, 313.6], [-194.5, 10.4, 312], [-202, 7, 310.4],
];
const VONG = { x: -208, y: 6.4, z: 309.6, r: 8, lech: -5 }, SO = 12;
for (let i = 0; i <= SO; i++) { const a = (i / SO) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); MOC.push([VONG.x - VONG.r * s, VONG.y + VONG.r * (1 - c), VONG.z + (VONG.lech * i) / SO, s, c, 0]); }
MOC.push([-215, 7, 303.4], [-222.4, 9.6, 299.6], [-226.6, 13.6, 292.4], [-227.6, 16, 283], [-227.2, 11.4, 272], [-226.8, 9, 263], [-226.8, 13.2, 254.5], [-226.8, 16, 246], [-226.8, 12.4, 237], [-227, 8.4, 228], [-228.6, 6.6, 219], [-232.6, 7.4, 210.6], [-239, 8, 206.6], [-246, 6.6, 206.8], [-250.8, 5.2, 210.8]);
const N = MOC.length, noi = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const tru = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cham = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], chuan = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export interface DiemRay { p: V3; /** Hướng chạy và hướng lên. */ t: V3; u: V3; v: number }
/** Bước giữa hai điểm ray, tính bằng mét. */
export const BUOC = 0.5;
interface Ray { d: DiemRay[]; L: number; dinh: number; /** Quãng đường tại từng khung 1/30 giây của một chuyến, bắt đầu lúc tàu rời ga. */ gio: Float32Array; chuyen: number }
let made: Ray | null = null;
export const rayTL = (): Ray => (made ??= dung());
export const DUNG_GA = 11;
function dung(): Ray {
  // Rải điểm cách đều nhau, bắt đầu từ chỗ tàu đậu trong ga.
  const tho: V3[] = [], khoa: (V3 | null)[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < 40; k++) { const t = k / 40, q = [MOC[(i + N - 1) % N], MOC[i], MOC[(i + 1) % N], MOC[(i + 2) % N]]; tho.push([0, 1, 2].map((a) => noi(q[0][a], q[1][a], q[2][a], q[3][a], t)) as V3); khoa.push(q[1].length > 3 && q[2].length > 3 ? chuan([0, 1, 2].map((a) => q[1][3 + a] * (1 - t) + q[2][3 + a] * t) as V3) : null); }
  const p: V3[] = [], up: (V3 | null)[] = [], dau = 2 * 40; let du = 0; for (let i = 0; i < tho.length; i++) { const a = tho[(dau + i) % tho.length], b = tho[(dau + i + 1) % tho.length], l = Math.hypot(...tru(b, a)); while (du < l) { const f = du / l; p.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f) as V3); up.push(khoa[(dau + i) % tho.length]); du += BUOC; } du -= l; }
  const n = p.length, t = p.map((_, i) => chuan(tru(p[(i + 1) % n], p[(i + n - 1) % n]))), dinh = p.reduce((m, q, i) => (q[1] > p[m][1] ? i : m), 0), L = n * BUOC;
  const v = p.map((q, i) => { const s = i * BUOC, het = L - s; if (i <= dinh) return s < 14 ? 2.5 + s * 0.3 : 7; const tuDo = Math.sqrt(Math.max(49, 2 * 9.8 * (p[dinh][1] - q[1]) * (1 - (i - dinh) / n * 0.62) + 49)); return Math.min(tuDo, Math.sqrt(2 * 7 * het + 2)); });
  // Hướng lên: nghiêng theo lực ly tâm ở khúc cua; riêng vòng lộn thì chỉ về tâm vòng.
  let u = p.map((_, i): V3 => { const k = up[i]; if (k) return k; const a = t[(i + n - 6) % n], b = t[(i + 6) % n], g = (v[i] * v[i]) / (12 * BUOC); return chuan([(b[0] - a[0]) * g * 0.9, 9.8, (b[2] - a[2]) * g * 0.9]); });
  for (let k = 0; k < 24; k++) u = u.map((q, i) => (up[i] ? q : chuan([0, 1, 2].map((a) => q[a] * 0.4 + u[(i + 1) % n][a] * 0.3 + u[(i + n - 1) % n][a] * 0.3) as V3)));
  const d = p.map((q, i): DiemRay => { const c = cham(u[i], t[i]); return { p: q, t: t[i], u: chuan(tru(u[i], [t[i][0] * c, t[i][1] * c, t[i][2] * c])), v: v[i] }; });
  const gio: number[] = [0]; for (let s = 0; s < L && gio.length < 9000; ) { s += v[Math.min(n - 1, Math.floor(s / BUOC))] / 30; gio.push(Math.min(L, s)); }
  return { d, L, dinh: dinh * BUOC, gio: Float32Array.from(gio), chuyen: gio.length / 30 };
}
/** Một điểm trên ray ở quãng đường `s`. */
export function trenRayTL(s: number): DiemRay { const { d, L } = rayTL(), q = ((((s % L) + L) % L) / BUOC), i = Math.floor(q) % d.length, f = q - Math.floor(q), a = d[i], b = d[(i + 1) % d.length], tron = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f]; return { p: tron(a.p, b.p), t: chuan(tron(a.t, b.t)), u: chuan(tron(a.u, b.u)), v: a.v + (b.v - a.v) * f }; }
/** Một vòng giờ: đậu trong ga `DUNG_GA` giây rồi chạy một chuyến. Hai đoàn tàu cách nhau nửa vòng. */
export const vongGio = () => rayTL().chuyen + DUNG_GA;
/** Lúc `t` giây thì đoàn thứ `k` ở đâu; `dau` là đang đậu, `con` là còn bao lâu nữa thì rời ga hoặc về ga. */
export function tauO(t: number, k: 0 | 1): { s: number; dau: boolean; con: number; chay: number } {
  const T = vongGio(), q = (((t + (k * T) / 2) % T) + T) % T, { gio, L } = rayTL(); if (q < DUNG_GA) return { s: 0, dau: true, con: DUNG_GA - q, chay: 0 };
  const c = q - DUNG_GA, i = Math.min(gio.length - 1, Math.floor(c * 30)), j = Math.min(gio.length - 1, i + 1); return { s: Math.min(L, gio[i] + (gio[j] - gio[i]) * (c * 30 - i)), dau: false, con: T - q, chay: c };
}
/** Vòng sao: tới đúng vòng thì giơ tay. Chia đều phần đường sau đỉnh dốc. */
export const SAO_TL = (() => { const { dinh, L } = rayTL(); return Array.from({ length: 10 }, (_, i) => dinh + 16 + (i * (L - dinh - 60)) / 9); })();
/** Giơ tay lệch bao nhiêu giây so với lúc qua vòng thì được mấy điểm. */
export const diemTay = (lech: number) => { const a = Math.abs(lech); return a < 0.12 ? 10 : a < 0.28 ? 6 : a < 0.5 ? 3 : 0; };
/** Cột đỡ: chỗ đứng và chiều cao, bỏ những chỗ dưới chân có ray khác chạy qua. */
export function cotTL(dat: (x: number, z: number) => number): { x: number; z: number; y: number; h: number }[] {
  const { d } = rayTL(), ra: { x: number; z: number; y: number; h: number }[] = []; for (let i = 24; i < d.length - 24; i += 17) { const q = d[i]; if (q.u[1] < 0.55) continue; const [x, y, z] = q.p, g = dat(x, z); if (y - g < 1.6 || Math.hypot(x + 245, z - 261) < 13.5 || d.some((o) => o.p[1] < y - 1 && Math.hypot(o.p[0] - x, o.p[2] - z) < 2)) continue; ra.push({ x: x - q.u[0] * 0.5, z: z - q.u[2] * 0.5, y: g - 0.3, h: y - g }); } return ra;
}
