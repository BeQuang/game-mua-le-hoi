/**
 * THẾ GIỚI MỞ quanh đảo làng: hình dáng đất liền, núi, sông, đường sá, các vùng.
 * Cùng hệ trục với map làng: x sang đông, z sang nam, mét. Đảo làng nằm giữa, bán kính 62 m.
 * Sửa số ở đây là đất, đường, cầu tự tính lại; chỗ nào đường băng qua nước thì tự thành cầu.
 */
import { QUY_HOACH, nuaLo } from './quy-hoach.ts';
import type { Spot } from './map-thu-nghiem.ts';

/** Nửa cạnh thế giới và cỡ ô lưới độ cao. */
export const HALF = 1200;
export const CELL = 2;
export const SEA = -0.6;

export type RegionId = 'lang' | 'pho-thi' | 'pho-co' | 'ban-may' | 'doi-che' | 'san-bay' | 'rung-thap' | 'mien-tay' | 'bien' | 'vinh' | 'dinh-tuyet' | 'cao-nguyen' | 'doi-cat' | 'cang' | 'dao-ngoc' | 'dao-lua' | 'dao-trang' | 'thuy-cung' | 'vu-tru' | 'mat-trang' | 'hang' | 'phim' | 'kinh-thanh' | 'pho-bien' | 'khung-long' | 'the-thao' | 'do-thi-moi';
export interface Region { id: RegionId; name: string; note: string; x: number; z: number; r: number; /** Màu trên bản đồ. */ color: string }
export const REGIONS: Region[] = [
  { id: 'lang', name: 'Làng cổ Đường Lâm', note: 'Nơi mọi chuyện bắt đầu', x: 0, z: 14, r: 78, color: '#79b04a' },
  { id: 'pho-thi', name: 'Sài Gòn', note: 'Thành phố không ngủ', x: 355, z: -50, r: 172, color: '#b9b4a6' },
  { id: 'pho-co', name: 'Phố cổ Hội An', note: 'Tường vàng, ngói âm dương', x: 270, z: 285, r: 105, color: '#dcb95c' },
  { id: 'ban-may', name: 'Sa Pa', note: 'Ruộng bậc thang và đỉnh Fansipan', x: -30, z: -380, r: 195, color: '#8bb85a' },
  { id: 'doi-che', name: 'Mộc Châu', note: 'Xanh mướt tới chân trời', x: 215, z: -300, r: 110, color: '#5da047' },
  { id: 'san-bay', name: 'Sân bay Tân Sơn Nhất', note: 'Hai đường băng, bay đi đâu cũng được', x: 520, z: -275, r: 172, color: '#a7b08a' },
  { id: 'rung-thap', name: 'Thánh địa Mỹ Sơn', note: 'Gạch đỏ ngủ quên ngàn năm', x: -245, z: -265, r: 130, color: '#3f7f45' },
  { id: 'mien-tay', name: 'Cần Thơ', note: 'Chợ nổi, đi đâu cũng gặp ghe', x: -360, z: 10, r: 190, color: '#9cc15a' },
  { id: 'bien', name: 'Vũng Tàu', note: 'Cát trắng, hải đăng, gió', x: -300, z: 250, r: 125, color: '#ecd9a0' },
  { id: 'vinh', name: 'Vịnh Hạ Long', note: 'Trăm ngọn núi giữa biển', x: 0, z: 350, r: 190, color: '#4f9a86' },
  { id: 'dinh-tuyet', name: 'Mẫu Sơn', note: 'Làng Noel trên núi trắng', x: 60, z: -745, r: 190, color: '#e8f1f7' },
  { id: 'cao-nguyen', name: 'Buôn Ma Thuột', note: 'Nhà dài, cà phê và voi', x: -620, z: -300, r: 195, color: '#a86f4a' },
  { id: 'doi-cat', name: 'Mũi Né', note: 'Cát vàng, nắng và gió', x: -595, z: 420, r: 190, color: '#efcf86' },
  { id: 'cang', name: 'Cảng Hải Phòng', note: 'Tàu lớn từ khắp nơi ghé về', x: 640, z: -5, r: 125, color: '#9aa6b0' },
  { id: 'dao-ngoc', name: 'Phú Quốc', note: 'Biệt thự, bể bơi, biển xanh', x: 625, z: 500, r: 165, color: '#7fd0a8' },
  { id: 'dao-lua', name: 'Đảo Lý Sơn', note: 'Vương quốc tỏi bên miệng núi lửa cổ', x: 450, z: -1005, r: 200, color: '#5f9a6a' },
  { id: 'dao-trang', name: 'Tuyên Quang', note: 'Trung thu kéo dài quanh năm', x: 172, z: 700, r: 140, color: '#8f7fd0' },
  { id: 'thuy-cung', name: 'Hòn Mun', note: 'Hít một hơi sâu rồi bấm X để lặn', x: -150, z: 590, r: 96, color: '#2f8fb0' },
  { id: 'vu-tru', name: 'Hoà Lạc', note: 'Năm, bốn, ba, hai, một...', x: 650, z: 780, r: 112, color: '#b9c0cc' },
  { id: 'phim', name: 'Cổ Loa', note: 'Phim trường, máy chạy, diễn!', x: -480, z: -745, r: 150, color: '#c9a3a0' },
  { id: 'kinh-thanh', name: 'Kinh thành Huế', note: 'Ngói vàng, tường son, trống điểm canh', x: 812, z: -720, r: 215, color: '#e0b04a' },
  { id: 'pho-bien', name: 'Nha Trang', note: 'Nắng tắt là đèn lên', x: -810, z: 60, r: 132, color: '#ff9ac0' },
  { id: 'khung-long', name: 'Cúc Phương', note: 'Thung lũng khủng long, đừng ngoái lại', x: -790, z: -690, r: 128, color: '#6fa04a' },
  { id: 'the-thao', name: 'Đảo Cát Bà', note: 'Đảo thể thao, khởi động kỹ nha', x: -345, z: 810, r: 118, color: '#58c0d8' },
  { id: 'do-thi-moi', name: 'Thủ Thiêm', note: 'Đất trống chờ bạn xây', x: 930, z: -20, r: 165, color: '#b7c58f' },
  // Mặt Trăng không nằm trên bản đồ: bán kính gần bằng 0 để đứng dưới biển không bị tính là đã tới.
  { id: 'mat-trang', name: 'Mặt Trăng', note: 'Nhảy một cái cao bốn mét', x: -720, z: 740, r: 0.01, color: '#c9ccd6' },
  // Hang Sơn Đoòng cũng là cõi riêng, chỉ tới được qua cửa hang ở Thánh địa Mỹ Sơn.
  { id: 'hang', name: 'Hang Sơn Đoòng', note: 'Một thế giới ngủ dưới lòng đất', x: 850, z: 190, r: 0.01, color: '#6a6459' },
];
export const regionAt = (x: number, z: number): Region | undefined => {
  let best: Region | undefined, k = 1;
  for (const r of REGIONS) { const d = Math.hypot(x - r.x, z - r.z) / r.r; if (d < k) { k = d; best = r; } }
  return best;
};

