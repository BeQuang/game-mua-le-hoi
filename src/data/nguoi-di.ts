import type { Look } from '../entities/Person';
import type { RegionId } from './the-gioi';

/** Người đi đường: cách ăn mặc và câu nói theo từng vùng. */
const city: Look[] = [
  { outfit: 'hoodie', top: '#6b4a8c', bottom: '#22242c', accent: '#ffcf3f', hat: 'tai-nghe', hatColor: '#ffcf3f' }, { outfit: 'vest', top: '#33405c', bottom: '#2b3247', accent: '#d92b3a', hat: 'phot', hatColor: '#33405c' }, { outfit: 'hoodie', top: '#ff7fa8', bottom: '#2f3a55', accent: '#ffffff', hair: 'duoi-ngua', face: 'nu', back: 'ba-lo', backColor: '#2fa39a' },
  { outfit: 'vest', top: '#22242c', bottom: '#22242c', accent: '#2f6fd0', glasses: 'ram' }, { top: '#3f9f5a', bottom: '#2b2b38', hair: 'xoan', glasses: 'tron' }, { outfit: 'hoodie', top: '#22242c', bottom: '#7d8494', accent: '#d9303a', hair: 'mohican', hairColor: '#3fae7a', back: 'dan', backColor: '#a8693a' }, { top: '#ffcf3f', bottom: '#2f6fd0', hat: 'luoi-trai', hatColor: '#d92b3a', shorts: true },
  
  { top: '#4dabf7', bottom: '#2f3a55' }, { top: '#f2f0ea', bottom: '#2b2b38' }, { top: '#ff8fa3', bottom: '#33405c', hair: 'dai' }, { top: '#ffb02e', bottom: '#3b2f4a', hair: 'bui' }, { top: '#6fc08a', bottom: '#4a3a2a', shorts: true },
  { outfit: 'ao-dai', top: '#f7f4ff', bottom: '#fbf7ee', accent: '#c9d6ff', hair: 'dai' }, { outfit: 'ao-dai', top: '#e88ab0', bottom: '#fbf7ee', accent: '#ffe0ec', hat: 'non', hair: 'dai' }, { top: '#8a6fd0', bottom: '#2b2b38', hair: 'be' },
];
const old: Look[] = [...city.slice(5, 7), { outfit: 'ba-ba', top: '#9a6a4a', bottom: '#1e1b22', hat: 'non', hair: 'bui' }, { outfit: 'ngu-than', top: '#3f6f5a', bottom: '#f5f1e6', accent: '#f0c14b', hat: 'khan', hatColor: '#1f2a2a' }, city[0], city[2]];
const hill: Look[] = [
  { outfit: 'thai', top: '#2b2f4f', bottom: '#1a1a24', accent: '#c9304b', sash: '#2fa36b', hat: 'pieu', hair: 'bui' }, { outfit: 'thai', top: '#f0e9dc', bottom: '#1a1a24', accent: '#2f7fd6', sash: '#e6478f', hair: 'bui' },
  { outfit: 'thai', top: '#8a2f4f', bottom: '#20203a', accent: '#ffd23f', sash: '#3fc0c9', hat: 'pieu', hatColor: '#4a1f3a', hair: 'bui' }, { top: '#2b2f4f', bottom: '#1a1a24', beard: true }, { top: '#33405c', bottom: '#22222e' },
];
const river: Look[] = [
  { outfit: 'ba-ba', top: '#6b4a8c', bottom: '#1e1b22', accent: '#d9c7ee', hat: 'non', scarf: 'ran', hair: 'bui' }, { outfit: 'ba-ba', top: '#3a3a44', bottom: '#1e1b22', scarf: 'ran' }, { outfit: 'ba-ba', top: '#4f8f7a', bottom: '#1e1b22', hat: 'non', hair: 'dai' },
  { outfit: 'ba-ba', top: '#d98a9a', bottom: '#1e1b22', hat: 'non', hair: 'bui' }, { outfit: 'ba-ba', top: '#2f4a6a', bottom: '#1e1b22', beard: true, scarf: 'ran' },
];
const beach: Look[] = [
  { top: '#ff7fa8', bottom: '#f5f1e6', shorts: true, hat: 'hoa', hair: 'dai', face: 'nu' }, { top: '#2fa39a', bottom: '#ffcf3f', shorts: true, glasses: 'ram', hair: 'dung', hairColor: '#e0b04a' }, { top: '#f5f1e6', bottom: '#2f6fd0', shorts: true, glasses: 'sao', hair: 'duoi-ngua', face: 'nu' },
  { top: '#ff9a4a', bottom: '#2fb8d6', shorts: true }, { top: '#2fd6b0', bottom: '#f2f0ea', shorts: true, hair: 'dai' }, { top: '#ffe04a', bottom: '#3a5fd0', shorts: true, hat: 'non' }, { top: '#f2f0ea', bottom: '#e8485a', shorts: true, hair: 'bui' }];
