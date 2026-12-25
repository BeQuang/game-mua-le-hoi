/** PHÍM TẮT: nội dung bảng hướng dẫn (phím K) và dòng nhắc dưới màn hình. Đổi phím ở đâu thì sửa lời ở đây. */
export type Luc = 'di-bo' | 'lai-xe' | 'nuoc' | 'bay' | 'chung' | 'tro' | 'truy-na' | 'hu-xe';
export interface NhomPhim { id: Luc; ten: string; /** Các phím bấm riêng, và tác dụng. */ phim?: [string[], string][]; /** Lời chỉ cách làm. */ cach?: string[] }

export const PHIM_TAT: NhomPhim[] = [
  { id: 'truy-na', ten: 'Bị công an đuổi thì làm sao?', cach: [
    'Chạy khuất mắt trước: quẹo sau nhà, vào hẻm, ra khơi. Trên bản đồ nhỏ, hình quạt xanh là chỗ công an đang nhìn.',
    'Khuất rồi thì hiện vòng đỏ. Trốn yên trong vòng cũng hết tội, ra khỏi vòng thì nhanh hơn.',
    'Đổi sang chiếc xe khác (F), hoặc sơn lại xe ở tiệm. Lúc bị nhìn thấy thì đổi cũng như không.',
    'Thay áo: xuống xe, bấm T, chọn Tủ đồ. Hoặc ghé Tiệm Áo Cô Mai.',
    'Mệt quá thì dừng xe lại, nộp phạt theo số sao.',
  ] },
  { id: 'hu-xe', ten: 'Xe hư, xe rớt nước', cach: [
    'Tông mạnh thì xe móp, bốc khói, chạy ì rồi chết máy. Thanh "Độ bền" nằm cạnh đồng hồ tốc độ.',
    'Sửa cho đẹp: lái tới Gara Tám Tốc Độ, hoặc thợ ven đường có hình cờ lê trên bản đồ, bấm E.',
    'Chết máy giữa đường: xuống xe, bấm E để sửa tạm, không tốn xu.',
    'Rớt xuống nước: bấm F chui ra trước khi xe chìm, rồi bơi vào bờ. Xe riêng thì bấm G nhờ thợ vớt.',
  ] },
  { id: 'di-bo', ten: 'Đi bộ', phim: [
    [['W', 'A', 'S', 'D'], 'Đi (phím mũi tên cũng được)'], [['Shift'], 'Chạy'], [['Space'], 'Nhảy'], [['E'], 'Nói chuyện, mua bán, dùng đồ'], [['F'], 'Lên xe gần nhất'],
    [['X'], 'Rút, cất súng nước'], [['V'], 'Vuốt ve thú cưng'], [['1', '2', '3', '4'], 'Vẫy tay, nhảy, múa'],
  ] },
  { id: 'lai-xe', ten: 'Lái xe', phim: [
    [['W', 'S'], 'Ga, lùi'], [['A', 'D'], 'Bẻ lái'], [['Space'], 'Phanh tay, trôi bánh'], [['Shift'], 'Ni-tơ (gắn ở gara)'], [['F'], 'Xuống xe'],
    [['H'], 'Bóp còi'], [['Q'], 'Đổi đài'], [['J'], 'Nhận việc theo loại xe, bấm lại để bỏ'], [['G'], 'Gọi xe riêng tới (lúc đang đi bộ)'],
  ] },
  { id: 'nuoc', ten: 'Bơi và đi thuyền', phim: [
    [['W', 'A', 'S', 'D'], 'Bơi, lái thuyền'], [['Shift'], 'Bơi nhanh'], [['X'], 'Giữ để lặn xuống'], [['Space'], 'Ngoi lên'], [['F'], 'Chui ra khỏi xe đang chìm, lên xuống thuyền'],
  ] },
  { id: 'bay', ten: 'Máy bay, trực thăng', phim: [
    [['W'], 'Tăng ga'], [['Space'], 'Bay lên, ngóc mũi'], [['Shift'], 'Hạ xuống, chúi mũi'], [['A', 'D'], 'Xoay, nghiêng cánh'], [['F'], 'Nhảy dù khi đang bay'],
  ] },
  { id: 'chung', ten: 'Mở nhanh', phim: [
    [['K'], 'Bảng phím tắt này'], [['T'], 'Điện thoại: truyện, trò chơi, tủ đồ, cài đặt'], [['N'], 'Bản đồ lớn, bấm để ghim nơi đến'], [['B'], 'Sổ tay làng'], [['C'], 'Máy ảnh'],
    [['P'], 'Đổi nhân vật'], [['Y'], 'Đổi vai khi cốt truyện báo'], [['Enter'], 'Nhắn tin khi chơi chung'], [['M'], 'Tắt, bật tiếng'], [['R'], 'Về sân đình khi bị kẹt'], [['Esc'], 'Đóng bảng đang mở'],
  ] },
  { id: 'tro', ten: 'Trong trò chơi', phim: [
    [['X'], 'Nghỉ giữa chừng'], [['J', 'K', 'L'], 'Tùng, cắc, xèng khi đánh trống lân'], [['1', '…', '7'], 'Chọn câu trả lời'], [['Chuột'], 'Kéo để xoay, lăn để phóng'],
  ] },
];

/** Dòng nhắc dưới màn hình theo việc đang làm. */
export const NHAC: Record<'di-bo' | 'lai-xe' | 'cuoi' | 'thuyen' | 'boi' | 'bay' | 'truc-thang' | 'chim' | 'du' | 'truy-na-xe' | 'truy-na-bo', [string, string][]> = {
  'di-bo': [['WASD', 'đi'], ['Shift', 'chạy'], ['Space', 'nhảy'], ['E', 'tương tác'], ['F', 'lên xe'], ['T', 'điện thoại'], ['N', 'bản đồ']],
  'lai-xe': [['W S', 'ga, lùi'], ['A D', 'lái'], ['Space', 'phanh tay'], ['H', 'còi'], ['J', 'nhận việc'], ['F', 'xuống xe']],
  cuoi: [['W S', 'chạy, lùi'], ['A D', 'rẽ'], ['Space', 'ghìm lại'], ['F', 'xuống']],
  thuyen: [['W S', 'tiến, lùi'], ['A D', 'lái'], ['J', 'nhận việc'], ['F', 'lên bờ']],
  boi: [['WASD', 'bơi'], ['Shift', 'bơi nhanh'], ['X', 'giữ để lặn'], ['Space', 'ngoi lên']],
  bay: [['W', 'tăng ga'], ['Space', 'ngóc mũi'], ['Shift', 'chúi xuống'], ['A D', 'nghiêng cánh'], ['F', 'nhảy dù']],
  'truc-thang': [['Space', 'bay lên'], ['Shift', 'hạ xuống'], ['W S', 'tiến, lùi'], ['A D', 'xoay'], ['F', 'nhảy dù']],
  chim: [['F', 'chui ra khỏi xe']],
  du: [['WASD', 'lái dù'], ['Shift', 'xuống nhanh']],
  'truy-na-xe': [['F', 'xuống đổi xe khác'], ['Space', 'phanh tay để quẹo gắt'], ['N', 'xem vòng tìm kiếm']],
  'truy-na-bo': [['F', 'lấy xe khác'], ['T', 'mở Tủ đồ để thay áo'], ['N', 'xem vòng tìm kiếm']],
};