/** Đất liền là hợp của các hình tròn, bờ gồ ghề tự nhiên. */
export const LAND: [x: number, z: number, r: number][] = [
  [350, -40, 188], [330, 90, 130], [320, 190, 100], [270, 285, 105], [430, -270, 128],
  [230, -300, 140], [80, -340, 145], [-30, -380, 200], [-130, -330, 130], [-240, -262, 145],
  [-330, -130, 130], [-360, 20, 185], [-345, 150, 115], [-300, 250, 112],
  // Đất mới quanh rìa thế giới.
  [60, -740, 195], [-90, -700, 140], [160, -590, 90], [-630, -320, 195], [-490, -210, 130], [-600, 430, 180], [-470, 350, 115], [-690, 300, 110],
  [600, -10, 92], [685, -10, 92], [600, 480, 112], [690, 540, 92], [560, 565, 85], [398, 215, 62], [540, -1010, 107], [440, -1000, 88], [360, -1006, 78], [300, -1012, 58], [232, -1108, 34],
  [300, 650, 40], [-70, 740, 58], [-310, 640, 48], [430, 770, 44], [-810, 60, 122], [-820, 0, 90], [-820, 125, 90], [800, -330, 50],
  [170, 700, 122], [258, 690, 76], [92, 735, 70], [650, 780, 84], [-480, -745, 138], [812, -745, 178], [702, -862, 58], [934, -868, 66], [934, -625, 80], [690, -625, 80], [812, -560, 100], [650, -585, 62], [980, -560, 60],
  // Tân Sơn Nhất nối dài về phía đông, Thủ Thiêm.
  [470, -350, 95], [570, -345, 104], [660, -320, 92], [600, -190, 90], [690, -215, 70], [930, -20, 160], [842, -105, 66], [1018, -105, 66], [842, 70, 66], [1018, 70, 66], [-345, 810, 100], [-390, 805, 68], [-300, 805, 68], [-790, -690, 118], [-790, -650, 88], [-790, -738, 84],
  // Đảo nhỏ trong vịnh.
  [0, 330, 34], [104, 372, 22], [-96, 392, 24], [30, 470, 26], [-150, 470, 20], [150, 470, 24], [-14, 210, 12],
];
/** Núi đồi: tâm, độ cao, độ rộng. */
export const PEAKS: { x: number; z: number; h: number; w: number }[] = [
  { x: -60, z: -500, h: 92, w: 78 }, { x: 45, z: -492, h: 58, w: 62 }, { x: -165, z: -455, h: 52, w: 60 }, { x: 120, z: -420, h: 34, w: 55 },
  { x: -20, z: -400, h: 16, w: 90 }, { x: 200, z: -345, h: 15, w: 46 }, { x: 262, z: -330, h: 12, w: 40 }, { x: 230, z: -395, h: 26, w: 46 }, { x: 170, z: -275, h: 9, w: 34 },
  { x: -320, z: -330, h: 34, w: 52 }, { x: -215, z: -355, h: 24, w: 50 }, { x: -345, z: -235, h: 16, w: 40 }, { x: -385, z: 275, h: 17, w: 34 },
  // Mẫu Sơn, cao nguyên, Phú Quốc, Lý Sơn (miệng núi lửa là đỉnh âm).
  { x: 60, z: -815, h: 112, w: 78 }, { x: -85, z: -775, h: 74, w: 66 }, { x: -150, z: -690, h: 40, w: 50 }, { x: -20, z: -870, h: 60, w: 60 }, { x: 20, z: -600, h: 14, w: 60 },
  { x: -480, z: -318, h: 34, w: 40 }, { x: -760, z: -400, h: 42, w: 60 }, { x: -640, z: -470, h: 30, w: 55 }, { x: -790, z: -250, h: 26, w: 46 }, { x: -560, z: -290, h: 9, w: 60 },
  { x: 632, z: 505, h: 24, w: 34 }, { x: 540, z: -1010, h: 19, w: 57 }, { x: 540, z: -1010, h: 19, w: 57 }, { x: 540, z: -1010, h: 15, w: 57 }, { x: 540, z: -1010, h: -34, w: 25 }, { x: 566, z: -1044, h: 4, w: 16 },
  { x: 330, z: -1022, h: 22, w: 34 }, { x: 330, z: -1022, h: 9, w: 40 }, { x: 330, z: -1022, h: -14, w: 13 }, { x: 292, z: -985, h: 8, w: 24 }, { x: 396, z: -1052, h: 6, w: 20 },
  { x: 300, z: 650, h: 8, w: 18 }, { x: -70, z: 740, h: 18, w: 24 }, { x: -310, z: 640, h: 10, w: 20 }, { x: 430, z: 770, h: 9, w: 18 }, { x: 800, z: -330, h: 11, w: 20 },
  { x: 0, z: 330, h: 9, w: 16 }, { x: 104, z: 372, h: 5, w: 12 }, { x: -96, z: 392, h: 6, w: 12 }, { x: 30, z: 470, h: 8, w: 14 }, { x: 150, z: 470, h: 5, w: 12 },
];
/** Đất phẳng để xây dựng: hình chữ nhật và độ cao mặt nền. */
export const FLATS: { x0: number; x1: number; z0: number; z1: number; y: number; soft: number }[] = [
  { x0: -393, x1: -327, z0: 139, z1: 205, y: 1.85, soft: 10 }, // Bãi Đất Trống
  { x0: -283, x1: -245, z0: 134, z1: 192, y: 1.85, soft: 8 }, // Công viên Té Nước
  { x0: 238, x1: 478, z0: -168, z1: 70, y: 1.8, soft: 26 }, { x0: 473, x1: 541, z0: -42, z1: 12, y: 2.1, soft: 5 }, { x0: -524, x1: -470, z0: -154, z1: -114, y: 1.8, soft: 9 }, { x0: 345, x1: 700, z0: -300, z1: -150, y: 2.6, soft: 26 }, { x0: 380, x1: 690, z0: -412, z1: -368, y: 2.6, soft: 18 }, { x0: 805, x1: 1055, z0: -145, z1: 105, y: 2.4, soft: 18 }, { x0: 370, x1: 478, z0: -1032, z1: -950, y: 2.6, soft: 27 },
  // Lý Sơn: làng chài An Vĩnh, đình và tượng đài, sân trước Chùa Hang, nền hải đăng.
  { x0: 384, x1: 494, z0: -946, z1: -922, y: 2.4, soft: 9 }, { x0: 334, x1: 384, z0: -972, z1: -940, y: 2.8, soft: 9 }, { x0: 541, x1: 587, z0: -1114, z1: -1085, y: 2.6, soft: 6 }, { x0: 609, x1: 630, z0: -973, z1: -955, y: 5, soft: 9 }, { x0: 222, x1: 244, z0: -1115, z1: -1098, y: 3, soft: 7 }, { x0: 672, x1: 952, z0: -885, z1: -592, y: 3, soft: 16 }, { x0: 643, x1: 669, z0: -642, z1: -600, y: 5.2, soft: 12 },
  { x0: 218, x1: 322, z0: 238, z1: 340, y: 1.6, soft: 20 }, { x0: -52, x1: 18, z0: -305, z1: -262, y: 7, soft: 26 }, { x0: -272, x1: -208, z0: -292, z1: -232, y: 4.2, soft: 22 },
  { x0: -152, x1: -102, z0: -462, z1: -430, y: 54, soft: 14 }, { x0: -78, x1: -26, z0: -514, z1: -480, y: 92, soft: 16 }, { x0: 24, x1: 52, z0: -312, z1: -290, y: 8, soft: 12 },
  // Khu vui chơi Bãi Biển và bãi dựng rạp xiếc trên đảo phía nam.
  { x0: 262, x1: 314, z0: 92, z1: 130, y: 2.4, soft: 10 }, { x0: -332, x1: -314, z0: 274, z1: 292, y: 2.4, soft: 8 },
  { x0: 78, x1: 150, z0: -668, z1: -606, y: 24, soft: 24 }, { x0: 42, x1: 78, z0: -824, z1: -800, y: 128, soft: 16 },
  { x0: -660, x1: -575, z0: -212, z1: -140, y: 7, soft: 18 }, { x0: 540, x1: 745, z0: -78, z1: 62, y: 2.2, soft: 16 }, { x0: 545, x1: 700, z0: 395, z1: 470, y: 3, soft: 14 }, { x0: 560, x1: 720, z0: 545, z1: 600, y: 2.6, soft: 14 },
  { x0: -505, x1: -445, z0: 300, z1: 350, y: 3.4, soft: 14 },
  { x0: 92, x1: 250, z0: 622, z1: 776, y: 3, soft: 16 }, { x0: 604, x1: 696, z0: 734, z1: 826, y: 3, soft: 14 }, { x0: -572, x1: -388, z0: -838, z1: -652, y: 3, soft: 16 },
  { x0: -874, x1: -724, z0: -46, z1: 146, y: 2.2, soft: 12 },
  { x0: -420, x1: -270, z0: 738, z1: 884, y: 2.6, soft: 11 },
  { x0: -888, x1: -690, z0: -784, z1: -596, y: 3, soft: 12 },
  { x0: 734, x1: 890, z0: -790, z1: -606, y: 3, soft: 14 },
  { x0: -328, x1: -294, z0: 294, z1: 322, y: 2.2, soft: 9 }, { x0: 18, x1: 42, z0: 482, z1: 500, y: 1.1, soft: 9 },
  // Các lô đất chờ xây.
  ...QUY_HOACH.filter((l) => l.y !== undefined).map((l) => { const [a, b] = nuaLo(l); return { x0: l.x - a, x1: l.x + a, z0: l.z - b, z1: l.z + b, y: l.y!, soft: 9 }; }),
];
/** Đồi cát: gờ sắc uốn lượn, cao nhất ở giữa. */
export const DUNES = [{ x: -615, z: 435, r: 165, h: 17 }];
/** Ruộng bậc thang: mặt dốc bị cắt thành từng bậc. */
export const TERRACES: { x: number; z: number; r: number; step: number }[] = [
  { x: 60, z: -372, r: 66, step: 1.7 }, { x: -128, z: -372, r: 62, step: 1.7 },
];
/** Sông rạch: đường tâm và bề rộng mặt nước. */
export const RIVERS: { w: number; points: [number, number][] }[] = [
  { w: 24, points: [[-440, -250], [-410, -190], [-400, -120], [-362, -50], [-352, 25], [-380, 100], [-440, 150], [-520, 190]] },
  { w: 13, points: [[-352, 20], [-290, 12], [-235, 0], [-190, -14], [-140, -30]] },
  { w: 13, points: [[-356, 45], [-420, 32], [-480, 44], [-560, 40]] },
  { w: 11, points: [[-270, 8], [-262, -50], [-285, -100], [-330, -112], [-392, -108]] },
  { w: 9, points: [[212, 256], [211, 290], [206, 322]] },
  // Sông Hương chảy trước mặt kinh thành.
  { w: 30, points: [[540, -620], [625, -600], [700, -574], [812, -566], [920, -574], [1000, -600], [1090, -640]] },
  // Hào nước quanh Hoàng thành Huế.
  { w: 10, points: [[742, -642], [882, -642], [882, -782], [742, -782], [742, -642]] },
];
/** Hồ: ăn xuống mực nước biển. */
export const LAKES: { x: number; z: number; r: number }[] = [
  { x: 330, z: -75, r: 13 }, { x: -354, z: 28, r: 25 }, { x: -205, z: -300, r: 11 },
  { x: -655, z: -300, r: 36 }, { x: -446, z: -262, r: 13 }, { x: -622, z: 452, r: 15 }, { x: 138, z: 682, r: 19 },
];

