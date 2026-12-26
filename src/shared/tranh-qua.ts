/** Tranh Quà Noel: xe tuần lộc bay rải quà. Đường bay và chỗ rơi tính từ số lượt, nên máy nào cũng thấy giống nhau mà không cần máy chủ. */
export const SAN_QUA = { x: 194, z: -590, r: 22, /** Xe bay cao bao nhiêu so với sân. */ cao: 13 };
export const TQ = { giay: 80, nhip: 0.85, roi: 2.6, nam: 9, cham: 1.35, vang: 0.12, than: 0.2 };
export type LoaiQua = 'thuong' | 'vang' | 'than';
export const DIEM_QUA: Record<LoaiQua, number> = { thuong: 1, vang: 3, than: -2 };
export interface Qua { i: number; t: number; x: number; z: number; loai: LoaiQua; mau: number }

const xucXac = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Vị trí xe tuần lộc ở giây `t` của lượt `n`, tính từ giữa sân. */
export function xeBay(n: number, t: number) {
  const r = xucXac(n + 77), a = r() * 6.28, b = r() * 6.28, d = SAN_QUA.r * 0.8, x = d * Math.sin(0.43 * t + a), z = d * Math.sin(0.61 * t + b), vx = 0.43 * Math.cos(0.43 * t + a), vz = 0.61 * Math.cos(0.61 * t + b);
  return { x, z, ry: Math.atan2(vx, vz) };
}
export const SO_QUA = Math.floor((TQ.giay - TQ.roi - 3) / TQ.nhip);
export function rai(n: number): Qua[] {
  const r = xucXac(n);
  return Array.from({ length: SO_QUA }, (_, i) => {
    const t = 1.5 + i * TQ.nhip, xe = xeBay(n, t), a = r() * 6.28, d = r() * 5, u = r(), loai: LoaiQua = i % 24 === 23 || u < TQ.vang ? 'vang' : u < TQ.vang + TQ.than ? 'than' : 'thuong';
    let x = xe.x + Math.sin(a) * d, z = xe.z + Math.cos(a) * d; const xa = Math.hypot(x, z), het = SAN_QUA.r - 1.5; if (xa > het) { x *= het / xa; z *= het / xa; }
    return { i, t, x: SAN_QUA.x + x, z: SAN_QUA.z + z, loai, mau: Math.floor(r() * 5) };
  });
}
/** Độ cao của món quà so với mặt đất ở giây `t`; null là chưa thả hoặc đã tan. */
export function caoQua(q: Qua, t: number): number | null { const d = t - q.t; return d < 0 || d > TQ.roi + TQ.nam ? null : d < TQ.roi ? SAN_QUA.cao * (1 - d / TQ.roi) : 0; }
/** Quà đã nhặt, gói thành chữ để gửi cho bạn bè. */
export const goi = (s: ReadonlySet<number>) => { let t = ''; for (let i = 0; i < SO_QUA; i += 5) { let v = 0; for (let k = 0; k < 5; k++) if (s.has(i + k)) v |= 1 << k; t += v.toString(32); } return t; };
export const moGoi = (t: string) => { const s = new Set<number>(); for (let i = 0; i < Math.min(t.length, Math.ceil(SO_QUA / 5)); i++) { const v = parseInt(t[i], 32) || 0; for (let k = 0; k < 5; k++) if (v & (1 << k)) s.add(i * 5 + k); } return s; };
