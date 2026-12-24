import type { Look } from '../entities/Person';
import type { CanhId } from './phim.ts';
import type { ThoiTietId } from './thoi-tiet.ts';
import type { XeId } from './xe.ts';

/** CỐT TRUYỆN chín phần, 55 chương đi qua khắp các vùng: Trống đồng mất tích, Bốn linh vật, Ba người một phi vụ, Mảnh sao rơi, Bóng đen trên mái điện, Tấm vé Vịt Vàng, Người khách từ sao Hôm, Tiếng rao trở về, Mười tám mái chèo. Thêm chương, sửa lời thoại ở đây. */
export type Diem = [x: number, z: number];
export interface Chung {
  /** Dòng nhắc việc hiện trên màn hình. */
  task: string;
  /** Xe để sẵn cho mượn lúc bắt đầu bước này. */
  muon?: { xe: XeId; at: [number, number, number] };
  /** Lời nói sau khi xong bước. */
  sau?: { who: string; lines: string[] };
  troi?: ThoiTietId;
  /** Dựng cảnh ban đêm cho bước này, đồng hồ trong game vẫn chạy bình thường. */
  dem?: boolean;
  /** Bước này diễn ra trên Mặt Trăng. */
  trang?: boolean;
}
export type Buoc = Chung & (
  | { k: 'gap'; who: string; at: Diem; lines: string[] }
  | { k: 'toi'; at: Diem; r?: number; giay?: number; di?: 'bo' | 'nuoc' }
  | { k: 'lam'; at: Diem[]; label: string; thay: string[]; model?: string }
  /** Nhặt đồ lơ lửng cách mặt đất (hoặc mặt nước) bao nhiêu mét; `day` là tính từ đáy biển. */
  | { k: 'nhat'; at: [number, number, number][]; model: string; day?: boolean }
  /** Bay lên Mặt Trăng hoặc bay về. */
  | { k: 'trang'; len: boolean }
  /** Quay một cảnh đóng thế, được từ `sao` sao. */
  | { k: 'phim'; canh: CanhId; sao: number }
  /** Chơi một trò, được từ `diem` điểm. */
  | { k: 'tro'; id: string; diem: number; at: Diem }
  | { k: 'theo'; xe: XeId; tu: Diem; den: Diem }
  | { k: 'duoi'; xe: XeId; tu: Diem; qua: Diem[]; giu: number }
  | { k: 'thoat'; sao: number }
  | { k: 'dua'; race: string; hang: number }
  | { k: 'do'; who: string; at: Diem; hoi: string[]; chon: string[]; dung: number; sai: string }
  | { k: 'thu-tu'; at: Diem[]; ten: string[]; dung: number[]; model: string }
  | { k: 'bay'; qua: [number, number, number][] }
  | { k: 'chup'; anh: string }
  /** Chở người này tới nơi, dọc đường họ kể chuyện. */
  | { k: 'cho'; who: string; at: Diem; den: Diem; noi: string[]; giay?: number }
  /** Đổi sang chơi nhân vật khác, máy quay bay lên trời rồi hạ xuống chỗ người đó. */
  | { k: 'doi'; who: string; at: [number, number, number] }
  /** Đột nhập: né đèn pin của người gác, lấy đủ đồ rồi ra cửa. `gac` là vòng đi tuần của từng người. */
  | { k: 'len'; vao: [number, number, number]; gac: Diem[][]; lay: Diem[]; model: string; den: Diem }
  /** Đấu súng nước với băng Vịt Vàng ở một góc. */
  | { k: 'vit'; goc: string }
  /** Đấu Lươn Máy ở Hồ Trăng. */
  | { k: 'trum' }
  /** Chọn một trong hai cách, cách nào cũng đi tiếp nhưng lời kể khác nhau. */
  | { k: 'chon'; who: string; at: Diem; hoi: string[]; chon: [string, string[]][] }
  /** Đuổi bắt những con vật chạy trốn. */
  | { k: 'bat'; con: 'trau' | 'meo' | 'vit' | 'voi-con'; at: Diem[] }
);
export interface Chuong { ten: string; mo: string; xu: number; xe?: XeId; buoc: Buoc[] }