export type RoadKind = 'dai-lo' | 'pho' | 'cao-toc' | 'dat' | 'gach';
/** Mặt đường: rộng bao nhiêu, xe chạy bao nhanh, có vỉa hè không. */
export const ROAD: Record<RoadKind, { w: number; speed: number; walk: number; slope: number }> = {
  'dai-lo': { w: 12, speed: 13, walk: 3, slope: 0.08 }, pho: { w: 9, speed: 10, walk: 3, slope: 0.08 }, 'cao-toc': { w: 9, speed: 16, walk: 0, slope: 0.11 },
  dat: { w: 5, speed: 8, walk: 0, slope: 0.2 }, gach: { w: 6.5, speed: 6, walk: 1.5, slope: 0.08 },
};

const X = [255, 305, 355, 405, 455], Z = [-150, -100, -50, 0, 50], OX = [235, 270, 305], OZ = [255, 290, 325];
/** Ngã rẽ: tên và toạ độ. */
export const CROSS: Record<string, [number, number]> = {
  langD: [32, 40], langT: [-41, 40], cauD: [168, 38], cauT: [-178, 40],
  dt1: [345, -210], che1: [272, -262], che2: [205, -285], che3: [120, -285], ban: [-20, -282], ban2: [-100, -268], rung1: [-165, -262], thap: [-240, -240],
  tay1: [-305, -180], tay2: [-318, -128], tayNoi: [-312, -30], tay0: [-292, 62], tayQ: [-425, 92], tayX: [-478, 10], tayB: [-445, -85],
  noi: [-318, 150], bien: [-292, 222], bienN: [-270, 300], den: [-385, 262],
  bay: [452, -222], bayT: [400, -222], coT: [235, 185], coB: [300, 185], noiCo: [340, 115], bienD: [492, 40],
  deo1: [-85, -312], deo2: [-12, -345], deo3: [-98, -372], deo4: [-28, -402], troi: [-92, -432],
  tuyetC: [160, -500], tuyet1: [112, -606], tuyet2: [-12, -664], tuyet3: [128, -706], tuyet4: [-8, -756], tuyet5: [152, -782], tuyet6: [18, -862], tuyetD: [60, -806],
  cn1: [-470, -168], cn2: [-586, -196], cn3: [-722, -262], cn4: [-700, -372], cn5: [-585, -372], cn6: [-500, -372],
  cat1: [-470, 322], cat2: [-560, 330], cat3: [-690, 318], cat4: [-738, 430], cat5: [-650, 556], cat6: [-512, 505],
  cang1: [556, 34], cang2: [724, 34], cang3: [724, -50], cang4: [556, -50],
  den1: [173, 652], den2: [234, 652], trang1: [162, 610], trang2: [256, 652], trang3: [262, 738], trang4: [172, 790], trang5: [76, 752], trang6: [84, 652],
  vt1: [640, 728], vt2: [700, 772], vt3: [656, 832], vt4: [602, 782],
  pt1: [-480, -650], pt2: [-386, -745], pt3: [-480, -840], pt4: [-574, -745],
  tt1: [-345, 734], tt2: [-272, 808], tt3: [-345, 880], tt4: [-418, 808],
  kl1: [-708, -690], kl2: [-790, -612], kl3: [-872, -690], kl4: [-790, -768],
  moi1: [805, -20], moi2: [930, -20], moi3: [1055, -20], moi4: [805, -145], moi5: [930, -145], moi6: [1055, -145], moi7: [805, 105], moi8: [930, 105], moi9: [1055, 105],
  kt1: [812, -616], kt2: [812, -665], ktD: [859, -712], ktB: [812, -759], ktT: [765, -712],
  cauN: [398, 214], ngoc1: [548, 432], ngoc2: [628, 408], ngoc3: [716, 478], ngoc4: [716, 572], ngoc5: [628, 600], ngoc6: [536, 560],
};
X.forEach((x, i) => Z.forEach((z, j) => { CROSS[`p${i}${j}`] = [x, z]; }));
[-858, -800, -742].forEach((x, i) => [-30, 50, 130].forEach((z, j) => { CROSS[`bd${i}${j}`] = [x, z]; }));
OX.forEach((x, i) => OZ.forEach((z, j) => { CROSS[`c${i}${j}`] = [x, z]; }));

