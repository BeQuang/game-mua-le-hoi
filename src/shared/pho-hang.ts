import { HANG, type Hang } from '../data/thuong-hieu.ts';
import type { XeId } from '../data/xe.ts';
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
const tron = <X>(a: X[], buoc: number) => { const uoc = (x: number, y: number): number => (y ? uoc(y, x % y) : x); while (uoc(a.length, buoc) > 1) buoc++; return a.map((_, i) => a[(i * buoc) % a.length]); };
const CAO: Record<string, number> = { 'nha-lau': 9, 'nha-ong': 11.5, 'nha-ngoi': 9, 'nha-tret': 4.6, 'nha-lon': 8 };

/**
 * Đổi một phần nhà ống và mọi quầy vỉa hè thành cửa hàng, xe đẩy có thương hiệu.
 * Chạy sau cùng, không đụng tới xúc xắc, nên mọi thứ khác trong thế giới giữ nguyên chỗ.
 */
export function thayPho(items: Item[]) {
  const lon = CUA_HANG.filter((h) => h.phan[0][0] === 'nha-lon'), nho = tron(CUA_HANG.filter((h) => !lon.includes(h)), 11), day = tron(XE_DAY, 7), xong = new Set<Item>(), bo = new Set<Item>();
  const ong = items.filter((i) => i.m.startsWith('sg-nha-') && i.m.length === 8), dat = (a: Item, h: Hang) => { const loai = h.phan[0][0]; a.m = tenHang(h); a.tint = undefined; a.box = [loai === 'nha-lon' ? 11.2 : 5.6, 9, CAO[loai]]; xong.add(a); };
  // Nhà hai gian cần hai nền liền nhau nên chọn chỗ trước, rải đều theo dãy phố.
  const cap = ong.map((a, i) => [a, ong[i + 1]] as const).filter(([a, b]) => b && a.ry === b.ry && Math.hypot(a.x - b.x, a.z - b.z) < 6);
  for (const [k, h] of lon.entries()) {
    const c = cap.slice(Math.floor((k * cap.length) / lon.length)).find(([a, b]) => ![a, b].some((v) => xong.has(v) || bo.has(v))); if (!c) continue;
    c[0].x = (c[0].x + c[1].x) / 2; c[0].z = (c[0].z + c[1].z) / 2; bo.add(c[1]); dat(c[0], h);
  }
  const con = ong.filter((i) => !xong.has(i) && !bo.has(i));
  nho.forEach((h, k) => dat(con[Math.floor(((k + 0.5) * con.length) / nho.length)], h));
  // Vài chiếc xe đạp dựng trước cửa hàng.
  const dap = HANG.find((h) => h.ma === 'thoi-dua')!; [...xong].filter((_, i) => i % 4 === 1).forEach((a) => { const c = Math.cos(a.ry), s = Math.sin(a.ry); items.push({ m: tenHang(dap), x: a.x + 2.1 * c + 6.7 * s, y: a.y, z: a.z - 2.1 * s + 6.7 * c, ry: a.ry + 1.2, s: 1, small: true }); });
  let q = 0;
  for (const i of items) if (i.m === 'quay-via-he') { i.m = tenHang(day[q++ % day.length]); i.tint = undefined; }
  for (let i = items.length - 1; i >= 0; i--) if (bo.has(items[i])) items.splice(i, 1);
}

const XE_HANG: Partial<Record<XeId, string[]>> = {
  'xe-con': ['canh-dieu', 'ca-com', 'la-co', 'nep-nha', 'hat-thoc', 'cuu-dinh', 'ngoc-lan', 'kinh-duong', 'song-ca', 'deo-gio'], taxi: ['chim-sao', 'hoa-gao'],
  'xe-the-thao': ['tran-vu', 'huyen-phong', 'lac-cam', 'nguyet-anh'], 'xe-mui-tran': ['bach-hac', 'en-bac'], 'xe-jeep': ['son-duong', 'kim-quy', 'chau-chau', 'trau-vang'],
  'xe-tai': ['oc-sen-bay', 'voi-con', 'cuu-van'], 'xe-buyt': ['do-ngang', 'dam-dai', 'vanh-non'],
  'xe-tay-ga': ['chuon-kim', 'gio-nom', 'dom-dom', 'guoc-moc', 'se-nau', 'de-men', 've-sau', 'ngua-go', 'chop-be', 'oi', 'ong-tho'],
};
const soXe = new Map(Object.entries(XE_HANG).map(([id, l]) => [id, l.map((ma) => HANG.findIndex((h) => h.ma === ma && XE_CO.includes(h.loai)))]));
/** Các hãng làm loại xe này; loại không có hãng nào thì dùng mô hình riêng của game. */
export const hangXe = (id: XeId) => soXe.get(id);
