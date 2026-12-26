/** Đua ghe ngo ngoài khơi phía bắc làng: bốn ghe, đánh trống trái phải đúng nhịp thì tay chèo mới đều. Không dùng Three.js. */
export const GN = { x0: -90, dai: 180, z: -74, lan: 6.4, bo: { x: 12, z: -37.5 }, dem: 4 };
export type Ben = 0 | 1;
export interface Not { t: number; ben: Ben }
const xuc = (s: number) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Khoảng cách hai nhịp chèo ở giây `t`: càng gần đích càng dồn. */
export const nhipO = (t: number) => Math.max(0.42, 0.66 - t * 0.0062);
/** Bài trống của cuộc đua `n`: phần lớn trái phải thay nhau, thỉnh thoảng gõ đôi một bên hoặc dồn nhanh. */
export function baiTrong(n: number): Not[] { const r = xuc(n), ra: Not[] = []; let t = 1, ben: Ben = 0; while (t < 75) { ra.push({ t, ben }); const d = nhipO(t), u = r(); if (t > 9 && u < 0.13) { ben = (1 - ben) as Ben; ra.push({ t: t + d / 2, ben }); } if (!(t > 6 && r() < 0.17)) ben = (1 - ben) as Ben; t += d; } return ra; }
export const chamNhip = (lech: number) => { const a = Math.abs(lech); return a < 0.07 ? 3 : a < 0.13 ? 2 : a < 0.19 ? 1 : 0; };
export const lanZ = (k: number) => GN.z + (1.5 - k) * GN.lan;
export interface VanGhe { n: number; bai: Not[]; t: number; s: number; v: number; /** Sức chèo 0..1, và đà để dành cho nước rút 0..1. */ luc: number; da: number; rut: number; i: number; chuoi: number; dai: number; chuan: number; dung: number; hut: number; xong: number }
export const vanGhe = (n: number, t = -GN.dem): VanGhe => ({ n, bai: baiTrong(n), t, s: 0, v: 0, luc: 0.25, da: 0, rut: 0, i: 0, chuoi: 0, dai: 0, chuan: 0, dung: 0, hut: 0, xong: 0 });
export type ViecGhe = { v: 'cham'; diem: number } | { v: 'hut' } | { v: 'rut' } | { v: 'dich' };
/** Một bước. `go` là các tay trống vừa gõ, `rut` là bấm nước rút. */
export function chayGhe(q: VanGhe, dt: number, go: readonly Ben[], rut: boolean): ViecGhe[] {
  const viec: ViecGhe[] = []; q.t += dt; if (q.t < 0) return viec;
  const truot = () => { q.hut++; q.chuoi = 0; q.luc = Math.max(0, q.luc - 0.12); viec.push({ v: 'hut' }); };
  if (!q.xong) {
    for (const b of go) { const n = q.bai[q.i], d = n ? chamNhip(q.t - n.t) : 0; if (!n || q.t < n.t - 0.3) continue; if (d && n.ben === b) { q.i++; q.dung++; q.chuoi++; q.dai = Math.max(q.dai, q.chuoi); if (d === 3) q.chuan++; q.luc = Math.min(1, q.luc + [0, 0.05, 0.1, 0.15][d]); q.da = Math.min(1, q.da + [0, 0.02, 0.035, 0.06][d]); viec.push({ v: 'cham', diem: d }); } else { q.i++; truot(); } }
    while (q.i < q.bai.length && q.t > q.bai[q.i].t + 0.19) { q.i++; truot(); }
    if (rut && q.da >= 1 && !q.rut) { q.da = 0; q.rut = 4; viec.push({ v: 'rut' }); }
  }
  q.luc = Math.max(0, q.luc - dt * 0.115); q.rut = Math.max(0, q.rut - dt); const dich = q.xong ? 0 : 2.3 + 3.1 * q.luc + (q.rut ? 1.9 : 0); q.v += (dich - q.v) * Math.min(1, dt * (q.xong ? 0.5 : 1.3)); q.s += q.v * dt;
  if (!q.xong && q.s >= GN.dai) { q.xong = q.t; viec.push({ v: 'dich' }); } return viec;
}
/** Ghe máy: đi tới đâu ở giây `t`, máy nào tính cũng ra như nhau. */
const mayTB = (n: number, k: number) => { const r = xuc(n * 31 + k * 7 + 5); return { v: GN.dai / (39 + r() * 9), p: r() * 6 }; };
export function gheMay(n: number, k: number, t: number): number { if (t <= 0) return 0; const q = mayTB(n, k); return Math.max(0, q.v * (t - 0.8 * (1 - Math.exp(-t / 0.8))) + 2.4 * (Math.sin(t * 0.33 + q.p) - Math.sin(q.p)) * Math.min(1, t / 8)); }
export function mayVeDich(n: number, k: number): number { let t = 30; while (gheMay(n, k, t) < GN.dai && t < 90) t += 0.05; return t; }
export const diemGhe = (q: VanGhe, hang: number) => Math.round((60 * (q.chuan + (q.dung - q.chuan) * 0.6)) / Math.max(1, q.dung + q.hut * 1.5)) + ([40, 25, 12, 0][hang - 1] ?? 0);
