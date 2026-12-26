import { HANG, type Hang } from '../data/thuong-hieu.ts';
import type { Item } from './xay-dung.ts';

/** Tên mô hình của một món thương hiệu trong danh sách đồ vật: `hang:loai/ma`. */
export const tenHang = (h: Hang) => `hang:${h.loai}/${h.ma}`;
const theoTen = new Map(HANG.map((h, i) => [tenHang(h), i]));
export const soHang = (m: string) => theoTen.get(m) ?? -1;
export const laHang = (m: string) => m.startsWith('hang:');
const XE_CO = ['o-to-sang', 'o-to-pho-thong', 'xe-may', 'van-tai'];
/** Cửa hàng trong nhà và xe đẩy trên vỉa hè; xe cộ thì chạy ngoài đường nên không tính. */
export const CUA_HANG = HANG.filter((h) => h.phan[0][0].startsWith('nha-')), XE_DAY = HANG.filter((h) => !XE_CO.includes(h.loai) && !h.phan[0][0].startsWith('nha-'));
/** Xáo đều để mười loại hàng nằm xen kẽ dọc phố. */
const tron = <X>(a: X[], buoc: number) => a.map((_, i) => a[(i * buoc) % a.length]);
const CAO: Record<string, number> = { 'nha-lau': 9, 'nha-ong': 11.5, 'nha-ngoi': 9, 'nha-tret': 4.6, 'nha-lon': 8 };

/**
 * Đổi một phần nhà ống và mọi quầy vỉa hè thành cửa hàng, xe đẩy có thương hiệu.
 * Chạy sau cùng, không đụng tới xúc xắc, nên mọi thứ khác trong thế giới giữ nguyên chỗ.
 */
export function thayPho(items: Item[]) {
  const nha = tron(CUA_HANG, 17), day = tron(XE_DAY, 7), bo = new Set<Item>();
  const ong = items.filter((i) => i.m.startsWith('sg-nha-') && i.m.length === 8);
  let k = 0;
  for (let i = 0; i < ong.length && k < nha.length; i++) {
    const a = ong[i], b = ong[i + 1], ke = b && a.ry === b.ry && Math.hypot(a.x - b.x, a.z - b.z) < 6;
    // Nhà rộng hai gian cần hai nền liền nhau; chỗ lẻ thì lấy cửa hàng một gian kế tiếp.
    let n = k; if (!ke) while (n < nha.length && nha[n].phan[0][0] === 'nha-lon') n++;
    if (n >= nha.length) continue;
    [nha[k], nha[n]] = [nha[n], nha[k]]; const h = nha[k++], loai = h.phan[0][0], lon = loai === 'nha-lon';
    if (lon) { a.x = (a.x + b.x) / 2; a.z = (a.z + b.z) / 2; bo.add(b); i++; }
    a.m = tenHang(h); a.tint = undefined; a.box = [lon ? 11.2 : 5.6, 9, CAO[loai]];
    i++; // chừa một căn nhà dân xen giữa
  }
  let q = 0;
  for (const i of items) if (i.m === 'quay-via-he') { i.m = tenHang(day[q++ % day.length]); i.tint = undefined; }
  for (let i = items.length - 1; i >= 0; i--) if (bo.has(items[i])) items.splice(i, 1);
}
