/** Kinh Thành Mây Vàng: vị trí trong hoàng cung, đường ngựa chạy, bia bắn cung và đề thi Trạng Nguyên. */
export const KINH = { x: 812, z: -712, tuong: 58, hao: 70 };
/** Đường ngựa chạy quanh hoàng cung: hình vuông bo góc. */
export const DUA = { nua: 47, bo: 15 };
const THANG = 2 * (DUA.nua - DUA.bo), CUNG = (Math.PI / 2) * DUA.bo;
export const VONG_DAI = 4 * (THANG + CUNG);
/** Điểm và hướng trên đường ngựa sau khi đi `s` mét từ giữa cổng; `lech` là lệch sang phải. Chạy ngược chiều kim đồng hồ nhìn từ trên. */
export function duongNgua(s: number, lech = 0): { x: number; z: number; ry: number } {
  let q = (((s + THANG / 2) % VONG_DAI) + VONG_DAI) % VONG_DAI; const canh = Math.floor(q / (THANG + CUNG)); q -= canh * (THANG + CUNG);
  // Cạnh đầu: phía nam, đi từ tây sang đông.
  let x: number, z: number, a: number;
  if (q < THANG) { x = -THANG / 2 + q; z = DUA.nua; a = 0; } else { a = (q - THANG) / DUA.bo; x = THANG / 2 + Math.sin(a) * DUA.bo; z = DUA.nua - DUA.bo + Math.cos(a) * DUA.bo; }
  // Bên phải khi đi về đông là phía nam, tức bên ngoài vòng.
  x += Math.sin(a) * lech; z += Math.cos(a) * lech;
  for (let i = 0; i < canh; i++) [x, z] = [z, -x];
  const ry = Math.PI / 2 + a + (canh * Math.PI) / 2;
  return { x: KINH.x + x, z: KINH.z + z, ry: Math.atan2(Math.sin(ry), Math.cos(ry)) };
}
export const MA_QUAN = { x: 800, z: -660 };
export const BAN_CUNG = { vong: 2, nhanh: 9.5, ten: 62 };
export interface Bia { s: number; lech: number; cao: number; loai: 'bia' | 'den' | 'chay' }
/** Bia đặt hai bên đường: bia rơm, đèn lồng treo cao, bia chạy qua chạy lại. Vòng sau đổi chỗ. */
export function bayBia(vong: number): Bia[] {
  const out: Bia[] = [];
  for (let i = 0; i < 15; i++) {
    const trong = (i * 7 + vong * 3) % 5 < 2, k = (i * 5 + vong * 2) % 7;
    out.push({ s: 24 + i * ((VONG_DAI - 30) / 15), lech: trong ? -4.6 - (k % 3) * 0.7 : 5 + (k % 3) * 0.9, cao: k === 1 || k === 4 ? 3.4 + (k % 3) * 0.5 : 0, loai: k === 1 || k === 4 ? 'den' : k === 6 ? 'chay' : 'bia' });
  }
  return out;
}

