/**
 * THẾ GIỚI MỞ quanh đảo làng: hình dáng đất liền, núi, sông, đường sá, các vùng.
 * Cùng hệ trục với map làng: x sang đông, z sang nam, mét. Đảo làng nằm giữa, bán kính 62 m.
 * Sửa số ở đây là đất, đường, cầu tự tính lại; chỗ nào đường băng qua nước thì tự thành cầu.
 */
import type { Spot } from './map-thu-nghiem.ts';

/** Nửa cạnh thế giới và cỡ ô lưới độ cao. */
export const HALF = 640;
export const CELL = 2;
export const SEA = -0.6;

export type RegionId = 'lang' | 'pho-thi' | 'pho-co' | 'ban-may' | 'doi-che' | 'san-bay' | 'rung-thap' | 'mien-tay' | 'bien' | 'vinh';
export interface Region { id: RegionId; name: string; note: string; x: number; z: number; r: number; /** Màu trên bản đồ. */ color: string }
export const REGIONS: Region[] = [
  { id: 'lang', name: 'Làng Mùa Hội', note: 'Nơi mọi chuyện bắt đầu', x: 0, z: 14, r: 78, color: '#79b04a' },
  { id: 'pho-thi', name: 'Phố Thị', note: 'Thành phố không ngủ', x: 355, z: -50, r: 172, color: '#b9b4a6' },
  { id: 'pho-co', name: 'Phố Cổ Đèn Lồng', note: 'Tường vàng, ngói âm dương', x: 270, z: 285, r: 105, color: '#dcb95c' },
  { id: 'ban-may', name: 'Bản Mây', note: 'Ruộng bậc thang và Đỉnh Cờ', x: -30, z: -380, r: 195, color: '#8bb85a' },
  { id: 'doi-che', name: 'Đồi Chè', note: 'Xanh mướt tới chân trời', x: 215, z: -300, r: 110, color: '#5da047' },
  { id: 'san-bay', name: 'Sân Bay Cánh Cò', note: 'Muốn bay thì tới đây', x: 435, z: -270, r: 105, color: '#a7b08a' },
  { id: 'rung-thap', name: 'Rừng Tháp Cổ', note: 'Gạch đỏ ngủ quên ngàn năm', x: -245, z: -265, r: 130, color: '#3f7f45' },
  { id: 'mien-tay', name: 'Miền Tây Sông Nước', note: 'Đi đâu cũng gặp ghe', x: -360, z: 10, r: 190, color: '#9cc15a' },
  { id: 'bien', name: 'Bãi Biển Nắng', note: 'Cát trắng, hải đăng, gió', x: -300, z: 250, r: 125, color: '#ecd9a0' },
  { id: 'vinh', name: 'Vịnh Đảo Đá', note: 'Trăm ngọn núi giữa biển', x: 0, z: 350, r: 190, color: '#4f9a86' },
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
  // Đảo nhỏ trong vịnh.
  [0, 330, 34], [104, 372, 22], [-96, 392, 24], [30, 470, 26], [-150, 470, 20], [150, 470, 24], [-14, 210, 12],
];
/** Núi đồi: tâm, độ cao, độ rộng. */
export const PEAKS: { x: number; z: number; h: number; w: number }[] = [
  { x: -60, z: -500, h: 92, w: 78 }, { x: 45, z: -492, h: 58, w: 62 }, { x: -165, z: -455, h: 52, w: 60 }, { x: 120, z: -420, h: 34, w: 55 },
  { x: -20, z: -400, h: 16, w: 90 }, { x: 200, z: -345, h: 15, w: 46 }, { x: 262, z: -330, h: 12, w: 40 }, { x: 230, z: -395, h: 26, w: 46 }, { x: 170, z: -275, h: 9, w: 34 },
  { x: -320, z: -330, h: 34, w: 52 }, { x: -215, z: -355, h: 24, w: 50 }, { x: -345, z: -235, h: 16, w: 40 }, { x: -385, z: 275, h: 17, w: 34 },
  { x: 0, z: 330, h: 9, w: 16 }, { x: 104, z: 372, h: 5, w: 12 }, { x: -96, z: 392, h: 6, w: 12 }, { x: 30, z: 470, h: 8, w: 14 }, { x: 150, z: 470, h: 5, w: 12 },
];
/** Đất phẳng để xây dựng: hình chữ nhật và độ cao mặt nền. */
export const FLATS: { x0: number; x1: number; z0: number; z1: number; y: number; soft: number }[] = [
  { x0: 238, x1: 478, z0: -168, z1: 70, y: 1.8, soft: 26 }, { x0: 345, x1: 525, z0: -300, z1: -228, y: 2.6, soft: 26 },
  { x0: 218, x1: 322, z0: 238, z1: 340, y: 1.6, soft: 20 }, { x0: -52, x1: 18, z0: -305, z1: -262, y: 7, soft: 26 }, { x0: -272, x1: -208, z0: -292, z1: -232, y: 4.2, soft: 22 },
  { x0: -152, x1: -102, z0: -462, z1: -430, y: 54, soft: 14 }, { x0: -78, x1: -26, z0: -514, z1: -480, y: 92, soft: 16 }, { x0: 24, x1: 52, z0: -312, z1: -290, y: 8, soft: 12 },
  // Khu vui chơi Bãi Biển và bãi dựng rạp xiếc trên đảo phía nam.
  { x0: 262, x1: 314, z0: 92, z1: 130, y: 2.4, soft: 10 }, { x0: -332, x1: -314, z0: 274, z1: 292, y: 2.4, soft: 8 },
  { x0: -328, x1: -294, z0: 294, z1: 322, y: 2.2, soft: 9 }, { x0: 18, x1: 42, z0: 482, z1: 500, y: 1.1, soft: 9 },
];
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
];
/** Hồ: ăn xuống mực nước biển. */
export const LAKES: { x: number; z: number; r: number }[] = [
  { x: 330, z: -75, r: 13 }, { x: -354, z: 28, r: 25 }, { x: -205, z: -300, r: 11 },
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
};
X.forEach((x, i) => Z.forEach((z, j) => { CROSS[`p${i}${j}`] = [x, z]; }));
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
];

