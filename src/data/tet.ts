/**
 * NỘI DUNG MÙA TẾT: nhiệm vụ, lời thoại, giá cả, thời gian nấu bánh.
 * Sửa ở đây là đủ; luật chơi nằm trong `src/shared/game.ts`.
 */
export type Item = 'la-dong' | 'gao-nep' | 'dau-xanh' | 'thit';
export type Layer = 'la' | 'gao' | 'dau' | 'thit' | 'lat';
export type NpcId = 'truong-lang' | 'tham' | 'hai' | 'ut' | 'ban';

export const NEEDS: { item: Item; name: string; count: number }[] = [
  { item: 'la-dong', name: 'Lá dong', count: 6 },
  { item: 'gao-nep', name: 'Gạo nếp', count: 1 },
  { item: 'dau-xanh', name: 'Đậu xanh', count: 1 },
  { item: 'thit', name: 'Thịt heo', count: 1 },
];

export const MEAT_PRICE = 3;

/** Thứ tự gói: lá lót, gạo, đậu, thịt, rồi đậu, gạo và buộc lạt. */
export const WRAP_ORDER: Layer[] = ['la', 'gao', 'dau', 'thit', 'dau', 'gao', 'lat'];
export const LAYERS: { id: Layer; name: string; color: string }[] = [
  { id: 'la', name: 'Lá dong', color: '#2f7d3a' },
  { id: 'gao', name: 'Gạo nếp', color: '#f6f1e2' },
  { id: 'dau', name: 'Đậu xanh', color: '#e6c65a' },
  { id: 'thit', name: 'Thịt heo', color: '#d9788a' },
  { id: 'lat', name: 'Buộc lạt', color: '#c9a465' },
];

/** Canh nồi bánh: đơn vị giây và phần trăm. */
export const BOIL = {
  /** Số giây nồi phải sôi để bánh chín. */
  cook: 50,
  fireDrop: 3.6, fireStart: 55, perWood: 24, fireLow: 25, fireHigh: 85,
  waterDrop: 2, waterDropHot: 4.5, waterStart: 90, perWater: 60, waterLow: 15,
  /** Mỗi chuyến ôm được mấy thanh củi. */
  carryWood: 2,
};

export const RIDDLES: { ask: string; options: string[]; answer: number }[] = [
  { ask: '"Thịt mỡ, dưa hành, câu đối đỏ. Cây nêu, tràng pháo..." Vế cuối là gì?', options: ['Mứt gừng cay', 'Bánh chưng xanh', 'Bánh giầy trắng'], answer: 1 },
  { ask: '"Nhiễu điều phủ lấy giá gương. Người trong một nước phải..." gì?', options: ['Thương nhau cùng', 'Nhớ nhau hoài', 'Giúp nhau luôn'], answer: 0 },
  { ask: 'Theo truyện xưa, hoàng tử nào dâng bánh chưng, bánh giầy lên vua Hùng?', options: ['Mai An Tiêm', 'Chử Đồng Tử', 'Lang Liêu'], answer: 2 },
];

/** Trang phục bán ở sạp của chị Ban. */
export const PRICES: Record<string, number> = { 'ba-ba': 0, 'tu-than': 12, 'ngu-than': 15, 'ao-dai': 18, thai: 24 };
export const FIRST_OUTFIT = 'ba-ba';

export const LIXI = { base: 6, perStar: 6 };

/** Chỗ dân làng đứng xem pháo hoa. */
export const GATHER: Partial<Record<NpcId, [number, number]>> = { tham: [-3.4, 1.4], hai: [-1.6, 4.6], ut: [6.2, 0.4] };

export interface Villager {
  id: NpcId;
  name: string;
  x: number;
  z: number;
  /** Mã trang phục trong `trang-phuc-mau.ts`, có thể đổi màu áo. */
  outfit: string;
  top?: string;
  beard?: boolean;
}

export const VILLAGERS: Villager[] = [
  { id: 'truong-lang', name: 'Trưởng làng', x: 3.5, z: 3, outfit: 'ngu-than', top: '#14532d', beard: true },
  { id: 'tham', name: 'Chị Thắm', x: -8, z: 19, outfit: 'tu-than' },
  { id: 'hai', name: 'Anh Hải', x: -14.2, z: 9.5, outfit: 'ngu-than' },
  { id: 'ut', name: 'Cô Út', x: 14.2, z: -2.4, outfit: 'ba-ba', top: '#c75b7a' },
  { id: 'ban', name: 'Chị Ban', x: -7, z: 5.2, outfit: 'thai' },
];

export const TALK = {
  start: (days: number) => [
    days > 0 ? `Cháu về đúng lúc quá! Còn ${days} ngày nữa là Tết, làng mình nấu thử một nồi bánh chưng.` : 'Cháu về đúng lúc quá! Tết đến rồi, làng mình nấu nồi bánh chưng đón giao thừa.',
    'Ngày xưa Lang Liêu gói bánh chưng vuông để nói về đất, dâng lên vua Hùng. Nhà ông vẫn gói mỗi năm.',
    'Cháu hái giúp ông 6 bó lá dong ở bụi tre phía đông bắc. Gạo thì hỏi chị Thắm, đậu hỏi anh Hải, thịt hỏi cô Út.',
  ],
  gathering: ['Còn thiếu nguyên liệu cháu ạ. Cứ theo mũi tên vàng dưới chân mà đi.'],
  toTable: ['Đủ cả rồi! Ra bàn gói bánh với ông.', 'Nhớ nhé: lót lá, rồi gạo, đậu, thịt. Xong lại đậu, gạo, rồi buộc lạt.'],
  boiling: ['Củi ở phía tây sân, chum nước ở phía đông. Đừng để lửa tắt, cũng đừng để nồi cạn!'],
  done: ['Bánh chín rồi! Cả làng ra sân đi, sắp giao thừa!'],
  after: ['Năm mới bình an nhé cháu. Muốn nấu thêm nồi nữa thì ông cháu mình làm lại.'],
  tham: ['Gạo nếp chị có đây. Nhưng phải trả lời câu này đã nhé!'],
  thamRight: ['Giỏi quá! Gạo nếp cái hoa vàng, em cầm lấy.'],
  thamWrong: ['Chưa đúng rồi. Em nghĩ lại xem.'],
  hai: ['Đậu xanh thì có, mà con gà trống nhà anh vừa sổng chuồng!', 'Em bắt nó về giúp anh. Giữ Shift mà chạy, dồn nó vào góc là bắt được.'],
  haiWait: ['Con gà vẫn chạy ngoài kia kìa! Giữ Shift để chạy nhanh hơn nó.'],
  haiDone: ['Bắt được rồi à, nhanh thật! Đậu xanh của em đây.'],
  ut: [`Thịt ba chỉ ngon lắm con, ${MEAT_PRICE} xu một miếng.`],
  utPoor: [`Con chưa đủ ${MEAT_PRICE} xu rồi. Ra phố làng hỏi việc đi, người nào có dấu chấm than trên đầu là đang cần giúp đó.`],
  utDone: ['Của con đây. Gói bánh nhớ để thịt ở giữa nha!'],
  idle: {
    tham: ['Tết này chị đi hát quan họ, em nhớ qua nghe nhé.'],
    hai: ['Con gà đó mà sổng lần nữa thì anh chịu.'],
    ut: ['Dưới miền Tây tụi cô gói bánh tét, tròn dài chứ không vuông như ngoài này.'],
  } as Record<string, string[]>,
};