export interface CauHoi { hoi: string; dung: string; sai: [string, string, string] }
export const DE_THI: CauHoi[] = [
  { hoi: 'Bánh chưng hình vuông tượng trưng cho gì theo truyện Lang Liêu?', dung: 'Đất', sai: ['Trời', 'Nước', 'Lửa'] },
  { hoi: 'Con vật nào trong mười hai con giáp của Việt Nam khác với Trung Quốc?', dung: 'Mèo thay cho thỏ', sai: ['Trâu thay cho hổ', 'Gà thay cho ngựa', 'Dê thay cho chó'] },
  { hoi: 'Tết Trung Thu rơi vào ngày nào âm lịch?', dung: 'Rằm tháng Tám', sai: ['Mùng năm tháng Năm', 'Rằm tháng Giêng', 'Mùng mười tháng Ba'] },
  { hoi: 'Giỗ Tổ Hùng Vương là ngày nào âm lịch?', dung: 'Mùng mười tháng Ba', sai: ['Rằm tháng Bảy', 'Mùng ba tháng Ba', 'Rằm tháng Tám'] },
  { hoi: '"Ăn quả nhớ kẻ..." gì?', dung: 'Trồng cây', sai: ['Bán quả', 'Tưới nước', 'Hái giùm'] },
  { hoi: '"Gần mực thì đen, gần đèn thì..." gì?', dung: 'Rạng', sai: ['Nóng', 'Chói', 'Tối'] },
  { hoi: 'Ai cưỡi ngựa sắt, nhổ tre đánh giặc Ân?', dung: 'Thánh Gióng', sai: ['Sơn Tinh', 'Thạch Sanh', 'An Dương Vương'] },
  { hoi: 'Trong truyện Sơn Tinh Thuỷ Tinh, sính lễ có voi mấy ngà?', dung: 'Chín ngà', sai: ['Hai ngà', 'Bảy ngà', 'Mười hai ngà'] },
  { hoi: 'Thủ đô của Việt Nam là thành phố nào?', dung: 'Hà Nội', sai: ['Huế', 'Đà Nẵng', 'Thành phố Hồ Chí Minh'] },
  { hoi: 'Đàn bầu có mấy dây?', dung: 'Một dây', sai: ['Hai dây', 'Bốn dây', 'Mười sáu dây'] },
  { hoi: 'Ngọn núi cao nhất Việt Nam tên là gì?', dung: 'Phan Xi Păng', sai: ['Bà Đen', 'Bạch Mã', 'Ba Vì'] },
  { hoi: 'Tác giả của Truyện Kiều là ai?', dung: 'Nguyễn Du', sai: ['Nguyễn Trãi', 'Hồ Xuân Hương', 'Nguyễn Khuyến'] },
  { hoi: 'Đêm giao thừa là đêm nào?', dung: 'Đêm cuối cùng của năm cũ', sai: ['Đêm mùng ba Tết', 'Đêm rằm tháng Giêng', 'Đêm ông Táo về trời'] },
  { hoi: 'Ông Táo cưỡi con gì về trời?', dung: 'Cá chép', sai: ['Rồng', 'Hạc', 'Ngựa'] },
  { hoi: 'Ông Táo về trời ngày nào tháng Chạp?', dung: 'Hai mươi ba', sai: ['Mười lăm', 'Ba mươi', 'Mùng một'] },
  { hoi: 'Múa rối nước vốn là trò của vùng nào?', dung: 'Đồng bằng Bắc Bộ', sai: ['Tây Nguyên', 'Mũi Cà Mau', 'Đảo Phú Quốc'] },
  { hoi: 'Nhã nhạc là loại nhạc biểu diễn ở đâu ngày xưa?', dung: 'Trong cung đình', sai: ['Ngoài chợ nổi', 'Trên nương rẫy', 'Dưới hầm mỏ'] },
  { hoi: 'Kinh thành Huế nằm bên con sông nào?', dung: 'Sông Hương', sai: ['Sông Hồng', 'Sông Hàn', 'Sông Tiền'] },
  { hoi: 'Vua nào dời đô từ Hoa Lư ra Thăng Long năm 1010?', dung: 'Lý Thái Tổ', sai: ['Lê Lợi', 'Quang Trung', 'Gia Long'] },
  { hoi: 'Ai đánh tan quân Nam Hán trên sông Bạch Đằng năm 938?', dung: 'Ngô Quyền', sai: ['Trần Hưng Đạo', 'Lý Thường Kiệt', 'Đinh Bộ Lĩnh'] },
  { hoi: 'Theo truyền thuyết, Lê Lợi trả gươm cho Rùa Vàng ở hồ nào?', dung: 'Hồ Hoàn Kiếm', sai: ['Hồ Tây', 'Hồ Ba Bể', 'Hồ Xuân Hương'] },
  { hoi: 'Hai Bà Trưng cưỡi con vật gì khi ra trận trong tranh dân gian?', dung: 'Voi', sai: ['Hổ', 'Trâu', 'Lạc đà'] },
  { hoi: 'Tranh Đông Hồ được in trên loại giấy nào?', dung: 'Giấy điệp', sai: ['Giấy bạc', 'Giấy than', 'Giấy nến'] },
  { hoi: '"Có công mài sắt, có ngày..." gì?', dung: 'Nên kim', sai: ['Nên kiếm', 'Mỏi tay', 'Hết sắt'] },
  { hoi: 'Câu đố: "Không chân, không tay, không cánh mà bay lên trời". Là gì?', dung: 'Khói', sai: ['Diều', 'Cá', 'Rắn'] },
  { hoi: 'Câu đố: "Càng cất lại càng thấy, không cất lại không thấy". Là gì?', dung: 'Cất nhà', sai: ['Cất tiền', 'Cất áo', 'Cất xe'] },
  { hoi: 'Một cái mâm có 5 bánh, ăn 2 lấy thêm 4 rồi chia đôi. Mỗi bên mấy bánh?', dung: '3 bánh rưỡi', sai: ['3 bánh', '4 bánh', '2 bánh rưỡi'] },
  { hoi: 'Trâu đen ăn cỏ, trâu trắng ăn gì?', dung: 'Cũng ăn cỏ', sai: ['Ăn cơm', 'Ăn mây', 'Không ăn gì'] },
  { hoi: 'Vừa gà vừa chó, bó lại cho tròn, ba mươi sáu con, một trăm chân chẵn. Có mấy con gà?', dung: '22 con gà', sai: ['14 con gà', '18 con gà', '20 con gà'] },
  { hoi: 'Một năm nhuận dương lịch có bao nhiêu ngày?', dung: '366 ngày', sai: ['364 ngày', '365 ngày', '384 ngày'] },
  { hoi: 'Hội Lim nổi tiếng với loại hát nào?', dung: 'Quan họ', sai: ['Cải lương', 'Ca Huế', 'Đờn ca tài tử'] },
  { hoi: 'Áo tứ thân thường đi cùng thứ gì trên đầu?', dung: 'Nón quai thao', sai: ['Mũ phớt', 'Mũ bảo hiểm', 'Vương miện'] },
  { hoi: 'Mai An Tiêm nổi tiếng nhờ trồng được quả gì?', dung: 'Dưa hấu', sai: ['Bưởi', 'Mít', 'Sầu riêng'] },
  { hoi: 'Chử Đồng Tử nên duyên với nàng công chúa nào?', dung: 'Tiên Dung', sai: ['Mỵ Nương', 'Mỵ Châu', 'Quỳnh Nga'] },
  { hoi: 'Vịnh Hạ Long thuộc tỉnh nào?', dung: 'Quảng Ninh', sai: ['Hải Phòng', 'Thanh Hoá', 'Khánh Hoà'] },
  { hoi: 'Người đỗ đầu kỳ thi Đình ngày xưa gọi là gì?', dung: 'Trạng nguyên', sai: ['Tú tài', 'Cử nhân', 'Thám hoa'] },
];
export const VONG_THI = [{ ten: 'Thi Hương', cau: 4, giay: 16 }, { ten: 'Thi Hội', cau: 4, giay: 13 }, { ten: 'Thi Đình', cau: 4, giay: 10 }];
export const QUAN_CHU_KHAO = { x: 838, z: -694 };
