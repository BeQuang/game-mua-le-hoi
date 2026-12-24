/**
 * PHỐ LÀNG: hàng quán, món bán, dân cư và giờ giấc của họ.
 * Vị trí nhà cửa nằm ở `map-thu-nghiem.ts`; luật mua bán nằm ở `src/shared/lang.ts`.
 */
import type { PlaceId } from './map-thu-nghiem.ts';
import type { GiftId, ResidentId } from './viec.ts';
import type { Look } from '../entities/Person.ts';

// ----- Hàng quán -----
export type ShopId = 'pho' | 'tap-hoa' | 'ca-phe' | 'xe-dap' | 'banh-mi' | 'cho-hoa' | 'noi-that';
export type BuffId = 'no-bung' | 'tinh-tao';
export interface Good { id: string; shop: ShopId; name: string; note: string; price: number; buff?: BuffId; seconds?: number; /** Mua một lần, giữ mãi. */ keep?: boolean; gift?: GiftId }

export const GOODS: Good[] = [
  { id: 'pho-bo', shop: 'pho', name: 'Phở bò tái nạm', note: 'No bụng 2 phút: đi và chạy nhanh hơn', price: 3, buff: 'no-bung', seconds: 120 },
  { id: 'pho-ga', shop: 'pho', name: 'Phở gà', note: 'No bụng 1 phút', price: 2, buff: 'no-bung', seconds: 60 },
  { id: 'banh-mi', shop: 'banh-mi', name: 'Bánh mì thịt', note: 'No bụng 40 giây, vừa đi vừa ăn', price: 1, buff: 'no-bung', seconds: 40 },
  { id: 'ca-phe-sua', shop: 'ca-phe', name: 'Cà phê sữa đá', note: 'Tỉnh táo 2 phút: nhảy cao hơn', price: 2, buff: 'tinh-tao', seconds: 120 },
  { id: 'tra-da', shop: 'ca-phe', name: 'Trà đá', note: 'Tỉnh táo 45 giây', price: 1, buff: 'tinh-tao', seconds: 45 },
  { id: 'can-cau', shop: 'tap-hoa', name: 'Cần câu tre', note: 'Ra cuối bến gỗ phía nam để câu cá', price: 4, keep: true },
  { id: 'den-long', shop: 'tap-hoa', name: 'Đèn lồng cầm tay', note: 'Tự sáng khi trời tối', price: 5, keep: true },
  { id: 'xe-dap', shop: 'xe-dap', name: 'Xe đạp', note: 'Bấm F để lên, xuống xe', price: 14, keep: true },
  { id: 'xe-may', shop: 'xe-dap', name: 'Xe máy đời cũ', note: 'Nhanh hơn xe đạp nhiều, cũng bấm F', price: 45, keep: true },
  { id: 'hoa-cuc', shop: 'cho-hoa', name: 'Bó hoa cúc', note: 'Quà tặng', price: 3, gift: 'hoa-cuc' },
  { id: 'keo-dua', shop: 'tap-hoa', name: 'Gói kẹo dừa', note: 'Quà tặng, trẻ con và người già thích', price: 2, gift: 'keo-dua' },
  { id: 'ca-phe-goi', shop: 'ca-phe', name: 'Gói cà phê rang', note: 'Quà tặng', price: 3, gift: 'ca-phe-goi' },
  { id: 'nt-tranh', shop: 'noi-that', name: 'Tranh Đông Hồ', note: 'Treo tường cho có không khí Tết', price: 8, keep: true },
  { id: 'nt-sach', shop: 'noi-that', name: 'Kệ sách', note: 'Đầy truyện cổ tích và truyện tranh', price: 12, keep: true },
  { id: 'nt-mai', shop: 'noi-that', name: 'Chậu mai vàng', note: 'Nở quanh năm, không cần tưới', price: 15, keep: true },
  { id: 'nt-ca', shop: 'noi-that', name: 'Bể cá cảnh', note: 'Sáng lung linh ban đêm', price: 20, keep: true },
  { id: 'nt-tivi', shop: 'noi-that', name: 'Tivi màu', note: 'Cả xóm sang xem nhờ', price: 28, keep: true },
  { id: 'nt-den', shop: 'noi-that', name: 'Giàn đèn lồng Hội An', note: 'Treo khắp trần nhà', price: 18, keep: true },
];
export const SHOP_NAMES: Record<ShopId, string> = { pho: 'Quán phở bác Tư', 'tap-hoa': 'Tạp hoá cô Sáu', 'ca-phe': 'Cà phê Bờ Ao', 'xe-dap': 'Tiệm xe chú Ba', 'banh-mi': 'Bánh mì dì Năm', 'cho-hoa': 'Sạp hoa cô Cúc', 'noi-that': 'Sắm đồ cho nhà mình' };