export interface Link { a: string; b: string; kind: RoadKind; /** Điểm uốn ở giữa. */ via?: [number, number][] }
export const LINKS_BIG: Link[] = [
  { a: 'langD', b: 'cauD', kind: 'cao-toc', via: [[70, 40], [120, 40]] }, { a: 'cauD', b: 'p03', kind: 'cao-toc', via: [[212, 22]] },
  { a: 'langT', b: 'cauT', kind: 'cao-toc', via: [[-80, 40], [-130, 40]] }, { a: 'cauT', b: 'tay0', kind: 'cao-toc', via: [[-235, 48]] },
  // Đường vòng quanh đất liền.
  { a: 'p20', b: 'dt1', kind: 'cao-toc', via: [[356, -180]] }, { a: 'dt1', b: 'che1', kind: 'cao-toc', via: [[312, -246]] }, { a: 'che1', b: 'che2', kind: 'cao-toc', via: [[238, -262]] },
  { a: 'che2', b: 'che3', kind: 'cao-toc', via: [[165, -305]] }, { a: 'che3', b: 'ban', kind: 'cao-toc', via: [[48, -268]] }, { a: 'ban', b: 'ban2', kind: 'cao-toc' }, { a: 'ban2', b: 'rung1', kind: 'cao-toc' },
  { a: 'rung1', b: 'thap', kind: 'cao-toc' }, { a: 'thap', b: 'tay1', kind: 'cao-toc', via: [[-282, -215]] }, { a: 'tay1', b: 'tay2', kind: 'cao-toc' }, { a: 'tay2', b: 'tayNoi', kind: 'cao-toc', via: [[-308, -80]] },
  { a: 'tayNoi', b: 'tay0', kind: 'cao-toc', via: [[-300, 20]] }, { a: 'tay0', b: 'noi', kind: 'cao-toc', via: [[-296, 110]] }, { a: 'noi', b: 'bien', kind: 'cao-toc' }, { a: 'bien', b: 'bienN', kind: 'pho' },
  { a: 'bien', b: 'den', kind: 'dat', via: [[-345, 245]] },
  { a: 'tay0', b: 'tayQ', kind: 'dat', via: [[-345, 78], [-385, 84]] }, { a: 'tayQ', b: 'tayX', kind: 'dat', via: [[-468, 60]] }, { a: 'tayX', b: 'tayB', kind: 'dat', via: [[-472, -42]] }, { a: 'tayB', b: 'tay2', kind: 'dat', via: [[-385, -84]] },
  { a: 'ban', b: 'deo1', kind: 'dat', via: [[-48, -302]] }, { a: 'deo1', b: 'deo2', kind: 'dat', via: [[-100, -330], [-50, -334]] }, { a: 'deo2', b: 'deo3', kind: 'dat', via: [[8, -362], [-40, -366]] }, { a: 'deo3', b: 'deo4', kind: 'dat', via: [[-118, -390], [-70, -394]] }, { a: 'deo4', b: 'troi', kind: 'dat', via: [[-12, -420], [-52, -424]] },
  { a: 'p40', b: 'bay', kind: 'cao-toc', via: [[456, -190]] }, { a: 'bay', b: 'bayT', kind: 'pho' }, { a: 'bayT', b: 'dt1', kind: 'cao-toc' },
  { a: 'p43', b: 'bienD', kind: 'cao-toc', via: [[480, 4]] }, { a: 'bienD', b: 'noiCo', kind: 'cao-toc', via: [[462, 90], [400, 118]] }, { a: 'p24', b: 'noiCo', kind: 'cao-toc', via: [[352, 82]] },
  { a: 'noiCo', b: 'coB', kind: 'cao-toc', via: [[328, 152]] }, { a: 'coB', b: 'c10', kind: 'cao-toc', via: [[278, 220]] }, { a: 'p04', b: 'coT', kind: 'cao-toc', via: [[238, 90], [226, 135]] }, { a: 'coT', b: 'c00', kind: 'cao-toc' }, { a: 'coT', b: 'coB', kind: 'dat' },
  ...X.flatMap((_, i) => Z.flatMap((_, j): Link[] => [
    ...(i < 4 ? [{ a: `p${i}${j}`, b: `p${i + 1}${j}`, kind: (j === 2 ? 'dai-lo' : 'pho') as RoadKind }] : []),
    ...(j < 4 ? [{ a: `p${i}${j}`, b: `p${i}${j + 1}`, kind: (i === 2 ? 'dai-lo' : 'pho') as RoadKind }] : []),
  ])),
  ...OX.flatMap((_, i) => OZ.flatMap((_, j): Link[] => [
    ...(i < 2 ? [{ a: `c${i}${j}`, b: `c${i + 1}${j}`, kind: 'gach' as RoadKind }] : []), ...(j < 2 ? [{ a: `c${i}${j}`, b: `c${i}${j + 1}`, kind: 'gach' as RoadKind }] : []),
  ])),
  // Đường tới các vùng mới.
  { a: 'che3', b: 'tuyetC', kind: 'cao-toc', via: [[134, -345], [172, -420]] }, { a: 'tuyetC', b: 'tuyet1', kind: 'cao-toc', via: [[166, -560]] },
  { a: 'tuyet1', b: 'tuyet2', kind: 'dat', via: [[50, -625]] }, { a: 'tuyet2', b: 'tuyet3', kind: 'dat', via: [[-40, -690], [40, -700]] }, { a: 'tuyet3', b: 'tuyet4', kind: 'dat', via: [[150, -732], [70, -746]] }, { a: 'tuyet4', b: 'tuyet5', kind: 'dat', via: [[60, -768]] }, { a: 'tuyet5', b: 'tuyet6', kind: 'dat', via: [[150, -836], [90, -868]] }, { a: 'tuyet6', b: 'tuyetD', kind: 'dat', via: [[-4, -824], [24, -802]] },
  { a: 'tay1', b: 'cn1', kind: 'cao-toc', via: [[-390, -164]] }, { a: 'cn1', b: 'cn2', kind: 'cao-toc' }, { a: 'cn2', b: 'cn3', kind: 'dat', via: [[-660, -226]] }, { a: 'cn3', b: 'cn4', kind: 'dat', via: [[-742, -318]] }, { a: 'cn4', b: 'cn5', kind: 'dat', via: [[-640, -388]] }, { a: 'cn5', b: 'cn6', kind: 'dat' }, { a: 'cn5', b: 'cn2', kind: 'dat', via: [[-596, -300]] }, { a: 'cn6', b: 'thap', kind: 'dat', via: [[-425, -340], [-345, -282], [-288, -234]] },
  { a: 'den', b: 'cat1', kind: 'cao-toc', via: [[-428, 296]] }, { a: 'cat1', b: 'cat2', kind: 'cao-toc' }, { a: 'cat2', b: 'cat3', kind: 'cao-toc', via: [[-625, 308]] }, { a: 'cat3', b: 'cat4', kind: 'dat', via: [[-730, 366]] }, { a: 'cat4', b: 'cat5', kind: 'dat', via: [[-716, 510]] }, { a: 'cat5', b: 'cat6', kind: 'dat', via: [[-575, 548]] }, { a: 'cat6', b: 'cat1', kind: 'dat', via: [[-488, 410]] },
  { a: 'bienD', b: 'cang1', kind: 'cao-toc' }, { a: 'cang1', b: 'cang2', kind: 'dai-lo' }, { a: 'cang2', b: 'cang3', kind: 'pho' }, { a: 'cang3', b: 'cang4', kind: 'pho' }, { a: 'cang4', b: 'cang1', kind: 'pho' }, { a: 'cang4', b: 'p42', kind: 'cao-toc', via: [[505, -56]] },
  { a: 'coB', b: 'cauN', kind: 'cao-toc', via: [[348, 200]] }, { a: 'cauN', b: 'ngoc1', kind: 'cao-toc', via: [[440, 270], [500, 360]] }, { a: 'ngoc1', b: 'ngoc2', kind: 'pho' }, { a: 'ngoc2', b: 'ngoc3', kind: 'pho', via: [[684, 430]] }, { a: 'ngoc3', b: 'ngoc4', kind: 'pho', via: [[732, 524]] }, { a: 'ngoc4', b: 'ngoc5', kind: 'pho', via: [[680, 598]] }, { a: 'ngoc5', b: 'ngoc6', kind: 'pho', via: [[580, 594]] }, { a: 'ngoc6', b: 'ngoc1', kind: 'pho', via: [[528, 494]] },
  { a: 'c22', b: 'trang1', kind: 'cao-toc', via: [[322, 372], [312, 460], [240, 550]] }, { a: 'trang1', b: 'trang2', kind: 'pho', via: [[214, 622]] }, { a: 'trang1', b: 'den1', kind: 'gach' }, { a: 'den1', b: 'den2', kind: 'gach' }, { a: 'den2', b: 'trang2', kind: 'gach' }, { a: 'trang2', b: 'trang3', kind: 'pho', via: [[272, 694]] }, { a: 'trang3', b: 'trang4', kind: 'pho', via: [[226, 776]] }, { a: 'trang4', b: 'trang5', kind: 'pho', via: [[118, 784]] }, { a: 'trang5', b: 'trang6', kind: 'pho', via: [[62, 702]] }, { a: 'trang6', b: 'trang1', kind: 'pho', via: [[116, 620]] },
  { a: 'ngoc5', b: 'vt1', kind: 'cao-toc', via: [[630, 664]] }, { a: 'vt1', b: 'vt2', kind: 'dai-lo', via: [[684, 738]] }, { a: 'vt2', b: 'vt3', kind: 'dai-lo', via: [[692, 814]] }, { a: 'vt3', b: 'vt4', kind: 'dai-lo', via: [[616, 822]] }, { a: 'vt4', b: 'vt1', kind: 'dai-lo', via: [[610, 742]] },
  { a: 'cn6', b: 'pt1', kind: 'cao-toc', via: [[-512, -440], [-500, -540]] }, { a: 'pt1', b: 'pt2', kind: 'dai-lo', via: [[-436, -661], [-397, -701]] }, { a: 'pt2', b: 'pt3', kind: 'dai-lo', via: [[-397, -789], [-436, -829]] }, { a: 'pt3', b: 'pt4', kind: 'dai-lo', via: [[-524, -829], [-563, -789]] }, { a: 'pt4', b: 'pt1', kind: 'dai-lo', via: [[-563, -701], [-524, -661]] },
  { a: 'bay', b: 'kt1', kind: 'cao-toc', via: [[482, -176], [530, -160], [640, -160], [715, -200], [752, -300], [778, -420], [806, -520]] }, { a: 'kt1', b: 'kt2', kind: 'gach' },
  { a: 'kt2', b: 'ktD', kind: 'gach', via: [[844, -665], [854.6, -669.4], [859, -680]] }, { a: 'ktD', b: 'ktB', kind: 'gach', via: [[859, -744], [854.6, -754.6], [844, -759]] },
  { a: 'ktB', b: 'ktT', kind: 'gach', via: [[780, -759], [769.4, -754.6], [765, -744]] }, { a: 'ktT', b: 'kt2', kind: 'gach', via: [[765, -680], [769.4, -669.4], [780, -665]] },
  // Khu đô thị mới Thủ Thiêm: bốn ô phố trống, đất để dành cho công trình tự thiết kế.
  { a: 'cang3', b: 'moi1', kind: 'dai-lo', via: [[768, -34]] }, { a: 'moi1', b: 'moi2', kind: 'dai-lo' }, { a: 'moi2', b: 'moi3', kind: 'dai-lo' }, { a: 'moi5', b: 'moi2', kind: 'dai-lo' }, { a: 'moi2', b: 'moi8', kind: 'dai-lo' },
  { a: 'moi4', b: 'moi5', kind: 'pho' }, { a: 'moi5', b: 'moi6', kind: 'pho' }, { a: 'moi6', b: 'moi3', kind: 'pho' }, { a: 'moi3', b: 'moi9', kind: 'pho' }, { a: 'moi9', b: 'moi8', kind: 'pho' }, { a: 'moi8', b: 'moi7', kind: 'pho' }, { a: 'moi7', b: 'moi1', kind: 'pho' }, { a: 'moi1', b: 'moi4', kind: 'pho' },
  // Đảo Cát Bà: cây cầu dài từ Mũi Né và vòng đường quanh đảo.
  { a: 'cat6', b: 'tt1', kind: 'cao-toc', via: [[-478, 580], [-420, 660], [-362, 700]] }, { a: 'tt1', b: 'tt2', kind: 'pho', via: [[-292, 754]] }, { a: 'tt2', b: 'tt3', kind: 'pho', via: [[-292, 861]] }, { a: 'tt3', b: 'tt4', kind: 'pho', via: [[-398, 861]] }, { a: 'tt4', b: 'tt1', kind: 'pho', via: [[-398, 754]] },
  // Cúc Phương: cầu nối từ Phim Trường và vòng đường đất safari.
  { a: 'pt4', b: 'kl1', kind: 'cao-toc', via: [[-640, -722]] }, { a: 'kl1', b: 'kl2', kind: 'dat', via: [[-732, -636]] }, { a: 'kl2', b: 'kl3', kind: 'dat', via: [[-848, -636]] }, { a: 'kl3', b: 'kl4', kind: 'dat', via: [[-848, -744]] }, { a: 'kl4', b: 'kl1', kind: 'dat', via: [[-732, -744]] },
  // Nha Trang: đại lộ ven biển và cây cầu nối về Miền Tây.
  { a: 'tayX', b: 'bd21', kind: 'cao-toc', via: [[-560, 14], [-650, 40]] },
  ...[0, 1, 2].flatMap((i): Link[] => [...(i < 2 ? [0, 1, 2].map((j): Link => ({ a: `bd${i}${j}`, b: `bd${i + 1}${j}`, kind: 'pho' })) : []), ...[0, 1].map((j): Link => ({ a: `bd${i}${j}`, b: `bd${i}${j + 1}`, kind: i ? 'pho' : 'dai-lo' }))]),
];

