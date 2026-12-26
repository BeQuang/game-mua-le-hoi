import { SEA } from '../data/the-gioi.ts';

/** MÙA NƯỚC NỔI ở Miền Tây: mặt nước trong vùng dâng lên, thoải dần ra rìa. `up` là mức dâng hiện tại tính bằng mét. */
export const LUT = { x: -355, z: 20, trong: 125, ngoai: 190, up: 0 };
/** Dâng hết cỡ: ngập trên nền nhà chừng mét tư, vừa đủ để thuyền chạy qua cả mặt cầu. */
export const LUT_CAO = 3.95;
/** Phần mức dâng còn lại ở điểm này, 1 ở giữa vùng và 0 ở ngoài rìa. */
export function phanLut(x: number, z: number): number {
  const d = Math.hypot(x - LUT.x, z - LUT.z);
  if (d >= LUT.ngoai) return 0;
  if (d <= LUT.trong) return 1;
  const k = (LUT.ngoai - d) / (LUT.ngoai - LUT.trong);
  return k * k * (3 - 2 * k);
}
/** Mặt nước ở điểm này đang cao hơn bình thường bao nhiêu mét. */
export const dang = (x: number, z: number) => (LUT.up > 0 ? LUT.up * phanLut(x, z) : 0);
export const matNuoc = (x: number, z: number) => SEA + dang(x, z);
