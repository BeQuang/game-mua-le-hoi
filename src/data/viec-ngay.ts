/** VIỆC MỖI NGÀY: mỗi ngày trong game bốc ba việc nhỏ. Thêm loại việc, sửa số lần và tiền thưởng ở đây. */
export type ViecNgay = 'chuyen' | 'dua' | 'tro' | 'ca' | 'giup' | 'bay';
export const VIEC_NGAY: Record<ViecNgay, { name: (n: number) => string; note: string; n: [number, number] }> = {
  chuyen: { name: (n) => `Chạy ${n} chuyến theo xe`, note: 'Lên xe taxi, xe tải, thuyền, máy bay rồi bấm J', n: [2, 3] },
  dua: { name: () => 'Đua về hạng ba trở lên', note: 'Các đường đua có trong điện thoại', n: [1, 1] },
  tro: { name: (n) => `Chơi ${n} trò chơi`, note: 'Trò nào cũng được, có điểm là tính', n: [2, 3] },
  ca: { name: (n) => `Câu ${n} con cá`, note: 'Đứng ở bờ nước bất kỳ rồi bấm E', n: [3, 5] },
  giup: { name: () => 'Giúp một người dọc đường', note: 'Cứ đi dạo, thế nào cũng gặp chuyện', n: [1, 1] },
  bay: { name: (n) => `Bay xe qua dốc ${n} lần`, note: 'Bay từ 14 mét trở lên và đáp an toàn', n: [2, 3] },
};
/** Thưởng mỗi việc, và thưởng thêm khi xong cả ba. */
export const NGAY_XU = 7, NGAY_DU = 12;
/** Ba việc của ngày thứ `d`, lần nào mở lại cũng ra đúng ba việc đó. */
export function viecNgay(d: number): { k: ViecNgay; n: number }[] {
  let s = (d * 7919 + 13) % 233280;
  const roll = () => (s = (s * 9301 + 49297) % 233280) / 233280, left = Object.keys(VIEC_NGAY) as ViecNgay[], out: { k: ViecNgay; n: number }[] = [];
  while (out.length < 3) { const k = left.splice(Math.floor(roll() * left.length), 1)[0], [a, b] = VIEC_NGAY[k].n; out.push({ k, n: a + Math.floor(roll() * (b - a + 1)) }); }
  return out;
}