/** Đường băng: chỉ là mặt phẳng, máy bay cất cánh theo trục x. */
export const RUNWAY = { x0: 350, x1: 520, z: -268, w: 16 };
export const inRect = (p: Spot, r: { x0: number; x1: number; z0: number; z1: number }) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

/** Nơi đáng ghé: hiện trên bản đồ. `bus`: có trạm xe buýt để đi nhanh. */
export type PlaceIcon = 'dinh' | 'buyt' | 'gara' | 'sung' | 'benh-vien' | 'cong-an' | 'xang' | 'may-bay' | 'thuyen' | 'chua' | 'thap' | 'bien' | 'nui' | 'cho' | 'nha';
export interface Poi { id: string; name: string; x: number; z: number; icon: PlaceIcon; bus?: [number, number] }
export const POIS: Poi[] = [
  { id: 'dinh', name: 'Đình làng', x: 0, z: -14, icon: 'dinh', bus: [5.5, 34.5] },
  { id: 'thap-sen', name: 'Tháp Búp Sen', x: 380, z: -75, icon: 'nha', bus: [363.5, -78] },
  { id: 'cho-lon', name: 'Chợ Lớn', x: 330, z: -25, icon: 'cho', bus: [330, -6] },
  { id: 'ho', name: 'Hồ Tháp Rùa', x: 330, z: -75, icon: 'thap' },
  { id: 'nha-tho', name: 'Nhà thờ Gạch Đỏ', x: 280, z: -25, icon: 'chua' },
  { id: 'benh-vien', name: 'Bệnh viện', x: 430, z: -120, icon: 'benh-vien' },
  { id: 'cong-an', name: 'Công an phường', x: 430, z: -84, icon: 'cong-an' },
  { id: 'cay-xang', name: 'Cây xăng', x: 280, z: -66, icon: 'xang' },
  { id: 'gara', name: 'Gara Tám Tốc Độ', x: 380, z: 20, icon: 'gara' },
  { id: 'san-bay', name: 'Sân Bay Cánh Cò', x: 426, z: -238, icon: 'may-bay', bus: [426, -227.5] },
  { id: 'pho-co', name: 'Phố Cổ Đèn Lồng', x: 270, z: 290, icon: 'dinh', bus: [289, 249.5] },
  { id: 'chua-cau', name: 'Chùa Cầu', x: 211, z: 290, icon: 'chua' },
  { id: 'nha-rong', name: 'Nhà rông Bản Mây', x: -2, z: -300, icon: 'nui', bus: [-32, -275.5] },
  { id: 'dinh-co', name: 'Đỉnh Cờ', x: -60, z: -500, icon: 'nui' },
  { id: 'cong-troi', name: 'Chùa Cổng Trời', x: -118, z: -444, icon: 'chua' },
  { id: 'doi-che', name: 'Đồi Chè', x: 215, z: -310, icon: 'nui', bus: [272, -254] },
  { id: 'thap-co', name: 'Rừng Tháp Cổ', x: -245, z: -272, icon: 'thap', bus: [-226, -234] },
  { id: 'cho-noi', name: 'Chợ Nổi', x: -354, z: 28, icon: 'thuyen', bus: [-286, 54] },
  { id: 'hai-dang', name: 'Hải đăng Gió Lớn', x: -385, z: 275, icon: 'bien' },
  { id: 'bai-bien', name: 'Bãi Biển Nắng', x: -262, z: 300, icon: 'bien', bus: [-284, 228] },
  { id: 'khu-vui', name: 'Khu vui chơi Sóng Xanh', x: -312, z: 306, icon: 'bien' },
  { id: 'san-bong', name: 'Sân bóng Cây Bàng', x: 288, z: 112, icon: 'cho' },
  { id: 'rap-xiec', name: 'Rạp xiếc Sao Băng', x: 30, z: 490, icon: 'nha' },
  { id: 'dao-bau', name: 'Đảo Kho Báu', x: 0, z: 330, icon: 'thuyen' },
  { id: 'ben-tau', name: 'Bến tàu Vịnh', x: 0, z: 78, icon: 'thuyen' },
];