export const BUFFS: Record<BuffId, { name: string; speed: number; spring: number }> = {
  'no-bung': { name: 'No bụng', speed: 1.25, spring: 1 },
  'tinh-tao': { name: 'Tỉnh táo', speed: 1, spring: 1.35 },
};
export const BIKE_SPEED = 1.55;
export const MOTOR_SPEED = 2;

// ----- Việc làm -----
export const FISH = [
  { id: 'ca-ro', name: 'Cá rô', price: 1, chance: 0.45 },
  { id: 'ca-doi', name: 'Cá đối', price: 2, chance: 0.33 },
  { id: 'ca-chem', name: 'Cá chẽm', price: 4, chance: 0.17 },
  { id: 'ca-mu', name: 'Cá mú khổng lồ', price: 8, chance: 0.05 },
];
export const NET = { price: 2, maxPrize: 8, pointsPerCoin: 2 };

/** Chỗ nhận phở. `limit` là số giây để giao, tính từ quán. */
export const DELIVERIES: { id: string; name: string; x: number; z: number; limit: number; pay: number; thanks: string }[] = [
  { id: 'san', name: 'nhà sàn phía tây', x: -32.8, z: -4, limit: 17, pay: 4, thanks: 'Còn nóng hổi! Cảm ơn em nhé.' },
  { id: 'ong-tim', name: 'nhà ống tím cuối phố', x: 25.4, z: 43, limit: 17, pay: 3, thanks: 'Nhanh thế! Mình vừa mới gọi xong.' },
  { id: 'ut', name: 'nhà cô Út phía đông', x: 15.6, z: 1, limit: 25, pay: 5, thanks: 'Con giỏi quá, cô đang đói bụng.' },
  { id: 'dinh', name: 'trước cửa đình', x: 0, z: -13.6, limit: 25, pay: 5, thanks: 'Các cụ đang bàn việc làng, có phở là vui rồi.' },
  { id: 'ben', name: 'cuối bến câu', x: 0, z: 74, limit: 19, pay: 5, thanks: 'Ngồi câu cả buổi, giờ mới có gì bỏ bụng.' },
  { id: 'tham', name: 'nhà chị Thắm', x: -11, z: 20.4, limit: 17, pay: 3, thanks: 'Thơm quá! Em vào quán bác Tư làm luôn đi.' },
];

// ----- Sổ tay làng -----
export const STAMPS: { id: string; name: string; hint: string }[] = [
  { id: 'an-pho', name: 'Ăn một tô phở', hint: 'Quán phở bác Tư' },
  { id: 'ca-phe', name: 'Uống cà phê sữa đá', hint: 'Cà phê Bờ Ao' },
  { id: 'giao-pho', name: 'Giao ba tô phở đúng giờ', hint: 'Hỏi bác Tư ở quán phở' },
  { id: 'cau-ca', name: 'Câu được năm con cá', hint: 'Mua cần ở tạp hoá, ra bến câu' },
  { id: 'ban-ca', name: 'Bán cá ở chợ', hint: 'Sạp cá, đầu phía tây phố làng' },
  { id: 'net', name: 'Đạt 10 điểm Rắn săn mồi', hint: 'Tiệm net Rồng Lửa' },
  { id: 'ghi-ban', name: 'Ghi một bàn thắng', hint: 'Sân bóng phía đông, chạy vào bóng để sút' },
  { id: 'xe-dap', name: 'Sắm xe đạp', hint: 'Tiệm xe chú Ba' },
  { id: 'ngu', name: 'Ngủ một giấc ở nhà', hint: 'Nhà của bạn ở phía tây' },
  { id: 'nam-viec', name: 'Làm xong năm việc', hint: 'Tìm người có dấu ! trên đầu' },
  { id: 'ban-than', name: 'Thân với một người (6 tim)', hint: 'Hỏi thăm, giúp việc, tặng quà' },
  { id: 'sam-nha', name: 'Sắm ba món cho nhà', hint: 'Bàn trà trong nhà của bạn' },
  { id: 'ca-chep', name: 'Thả cá chép tiễn ông Táo', hint: 'Bà Mận bên bờ ao' },
  { id: 'mua-lan', name: 'Đánh trống cho lân múa', hint: 'Anh Lực lân ở sân đình' },
];
export const STAMP_PRIZE = 30;