const cold: Look[] = [
  { outfit: 'hoodie', top: '#2f6fd0', bottom: '#2b2b38', accent: '#ffffff', hat: 'len', hatColor: '#d92b3a', scarf: 'ran' }, { outfit: 'hoodie', top: '#d92b3a', bottom: '#33405c', accent: '#ffffff', hat: 'len', hatColor: '#f5f1e6', hair: 'dai', face: 'nu' },
  { top: '#d9483b', bottom: '#2b2b38', hat: 'pieu', scarf: 'ran', hair: 'dai' }, { top: '#2f7fd6', bottom: '#2b2b38', scarf: 'ran' }, { top: '#3f9f6a', bottom: '#33405c', scarf: 'ran', hair: 'bui' }, { top: '#d92b3a', bottom: '#d92b3a', beard: true, accent: '#ffffff' }, ...hill.slice(1, 3)];
const port: Look[] = [{ top: '#ff9a2e', bottom: '#2f3a55', hat: 'bao-hiem', hatColor: '#ffd23f' }, { top: '#2f7fd6', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#f2f0ea' }, { top: '#ff9a2e', bottom: '#33405c', hat: 'bao-hiem', hatColor: '#d9483b', hair: 'dai' }];
const court: Look[] = [
  { outfit: 'ngu-than', top: '#2f4a8a', bottom: '#f5f1e6', accent: '#f0c14b', hat: 'khan', hatColor: '#1f2a4a' }, { outfit: 'ngu-than', top: '#b3261e', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#22242c', face: 'rau' },
  { outfit: 'ao-dai', top: '#f0b429', bottom: '#f5f1e6', accent: '#b3261e', hat: 'vuong-mien', hatColor: '#ffd23f', hair: 'dai' }, { outfit: 'ngu-than', top: '#2f7f5f', bottom: '#f5f1e6', accent: '#ffe08a', hat: 'khan', hatColor: '#22242c', hair: 'bui' },
  { outfit: 'ngu-than', top: '#8a2f6f', bottom: '#2b2b38', accent: '#ffd23f', hat: 'canh-chuon', hatColor: '#2b1a3a' }, { outfit: 'ao-dai', top: '#c86aa0', bottom: '#fbf7ee', accent: '#ffe0ec', hat: 'khan', hatColor: '#8a2f6f', hair: 'dai' }, ...city.slice(8, 11),
];
export const LOOKS: Partial<Record<RegionId, Look[]>> = { 'the-thao': [...beach, ...city.slice(1, 5)], 'khung-long': [...city.slice(1, 5), ...hill.slice(0, 2)], 'kinh-thanh': court, 'pho-thi': city, 'san-bay': city, 'pho-co': old, 'ban-may': hill, 'doi-che': [...river.slice(2, 4), ...hill.slice(1, 2), city[4]], 'rung-thap': [...hill.slice(0, 2), city[1], city[3]], 'mien-tay': river, bien: beach, 'pho-bien': [...beach, ...city.slice(0, 5)], 'dinh-tuyet': cold, 'cao-nguyen': hill, 'doi-cat': [...beach, ...river.slice(0, 2)], cang: port, 'dao-ngoc': [...beach, city[2], city[3]], 'dao-lua': beach, 'dao-trang': [...old, ...beach.slice(0, 2), city[2]], vinh: [...river.slice(0, 2), ...beach.slice(0, 2)] };
export const looksFor = (r?: RegionId) => LOOKS[r ?? 'pho-thi'] ?? city;

const common = ['Chào bạn, đi đâu đó?', 'Hôm nay trời đẹp ghê.', 'Nghe nói trên đỉnh Fansipan nhìn thấy cả thế giới.', 'Bấm N mà xem bản đồ, khỏi lạc.', 'Đi bộ mỏi chân thì mượn tạm chiếc xe nào đó đi.'];
const LINES: Partial<Record<RegionId, string[]>> = {
  'pho-thi': ['Kẹt xe quá trời!', 'Tháp Bitexco kia kìa, trên đó có bãi đáp trực thăng.', 'Trưa nay ăn cơm tấm hay bún chả?', 'Mình trễ giờ làm rồi, thôi nha!', 'Chợ Bến Thành đang giảm giá đó.', 'Cẩn thận xe cộ nha.'],
  'pho-co': ['Tối lồng đèn lên đẹp mê luôn.', 'Chùa Cầu ở đầu phía tây, đi thử chưa?', 'Cao lầu ở đây là nhất.', 'Thả đèn hoa đăng cầu may đi bạn.', 'Tường vàng chụp hình đẹp lắm.'],
  'ban-may': ['Lên đỉnh Fansipan thì đi cáp treo cho khoẻ.', 'Mùa này lúa chín vàng cả núi.', 'Vào nhà uống chén rượu ngô đã.', 'Trời lạnh, nhớ mặc ấm nhé.', 'Trên đỉnh có diều lượn đó, dám bay không?'],
  'doi-che': ['Búp chè sáng sớm là ngon nhất.', 'Đứng trên đồi nhìn ra tới Sài Gòn.', 'Cối xay gió này quay cả ngày.'],
  'san-bay': ['Muốn bay thì lấy chiếc máy bay đầu đường băng.', 'Giữ W cho nhanh rồi bấm Space là cất cánh.', 'Chuyến của mình hoãn rồi...'],
  'rung-thap': ['Tháp này xây cả ngàn năm trước.', 'Trong rừng có chim Lạc bằng vàng, người ta đồn vậy.', 'Đừng đi vào hang một mình nha.', 'Voi đá canh cổng tháp đó.'],
  'mien-tay': ['Ghé nhà uống nước dừa nghen!', 'Đi chợ nổi thì phải đi sớm.', 'Chèo ghe mệt mà vui.', 'Trời ơi, cầu khỉ mà cũng chạy qua được hả?', 'Lúa năm nay trúng mùa.'],
  bien: ['Nước mát lắm, xuống tắm đi!', 'Có mô tô nước đậu ngoài mé kìa.', 'Hải đăng tối quét đèn đẹp ghê.', 'Ăn hải sản nướng không?'],
  'dinh-tuyet': ['Giáng Sinh vui vẻ nha!', 'Trên đỉnh có xe trượt tuyết đó, lao xuống đã lắm.', 'Lạnh tê cả tai luôn!', 'Đắp người tuyết không?', 'Cây thông Noel tối lên đèn đẹp nhất thế giới.'],
  'cao-nguyen': ['Uống ly cà phê đã rồi đi đâu thì đi.', 'Cưỡi voi thì bước lên, voi hiền lắm.', 'Hồ Lắk xanh ngắt, đứng ngắm hoài không chán.', 'Tối có đánh cồng chiêng đó.', 'Thác Dray Nur đổ ầm ầm ngay đầu nguồn sông.'],
  'doi-cat': ['Lên xe bốn bánh mà phóng đồi cát nha!', 'Thanh long ở đây ngọt nhất.', 'Mấy cái quạt gió khổng lồ kia làm ra điện đó.', 'Giữa đồi cát có ốc đảo, tin không?'],
  cang: ['Tàu này đi mấy tháng mới về tới.', 'Đội mũ bảo hộ vào nha.', 'Hôm nay ba trăm thùng hàng cập bến.', 'Cẩu cao vậy mà có người trèo lên được đó.'],
  'dao-ngoc': ['Biệt thự ở đây đang bán đó, có tiền là mua được.', 'Hoàng hôn trên cầu đẹp mê.', 'Đi xe điện vòng quanh đảo cho mát.', 'Xuống bể bơi chút không?'],
  'dao-trang': ['Trung Thu ở đây ngày nào cũng có!', 'Mua cho bé cái đèn ông sao đi bạn.', 'Chú Cuội ngồi gốc đa kìa, thấy chưa?', 'Vô mê cung nhớ đánh dấu đường nha, tôi lạc cả tiếng đó.', 'Tối trăng sáng lên đẹp mê hồn.', 'Bánh nướng hay bánh dẻo?'],
  'dao-lua': ['Núi này lâu lâu lại ho một cái.', 'Đừng lại gần miệng núi lửa nha!'],
  'kinh-thanh': ['Trống điểm canh rồi, vô thành mau!', 'Muốn làm Trạng Nguyên thì gặp quan chủ khảo.', 'Ngựa trong thành cưỡi được đó, nhớ xin phép ngựa.', 'Chín cái đỉnh kia mỗi cái một dáng, đếm thử coi.', 'Đi chậm thôi, giày thêu dễ dơ lắm.', 'Nghe nói đêm đêm có bóng người trên mái điện...'],
  'the-thao': ['Pickleball vui lắm, mà đừng giẫm vô bếp!', 'Tui tập được một tuần, mua bảy cây vợt.', 'Máng trượt đó cao ba mét hai, đứng trên ngó xuống như cao ba chục.', 'Ném ba điểm: thả tay ngay vạch xanh là lưới kêu xoẹt.', 'Khởi động cổ chân đi bạn ơi!', 'Vua Góc Sân đánh cả buổi mà áo vẫn khô, tức ghê.'],
  'khung-long': ['Con cổ dài kia ăn hết một cây dương xỉ trong một bữa sáng!', 'Đừng mặc áo đỏ lại gần chuồng Bạo Chúa nghen.', 'Quét đất nhẹ tay thôi, xương trăm triệu năm đó.', 'Ba sừng cho cưỡi, nhưng nhớ khen nó đẹp trai.', 'Xe jeep safari chạy một vòng rưỡi, ai yếu tim đừng ngoái lại.', 'Trứng trong ổ mới rung một cái, tôi thề!'],
  'pho-bien': ['Tối đèn ống bật lên là khỏi ngủ luôn!', 'Ra cuối cầu tàu ngắm hoàng hôn đi, đẹp nhức nách.', 'Làm vài lượt bowling không? Thua bao nước mía.', 'Quán game bên đường giữa có tủ Xếp Gạch xịn lắm.', 'Khách sạn Trăng Mật cao nhất phố đó.', 'Đại lộ này chạy xe mui trần là hết bài.'],
  vinh: ['Đảo này nhỏ xíu mà có kho báu đó.', 'Cẩn thận đá ngầm nghen.', 'Tôm cá ở đây tươi rói.'],
};
export const linesFor = (r?: RegionId) => [...(LINES[r ?? 'pho-thi'] ?? []), ...common];
/** Bị người chơi đi bộ xô trúng. */
export const XO = ['Ơ kìa, đi đứng nhìn đường chứ!', 'Ui da!', 'Từ từ nào, chen gì dữ vậy!', 'Ấy, đụng trúng tui rồi!', 'Không sao, không sao.'];
export const SCARED = ['Ối trời ơi!', 'Chạy gì ghê vậy!', 'Nhìn đường chứ!', 'Hú hồn!', 'Từ từ thôi!'];
