/** Nông trại Dì Tư ở Miền Tây: luống đất, giống cây, giá chợ lên xuống theo ngày. */
export interface Cay { id: string; name: string; /** Tiền một gói hạt đủ gieo một luống. */ giong: number; /** Số giây chơi từ lúc gieo tới lúc chín nếu đủ nước. */ lon: number; /** Giá một giỏ lúc chợ bình thường. */ gia: number }
export const CAY: Cay[] = [
  { id: 'rau', name: 'Cải ngọt', giong: 1, lon: 100, gia: 3 }, { id: 'lua', name: 'Lúa nếp', giong: 2, lon: 210, gia: 6 }, { id: 'bap', name: 'Bắp ngọt', giong: 2, lon: 270, gia: 7 },
  { id: 'ca-chua', name: 'Cà chua', giong: 3, lon: 360, gia: 10 }, { id: 'dua-hau', name: 'Dưa hấu', giong: 4, lon: 480, gia: 14 }, { id: 'huong-duong', name: 'Hướng dương', giong: 5, lon: 600, gia: 18 }, { id: 'thanh-long', name: 'Thanh long', giong: 7, lon: 840, gia: 26 },
];
export const cayOf = (id: string) => CAY.find((c) => c.id === id);
export const TRAI = { x: -500, z: -130 };
export const LUONG: [number, number][] = Array.from({ length: 12 }, (_, i) => [-514 + (i % 4) * 6, -134 + Math.floor(i / 4) * 5]);
export const CAN = { x: -500, z: -150 }, CHO = { x: 324, z: -11 }, GIENG = { x: -487, z: -121 }, BOM = { x: -520.5, z: -129 }, KHO_THOC = { x: -478, z: -134 };
/** Mở thêm luống: giá tăng dần. Ban đầu có bốn luống. */
export const LUONG_DAU = 4, moGia = (mo: number) => 6 + (mo - LUONG_DAU) * 3, BOM_GIA = 55, LAO_NONG = 25;
/** Tưới một lần đủ ẩm cho bao nhiêu phần của cả vụ. */
export const AM = 0.5;
/** Hôm nay chợ trả cao hay thấp: 0,7 tới 1,5 lần giá thường. */
export function heGia(ngay: number, id: string): number { const i = CAY.findIndex((c) => c.id === id), s = Math.sin((ngay + 1) * 12.9898 + i * 78.233) * 43758.5453; return 0.7 + 0.8 * (s - Math.floor(s)); }
/** Vựa Dì Tư ở ngay ruộng nên trả thấp hơn Chợ Bến Thành một chút. */
export const giaNong = (ngay: number, id: string, cho: boolean) => Math.max(1, Math.round(cayOf(id)!.gia * heGia(ngay, id) * (cho ? 1 : 0.8)));
