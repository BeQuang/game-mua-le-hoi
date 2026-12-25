import type { RegionId } from './the-gioi.ts';

/** Địa danh thật mà mỗi vùng trong game mang tên: tỉnh thành theo 34 đơn vị từ 1/7/2025, vĩ độ và kinh độ để ghim lên bản đồ Việt Nam, làng nghề và trò chơi, lễ hội dân gian của vùng đó. */
export interface DiaDanh { tinh: string; /** [vĩ độ, kinh độ]. */ ghim: [number, number]; nghe: string; tro: string }
export const DIA_DANH: Partial<Record<RegionId, DiaDanh>> = {
  lang: { tinh: 'Hà Nội', ghim: [21.157, 105.469], nghe: 'nghề làm tương, chè lam', tro: 'chọi gà, đánh đu ngày hội làng' },
  'pho-thi': { tinh: 'Thành phố Hồ Chí Minh', ghim: [10.776, 106.701], nghe: 'xóm lồng đèn Phú Bình', tro: 'ô ăn quan, nhảy lò cò trong hẻm' },
  'pho-co': { tinh: 'Đà Nẵng', ghim: [15.877, 108.328], nghe: 'lồng đèn Hội An, gốm Thanh Hà, mộc Kim Bồng', tro: 'hô bài chòi' },
  'ban-may': { tinh: 'Lào Cai', ghim: [22.336, 103.844], nghe: 'thổ cẩm Tả Phìn', tro: 'đánh yến, hội roóng poọc ở Tả Van' },
  'doi-che': { tinh: 'Sơn La', ghim: [20.85, 104.64], nghe: 'nghề chè Mộc Châu', tro: 'ném pao, tó má lẹ, đánh quay' },
  'san-bay': { tinh: 'Thành phố Hồ Chí Minh', ghim: [10.818, 106.652], nghe: 'nghề trồng hoa kiểng Gò Vấp xưa', tro: 'thả diều' },
  'rung-thap': { tinh: 'Đà Nẵng', ghim: [15.764, 108.124], nghe: 'lụa Mã Châu', tro: 'múa Chăm bên tháp cổ' },
  'mien-tay': { tinh: 'Cần Thơ', ghim: [10.006, 105.745], nghe: 'bánh tráng Thuận Hưng, đan lưới Thơm Rơm', tro: 'đua ghe ngo' },
  bien: { tinh: 'Thành phố Hồ Chí Minh', ghim: [10.345, 107.085], nghe: 'nghề biển Bến Đá', tro: 'lễ hội Nghinh Ông Thắng Tam' },
  vinh: { tinh: 'Quảng Ninh', ghim: [20.91, 107.18], nghe: 'nuôi cấy ngọc trai, đóng thuyền nan Quảng Yên', tro: 'đua thuyền chải' },
  'dinh-tuyet': { tinh: 'Lạng Sơn', ghim: [21.85, 106.97], nghe: 'nấu rượu Mẫu Sơn của người Dao', tro: 'cướp đầu pháo hội Kỳ Cùng – Tả Phủ' },
  'cao-nguyen': { tinh: 'Đắk Lắk', ghim: [12.68, 108.04], nghe: 'thổ cẩm Ê Đê, ủ rượu cần', tro: 'cồng chiêng, đi cà kheo' },
  'doi-cat': { tinh: 'Lâm Đồng', ghim: [10.95, 108.3], nghe: 'nước mắm Phan Thiết', tro: 'đua thuyền sông Cà Ty' },
  cang: { tinh: 'Hải Phòng', ghim: [20.865, 106.68], nghe: 'tạc tượng, múa rối cạn Bảo Hà', tro: 'chọi trâu Đồ Sơn' },
  'dao-ngoc': { tinh: 'An Giang', ghim: [10.22, 103.96], nghe: 'nhà thùng nước mắm Phú Quốc', tro: 'lắc thúng, câu mực đêm' },
  'dao-lua': { tinh: 'Quảng Ngãi', ghim: [15.38, 109.12], nghe: 'trồng tỏi Lý Sơn', tro: 'đua thuyền tứ linh' },
  'dao-trang': { tinh: 'Tuyên Quang', ghim: [21.82, 105.21], nghe: 'đèn Trung thu Thành Tuyên, lanh Lùng Tám', tro: 'rước đèn khổng lồ' },
  'thuy-cung': { tinh: 'Khánh Hoà', ghim: [12.17, 109.3], nghe: 'nghề khai thác yến sào', tro: 'lễ hội cầu ngư' },
  'vu-tru': { tinh: 'Hà Nội', ghim: [21.01, 105.53], nghe: 'quạt giấy Chàng Sơn, chè lam Thạch Xá', tro: 'rối nước làng Phú Hoà ở Thạch Thất' },
  phim: { tinh: 'Hà Nội', ghim: [21.11, 105.87], nghe: 'múa rối nước Đào Thục', tro: 'bắn nỏ hội Cổ Loa' },
  'kinh-thanh': { tinh: 'Huế', ghim: [16.469, 107.579], nghe: 'nón lá, hoa giấy Thanh Tiên, tranh làng Sình', tro: 'đổ xăm hường, bài vụ, vật làng Sình' },
  'pho-bien': { tinh: 'Khánh Hoà', ghim: [12.245, 109.195], nghe: 'trầm hương, yến sào', tro: 'lễ hội Tháp Bà' },
  'khung-long': { tinh: 'Ninh Bình', ghim: [20.32, 105.61], nghe: 'thêu Văn Lâm, đá mỹ nghệ Ninh Vân', tro: 'đánh mảng, bắn nỏ của người Mường' },
  'the-thao': { tinh: 'Hải Phòng', ghim: [20.73, 107.05], nghe: 'nước mắm Cát Hải', tro: 'đua thuyền rồng' },
  'do-thi-moi': { tinh: 'Thành phố Hồ Chí Minh', ghim: [10.772, 106.722], nghe: 'dệt chiếu, trồng rau ven sông xưa', tro: 'thả diều bên bờ sông' },
  hang: { tinh: 'Quảng Trị', ghim: [17.457, 106.287], nghe: 'nón lá Ba Đồn', tro: 'đua thuyền Lệ Thuỷ' },
};
