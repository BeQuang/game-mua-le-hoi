import type { Look } from '../entities/Person';
import type { ThoiTietId } from './thoi-tiet.ts';
import type { XeId } from './xe.ts';

/** CỐT TRUYỆN "TRỐNG ĐỒNG MẤT TÍCH": 10 chương đi qua khắp các vùng. Thêm chương, sửa lời thoại ở đây. */
export type Diem = [x: number, z: number];
export interface Chung {
  /** Dòng nhắc việc hiện trên màn hình. */
  task: string;
  /** Xe để sẵn cho mượn lúc bắt đầu bước này. */
  muon?: { xe: XeId; at: [number, number, number] };
  /** Lời nói sau khi xong bước. */
  sau?: { who: string; lines: string[] };
  troi?: ThoiTietId;
}
export type Buoc = Chung & (
  | { k: 'gap'; who: string; at: Diem; lines: string[] }
  | { k: 'toi'; at: Diem; r?: number; giay?: number; di?: 'bo' | 'nuoc' }
  | { k: 'lam'; at: Diem[]; label: string; thay: string[]; model?: string }
  | { k: 'nhat'; at: [number, number, number][]; model: string }
  | { k: 'theo'; xe: XeId; tu: Diem; den: Diem }
  | { k: 'duoi'; xe: XeId; tu: Diem; qua: Diem[]; giu: number }
  | { k: 'thoat'; sao: number }
  | { k: 'dua'; race: string; hang: number }
  | { k: 'do'; who: string; at: Diem; hoi: string[]; chon: string[]; dung: number; sai: string }
  | { k: 'thu-tu'; at: Diem[]; ten: string[]; dung: number[]; model: string }
  | { k: 'bay'; qua: [number, number, number][] }
  | { k: 'chup'; anh: string }
);
export interface Chuong { ten: string; mo: string; xu: number; xe?: XeId; buoc: Buoc[] }

