import type { Look } from '../entities/Person';
import type { XeId } from './xe.ts';

/** NỘI DUNG THẾ GIỚI MỞ: việc theo xe, cuộc đua, chim Lạc, gara, nhân vật. Sửa số, thêm mục ở đây. */
export type ViecXe = 'cho-khach' | 'cho-hang' | 'xe-buyt' | 'thuyen' | 'bay' | 'tuan-tra' | 'cuu-thuong' | 'cuu-hoa';
export const VIEC_XE: Record<ViecXe, { name: string; xe: XeId[]; start: string; /** Tiền mỗi 100 m và tiền mở cửa. */ rate: number; base: number }> = {
  'cho-khach': { name: 'Chở khách', xe: ['xe-tay-ga', 'taxi', 'xe-con', 'xich-lo', 'xe-lam', 'xe-the-thao', 'xe-jeep', 'xe-dien', 'voi'], start: 'Có khách gọi xe! Tới chỗ khách đang vẫy.', rate: 1.1, base: 3 },
  'cho-hang': { name: 'Giao hàng', xe: ['xe-tai'], start: 'Nhận hàng rồi! Giao đủ ba nơi, đừng làm vỡ.', rate: 1.3, base: 6 },
  'xe-buyt': { name: 'Chạy tuyến xe buýt', xe: ['xe-buyt'], start: 'Tới lượt chạy tuyến! Dừng đúng từng trạm.', rate: 1.2, base: 5 },
  thuyen: { name: 'Giao hàng đường thuỷ', xe: ['ca-no', 'moto-nuoc', 'xuong-cuu-ho', 'ghe-ba-la', 'ghe-hang', 'thuyen-rong'], start: 'Bà con nhờ chở ít hàng qua sông, qua vịnh.', rate: 1.5, base: 4 },
  bay: { name: 'Thả quà từ trên trời', xe: ['may-bay', 'truc-thang', 'dieu-luon', 'khinh-khi-cau'], start: 'Thùng quà đã chất lên máy bay! Bay thấp qua vòng sáng để thả.', rate: 0.9, base: 6 },
  'tuan-tra': { name: 'Tuần tra', xe: ['xe-cong-an'], start: 'Có xe phóng nhanh vượt ẩu! Bám sát để buộc nó dừng lại.', rate: 0, base: 12 },
  'cuu-thuong': { name: 'Cứu thương', xe: ['xe-cuu-thuong'], start: 'Có người cần giúp! Đón hai người rồi chạy về Bệnh viện, nhớ chạy êm.', rate: 1.2, base: 8 },
  'cuu-hoa': { name: 'Chữa cháy', xe: ['xe-cuu-hoa'], start: 'Có đám cháy! Tới gần, dừng xe rồi giữ Space để phun nước.', rate: 1.2, base: 9 },
};
export const viecOfXe = (x: XeId): ViecXe | undefined => (Object.keys(VIEC_XE) as ViecXe[]).find((k) => VIEC_XE[k].xe.includes(x));
/** Câu khách nói lúc lên và xuống xe. */
export const KHACH = {
  len: ['Cho mình tới {noi} nhé!', 'Chở em qua {noi} với, em đang vội.', 'Bác về {noi}, chạy từ từ thôi cháu.', 'Anh ơi, {noi} bao xa vậy? Đi luôn!', 'Tới {noi} giúp mình, mình thưởng thêm.'],
  xuong: ['Tới rồi! Cảm ơn nhiều nha.', 'Chạy êm ghê, gửi bạn thêm tiền nước.', 'Nhanh thiệt! Lần sau gọi bạn nữa.'], xoc: ['Trời ơi, chạy gì mà xóc dữ vậy!', 'Hú hồn, tí nữa rớt nón...'],
};
/** Bến giao hàng trên nước. */
export const BEN: { name: string; x: number; z: number }[] = [
  { name: 'Bến câu làng', x: 8, z: 92 }, { name: 'Chợ Nổi', x: -356, z: 34 }, { name: 'Đảo Kho Báu', x: 44, z: 326 }, { name: 'Bãi Biển Nắng', x: -198, z: 312 }, { name: 'Nhà nổi giữa vịnh', x: 84, z: 336 },
  { name: 'Cảng Rồng', x: 620, z: 100 }, { name: 'Đảo Ngọc', x: 489, z: 468 }, { name: 'Đảo Hoang', x: -50, z: 668 }, { name: 'Đảo Hoả Sơn', x: 501, z: -532 }, { name: 'Bờ Đồi Cát', x: -369, z: 416 },
  { name: 'Đảo phía nam', x: 0, z: 505 }, { name: 'Bờ Phố Thị', x: 176, z: 60 }, { name: 'Cửa sông miền Tây', x: -130, z: -20 }, { name: 'Đảo Đá Tây', x: -64, z: 392 },
];

