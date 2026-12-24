/** Nhà Truyền Thống ở Phố Thị: mỗi mục khám phá có một bệ trưng bày, đi càng nhiều nhà càng đầy. */
export const BAO_TANG = { x: 386, z: 88, /** Cao độ nền đất và sàn gạch. */ dat: 2.8, san: 3.3, w: 30, d: 20 };
/** Bệ trưng bày theo đúng thứ tự trong `tienDo`: mô hình, cỡ so với bệ, màu. */
export const HIEN_VAT: { m: string; mau?: string; loi: string }[] = [
  { m: 'trong-dong', loi: 'Chiếc trống mở đầu câu chuyện của bạn.' },
  { m: 'den-ong-sao', loi: 'Quà của những người lạ bạn từng giúp.' },
  { m: 'ruong-bau', loi: 'Rương này từng nằm sau cánh cửa sắt. Đừng hỏi ai mở.' },
  { m: 'khinh-khi-cau', loi: 'Khinh khí cầu đã ngắm hết các vùng đất.' },
  { m: 'chim-lac', loi: 'Chim Lạc vàng, bay khỏi mặt trống từ ngàn năm trước.' },
  { m: 'xe-may', mau: '#e23b3b', loi: 'Chiếc xe đã thắng những cuộc đua đầu tiên.' },
  { m: 'xe-dia-hinh', mau: '#ff9a3c', loi: 'Nó nhớ hết từng con dốc.' },
  { m: 'may-quay', loi: 'Mọi tấm ảnh đẹp đều bắt đầu từ một lần dừng lại.' },
  { m: 'ca-chep', mau: '#ff7a2f', loi: 'Cá chép đang tập hoá rồng.' },
  { m: 'trai-ngoc', loi: 'Mò từ đáy Vịnh Thuỷ Cung.' },
  { m: 'bong-da', loi: 'Quả bóng của mọi trò vui.' },
  { m: 'biet-thu', loi: 'Mô hình cơ ngơi của bạn, đo từng viên gạch.' },
  { m: 'den-phim', loi: 'Đèn trường quay đêm đóng cảnh khó nhất.' },
  { m: 'mu-canh-chuon', loi: 'Chiếc mũ quý nhất trong tủ đồ.' },
  { m: 'nhu-vang', loi: 'Gõ nhẹ vào, tiếng vang như chuông chùa.' },
  { m: 'pha-le-trang', loi: 'Pha lê mang về từ Mặt Trăng, đêm vẫn tự sáng.' },
  { m: 'thu-nghe-than', loi: 'Tượng Nghê canh nhà, tặng những người bạn bốn chân.' },
  { m: 'lan-dau', loi: 'Mỗi gương mặt là một cuộc đời đã sống thử.' },
  { m: 'xe-dap', mau: '#4b86c2', loi: 'Xe của một bác bạn từng dừng lại giúp giữa đường.' },
  { m: 'dien-thoai-ban', loi: 'Máy quay số của làng, trong danh bạ toàn bạn chí cốt.' },
  { m: 'vit-khong-lo', loi: 'Tượng vịt thu nhỏ, nhắc bà con luôn thủ sẵn súng nước.' },
];
/** Chỗ đặt bệ, tính từ giữa nhà: mười bệ vách sau, ba bệ mỗi bên, năm bệ hai bên cửa. */
export const BE: [number, number, number][] = [
  ...Array.from({ length: 10 }, (_, i): [number, number, number] => [-12.6 + i * 2.8, -8.5, 0]),
  ...[-4.4, 0, 4.4].map((z): [number, number, number] => [13.4, z, -Math.PI / 2]), ...[4.4, 0, -4.4].map((z): [number, number, number] => [-13.4, z, Math.PI / 2]),
  ...[12.6, 8.4, 5.4, -8.4, -12.6].map((x): [number, number, number] => [x, 8.5, Math.PI]),
];
/** Mốc phần trăm và tiền thưởng của Cô Lan thuyết minh. */
export const MOC = [{ p: 5, xu: 10 }, { p: 15, xu: 25 }, { p: 30, xu: 50 }, { p: 50, xu: 90 }, { p: 70, xu: 150 }, { p: 85, xu: 220 }, { p: 100, xu: 500 }];
/** Tới mốc này thì được làm Nhà Sử Học. */
export const MOC_NGUOI = 3;
/** Đêm hiện vật chạy trốn. */
export const SONG = { con: 10, giay: 60, xa: 6.5, toc: 4.1, tam: 1.5 };
