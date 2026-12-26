import { RUNWAY } from './the-gioi.ts';

/** XE CỘ: thông số lái và chỗ đậu sẵn trong thế giới. Đơn vị mét, giây. Mũi xe hướng +z. */
export type XeId = 'van-truot' | 'ba-sung' | 'xe-mui-tran' | 'xe-con' | 'xe-the-thao' | 'xe-jeep' | 'xe-cong-an' | 'taxi' | 'xe-tai' | 'xe-buyt' | 'xe-tay-ga' | 'xich-lo' | 'xe-lam' | 'ca-no' | 'ghe-ba-la' | 'ghe-hang' | 'thuyen-rong' | 'moto-nuoc' | 'xuong-cuu-ho' | 'thuyen-vit' | 'ghe-ngo' | 'can-dau-van' | 'may-bay' | 'truc-thang' | 'dieu-luon' | 'xe-trang' | 'xe-cuu-thuong' | 'xe-cuu-hoa' | 'khinh-khi-cau' | 'xe-dia-hinh' | 'xe-truot-tuyet' | 'xe-dien' | 'voi' | 'ngua' | 'bach-ma' | 'xe-vit' | 'dia-bay' | 'xe-loa';
export type Way = 'bo' | 'nuoc' | 'bay' | 'len-thang' | 'luon';
export interface XeSpec {
  name: string; way: Way; model: string;
  /** Tốc độ tối đa, sức kéo, độ gắt khi bẻ lái. */
  top: number; pull: number; turn: number;
  /** Ra ngoài đường nhựa còn chạy được mấy phần tốc độ. */
  rough: number;
  /** Nửa dài và nửa rộng để tính va chạm. */
  long: number; half: number;
  /** Chỗ ngồi [x, y, z]; bỏ trống là ngồi kín trong xe. */
  seat?: [number, number, number]; pose?: 'ngoi' | 'lai' | 'dung' | 'nam' | 'cuoi';
  wheels?: { model: 'banh-xe' | 'banh-to' | 'banh-trang'; at: [number, number, number][] };
  /** Vật cưỡi bốn chân: tên mô hình thân, đùi và cẳng gập theo nước chạy. */
  chan?: string;
  /** Khớp hông của vật cưỡi: lệch ngang, cao, trước, sau, và từ hông tới gối. Bỏ trống là cỡ ngựa. */
  khop?: { x: number; y: number; truoc: number; sau: number; goi: number };
  /** Tay chèo ngồi từng cặp: vị trí z của mỗi hàng, mái chèo khua theo tốc độ. */
  cheo?: number[];
  spin?: { model: string; at: [number, number, number]; axis: 'y' | 'z' };
  paint?: string[]; /** Máy quay lùi thêm bao xa. */ view: number;
  /** Tiếng máy: cao độ, 0 là không có máy. */ hum: number;
}
const four = (x: number, zf: number, zb: number, y = 0.36): [number, number, number][] => [[x, y, zf], [-x, y, zf], [x, y, zb], [-x, y, zb]];
const CAR = { way: 'bo' as Way, long: 2.1, half: 0.95, rough: 0.55, view: 9, hum: 70 };
const PAINT = ['#d9483b', '#2f7fd6', '#f2f0ea', '#3a3d46', '#ffb02e', '#3f9f6a', '#8a6fd0', '#e88aa8', '#6fb8c9'];
export const XE: Record<XeId, XeSpec> = {
  'xe-con': { ...CAR, name: 'Xe con', model: 'xe-con', top: 27, pull: 9, turn: 1.9, wheels: { model: 'banh-xe', at: four(0.88, 1.3, -1.3) }, paint: PAINT },
  taxi: { ...CAR, name: 'Taxi', model: 'xe-con', top: 27, pull: 9, turn: 1.9, wheels: { model: 'banh-xe', at: four(0.88, 1.3, -1.3) }, paint: ['#3fae5a', '#f2f0ea', '#ffcf3f'] },
  'xe-the-thao': { ...CAR, name: 'Xe thể thao Tia Chớp', model: 'xe-the-thao', top: 42, pull: 15, turn: 2.1, rough: 0.4, wheels: { model: 'banh-xe', at: four(0.92, 1.4, -1.35) }, paint: ['#e8302a', '#ffd23f', '#2fb8d6', '#6d3fd0'], hum: 95 },
  'xe-mui-tran': { ...CAR, name: 'Xe mui trần Nha Trang', model: 'xe-mui-tran', top: 36, pull: 12, turn: 2, rough: 0.45, long: 2.35, seat: [0.38, 0.12, -0.34], pose: 'ngoi', wheels: { model: 'banh-xe', at: four(0.9, 1.42, -1.42) }, paint: ['#ff7fae', '#4fcfd8', '#f6e3b0', '#ff8a5a', '#a98bff'], hum: 66 },
  'xe-jeep': { ...CAR, name: 'Xe jeep vượt đồi', model: 'xe-jeep', top: 25, pull: 11, turn: 1.9, rough: 0.92, wheels: { model: 'banh-to', at: four(0.9, 1.25, -1.25, 0.48) }, paint: ['#7a8a4a', '#c98f4e', '#4f6f8a'], hum: 60 },
  'xe-cong-an': { ...CAR, name: 'Xe tuần tra', model: 'xe-cong-an', top: 32, pull: 11, turn: 2, wheels: { model: 'banh-xe', at: four(0.88, 1.3, -1.3) }, paint: ['#f4f4f0'] },
  'xe-tai': { ...CAR, name: 'Xe tải', model: 'xe-tai', top: 21, pull: 6, turn: 1.3, long: 3.4, half: 1.1, view: 13, wheels: { model: 'banh-to', at: [[0.95, 0.48, 2.1], [-0.95, 0.48, 2.1], [0.95, 0.48, -2.2], [-0.95, 0.48, -2.2]] }, paint: ['#2f7fd6', '#3f9f6a', '#d9843b'], hum: 45 },
  'xe-buyt': { ...CAR, name: 'Xe buýt', model: 'xe-buyt', top: 20, pull: 5.5, turn: 1.2, long: 4.3, half: 1.2, view: 15, wheels: { model: 'banh-to', at: [[1.05, 0.48, 2.9], [-1.05, 0.48, 2.9], [1.05, 0.48, -2.7], [-1.05, 0.48, -2.7]] }, paint: ['#e8882e', '#3fae5a', '#d9483b'], hum: 42 },
  'xe-cuu-thuong': { ...CAR, name: 'Xe cứu thương', model: 'xe-cuu-thuong', top: 30, pull: 10, turn: 1.8, long: 2.5, half: 1, view: 10.5, wheels: { model: 'banh-xe', at: four(0.92, 1.6, -1.55) }, paint: ['#f7f7f4'], hum: 62 },
  'xe-cuu-hoa': { ...CAR, name: 'Xe cứu hoả', model: 'xe-cuu-hoa', top: 26, pull: 7.5, turn: 1.4, long: 3.5, half: 1.15, view: 13.5, wheels: { model: 'banh-to', at: [[1.0, 0.48, 2.25], [-1.0, 0.48, 2.25], [1.0, 0.48, -2.1], [-1.0, 0.48, -2.1]] }, paint: ['#e02a22'], hum: 44 },
  'xe-trang': { ...CAR, name: 'Xe tự hành mặt trăng', model: 'xe-trang', top: 17, pull: 9, turn: 2.2, rough: 1, long: 1.5, half: 0.95, view: 9, seat: [0.36, 0.46, -0.1], pose: 'ngoi', wheels: { model: 'banh-trang', at: four(1, 1.12, -1.12, 0.48) }, paint: ['#d9483b'], hum: 40 },
  'xe-dia-hinh': { ...CAR, name: 'Xe địa hình bốn bánh', model: 'xe-dia-hinh', top: 27, pull: 13, turn: 2.4, rough: 1, long: 1.1, half: 0.6, view: 8, seat: [0, 0.36, -0.2], pose: 'lai', wheels: { model: 'banh-to', at: four(0.56, 0.72, -0.66, 0.4) }, paint: ['#e8882e', '#d9483b', '#3f9f6a', '#2f7fd6'], hum: 105 },
  'xe-truot-tuyet': { ...CAR, name: 'Xe trượt tuyết', model: 'xe-truot-tuyet', top: 32, pull: 13, turn: 2.2, rough: 1, long: 1.4, half: 0.55, view: 8, seat: [0, 0.3, -0.25], pose: 'lai', paint: ['#d9483b', '#2f7fd6', '#ffd23f'], hum: 98 },
  'xe-dien': { ...CAR, name: 'Xe điện', model: 'xe-dien', top: 15, pull: 6, turn: 2, rough: 0.8, long: 1.6, half: 0.75, view: 8.5, seat: [-0.36, 0.26, -0.24], pose: 'ngoi', wheels: { model: 'banh-xe', at: four(0.66, 1.05, -1.05, 0.34) }, paint: ['#2fb8a6', '#f2f0ea', '#ffb02e'], hum: 30 },
  'van-truot': { ...CAR, name: 'Ván trượt', model: 'vt-van', top: 15, pull: 7, turn: 2.8, rough: 0.35, long: 0.6, half: 0.35, view: 7, seat: [0, 0.13, 0], pose: 'dung', paint: ['#ff5fa8', '#38d6e8', '#ffb347', '#8f6bff'], hum: 0 },
  'ba-sung': { ...CAR, name: 'Khủng long ba sừng', model: 'kl-ba-sung', chan: 'kl-ba-sung', khop: { x: 0.52, y: 1.35, truoc: 0.72, sau: -0.95, goi: 0.6 }, top: 13, pull: 6, turn: 1.6, rough: 1, long: 2.3, half: 1, view: 10.5, seat: [0, 2.12, -0.15], pose: 'cuoi', hum: 0 },
  voi: { ...CAR, name: 'Voi buôn', model: 'voi', top: 8, pull: 4, turn: 1.3, rough: 1, long: 1.7, half: 0.9, view: 10, seat: [0, 2.42, -0.15], pose: 'ngoi', hum: 0 },
  ngua: { ...CAR, name: 'Ngựa nâu', model: 'ngua', chan: 'ngua', top: 14, pull: 7, turn: 2.6, rough: 1, long: 1.2, half: 0.5, view: 8, seat: [0, 1.05, -0.02], pose: 'cuoi', hum: 0 },
  'bach-ma': { ...CAR, name: 'Bạch mã', model: 'ngua-trang', chan: 'ngua-trang', top: 18, pull: 9, turn: 2.8, rough: 1, long: 1.2, half: 0.5, view: 8, seat: [0, 1.05, -0.02], pose: 'cuoi', hum: 0 },
  'xe-vit': { ...CAR, name: 'Xe Vịt', model: 'xe-vit', top: 33, pull: 13, turn: 2.3, rough: 0.9, long: 1.8, half: 0.95, view: 9, seat: [0, 0.62, -0.62], pose: 'ngoi', wheels: { model: 'banh-xe', at: four(0.84, 1.1, -1.2) }, paint: ['#ffd21f'], hum: 88 },
  'xe-tay-ga': { ...CAR, name: 'Xe tay ga', model: 'xe-tay-ga', top: 24, pull: 10, turn: 2.5, rough: 0.7, long: 0.9, half: 0.4, view: 7, seat: [0, 0.14, -0.08], pose: 'lai', paint: PAINT, hum: 110 },
  'xich-lo': { ...CAR, name: 'Xích lô', model: 'xich-lo', top: 11, pull: 4, turn: 2, rough: 0.7, long: 1.3, half: 0.6, view: 7, seat: [0, 0.44, -0.8], pose: 'lai', paint: ['#d9483b', '#2f7fd6', '#3f9f6a'], hum: 0 },
  'xe-lam': { ...CAR, name: 'Xe lam', model: 'xe-lam', top: 17, pull: 6, turn: 2, rough: 0.7, long: 1.7, half: 0.8, view: 8, paint: ['#ffb02e', '#3f9f6a', '#d9483b'], hum: 85 },
  'ca-no': { name: 'Ca nô', way: 'nuoc', model: 'ca-no', top: 27, pull: 8, turn: 1.5, rough: 1, long: 2.8, half: 1.1, view: 10, seat: [0, 0.05, -0.55], pose: 'ngoi', paint: ['#f2f0ea', '#d9483b', '#2f7fd6'], hum: 65 },
  'xuong-cuu-ho': { name: 'Xuồng cứu hộ', way: 'nuoc', model: 'xuong-cuu-ho', top: 22, pull: 11, turn: 1.9, rough: 1, long: 2.3, half: 1.15, view: 10, seat: [0, -0.33, -1.25], pose: 'ngoi', paint: ['#f2701d'], hum: 72 },
  'thuyen-vit': { name: 'Thuyền đạp vịt', way: 'nuoc', model: 'thuyen-vit', top: 15, pull: 5, turn: 1.8, rough: 1, long: 1.7, half: 1.4, view: 9, seat: [0.5, 0.1, -0.55], pose: 'ngoi', paint: ['#ffffff', '#ffd21f', '#ffb3cf'], hum: 0 },
  'ghe-ngo': { name: 'Ghe ngo Rắn Thần', way: 'nuoc', model: 'gn-ghe-nho', top: 25, pull: 7, turn: 1.25, rough: 1, long: 6.2, half: 0.75, view: 15, seat: [0, 0.34, -4.1], pose: 'dung', cheo: [-2.4, -0.8, 0.8, 2.4], paint: ['#d8322c', '#2f8fd6', '#ffb52e', '#3f9f5a'], hum: 0 },
  'moto-nuoc': { name: 'Mô tô nước', way: 'nuoc', model: 'moto-nuoc', top: 32, pull: 12, turn: 2.2, rough: 1, long: 1.4, half: 0.5, view: 8, seat: [0, 0.1, -0.3], pose: 'lai', paint: ['#ffd23f', '#e6478f', '#3fc0c9'], hum: 100 },
  'ghe-ba-la': { name: 'Ghe tam bản', way: 'nuoc', model: 'ghe-ba-la', top: 9, pull: 4, turn: 1.3, rough: 1, long: 2.8, half: 0.9, view: 8, seat: [0, 0.12, -1.6], pose: 'dung', hum: 0 },
  'ghe-hang': { name: 'Ghe chợ nổi', way: 'nuoc', model: 'ghe-hang', top: 13, pull: 4, turn: 1, rough: 1, long: 3.8, half: 1.3, view: 11, seat: [0, 0.3, -2.9], pose: 'dung', hum: 50 },
  'thuyen-rong': { name: 'Thuyền rồng', way: 'nuoc', model: 'thuyen-rong', top: 17, pull: 5, turn: 1, rough: 1, long: 6.5, half: 0.8, view: 14, seat: [0, 0.15, -4.6], pose: 'dung', hum: 0 },
  'can-dau-van': { name: 'Cân Đẩu Vân', way: 'len-thang', model: 'can-dau-van', top: 30, pull: 11, turn: 2, rough: 1, long: 1.1, half: 0.85, view: 9, seat: [0, 0.36, 0.1], pose: 'dung', paint: ['#ffe07a'], hum: 0 },
  'may-bay': { name: 'Máy bay Cánh Cò', way: 'bay', model: 'may-bay', top: 52, pull: 9, turn: 1, rough: 0.9, long: 2.6, half: 1.2, view: 15, spin: { model: 'canh-quat', at: [0, 1.25, 2.95], axis: 'z' }, paint: ['#d9483b', '#f2f0ea', '#2f7fd6'], hum: 58 },
  'xe-loa': { ...CAR, name: 'Xe loa Hội Chợ', model: 'xe-loa', top: 19, pull: 7, turn: 1.7, rough: 0.7, long: 3.3, half: 1.15, view: 13, wheels: { model: 'banh-to', at: [[0.95, 0.48, 2.1], [-0.95, 0.48, 2.1], [0.95, 0.48, -2.2], [-0.95, 0.48, -2.2]] }, paint: ['#d8362f', '#2f8fb8', '#8a4fc0', '#3f9f6a'], hum: 50 },
  'dia-bay': { name: 'Đĩa bay Tí Sao', way: 'len-thang', model: 'dia-bay-nho', top: 30, pull: 12, turn: 2.2, rough: 1, long: 2.4, half: 2.1, view: 14, seat: [0, 0.86, -0.3], pose: 'ngoi', paint: ['#7fd6c2', '#ff8fb8', '#ffd05a', '#8fb8ff'], hum: 0 },
  'truc-thang': { name: 'Trực thăng Chuồn Chuồn', way: 'len-thang', model: 'truc-thang', top: 34, pull: 10, turn: 1.6, rough: 1, long: 2.2, half: 1.1, view: 15, spin: { model: 'canh-quat-to', at: [0, 3.05, 0], axis: 'y' }, paint: ['#ffb02e', '#3f9f6a', '#d9483b'], hum: 36 },
  'khinh-khi-cau': { name: 'Khinh khí cầu', way: 'len-thang', model: 'khinh-khi-cau', top: 13, pull: 5, turn: 0.7, rough: 1, long: 1, half: 0.95, view: 22, seat: [0, 0.16, 0], pose: 'dung', paint: ['#e6478f', '#2f8fd6', '#ffb02e', '#3f9f5a'], hum: 0 },
  'dieu-luon': { name: 'Diều lượn', way: 'luon', model: 'dieu-luon', top: 24, pull: 4, turn: 1.1, rough: 1, long: 1, half: 0.8, view: 11, seat: [0, 0.35, 0], pose: 'nam', paint: ['#e6478f', '#2fb8d6', '#ffd23f'], hum: 0 },
};