export interface Race { id: string; name: string; way: 'bo' | 'nuoc' | 'bay' | 'luon'; note: string; at: [number, number, number]; /** Xe cho mượn. */ xe: XeId; /** Xe của ba đối thủ. */ doi?: XeId[]; /** Cổng phải qua lần lượt: [x, z] hoặc [x, z, độ cao so với mặt đất]. */ gates: ([number, number] | [number, number, number])[]; laps?: number; /** Mốc giây cho vàng, bạc, đồng. */ medal: [number, number, number]; pay: number }
export const RACES: Race[] = [
  { id: 'pho', name: 'Vòng phố đêm', way: 'bo', note: 'Hai vòng quanh Phố Thị, bốn tay đua', at: [380, 50, -Math.PI / 2], xe: 'xe-the-thao', gates: [[355, 50], [305, 50], [255, 50], [255, 0], [255, -50], [305, -50], [355, -50], [405, -50], [455, -50], [455, 0], [455, 50], [405, 50]], laps: 2, medal: [75, 95, 125], pay: 24 },
  { id: 'deo', name: 'Leo đèo Cổng Trời', way: 'bo', note: 'Đường đất khúc khuỷu từ Bản Mây lên chùa', at: [-34, -290, 0], xe: 'xe-jeep', gates: [[-85, -312], [-12, -345], [-98, -372], [-28, -402], [-92, -432]], medal: [44, 58, 78], pay: 26 },
  { id: 'xuyen', name: 'Xuyên thế giới', way: 'bo', note: 'Từ Phố Thị qua đèo, qua rừng, về tới biển', at: [355, -166, Math.PI], xe: 'xe-con', gates: [[345, -210], [272, -262], [205, -285], [120, -285], [-20, -282], [-100, -268], [-165, -262], [-240, -240], [-305, -180], [-318, -128], [-312, -30], [-292, 62], [-318, 150], [-292, 222], [-270, 300]], medal: [92, 112, 145], pay: 40 },
  { id: 'vinh', name: 'Lướt vịnh đá', way: 'nuoc', note: 'Lách giữa các ngọn núi đá', at: [26, 98, 0], xe: 'moto-nuoc', gates: [[60, 170], [112, 246], [140, 330], [82, 420], [92, 480], [-20, 510], [-90, 450], [-150, 400], [-118, 316], [-60, 220], [28, 122]], medal: [48, 60, 80], pay: 28 },
  { id: 'song', name: 'Đua ghe sông nước', way: 'nuoc', note: 'Từ cửa sông vào chợ nổi rồi vòng về', at: [-120, -36, -Math.PI / 2], xe: 'ca-no', gates: [[-160, -23], [-210, -8], [-262, 6], [-318, 14], [-352, 30], [-378, 92], [-420, 135], [-352, 30], [-318, 14], [-262, 6], [-190, -14], [-130, -32]], medal: [48, 57, 78], pay: 28 },
  { id: 'troi', name: 'Vòng trời Cánh Cò', way: 'bay', note: 'Bay qua những chiếc vòng quanh thế giới', at: [356, -268, Math.PI / 2], xe: 'may-bay', gates: [[500, -200, 60], [430, -20, 95], [330, 60, 60], [270, 285, 45], [100, 372, 40], [-30, 330, 45], [-250, 280, 45], [-350, 30, 40], [-245, -270, 60], [-60, -400, 60], [60, -372, 60], [215, -310, 50], [372, -268, 40]], medal: [62, 76, 100], pay: 40 },
  { id: 'luon', name: 'Thả diều Đỉnh Cờ', way: 'luon', note: 'Nhảy khỏi đỉnh núi, lượn qua từng vòng', at: [-44, -488, 0], xe: 'dieu-luon', gates: [[-24, -430, 34], [30, -372, 40], [10, -320, 32], [-20, -262, 26], [-20, -205, 14]], medal: [24, 30, 42], pay: 24 },
  { id: 'tuyet', name: 'Đổ đèo Đỉnh Tuyết', way: 'bo', note: 'Xe trượt tuyết lao từ đỉnh núi xuống Làng Noel', at: [57, -806, Math.PI], xe: 'xe-truot-tuyet', gates: [[18, -862], [152, -782], [-8, -756], [128, -706], [-12, -664], [112, -606]], medal: [58, 74, 96], pay: 34, doi: ['xe-truot-tuyet', 'xe-truot-tuyet', 'xe-truot-tuyet'] },
  { id: 'cat', name: 'Rally Đồi Cát', way: 'bo', note: 'Một vòng quanh sa mạc, cát bay mù trời', at: [-474, 322, -Math.PI / 2], xe: 'xe-dia-hinh', gates: [[-560, 330], [-690, 318], [-738, 430], [-650, 556], [-512, 505], [-470, 322]], medal: [52, 66, 88], pay: 32, doi: ['xe-dia-hinh', 'xe-jeep', 'xe-dia-hinh'] },
  { id: 'ngoc', name: 'Vòng Đảo Ngọc', way: 'bo', note: 'Hai vòng ven biển, đường nhựa mịn', at: [560, 427, 1.9], xe: 'xe-the-thao', gates: [[628, 408], [716, 478], [716, 572], [628, 600], [536, 560], [548, 432]], laps: 2, medal: [62, 80, 105], pay: 36, doi: ['xe-the-thao', 'xe-the-thao', 'xe-con'] },
  { id: 'cang', name: 'Cảng đêm', way: 'bo', note: 'Ba vòng giữa rừng thùng hàng', at: [562, 34, Math.PI / 2], xe: 'xe-con', gates: [[724, 34], [724, -50], [556, -50], [556, 34]], laps: 3, medal: [92, 115, 145], pay: 34 },
  { id: 'voi', name: 'Hội đua voi', way: 'bo', note: 'Voi chạy chậm mà vui, cả buôn ra cổ vũ', at: [-590, -198, -Math.PI / 2], xe: 'voi', gates: [[-656, -224], [-722, -262]], medal: [24, 30, 42], pay: 26, doi: ['voi', 'voi', 'voi'] },
  { id: 'ngua', name: 'Đua ngựa Kinh Thành', way: 'bo', note: 'Hai vòng quanh hoàng cung, vó ngựa rầm rập', at: [818, -665, Math.PI / 2], xe: 'ngua', gates: [[859, -712], [812, -759], [765, -712], [812, -665]], laps: 2, medal: [52, 62, 85], pay: 30, doi: ['ngua', 'bach-ma', 'ngua'] },
  { id: 'trang', name: 'Vòng Trăng Rằm', way: 'bo', note: 'Ba vòng quanh đảo dưới ánh đèn lồng', at: [170, 611, 1.3], xe: 'xe-con', gates: [[256, 652], [262, 738], [172, 790], [76, 752], [84, 652], [162, 610]], laps: 3, medal: [118, 145, 185], pay: 34 },
  { id: 'lua', name: 'Vòng lửa Hoả Sơn', way: 'bay', note: 'Lượn quanh miệng núi lửa đang bốc khói', at: [356, -268, Math.PI / 2], xe: 'may-bay', gates: [[500, -330, 60], [600, -480, 70], [690, -640, 60], [560, -760, 60], [440, -640, 60], [540, -500, 80], [440, -330, 60]], medal: [58, 74, 98], pay: 38 },
];
export const raceOf = (id: string) => RACES.find((r) => r.id === id);

