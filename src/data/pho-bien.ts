/** Phố Biển Đèn Màu: đại lộ hướng tây nhìn ra biển, khách sạn viền đèn ống, nhà bowling và quán game thùng. */
export const PB = { x: -810, z: 60, r: 132, /** Ba đường dọc, ba đường ngang. */ doc: [-858, -800, -742], ngang: [-30, 50, 130] } as const;
/** Khách sạn mặt biển: mô hình, z, cao, màu sơn, tên trên bảng đèn, màu chữ. */
export const KHACH_SAN: [string, number, number, string, string, string][] = [
  ['ks-bien-a', -11, 10.5, '#f9bfd0', 'SAO BIỂN', '#ff5fa8'], ['ks-bien-c', 10, 17.1, '#d6c4f4', 'TRĂNG MẬT', '#c79bff'], ['ks-bien-b', 31, 13.8, '#aee6da', 'CÁ HEO', '#38d6e8'],
  ['ks-bien-b', 69, 13.8, '#ffd9a8', 'HẢI ÂU', '#ffb347'], ['ks-bien-a', 90, 10.5, '#b4dcf7', 'SÓNG XANH', '#58b8ff'],
];
/** Nhà phố thấp: x, z, hướng (1 quay mặt sang đông, -1 sang tây). */
export const NHA_PB: [number, number, 1 | -1][] = [
  ...[-15, -3, 9, 21, 35].map((z): [number, number, 1] => [-816, z, 1]), ...[64, 76, 88].map((z): [number, number, 1] => [-816, z, 1]),
  ...[10, 22, 35].map((z): [number, number, -1] => [-784.5, z, -1]), ...[-15, -3, 9, 21, 35].map((z): [number, number, 1] => [-757.5, z, 1]),
  ...[64, 76, 88, 100, 114].map((z): [number, number, -1] => [-784.5, z, -1]), ...[64, 76, 88, 100, 114].map((z): [number, number, 1] => [-757.5, z, 1]),
];
/** Nhà bowling: giữa nhà, cửa quay ra đại lộ (hướng tây). Ba làn chạy vào trong. */
export const BOWLING = { x: -835.4, z: 114, w: 13.4, d: 26.4 };
/** Quán game thùng: cửa quay sang tây, nhìn ra đường giữa. */
export const QUAN_GAME = { x: -786, z: -13, w: 14.4, d: 10.4 };
/** Sáu tủ game: chỗ đứng tính theo hệ của quán (x ngang, z sâu, 0 là giữa, +z là cửa), góc quay. */
export const TU_GAME: { id: 'ran-san-moi' | 'xep-gach' | 'pha-gach'; ten: string; mau: string; x: number; z: number; ry: number }[] = [
  { id: 'xep-gach', ten: 'Xếp Gạch', mau: '#e8425a', x: -4.6, z: -4.1, ry: 0 }, { id: 'ran-san-moi', ten: 'Rắn Săn Mồi', mau: '#2fae5f', x: 0, z: -4.1, ry: 0 }, { id: 'pha-gach', ten: 'Phá Gạch', mau: '#2f7fe0', x: 4.6, z: -4.1, ry: 0 },
];
/** Cầu tàu chạy ra biển về phía tây: bắt đầu, số đoạn 10 m, cao độ mặt sàn. */
export const CAU_TAU = { x: -884, z: 50, doan: 6, y: 1.7 };
/** Đổi từ hệ của một nhà quay mặt sang tây ra toạ độ thế giới. */
export const tuNha = (n: { x: number; z: number }, x: number, z: number): [number, number] => [n.x - z, n.z + x];