/** Các phần của cốt truyện: tên và chương mở đầu, tính từ 0. */
export const PHAN: { ten: string; tu: number }[] = [
  { ten: 'Phần một: Trống đồng mất tích', tu: 0 }, { ten: 'Phần hai: Bốn linh vật', tu: 10 }, { ten: 'Phần ba: Ba người một phi vụ', tu: 17 }, { ten: 'Phần bốn: Mảnh sao rơi', tu: 24 },
  { ten: 'Phần năm: Bóng đen trên mái điện', tu: 30 }, { ten: 'Phần sáu: Tấm vé Vịt Vàng', tu: 35 }, { ten: 'Phần bảy: Người khách từ sao Hôm', tu: 40 }, { ten: 'Phần tám: Tiếng rao trở về', tu: 45 }, { ten: 'Phần chín: Mười tám mái chèo', tu: 50 },
];
export const phanOf = (ch: number) => PHAN.filter((p) => ch >= p.tu).at(-1)!;
export const VAI: Record<string, Look> = {
  'Má Bảy Lô Tô': { outfit: 'ao-dai', top: '#b3203a', bottom: '#1e1b22', accent: '#ffd23f', hair: 'bui', hairColor: '#d8d2c8', hat: 'hoa', hatColor: '#ffd23f', face: 'nu' },
  'Ông Hai Nhịp': { outfit: 'ba-ba', top: '#d8322c', bottom: '#1e1b22', accent: '#ffc93a', hat: 'khan', hatColor: '#fff3d9', beard: true, hairColor: '#e8e4dc' },
  'Tony Tốc': { outfit: 'hoodie', top: '#cfd6de', bottom: '#23252e', accent: '#2f8fd6', hat: 'tai-nghe', hatColor: '#2f8fd6' },
  'Dì Chín Chè': { outfit: 'ba-ba', top: '#3f9f6a', bottom: '#1e1b22', hair: 'bui', hat: 'non', face: 'nu' },
  'Hai Nhát': { top: '#ffb52e', bottom: '#3a4660', hat: 'luoi-trai', hatColor: '#d8322c' },
  'Đông Đông': { outfit: 'hoodie', top: '#d8322c', bottom: '#2b2b38', hat: 'luoi-trai', hatColor: '#fff3d9' },
  'Tây Tây': { outfit: 'hoodie', top: '#2f8fd6', bottom: '#2b2b38', hat: 'luoi-trai', hatColor: '#fff3d9' },
  'Kim Sa': { outfit: 'ao-dai', top: '#e0338a', bottom: '#fffaf0', accent: '#ffd23f', hair: 'dai', hat: 'hoa', hatColor: '#ffd23f' },
  'Phát Loa': { outfit: 'vest', top: '#d9a441', bottom: '#2b2b34', accent: '#d8362f', hat: 'tai-nghe', hatColor: '#23252e' },
  'Bác Hai Đuốc': { top: '#e8722a', bottom: '#3a4660', hat: 'bao-hiem', hatColor: '#ffd23f', beard: true },
  'Ông Địa Tám Bụng': { outfit: 'ngu-than', top: '#e8a01f', bottom: '#d92b3a', accent: '#d92b3a', hat: 'khan', hatColor: '#d92b3a', scarf: 'ran' },
  'Cô Lan thuyết minh': { outfit: 'ao-dai', top: '#7c1f23', bottom: '#f6f1e4', hair: 'dai', glasses: 'tron' },
  'Tí Sao': { outfit: 'hoodie', top: '#7a5fd0', bottom: '#3a4160', accent: '#ffd23f', skin: '#9fdcb0', hat: 'an-ten', hair: 'dung', hairColor: '#4fae7a' },
  'Cô Ba': { outfit: 'ba-ba', top: '#c8487a', bottom: '#1e1b22', hair: 'dai' },
  'Tư Lém': { outfit: 'hoodie', top: '#4a5a7a', bottom: '#2b2b38', hat: 'luoi-trai', hatColor: '#c9304b' },
  'Cồ': { outfit: 'vest', top: '#1b1b22', bottom: '#1b1b22', accent: '#ffd21f', hat: 'phot', hatColor: '#ffd21f' },
  'Dì Tư': { outfit: 'ba-ba', top: '#7a5a9a', bottom: '#1e1b22', hat: 'non', scarf: 'ran', hair: 'bui' },
  'Bà Lụa đại gia': { outfit: 'ao-dai', top: '#d9a441', bottom: '#fbf7ee', accent: '#d92b3a', hair: 'bui' },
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
  'Y Điêu': { outfit: 'thai', top: '#20203a', bottom: '#1a1a24', accent: '#c9304b', sash: '#ffd23f' },
  'Chị Hai Cẩu': { top: '#ffb02e', bottom: '#2b3a5a', hat: 'bao-hiem', hatColor: '#ffd23f', hair: 'dai' },
  'Ông già Noel': { top: '#d92b3a', bottom: '#d92b3a', hat: 'khan', hatColor: '#d92b3a', beard: true },
  'Bà Nguyệt': { outfit: 'ao-dai', top: '#4a2a6b', bottom: '#f5f1e6', accent: '#ffd23f', hair: 'bui' },
  'Bác Bảy Bảo Vệ': { top: '#2f3a55', bottom: '#1f2a44', hat: 'canh-chuon', hatColor: '#1f2a44', beard: true },
  'Sáu Lươn': { top: '#6b2f8a', bottom: '#1e1b22', hat: 'canh-chuon', hatColor: '#ffd23f', beard: true },
  'Bông thợ máy': { top: '#ff8a5a', bottom: '#3a4660', hat: 'bao-hiem', hatColor: '#f4f2ec', hair: 'dai' },
  'Chú Cuội': { outfit: 'ba-ba', top: '#7a5a3a', bottom: '#4a3826', hat: 'khan', hatColor: '#c9304b', sash: '#ffd23f' },
  'Công chúa Ngọc Lan': { outfit: 'ao-dai', top: '#f0b429', bottom: '#f5f1e6', accent: '#b3261e', hat: 'vuong-mien', hatColor: '#ffd23f', hair: 'dai' },
  'Quan Chủ Khảo': { outfit: 'ngu-than', top: '#3a2a6a', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#22242c', beard: true, hairColor: '#e8e4da' },
  'Chín Thợ Ngói': { outfit: 'ba-ba', top: '#22242c', bottom: '#1e1b22', accent: '#e8a21c', scarf: 'ran', beard: true, hairColor: '#c9c4ba' },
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
  // ----- PHẦN HAI: BỐN LINH VẬT -----
  { ten: 'Mặt sau chiếc trống', mo: 'Qua Tết, ngọn Hoả Sơn ngoài khơi bỗng ùng ục như bụng đói.', xu: 20, buoc: [
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Cụ Từ gọi gấp, về đình làng', lines: ['Cháu nghe gì không? Đất rung nhẹ mấy hôm nay. Hoả Sơn đang trở mình đó.', 'Lúc lau trống, ông thấy mặt sau có khắc bốn con vật và một ngọn núi lửa.', 'Ông Tám Đồ Cổ chắc đọc được. Cháu ghé Phố Cổ hỏi giùm ông.'] },
    { k: 'gap', who: 'Ông Tám Đồ Cổ', at: [270, 262], task: 'Mang bản in mặt sau trống cho Ông Tám', lines: ['Bốn linh vật! Ngày xưa người ta đặt bốn viên ngọc quanh miệng núi để nó ngủ yên.', 'Lâu ngày ngọc thất lạc mỗi nơi một viên. Để coi cháu có thuộc chuyện xưa không nha.'] },
    { k: 'do', who: 'Ông Tám Đồ Cổ', at: [270, 262], task: 'Trả lời Ông Tám', hoi: ['Trong bốn linh vật, con nào mang mai cứng, sống lâu nhất, từng cho vua mượn gươm thần?'], chon: ['Rồng', 'Lân', 'Rùa', 'Phượng'], dung: 2, sai: 'Ủa, con đó đâu có mai! Nghĩ tới hồ Tháp Rùa coi.' },
    { k: 'toi', at: [330, -52], r: 16, task: 'Tới Hồ Tháp Rùa ở Phố Thị tìm dấu vết', sau: { who: 'Bạn', lines: ['Dưới chân tháp có khắc chữ: "Rùa về núi, uống nước Biển Hồ, nghe chiêng mà ngủ".', 'Biển Hồ ở Cao Nguyên Cồng Chiêng! Đi thôi.'] } },
  ] },
  { ten: 'Rùa vàng Biển Hồ', mo: 'Giữa cao nguyên lộng gió có một mặt hồ xanh như mắt.', xu: 24, buoc: [
    { k: 'gap', who: 'Y Điêu', at: [-606, -158], task: 'Tới Buôn Nhà Dài gặp Y Điêu', lines: ['Ngọc Rùa hả? Già làng kể nó nằm dưới Biển Hồ, chỉ nổi lên khi nghe đủ bốn hòn đá hát.', 'Nhưng muốn vô chỗ thiêng phải được voi đồng ý đã. Vô hội đua voi một chuyến đi!'] },
    { k: 'dua', race: 'voi', hang: 3, task: 'Đua voi với buôn làng, về hạng ba trở lên' },
    { k: 'thu-tu', at: [[-655, -258], [-612, -300], [-655, -342], [-698, -300]], ten: ['Đá Bắc', 'Đá Đông', 'Đá Nam', 'Đá Tây'], dung: [1, 2, 3, 0], model: 'bia-da', task: 'Chạm bốn hòn đá quanh hồ theo đường mặt trời: đông, nam, tây, bắc', sau: { who: 'Y Điêu', lines: ['Nước rẽ ra kìa! Rùa đội viên ngọc xanh nổi lên... Đẹp quá trời!', 'Hôm qua có ông mặc áo tím cũng tới hỏi viên ngọc này. Ổng nói làm cho "Công ty Lươn Vàng" gì đó ở Cảng Rồng.'] } },
  ] },
  { ten: 'Rồng ngủ trong thùng sắt', mo: 'Có người muốn gom đủ bốn viên ngọc để mở khu du lịch trên miệng núi lửa.', xu: 28, buoc: [
    { k: 'gap', who: 'Chị Hai Cẩu', at: [606, 58], task: 'Tới Cảng Rồng gặp Chị Hai Cẩu', lines: ['Công ty Lươn Vàng? Sáng giờ họ chất bao nhiêu là thùng, mà không cho ai coi bên trong.', 'Tôi nghe có tiếng ù ù phát ra từ một thùng. Em coi giùm tôi, đánh dấu sẵn bốn thùng đó.'] },
    { k: 'lam', at: [[636, 24], [672, 10], [649, -21], [690, -22]], label: 'Áp tai nghe thùng hàng', model: 'thung-hang', task: 'Kiểm tra bốn thùng khả nghi', thay: ['Toàn áo mưa in hình con lươn.', 'Thùng này đựng bảng hiệu "Lẩu Núi Lửa Sáu Lươn".', 'Có tiếng ù ù... à, tủ lạnh.', 'Trống không! Nhưng còn vệt sáng vàng. Ngọc Rồng vừa bị chở đi, xe tải kia kìa!'] },
    { k: 'duoi', xe: 'xe-tai', tu: [580, 34], qua: [[724, 34], [724, -50], [556, -50], [556, 34]], giu: 6, muon: { xe: 'xe-con', at: [572, 40, 1.57] }, task: 'Bám sát xe tải của Lươn Vàng', sau: { who: 'Tài xế xe tải', lines: ['Ấy, tôi chở thuê thôi! Viên đá vàng này nặng quá, tôi cũng muốn trả lại cho rồi.', 'Ông Sáu còn sai người lên Đỉnh Tuyết và Đồi Cát nữa đó.'] } },
  ] },
  { ten: 'Lân trắng Đỉnh Tuyết', mo: 'Trên đỉnh núi cao nhất, tuyết rơi quanh năm.', xu: 28, xe: 'xe-truot-tuyet', buoc: [
    { k: 'gap', who: 'Ông già Noel', at: [104, -632], task: 'Lên Làng Noel tìm người biết chuyện', lines: ['Hô hô hô! Ngọc Lân à? Ta tưởng đó là đồ trang trí nên treo trên nhà gỗ ở đỉnh núi rồi.', 'Nhưng gió thổi bay hết túi quà của ta. Nhặt giúp ta, rồi ta cho mượn xe trượt tuyết lên lấy ngọc.'] },
    { k: 'nhat', at: [[90, -606, 0.4], [140, -640, 0.4], [100, -668, 0.4], [75, -637, 0.4]], model: 'thung-hang', task: 'Nhặt quà rơi quanh Làng Noel' },
    { k: 'toi', at: [62, -802], r: 12, giay: 170, muon: { xe: 'xe-truot-tuyet', at: [118, -608, 1.57] }, task: 'Chạy xe trượt tuyết lên đỉnh trước khi người Lươn Vàng tới', sau: { who: 'Bạn', lines: ['Lấy được Ngọc Lân rồi! Trắng tinh như tuyết.', 'Có dấu giày đi xuống... họ biết mình đang tìm. Còn viên cuối cùng ở Đồi Cát.'] } },
  ] },
  { ten: 'Phượng lửa Đồi Cát', mo: 'Giữa sa mạc có một ốc đảo chỉ hiện ra lúc nắng gắt nhất.', xu: 30, buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [-478, 316], task: 'Gặp Cô Lam ở Đồi Cát Bay', lines: ['Lại gặp bạn rồi! Mình theo dõi Sáu Lươn từ cảng tới đây.', 'Đàn em ổng sắp lái jeep đi lấy Ngọc Phượng. Mình không biết chỗ, nhưng họ biết. Theo họ đi, đừng để lộ!'], muon: { xe: 'xe-dia-hinh', at: [-486, 314, -1.57] } },
    { k: 'theo', xe: 'xe-jeep', tu: [-520, 326], den: [-650, 556], task: 'Bám theo xe jeep của Lươn Vàng, giữ khoảng cách' },
    { k: 'thu-tu', at: [[-603, 445], [-625, 471], [-647, 449], [-628, 423]], ten: ['Trụ Đông', 'Trụ Nam', 'Trụ Tây', 'Trụ Bắc'], dung: [2, 0, 3, 1], model: 'bia-da', task: 'Ở ốc đảo: "Chiều tà trước, bình minh sau, rồi tới gió lạnh, cuối cùng nắng ấm"', sau: { who: 'Cô Lam nhà báo', lines: ['Tây, đông, bắc, nam! Bạn giỏi quá, Ngọc Phượng đỏ rực luôn!', 'Khoan... có tin báo: Sáu Lươn đã lên thẳng Hoả Sơn rồi. Ổng định khoan miệng núi!'] } },
  ] },
  { ten: 'Đường tới Hoả Sơn', mo: 'Khói đen bốc lên ngoài khơi. Không còn nhiều thời gian.', xu: 30, buoc: [
    { k: 'gap', who: 'Cơ trưởng Cánh Cò', at: [418, -246], task: 'Ra Sân Bay nhờ Cơ trưởng', lines: ['Bay ra núi lửa hả? Lần nào bạn tới cũng có chuyện vui!', 'Lấy trực thăng đi, đáp được trên miệng núi. Space bay lên, Shift hạ xuống, W để tiến.'], muon: { xe: 'truc-thang', at: [404, -252, 0] } },
    { k: 'bay', qua: [[430, -330, 60], [470, -440, 80], [510, -540, 95]], task: 'Lái trực thăng qua các vòng tới Hoả Sơn' },
    { k: 'toi', at: [555, -619], r: 26, task: 'Đáp xuống miệng núi (hoặc bấm F nhảy dù)', sau: { who: 'Sáu Lươn', lines: ['Ê ê! Đừng lại gần! Tôi chỉ định mở quán lẩu trên núi lửa thôi mà!', 'Ối, đất nóng quá... Máy khoan kẹt rồi, tôi không tắt được! Cứu tôi với!'] } },
  ] },
  { ten: 'Bốn linh vật về nhà', mo: 'Đặt ngọc về chỗ cũ, để ngọn núi ngủ thêm ngàn năm.', xu: 90, xe: 'xe-dia-hinh', buoc: [
    { k: 'gap', who: 'Sáu Lươn', at: [583, -646], task: 'Cứu Sáu Lươn bên máy khoan', lines: ['Tôi sai rồi, tôi tham quá. Bạn cứu tôi mà không trách tiếng nào...', 'Bốn cái bệ đá quanh miệng núi, thứ tự khắc trên máy khoan nè: Long, Lân, Quy, Phụng.'] },
    { k: 'thu-tu', at: [[552, -609], [594, -635], [559, -679], [527, -632]], ten: ['Bệ Quy', 'Bệ Long', 'Bệ Phụng', 'Bệ Lân'], dung: [1, 3, 0, 2], model: 'bia-da', task: 'Đặt ngọc lên bốn bệ: Long, Lân, Quy, Phụng', sau: { who: 'Sáu Lươn', lines: ['Đất hết rung rồi! Khói cũng trắng lại, thơm như hơi bánh chưng.', 'Từ nay tôi về nấu lẩu bán ở cảng thôi. Bạn ăn miễn phí cả đời!'] } },
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Về làng báo tin cho Cụ Từ', lines: ['Mặt đất yên rồi. Ông biết là cháu làm được mà.', 'Bốn linh vật về nhà, mười sáu vùng bình an. Để ông kể chuyện này cho con cháu nghe tới già!', 'Tối nay cả làng bắn pháo hoa mừng cháu. Đánh trống lên đi!'] },
    { k: 'lam', at: [[2, 5]], label: 'Đánh trống', model: 'trong-dong', task: 'Đánh hồi trống bình an', thay: ['TÙNG! TÙNG! TÙNG! Tiếng trống bay qua biển, tới tận Hoả Sơn.'] },
  ] },
  // ----- PHẦN BA: BA NGƯỜI MỘT PHI VỤ -----
  { ten: 'Những món đồ đi mượn', mo: 'Có người mượn tiếng nhạc của khắp các vùng, rồi quên trả.', xu: 24, buoc: [
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Cụ Từ có chuyện nhờ', lines: ['Lại phải nhờ cháu rồi. Cây khèn của Bản Mây, bộ chiêng của Buôn Nhà Dài, mặt nạ tuồng của Phố Cổ, tháng này biến đâu mất hết.', 'Không phải trộm đâu. Có một bà tên Nguyệt tới mượn, nói trưng bày một tuần rồi trả. Mà hai tháng rồi!', 'Ông Tám Đồ Cổ cũng cho bà ấy mượn đồ. Cháu ghé hỏi thử.'] },
    { k: 'gap', who: 'Ông Tám Đồ Cổ', at: [270, 262], task: 'Hỏi Ông Tám ở Phố Cổ', lines: ['Bà Nguyệt hả? Bà ấy xây dinh thự ngoài Đảo Trăng Rằm, có cả mê cung cây trước cửa.', 'Tôi ra đòi mặt nạ thì bị mời về. Bà ấy đang bán vé cho người ta vô coi đồ của mình đó!', 'Cô Lam nhà báo cũng đang tìm hiểu vụ này, cổ mới đi ngang đây.'] },
    { k: 'gap', who: 'Cô Lam nhà báo', at: [288, 262], task: 'Gặp Cô Lam ở Phố Cổ', lines: ['Lại là bạn! Mình biết ngay mà. Vụ này một người không làm nổi đâu.', 'Cần ba người: một người lái xe giỏi là Tèo, một người đi êm như mèo là mình, và bạn.', 'Mình ra đảo trước. Bạn chạy xe qua cầu ở phía nam Phố Cổ, tới phố đèn Trung Thu gặp mình nha.'] },
    { k: 'toi', at: [165, 622], r: 14, task: 'Qua cầu ra Đảo Trăng Rằm' },
    { k: 'chup', anh: 'dinh-nguyet', task: 'Bấm C, chụp Dinh Nguyệt từ xa', sau: { who: 'Cô Lam nhà báo', lines: ['Ảnh đẹp đó. Bốn mặt đều có rào, cửa chính nằm sau mê cung.', 'Kế hoạch đây: Tèo chở một người gác về, nghe ngóng. Mình lẻn vô coi sổ sách. Rồi cả ba cùng lấy lại đồ.'] } },
  ] },
  { ten: 'Tèo và ông khách kín tiếng', mo: 'Muốn biết trong nhà có gì, cứ hỏi người giữ cửa.', xu: 26, buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [172, 646], task: 'Gặp Cô Lam ở phố đèn', lines: ['Tèo đang chờ ở Phố Thị với chiếc xe lam. Bác Bảy bảo vệ sắp hết giờ nghỉ, cần xe về dinh.', 'Để Tèo lo khúc này. Sẵn sàng thì đổi qua Tèo nha!'] },
    { k: 'doi', who: 'Tèo Giao Hàng', at: [322, -5, 1.57], task: 'Đổi sang Tèo Giao Hàng' },
    { k: 'cho', who: 'Bác Bảy Bảo Vệ', at: [342, -7], den: [214, 779], muon: { xe: 'xe-lam', at: [316, -3, 1.57] }, task: 'Tèo chở Bác Bảy về Dinh Nguyệt', noi: ['Cho về Dinh Nguyệt nghe cháu. Trễ là bà chủ rầy.', 'Làm ở đó cực lắm, mấy người gác mà cứ đi vòng vòng trong mê cung, tay cầm đèn pin.', 'Bà chủ kỹ tính, thấy bóng người lạ là bật còi liền. Đi nhè nhẹ thì tụi tôi khó nghe.', 'Mà tụi tôi sợ nhất là bị tạt nước. Ướt kính là phải đứng lau, chẳng thấy đường gì hết.', 'Bà chủ hồi nhỏ khổ lắm, chẳng có ai chơi cùng. Giờ giàu rồi mà tối nào cũng ngồi một mình.'], sau: { who: 'Bác Bảy Bảo Vệ', lines: ['Tới rồi. Cảm ơn cháu, chạy êm ghê!', 'Ủa mà tôi lỡ kể nhiều quá rồi hả? Thôi coi như chưa nghe gì nha.'] } },
    { k: 'lam', at: [[180, 762], [221, 762], [184, 696]], label: 'Dòm thử', task: 'Tèo dòm ngó quanh dinh thự', thay: ['Cửa hông khoá số. Trên ổ khoá có dán giấy: "Mật mã là ngày rằm". Ghi lại!', 'Phía này toàn cửa sổ kính. Thấy bộ chiêng treo lủng lẳng trong phòng khách.', 'Mê cung có hai cửa: bắc và nam. Muốn vô dinh phải xuyên qua giữa.'] },
  ] },
  { ten: 'Bước chân của Lam', mo: 'Nhà báo giỏi là người nghe được cả những thứ không ai nói.', xu: 30, buoc: [
    { k: 'gap', who: 'Tèo Giao Hàng', at: [186, 646], task: 'Gặp Tèo ở phố đèn', lines: ['Có ba người gác một ca, đi tuần theo vòng, cầm đèn pin. Đứng trong vệt sáng là bị thấy liền.', 'Chạy thì ồn, đi bộ thì êm. Súng nước bắn trúng ai thì người đó đứng lau kính mấy giây.', 'Giờ tới phiên cô Lam trổ tài!'] },
    { k: 'doi', who: 'Cô Lam nhà báo', at: [197.2, 693, 0], task: 'Đổi sang Cô Lam' },
    { k: 'len', dem: true, vao: [197.2, 696, 0], gac: [[[186, 708.4], [208.4, 708.4]], [[219.6, 714], [219.6, 736.4]], [[180.4, 730.8], [202.8, 730.8]]], lay: [[174.8, 725.2], [225.2, 702.8], [225.2, 742]], model: 'so-sach', den: [202.8, 747], task: 'Lấy ba cuốn sổ trong mê cung, né đèn pin', sau: { who: 'Cô Lam nhà báo', lines: ['Ba cuốn sổ đây rồi. Để coi... "Khèn, chiêng, mặt nạ, đàn đá, rối nước: chuyển lên tàu, rằm này đi".', 'Trời ơi, bà ấy tính chở hết ra nước ngoài! Mình chỉ còn đêm nay thôi.'] } },
  ] },
  { ten: 'Chuẩn bị phi vụ', mo: 'Kế hoạch hay là kế hoạch có đường chạy.', xu: 30, xe: 'xe-the-thao', buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [172, 646], task: 'Họp nhóm ở phố đèn', lines: ['Cần ba thứ: xe chạy nhanh, đồ cải trang, và một người mở cầu.', 'Dân đua trên đảo thua ai là cho mượn xe người đó. Bạn thử sức vòng đua quanh đảo đi!'] },
    { k: 'dua', race: 'trang', hang: 2, task: 'Đua Vòng Trăng Rằm, về nhất hoặc nhì' },
    { k: 'nhat', at: [[191, 656, 0.6], [214, 648, 0.6], [150, 664, 0.6], [126, 742, 0.6]], model: 'den-ong-sao', task: 'Gom bốn cái đèn ông sao để giả làm đoàn rước đèn' },
    { k: 'gap', who: 'Chú Ba Khía', at: [178, 616], task: 'Nhờ Chú Ba Khía canh cầu', lines: ['Lấy lại đồ cho bà con hả? Tính chú vô luôn!', 'Chú quen ông gác cầu. Tối nay cầu mở cho tàu qua lúc giữa khuya, tụi cháu phải chạy qua trước đó, trễ là kẹt lại đảo.', 'Chú sẽ chớp đèn khi an toàn. Đi đi!'] },
  ] },
  { ten: 'Đêm phi vụ', mo: 'Ba người, bốn người gác, ba món đồ, một cây cầu sắp mở.', xu: 42, buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [190, 690], dem: true, task: 'Tập hợp trước mê cung', lines: ['Lam canh cửa nam, Tèo nổ máy sẵn ở đầu cầu. Bạn vô lấy khèn, chiêng và mặt nạ.', 'Đêm nay họ gác kỹ hơn, thêm một người ở giữa. Hết sức nhẹ nhàng nha.'] },
    { k: 'len', dem: true, vao: [197.2, 696, 0], gac: [[[186, 708.4], [208.4, 708.4]], [[219.6, 714], [219.6, 736.4]], [[180.4, 730.8], [202.8, 730.8]], [[208.4, 725.2], [191.6, 719.6]]], lay: [[174.8, 736.4], [225.2, 730.8], [202.8, 719.6]], model: 'bao-vat', den: [197.2, 693], task: 'Lấy lại khèn, chiêng, mặt nạ rồi ra cửa bắc', sau: { who: 'Cô Lam nhà báo', lines: ['Đủ ba món! Khoan... tiếng còi! Bà Nguyệt thức dậy rồi!', 'Bạn dụ họ đi hướng khác, để Tèo chở đồ qua cầu!'] } },
    { k: 'thoat', dem: true, sao: 3, task: 'Dụ người đuổi theo rồi cắt đuôi họ' },
    { k: 'doi', dem: true, who: 'Tèo Giao Hàng', at: [168, 619, 2.6], task: 'Đổi sang Tèo, xe đã nổ máy' },
    { k: 'toi', dem: true, at: [303, 322], r: 16, giay: 45, di: 'bo', muon: { xe: 'xe-the-thao', at: [166, 607, 1.3] }, task: 'Tèo chở đồ qua cầu trước khi cầu mở', sau: { who: 'Tèo Giao Hàng', lines: ['Qua rồi! Bánh sau vừa rời cầu là cầu nhấc lên luôn, hú hồn!', 'Khèn, chiêng, mặt nạ còn nguyên. Mà... sao ngoài đảo có tiếng gầm gì vậy ta?'] } },
  ] },
  { ten: 'Lươn Máy nổi giận', mo: 'Dưới Hồ Trăng có thứ gì đó vừa mở mắt.', xu: 45, buoc: [
    { k: 'gap', who: 'Cô Lam nhà báo', at: [172, 646], dem: true, task: 'Quay lại đảo gặp Cô Lam', lines: ['Bà Nguyệt giận quá, bấm nút bật con Lươn Máy dưới Hồ Trăng để doạ tụi mình!', 'Mà nó bị hư, không ai tắt được. Đoàn rước đèn đang kẹt bên hồ kìa!', 'Người chế ra nó là... Sáu Lươn. Ổng đang ở bờ hồ, vò đầu bứt tai.'] },
    { k: 'gap', who: 'Sáu Lươn', at: [164, 690], dem: true, task: 'Hỏi Sáu Lươn cách tắt máy', lines: ['Tôi thề là tôi chế nó để diễn hội cho con nít coi! Ai dè bà ấy vặn nút hết cỡ.', 'Muốn tắt thì phải làm nó chập mạch. Lúc nó há miệng phun nước, cổ họng hở ra đó, bắn nước vô là ăn tiền!', 'Khi nó quật đuôi sẽ có sóng lan ra, nhớ nhảy qua. Súng nước đây, trông cậy vào cháu!'] },
    { k: 'trum', dem: true, task: 'Bắn nước vào miệng Lươn Máy', sau: { who: 'Sáu Lươn', lines: ['Nó ngủ rồi! Cháu giỏi quá trời quá đất!', 'Để tôi sửa lại, bỏ cái nút hết cỡ đi. Sau này ai muốn chơi thì tới đây đấu với nó, coi như trò vui của đảo.'] } },
  ] },
  { ten: 'Rằm này có hội', mo: 'Người giàu nhất đảo chỉ thiếu một thứ không mua được.', xu: 120, buoc: [
    { k: 'gap', who: 'Bà Nguyệt', at: [197, 749.4], task: 'Tới Dinh Nguyệt nói chuyện với Bà Nguyệt', lines: ['Cậu tới cười tôi hả? Đồ cũng lấy lại rồi, con lươn cũng tắt rồi.', 'Hồi nhỏ nhà tôi ở xa làng. Mỗi mùa hội tôi chỉ đứng bên kia sông nghe tiếng trống, tiếng khèn vọng qua.', 'Tôi tưởng mua hết những thứ đó về thì sẽ có hội của riêng mình. Mà để trong tủ kính, chúng nó im re.'] },
    { k: 'chon', who: 'Bà Nguyệt', at: [197, 749.4], task: 'Quyết định của bạn', hoi: ['Giờ cậu tính sao với tôi?'], chon: [['Mời bà về làng dự hội', ['Tôi... được mời thật sao? Sáu mươi năm rồi chưa ai mời tôi đi hội.', 'Để tôi lấy cái áo khoác. Trả đồ xong, tôi muốn nghe thử tiếng khèn không qua tủ kính.']], ['Bà phải tự mang đồ đi trả', ['Cậu nói đúng. Mượn thì phải trả, tôi sẽ tự tay mang tới từng vùng xin lỗi.', 'Bắt đầu từ làng cậu, được không? Tôi ngại đi một mình.']]] },
    { k: 'cho', who: 'Bà Nguyệt', at: [214, 779], den: [32, 40], muon: { xe: 'xe-con', at: [206, 782, -1.9] }, task: 'Chở Bà Nguyệt về làng', noi: ['Lâu rồi tôi mới ngồi xe mà mở cửa kính như vầy.', 'Phố đèn đẹp quá. Tôi ở kế bên mà chưa bao giờ ra coi.', 'Tôi tính mở cửa mê cung cho con nít vô chơi, khỏi bán vé. Cậu thấy được không?', 'Kia là Phố Cổ hả? Lát nữa tôi ghé trả mặt nạ cho Ông Tám.', 'Nghe kìa... tiếng trống. Lần này tôi được nghe gần rồi.'] },
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Đưa Bà Nguyệt tới gặp Cụ Từ', lines: ['Bà Nguyệt phải không? Ngày xưa bên kia sông có con bé hay đứng nghe trống, ông nhớ chớ.', 'Vô đây, ngồi mâm trên. Hội làng mà thiếu một người là chưa đủ vui.', 'Còn ba đứa cháu, một đứa lái xe, một đứa cầm bút, một đứa gan lì. Ông tự hào lắm!'] },
    { k: 'lam', at: [[2, 5]], label: 'Đánh trống', model: 'trong-dong', task: 'Đánh hồi trống khai hội', thay: ['TÙNG! TÙNG! TÙNG! Khèn, chiêng, trống cùng vang lên. Hội này đủ mặt mười bảy vùng.'] },
  ] },
  // ----- PHẦN BỐN: MẢNH SAO RƠI -----
  { ten: 'Trăng nháy mắt', mo: 'Đêm rằm, mặt trăng chớp tắt ba cái. Cả làng tưởng mình hoa mắt.', xu: 34, buoc: [
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Cụ Từ thấy chuyện lạ trên trời', lines: ['Cháu coi kìa, tối qua mặt trăng chớp tắt y như bóng đèn sắp cháy! Tám mươi năm nay ông chưa thấy bao giờ.', 'Có ba vệt sáng rớt xuống nữa. Một vệt về phía đảo phim, một vệt xuống biển, còn một vệt rớt đâu bên bãi tên lửa.', 'Bên bãi phóng có cô thợ máy tên Bông, rành chuyện trên trời lắm. Cháu qua hỏi giùm ông nghen.'] },
    { k: 'toi', at: [640, 742], r: 22, task: 'Qua Bãi Phóng Sao Vàng' },
    { k: 'gap', who: 'Bông thợ máy', at: [637, 762], task: 'Gặp Bông thợ máy', lines: ['Bạn cũng thấy hả? Máy dò của mình kêu cả đêm. Có người trên Mặt Trăng đang gửi tín hiệu xuống!', 'Mà nghe được có khúc đầu: "Alô... dưới đó... có ai không..." rồi tắt ngúm. Chắc dây ăng ten bị vệt sáng làm đứt.', 'Bạn coi giúp mình ba chỗ dây quanh bãi nha, tìm được mảnh gì sáng sáng thì lụm luôn.'] },
    { k: 'lam', at: [[668, 752], [676, 782], [630, 796]], label: 'Nối dây', task: 'Nối lại dây ăng ten', thay: ['Nối xong! Loa kêu rè rè.', 'Dây này bị cháy sém, còn ấm. Vệt sáng rớt gần lắm rồi.', 'Có một cái hố nhỏ, dưới đáy có gì lấp lánh!'] },
    { k: 'nhat', at: [[627, 800, 0.5]], model: 'manh-sao', task: 'Lấy mảnh sao trong hố', sau: { who: 'Bông thợ máy', lines: ['Trời đất, mảnh sao thiệt! Cầm mà nó ấm như củ khoai nướng.', 'Khoan, loa có tiếng rồi: "Alô! Tui là Cuội đây! Cái cây đa của tui héo rồi, không có cây là trăng tắt luôn đó! Kiếm giùm tui ba mảnh sao với một cây đa con!"', 'Chú Cuội?! Cái ông trong chuyện cổ tích đó hả? Vậy là còn hai mảnh nữa. Mình ở đây sửa tên lửa, bạn đi tìm nha!'] } },
  ] },
  { ten: 'Ánh trăng đóng phim', mo: 'Có một mảnh sao đang làm đèn chiếu cho một cảnh quay.', xu: 36, buoc: [
    { k: 'gap', who: 'Bầu Phi', at: [-470, -714], task: 'Ra đảo phim gặp Bầu Phi', lines: ['Ủa, người quen! Từ hồi bị cậu rượt chạy sút quần, tôi bỏ nghề mượn đồ, chuyển qua làm phim rồi.', 'Phim này tên "Cuội bay về trời". Mà may ghê, đêm kia tự nhiên có cục đèn từ trên trời rớt xuống, sáng đẹp mê hồn!', 'Cậu xin hả? Khó à nha. Diễn viên đóng thế của tôi mới bỏ về quê ăn cưới. Hay cậu đóng giùm hai cảnh, xong tôi đưa.'] },
    { k: 'phim', canh: 'no', sao: 1, task: 'Gặp đạo diễn, quay cảnh Chạy qua bãi nổ' },
    { k: 'phim', canh: 'mai', sao: 1, task: 'Gặp đạo diễn, quay cảnh Rượt trên mái nhà' },
    { k: 'do', who: 'Bầu Phi', at: [-470, -714], task: 'Gặp Bầu Phi lấy mảnh sao', hoi: ['Diễn quá đã! Giờ thử coi cậu có thuộc chuyện không. Trong chuyện cổ tích, tại sao cây đa bay lên trời?'], chon: ['Vì gió bão thổi', 'Vì có người tưới nước không sạch', 'Vì chú Cuội gắn tên lửa'], dung: 1, sai: 'Trật rồi! Cây đa thần của Cuội phải tưới bằng nước sạch, nhớ chưa?', sau: { who: 'Bầu Phi', lines: ['Chính xác! Tưới bậy là cây bật gốc, Cuội níu rễ rồi bay theo luôn tới giờ.', 'Mảnh sao của cậu đây. Phim xong tôi mời cả làng coi, hai mươi đồng một vé... à thôi, coi miễn phí!'] } },
  ] },
  { ten: 'Đèn của Long Cung', mo: 'Dưới đáy vịnh, có ai đó vừa có thêm một ngọn đèn ngủ.', xu: 38, buoc: [
    { k: 'gap', who: 'Chú Ba Khía', at: [-216, 298], task: 'Gặp Chú Ba Khía ở bến lặn', lines: ['Vệt sáng đó hả? Chú thấy rõ ràng, rớt xuống Vịnh Thuỷ Cung cái ùm, cá nhảy lên cả đàn.', 'Mà rớt xuống nước là nó bể làm ba, trôi tứ tán. Anh Sáu Lặn ở bến có thuyền chở ra đó.', 'Lặn thì nhớ canh hơi thở nghen. Gần hết hơi thì ghé mấy cột bọt khí mà thở ké.'] },
    { k: 'nhat', day: true, at: [[-162, 602, 0.6], [-184, 590, 0.6], [-126, 600, 0.6]], model: 'manh-sao', task: 'Đi thuyền lặn, lặn xuống nhặt ba mảnh vỡ', sau: { who: 'Vua Thuỷ Tề', lines: ['Khoan! Ai lấy đèn ngủ của con gái trẫm đó?', 'À, của chú Cuội hả? Trẫm biết ổng. Hồi xưa ổng nói dóc với trẫm là trên trăng cũng có cá.', 'Thôi khách cứ cầm lên. Nhắn ổng: rằm nào trăng sáng thì nước mới lớn, đừng để đèn tắt.'] } },
    { k: 'gap', who: 'Chú Ba Khía', at: [-216, 298], task: 'Lên bờ gặp lại Chú Ba Khía', lines: ['Ba mảnh vỡ ráp lại vừa khít kìa! Vậy là đủ ba mảnh sao rồi.', 'Còn cây đa con hả? Ngoài Đảo Trăng Rằm có cây đa cổ thụ, bà con hay chiết nhánh vô chậu. Bà Nguyệt coi vườn đó, cháu ra xin thử.'] },
  ] },
  { ten: 'Một chậu đa con', mo: 'Muốn trồng cây trên trăng, trước hết phải xin được cây dưới đất.', xu: 40, buoc: [
    { k: 'gap', who: 'Bà Nguyệt', at: [118, 752], task: 'Gặp Bà Nguyệt ở cây đa Đảo Trăng Rằm', lines: ['Cậu đó à! Từ hôm đi hội về, chiều nào tôi cũng ra đây tưới cây, bà con ghé nói chuyện hoài, vui lắm.', 'Cây đa con cho Cuội? Tôi mới chiết được bốn chậu, mà lũ mèo hoang nó thấy chậu là nó nằm ngủ, đuổi không đi.', 'Cậu bắt giùm ba con mèo, tôi lựa cho cậu chậu đẹp nhất.'] },
    { k: 'bat', con: 'meo', at: [[104, 742], [122, 738], [130, 756]], task: 'Bắt ba con mèo đang ngủ trên chậu cây' },
    { k: 'nhat', at: [[121, 757, 0.05]], model: 'chau-da', task: 'Ôm chậu đa con', sau: { who: 'Bà Nguyệt', lines: ['Cầm cẩn thận nha, rễ nó còn non.', 'Hồi nhỏ tôi hay ngó trăng rồi tự hỏi Cuội có buồn không. Cậu gặp ổng thì nói giùm: dưới này có người nhớ ổng.'] } },
    { k: 'cho', who: 'Bông thợ máy', at: [178, 612], den: [636, 752], muon: { xe: 'xe-jeep', at: [170, 607, 1.3] }, task: 'Chở Bông và chậu cây về bãi phóng', noi: ['Mình qua đón chậu cây nè! Chạy êm êm nha, nó say xe đó.', 'Tên lửa sửa xong rồi, mình nấu thêm nồi bánh chưng làm nhiên liệu dự phòng.', 'Bạn biết không, hồi nhỏ mình nói sẽ làm tên lửa, ai cũng cười. Trừ giáo sư Cốc.', 'Lên đó nhẹ hều, nhảy một cái là bay. Đừng có giỡn quá mà rớt chậu cây.', 'Kìa, thấy tên lửa rồi! Chuyến này giáo sư nói khỏi trả tiền vé.'] },
  ] },
  { ten: 'Gặp Chú Cuội', mo: 'Người nói dóc nổi tiếng nhất nước, lần này nói thật.', xu: 48, buoc: [
    { k: 'gap', who: 'Bông thợ máy', at: [637, 762], task: 'Nghe Bông dặn dò', lines: ['Ba mảnh sao, một chậu đa, một người gan lì. Đủ đồ nghề rồi!', 'Lên tên lửa đi, gặp giáo sư Cốc là bay được liền. Lên tới nơi cứ đi về phía có đốm sáng xanh.'] },
    { k: 'trang', len: true, task: 'Gặp giáo sư Cốc, bay lên Mặt Trăng' },
    { k: 'gap', trang: true, who: 'Chú Cuội', at: [-746, 798], task: 'Gặp Chú Cuội', lines: ['Trời ơi có người lên thiệt! Tui ngồi đây một ngàn năm trăm năm... à không, ba trăm thôi. Tui quen miệng nói dóc.', 'Cây đa của tui héo rồi. Nó mà tắt là trăng tối thui, trẻ con dưới đó lấy gì rước đèn.', 'Mảnh sao phải chôn quanh gốc thì cây mới sống. Mà khổ cái, tối qua mưa sao băng rớt lung tung, tui cần thêm năm hạt bụi sao nữa. Nhảy cao lên mà chụp!'] },
    { k: 'nhat', trang: true, at: [[-760, 786, 3.1], [-738, 812, 3.4], [-764, 812, 3.4], [-728, 790, 3.6], [-748, 776, 3.8]], model: 'manh-sao', task: 'Nhảy lên chụp bụi sao lơ lửng' },
    { k: 'lam', trang: true, at: [[-752, 800], [-748, 806], [-756, 806]], label: 'Chôn mảnh sao', model: 'manh-sao', task: 'Chôn ba mảnh sao quanh gốc đa', thay: ['Mảnh sao lún xuống đất trăng, đất ấm dần lên.', 'Rễ non bắt đầu ngo ngoe rồi!', 'Chậu đa đặt vô giữa. Giờ chờ nó bén rễ.'], sau: { who: 'Chú Cuội', lines: ['Nó sống rồi! Nó sống rồi! Lần này tui nói thiệt đó!', 'Mà nó cần thêm một đêm sao băng nữa mới lớn hết. Chỗ trạm trăng có trò hứng sao, bạn hứng giùm tui một mớ nha.'] } },
    { k: 'tro', trang: true, id: 'sao-bang', diem: 5, at: [-720, 740.5], task: 'Hứng sao băng ở trạm trăng, được 5 điểm trở lên' },
  ] },
  { ten: 'Đêm trăng sáng nhất', mo: 'Có những chuyện cổ tích cần người viết tiếp.', xu: 150, xe: 'truc-thang', buoc: [
    { k: 'gap', trang: true, who: 'Chú Cuội', at: [-746, 798], task: 'Quay lại cây đa gặp Chú Cuội', lines: ['Bạn coi nè! Cây lớn cái vù, lá sáng trưng. Dưới đó chắc thấy trăng đẹp lắm!', 'Ba trăm năm nay tui ngồi đây kể chuyện cho đá nghe. Đá nghe giỏi lắm mà không có cười.'] },
    { k: 'chon', trang: true, who: 'Chú Cuội', at: [-746, 798], task: 'Trả lời Chú Cuội', hoi: ['Bạn nè... giờ cây khoẻ rồi, tui có nên về dưới đó không?'], chon: [['Về chơi rồi lại lên, trăng cần chú', ['Ừ ha! Đi rồi về, có ai bắt mình chọn một đâu. Vậy mà tui nghĩ hoài ba trăm năm không ra.', 'Rằm tháng tám này tui xuống làng coi múa lân, tối lại về giữ cây.']], ['Ở lại, tụi con sẽ lên thăm chú', ['Nghe ấm bụng quá. Có hẹn thì chờ bao lâu cũng vui.', 'Vậy tui ở lại giữ đèn cho cả nhà. Mà nhớ đem theo bánh chưng nha!']]] },
    { k: 'trang', len: false, task: 'Lên tên lửa về Trái Đất' },
    { k: 'bay', dem: true, muon: { xe: 'truc-thang', at: [636, 742, -2.4] }, qua: [[600, 660, 50], [500, 560, 70], [380, 400, 80], [220, 200, 70], [80, 60, 50]], task: 'Lái trực thăng rải bụi sao dọc đường về làng' },
    { k: 'gap', dem: true, who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Về đình gặp Cụ Từ', lines: ['Cháu ngó lên trời coi! Chưa bao giờ trăng sáng dữ vậy, mà có cái cây xanh xanh trên đó nữa kìa!', 'Thằng Cuội nó khoẻ hả? Hồi nhỏ ông nội của ông nội ông kể, nó thiếu nhà ông một bữa cơm đó.', 'Cả làng chờ cháu thắp đèn. Đi thắp ba ngọn đèn trời đi, rồi mình rước đèn.'] },
    { k: 'lam', dem: true, at: [[-6, 14], [2, 17], [10, 14]], label: 'Thắp đèn', model: 'den-ong-sao', task: 'Thắp ba ngọn đèn', thay: ['Ngọn thứ nhất cho người giữ biển.', 'Ngọn thứ hai cho người giữ đất.', 'Ngọn thứ ba cho người giữ trăng. Trên cao, mặt trăng chớp ba cái, như ai đó đang vẫy tay.'] },
  ] },
  // ----- PHẦN NĂM: BÓNG ĐEN TRÊN MÁI ĐIỆN -----
  { ten: 'Bóng đen trên mái điện', mo: 'Ngoài đảo Kinh Thành, đêm nào cũng có người chạy trên mái ngói.', xu: 40, buoc: [
    { k: 'gap', who: 'Cụ Từ giữ đình', at: [6, 2], task: 'Cụ Từ nhận được thư từ Kinh Thành', lines: ['Cháu ơi, có thư từ Kinh Thành Mây Vàng gửi về. Ông đọc mà nổi da gà.', 'Người ta nói đêm nào cũng có bóng đen chạy lộp cộp trên mái điện. Sáng ra thì mất khi cái ấn, khi cái đèn, mà hôm sau lại thấy nằm y chỗ cũ, sạch bong!', 'Trộm gì mà trộm xong đem trả? Cháu ra đó coi giùm ông với. Đường cầu bắt đầu từ sân bay đó.'] },
    { k: 'toi', at: [818, -626], r: 20, task: 'Tới Ngọ Môn trên đảo Kinh Thành' },
    { k: 'gap', who: 'Công chúa Ngọc Lan', at: [806, -678], task: 'Vào thành gặp Công chúa Ngọc Lan', lines: ['Bạn là người tìm ra trống đồng đó hả? May quá! Mình là Ngọc Lan, giữ kho sách trong thành.', 'Mọi người gọi mình là công chúa cho vui thôi, chớ mình quét lá nhiều hơn ai hết.', 'Bóng đen để lại dấu ở ba chỗ. Bạn coi thử giùm mình nha.'] },
    { k: 'lam', at: [[797, -712], [836, -706], [803, -754]], label: 'Xem dấu vết', task: 'Xem dấu vết quanh điện', thay: ['Một nhúm rơm khô với bùn đất sét. Trộm mà mang theo đất sét?', 'Dấu chân nhỏ, bên sâu bên cạn. Người này đi hơi khập khiễng.', 'Một viên ngói bể được dán lại, khéo tới mức nhìn kỹ mới thấy.'] },
    { k: 'gap', who: 'Công chúa Ngọc Lan', at: [806, -678], task: 'Kể lại cho Ngọc Lan', lines: ['Đất sét, ngói dán, chân khập khiễng... lạ thiệt đó.', 'Ban đêm lính gác không cho người ngoài vô điện đâu. Muốn ở lại thì bạn phải có tên trong bảng vàng.', 'Quan chủ khảo đang mở khoa thi kìa. Bạn thi đi, được ba chục điểm là có thẻ ra vào rồi.'] },
    { k: 'tro', id: 'thi-trang', diem: 30, at: [838, -690], task: 'Thi Trạng Nguyên, được 30 điểm trở lên', sau: { who: 'Quan Chủ Khảo', lines: ['Khá! Chữ chưa đẹp nhưng bụng sáng. Đây, thẻ bài ra vào thành.', 'Ta nói nhỏ nghe: đêm qua cái ấn vàng của ta cũng đi chơi. Sáng về, nó được đánh bóng loáng.'] } },
  ] },
  { ten: 'Vó ngựa trong đêm', mo: 'Bóng đen có ngựa. Vậy thì mình cũng phải có ngựa.', xu: 42, buoc: [
    { k: 'gap', who: 'Công chúa Ngọc Lan', at: [806, -678], task: 'Gặp Ngọc Lan bàn cách bắt bóng đen', lines: ['Lính gác nói bóng đen cưỡi ngựa nhanh lắm, thoắt cái là mất hút.', 'Bạn biết cưỡi ngựa chưa? Quản ngựa chỉ giao bạch mã cho người bắn cung giỏi thôi.', 'Qua chỗ quản ngựa gần cổng tập thử nha. Sáu chục điểm là ông ấy gật đầu.'] },
    { k: 'tro', id: 'ky-xa', diem: 60, at: [800, -663], task: 'Cưỡi ngựa bắn cung, được 60 điểm trở lên' },
    { k: 'gap', dem: true, who: 'Công chúa Ngọc Lan', at: [806, -678], muon: { xe: 'bach-ma', at: [800, -665, 1.57] }, task: 'Đêm xuống, quay lại gặp Ngọc Lan', lines: ['Suỵt... nghe không? Lộp cộp, lộp cộp. Ở trên nóc điện đó!', 'Bóng đen nhảy lên ngựa rồi! Bạch mã kìa, đuổi theo mau!'] },
    { k: 'duoi', dem: true, xe: 'ngua', tu: [824, -665], qua: [[859, -712], [812, -759], [765, -712], [812, -665], [812, -616], [812, -665], [859, -712], [812, -759], [765, -712]], giu: 8, task: 'Cưỡi bạch mã, bám sát bóng đen', sau: { who: 'Bóng Đen', lines: ['Hí hí... ngựa cậu khoẻ quá, tôi chịu. Nhưng mà tôi không phải ăn trộm đâu nghen!', 'Cái này rớt ra thì cậu giữ đi. Coi cho kỹ rồi hãy la làng!'] } },
    { k: 'nhat', dem: true, at: [[789, -700, 0.1]], model: 'boc-vai', task: 'Nhặt cái bọc bóng đen đánh rơi', sau: { who: 'Công chúa Ngọc Lan', lines: ['Trong bọc có gì vậy? Một cái bay thợ hồ, một cuộn dây dọi... với nửa tờ giấy vẽ mái điện.', 'Chỗ nào trên mái cũng có đánh dấu đỏ. Nửa tờ kia chắc nằm trong kho sách, mà kho đó lính gác không cho ai vô ban đêm, kể cả mình.'] } },
  ] },
  { ten: 'Nửa tờ bản vẽ', mo: 'Có những bí mật người ta cất kỹ tới mức quên luôn.', xu: 44, buoc: [
    { k: 'gap', dem: true, who: 'Công chúa Ngọc Lan', at: [800, -672], task: 'Hẹn Ngọc Lan bên cổng', lines: ['Mình vẽ lại vòng đi tuần của lính rồi nè. Bốn người, đi đều như đồng hồ.', 'Ba cái hộp đựng bản vẽ cũ nằm quanh điện. Bạn đi khom, né ánh đèn, lấy đủ rồi ra cổng gặp mình.', 'Nếu bị bắt thì... thì nói là đi lạc nha.'] },
    { k: 'len', dem: true, vao: [798, -678, 3.14], gac: [[[790, -690], [790, -738]], [[790, -754], [834, -754]], [[833, -744], [833, -712]], [[800, -705], [826, -705]]], lay: [[786, -746], [838, -750], [828, -752]], model: 'bao-vat', den: [800, -674], task: 'Lấy ba hộp bản vẽ, đừng để lính gác thấy', sau: { who: 'Công chúa Ngọc Lan', lines: ['Đủ rồi! Ghép vô coi... trời đất ơi.', 'Đây là bản vẽ mái điện của năm mươi năm trước. Dấu đỏ là chỗ rui kèo bị mọt. Có dòng chữ: "Gió lớn một trận là sập. Đã báo ba lần. Không ai nghe."', 'Ký tên: Chín Thợ Ngói. Ông này nghỉ làm lâu rồi, nghe nói ở Phố Cổ.'] } },
    { k: 'gap', who: 'Chín Thợ Ngói', at: [262, 262], task: 'Qua Phố Cổ tìm Chín Thợ Ngói', lines: ['Bóng đen hả? Ờ... ờ thì tôi đó. Chân tôi té giàn giáo hồi trẻ nên chạy hơi lộp cộp.', 'Tôi xin sửa mái điện hoài mà người ta cười, nói ông già lẩm cẩm. Thôi thì đêm đêm tôi tự leo lên vá.', 'Mấy món đồ kia dơ quá tôi chịu không nổi, tiện tay đem về đánh bóng rồi trả. Chớ ai thèm lấy!'] },
    { k: 'chon', who: 'Chín Thợ Ngói', at: [262, 262], task: 'Nói gì với ông Chín đây', hoi: ['Giờ cậu tính báo lính bắt tôi hả?'], chon: [['Con xin làm phụ hồ cho ông', ['Phụ hồ? Cậu nói thiệt hả? Năm mươi năm nay chưa ai xin phụ tôi hết.', 'Được! Mà phải lẹ, đầu gối tôi nhức từ sáng, vậy là sắp có giông lớn.']], ['Để con nói cho cả thành cùng nghe', ['Nói thì tôi nói rồi, ba lần lận. Nhưng mà cậu có tên trên bảng vàng, chắc người ta nghe hơn.', 'Lẹ nha cậu. Đầu gối tôi nhức từ sáng, vậy là sắp có giông lớn.']]] },
  ] },
  { ten: 'Trước cơn giông', mo: 'Đầu gối ông Chín chưa bao giờ báo sai.', xu: 46, buoc: [
    { k: 'gap', who: 'Chín Thợ Ngói', at: [262, 262], troi: 'may', task: 'Gặp ông Chín, chuẩn bị ngói', lines: ['Ngói lưu ly phải lấy ở lò Phố Cổ, chỗ khác nung không ra màu vàng đó đâu.', 'Cậu khiêng giùm tôi bốn chồng ngói lên xe. Nhẹ tay nghen, bể một viên là tôi khóc một bữa.'] },
    { k: 'nhat', troi: 'may', at: [[255, 270, 0.4], [292, 292, 0.4], [238, 300, 0.4], [270, 262, 0.4]], model: 'chong-ngoi', task: 'Gom bốn chồng ngói quanh Phố Cổ' },
    { k: 'cho', troi: 'giong', who: 'Chín Thợ Ngói', at: [286, 249.5], den: [812, -628], giay: 230, muon: { xe: 'xe-tai', at: [292, 250, 1.57] }, task: 'Chở ông Chín và ngói ra Kinh Thành trước khi giông tới', noi: ['Chạy đều tay thôi, ngói kỵ nhất là ổ gà.', 'Hồi trẻ tôi lợp cái mái đó với ba tôi. Ông dặn: mái nhà che người ta, nên mình phải lo cho cái mái.', 'Gió lên rồi đó. Cậu nghe tiếng sấm không?', 'Người ta hay ngó cột rồng, ngó ngai vàng. Ít ai ngó lên coi cái gì đang che mưa cho mình.', 'Thấy mái vàng rồi kìa! Còn kịp, còn kịp!'] },
    { k: 'lam', troi: 'giong', at: [[797, -716], [827, -716], [797, -744], [827, -744]], label: 'Chống cột', model: 'cot-chong', task: 'Chống bốn góc điện trước khi gió lớn', thay: ['Góc thứ nhất đã vững. Trên mái có tiếng răng rắc.', 'Góc thứ hai xong! Lính gác chạy tới, không phải để bắt mà để khiêng gỗ giùm.', 'Góc thứ ba! Quan chủ khảo xắn tay áo, đưa ngói lên từng viên.', 'Góc cuối cùng! Gió rít một hơi dài... và mái điện vẫn đứng yên.'], sau: { who: 'Công chúa Ngọc Lan', lines: ['Đứng vững rồi! Nếu trễ một đêm nữa thì...', 'Ông Chín ơi, ông cứu cả toà điện đó! Vậy mà năm mươi năm nay không ai chịu nghe.'] } },
  ] },
  { ten: 'Người lo cái mái', mo: 'Sau cơn giông, trời xanh như chưa từng có chuyện gì.', xu: 160, xe: 'bach-ma', buoc: [
    { k: 'gap', who: 'Quan Chủ Khảo', at: [838, -690], task: 'Gặp Quan Chủ Khảo', lines: ['Ta coi lại sổ cũ rồi. Ba lá đơn của ông Chín nằm dưới đáy tủ, còn nguyên niêm phong. Không ai mở ra đọc.', 'Lỗi đó là của chúng ta. Hôm nay ta muốn tự miệng xin lỗi ông ấy trước sân chầu.', 'Cậu đi mời khách giùm ta nha: chụp một tấm Điện Mây Vàng thiệt đẹp gửi về làng, để ai cũng biết mà tới.'] },
    { k: 'chup', anh: 'dien-vang', task: 'Bấm C, chụp Điện Mây Vàng' },
    { k: 'dua', race: 'ngua', hang: 3, task: 'Đua ngựa mừng mái mới, về hạng ba trở lên' },
    { k: 'gap', who: 'Chín Thợ Ngói', at: [812, -704], task: 'Gặp ông Chín giữa sân chầu', lines: ['Trời ơi, sao đông dữ vậy? Tôi quen đứng trên mái ngó xuống, giờ người ta đứng dưới ngó lên tôi, run quá.', 'Có mấy đứa nhỏ xin theo học nghề. Ba đứa lận! Tôi tưởng tay nghề này chết theo tôi rồi chớ.', 'Cậu gõ giùm tôi hồi trống. Mái mới thì phải có tiếng trống cho nó quen nhà.'] },
    { k: 'lam', at: [[812, -699]], label: 'Đánh trống', model: 'trong-dong', task: 'Đánh hồi trống mừng mái mới', thay: ['TÙNG! TÙNG! TÙNG! Tiếng trống dội vào mái ngói vàng rồi bay khắp thành. Không viên ngói nào rung.'], sau: { who: 'Công chúa Ngọc Lan', lines: ['Bạch mã giờ là của bạn đó, nó chịu bạn rồi. Lúc nào nhớ thì bấm G mà gọi.', 'Còn đêm đêm nếu nghe lộp cộp trên mái thì đừng sợ nha. Ông Chín dẫn học trò đi thực tập đó!'] } },
  ] },
  // ----- PHẦN SÁU: TẤM VÉ VỊT VÀNG -----
  { ten: 'Cô Lan mất ngủ', mo: 'Đêm nào hiện vật cũng sổng ra. Sáng nào cũng có một cọng lông vàng.', xu: 42, buoc: [
    { k: 'gap', who: 'Cô Lan thuyết minh', at: [386, 104], task: 'Gặp Cô Lan trước Nhà Truyền Thống', lines: ['Trời ơi, gặp con cô mừng quá! Ba đêm nay cô chưa chợp mắt được phút nào.', 'Cứ tối là hiện vật trong nhà nhảy xuống bệ, chạy rần rần ngoài sân. Sáng ra thì đứng lại y chỗ cũ, mặt tỉnh bơ.', 'Mà lạ nhất là sáng nào cô cũng nhặt được một cọng lông vịt. Vàng chói luôn.', 'Tối nay con ở lại phụ cô một bữa nha. Bắt giùm cô sáu món thôi, chạm nhẹ kẻo vỡ.'] },
    { k: 'tro', dem: true, id: 'hien-vat', diem: 60, at: [390, 101], task: 'Vào nhà gặp Cô Lan, bắt từ sáu hiện vật trở lên', sau: { who: 'Cô Lan thuyết minh', lines: ['Con lẹ tay quá! Ủa... có đứa nào vừa chạy vụt ra cửa kìa. Cái dáng lạch bạch, lạch bạch...', 'Nó làm rớt đồ! Con ra sân coi thử.'] } },
    { k: 'nhat', dem: true, at: [[378, 106, 0.2], [372, 104, 0.2], [382, 112, 0.2], [395, 103, 0.2]], model: 'long-vit', task: 'Nhặt lông vịt vàng quanh sân', sau: { who: 'Cô Lan thuyết minh', lines: ['Bốn cọng lông, còn kẹp theo một tấm vé cũ. Để cô đeo kính vô coi.', '"Công Viên Vịt Vàng. Vé trẻ em. Vui một ngày, nhớ cả đời." Trời đất, chỗ này đóng cửa ba chục năm rồi mà!'] } },
    { k: 'chon', who: 'Cô Lan thuyết minh', at: [386, 104], task: 'Bàn với Cô Lan', hoi: ['Con vịt đó đâu có lấy món nào. Nó chỉ rủ hiện vật ra sân chơi. Con nghĩ nó muốn gì?'], chon: [['Chắc nó buồn, kiếm bạn chơi', ['Cô cũng nghĩ vậy. Vô viện trưng bày mà rủ trống đồng chơi rượt bắt thì phải buồn dữ lắm.', 'Công viên cũ hồi đó nằm ngoài Bãi Biển Nắng. Bác Bảy Bảo Vệ từng gác cổng ở đó, con ra hỏi bác coi.']], ['Con phải hỏi thẳng nó mới biết', ['Đúng, muốn biết thì phải hỏi. Đoán bụng người ta dễ trật lắm, bụng vịt chắc cũng vậy.', 'Công viên cũ hồi đó nằm ngoài Bãi Biển Nắng. Bác Bảy Bảo Vệ từng gác cổng ở đó, con ra hỏi bác coi.']]] },
  ] },
  { ten: 'Vui một ngày, nhớ cả đời', mo: 'Dưới lớp cát của khu vui chơi mới, có một công viên cũ.', xu: 44, buoc: [
    { k: 'gap', who: 'Bác Bảy Bảo Vệ', at: [-292, 308], task: 'Ra khu vui chơi Sóng Xanh gặp Bác Bảy', lines: ['Tấm vé này... chính tay bác bấm lỗ nè! Bấm hình cái chân vịt, cháu thấy không?', 'Hồi đó công viên nhỏ xíu à. Có cái hồ, mười chiếc thuyền vịt, với một thằng nhỏ mặc bộ đồ vịt đứng chào khách.', 'Bão lớn quét qua, hồ vỡ, công viên đóng cửa. Người ta xây khu mới lên trên. Thằng nhỏ thì bác không gặp lại nữa.', 'Bảng hiệu cũ chắc còn vùi quanh đây. Cháu đào thử ba chỗ này coi.'] },
    { k: 'lam', at: [[-298, 326], [-286, 318], [-280, 296]], label: 'Đào cát', model: 'dong-cat', task: 'Đào ba chỗ cát quanh bãi', thay: ['Một chữ V bằng gỗ, sơn vàng tróc gần hết.', 'Chữ Ị đây rồi! Dấu nặng còn dính một con ốc.', 'Chữ T, với một tấm hình: thằng nhỏ mặc đồ vịt đứng giữa cả trăm đứa trẻ, cười tít mắt.'] },
    { k: 'bat', con: 'vit', at: [[-284, 304], [-300, 290], [-310, 284], [-306, 320]], task: 'Mấy con vịt con tha tấm hình chạy mất, bắt lại', sau: { who: 'Bác Bảy Bảo Vệ', lines: ['Coi kìa, sau lưng tấm hình có chữ: "Cồ, năm mười tuổi".', 'Cồ... Khoan, cái tên băng Vịt Vàng hay réo ngoài chợ, không phải là Đại Ca Vịt Cồ sao?', 'Tụi nó đang đóng ở mỏm cát phía đông kìa. Cháu cầm theo súng nước, chớ tụi nó chưa nói đã tạt.'] } },
  ] },
  { ten: 'Đại ca ướt lông', mo: 'Muốn nói chuyện với vịt, trước hết phải ướt.', xu: 48, buoc: [
    { k: 'gap', who: 'Cồ', at: [-250, 290], task: 'Gặp người đội nón vàng trên bãi cát', lines: ['Ê, đứng lại! Ai cho cậu cầm tấm hình đó?', 'Chuyện cũ rồi. Đại Ca Vịt Cồ này không có tuổi thơ, chỉ có phao với súng nước thôi, nghe chưa!', 'Muốn hỏi gì thì qua mỏm cát, thắng anh em tôi rồi hãy hỏi. Quạc!'] },
    { k: 'vit', goc: 'bien', task: 'Đấu súng nước với băng Vịt Vàng ở Mỏm Cát', sau: { who: 'Cồ', lines: ['Thôi thôi... ướt hết cái áo vest đi mượn rồi. Cậu thắng.', 'Ngồi xuống đây. Đứng hoài mỏi chân vịt quá.'] } },
    { k: 'chon', who: 'Cồ', at: [-250, 290], task: 'Nghe Cồ kể', hoi: ['Tấm hình đó chụp ngày cuối cùng công viên mở cửa. Hôm sau thì bão. Tôi mặc bộ đồ vịt ra đứng chờ suốt một tuần, không ai tới nữa.', 'Tôi chiếm mấy góc phố là để có chỗ cho tụi nhỏ chơi. Mà chiếm rồi thì tụi nhỏ lại sợ, chạy hết. Ngộ không?'], chon: [['Muốn người ta tới thì phải mở cửa', ['Mở cửa hả... Tôi lo giành chỗ mà quên mất chuyện mời khách.', 'Vậy mình làm lại công viên đi! Một cái nhỏ thôi. Đất ngoài bãi là của Bà Lụa đại gia, bà ấy khó tính có tiếng đó nghen.']], ['Tôi muốn mua một vé', ['Mua... mua vé hả? Ba chục năm rồi mới có người hỏi mua vé.', 'Được! Vậy mình làm lại công viên! Đất ngoài bãi là của Bà Lụa đại gia, bà ấy khó tính có tiếng đó nghen.']]] },
  ] },
  { ten: 'Kèo của Bà Lụa', mo: 'Bà Lụa không cho không ai cái gì, nhưng bà rất mê bóng đá.', xu: 50, buoc: [
    { k: 'gap', who: 'Bà Lụa đại gia', at: [500, 22], task: 'Gặp Bà Lụa ở Sân Bóng Xe Tia Chớp', lines: ['Miếng đất ngoài bãi hả? Tôi để không chớ có làm gì đâu.', 'Nhưng cho không thì người ta không quý. Ra sân đi, đá cho tôi coi một trận bóng xe đàng hoàng.', 'Tôi không cần thắng. Tôi cần thấy cậu chạy hết sức. Hai chục điểm là tôi ký giấy.'] },
    { k: 'tro', id: 'bong-xe', diem: 20, at: [507, 16], task: 'Đá một trận bóng xe, được 20 điểm trở lên', sau: { who: 'Bà Lụa đại gia', lines: ['Đá dở mà lì, tôi chịu! Đây, giấy cho mượn đất, giá thuê mỗi năm một vé trẻ em.', 'Hồi nhỏ tôi cũng từng đi thuyền vịt ở đó. Đừng có nói ai nghe.'] } },
    { k: 'gap', who: 'Dì Tư', at: [-498, -146], task: 'Xuống Nông trại Dì Tư xin vật liệu', lines: ['Làm công viên cho con nít hả? Dì cho hết! Tre, ván, sơn, thứ gì cũng có.', 'Mà đồ dì để lung tung quanh trại, con tự gom giùm. Có mấy bó nằm sát chuồng, nhớ né con trâu.'] },
    { k: 'nhat', at: [[-492, -140, 0.3], [-506, -150, 0.3], [-512, -140, 0.3], [-488, -152, 0.3], [-500, -158, 0.3]], model: 'boc-vai', task: 'Gom năm bó vật liệu quanh trại' },
    { k: 'cho', who: 'Dì Tư', at: [-486, -160], den: [-290, 290], muon: { xe: 'xe-lam', at: [-482, -164, 1.57] }, task: 'Chở Dì Tư và vật liệu ra Bãi Biển Nắng', noi: ['Hồi đó dì chở rau ra bán ngay cổng công viên. Thằng nhỏ mặc đồ vịt ngày nào cũng mua một trái bắp, chia cho cả đám.', 'Bữa công viên đóng, dì để dành cho nó trái bắp mà nó không ra lấy.', 'Nay dì đem theo nguyên thúng nè. Trễ ba chục năm, chắc bắp vẫn ngọt.'] },
  ] },
  { ten: 'Vịt Vàng mở cửa', mo: 'Vui một ngày, nhớ cả đời. Lần này xin mời tất cả.', xu: 170, xe: 'thuyen-vit', buoc: [
    { k: 'gap', who: 'Cồ', at: [-292, 308], task: 'Gặp Cồ ở công viên mới', lines: ['Cậu coi nè, anh em vịt thức trắng đêm đóng xong cái cổng. Hơi méo, mà méo mới giống hồi xưa.', 'Dì Tư đưa tôi trái bắp. Tôi... tôi bị cát bay vô mắt thôi, không có gì hết.', 'Còn mười cái phao vịt trôi ngoài vịnh. Cậu lấy chiếc thuyền vịt đầu tiên ra vớt về giùm tôi năm cái nha.'] },
    { k: 'nhat', at: [[-200, 330, 0.2], [-190, 300, 0.2], [-160, 335, 0.2], [-175, 350, 0.2], [-205, 360, 0.2]], model: 'phao-vit', muon: { xe: 'thuyen-vit', at: [-208, 330, 1.57] }, task: 'Đạp thuyền vịt vớt năm cái phao' },
    { k: 'thu-tu', dem: true, at: [[-298, 326], [-286, 318], [-280, 296]], ten: ['chữ T', 'chữ V', 'chữ Ị'], dung: [1, 2, 0], model: 'den-ong-sao', task: 'Bật đèn bảng hiệu theo đúng thứ tự: V, Ị, T' },
    { k: 'gap', dem: true, who: 'Cô Lan thuyết minh', at: [-284, 304], task: 'Cô Lan tới dự khai trương', lines: ['Đông quá trời! Cô đem theo mấy hiện vật đi chơi luôn, có giấy phép đàng hoàng nha.', 'Từ nay tối nào chúng muốn chạy nhảy thì cô dắt ra đây. Hiện vật cũng cần một chỗ để vui chớ.'] },
    { k: 'gap', dem: true, who: 'Cồ', at: [-292, 308], task: 'Nhận tấm vé của Cồ', lines: ['Tấm vé số một, tôi bấm lỗ hình chân vịt rồi đó. Của cậu.', 'Hồi nhỏ tôi mặc bộ đồ vịt cho người ta vui. Lớn lên tôi mặc nó cho người ta sợ. Hoá ra bộ đồ y chang, chỉ có mình khác.', 'Chiếc thuyền vịt trắng cũng là của cậu. Lúc nào buồn thì bấm G, đạp một vòng ngắm biển. Vui một ngày, nhớ cả đời!'] },
  ] },
  // ----- PHẦN BẢY: NGƯỜI KHÁCH TỪ SAO HÔM -----
  { ten: 'Cái mâm rớt xuống ruộng', mo: 'Nửa đêm, có thứ gì sáng rực rơi xuống đồng nhà Dì Tư.', xu: 46, buoc: [
    { k: 'gap', dem: true, who: 'Dì Tư', at: [-498, -146], task: 'Gặp Dì Tư ở nông trại', lines: ['Con ơi, dì đang ngủ thì nghe cái ẦM! Dậy coi thì thấy một cái mâm bự bằng nhà bếp rớt giữa đồng.', 'Mà mâm gì có đèn xanh đèn đỏ. Trâu của dì sợ quá chạy tứ tán hết trơn.', 'Dì không dám lại gần. Con ra đó coi giùm, gom mấy mảnh vỡ lại kẻo trâu đạp trúng.'] },
    { k: 'nhat', dem: true, at: [[-446, -66, 0.3], [-436, -72, 0.3], [-448, -52, 0.3], [-434, -40, 0.3], [-418, -66, 0.3]], model: 'manh-dia-bay', task: 'Gom năm mảnh vỡ ngoài đồng', sau: { who: 'Bạn', lines: ['Mảnh này ấm ấm, gõ vô nghe như gõ nồi. Khoan... sau cái cột kia có ai đang thút thít.'] } },
    { k: 'chon', dem: true, who: 'Tí Sao', at: [-438, -62], task: 'Lại gần người bạn nhỏ da xanh', hoi: ['Hức... đừng bắt em! Em tên Tí Sao, nhà ở sao Hôm. Em chỉ ghé coi đèn lồng một chút thôi mà.', 'Đĩa bay hết sạch hạt sao, tắt máy cái rụp. Giờ em không về được. Mẹ em chắc đang rầy em dữ lắm.'], chon: [['Đói bụng chưa? Ăn miếng xôi đã', ['Xôi... đỏ đỏ, dẻo dẻo... Ngon quá trời quá đất! Trên em chỉ có bụi sao vị bạc hà thôi.', 'Bốn hạt sao văng ra lúc em rớt. Máy dò báo hạt thứ nhất nằm trong một căn nhà có bàn xanh, bi tròn, ở Phố Thị.']], ['Để anh chị sửa giùm cho', ['Thiệt hả? Người Trái Đất tốt dữ vậy mà mẹ em cứ dặn đừng nói chuyện với người lạ.', 'Bốn hạt sao văng ra lúc em rớt. Máy dò báo hạt thứ nhất nằm trong một căn nhà có bàn xanh, bi tròn, ở Phố Thị.']]] },
  ] },
  { ten: 'Viên bi số tám biết phát sáng', mo: 'Có một viên bi trong quán Cô Ba đêm nào cũng tự lăn.', xu: 48, buoc: [
    { k: 'gap', who: 'Cô Ba', at: [287, -64], task: 'Tới Quán Bida Cô Ba', lines: ['Đúng đó, hai bữa nay viên số tám nhà tôi sáng như đèn ngủ. Khách khen đẹp, tôi thì mất ngủ.', 'Muốn lấy thì được, mà quán này có lệ: ai vô cũng phải chơi một ván với tôi. Thắng thua gì cũng được, miễn cho bi vô lỗ đàng hoàng.', 'Lấy cây cơ đi. Nhường trước một cơ đó.'] },
    { k: 'tro', id: 'bida', diem: 12, at: [280, -66.4], task: 'Đánh một ván bida, cho ít nhất ba bi vào lỗ', sau: { who: 'Cô Ba', lines: ['Đánh vậy là có tay rồi đó! Đây, viên số tám của cậu... Ủa? Đâu rồi?', 'Thằng Tư Lém mới ngồi góc kia nè! Nó thó viên bi rồi phóng xe chạy ra ngã tư rồi!'] } },
    { k: 'duoi', xe: 'xe-tay-ga', tu: [405, 0], qua: [[405, -50], [355, -50], [355, 50], [255, 50], [255, -50], [345, -210], [272, -262], [120, -285]], giu: 5, muon: { xe: 'xe-the-thao', at: [396, 2, 1.57] }, task: 'Bám sát chiếc tay ga của Tư Lém', sau: { who: 'Tư Lém', lines: ['Thôi thôi, em trả! Em tưởng bi quý, tính đem về treo làm đèn cho con em học bài.', 'Con bé sợ bóng tối, mà nhà em hết tiền mua đèn...'] } },
    { k: 'gap', who: 'Cô Ba', at: [287, -64], task: 'Mang viên bi về quán', lines: ['Nó nói vậy hả? Trời đất, sao không nói với tôi một tiếng.', 'Cái đèn bàn bida cũ còn sáng choang, để tôi đem qua cho con bé. Còn hạt sao này cậu cầm đi, bạn nhỏ kia cần hơn.'] },
  ] },
  { ten: 'Hạt sao trong lỗ gôn', mo: 'Cơ trưởng Cánh Cò đánh quả nào cũng bị bóng bật ngược ra.', xu: 50, buoc: [
    { k: 'gap', who: 'Cơ trưởng Cánh Cò', at: [349, -298], task: 'Gặp Cơ trưởng ở Sân Gôn Cánh Cò', lines: ['Cậu tới coi giùm tôi cái này. Từ bữa có sao rớt, bóng của tôi cứ tới miệng lỗ là bật ra, y như có ai thổi.', 'Tôi bay ba chục năm chưa thấy gió nào kỳ vậy. Tôi nghi có vật gì nằm dưới lỗ.', 'Cậu đi thử một vòng coi, tôi đứng đây ghi điểm.'] },
    { k: 'tro', id: 'gon', diem: 20, at: [356, -297], task: 'Đi hết sáu lỗ gôn, được 20 điểm trở lên', sau: { who: 'Cơ trưởng Cánh Cò', lines: ['Đó đó! Thấy chưa, nó mới loé lên ở mé đồi kìa! Chạy ra coi lẹ!'] } },
    { k: 'lam', at: [[372, -306], [384, -298], [366, -312]], label: 'Vạch cỏ tìm', task: 'Tìm hạt sao quanh sân gôn', thay: ['Một trái bóng cũ khắc chữ "Cánh Cò, 1996". Cơ trưởng tìm nó lâu lắm rồi.', 'Tổ dế. Dế gáy một tiếng rồi im, kiểu như bị làm phiền.', 'Đây rồi! Hạt sao thứ hai, còn dính mấy cọng cỏ.'] },
    { k: 'do', who: 'Cơ trưởng Cánh Cò', at: [349, -298], task: 'Báo cho Cơ trưởng', hoi: ['Trái bóng năm 96! Tôi tưởng mất rồi chớ. Cảm ơn cậu nhiều.', 'Mà để tôi đố, coi cậu có hợp làm phi công không: bay đêm mà lạc đường thì nhìn cái gì trên trời để biết hướng bắc?'], chon: ['Mặt Trăng', 'Sao Bắc Cực', 'Đám mây to nhất'], dung: 1, sai: 'Cái đó đi lòng vòng suốt đêm, nhìn theo là lạc luôn đó cậu.', sau: { who: 'Cơ trưởng Cánh Cò', lines: ['Chính xác! Sao Bắc Cực đứng yên một chỗ, ai lạc cũng tìm được đường về.', 'Hạt thứ ba tôi thấy rồi. Bay ngang Phố Cổ, trên chòm mây cao nhất có cái gì nhấp nháy. Máy bay không đậu được, cậu phải leo thôi.'] } },
  ] },
  { ten: 'Hái sao trên chòm mây', mo: 'Đường ngắn nhất lên trời là một hàng lá sen.', xu: 54, buoc: [
    { k: 'gap', who: 'Ông Tám Đồ Cổ', at: [200, 326], task: 'Gặp Ông Tám ở chân Đường Lên Mây', lines: ['Hồi nhỏ tôi nghe kể có hàng lá sen mọc lên tới mây. Già rồi mới được thấy, mà đầu gối không cho leo nữa.', 'Cháu lên tới Tầng Ba là ngó thấy hạt sao liền. Té thì cứ leo lại, mây không giận ai bao giờ.', 'Có gặp Tề Thiên thì hỏi giùm tôi mượn cái ấm trà năm đó trả chưa.'] },
    { k: 'tro', id: 'duong-may', diem: 45, at: [195, 331], task: 'Leo Đường Lên Mây tới tầng ba trở lên', sau: { who: 'Bạn', lines: ['Với tay tới rồi! Hạt sao thứ ba, mát lạnh như que kem.', 'Đứng trên này thấy có cái gì sáng dưới biển, ngay ngoài Bãi Biển Nắng...'] } },
    { k: 'nhat', at: [[-196, 330, 0.2], [-180, 312, 0.2], [-160, 335, 0.2], [-186, 352, 0.2]], model: 'hat-sao', muon: { xe: 'thuyen-vit', at: [-208, 330, 1.57] }, task: 'Đạp thuyền vịt vớt những mảnh của hạt sao thứ tư', sau: { who: 'Cồ', lines: ['Quạc! Tưởng ai chiếm vịnh của anh em tôi, hoá ra là cậu.', 'Bốn mảnh ráp lại là một ngôi sao nguyên vẹn. Hồi xưa công viên cũng treo một cái y vậy trên cổng đó.'] } },
  ] },
  { ten: 'Đường về nhà', mo: 'Có người đi xa để thấy trời rộng, rồi mới biết nhà mình ấm.', xu: 190, xe: 'dia-bay', buoc: [
    { k: 'gap', who: 'Tí Sao', at: [-438, -62], task: 'Đem bốn hạt sao về cho Tí Sao', lines: ['Đủ bốn hạt luôn! Máy kêu e e rồi nè, nghe chưa?', 'Nhưng mà trâu với voi con của Dì Tư vẫn còn lạc ngoài đồng, tại em rớt xuống làm tụi nó sợ. Em không về trước được đâu.', 'Anh chị lái đi, em chỉ cho. Bấm E là có tia hút, nhấc trâu nhẹ hều à!'] },
    { k: 'tro', id: 'tia-hut', diem: 40, at: [-430, -50], task: 'Lái đĩa bay đưa thú về chuồng, được 40 điểm trở lên', sau: { who: 'Dì Tư', lines: ['Trâu biết bay! Dì bảy chục tuổi rồi mà chưa thấy cảnh nào vui vậy.', 'Con xanh xanh kia, lại đây dì cho nải chuối. Ốm nhom vậy sao bay xa cho nổi.'] } },
    { k: 'thu-tu', dem: true, at: [[-424, -72], [-444, -76], [-456, -58], [-440, -42]], ten: ['cột đèn Hôm', 'cột đèn Bắc Cực', 'cột đèn Mai', 'cột đèn Ngân Hà'], dung: [0, 3, 1, 2], model: 'den-ong-sao', task: 'Bật đèn gọi mẹ Tí Sao: Hôm, Ngân Hà, Bắc Cực, Mai', sau: { who: 'Tí Sao', lines: ['Mẹ trả lời rồi! Mẹ nói... mẹ nói cho em ở chơi tới hết Tết, miễn là mỗi tối phải nháy đèn một lần cho mẹ yên tâm.', 'Vậy mình bay lên cao nháy đèn cho mẹ thấy đi!'] } },
    { k: 'bay', dem: true, muon: { xe: 'dia-bay', at: [-430, -56, 1.57] }, qua: [[-380, -100, 30], [-300, -150, 60], [-210, -90, 90], [-120, 20, 110], [-40, 60, 70]], task: 'Lái đĩa bay qua các vòng sáng, nháy đèn chào sao Hôm', sau: { who: 'Tí Sao', lines: ['Nhìn kìa! Sao Hôm nháy lại hai cái. Mẹ em đó!'] } },
    { k: 'gap', dem: true, who: 'Tí Sao', at: [1, 9], task: 'Đáp xuống sân đình gặp Tí Sao', lines: ['Hồi rớt xuống em sợ lắm. Giờ em biết rồi, ở đâu có người mời mình ăn xôi thì ở đó không có gì phải sợ.', 'Chiếc đĩa bay này em cho anh chị mượn hoài luôn. Bấm G là nó tới, bấm E là hút được cả xe lam!', 'Hút xong nhớ thả nhẹ tay nha. Mẹ em dặn vậy đó.'] },
  ] },
  // ----- PHẦN TÁM: TIẾNG RAO TRỞ VỀ -----
  { ten: 'Hội chợ im re', mo: 'Đèn vẫn sáng, lồng cầu vẫn quay, chỉ thiếu mỗi tiếng rao.', xu: 48, buoc: [
    { k: 'gap', dem: true, who: 'Má Bảy Lô Tô', at: [388, 146], task: 'Tới Hội Chợ Đêm ở Phố Thị', lines: ['Con tới coi lô tô hả? Ngồi đó đi, mà đừng kỳ vọng nghen con.', 'Kim Sa nhà má mất tiếng ba bữa nay rồi. Nó rao hay nhất đoàn, con nít nghe nó kêu số mà thuộc bảng cửu chương luôn đó.', 'Bữa nay má kêu thế. Má rao dở òm, con ráng ngồi một ván cho má đỡ quê.'] },
    { k: 'tro', id: 'lo-to', diem: 12, at: [382, 167], task: 'Chơi một ván lô tô, dò trúng ít nhất hai số một hàng', sau: { who: 'Má Bảy Lô Tô', lines: ['Con chơi vui dữ! Vậy mà nhìn quanh coi, có mấy ai đâu.', 'Má thấy kỳ lắm. Kim Sa đâu có bệnh gì. Con ra sau sân khấu ngó giùm má một vòng.'] } },
    { k: 'lam', dem: true, at: [[375, 181], [382, 182], [389, 181]], label: 'Tìm quanh', task: 'Tìm manh mối sau sân khấu lô tô', thay: ['Một ly chanh đào mật ong còn đầy. Có người lo cho Kim Sa lắm.', 'Cuốn sổ rao của đoàn đâu mất, chỉ còn cái hộp trống và một cọng dây thun.', 'Một tấm danh thiếp mạ vàng: "PHÁT LOA. Rao thay người, không cần uống nước."'] },
    { k: 'gap', dem: true, who: 'Kim Sa', at: [376, 146], task: 'Hỏi chuyện Kim Sa', lines: ['(Kim Sa viết lên bảng) Em không đau họng. Em chỉ... há miệng ra là không nghe tiếng nào hết.', '(Kim Sa viết tiếp) Ông Phát Loa mượn cuốn sổ rao của bà ngoại em, nói để chụp hình. Ổng trả lời em là: "Thời nay ai còn nghe người rao nữa em ơi."', '(Kim Sa gạch chân hai lần) Từ bữa đó em nín luôn.'] },
  ] },
  { ten: 'Cái loa biết nói dóc', mo: 'Rao thay người, không cần uống nước.', xu: 50, buoc: [
    { k: 'gap', who: 'Tèo Giao Hàng', at: [398, -12], task: 'Hỏi Tèo về Phát Loa', lines: ['Phát Loa hả? Biết chớ! Em giao cho ổng cả trăm cục pin tuần này.', 'Kìa, xe tải của ổng sắp chạy kìa! Lấy chiếc xe con bên kia theo coi, đừng sát quá ổng nghi.'] },
    { k: 'theo', xe: 'xe-tai', tu: [405, 0], den: [286, -262], muon: { xe: 'xe-con', at: [396, 2, 1.57] }, task: 'Bám theo xe tải của Phát Loa', sau: { who: 'Bạn', lines: ['Hắn dừng gần Sân Bay. Trên thùng xe toàn loa là loa.'] } },
    { k: 'chon', who: 'Phát Loa', at: [292, -256], task: 'Nói chuyện với Phát Loa', hoi: ['Chào quý khách! Loa Thông Minh Phát Loa đây! Kêu số một ngày hai mươi bốn tiếng, không mệt, không đòi tăng lương!', 'Cuốn sổ hả? Tôi đọc vô máy hết trơn rồi. Khổ cái... máy đọc y chang mà không ai cười. Tôi cũng không hiểu nó thiếu cái gì.'], chon: [['Thiếu người. Trả sổ lại đi anh', ['Thiếu người... Nói vậy thì tôi bán loa cho ai?', 'Thôi được, cậu nói tôi mới dám kể: cuốn sổ tôi làm rớt rồi. Bữa chở loa đi thử tiếng vọng trong Hang Sơn Rồng đó.']], ['Để tôi nghe thử cái máy coi', ['Nghe nè: "CON. MẤY. SỐ. NĂM. MƯƠI. TÁM." ... Thấy chưa, đúng chính tả mà nghe buồn ngủ ghê.', 'Thiệt tình thì cuốn sổ tôi làm rớt rồi. Bữa chở loa đi thử tiếng vọng trong Hang Sơn Rồng đó.']]] },
    { k: 'do', who: 'Phát Loa', at: [292, -256], task: 'Hỏi cho ra chỗ rớt cuốn sổ', hoi: ['Tôi nhớ mang máng thôi: chỗ đó tối, có năm thanh đá gõ vô kêu như chuông.', 'Mà cậu biết trong hang la lên một tiếng, sao nó nhại lại không?'], chon: ['Có con rồng nhại giọng', 'Tiếng đụng vách đá rồi dội về', 'Tại hang có bắt loa sẵn'], dung: 1, sai: 'Nghe cũng vui, mà tôi bán loa mười năm, tôi biết không phải vậy.', sau: { who: 'Phát Loa', lines: ['Phải rồi, là tiếng vọng. Đi tìm Bác Hai Đuốc ở miệng hang đi, bác giữ chìa khoá xe goòng.', 'Mà cho tôi gởi lời xin lỗi con bé Kim Sa nghen. Hôm đó tôi nói câu nghe ác quá.'] } },
  ] },
  { ten: 'Tiếng vọng Sơn Rồng', mo: 'Muốn tìm lại giọng mình, tới chỗ biết trả lời.', xu: 54, buoc: [
    { k: 'gap', who: 'Bác Hai Đuốc', at: [-268, -243], task: 'Tới miệng Hang Sơn Rồng', lines: ['Cuốn sổ bìa đỏ hả? Có! Bữa hổm nó nằm trên đường ray, gió hút cái vèo xuống tuốt dưới sâu.', 'Lên xe goòng chạy một vòng là thấy. Nhớ cúi đầu chỗ thạch nhũ, bác chạy ba chục năm rồi mà trán còn u một cục nè.'] },
    { k: 'tro', id: 'xe-goong', diem: 150, at: [-275, -245], task: 'Vào hang, chạy xe goòng được 150 điểm trở lên', sau: { who: 'Bạn', lines: ['Kia rồi! Cuốn sổ bìa đỏ mắc trên một mỏm đá, sát bên dàn đàn đá.', 'Trang cuối có dòng chữ run run: "Con rao nhỏ cũng được, miễn là con rao." Bà ngoại của Kim Sa viết.'] } },
    { k: 'tro', id: 'dan-da', diem: 24, at: [-275, -245], task: 'Gõ đàn đá trong hang, đúng bốn nốt trở lên', sau: { who: 'Bác Hai Đuốc', lines: ['Nghe không? Con gõ một tiếng, hang trả lại ba tiếng. Trong này không ai nói một mình bao giờ.', 'Chở con bé mất tiếng tới đây coi. Biết đâu nó cần một chỗ biết trả lời.'] } },
    { k: 'cho', who: 'Kim Sa', at: [376, 146], den: [-262, -238], muon: { xe: 'xe-jeep', at: [382, 135, 1.57] }, task: 'Chở Kim Sa tới Hang Sơn Rồng', noi: ['(Kim Sa ôm cuốn sổ, lật từng trang, không nói gì.)', '(Kim Sa viết) Bà ngoại rao từ hồi chưa có điện. Bà nói rao là để người ta biết có người ở đây.', '(Kim Sa viết) Lỡ em rao mà không ai trả lời thì sao?', '(Kim Sa nhìn ra cửa sổ, môi mấp máy theo nhịp bánh xe.)'], sau: { who: 'Kim Sa', lines: ['...Con mấy...', '(Hang đáp: con mấy, con mấy, con mấy...)', 'Nó trả lời em kìa! CON MẤY GÌ ĐÂY! Ha ha, nghe chưa? Tiếng của em đó!'] } },
  ] },
  { ten: 'Hái lộc trên cột cao', mo: 'Muốn rước lộc về, phải có người dám leo cột.', xu: 56, buoc: [
    { k: 'gap', who: 'Ông Địa Tám Bụng', at: [391, 143], task: 'Gặp Ông Địa ở hội chợ', lines: ['Kim Sa có giọng lại rồi, giờ thiếu có mỗi khách thôi! Tối mai mở hội lớn, mà lệ xưa là phải hái được lộc trên cột cuối thì hội mới đông.', 'Con lân của tôi khoẻ lắm, mà người múa đầu lân bữa nay đau lưng. Cậu vô thế nghen!', 'Té thì có tôi đỡ. Bụng tôi êm lắm.'] },
    { k: 'tro', id: 'mai-hoa', diem: 30, at: [388, 147], task: 'Múa lân Mai Hoa Thung được 30 điểm trở lên', sau: { who: 'Ông Địa Tám Bụng', lines: ['Hay! Bà con đứng coi mà nín thở, tôi nghe được luôn đó!', 'Giờ phải làm sao cho cả phố biết mà tới. Để coi ai đang chạy tới kìa...'] } },
    { k: 'gap', who: 'Phát Loa', at: [372, 142], task: 'Nghe Phát Loa nói', lines: ['Tôi... tôi đem cái này tới. Loa của tôi, gắn lên xe tải, sơn lại màu hội chợ rồi.', 'Tôi nghĩ mấy bữa nay. Loa đâu có thay người được. Loa là để tiếng người ta đi xa hơn thôi.', 'Kim Sa đứng trên xe rao, cậu lái. Tôi xin một chân... bơm bánh xe.'] },
    { k: 'tro', id: 'ruoc-loa', diem: 36, at: [388, 138], task: 'Lái xe loa rước khách về hội, được chín người trở lên', sau: { who: 'Kim Sa', lines: ['Họ nhảy theo xe mình kìa! Bà cụ kia tám chục tuổi mà nhảy dẻo hơn em nữa!'] } },
  ] },
  { ten: 'Đêm rao năm mươi con số', mo: 'Một người rao, cả phố trả lời.', xu: 200, xe: 'xe-loa', buoc: [
    { k: 'gap', dem: true, who: 'Má Bảy Lô Tô', at: [388, 146], task: 'Gặp Má Bảy trước giờ mở hội', lines: ['Trời ơi khách kéo tới nườm nượp luôn con ơi! Mà đèn của má cháy hết năm cái rồi, sân tối thui.', 'Bà con quanh đây nói cho mượn đèn ông sao, để sẵn trước ngõ đó. Con đi gom giùm má nghen, chừa một cái cho con bé nhà Tư Lém.'] },
    { k: 'nhat', dem: true, at: [[352, 113, 0.6], [313, 192, 0.6], [370, 47, 0.6], [413, 111, 0.6], [309, 267, 0.6]], model: 'den-ong-sao', task: 'Gom năm chiếc đèn ông sao bà con cho mượn', sau: { who: 'Má Bảy Lô Tô', lines: ['Mỗi nhà cho mượn một cái đèn. Người ta nói: "Trả hồi nào cũng được, miễn tối nay nghe Kim Sa rao."'] } },
    { k: 'thu-tu', dem: true, at: [[376, 152], [388, 152], [376, 160], [388, 160]], ten: ['đèn Hội', 'đèn Chợ', 'đèn Đêm', 'đèn Vui'], dung: [3, 0, 1, 2], model: 'den-ong-sao', task: 'Thắp đèn theo câu rao của Kim Sa: Vui, Hội, Chợ, Đêm' },
    { k: 'gap', dem: true, who: 'Kim Sa', at: [382, 170], task: 'Nghe Kim Sa rao', lines: ['Bà con cô bác ơi! Cờ ra con mấy, con mấy gì đây?', 'Con số năm mươi! Năm mươi chương dài, đi hết một vòng, về đây ngồi lại!', 'Bà ngoại ơi, con rao to lắm luôn. Bà có nghe không?'] },
    { k: 'gap', dem: true, who: 'Má Bảy Lô Tô', at: [388, 146], task: 'Gặp Má Bảy trước khi về', lines: ['Con coi kìa, hết chỗ ngồi luôn! Ông Phát Loa bưng nước mía muốn rụng tay.', 'Đời má đi khắp nơi, má biết một điều: chỗ nào có người rao và có người trả lời, chỗ đó là hội.', 'Chiếc xe loa đoàn tặng con. Bấm G là nó tới. Đi tới đâu thì mở nhạc lên, cho người ta biết là có mình ở đây.'] },
  ] },
  // ----- PHẦN CHÍN: MƯỜI TÁM MÁI CHÈO -----
  { ten: 'Chiếc ghe ngủ dưới bùn', mo: 'Sau đình có một cái bến. Hai mươi năm rồi không ai gõ trống ở đó.', xu: 50, buoc: [
    { k: 'gap', who: 'Ông Hai Nhịp', at: [4, -33], task: 'Gặp ông lão ngồi một mình ở bến sau đình', lines: ['Hả? Con nói lớn lớn chút, tai ông nghễnh ngãng rồi. Đánh trống ghe bốn chục năm, trống nó lấy lại cái tai.', 'Hồi xưa đội Rắn Thần mười tám mái chèo, ông gõ một tiếng là mười tám người thở cùng một hơi. Rồi ai cũng bận, mỗi người đi một ngả.', 'Bữa nay có thằng nhỏ tới nói cái bến này sắp thành chỗ đậu ca nô của nó. Ông già rồi, có biết cãi sao đâu.'] },
    { k: 'lam', at: [[-6, -33], [18, -33], [22, -27]], label: 'Vạch cỏ coi', task: 'Tìm những gì còn lại của đội Rắn Thần quanh bến', thay: ['Một mái chèo sơn đỏ, cán mòn đúng hình bàn tay.', 'Tấm ảnh bọc ni lông: mười tám người cười toe, ông Hai ôm trống. Sau lưng ghi: "Hẹn năm sau đua tiếp."', 'Một cuốn sổ địa chỉ. Bốn cái tên được khoanh đỏ: Dì Chín, Hai Nhát, Đông Đông, Tây Tây.'] },
    { k: 'chon', who: 'Tony Tốc', at: [22, -31], task: 'Nói chuyện với anh chàng mặc áo bạc', hoi: ['Yo! Tony Tốc, đội Ca Nô Bạc. Tôi thuê bến này rồi, còn thiếu mỗi chữ ký của ông cụ thôi.', 'Chèo tay hả? Bạn ơi, thời này ai còn chèo. Ca nô của tôi vặn ga cái là tới.'], chon: [['Vậy đua một cuộc đi', ['Đua? Ghe gỗ với đội của tôi? Ha ha, được! Tôi cho đội tôi chèo ghe luôn, khỏi ai nói tôi ăn gian.', 'Hội này mà mấy người về đích đàng hoàng, tôi trả bến, còn tặng thêm dàn đèn. Không thì bến là của tôi.']], ['Anh có từng ngồi ghe ngo chưa?', ['Chưa... Ba tôi có. Ổng hay kể hoài mà tôi có nghe đâu, toàn đeo tai nghe.', 'Thôi được. Kiếm đủ đội đi, tôi cũng muốn coi nó có gì hay mà ổng nhắc tới già. Đua một cuộc, thắng thì bến vẫn là của ông cụ.']]] },
    { k: 'gap', who: 'Ông Hai Nhịp', at: [4, -33], task: 'Đem cuốn sổ về cho Ông Hai', lines: ['Trời đất, cuốn sổ này... Ông tưởng nước cuốn trôi mất tiêu rồi.', 'Dì Chín giữ nhịp mũi, đầu óc tính nhanh nhất đội. Giờ nghe nói ngồi chiếu bài ở Hội Chợ Đêm, ai đánh cũng thua.', 'Con đi kiếm tụi nó giùm ông. Nói là... nói là trống còn kêu.'] },
  ] },
  { ten: 'Người nhớ hết năm mươi hai lá', mo: 'Muốn mời Dì Chín, phải ngồi xuống chiếu trước đã.', xu: 52, buoc: [
    { k: 'gap', dem: true, who: 'Dì Chín Chè', at: [366, 176], task: 'Gặp Dì Chín ở Hội Chợ Đêm', lines: ['Đội Rắn Thần hả? Lâu quá không ai nhắc. Dì giờ bán chè, tối ngồi đánh bài cho vui thôi con.', 'Dì nghỉ chèo vì năm đó dì đếm sai một nhịp, cả ghe lật cái ùm. Không ai trách, mà dì tự trách.', 'Ngồi chơi với dì một ván đi. Dì coi con có biết chờ đúng lúc không, rồi mình nói chuyện.'] },
    { k: 'tro', id: 'tien-len', diem: 20, at: [371, 171], task: 'Đánh một ván Tiến lên, về ba hoặc cao hơn', sau: { who: 'Dì Chín Chè', lines: ['Được, con biết giữ bài. Chèo ghe cũng vậy, không phải ai mạnh hơn mà là ai chịu chờ người bên cạnh.'] } },
    { k: 'do', dem: true, who: 'Dì Chín Chè', at: [366, 176], task: 'Trả lời câu đố của Dì Chín', hoi: ['Dì đố con câu này, trả lời được thì dì đi.', 'Ghe có mười tám người chèo. Một người chèo sai nhịp thì phải làm sao?'], chon: ['Đuổi người đó xuống ghe', 'Ai nấy chèo lẹ hơn để bù', 'Cả ghe chậm lại, bắt nhịp với nhau rồi đi tiếp'], dung: 2, sai: 'Vậy là ghe lật nữa đó con. Nghĩ lại coi.', sau: { who: 'Dì Chín Chè', lines: ['Phải rồi. Năm đó mà có người nói với dì câu này sớm hơn chút...', 'Dì đi! Mà nồi chè của dì phải đi theo. Đội nào chèo giỏi mà bụng đói được.'] } },
    { k: 'cho', who: 'Dì Chín Chè', at: [366, 176], den: [404, -14], muon: { xe: 'xe-lam', at: [364, 140, 1.57] }, task: 'Chở Dì Chín và nồi chè tới chỗ Tèo Giao Hàng', noi: ['Chạy từ từ nghen con, đổ nồi chè là dì xuống xe liền.', 'Hai Nhát ngồi ngay sau lưng dì hồi đó. Nó khoẻ nhất đội, mà nhát cũng nhất đội.', 'Nó sửa tàu lượn ngoài Bãi Biển Nắng á. Sửa chớ chưa dám ngồi thử bao giờ.'], sau: { who: 'Tèo Giao Hàng', lines: ['Để chè đó em giao trước cho! Dì Chín cứ ra bến với ông Hai, còn anh chị đi kiếm Hai Nhát đi.'] } },
  ] },
  { ten: 'Hai Nhát và con rồng lửa', mo: 'Có người sửa tàu lượn mười năm mà chưa ngồi lần nào.', xu: 54, buoc: [
    { k: 'gap', who: 'Hai Nhát', at: [-262, 220], task: 'Gặp Hai Nhát dưới chân tàu lượn', lines: ['Rắn Thần rủ lại hả? Tui... tui bận lắm. Còn con ốc này phải siết, con ốc kia phải ngó.', 'Nói thiệt nghen. Bữa ghe lật tui bị kẹt dưới nước một hồi. Từ đó cái gì chạy nhanh là tui run.', 'Cậu ngồi thử một vòng cho tui coi đi. Cậu xuống mà còn cười được thì tui suy nghĩ lại.'] },
    { k: 'nhat', at: [[-246, 212, 0.4], [-240, 226, 0.4], [-246, 242, 0.4], [-264, 244, 0.4]], model: 'banh-xe', task: 'Nhặt bốn bánh tàu dự phòng cho Hai Nhát', sau: { who: 'Hai Nhát', lines: ['Đủ bộ rồi đó. Tàu an toàn lắm, tui kiểm từng con ốc mà. Chỉ có tui là chưa an toàn thôi.'] } },
    { k: 'tro', id: 'tau-luon', diem: 40, at: [-261, 229], task: 'Đi một vòng tàu lượn, giơ tay được 40 điểm trở lên', sau: { who: 'Hai Nhát', lines: ['Cậu la to quá chừng, mà la xong thì cười. Tui coi hết trơn.', 'Ờ... hay là tui sợ lâu quá thành quen, chớ đâu còn sợ thiệt nữa.'] } },
    { k: 'chon', who: 'Hai Nhát', at: [-262, 220], task: 'Động viên Hai Nhát', hoi: ['Lỡ lên ghe tui run tay, hư chuyện của cả đội thì sao?'], chon: [['Run cũng được, có mười bảy người kia mà', ['Mười bảy người kia... Ừ hén. Hồi kẹt dưới nước, cũng là ông Hai với Dì Chín kéo tui lên.', 'Đi! Mà đi bộ ra bến nghen, tui chưa sẵn sàng ngồi xe của cậu đâu.']], ['Anh siết ốc mười năm, tay nào run?', ['Ha ha! Ừ, tay này siết được cả con rồng thì sợ gì cái mái chèo.', 'Tui đi! Mà đi bộ ra bến nghen, tui chưa sẵn sàng ngồi xe của cậu đâu.']]] },
  ] },
  { ten: 'Hai anh em hai màu áo', mo: 'Sinh đôi giống y chang nhau, chỉ khác là không nhìn mặt nhau.', xu: 58, buoc: [
    { k: 'gap', who: 'Đông Đông', at: [-292, 158], task: 'Tìm Đông Đông ở Công viên Té Nước', lines: ['Rắn Thần hả? Có thằng Tây thì không có tôi. Nó chèo trái, tôi chèo phải, mà nó cứ nói tôi chèo lệch!', 'Tôi giữ cờ đỏ, nó giữ cờ xanh. Bữa nào cũng bắn nhau ướt nhẹp mà chưa đứa nào chịu thua.', 'Cậu vô đội tôi đánh một trận đi. Thắng thì tôi nghe cậu.'] },
    { k: 'tro', id: 'cuop-co', diem: 40, at: [-287, 163], task: 'Chơi một trận Cướp Cờ, được 40 điểm trở lên', sau: { who: 'Tây Tây', lines: ['Khoan khoan! Hồi nãy bên đỏ có ai che cho tôi lúc tôi hết nước vậy? Đông hả? Sao mày làm vậy?', '(Đông Đông gãi đầu) Thì... mày là em tao mà.'] } },
    { k: 'gap', who: 'Tây Tây', at: [-292, 168], task: 'Nghe Tây Tây nói', lines: ['Nói thiệt, hồi đó ghe quẹo là do tôi chèo lệch. Tôi đổ cho nó hai mươi năm nay.', 'Mà tức cái là hai đứa có đôi mái chèo cha đóng, giấu ngoài Bãi Đất Trống kế bên. Cãi nhau xong không đứa nào nhớ chỗ.', 'Cậu tìm giùm đi. Tìm được thì hai đứa tôi cùng lên ghe.'] },
    { k: 'lam', at: [[-374, 126], [-350, 128], [-344, 144]], label: 'Đào thử', task: 'Tìm đôi mái chèo ở Bãi Đất Trống', thay: ['Một cái lon đựng bi ve. Trên nắp khắc "Đông + Tây, cấm mở".', 'Con diều giấy rách, hai cái tên viết hai màu mực.', 'Đôi mái chèo đây rồi! Một cái khắc chữ Đông, một cái khắc chữ Tây, ghép lại thành một câu: "Trái phải gì cũng một ghe."'] },
    { k: 'cho', who: 'Tây Tây', at: [-334, 128], den: [-288, 288], muon: { xe: 'xe-jeep', at: [-340, 122, 1.57] }, task: 'Chở Tây Tây và đôi mái chèo ra Bãi Biển Nắng', noi: ['Trái phải gì cũng một ghe... Chữ của cha tôi đó. Ổng khắc hồi nào mà không nói.', 'Thằng Đông ra trước rồi, nó đang mượn thuyền chở hai đứa về bến. Lần đầu nó làm gì đó cho tôi mà không cằn nhằn.', 'Mà cậu nè, đừng kể nó nghe hồi nãy tôi khóc nghen. Gió thôi.'], sau: { who: 'Đông Đông', lines: ['Lên thuyền lẹ đi thằng em! Cậu về bến trước nghen, hai anh em tôi chèo về, coi như khởi động.'] } },
  ] },
  { ten: 'Trống còn kêu', mo: 'Một tiếng trống, mười tám hơi thở, một chiếc ghe.', xu: 210, xe: 'ghe-ngo', buoc: [
    { k: 'gap', who: 'Ông Hai Nhịp', at: [4, -33], task: 'Về bến gặp Ông Hai Nhịp', lines: ['Đủ mặt hết rồi kìa... Dì Chín, Hai Nhát, hai thằng sinh đôi. Mười bốn đứa kia nghe tin cũng tự kéo về luôn.', 'Mà con ơi, dây phao làn đua đứt, năm cái phao trôi lềnh bềnh ngoài kia. Lấy chiếc ghe tập ra vớt giùm ông.', 'Đứng đằng sau thì con cầm nhịp. Từ từ thôi, nghe cái ghe nó thở.'] },
    { k: 'nhat', at: [[-30, -62, 0.2], [-8, -84, 0.2], [20, -88, 0.2], [44, -64, 0.2], [62, -78, 0.2]], model: 'gn-phao', muon: { xe: 'ghe-ngo', at: [0, -58, 1.57] }, task: 'Lái ghe tập vớt năm cái phao', sau: { who: 'Hai Nhát', lines: ['Tui không run nữa! Ủa, hay tại run hết cả ghe nên tui không biết ta?'] } },
    { k: 'chon', who: 'Tony Tốc', at: [22, -31], task: 'Gặp Tony Tốc trước giờ đua', hoi: ['Đội tôi tập ba bữa nay, phồng hết tay. Không ngờ khó vậy.', 'Mà lạ lắm, có lúc mọi người chèo trúng một nhịp, cái ghe nó... bay lên. Tôi quên bật nhạc luôn.'], chon: [['Đó là cái ba anh kể hoài đó', ['...Ừ. Để tôi gọi cho ổng. Tối nay ổng phải có mặt ở đây.', 'Đua hết sức nghen! Tôi không có nhường đâu.']], ['Lát thua đừng có khóc nha', ['Ha! Để coi ai khóc. Mà khoan, để tôi gọi ba tôi ra coi đã.', 'Đua hết sức nghen! Tôi không có nhường đâu.']]] },
    { k: 'tro', id: 'ghe-ngo', diem: 50, at: [12, -36], task: 'Cầm trống đội Rắn Thần, đua được 50 điểm trở lên', sau: { who: 'Ông Hai Nhịp', lines: ['Con gõ trống mà ông nghe được! Nghe bằng chân nè, bằng cái ván ghe nè. Hai mươi năm rồi mới nghe lại!'] } },
    { k: 'gap', dem: true, who: 'Tony Tốc', at: [22, -31], task: 'Nghe Tony Tốc nói', lines: ['Tôi giữ lời. Bến vẫn là bến ghe, giấy thuê tôi xé rồi. Dàn đèn tôi treo dọc bờ, tối vẫn tập được.', 'Ba tôi ngồi kia kìa. Ổng nói hồi trẻ ổng chèo cho đội này, ngồi hàng thứ ba. Trong tấm ảnh có ổng mà tôi không nhận ra.', 'Ông Hai cho tôi một chỗ rồi. Hàng thứ ba.'] },
    { k: 'gap', dem: true, who: 'Ông Hai Nhịp', at: [4, -33], task: 'Nhận quà của Ông Hai', lines: ['Hồi đó ông tưởng cả đội bỏ ông. Hoá ra ai cũng tưởng người khác bỏ mình.', 'Chỉ cần một đứa chịu đi gõ cửa từng nhà. Cảm ơn con.', 'Chiếc ghe nhỏ này ông cho con. Ra bờ nước bấm G, tám đứa nhỏ trong đội chèo cho con đi khắp nơi. Hẹn năm sau, đua tiếp!'] },
  ] },
];