/** Chim Lạc vàng: [x, z, cao hơn mặt đứng bao nhiêu]. Có con phải leo, bơi hoặc bay mới lấy được. */
export const BIRDS: [number, number, number][] = [
  [0, 78, 1.4], [28, -4, 1.4], [330, -65, 1.4], [380, -63.5, 1.8], [380, 24, 1.6], [430, -100, 1.4], [270, 290, 1.4], [211, 290, 1.4], [270, 344, 1.4], [308, 238, 1.4],
  [-118, -441, 1.6], [-62, -494, 1.6], [38, -300, 1.4], [60, -372, 1.4], [-128, -372, 1.4], [218, -324, 1.4], [262, -331, 1.4], [500, -268, 1.4], [-245, -262, 1.4], [-307, -294, 1.4],
  [-205, -300, 1.2], [-264, -40, 2.9], [-354, 28, 1.2], [-436, -30, 1.4], [-478, 14, 1.4], [-388, 268, 1.6], [-262, 306, 1.4], [0, 334, 1.4], [104, 372, 1.4], [30, 470, 1.4], [-149, 468.5, 1.4], [-14, 210, 1.4],
  [112, -640, 16], [60, -812, 1.6], [150, -782, 1.4], [-655, -262, 1.4], [-700, -320, 1.4], [-482, 347, 13], [-615, 420, 1.6], [-690, 340, 1.4], [640, -14, 1.4], [632, 505, 1.6], [560, -602, 1.4], [-70, 740, 1.4],
  [168, 38, 9], [-178, 40, 9], [330, -30, 16], [355, -75, 48], [112, 738, 1.4], [200, 722.4, 1.4],
];
export const BIRD_PAY = 2, BIRD_SET = 9, BIRD_BONUS = 15;