// ----- Mạng đường cho dân làng đi -----
export const NODES: Record<string, [number, number]> = {
  s: [0, 40], w1: [-9.2, 40], w2: [-13, 40], w3: [-19.5, 40], w4: [-25, 40], w5: [-31, 40], cho: [-36, 40],
  e1: [6.6, 40], e2: [12, 40], e3: [19.2, 40], e4: [25, 40], e5: [30.5, 40],
  'd-pho': [-25, 37.2], 'd-tap-hoa': [-13, 37.2], 'd-net': [12, 37.2], 'd-ca-phe': [25, 37.2], 'd-xe-dap': [-9.2, 43.3],
  n1: [0, 30], n2: [0, 16], n3: [0, 7.4], san1: [2.4, 0.4], san2: [2.6, -7.6], dinh: [0, -13.4],
  t1: [-31, 32], t2: [-31, 25], t3: [-31, 17], t4: [-31, 11], t5: [-31, -4], g1: [-13, 16],
  d1: [30.5, 31], d2: [30.5, 22], d3: [29.5, 9], d4: [26.5, 5], d5: [26.5, -9], d6: [16, -7], d7: [11.5, -3.2], d8: [6.6, -2],
  a1: [22, 9.2], a2: [14.6, 9.6], a3: [9.4, 11], a4: [6.6, 8.6],
  b1: [0, 50], b2: [0, 60], b3: [0, 74],
  ru1: [36, -5],
};
export const LINKS: [string, string][] = [
  ['cho', 'w5'], ['w5', 'w4'], ['w4', 'w3'], ['w3', 'w2'], ['w2', 'w1'], ['w1', 's'], ['s', 'e1'], ['e1', 'e2'], ['e2', 'e3'], ['e3', 'e4'], ['e4', 'e5'],
  ['w4', 'd-pho'], ['w2', 'd-tap-hoa'], ['e2', 'd-net'], ['e4', 'd-ca-phe'], ['w1', 'd-xe-dap'],
  ['s', 'n1'], ['n1', 'n2'], ['n2', 'n3'], ['n3', 'san1'], ['san1', 'san2'], ['san2', 'dinh'], ['san1', 'd8'],
  ['w5', 't1'], ['t1', 't2'], ['t2', 't3'], ['t3', 't4'], ['t4', 't5'], ['t3', 'g1'], ['g1', 'n2'],
  ['e5', 'd1'], ['d1', 'd2'], ['d2', 'd3'], ['d3', 'd4'], ['d4', 'd5'], ['d5', 'd6'], ['d6', 'd7'], ['d7', 'd8'],
  ['d4', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['a4', 'n3'], ['s', 'b1'], ['b1', 'b2'], ['b2', 'b3'], ['d5', 'ru1'],
];

/** Chỗ dân làng dừng lại. Có `place` thì x, z tính trong căn nhà đó. `turn`: 0 là nhìn ra mặt tiền (hoặc phía nam). */
export interface Stop { node: string; x: number; z: number; turn: number; place?: PlaceId; sit?: boolean; home?: boolean; work?: boolean }
const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI;
export const STOPS: Record<string, Stop> = {
  'pho-1': { node: 'd-pho', place: 'pho', x: 1.1, z: -1.5, turn: E, sit: true }, 'pho-2': { node: 'd-pho', place: 'pho', x: 2.7, z: -1.5, turn: W, sit: true },
  'pho-3': { node: 'd-pho', place: 'pho', x: -2, z: 1.5, turn: E, sit: true }, 'pho-4': { node: 'd-pho', place: 'pho', x: -0.4, z: 1.5, turn: W, sit: true },
  'cf-1': { node: 'd-ca-phe', place: 'ca-phe', x: 1.1, z: -1.5, turn: E, sit: true }, 'cf-2': { node: 'd-ca-phe', place: 'ca-phe', x: 2.7, z: -1.5, turn: W, sit: true },
  'cf-3': { node: 'd-ca-phe', place: 'ca-phe', x: -2, z: 1.5, turn: E, sit: true }, 'cf-4': { node: 'd-ca-phe', place: 'ca-phe', x: -0.4, z: 1.5, turn: W, sit: true },
  'net-1': { node: 'd-net', place: 'net', x: -3.2, z: -1.95, turn: N, sit: true }, 'net-2': { node: 'd-net', place: 'net', x: -1.6, z: -1.95, turn: N, sit: true },
  'net-3': { node: 'd-net', place: 'net', x: -3, z: 0, turn: W, sit: true }, 'net-4': { node: 'd-net', place: 'net', x: -3, z: 1.5, turn: W, sit: true },
  'th-1': { node: 'd-tap-hoa', place: 'tap-hoa', x: 1.2, z: 1.5, turn: 2.4 }, 'th-2': { node: 'd-tap-hoa', place: 'tap-hoa', x: -1.2, z: -1.6, turn: N },
  'xe-1': { node: 'd-xe-dap', place: 'xe-dap', x: 0, z: 1.4, turn: 2.6 },
  'cho-1': { node: 'cho', x: -38.4, z: 37, turn: N }, 'cho-2': { node: 'cho', x: -33.8, z: 37, turn: N }, 'cho-3': { node: 'cho', x: -37.6, z: 43.2, turn: 0 }, 'cho-4': { node: 'cho', x: -34.3, z: 43.2, turn: 0 },
  'ruong-1': { node: 'ru1', x: 34, z: -8, turn: E, work: true }, 'ruong-2': { node: 'ru1', x: 38.5, z: -3, turn: W, work: true },
  'dinh-1': { node: 'dinh', x: 1.6, z: -13.6, turn: 0 }, 'dinh-2': { node: 'dinh', x: 2.9, z: -13.2, turn: W }, 'dinh-3': { node: 'dinh', x: -1.8, z: -13.4, turn: E }, 'san-1': { node: 'san1', x: 4.4, z: 0.6, turn: W }, 'san-2': { node: 'n3', x: 1.8, z: 6.6, turn: W },
  'ben-1': { node: 'b3', x: 3.5, z: 79, turn: E, sit: true }, 'ben-2': { node: 'b3', x: -3.5, z: 78, turn: W, sit: true },
  'bong-1': { node: 'd2', x: 31.6, z: 21, turn: E }, 'ao-1': { node: 'a1', x: 22, z: 10.6, turn: 0 }, 'ao-2': { node: 'a1', x: 19.6, z: 10.4, turn: 0.4 }, 'pho-lang': { node: 'e1', x: 5, z: 42.6, turn: E },
  // Chỗ dạo mát dọc phố.
  'dao-1': { node: 'e3', x: 18, z: 42.4, turn: W }, 'dao-2': { node: 'w3', x: -19.4, z: 37.7, turn: E }, 'dao-3': { node: 's', x: 1.4, z: 38, turn: 0 }, 'dao-4': { node: 'b1', x: 1.5, z: 51, turn: 0 }, 'dao-5': { node: 'n2', x: 1.6, z: 17.5, turn: W }, 'dao-6': { node: 'e5', x: 32, z: 38.6, turn: W },
  'dao-7': { node: 's', x: -3.4, z: 41.6, turn: 0.5 }, 'dao-8': { node: 'b2', x: 1.1, z: 63, turn: E }, 'dao-9': { node: 'cho', x: -36, z: 41.4, turn: N },
  // Về nhà thì đi vào trong, không thấy nữa.
  'nha-san': { node: 't5', x: -33.4, z: -4, turn: W, home: true }, 'nha-tay': { node: 't2', x: -33, z: 25, turn: W, home: true },
  'nha-1': { node: 'w4', x: -26, z: 43.6, turn: 0, home: true }, 'nha-2': { node: 'w3', x: -19.5, z: 43.6, turn: 0, home: true },
  'nha-3': { node: 'e2', x: 13, z: 43.6, turn: 0, home: true }, 'nha-4': { node: 'e3', x: 19.2, z: 43.6, turn: 0, home: true }, 'nha-5': { node: 'e4', x: 25.4, z: 43.6, turn: 0, home: true },
};

// ----- Dân cư -----
export interface ResidentData { id: ResidentId; name: string; look: Look; scale?: number; pace: number; /** [giờ bắt đầu, chỗ tới] */ day: [number, string][] }
const stroll = (from: number, to: number, stops: string[], home: string): [number, string][] => {
  const day: [number, string][] = [];
  for (let h = from, i = 0; h < to; h += 1, i++) day.push([h, stops[i % stops.length]]);
  return [...day, [to, home]];
};
export const RESIDENTS: ResidentData[] = [
  { id: 'bac-nam', name: 'Bác Năm', pace: 1.7, look: { top: '#5d6b4a', bottom: '#2c2a30', hat: 'non', hair: 'ngan' }, day: [[5.5, 'ruong-1'], [11, 'pho-1'], [13, 'ruong-1'], [17, 'cf-1'], [21, 'nha-san']] },
  { id: 'co-lanh', name: 'Cô Lành', pace: 1.8, look: { outfit: 'ba-ba', top: '#4f8a6b', bottom: '#1e1b22', accent: '#d5efe0', hat: 'non', hair: 'bui' }, day: [[5.5, 'ruong-2'], [10, 'cho-2'], [13, 'ruong-2'], [17.5, 'th-1'], [20, 'nha-san']] },
  { id: 'tuan', name: 'Tuấn', pace: 2.3, look: { top: '#e8442e', bottom: '#27324f' }, day: [[7, 'pho-3'], [9, 'net-1'], [12.5, 'pho-lang'], [14, 'net-1'], [18, 'bong-1'], [20, 'net-1'], [23, 'nha-1']] },
  { id: 'minh', name: 'Minh', pace: 2.3, look: { top: '#2f9ad6', bottom: '#3a3a44' }, day: [[8, 'net-2'], [12, 'pho-4'], [14, 'net-2'], [22.5, 'nha-2']] },
  { id: 'ba-tam', name: 'Bà Tám', pace: 1.3, look: { outfit: 'ba-ba', top: '#8a5a86', bottom: '#1e1b22', accent: '#f0ddee', hair: 'bui' }, day: [[6, 'cho-1'], [9, 'dinh-1'], [12, 'san-1'], [16, 'cho-4'], [19, 'nha-tay']] },
  { id: 'chi-hoa', name: 'Chị Hoa', pace: 1.9, look: { outfit: 'ao-dai', top: '#5fa8d3', bottom: '#fbf7ee', accent: '#ffffff', hair: 'dai' }, day: [[7, 'pho-2'], [9, 'dinh-2'], [12, 'cf-3'], [15, 'th-2'], [17, 'san-2'], [20.5, 'nha-4']] },
  { id: 'chu-dung', name: 'Chú Dũng', pace: 1.8, look: { top: '#c9a24b', bottom: '#4a4038' }, day: [[5, 'ben-1'], [11.5, 'pho-2'], [13, 'cf-4'], [15, 'ben-1'], [20, 'cf-2'], [22.5, 'nha-3']] },
  { id: 'ong-tin', name: 'Ông Tín', pace: 1.2, look: { outfit: 'ngu-than', top: '#54413a', bottom: '#f5f1e6', accent: '#d8c08a', hat: 'khan', beard: true }, day: [[6, 'cf-2'], [10, 'dinh-3'], [13, 'ao-2'], [17, 'san-1'], [20, 'nha-5']] },
  { id: 'be-na', name: 'Bé Na', pace: 2.5, scale: 0.68, look: { top: '#ff8ad4', bottom: '#5c4a8a', hair: 'dai' }, day: [[7, 'th-2'], [9, 'bong-1'], [12, 'th-2'], [14, 'ao-1'], [17, 'pho-lang'], [19.5, 'nha-5']] },
  { id: 'anh-phuc', name: 'Anh Phúc', pace: 2, look: { top: '#f1f1ec', bottom: '#2b4a6b' }, day: [[6.5, 'ben-2'], [10, 'xe-1'], [12, 'cf-1'], [14, 'cho-3'], [16.5, 'net-3'], [21, 'cf-3'], [23.5, 'nha-1']] },
  // Ba người hay đi dạo, cứ một giờ lại đổi chỗ cho phố luôn có người qua lại.
  { id: 'co-thu', name: 'Cô Thu', pace: 1.7, look: { outfit: 'ba-ba', top: '#d9688a', bottom: '#1e1b22', accent: '#ffe3ec', hair: 'dai' }, day: stroll(6.2, 21.5, ['dao-1', 'dao-6', 'dao-2'], 'nha-4') },
  { id: 'ong-bay', name: 'Ông Bảy', pace: 1.4, look: { top: '#7f8c6a', bottom: '#4a4038', beard: true, hat: 'non' }, day: stroll(5.6, 20.5, ['dao-5', 'dao-8', 'dao-4'], 'nha-2') },
  { id: 'hung', name: 'Hùng', pace: 2.1, look: { top: '#ffb02e', bottom: '#27324f' }, day: stroll(7.4, 22.5, ['dao-3', 'dao-9', 'dao-7'], 'nha-3') },
];

/** Người bán đứng tại chỗ. `shop` là mở bảng mua bán. */
export type KeeperId = Exclude<ShopId, 'cho-hoa'> | 'net' | 'cho-ca' | 'cho-hoa';
export const KEEPERS: { id: KeeperId; name: string; look: Look; place?: PlaceId; x: number; z: number; turn: number }[] = [
  { id: 'pho', name: 'Bác Tư', place: 'pho', x: -2.7, z: -2.6, turn: 0, look: { top: '#f4f1ea', bottom: '#2c2a30', hat: 'khan', hatColor: '#c92a2a' } },
  { id: 'tap-hoa', name: 'Cô Sáu', place: 'tap-hoa', x: 2.6, z: -0.9, turn: 0, look: { outfit: 'ba-ba', top: '#2f8f6b', bottom: '#1e1b22', accent: '#d5efe0', hair: 'bui' } },
  { id: 'net', name: 'Anh Long', place: 'net', x: 3, z: -0.2, turn: 0, look: { top: '#1c1c28', bottom: '#33415f' } },
  { id: 'ca-phe', name: 'Chị Mai', place: 'ca-phe', x: -2.7, z: -2.6, turn: 0, look: { top: '#7a4a21', bottom: '#2b2230', hair: 'dai' } },
  { id: 'xe-dap', name: 'Chú Ba', place: 'xe-dap', x: -1.2, z: -1.5, turn: 0, look: { top: '#3f6d94', bottom: '#33302e' } },
  { id: 'banh-mi', name: 'Dì Năm', x: 6.6, z: 46, turn: Math.PI, look: { outfit: 'ba-ba', top: '#d98324', bottom: '#1e1b22', accent: '#fbe3c4', hat: 'non' } },
  { id: 'cho-ca', name: 'Chị Bống', x: -38, z: 33.9, turn: 0, look: { outfit: 'ba-ba', top: '#3a7fa8', bottom: '#1e1b22', accent: '#d6ecf7', hat: 'non' } },
  { id: 'cho-hoa', name: 'Cô Cúc', x: -34, z: 46.3, turn: Math.PI, look: { outfit: 'ao-dai', top: '#e07a9b', bottom: '#fbf7ee', accent: '#ffe066', hair: 'dai' } },
];

/** Câu nói bâng quơ, chọn theo chỗ đang đứng (phần chữ trước dấu gạch cuối). */
export const CHATTER: Record<string, string[]> = {
  pho: ['Nước phở bác Tư ngọt xương thật!', 'Cho thêm ít hành nhé bác ơi!', 'Ăn sáng thế này mới đủ sức.'],
  cf: ['Ngồi đây ngắm ao mát ghê.', 'Cà phê đậm, tỉnh cả người.', 'Chiều nay gió nồm dễ chịu quá.'],
  net: ['Đợi tí, đang dở trận!', 'Bạn thử máy trống kia đi.', 'Kỷ lục Rắn săn mồi là của mình đó.'],
  th: ['Cô Sáu ơi, còn kẹo dừa không?', 'Mua gói muối mà cứ đứng ngắm mãi.'],
  xe: ['Xe mình lại xẹp lốp rồi.'],
  cho: ['Cá tươi quá, mới lên bến à?', 'Bớt cho em một xu nhé!', 'Hoa cúc năm nay nở đẹp ghê.'],
  ruong: ['Lúa sắp trổ bông rồi.', 'Con trâu nhà mình chăm lắm.'],
  dinh: ['Đình làng mình cổ lắm rồi đó.', 'Tết này làng mở hội to.'],
  san: ['Trời hôm nay đẹp ghê.', 'Cây nêu dựng xong là thấy Tết.'],
  ben: ['Suỵt, cá đang tới gần...', 'Phao chìm là phải giật ngay.'],
  bong: ['Sút đi! Sút đi!', 'Khung thành trống kìa!'],
  ao: ['Mấy con vịt bơi vui quá.'],
  'pho-lang': ['Phố làng dạo này đông vui thật.', 'Bánh mì dì Năm giòn rụm.'],
  di: ['Chào em!', 'Đi đâu đấy?', 'Mình đang vội chút.', 'Hôm nay làng đông vui nhỉ.'],
  dao: ['Đi dạo một vòng cho khoẻ.', 'Em ăn sáng chưa?', 'Phố mình sạch đẹp ghê.', 'Nghe nói dưới bến đang có cá mú to lắm!'],
  toi: ['Tối rồi, về nhà thôi.', 'Đèn phố lên đẹp quá.'],
};
export const chatterOf = (stop: string) => CHATTER[stop] ?? CHATTER[stop.replace(/-\d+$/, '')] ?? CHATTER.di;