/** Xe đậu sẵn: loại, x, z, hướng mũi xe. */
const H = Math.PI / 2;
export const PARKED: [XeId, number, number, number][] = [
  ['van-truot', -356, 832, 1], ['van-truot', -334, 831, -1], ['van-truot', 300, 38, 1.57], ['xe-dien', -354, 756, 1.57],
  ['ba-sung', -760, -668, 1.2], ['ba-sung', -766, -660, 0.8], ['xe-jeep', -719, -660, 2.6], ['xe-jeep', -716.5, -707, 0.4],
  ['xe-mui-tran', -853.4, -4, Math.PI], ['xe-mui-tran', -853.4, 76, Math.PI], ['xe-tay-ga', -853.6, 104, Math.PI], ['moto-nuoc', -934, 58, -1.57], ['ca-no', -936, 41, -1.57],
  // Đảo làng.
  ['xe-tay-ga', 29, 44.5, H], ['xich-lo', -30, 43.6, -H], ['xe-jeep', 44, 43.8, H],
  // Sài Gòn.
  ['xe-the-thao', 371, 32, 0], ['xe-con', 389, 32, 0], ['xe-tay-ga', 339, -9.5, 0], ['xe-tay-ga', 341, -9.5, 0], ['taxi', 363.6, -60, 0], ['taxi', 364, -33, Math.PI], ['xe-buyt', 419.4, -56.6, H], ['xe-con', 299.6, -80, Math.PI], ['xe-con', 309.4, -62.6, 0],
  ['xe-tai', 299.4, -20, Math.PI], ['xe-cong-an', 419, -76, 0], ['xe-the-thao', 400, 42, H], ['xe-tay-ga', 287, -58, 0], ['xe-lam', 316, -9.6, 0], ['truc-thang', 380, -63.5, 0],
  ['xe-cuu-thuong', 422, -105.8, H], ['xe-cuu-hoa', 441.5, -76, 0],
  // Hội An.
  ['xich-lo', 262, 249.6, H], ['xich-lo', 276.4, 249.6, H], ['xe-tay-ga', 300.5, 283, 0], ['ghe-ba-la', 211, 270, 0],
  // Sân bay.
  ['may-bay', 366 + 6, RUNWAY.z, H], ['may-bay', 392, -245, Math.PI], ['truc-thang', 444, -248, 0], ['xe-lam', 408, -230.5, H], ['xe-jeep', 452, -238, 0],
  // Sa Pa, Mộc Châu, Rừng Tháp.
  ['xe-jeep', -14, -274.5, H], ['xe-tay-ga', 6, -276, H], ['dieu-luon', -44, -489, 0], ['dieu-luon', -104, -434, 0], ['xe-tay-ga', 258, -252, -H], ['xe-jeep', -232, -247, -H], ['xe-tay-ga', -112, -434, H],
  ['khinh-khi-cau', 250, -246, 0], ['khinh-khi-cau', -61.5, -260.6, 0],
  // Miền Tây.
  ['ghe-ba-la', -288, 7, H], ['ghe-hang', -357, 4, 0.4], ['ghe-hang', -364, 26, 2], ['ghe-hang', -338, 31, 4], ['ca-no', -349, -4, 1], ['xe-lam', -283, 55, H], ['xe-tay-ga', -302, 66, 0], ['xe-tai', -430, -14, 0], ['ghe-ba-la', -262, -30, 0],
  // Đất mới: Mẫu Sơn, cao nguyên, Mũi Né, Cảng Hải Phòng, Phú Quốc, Lý Sơn.
  ['xe-truot-tuyet', 88, -624, 0], ['xe-truot-tuyet', 92, -624, 0], ['xe-truot-tuyet', 70, -816, 2], ['xe-truot-tuyet', 66, -816, 2], ['xe-jeep', 128, -612, -H], ['dieu-luon', 52, -820, 0], ['truc-thang', 140, -616, 0],
  ['voi', -606, -193, H], ['voi', -616, -197, H], ['voi', -650, -254, 1], ['xe-jeep', -580, -202, 0], ['xe-dia-hinh', -520, -160, H],
  ['xe-dia-hinh', -548, 338, Math.PI], ['xe-dia-hinh', -552, 338, Math.PI], ['xe-dia-hinh', -640, 456, 0], ['xe-jeep', -466, 334, H], ['xe-dia-hinh', -500, 400, 2], ['dieu-luon', -590, 380, 0],
  ['xe-tai', 586, 40, H], ['xe-tai', 600, 40, H], ['xe-tai', 700, -44, -H], ['xe-con', 562, 10, 0], ['ca-no', 588, 104, H], ['truc-thang', 735, 50, 0],
  ['xe-dien', 566, 435, H], ['xe-dien', 574, 433, H], ['xe-dien', 697, 572, 0], ['xe-the-thao', 640, 421, H], ['xe-the-thao', 700, 560, 0], ['moto-nuoc', 486, 480, -H], ['moto-nuoc', 485, 487, -H], ['ca-no', 600, 668, H], ['truc-thang', 632, 504, 0],
  ['ngua', 787, -674, H], ['ngua', 787, -678, H], ['bach-ma', 835, -750, H], ['ngua', 802, -615, 0], ['ngua', -548, -186, 0], ['ngua', 96, -300, 1], ['ngua', 262, 106, 0],
  ['ca-no', 420, -900, H], ['truc-thang', 620, -1010, 0], ['ghe-ba-la', -140, 730, H],
  // Biển, vịnh.
  ['moto-nuoc', -203, 311, H], ['moto-nuoc', -199, 304, H], ['ca-no', -210, 321, H], ['xe-jeep', -262, 292, Math.PI], ['xe-the-thao', -300, 214, H], ['xe-tay-ga', -376, 262, H],
  ['ca-no', 6.4, 82, 0], ['thuyen-rong', -8, 86, 0], ['moto-nuoc', 52, 330, -H], ['ca-no', 48, 340, -H], ['ghe-ba-la', 30, 435, H],
];
/** Loại xe chạy ngoài đường và tỉ lệ gặp. */
export const TRAFFIC: [XeId, number][] = [['xe-tay-ga', 38], ['xe-con', 24], ['taxi', 12], ['xe-lam', 8], ['xe-tai', 7], ['xe-buyt', 5], ['xe-jeep', 4], ['xe-the-thao', 2]];