export interface Hero { id: string; name: string; note: string; gift: string; need: string; look?: Look; /** Hệ số riêng của từng người. */ run?: number; jump?: number; swim?: number; bo?: number; nuoc?: number; troi?: number; pay?: number; calm?: number }
export const HEROES: Hero[] = [
  { id: 'minh', name: 'Mình', note: 'Mặc bộ đồ đang chọn ở sạp chị Ban', gift: 'Người làng ai cũng quen mặt', need: '' },
  { id: 'teo', name: 'Tèo Giao Hàng', note: 'Thuộc mọi con hẻm ở Phố Thị', gift: 'Lái xe bốc hơn, bẻ lái ngọt hơn', need: 'Chở xong 5 chuyến khách', bo: 1.14, look: { top: '#e8590c', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#e8590c' } },
  { id: 'may', name: 'Mây', note: 'Cô gái Bản Mây đi rừng từ bé', gift: 'Chạy nhanh, nhảy rất cao', need: 'Tìm được 9 chim Lạc', run: 1.25, jump: 1.45, look: { outfit: 'thai', top: '#8a2f4f', bottom: '#1a1a24', accent: '#ffd23f', sash: '#2fa36b', hat: 'pieu', hair: 'bui' } },
  { id: 'ut', name: 'Út Lục Bình', note: 'Lớn lên trên ghe ở Chợ Nổi', gift: 'Bơi như cá, lái thuyền nhanh', need: 'Giao xong 4 chuyến đường thuỷ', swim: 1.9, nuoc: 1.2, look: { outfit: 'ba-ba', top: '#4f8f7a', bottom: '#1e1b22', accent: '#d9f0e2', hat: 'non', scarf: 'ran', hair: 'dai' } },
  { id: 'ba-don', name: 'Cậu Ba Đờn', note: 'Nghệ sĩ Phố Cổ, đi đâu cũng có người mến', gift: 'Được trả công nhiều hơn 25%', need: 'Ghé đủ 10 vùng', pay: 1.25, look: { outfit: 'ngu-than', top: '#1f6f5a', bottom: '#f5f1e6', accent: '#f0c14b', hat: 'khan', hatColor: '#16213d' } },
  { id: 'co', name: 'Cơ trưởng Cánh Cò', note: 'Bay từ thuở sân bay còn là ruộng', gift: 'Máy bay, trực thăng, diều nhanh hơn', need: 'Có huy chương ở Vòng trời Cánh Cò', troi: 1.2, look: { top: '#f2f0ea', bottom: '#1f2a44', hat: 'canh-chuon', hatColor: '#1f2a44', beard: true } },
  { id: 'bay', name: 'Bảy Lì', note: 'Tay đua về hưu, giờ mở gara', gift: 'Công an nguôi giận nhanh gấp đôi', need: 'Thắng 4 cuộc đua', bo: 1.08, calm: 2, look: { top: '#2b2b38', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#d92b3a' } },
  { id: 'chi-hang', name: 'Chị Hằng', note: 'Tiên nữ dời nhà từ cung trăng xuống đảo', gift: 'Nhảy cao gấp đôi, nhẹ như trên mặt trăng', need: 'Ăn được 60 bánh trong mê cung', jump: 1.6, run: 1.1, look: { outfit: 'ao-dai', top: '#d9c7ff', bottom: '#fbf7ee', accent: '#ffe9a0', hair: 'dai' } },
  { id: 'thuy-cung', name: 'Công chúa Thuỷ Cung', note: 'Con gái út Vua Thuỷ Tề, mê xem hội trên bờ', gift: 'Lặn không cần lấy hơi, bơi nhanh như cá', need: 'Tìm đủ 12 viên ngọc và rương báu dưới Vịnh Thuỷ Cung', swim: 2.6, jump: 1.2, look: { outfit: 'ao-dai', top: '#2fc4b8', bottom: '#d9fff4', accent: '#ff9fb8', hair: 'dai' } },
  { id: 'dong-the', name: 'Cascadeur Sao Khuya', note: 'Ngã cú nào cũng đẹp như phim', gift: 'Lái xe rất bốc, nhảy cao', need: 'Đạt từ 2 sao ở cả năm cảnh đóng thế', bo: 1.18, jump: 1.3, look: { outfit: 'hoodie', top: '#22242c', bottom: '#33363f', accent: '#ffcf3f', glasses: 'ram', hair: 'dung' } },
  { id: 'phi-hanh', name: 'Phi hành gia Sao Vàng', note: 'Đi xa nhất làng, về vẫn thèm phở', gift: 'Nhảy rất cao, lái máy bay nhanh', need: 'Nhặt đủ 10 pha lê trên Mặt Trăng', jump: 1.5, run: 1.2, troi: 1.2, look: { top: '#f4f2ec', bottom: '#f4f2ec', hat: 'bao-hiem', hatColor: '#f4f2ec', accent: '#d9303a' } },
  { id: 'ky-thu', name: 'Kỳ thủ Bờ Hồ', note: 'Ngồi yên mà thắng cả phố', gift: 'Tính trước ba nước: trả công thêm 20%, công an nể mặt', need: 'Thắng Cụ Quế ở mức khó nhất', pay: 1.2, calm: 1.6, look: { outfit: 'ngu-than', top: '#1f3a2c', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'khan', hatColor: '#13241b', glasses: 'tron' } },
  { id: 'cuu-ho', name: 'Đội trưởng Cứu Hộ', note: 'Nước lên tới đâu, xuồng tới đó', gift: 'Bơi cực nhanh, được trả công thêm 15%', need: 'Đạt 120 điểm cứu hộ mùa nước nổi ở Miền Tây', swim: 1.6, pay: 1.15, look: { outfit: 'ba-ba', top: '#f2701d', bottom: '#22252b', hat: 'bao-hiem', hatColor: '#ffcf3f', hair: 'ngan' } },
  { id: 'dao-vu', name: 'Bậc Thầy Phi Vụ', note: 'Kế hoạch A tới Z đều có, thường xài tới kế hoạch L', gift: 'Trả công thêm 30%, công an mau nguội, lái xe bốc hơn', need: 'Làm xong cả sáu cách trong Hầm Phi Vụ', pay: 1.3, calm: 1.5, bo: 1.1, look: { outfit: 'vest', top: '#23272e', bottom: '#23272e', accent: '#e0382e', hat: 'phot', hatColor: '#23272e' } },
  { id: 'trang-nguyen', name: 'Trạng Nguyên', note: 'Áo gấm về làng, võng anh đi trước', gift: 'Được trả công nhiều hơn 20%, chạy bền', need: 'Đạt 90 điểm ở Khoa thi Trạng Nguyên', run: 1.15, pay: 1.2, look: { outfit: 'ngu-than', top: '#c9252b', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#22242c' } },
  { id: 'than-tien', name: 'Thần Tiễn Cấm Vệ', note: 'Bắn trúng cả cái bóng của mũi tên trước', gift: 'Cưỡi ngựa và lái xe nhanh hơn, nhảy cao', need: 'Đạt 180 điểm ở Cưỡi ngựa bắn cung', jump: 1.3, bo: 1.12, look: { outfit: 'ngu-than', top: '#2f4a8a', bottom: '#22242c', accent: '#ffd23f', sash: '#b3261e', hat: 'khan', hatColor: '#b3261e' } },
  { id: 'tac-ke', name: 'Cô Tắc Kè', note: 'Đứng im ba tiếng không ai biết', gift: 'Nhảy cao, công an rất mau quên mặt', need: 'Đạt 85 điểm trốn tìm biến hình ở Bãi Rơm', jump: 1.3, calm: 2, look: { outfit: 'tu-than', top: '#5fae4a', bottom: '#3f7a35', accent: '#ffd23f', hat: 'hoa', hair: 'dai' } },
  { id: 'ca-si', name: 'Ca sĩ Sao Đêm', note: 'Hát một câu, cả phố im phăng phắc', gift: 'Chạy nhanh, được trả công thêm 15%', need: 'Hát karaoke đạt 90 điểm', run: 1.2, pay: 1.15, look: { outfit: 'vest', top: '#8a2fd0', bottom: '#1e1b22', accent: '#ff7ad0', hair: 'dung', glasses: 'sao' } },
  { id: 'truong-tau', name: 'Trưởng tàu Vòng Quanh Làng', note: 'Đúng giờ tới từng giây, chưa lố ga bao giờ', gift: 'Lái xe bốc, được trả công thêm 20%', need: 'Đạt 26 điểm khi lái tàu trên cao', bo: 1.12, pay: 1.2, look: { top: '#2a3f6b', bottom: '#1f2a44', hat: 'canh-chuon', hatColor: '#d9402f', accent: '#ffd23f', beard: true } },
  { id: 'te-nuoc', name: 'Vua té nước', note: 'Trời nắng mấy cũng không sợ', gift: 'Chạy nhanh, nhảy cao, bơi khoẻ', need: 'Đạt 40 điểm trong trận súng nước', run: 1.3, jump: 1.25, swim: 1.6, look: { top: '#2fb8d6', bottom: '#ffd23f', shorts: true, hat: 'canh-chuon', hatColor: '#ff7fc0' } },
  { id: 'lao-ngu', name: 'Lão Ngư', note: 'Biển kể chuyện, lão gật đầu', gift: 'Bơi như cá, lái thuyền nhanh nhất vùng', need: 'Câu được 14 loài cá', swim: 2.4, nuoc: 1.18, look: { outfit: 'ba-ba', top: '#3f5f7a', bottom: '#1e1b22', hat: 'non', beard: true, scarf: 'ran' } },
  { id: 'ke-chuyen', name: 'Người kể chuyện', note: 'Đi tới đâu, chuyện hay theo tới đó', gift: 'Làm gì cũng được thêm 30% xu, nhảy cao', need: 'Nghe hết các câu chuyện của người lạ', pay: 1.3, jump: 1.2, run: 1.15, look: { outfit: 'ngu-than', top: '#5a3fd0', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'khan', hatColor: '#2a1a6b', beard: true } },
  { id: 'hiep-si', name: 'Hiệp sĩ đường phố', note: 'Đi đâu thấy chuyện bất bình là ra tay', gift: 'Chạy nhanh, lái xe bốc, công an nể mặt', need: 'Giúp người dọc đường 10 lần', run: 1.35, jump: 1.15, bo: 1.08, calm: 1.6, look: { top: '#1f2f6b', bottom: '#23242c', hat: 'bao-hiem', hatColor: '#1f2f6b', scarf: 'ran' } },
  { id: 'chieng', name: 'Y Điêu', note: 'Tay chiêng trẻ của Buôn Nhà Dài', gift: 'Chạy bền, nhảy cao, lái voi nhanh', need: 'Đánh đúng 6 bài cồng chiêng', run: 1.2, jump: 1.3, bo: 1.05, look: { outfit: 'thai', top: '#20203a', bottom: '#1a1a24', accent: '#c9304b', sash: '#ffd23f' } },
  { id: 'rong', name: 'Thuyền trưởng Rồng', note: 'Đi khắp các bến, tay lái cẩu cừ nhất cảng', gift: 'Thuyền chạy rất nhanh, bơi khoẻ', need: 'Đạt 25 điểm ở Cẩu hàng Cảng Rồng', swim: 1.6, nuoc: 1.3, look: { top: '#1f3f6a', bottom: '#f2f0ea', hat: 'canh-chuon', hatColor: '#f2f0ea', beard: true } },
  { id: 'noel', name: 'Ông già Noel', note: 'Lạc tuần lộc nên đi xe trượt tuyết', gift: 'Được trả công nhiều hơn 15%, lái xe bốc', need: 'Có huy chương ở Đổ đèo Đỉnh Tuyết', bo: 1.1, pay: 1.15, look: { top: '#d92b3a', bottom: '#d92b3a', hat: 'khan', hatColor: '#d92b3a', beard: true } },
  { id: 'dai-gia', name: 'Đại gia Hội An', note: 'Đi đâu cũng có người chào', gift: 'Trả công nhiều hơn 30%', need: 'Sở hữu 6 nhà hoặc tiệm', pay: 1.3, look: { outfit: 'ngu-than', top: '#7a1f6b', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'khan', hatColor: '#3a0f2a' } },
  { id: 'dai-ca-vit', name: 'Đại Ca Vịt Cồ', note: 'Giải nghệ rồi, giờ theo phe bà con', gift: 'Bơi như vịt, thuyền chạy nhanh, công an nể mặt', need: 'Giành lại cả 8 góc từ băng Vịt Vàng', swim: 2.2, nuoc: 1.2, calm: 1.6, look: { outfit: 'vest', top: '#1b1b22', bottom: '#1b1b22', accent: '#ffd21f', hat: 'phot', hatColor: '#ffd21f' } },
  { id: 'su-gia', name: 'Nhà Sử Học', note: 'Đọc hết chữ trên bia đá, nhớ hết tên đường', gift: 'Trả công nhiều hơn 25%, công an nể mặt, chạy bền', need: 'Đạt 50% khám phá và lãnh thưởng ở Nhà Truyền Thống', pay: 1.25, calm: 1.4, run: 1.15, look: { outfit: 'ngu-than', top: '#23415e', bottom: '#f2f0ea', hat: 'khan', hatColor: '#23415e', glasses: 'tron', beard: true } },
  { id: 'co-thu', name: 'Cơ thủ Áo Ghi-lê', note: 'Nói ít, gõ phấn, bi vào lỗ', gift: 'Công an nể mặt, trả công nhiều hơn 15%, lái xe bốc', need: 'Đạt 80 điểm ở Quán Bida Cô Ba', pay: 1.15, calm: 1.5, bo: 1.08, look: { outfit: 'vest', top: '#17784f', bottom: '#1b1b22', accent: '#ffd23f', hat: 'phot', hatColor: '#1b1b22' } },
  { id: 'gon-thu', name: 'Tay gôn Cánh Cò', note: 'Nhìn cỏ biết gió, nhìn gió biết gậy', gift: 'Trả công nhiều hơn 20%, chạy bền, lái xe bốc', need: 'Đi hết sáu lỗ ở Sân Gôn Cánh Cò không quá gậy chuẩn', pay: 1.2, run: 1.2, bo: 1.06, look: { top: '#fffaf0', bottom: '#2f5f9a', hat: 'luoi-trai', hatColor: '#fffaf0', glasses: 'ram' } },
  { id: 'tham-hiem', name: 'Thợ Hang', note: 'Đi trong tối quen rồi, ra nắng phải đeo kính', gift: 'Chạy bền, nhảy cao, trả công nhiều hơn 15%', need: 'Gõ đủ 14 nhũ vàng ở Hang Sơn Rồng', run: 1.25, jump: 1.25, pay: 1.15, look: { top: '#e8722a', bottom: '#3a4660', hat: 'bao-hiem', hatColor: '#ffd23f', back: 'ba-lo', backColor: '#2f6f5a' } },
  { id: 'ti-sao', name: 'Tí Sao', note: 'Lạc đường từ sao Hôm, mê xôi gấc', gift: 'Nhảy cao như đi trên trăng, bay nhanh', need: 'Chơi xong chương 45: Đường về nhà', jump: 1.6, troi: 1.2, look: { outfit: 'hoodie', top: '#7a5fd0', bottom: '#3a4160', accent: '#ffd23f', skin: '#9fdcb0', hat: 'an-ten', hair: 'dung', hairColor: '#4fae7a' } },
  { id: 'te-thien', name: 'Tề Thiên', note: 'Một bước nhảy tám vạn chín nghìn dặm, trừ lúc kẹt xe', gift: 'Nhảy rất cao, chạy nhanh', need: 'Lên tới đỉnh Đường Lên Mây ở Phố Cổ', run: 1.25, jump: 1.45, look: { outfit: 'ba-ba', top: '#f2b92e', bottom: '#c0282c', accent: '#c0282c', skin: '#c98a5a', hat: 'khan', hatColor: '#f2b92e', scarf: 'ran' } },
  { id: 'keo-gay', name: 'Cô Bé Kẹo Gậy', note: 'Hai má đỏ hây, túi lúc nào cũng có kẹo', gift: 'Chạy nhanh, không biết mệt, nhảy cao', need: 'Đạt 40 điểm ở Tranh Quà Noel', run: 1.28, jump: 1.15, look: { outfit: 'hoodie', top: '#d92b3a', bottom: '#fff6e4', accent: '#fff6e4', hat: 'len', hatColor: '#d92b3a', hair: 'duoi-ngua' } },
  { id: 'lao-nong', name: 'Lão Nông', note: 'Trông trời, trông đất, trông mây', gift: 'Trả công nhiều hơn 20%, chạy bền, lái xe tải bốc', need: 'Thu hoạch 25 luống ở Nông trại Dì Tư', pay: 1.2, run: 1.2, bo: 1.05, look: { outfit: 'ba-ba', top: '#6b4a2f', bottom: '#1e1b22', hat: 'non', beard: true, scarf: 'ran' } },
  { id: 'tien-dao', name: 'Tiền đạo Tia Chớp', note: 'Đá bóng bằng bốn bánh, sút từ giữa sân', gift: 'Lái xe rất bốc, chạy nhanh', need: 'Đạt 54 điểm trong một trận Bóng đá xe', run: 1.2, bo: 1.14, look: { outfit: 'hoodie', top: '#ff7a2e', bottom: '#1f1f28', accent: '#ffd23f', hat: 'bao-hiem', hatColor: '#ff7a2e' } },
  { id: 'teu', name: 'Chú Tễu', note: 'Nhân vật múa rối nước, bước ra từ sân khấu', gift: 'Giỏi mỗi thứ một chút, và luôn cười', need: 'Tìm đủ 50 chim Lạc', run: 1.35, jump: 1.6, swim: 1.6, bo: 1.1, nuoc: 1.15, troi: 1.1, pay: 1.15, look: { outfit: 'ba-ba', top: '#d92b3a', bottom: '#d92b3a', accent: '#ffd23f', skin: '#ffbf98', shorts: true } },
];
export const heroOf = (id: string) => HEROES.find((h) => h.id === id) ?? HEROES[0];

/** Trò chơi nhỏ ở các vùng: cứ `per` điểm được 1 xu, tối đa `max` xu một lượt. */
export const TRO_CHOI: Record<string, { name: string; per: number; max: number }> = {
  'xe-goong': { name: 'Xe goòng lao hang', per: 24, max: 22 }, 'dan-da': { name: 'Đàn đá', per: 6, max: 18 }, 'tia-hut': { name: 'Đưa thú về chuồng', per: 5, max: 20 }, bida: { name: 'Bida lỗ tám bóng', per: 5, max: 20 }, gon: { name: 'Gôn Cánh Cò', per: 4, max: 24 }, 'duong-may': { name: 'Đường Lên Mây', per: 12, max: 24 }, 'tranh-qua': { name: 'Tranh Quà Noel', per: 3, max: 16 }, 'hien-vat': { name: 'Đêm hiện vật chạy trốn', per: 8, max: 16 }, 'bong-xe': { name: 'Bóng đá xe', per: 4, max: 18 }, 'tron-tim': { name: 'Trốn tìm biến hình', per: 8, max: 14 }, 'ky-xa': { name: 'Cưỡi ngựa bắn cung', per: 13, max: 18 }, 'thi-trang': { name: 'Khoa thi Trạng Nguyên', per: 7, max: 16 }, 'cuu-lut': { name: 'Cứu hộ mùa nước nổi', per: 11, max: 18 }, 'co-tuong': { name: 'Cờ tướng bờ hồ', per: 1, max: 14 }, 'karaoke': { name: 'Karaoke Sao Đêm', per: 7, max: 14 }, 'nau-pho': { name: 'Phụ bếp xe phở', per: 12, max: 16 }, 'lai-tau': { name: 'Lái tàu trên cao', per: 2, max: 16 }, 'sao-bang': { name: 'Hứng sao băng', per: 2, max: 16 }, 'vong-bien': { name: 'Lướt cùng rùa biển', per: 1, max: 16 }, 'luon-may': { name: 'Đấu Lươn Máy', per: 4, max: 15 }, 'ruoc-den': { name: 'Rước đèn rồng rắn', per: 2, max: 14 }, 'an-banh': { name: 'Ăn bánh né lân', per: 7, max: 18 },
  'ban-na': { name: 'Bắn ná', per: 30, max: 14 }, 'sut-phat': { name: 'Sút phạt đền', per: 1, max: 10 }, 'cong-chieng': { name: 'Đánh cồng chiêng', per: 1, max: 14 }, 'cau-hang': { name: 'Cẩu hàng', per: 4, max: 15 }, 'nem-con': { name: 'Ném còn', per: 2, max: 14 }, 'dap-nieu': { name: 'Đập niêu', per: 1, max: 14 }, 'keo-co': { name: 'Kéo co', per: 1, max: 12 }, 'sung-nuoc': { name: 'Trận súng nước', per: 4, max: 16 }, 'nhay-dam': { name: 'Nhảy ở quảng trường', per: 60, max: 14 },
};
/** Dốc nhảy xe: [x, z, hướng phóng]. Bay xa từ `DOC_XA` mét trở lên và đáp xuống an toàn thì được tính. */
export const DOC: [number, number, number][] = [
  [474, -109, 4.92], [210, 40, 3.64], [447, -348, 3.37], [314, -268, 0.15], [329, 222, 5.71], [17, -335, 5.32],
  [-237, -221, 4.12], [-443, 129, 0.73], [-416, 47, 3.8], [-241, -16, 6.18], [-252, 302, 4.48], [-396, 219, 4.57],
];
export const DOC_XA = 14, DOC_XU = 6, DOC_THUONG = 40;
/** Album ảnh: đứng trong khoảng [gần, xa] mét và ngắm trúng thì được tính. `y` là độ cao điểm ngắm so với mặt đất. */
export interface Anh { id: string; name: string; x: number; z: number; y: number; far: number }
export const ANH: Anh[] = [
  { id: 'dinh', name: 'Đình làng', x: 0, z: -14, y: 4, far: 60 }, { id: 'thap-sen', name: 'Tháp Búp Sen', x: 380, z: -75, y: 34, far: 260 }, { id: 'nha-tho', name: 'Nhà thờ Gạch Đỏ', x: 280, z: -25, y: 10, far: 90 },
  { id: 'chua-cau', name: 'Chùa Cầu', x: 211, z: 290, y: 3, far: 60 }, { id: 'nha-rong', name: 'Nhà rông Bản Mây', x: -2, z: -300, y: 7, far: 90 }, { id: 'dinh-co', name: 'Cột cờ Đỉnh Cờ', x: -60, z: -500, y: 9, far: 130 },
  { id: 'cong-troi', name: 'Chùa Cổng Trời', x: -118, z: -444, y: 5, far: 90 }, { id: 'thap-co', name: 'Tháp cổ trong rừng', x: -245, z: -272, y: 8, far: 80 }, { id: 'cho-noi', name: 'Chợ Nổi', x: -354, z: 28, y: 2, far: 70 },
  { id: 'lang-noel', name: 'Cây thông Làng Noel', x: 112, z: -640, y: 9, far: 90 }, { id: 'dinh-tuyet', name: 'Nhà gỗ Đỉnh Tuyết', x: 48, z: -814, y: 4, far: 120 }, { id: 'nha-dai', name: 'Buôn Nhà Dài', x: -625, z: -160, y: 4, far: 80 },
  { id: 'bien-ho', name: 'Biển Hồ', x: -655, z: -300, y: 0, far: 110 }, { id: 'thac', name: 'Thác Mây', x: -451, z: -284, y: 3, far: 80 }, { id: 'lau-dai-cat', name: 'Lâu đài cát', x: -482, z: 347, y: 6, far: 80 },
  { id: 'cang', name: 'Cẩu Cảng Rồng', x: 642, z: 79, y: 14, far: 170 }, { id: 'dao-ngoc', name: 'Cổng chào Đảo Ngọc', x: 539, z: 425, y: 5, far: 90 }, { id: 'hoa-son', name: 'Hoả Sơn', x: 560, z: -640, y: 45, far: 420 },
  { id: 'hai-dang', name: 'Hải đăng Gió Lớn', x: -385, z: 275, y: 16, far: 150 }, { id: 'vong-quay', name: 'Vòng quay Bãi Biển', x: -319, z: 310, y: 15, far: 170 }, { id: 'rap-xiec', name: 'Rạp xiếc Sao Băng', x: 30, z: 491, y: 5, far: 120 },
  { id: 'ten-lua', name: 'Tên lửa Sao Vàng', x: 652, z: 782, y: 15, far: 190 }, { id: 'ngo-mon', name: 'Ngọ Môn', x: 812, z: -654, y: 10, far: 120 }, { id: 'dien-vang', name: 'Điện Mây Vàng', x: 812, z: -730, y: 9, far: 90 }, { id: 'phim', name: 'Cổng phim trường', x: -480, z: -672, y: 6, far: 90 }, { id: 'long-cung', name: 'Long Cung', x: -150, z: 578, y: 9, far: 60 }, { id: 'xac-tau', name: 'Xác tàu dưới đáy vịnh', x: -190, z: 628, y: 3, far: 45 },
  { id: 'cung-trang', name: 'Cung Trăng', x: 138, z: 682, y: 14, far: 170 }, { id: 'cay-da', name: 'Cây đa chú Cuội', x: 112, z: 726, y: 9, far: 90 }, { id: 'dinh-nguyet', name: 'Dinh Nguyệt', x: 200, z: 756, y: 6, far: 90 },
];
export const ANH_XU = 3, ANH_THUONG = 20;

/** Gara Tám Tốc Độ: giá xe riêng và giá độ xe. */
export const GARA: { price: Partial<Record<XeId, number>>; paint: number; tune: number[]; nitro: number } = {
  price: { 'xe-tay-ga': 30, 'xich-lo': 18, 'xe-lam': 35, 'xe-con': 60, 'xe-jeep': 75, 'xe-tai': 80, 'xe-the-thao': 140, 'xe-dien': 25, 'xe-dia-hinh': 48, 'xe-truot-tuyet': 45 }, paint: 4, tune: [15, 28, 45], nitro: 30,
};
/** Mức truy đuổi: phạt bao nhiêu xu mỗi sao. */
export const FINE = 4;
export const REGION_PAY = 3;
