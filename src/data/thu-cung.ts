/** THÚ CƯNG: nhận nuôi ở đâu, giá bao nhiêu, có tài gì. Thêm con mới thì cần ba mô hình `<model>-than`, `-chan`, `-duoi`. */
export type ThuId = 'cho' | 'meo' | 'vit' | 'nghe' | 'long';
export interface Thu { id: ThuId; name: string; loai: string; note: string; tai: string; x: number; z: number; price: number; /** Chỗ gắn chân [x, y, z] và gốc đuôi. */ chan: [number, number, number][]; duoi: [number, number, number]; run?: number; swim?: number; chao: string[] }
const four = (x: number, y: number, z0: number, z1: number): [number, number, number][] => [[x, y, z0], [-x, y, z0], [x, y, z1], [-x, y, z1]];
export const THU: Thu[] = [
  { id: 'cho', name: 'Vàng', loai: 'Chó', note: 'Chó cỏ mừng chủ nhất làng', tai: 'Đánh hơi thấy chim Lạc ở gần thì sủa và chỉ hướng', x: 330, z: 88, price: 10, chan: four(0.1, 0.34, 0.15, -0.27), duoi: [0, 0.52, -0.36], chao: ['Gâu! Gâu gâu!', 'Vàng ngoáy đuôi tít thò lò.', 'Vàng liếm tay bạn, ướt nhẹp.'] },
  { id: 'meo', name: 'Mun', loai: 'Mèo', note: 'Mèo mun Hội An, tối đi đâu không ai biết', tai: 'Lâu lâu tha về cho bạn vài xu', x: 263, z: 321, price: 12, chan: four(0.065, 0.25, 0.1, -0.22), duoi: [0, 0.36, -0.29], chao: ['Meo...', 'Mun dụi đầu vào chân bạn rồi giả bộ không quen.', 'Mun gừ gừ khe khẽ.'] },
  { id: 'vit', name: 'Bầu', loai: 'Vịt', note: 'Vịt bầu chợ nổi Cái Răng, đeo nơ xanh rất điệu', tai: 'Bạn bơi nhanh hơn 35% và lặn cùng bạn', x: -290, z: 66, price: 14, chan: [[0.075, 0.16, 0], [-0.075, 0.16, 0]], duoi: [0, 0.36, -0.25], swim: 1.35, chao: ['Cạp cạp cạp!', 'Bầu vỗ cánh phành phạch, bụi bay mù mịt.', 'Bầu rỉa nơ cho ngay ngắn.'] },
  { id: 'nghe', name: 'Sữa', loai: 'Nghé', note: 'Nghé con Sa Pa, trốn mẹ đi chơi suốt', tai: 'Chạy bộ nhanh hơn 12% vì phải đuổi theo nó', x: -14, z: -262, price: 18, chan: four(0.16, 0.48, 0.24, -0.36), duoi: [0, 0.82, -0.56], run: 1.12, chao: ['Nghé ọ!', 'Sữa húc nhẹ một cái, đòi ăn cỏ.', 'Sữa nhảy cẫng lên bốn chân.'] },
  { id: 'long', name: 'Rột', loai: 'Khủng long con', note: 'Nhóc mê ăn nhất ổ, bụng lúc nào cũng kêu rột rột', tai: 'Chạy bộ nhanh hơn 18%, đi đâu cũng muốn đua với bạn', x: -806, z: -632, price: 25, chan: [[0.13, 0.3, 0.02], [-0.13, 0.3, 0.02]], duoi: [0, 0.42, -0.3], run: 1.18, chao: ['Grừ! (nghe giống tiếng ợ)', 'Rột liếm bạn từ cằm lên trán.', 'Rột gầm thật to. Một con bướm bay đi, không vội lắm.'] },
];
export const thuOf = (id: string | undefined) => THU.find((t) => t.id === id);
/** Mèo Mun: cứ bấy nhiêu giây chơi thì tha về bấy nhiêu xu. */
export const THA_GIAY = 150, THA_XU = 3;
