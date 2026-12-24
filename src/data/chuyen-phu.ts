import type { Look } from '../entities/Person';
import type { Buoc, Diem } from './cot-truyen.ts';

/** NGƯỜI LẠ VÀ CHUYỆN LẠ: những câu chuyện ngắn gặp ở khắp các vùng. Thêm chuyện, sửa lời thoại ở đây.
 *  `at` và `noi` là người mở chuyện và lời mở đầu; mã `id` đã có trong bản lưu của người chơi nên đừng đổi. */
export interface ChuyenPhu { id: string; ten: string; who: string; at: Diem; noi: string[]; xu: number; buoc: Buoc[] }

export const VAI_PHU: Record<string, Look> = {
  'Cu Tí chăn trâu': { outfit: 'ba-ba', top: '#8a5a3a', bottom: '#2b2b38', hat: 'non' },
  'Anh Sang': { top: '#2f7fd6', bottom: '#2b2b38', hair: 'ngan' },
  'Má anh Sang': { outfit: 'ba-ba', top: '#8a4f7a', bottom: '#1e1b22', accent: '#f2d9ec', hat: 'non', hair: 'bui' },
  'Chú Long bán hoa': { outfit: 'ngu-than', top: '#3f6b4a', bottom: '#f5f1e6', accent: '#ffd23f' },
  'Cô Hạnh hái chè': { outfit: 'tu-than', top: '#7a3f2a', bottom: '#1e1b22', accent: '#ff9f6b', sash: '#7de06a', hat: 'mo-qua', hair: 'dai' },
  'Bé Mít': { top: '#ff7fc0', bottom: '#4a6ad0', hair: 'dai' },
  'Dì Sáu bánh mì': { outfit: 'ba-ba', top: '#d9702b', bottom: '#1e1b22', hat: 'non', hair: 'bui', scarf: 'ran' },
  'Ông Tôm du lịch': { top: '#f2d23f', bottom: '#c9b48a', hat: 'canh-chuon', hatColor: '#c9b48a', beard: true },
  "H'Linh": { outfit: 'thai', top: '#c9304b', bottom: '#1a1a24', accent: '#ffd23f', sash: '#2fa36b', hair: 'dai' },
  'Bé Bông': { top: '#4fc3ff', bottom: '#e8f1f7', hat: 'khan', hatColor: '#ff7fc0', hair: 'dai' },
  'Bà Lụa đại gia': { outfit: 'ao-dai', top: '#d9a441', bottom: '#fbf7ee', accent: '#d92b3a', hair: 'bui' },
  'Bác Năm Cá Kèo': { outfit: 'ba-ba', top: '#4a5f6b', bottom: '#1e1b22', beard: true, hat: 'non' },
  'Tú Rồ': { top: '#1e1b22', bottom: '#d92b3a', hat: 'bao-hiem', hatColor: '#d92b3a' },
  'Chú Chín bảo vệ': { top: '#4f7fb0', bottom: '#1f2a44', hat: 'canh-chuon', hatColor: '#1f2a44' },
};