export const VAI: Record<string, Look> = {
  'Cụ Từ giữ đình': { outfit: 'ngu-than', top: '#2a3f6b', bottom: '#f5f1e6', accent: '#f0c14b', hat: 'khan', hatColor: '#16213d', beard: true },
  'Tèo Giao Hàng': { top: '#e8590c', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#e8590c' },
  'Cô Lam nhà báo': { outfit: 'ao-dai', top: '#2f7fd6', bottom: '#fbf7ee', accent: '#e4f0ff', hair: 'dai' },
  'Ông Tám Đồ Cổ': { outfit: 'ngu-than', top: '#6b3f2a', bottom: '#f5f1e6', accent: '#d9a441', hat: 'khan', hatColor: '#2a1a12', beard: true },
  'Út Lục Bình': { outfit: 'ba-ba', top: '#4f8f7a', bottom: '#1e1b22', accent: '#d9f0e2', hat: 'non', scarf: 'ran', hair: 'dai' },
  'Già Pao': { outfit: 'thai', top: '#20203a', bottom: '#1a1a24', accent: '#c9304b', sash: '#ffd23f', beard: true },
  Mây: { outfit: 'thai', top: '#8a2f4f', bottom: '#1a1a24', accent: '#ffd23f', sash: '#2fa36b', hat: 'pieu', hair: 'bui' },
  'Cơ trưởng Cánh Cò': { top: '#f2f0ea', bottom: '#1f2a44', hat: 'canh-chuon', hatColor: '#1f2a44', beard: true },
  'Chú Ba Khía': { outfit: 'ba-ba', top: '#2f4a6a', bottom: '#1e1b22', beard: true, scarf: 'ran' },
  'Bầu Phi': { outfit: 'ngu-than', top: '#7a1f6b', bottom: '#1e1b22', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#2a0f2a' },
  'Đại uý Thắng': { top: '#5f8f4a', bottom: '#3f5f34', hat: 'bao-hiem', hatColor: '#5f8f4a' },
};

export const TRUYEN: Chuong[] = [
  { ten: 'Đình làng mất trống', mo: 'Sáng nay đình làng im bặt. Tiếng trống đồng trăm năm không còn nữa.', xu: 12, buoc: [
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Gặp Cụ Từ giữ đình', lines: ['Trời ơi, cháu tới đúng lúc quá! Trống đồng của đình làng biến mất rồi!', 'Cái trống đó đã báo giao thừa cho làng mình suốt trăm năm nay. Không có nó thì Tết này lấy gì đón năm mới?', 'Đêm qua ông có nghe tiếng xe lạ. Cháu mắt tinh, xem giúp ông quanh sân đình có dấu vết gì không.'] },
    { k: 'lam', at: [[-7, 6], [9, 12], [-4, 16]], label: 'Xem dấu vết', task: 'Tìm dấu vết quanh sân đình', thay: ['Vết bánh xe tải còn mới, chạy về phía cầu.', 'Một sợi vải kim tuyến màu tím. Ở làng đâu ai mặc đồ này.', 'Một tấm vé: "Đoàn Xiếc Sao Băng, diễn tại Phố Thị"!'] },
    { k: 'gap', who: 'Tèo Giao Hàng', at: [322, -8], task: 'Qua Phố Thị hỏi Tèo Giao Hàng', lines: ['Đoàn Xiếc Sao Băng hả? Biết chứ! Tui giao trà sữa cho họ hoài.', 'Mà lạ lắm nghen, đêm qua xe tải của họ chở cái gì tròn tròn, to như cái mâm, trùm bạt kín mít.', 'Bạn theo tui, tụi mình tìm cho ra chiếc xe đó!'] },
  ] },
  { ten: 'Bám đuôi xe tải', mo: 'Chiếc xe tải của đoàn xiếc vừa rời bến. Đi theo, nhưng đừng để lộ.', xu: 15, xe: 'xe-tay-ga', buoc: [
    { k: 'gap', who: 'Tèo Giao Hàng', at: [322, -8], task: 'Gặp Tèo ở Chợ Lớn', muon: { xe: 'xe-tay-ga', at: [316, -3, 1.57] }, lines: ['Xe tải của họ kìa, sắp chạy rồi!', 'Lấy xe tay ga của tui mà theo. Nhớ giữ khoảng cách, đừng sát quá kẻo lộ, đừng xa quá kẻo mất dấu.'] },
    { k: 'theo', xe: 'xe-tai', tu: [355, 0], den: [286, -262], task: 'Theo xe tải, giữ khoảng cách vừa phải' },
    { k: 'lam', at: [[276, -250], [266, -262]], label: 'Lục thùng hàng', model: 'thung-hang', task: 'Xem trộm mấy thùng hàng', thay: ['Toàn mũ hề với bóng bay. Không có trống.', 'Có tờ hoá đơn: "Bản in mặt trống đồng, giao cho tiệm đồ cổ Phố Cổ". Và... tiếng còi xe công an!'] },
    { k: 'thoat', sao: 2, task: 'Có người báo công an! Cắt đuôi đi', sau: { who: 'Tèo Giao Hàng', lines: ['Phù, hú hồn! Vậy là cái trống từng ở trên xe tải thật.', 'Chiếc tay ga đó tặng bạn luôn đó, tui mới sắm chiếc khác rồi. Cần thì bấm G mà gọi.'] } },
  ] },
  { ten: 'Cô Lam săn tin', mo: 'Có một nhà báo cũng đang lần theo đoàn xiếc.', xu: 15, buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [300, -8], task: 'Gặp Cô Lam gần nhà thờ Gạch Đỏ', lines: ['Bạn cũng đang tìm trống đồng à? Mình theo vụ này cả tuần rồi.', 'Có tin nhắn bí mật nói điểm hẹn nằm giữa toà tháp cao nhất và toà nhà đỏ nhất thành phố.', 'Chụp giúp mình hai nơi đó đi. Bấm C để mở máy ảnh.'] },
    { k: 'chup', anh: 'thap-sen', task: 'Bấm C, chụp Tháp Búp Sen' },
    { k: 'chup', anh: 'nha-tho', task: 'Bấm C, chụp Nhà thờ Gạch Đỏ', sau: { who: 'Cô Lam nhà báo', lines: ['Phóng to lên coi... trên cửa sổ có dán chữ "Tám Đồ Cổ, Phố Cổ, đóng cửa lúc chiều". Chạy nhanh kẻo lỡ!'] } },
    { k: 'toi', at: [289, 246], r: 16, giay: 110, task: 'Tới Phố Cổ trước khi tiệm đóng cửa' },
    { k: 'gap', who: 'Ông Tám Đồ Cổ', at: [270, 262], task: 'Hỏi chuyện Ông Tám Đồ Cổ', lines: ['Bản in mặt trống hả? Có, có người bán cho tôi. Nhưng tôi già rồi, mắt kém, coi không ra.', 'Muốn đọc hoa văn thì phải có ánh đèn lồng. Cháu gom giúp tôi ba cái đèn lồng treo rớt quanh phố nha.'] },
    { k: 'nhat', at: [[255, 270, 1], [292, 292, 1], [238, 300, 1]], model: 'long-den', task: 'Nhặt đèn lồng quanh Phố Cổ' },
    { k: 'gap', who: 'Ông Tám Đồ Cổ', at: [270, 262], task: 'Mang đèn về cho Ông Tám', lines: ['Sáng rồi! Coi nè: chim Lạc bay ngược, thuyền rồng, rồi một dòng sông có chợ.', 'Đây là bản đồ! Mặt trống chỉ đường tới một nơi, và chặng đầu tiên là Chợ Nổi ở miền Tây.'] },
  ] },
  { ten: 'Chợ Nổi dậy sóng', mo: 'Manh mối trên mặt trống chỉ về miền sông nước.', xu: 18, buoc: [
    { k: 'gap', who: 'Út Lục Bình', at: [-290, 58], task: 'Gặp Út Lục Bình ở bến Chợ Nổi', lines: ['Dạ, chào anh chị! Có mấy người lạ chạy ca nô vô đây từ sáng, mua hết dây thừng của chợ.', 'Họ kia kìa! Chạy bằng ca nô đậu dưới bến đó, em cho mượn!'], muon: { xe: 'ca-no', at: [-306, 14, 1.57] } },
    { k: 'duoi', xe: 'ca-no', tu: [-318, 14], qua: [[-352, 30], [-378, 92], [-420, 135], [-378, 92], [-352, 30], [-318, 14], [-262, 6], [-190, -14], [-130, -32], [-190, -14], [-262, 6]], giu: 4, task: 'Lên ca nô, bám sát thuyền người lạ', sau: { who: 'Người lái thuyền', lines: ['Thôi thôi, tui chịu thua! Tui chỉ được thuê chở dây thừng lên Bản Mây thôi mà.', 'Ông bầu nói cần dây để kéo cái gì nặng lắm lên núi. Tui biết có nhiêu đó à!'] } },
    { k: 'gap', who: 'Út Lục Bình', at: [-290, 58], task: 'Quay lại báo cho Út', lines: ['Lên Bản Mây hả? Xa lắm nghen, mà đẹp.', 'Anh chị tìm Già Pao ở nhà rông, ổng rành chuyện trống đồng nhất vùng.'] },
  ] },
  { ten: 'Lời đố của Già Pao', mo: 'Trên bản cao, người già nhất biết bí mật của chiếc trống.', xu: 18, xe: 'xe-jeep', buoc: [
    { k: 'gap', who: 'Già Pao', at: [-10, -288], task: 'Lên Bản Mây gặp Già Pao', lines: ['Người xuôi lên hỏi chuyện trống à? Ngồi xuống, uống nước đã.', 'Trống đồng không chỉ để đánh. Nó là chìa khoá. Nhưng già chỉ kể cho người có lòng.', 'Trả lời già một câu đố nhé.'] },
    { k: 'do', who: 'Già Pao', at: [-10, -288], task: 'Giải câu đố của Già Pao', hoi: ['Mình tròn như mặt trăng rằm, không miệng mà nói vang trăm quả đồi. Năm cùng tháng tận gọi người, đố là chi đó?'], chon: ['Cái chiêng', 'Trống đồng', 'Cối giã gạo'], dung: 1, sai: 'Chưa đúng rồi. Nghĩ kỹ lại xem, nó báo cho người ta biết năm cũ sắp hết đó.' },
    { k: 'dua', race: 'deo', hang: 2, task: 'Thử lòng gan: đua đèo Cổng Trời, về nhất hoặc nhì', sau: { who: 'Già Pao', lines: ['Tay lái khá lắm! Già tin cháu rồi. Chiếc jeep này để cho cháu dùng.', 'Nghe đây: ở Rừng Tháp Cổ có bốn trụ đá. Chạm đúng thứ tự thì đá sẽ mở lời. Con bé Mây sẽ dẫn cháu đi.'] } },
  ] },
  { ten: 'Bốn trụ đá', mo: 'Rừng Tháp Cổ ngủ quên ngàn năm, chờ người biết đọc.', xu: 20, buoc: [
    { k: 'gap', who: 'Mây', at: [-228, -240], task: 'Gặp Mây ở Rừng Tháp Cổ', lines: ['Bạn tới rồi! Già Pao dặn mình đọc cho bạn nghe bài này.', 'Mặt trời mọc trước tiên. Rồi chim bay đi tìm lúa. Lúa trổ bông bên nước. Nước về, thuyền mới ra khơi.', 'Có bốn trụ: Lúa, Mặt Trời, Thuyền, Chim. Chạm cho đúng thứ tự nha.'] },
    { k: 'thu-tu', at: [[-228, -262], [-262, -252], [-226, -284], [-266, -292]], ten: ['Trụ Lúa', 'Trụ Mặt Trời', 'Trụ Thuyền', 'Trụ Chim'], dung: [1, 3, 0, 2], model: 'bia-da', task: 'Chạm bốn trụ đá đúng thứ tự: mặt trời, chim, lúa, thuyền', sau: { who: 'Mây', lines: ['Đá sáng lên kìa! Có hình một hòn đảo, trên đảo có rạp xiếc...', 'Ở ngoài vịnh xa lắm, thuyền thường không thấy đâu. Phải nhìn từ trên trời xuống!'] } },
  ] },
  { ten: 'Mắt trên trời', mo: 'Muốn tìm hòn đảo giấu mặt, phải bay.', xu: 22, buoc: [
    { k: 'gap', who: 'Cơ trưởng Cánh Cò', at: [418, -246], task: 'Tới Sân Bay gặp Cơ trưởng', lines: ['Bay tìm rạp xiếc giữa biển? Nghe điên thiệt, tôi thích!', 'Máy bay sẵn sàng ở đầu đường băng. Giữ W cho nhanh rồi bấm Space để cất cánh.', 'Bay qua mấy vòng sáng, tới vịnh thì nhìn xuống mà tìm.'], muon: { xe: 'may-bay', at: [362, -268, 1.57] } },
    { k: 'bay', qua: [[500, -190, 55], [430, 40, 70], [250, 260, 60], [90, 380, 50], [-60, 470, 45]], task: 'Lên máy bay, bay qua các vòng tới Vịnh Đảo Đá' },
    { k: 'toi', at: [30, 491], r: 22, task: 'Rạp xiếc kìa! Bấm F nhảy dù xuống đảo phía nam', sau: { who: 'Bạn', lines: ['Dấu xe, dây thừng, thùng kim tuyến... đúng là chỗ này. Nhưng rạp trống trơn, người đi hết rồi.', 'Có mảnh giấy: "Bão tới, dời về hải đăng Gió Lớn. Nhớ mang theo cái trống."'] } },
  ] },
  { ten: 'Đêm bão ở hải đăng', mo: 'Trời nổi giông. Có con thuyền ngoài kia đang lạc đường.', xu: 24, buoc: [
    { k: 'gap', who: 'Chú Ba Khía', at: [-366, 268], troi: 'giong', task: 'Tới hải đăng Gió Lớn', lines: ['Bão tới mà đèn hải đăng tắt ngúm! Thuyền của đoàn xiếc còn ở ngoài khơi kìa!', 'Kẻ trộm thì kẻ trộm, cũng phải cứu người trước đã. Cháu gom giúp chú ba bình dầu để thắp đèn!'] },
    { k: 'nhat', at: [[-372, 252, 0.6], [-352, 262, 0.6], [-360, 282, 0.6]], model: 'binh-dau', troi: 'giong', task: 'Gom ba bình dầu quanh hải đăng' },
    { k: 'lam', at: [[-376, 270]], label: 'Thắp đèn hải đăng', troi: 'giong', task: 'Thắp lại đèn hải đăng', thay: ['Đèn sáng rồi! Một chiếc ca nô lao vút đi trong mưa, có người đang bỏ chạy!'] },
    { k: 'duoi', xe: 'moto-nuoc', tu: [-198, 318], qua: [[-150, 400], [-90, 450], [-20, 510], [92, 480], [82, 420], [-20, 400], [-118, 316], [-60, 220], [-118, 316]], giu: 6, troi: 'mua', muon: { xe: 'moto-nuoc', at: [-206, 316, 1.57] }, task: 'Lấy mô tô nước ở Bãi Biển Nắng, bám sát kẻ bỏ chạy', sau: { who: 'Người bỏ chạy', lines: ['Đừng đuổi nữa! Tôi là thằng hề của đoàn thôi. Tôi sợ quá nên chạy.', 'Bầu Phi đang ở Phố Thị, chỗ quảng trường. Ổng khóc cả đêm. Bạn nói chuyện với ổng đi.'] } },
  ] },
  { ten: 'Bầu Phi nói thật', mo: 'Người lấy chiếc trống không phải người xấu. Nhưng có kẻ khác đã nhúng tay.', xu: 28, buoc: [
    { k: 'gap', who: 'Bầu Phi', at: [372, 6], task: 'Tìm Bầu Phi ở Phố Thị', lines: ['Tôi xin lỗi... Đoàn xiếc của tôi sắp phải giải tán. Tôi chỉ định mượn trống một đêm, diễn một màn thật lớn rồi trả lại.', 'Ai ngờ thằng Sáu Lươn trong đoàn đem bán cho người ta! Nó vừa chất trống lên chiếc xe thể thao kia!', 'Giúp tôi lấy lại trống đi. Tôi hứa sẽ tự tay mang về làng xin lỗi.'], muon: { xe: 'xe-the-thao', at: [368, 2, 1.57] } },
    { k: 'duoi', xe: 'xe-the-thao', tu: [405, 0], qua: [[405, -50], [355, -50], [355, 50], [255, 50], [255, -50], [345, -210], [272, -262], [120, -285], [-20, -282], [-165, -262], [-305, -180], [-312, -30], [-318, 150], [-270, 300]], giu: 6, task: 'Đuổi theo Sáu Lươn!', sau: { who: 'Đại uý Thắng', lines: ['Bắt gọn rồi! Bạn lái xe cừ thật, tuy hơi... nhanh quá tốc độ. Lần này tôi bỏ qua.', 'Cái trống đây, còn nguyên. Mang về làng đi, sắp giao thừa rồi đó.'] } },
  ] },
  { ten: 'Tiếng trống giao thừa', mo: 'Cả làng đang chờ. Mang tiếng trống về nhà thôi.', xu: 60, xe: 'xe-the-thao', buoc: [
    { k: 'gap', who: 'Đại uý Thắng', at: [424, -98], task: 'Nhận lại trống ở Công an phường', lines: ['Trống đã buộc chắc trên xe tải rồi. Bạn chở về đình làng giúp nhé.', 'Đi cẩn thận, nhưng đừng la cà. Cả làng đang chờ!'], muon: { xe: 'xe-tai', at: [430, -99.5, 1.57] } },
    { k: 'toi', at: [32, 40], r: 14, giay: 150, di: 'bo', task: 'Chở trống về làng trước giao thừa' },
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Trao trống cho Cụ Từ', lines: ['Về rồi! Trống về rồi bà con ơi!', 'Cháu đã đi khắp thế giới, qua phố, qua sông, qua rừng, qua biển, chỉ để làng mình có tiếng trống đêm giao thừa.', 'Bầu Phi cũng tới xin lỗi rồi. Ông mời cả đoàn xiếc diễn ở hội làng luôn, đông vui là chính mà.', 'Từ nay cháu là người giữ trống danh dự của làng. Nào, đánh hồi trống đầu tiên đi!'] },
    { k: 'lam', at: [[2, 5]], label: 'Đánh trống', model: 'trong-dong', task: 'Đánh hồi trống giao thừa', thay: ['TÙNG! TÙNG! TÙNG! Tiếng trống vang khắp mười vùng.'] },
  ] },
];
