import type { RegionId } from './the-gioi.ts';

/** THỜI TIẾT: may là độ âm u, mua là lượng mưa, suong là sương mù, tất cả từ 0 tới 1. */
export type ThoiTietId = 'nang' | 'may' | 'suong' | 'mua' | 'giong';
export interface ThoiTietKind { id: ThoiTietId; name: string; may: number; mua: number; suong: number; set?: boolean }
export const THOI_TIET: ThoiTietKind[] = [
  { id: 'nang', name: 'Trời đẹp', may: 0, mua: 0, suong: 0 },
  { id: 'may', name: 'Nhiều mây', may: 0.55, mua: 0, suong: 0.12 },
  { id: 'suong', name: 'Sương mù', may: 0.35, mua: 0, suong: 0.85 },
  { id: 'mua', name: 'Mưa rào', may: 0.85, mua: 0.65, suong: 0.35 },
  { id: 'giong', name: 'Giông bão', may: 1, mua: 1, suong: 0.5, set: true },
];
export const thoiTietOf = (id: ThoiTietId) => THOI_TIET.find((t) => t.id === id)!;
/** Tỉ lệ gặp từng loại, theo thứ tự ở trên; vùng nào có tính riêng thì ghi thêm. */
const THUONG = [58, 20, 4, 14, 4];
const VUNG: Partial<Record<RegionId, number[]>> = { 'ban-may': [40, 18, 28, 12, 2], 'mien-tay': [44, 18, 4, 28, 6], 'rung-thap': [42, 20, 16, 18, 4], 'the-thao': [74, 16, 0, 6, 4], 'khung-long': [46, 18, 14, 16, 6], 'pho-bien': [74, 16, 0, 6, 4], bien: [66, 16, 0, 10, 8], vinh: [52, 18, 12, 10, 8], 'doi-che': [50, 18, 20, 12, 0], 'dinh-tuyet': [60, 30, 10, 0, 0], 'doi-cat': [80, 14, 6, 0, 0], 'dao-ngoc': [70, 18, 0, 8, 4], 'dao-trang': [74, 16, 4, 6, 0], 'dao-lua': [30, 40, 30, 0, 0], 'cao-nguyen': [46, 20, 16, 16, 2] };
export function chonThoiTiet(region: RegionId | undefined, roll: number, last: ThoiTietId): ThoiTietId {
  const w = [...(VUNG[region ?? 'lang'] ?? THUONG)];
  // Vừa mưa xong thì trời tạnh, đỡ mưa dầm.
  if (last === 'mua' || last === 'giong') { w[3] = 0; w[4] = 0; }
  let k = roll * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((k -= w[i]) < 0) return THOI_TIET[i].id;
  return 'nang';
}
