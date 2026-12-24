/** Băng Vịt Vàng chiếm tám góc trên khắp thế giới; dùng súng nước giành lại từng nơi. */
export interface GocVit { id: string; name: string; x: number; z: number; /** Khó dần từ 1 tới 4. */ kho: 1 | 2 | 3 | 4; trum: string; xu: number; loi: string }
export const GOC_VIT: GocVit[] = [
  { id: 'cua-o', name: 'Bãi Cỏ Cửa Ô', x: 220, z: -92, kho: 1, trum: 'Vịt Lộn Xộn', xu: 10, loi: 'Bãi cỏ này giờ là ao nhà của tụi vịt!' },
  { id: 'pho-co', name: 'Sân Chơi Phố Cổ', x: 344, z: 292, kho: 1, trum: 'Vịt Quay', xu: 10, loi: 'Muốn thả đèn hả? Hỏi tụi vịt trước đã!' },
  { id: 'bien', name: 'Mỏm Cát Bãi Biển', x: -244, z: 305, kho: 2, trum: 'Vịt Biển', xu: 12, loi: 'Cát này của vịt, sóng này cũng của vịt!' },
  { id: 'ban-may', name: 'Sân Nhà Rông', x: 26, z: -300, kho: 2, trum: 'Vịt Trời', xu: 12, loi: 'Trên núi mát, vịt ở luôn không về!' },
  { id: 'thap-co', name: 'Khoảng Trống Tháp Cổ', x: -239, z: -214, kho: 3, trum: 'Vịt Xiêm', xu: 15, loi: 'Tháp cổ cũng phải đội mũ vịt!' },
  { id: 'cao-nguyen', name: 'Gò Đất Đỏ', x: -653, z: -198, kho: 3, trum: 'Vịt Bầu', xu: 15, loi: 'Voi to thì to, vịt đông hơn!' },
  { id: 'dao-ngoc', name: 'Bãi Dừa Đảo Ngọc', x: 574, z: 474, kho: 3, trum: 'Vịt Đẹt', xu: 15, loi: 'Khu nghỉ dưỡng này đã có vịt đặt trước!' },
  { id: 'cang', name: 'Kho Trống Cảng Rồng', x: 692, z: 62, kho: 4, trum: 'Đại Ca Vịt Cồ', xu: 20, loi: 'Tới được đây thì giỏi. Nhưng về thì ướt!' },
];
export const gocVitOf = (id: string) => GOC_VIT.find((g) => g.id === id);
/** Bao cát để núp quanh tượng vịt: lệch x, z và hướng. */
export const BAO_CAT: [number, number, number][] = [[-6, 4.5, 0.3], [6.5, 3.6, -0.4], [0.4, 8.6, 0], [-8.4, -4, 1.4], [8, -5, -1.2], [0, -8, 0.1]];
/** Mỗi đợt bao nhiêu vịt, theo độ khó; đợt cuối có thêm trùm. */
export const DOT = (kho: number) => [2 + kho, 4 + kho, 2 + kho];
export const VIT = { kho: 6, xa: 46, mau: 7, trum: 46 };