export const CHUYEN_PHU: ChuyenPhu[] = [
  { id: 'trau-xong', ten: 'Trâu xổng chuồng', who: 'Cu Tí chăn trâu', at: [-306, 78], xu: 14,
    noi: ['Anh chị ơi cứu em! Em thả diều có một chút xíu mà ba con trâu đi đâu mất tiêu!', 'Má em mà biết là em khỏi ăn cơm luôn. Rượt giùm em nha, tụi nó chạy một hồi là mệt à!'], buoc: [
      { k: 'bat', con: 'trau', at: [[-288, 92], [-316, 104], [-330, 80]], task: 'Đuổi bắt ba con trâu, lại sát là bắt được', sau: { who: 'Cu Tí chăn trâu', lines: ['Bắt được hết rồi! Trời ơi, con Vá liếm mặt anh chị kìa, nó thương lắm mới vậy đó.'] } },
      { k: 'do', who: 'Cu Tí chăn trâu', at: [-306, 78], task: 'Nói chuyện với Cu Tí', hoi: ['Em đố nha! Con gì ăn no bụng to mắt híp, mồm kêu ụt ịt?'], chon: ['Con trâu', 'Con heo', 'Anh hai em'], dung: 1, sai: 'Hông phải! Mà nghe cũng giống giống...' },
    ] },
  { id: 've-que', ten: 'Chuyến bay cuối cùng', who: 'Anh Sang', at: [330, -14], xu: 22,
    noi: ['Bạn ơi, bạn có xe không? Taxi hết sạch rồi, mà chuyến bay của má tôi sắp hạ cánh!', 'Năm năm rồi tôi chưa gặp má. Chở tôi ra sân bay với!'], buoc: [
      { k: 'cho', who: 'Anh Sang', at: [330, -14], den: [420, -230], giay: 150, muon: { xe: 'xe-con', at: [324, -4, 1.57] }, task: 'Chở anh Sang ra sân bay', noi: ['Hồi tôi đi, má còn đứng ở bến xe vẫy hoài.', 'Tôi cứ hẹn Tết này về, Tết này về. Rồi năm Tết trôi qua.', 'Má nói qua điện thoại: "Má bay vô với con, khỏi hẹn nữa".', 'Nhanh chút nữa được không bạn? Tôi hồi hộp quá!'] },
      { k: 'gap', who: 'Má anh Sang', at: [432, -240], task: 'Tìm má anh Sang trước nhà ga', lines: ['Cháu là bạn thằng Sang hả? Nó đâu rồi? À, thấy rồi, cái dáng lóng ngóng y như hồi nhỏ!', 'Cháu coi, má mang cả nồi thịt kho tàu lên máy bay đây. Cô tiếp viên cười quá trời.', 'Cảm ơn cháu nghen. Nhà mình hôm nay đủ người rồi.'] },
    ] },
  { id: 'to-tinh', ten: 'Chú Long tỏ tình', who: 'Chú Long bán hoa', at: [294, 262], xu: 20,
    noi: ['Cháu ơi, chú bán hoa ba chục năm, bán cho cả ngàn người đi tỏ tình, mà chú... chưa tỏ tình lần nào.', 'Chú thương cô Hạnh trên Đồi Chè. Cô thích hoa đăng. Cháu nhặt giúp chú ba cái hoa đăng trong phố cổ được không?'], buoc: [
      { k: 'nhat', at: [[250, 262, 0.4], [272, 318, 0.4], [300, 300, 0.4]], model: 'hoa-dang', task: 'Nhặt ba hoa đăng trong Phố Cổ' },
      { k: 'cho', who: 'Chú Long bán hoa', at: [294, 262], den: [262, -254], muon: { xe: 'xe-tay-ga', at: [291, 256, 0] }, task: 'Chở chú Long lên Đồi Chè', noi: ['Chú mặc áo này có già quá không cháu?', 'Hồi trẻ chú có viết thơ tặng cô, mà cô tưởng tờ giấy gói xôi.', 'Tim chú đập mạnh quá. Hay mình quay về?', 'Thôi, đi luôn! Ba chục năm rồi còn gì!'] },
      { k: 'do', who: 'Chú Long bán hoa', at: [258, -250], task: 'Mách chú Long câu mở lời', hoi: ['Tới rồi, chân chú run quá! Cháu mách chú nên mở lời thế nào?'], chon: ['"Cô Hạnh, cho tôi mượn ít tiền"', '"Cô ăn cơm chưa? Tôi có mang hoa đăng cho cô nè"', '"Hoa này còn ế, tặng cô"'], dung: 1, sai: 'Nói vậy chắc cô lấy đòn gánh rượt chú xuống đồi mất!' },
      { k: 'gap', who: 'Cô Hạnh hái chè', at: [222, -262], task: 'Xem cô Hạnh trả lời', lines: ['Ông Long hỏi tôi ăn cơm chưa đó hả?', 'Ba chục năm nay ông đứng dưới dốc nhìn lên, tôi biết hết. Tôi chờ mỗi câu đó thôi.', 'Cháu ở lại ăn cơm với cô chú nghen. Chè năm nay ngọt lắm!'] },
    ] },
  { id: 'nha-ma', ten: 'Tiếng khóc trong rừng tháp', who: 'Bé Mít', at: [-214, -236], xu: 16,
    noi: ['Suỵt! Bạn có nghe không? Đêm nào trong tháp cũng có tiếng khóc oe oe...', 'Mấy đứa kia nói là ma. Em không tin, nhưng em cũng không dám vô. Bạn vô coi giùm em đi!'], buoc: [
      { k: 'lam', at: [[-238, -256], [-256, -270], [-240, -288]], label: 'Soi đèn nhìn quanh', task: 'Tìm tiếng khóc quanh các tháp cổ', thay: ['Có tiếng sột soạt. Chỉ là lá khô.', 'Dấu chân nhỏ xíu, có bốn ngón. Ma đâu có bốn ngón.', 'Oe oe... à không, meo meo! Bốn con mèo con chạy tứ tung!'] },
      { k: 'bat', con: 'meo', at: [[-246, -280], [-232, -270], [-252, -262], [-236, -292]], task: 'Dỗ bốn con mèo con lại', sau: { who: 'Bé Mít', lines: ['Mèo hả? Dễ thương quá trời!', 'Vậy là không có ma. Em biết ngay mà! Em có sợ đâu, em chỉ... canh chừng bên ngoài thôi.'] } },
    ] },
  { id: 'banh-mi', ten: 'Bánh mì nóng giòn', who: 'Dì Sáu bánh mì', at: [294, -16], xu: 16,
    noi: ['Con ơi giúp dì chút! Thằng giao hàng trốn đi coi đá banh, mà bốn chỗ đang réo bánh mì!', 'Bánh nóng mới ngon, chạy lẹ giùm dì nghen!'], buoc: [
      { k: 'lam', at: [[372, -84], [424, -104], [404, 24], [318, 46]], label: 'Giao bánh mì', muon: { xe: 'xe-tay-ga', at: [300, -6, 1.57] }, task: 'Giao bánh mì khắp Phố Thị', thay: ['"Nhiều ớt đúng hông? Trời ơi đúng gu!"', '"Cảm ơn nghen! Trực cả đêm, may có ổ bánh mì."', '"Ủa, dì Sáu cho thêm chả nè. Thương dì quá!"', '"Hết đồ chua rồi hả? Thôi kệ, ngon là được!"'] },
      { k: 'gap', who: 'Dì Sáu bánh mì', at: [294, -16], task: 'Về báo dì Sáu', lines: ['Giao xong hết rồi hả? Giỏi quá con!', 'Đây, ổ đặc biệt cho con: pa tê, chả lụa, trứng, bơ, ớt, thêm một mớ tình thương.'] },
    ] },
  { id: 'ong-tay', ten: 'Một ngày của Ông Tôm', who: 'Ông Tôm du lịch', at: [250, 307], xu: 24,
    noi: ['Xin chào! Tôi là Tom, nhưng mọi người gọi tôi là Ông Tôm. Tôi đang đói và lạc đường.', 'Tôi muốn nhìn tháp hoa sen, rồi ra biển tắm. Bạn làm hướng dẫn viên cho tôi nhé?'], buoc: [
      { k: 'cho', who: 'Ông Tôm du lịch', at: [250, 307], den: [365, -84], muon: { xe: 'xe-jeep', at: [256, 312, 1.57] }, task: 'Chở Ông Tôm tới Tháp Búp Sen', noi: ['Ở nước tôi, sang đường thì chờ đèn xanh. Ở đây, sang đường là một niềm tin.', 'Hôm qua tôi gọi "một ly cà phê đá", người ta đưa tôi cục đá và ly cà phê. Rất đúng!', 'Tại sao mọi người cứ hỏi tôi ăn cơm chưa? Họ định mời tôi à?', 'Ồ, họ định mời thật!'] },
      { k: 'do', who: 'Ông Tôm du lịch', at: [369, -88], task: 'Dạy Ông Tôm một chút', hoi: ['Tháp đẹp quá! Bạn dạy tôi đi: người Việt cúng giao thừa, trên mâm luôn có món bánh hình vuông. Tên là gì?'], chon: ['Bánh giầy', 'Bánh chưng', 'Bánh mì'], dung: 1, sai: 'Hmm, tôi đã ăn món đó, nó không vuông!' },
      { k: 'cho', who: 'Ông Tôm du lịch', at: [369, -88], den: [-286, 232], task: 'Chở Ông Tôm ra Bãi Biển Nắng', noi: ['Bánh chưng! Tôi đã ăn cả lá. Không ai nói cho tôi biết phải bóc.', 'Tôi định ở đây một tuần. Đó là chuyện của ba năm trước.', 'Đồng lúa, núi, rồi biển. Một nước mà như mười nước!'], sau: { who: 'Ông Tôm du lịch', lines: ['Biển đây rồi! Cảm ơn bạn. Tôi viết lên mạng: hướng dẫn viên số một, năm sao!'] } },
    ] },
  { id: 'voi-con', ten: 'Voi con ham chơi', who: "H'Linh", at: [-598, -176], xu: 16,
    noi: ["Bạn ơi, Y Nhỏ nhà mình chạy mất rồi! Y Nhỏ là voi con đó, không phải em trai mình.", 'Nó mê chuối lắm, mà bướng nữa. Lại gần từ từ rồi ôm cổ nó, nó chịu liền.'], buoc: [
      { k: 'bat', con: 'voi-con', at: [[-586, -150]], task: 'Đuổi theo voi con Y Nhỏ', sau: { who: "H'Linh", lines: ['Y Nhỏ! Lần sau không được trốn nữa nghe chưa!', 'Nó vẫy tai kìa. Vậy là nó hứa đó, mà hứa cho có thôi.'] } },
      { k: 'chup', anh: 'nha-dai', task: "Chụp nhà dài làm kỷ niệm cho H'Linh (bấm C, Enter để chụp)" },
    ] },
  { id: 'nguoi-tuyet', ten: 'Người tuyết không mũi', who: 'Bé Bông', at: [129, -613], xu: 14,
    noi: ['Người tuyết của em bị mất mũi, mất tay, mất luôn cái nút áo! Gió thổi bay hết trơn!', 'Bạn tìm giùm em ba món đó nha. Người tuyết lạnh lắm, à không, người tuyết buồn lắm.'], buoc: [
      { k: 'nhat', at: [[92, -622, 0.4], [118, -662, 0.4], [148, -632, 0.4]], model: 'thung-hang', task: 'Tìm mũi, tay và nút áo cho người tuyết' },
      { k: 'lam', at: [[125, -610]], label: 'Gắn mũi cho người tuyết', model: 'nguoi-tuyet', task: 'Sửa lại người tuyết', thay: ['Xong! Mà hình như gắn lộn cái mũi vô chỗ cái nút áo... Thôi, vậy cũng dễ thương.'] },
      { k: 'gap', who: 'Bé Bông', at: [129, -613], task: 'Khoe với Bé Bông', lines: ['Á á á! Đẹp quá! Người tuyết đẹp nhất thế giới!', 'Em đặt tên nó là Bánh Bao. Tặng bạn mấy đồng xu em nhặt được trong tuyết nè.'] },
    ] },
  { id: 'nhan-mat', ten: 'Chiếc nhẫn của bà Lụa', who: 'Bà Lụa đại gia', at: [612, 433], xu: 26,
    noi: ['Trời ơi cái nhẫn hột xoàn của tôi! To bằng hột mít! Mất rồi!', 'Sáng giờ tôi đi hồ bơi, ra bãi cát, ngồi ghế nằm. Cưng tìm giùm, tôi hậu tạ!'], buoc: [
      { k: 'lam', at: [[596, 408], [634, 416], [650, 442], [600, 456]], label: 'Lục tìm chiếc nhẫn', task: 'Tìm nhẫn ở những nơi bà Lụa đã đi qua', thay: ['Một chiếc dép. Đúng số chân, sai món đồ.', 'Một tờ vé số cào rồi. Chúc may mắn lần sau.', 'Một con cua đang ôm cái gì sáng sáng... là nắp chai.', 'Không có gì cả. Khoan, bà Lụa vẫy tay kìa, trên tay có gì lấp lánh vậy?'] },
      { k: 'do', who: 'Bà Lụa đại gia', at: [612, 433], task: 'Quay lại hỏi bà Lụa', hoi: ['Tìm được chưa cưng? Hu hu, cái nhẫn của tôi...'], chon: ['"Dạ, con cua lấy mất rồi"', '"Dạ, nó đang ở trên ngón tay bà kìa"', '"Dạ, để con mua cái khác"'], dung: 1, sai: 'Hu hu, không phải đâu cưng, nghĩ lại coi!' },
      { k: 'gap', who: 'Bà Lụa đại gia', at: [612, 433], task: 'Nghe bà Lụa phân trần', lines: ['Ủa? Ờ ha! Tôi đeo ngược vô trong lòng bàn tay!', 'Cưng đừng kể ai nghe nha. Đây, tiền này là tiền tìm nhẫn, còn tiền này là tiền giữ bí mật.'] },
    ] },
  { id: 'cuu-ghe', ten: 'Chiếc ghe trôi', who: 'Bác Năm Cá Kèo', at: [-300, 232], xu: 24,
    noi: ['Cháu biết lái ca nô không? Bác buộc ghe không chặt, nước ròng kéo hết đồ nghề ra biển rồi!', 'Phao với thùng cá còn nổi lềnh bềnh ngoài kia. Vớt giùm bác, bác già rồi, đuổi không kịp sóng.'], buoc: [
      { k: 'nhat', at: [[-196, 300, 0.3], [-172, 332, 0.3], [-140, 318, 0.3], [-122, 352, 0.3]], model: 'thung-hang', muon: { xe: 'ca-no', at: [-206, 316, 1.57] }, task: 'Lái ca nô vớt bốn thùng đồ trôi' },
      { k: 'toi', at: [-206, 316], r: 14, giay: 60, di: 'nuoc', task: 'Quay lại bến trước khi nước ròng' },
      { k: 'gap', who: 'Bác Năm Cá Kèo', at: [-300, 232], task: 'Báo tin cho bác Năm', lines: ['Còn nguyên hết hả? Có cả con cá nhảy vô thùng nữa kìa!', 'Vậy là biển trả nợ cho bác rồi. Con cá này cháu cầm về nấu canh chua nghen.'] },
    ] },
  { id: 'tu-ro', ten: 'Lời thách của Tú Rồ', who: 'Tú Rồ', at: [-452, 322], xu: 28,
    noi: ['Ê, nghe nói bạn chạy xe cũng được hả? Tú Rồ này chưa thua ai trên cát đâu nha!', 'Rally Đồi Cát, về nhất thì tui gọi bạn bằng thầy. Thua thì... thôi, chạy lại tới khi thắng!'], buoc: [
      { k: 'dua', race: 'cat', hang: 1, task: 'Thắng cuộc Rally Đồi Cát' },
      { k: 'gap', who: 'Tú Rồ', at: [-452, 322], task: 'Gặp lại Tú Rồ', lines: ['Thầy! Thầy ơi! Thầy dạy con cú ôm cua đó đi!', 'Nói thiệt, tui chạy xe là để gom tiền sửa mái trường trong làng. Tiền thắng hôm nay chia đôi nha thầy.'] },
    ] },
  { id: 'container-lac', ten: 'Vịt trong thùng sắt', who: 'Chú Chín bảo vệ', at: [596, 45], xu: 16,
    noi: ['Lạ lắm nghen! Cả đêm qua cảng cứ nghe tiếng cạp cạp phát ra từ đống thùng.', 'Tôi trực một mình, không dám bỏ chốt. Cháu đi coi giùm với!'], buoc: [
      { k: 'lam', at: [[616, 24], [604, 10]], label: 'Gõ vào thùng', model: 'thung-hang', task: 'Tìm thùng phát ra tiếng lạ', thay: ['Cộc cộc. Im ru.', 'Cộc cộc. "Cạp?" Cửa bật mở, năm con vịt lạch bạch chạy ra!'] },
      { k: 'bat', con: 'vit', at: [[608, 14], [614, 4], [596, 20], [588, 6], [620, 16]], task: 'Lùa năm con vịt', sau: { who: 'Chú Chín bảo vệ', lines: ['Vịt! Ha ha, tôi tưởng thuỷ quái!', 'Chắc ai đi chợ nổi bỏ quên. Từ nay tôi nuôi, khỏi buồn ca đêm. Cảm ơn cháu nghen!'] } },
    ] },
];