/** Đường băng: chỉ là mặt phẳng, máy bay cất cánh theo trục x. */
export const RUNWAY = { x0: 350, x1: 690, z: -268, w: 16 };
/** Đường băng thứ hai, song song phía bắc sân gôn. */
export const RUNWAY2 = { x0: 386, x1: 684, z: -390, w: 16 };
export const inRect = (p: Spot, r: { x0: number; x1: number; z0: number; z1: number }) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

/** Nơi đáng ghé: hiện trên bản đồ. `bus`: có trạm xe buýt để đi nhanh. */
export type PlaceIcon = 'dinh' | 'buyt' | 'gara' | 'sung' | 'benh-vien' | 'cong-an' | 'xang' | 'may-bay' | 'tau' | 'thuyen' | 'chua' | 'thap' | 'bien' | 'nui' | 'cho' | 'nha';
export interface Poi { id: string; name: string; x: number; z: number; icon: PlaceIcon; bus?: [number, number] }
export const POIS: Poi[] = [
  { id: 'dinh', name: 'Đình Mông Phụ', x: 0, z: -14, icon: 'dinh', bus: [5.5, 34.5] },
  { id: 'thap-sen', name: 'Tháp Bitexco', x: 380, z: -75, icon: 'nha', bus: [363.5, -78] },
  { id: 'cho-lon', name: 'Chợ Bến Thành', x: 330, z: -25, icon: 'cho', bus: [330, -6] },
  { id: 'ho', name: 'Hồ Con Rùa', x: 330, z: -75, icon: 'thap' },
  { id: 'nha-tho', name: 'Nhà thờ Đức Bà', x: 280, z: -25, icon: 'chua' },
  { id: 'benh-vien', name: 'Bệnh viện', x: 430, z: -120, icon: 'benh-vien' },
  { id: 'cong-an', name: 'Công an phường', x: 430, z: -84, icon: 'cong-an' },
  { id: 'cay-xang', name: 'Cây xăng', x: 280, z: -66, icon: 'xang' },
  { id: 'gara', name: 'Gara Tám Tốc Độ', x: 380, z: 20, icon: 'gara' },
  { id: 'san-bay', name: 'Sân bay Tân Sơn Nhất', x: 580, z: -170.6, icon: 'may-bay', bus: [640, -167.2] },
  { id: 'pho-co', name: 'Phố cổ Hội An', x: 270, z: 290, icon: 'dinh', bus: [289, 249.5] },
  { id: 'chua-cau', name: 'Chùa Cầu', x: 211, z: 290, icon: 'chua' },
  { id: 'nha-rong', name: 'Nhà sàn Tả Van', x: -2, z: -300, icon: 'nui', bus: [-32, -275.5] },
  { id: 'dinh-co', name: 'Đỉnh Fansipan', x: -60, z: -500, icon: 'nui' },
  { id: 'cong-troi', name: 'Chùa Kim Sơn Bảo Thắng', x: -118, z: -444, icon: 'chua' },
  { id: 'doi-che', name: 'Đồi chè Mộc Châu', x: 215, z: -310, icon: 'nui', bus: [272, -254] },
  { id: 'thap-co', name: 'Thánh địa Mỹ Sơn', x: -245, z: -272, icon: 'thap', bus: [-226, -234] },
  { id: 'cho-noi', name: 'Chợ nổi Cái Răng', x: -354, z: 28, icon: 'thuyen', bus: [-286, 54] },
  { id: 'hai-dang', name: 'Hải đăng Vũng Tàu', x: -385, z: 275, icon: 'bien' },
  { id: 'bai-bien', name: 'Bãi Sau Vũng Tàu', x: -262, z: 300, icon: 'bien', bus: [-284, 228] },
  { id: 'khu-vui', name: 'Khu vui chơi Sóng Xanh', x: -312, z: 306, icon: 'bien' },
  { id: 'bao-tang', name: 'Nhà Truyền Thống', x: 386, z: 106, icon: 'nha' },
  { id: 'gon', name: 'Sân gôn Tân Sơn Nhất', x: 356, z: -297, icon: 'nui' },
  { id: 'hang', name: 'Hang Sơn Đoòng', x: -275, z: -245, icon: 'nui' },
  { id: 'tia-hut', name: 'Bãi đáp Tí Sao', x: -430, z: -50, icon: 'nui' },
  { id: 'nha-ma', name: 'Nhà Ma Ông Kẹ', x: -468, z: -83, icon: 'nha' },
  { id: 'ghe-ngo', name: 'Bến ghe ngo', x: 12, z: -37, icon: 'thuyen' },
  { id: 'tau-luon', name: 'Tàu lượn Rồng Lửa', x: -264, z: 229, icon: 'bien' },
  { id: 'te-nuoc', name: 'Công viên Té Nước', x: -288, z: 163, icon: 'bien' },
  { id: 'dat-trong', name: 'Bãi Đất Trống', x: -360, z: 139, icon: 'nha' },
  { id: 'hoi-cho', name: 'Hội Chợ Đêm', x: 382, z: 141, icon: 'cho' },
  { id: 'hoi-xuan', name: 'Bãi Hội Xuân', x: 349, z: 158, icon: 'cho' },
  { id: 'bida', name: 'Quán Bida Cô Ba', x: 280, z: -66, icon: 'nui' },
  { id: 'duong-may', name: 'Đường Lên Mây', x: 195, z: 331, icon: 'nui' },
  { id: 'tranh-qua', name: 'Sân Tranh Quà Noel', x: 194, z: -566, icon: 'nui' },
  { id: 'nong-trai', name: 'Nông trại Dì Tư', x: -500, z: -152, icon: 'cho' },
  { id: 'bong-xe', name: 'Sân Bóng Xe Tia Chớp', x: 507, z: 8, icon: 'cho' },
  { id: 'san-bong', name: 'Sân bóng Cây Bàng', x: 288, z: 112, icon: 'cho' },
  { id: 'rap-xiec', name: 'Rạp xiếc Sao Băng', x: 30, z: 490, icon: 'nha' },
  { id: 'lang-noel', name: 'Làng Noel', x: 112, z: -640, icon: 'nui', bus: [104, -612] },
  { id: 'dinh-tuyet', name: 'Mẫu Sơn', x: 60, z: -812, icon: 'nui' },
  { id: 'nha-dai', name: 'Buôn Ako Dhong', x: -615, z: -172, icon: 'nha', bus: [-580, -190] },
  { id: 'bien-ho', name: 'Hồ Lắk', x: -655, z: -300, icon: 'nui' },
  { id: 'thac', name: 'Thác Dray Nur', x: -452, z: -268, icon: 'nui' },
  { id: 'lau-dai-cat', name: 'Lâu đài cát Mũi Né', x: -482, z: 340, icon: 'thap', bus: [-474, 316] },
  { id: 'oc-dao', name: 'Bàu Trắng', x: -622, z: 452, icon: 'bien' },
  { id: 'cang', name: 'Cảng Hải Phòng', x: 640, z: 50, icon: 'thuyen', bus: [570, 26] },
  { id: 'dao-ngoc', name: 'Phú Quốc', x: 600, z: 440, icon: 'bien', bus: [560, 421] },
  { id: 'hoa-son', name: 'Núi Thới Lới', x: 540, z: -1010, icon: 'nui' },
  { id: 'cung-trang', name: 'Cung Trăng', x: 138, z: 682, icon: 'thap', bus: [170, 619] },
  { id: 'cay-da', name: 'Cây đa chú Cuội', x: 112, z: 726, icon: 'nui' },
  { id: 'pho-den', name: 'Phố đèn Trung Thu', x: 205, z: 652, icon: 'cho' },
  { id: 'me-cung', name: 'Mê cung Dinh Nguyệt', x: 200, z: 697, icon: 'nha' },
  { id: 'bai-phong', name: 'Bãi phóng Hoà Lạc', x: 652, z: 782, icon: 'thap', bus: [650, 718] },
  { id: 'phim-truong', name: 'Phim trường Cổ Loa', x: -480, z: -704, icon: 'nui', bus: [-466, -664] },
  { id: 'ngo-mon', name: 'Ngọ Môn Huế', x: 812, z: -654, icon: 'dinh', bus: [818.5, -622] }, { id: 'dien-vang', name: 'Điện Thái Hoà', x: 812, z: -730, icon: 'chua' },
  { id: 'pho-bien', name: 'Nha Trang', x: -848, z: 43, icon: 'bien', bus: [-847, 42.5] }, { id: 'bowling', name: 'Bowling Ba Làn', x: -850, z: 114, icon: 'cho' }, { id: 'quan-game', name: 'Quán Game Thùng', x: -793, z: -13, icon: 'cho' },
  { id: 'khung-long', name: 'Thung lũng khủng long Cúc Phương', x: -727, z: -702, icon: 'nui', bus: [-684, -712] }, { id: 'ho-khai-quat', name: 'Hố khai quật hoá thạch', x: -752, z: -729.5, icon: 'dinh' },
  { id: 'the-thao', name: 'Đảo Cát Bà', x: -345, z: 752, icon: 'cho', bus: [-352, 726] }, { id: 'san-pickleball', name: 'Sân pickleball', x: -371, z: 817, icon: 'cho' }, { id: 'mang-truot', name: 'Máng trượt ván', x: -352, z: 838, icon: 'cho' },
  { id: 'dao-hoang', name: 'Đảo Cô Tô', x: -70, z: 740, icon: 'thuyen' },
  { id: 'dao-bau', name: 'Đảo Ti Tốp', x: 0, z: 330, icon: 'thuyen' },
  { id: 'ben-tau', name: 'Bến tàu Hạ Long', x: 0, z: 78, icon: 'thuyen' },
];
