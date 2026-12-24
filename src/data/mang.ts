/** MẠNG XÃ HỘI "Buôn Làng": bài tự đăng khi người chơi làm chuyện gì đó, người theo dõi, bài của bà con. */
export type BaiId = 'truyen' | 'dua' | 'vung' | 'xe' | 'nha' | 'ca' | 'giup' | 'phu' | 'doc' | 'thoat' | 'ngoc' | 'thu' | 'anh' | 'phat' | 'tro' | 'pha-le' | 'phim' | 'vu';
/** Mỗi loại bài: lời đăng (`{v}` là tên riêng), người theo dõi được thêm, vài lời bình. */
export const BAI: Record<BaiId, { loi: string[]; fan: number; binh: string[] }> = {
  truyen: { loi: ['Vừa trải qua "{v}". Kể ra chắc không ai tin!', '"{v}": xong. Chân run mà miệng cười.'], fan: 90, binh: ['Trưởng làng: Giỏi lắm con!', 'Bà Tám: Kể lại từ đầu coi, tui pha trà rồi nè.', 'Bé Na: Cho con đi với lần sau nha!'] },
  dua: { loi: ['Có mặt trên bục ở {v}! Gió tạt rát cả mặt.', 'Hôm nay ở {v}, đối thủ chỉ thấy đèn hậu của mình.'], fan: 45, binh: ['Bảy Lì: Vào cua còn non lắm con ơi.', 'Tèo: Xe gì mà bốc dữ vậy?', 'Tám Tốc Độ: Ghé gara tui độ thêm đi!'] },
  vung: { loi: ['Lần đầu đặt chân tới {v}. Đẹp muốn xỉu!', 'Check-in {v}. Ai rảnh ra đây chơi!'], fan: 20, binh: ['Mây: Bữa nào rủ mình với!', 'Cô Út: Nhớ mua quà về nghen.', 'Hùng: Đi làm hay đi chơi vậy?'] },
  xe: { loi: ['Về nhà mới: {v}. Rửa xe xong mới dám chụp.', 'Hết sạch tiền rồi, bù lại có {v}!'], fan: 35, binh: ['Chú Ba: Nhớ thay nhớt nha cháu.', 'Tuấn: Cho em ngồi thử một vòng!'] },
  nha: { loi: ['Từ hôm nay mình là chủ của {v}!', 'Ký giấy xong rồi. {v} mời bà con ghé chơi!'], fan: 70, binh: ['Bà Mận: Còn trẻ mà giỏi quá.', 'Đại gia Hội An: Chào hàng xóm mới.'] },
  ca: { loi: ['Lần đầu câu được {v}. Tay còn tanh nè!', '{v} cắn câu! Suýt nữa bị kéo xuống nước.'], fan: 14, binh: ['Lão Ngư: Ta từng câu con lớn gấp ba.', 'Ông Bảy: Kho tiêu là nhất.'] },
  giup: { loi: ['Giữa đường gặp chuyện, giúp được ai thì giúp thôi.', 'Hôm nay làm được một việc nhỏ, vui cả ngày.'], fan: 40, binh: ['Bác Năm: Người đâu mà dễ thương.', 'Cô Lành: Phải chi ai cũng vậy.'] },
  vu: { loi: ['Tối qua mình bận chút việc. Việc tên là "{v}".', '"{v}": kế hoạch hoàn hảo, trừ mấy chỗ không hoàn hảo.'], fan: 70, binh: ['Bông thợ máy: Suỵt! Ai cho đăng vậy trời.', 'Đại uý Thắng: Tôi thấy bài này rồi nha.', 'Tèo: Phần của tui đâu?'] },
  phu: { loi: ['Nghe được một chuyện hay: "{v}".', '"{v}". Ai rảnh ngồi xuống mình kể cho nghe.'], fan: 35, binh: ['Người kể chuyện: Đúng rồi, chuyện phải được kể lại.', 'Bà Tám: Sao tui chưa nghe vụ này?'] },
  doc: { loi: ['Bay {v} mét! Bụng còn để lại trên dốc.', '{v} mét trên không. Cảm giác như chim Lạc.'], fan: 16, binh: ['Bé Na: Bay nữa đi!', 'Bác Tư: Trời đất ơi, coi chừng té!'] },
  thoat: { loi: ['Xin lỗi mấy chú công an, cháu hứa không chạy ẩu nữa.', 'Tắt đèn, trốn trong hẻm, nín thở... rồi thoát!'], fan: 25, binh: ['Công an phường: Chúng tôi có đọc bài này nha.', 'Tèo: Dạy em với!'] },
  phat: { loi: ['Đóng phạt xong ví nhẹ hẳn. Lái xe nhớ nhường người đi bộ nha bà con.'], fan: 6, binh: ['Công an phường: Cảm ơn bạn đã chấp hành.'] },
  ngoc: { loi: ['Mò được {v} dưới Vịnh Thuỷ Cung!', 'Nín thở gần xỉu mới lấy được {v}.'], fan: 22, binh: ['Út Lục Bình: Bơi giỏi dữ!', 'Vua Thuỷ Tề: Trẫm cũng có xài mạng đó nha.'] },
  phim: { loi: ['Vừa đóng xong cảnh "{v}". Tự làm hết, không cần kỹ xảo!', 'Hậu trường cảnh "{v}": tim vẫn còn đập thình thịch.'], fan: 30, binh: ['Đạo diễn Khuya: Diễn vậy mới là diễn!', 'Bé Na: Con cũng muốn đóng phim!', 'Anh Hải: Coi chừng trật giò nha.'] },
  'pha-le': { loi: ['Nhặt được pha lê trên MẶT TRĂNG. Không phải ghép hình đâu nha!', 'Gửi bà con chút ánh sáng từ Mặt Trăng.'], fan: 45, binh: ['Chú Cuội: Ủa, nhà cũ của ta kìa!', 'Giáo sư Cốc: Tín hiệu rất tốt, về ăn cơm.', 'Bé Na: Có gặp chị Hằng không?'] },
  thu: { loi: ['Nhà mình có thành viên mới: {v}!', 'Ai cũng hỏi {v} chứ không ai hỏi mình.'], fan: 60, binh: ['Bé Na: Cho con vuốt một cái!!!', 'Chị Mai: Dễ thương xỉu.'] },
  anh: { loi: ['Một tấm ở {v}. Không chỉnh màu nha.', '{v} hôm nay đẹp quá, phải chụp liền.'], fan: 30, binh: ['Chị Hoa: Tấm này in ra treo được đó.', 'Minh: Góc này ở đâu chỉ mình với!', 'Cậu Ba Đờn: Nhìn hình mà nghe ra tiếng nhạc.'] },
  tro: { loi: ['Kỷ lục mới trò {v}! Ai dám thách đấu?', '{v}: lần này điểm cao nhất từ trước tới giờ.'], fan: 14, binh: ['Hùng: Ngày mai tui phá kỷ lục đó.', 'Thỏ Ngọc: Chưa bằng tui đâu.'] },
};
/** Mốc người theo dõi và tiền nhãn hàng tài trợ. */
export const MOC: [number, number, string][] = [[100, 10, 'Trà đá vỉa hè'], [500, 20, 'Bánh mì Cô Ba'], [2000, 40, 'Gara Tám Tốc Độ'], [10000, 80, 'Nước mắm Đảo Ngọc'], [50000, 150, 'Hãng bay Cánh Cò']];
/** Giãn cách giữa hai lần tự đăng ảnh, tính bằng giây chơi. */
export const ANH_CHO = 90;
/** Bài của bà con, mỗi ngày lấy ra vài bài. */
export const BA_CON: [string, string, number][] = [
  ['Bà Tám', 'Ai thấy con gà trống nhà tui đâu không? Nó đi từ sáng, chắc lại ra đình coi múa lân.', 214], ['Bác Tư', 'Phở hôm nay hầm xương mười hai tiếng. Hết sớm ráng chịu nha bà con.', 640], ['Hùng tiệm net', 'Máy số 3 sửa xong rồi. Đừng đập bàn phím nữa.', 98],
  ['Công an phường', 'Tuần này đã nhắc nhở 47 xe chạy quá tốc độ, trong đó có một con voi.', 1890], ['Tám Tốc Độ', 'Độ máy cấp ba giảm giá... à thôi, không giảm. Nhưng mà bốc lắm.', 377], ['Mây', 'Sáng nay Bản Mây có biển mây luôn. Dậy sớm là thấy.', 1204],
  ['Cậu Ba Đờn', 'Đêm nay đàn ở Chùa Cầu, ai mến thì ghé nghe.', 733], ['Chị Mai cà phê', 'Có bạn uống bốn ly rồi chạy bộ một vòng thế giới. Xin đừng bắt chước.', 512], ['Chú Cuội', 'Nhắc lại lần nữa: KHÔNG tưới nước rửa chén vô gốc đa.', 3051],
  ['Ông già Noel', 'Tuần lộc đi lạc hai con. Ai thấy báo giùm, hậu tạ bằng quà.', 2210], ['Lão Ngư', 'Hôm qua gặp cá mặt quỷ. Nó cũng chụp hình tui.', 905], ['Bé Na', 'Con được mười điểm Tập làm văn, đề là "Tả con trâu". Con tả nghé Sữa.', 1502],
  ['Hãng bay Cánh Cò', 'Hành khách vui lòng không nhảy dù khi chưa tới nơi. Xin cảm ơn.', 1660], ['Đỉnh Cờ', 'Hôm nay gió cấp 6, thả diều người vẫn mở cửa, tim yếu xin ở nhà.', 288], ['Dì Năm Chợ Nổi', 'Khóm ngọt, ghe thứ ba từ cây cầu đếm vô. Mua ba tặng nụ cười.', 431],
  ['Bà Nguyệt', 'Dinh nhà tôi có mê cung. Vào thì dễ. Tôi nói vậy thôi.', 1999], ['Chị Hằng', 'Ở cung trăng không có sóng điện thoại, chị dời xuống đây là có lý do hết.', 4120], ['Vua Thuỷ Tề', 'Ai làm rớt nón lá xuống vịnh thì xuống nhận, trẫm giữ được 214 cái.', 2875],
  ['Dự báo thời tiết', 'Ngày mai trời nắng, hoặc mưa, hoặc sương mù. Mời bà con đón xem.', 340], ['Thầy đồ', 'Cho chữ miễn phí. Chữ xấu là do giấy.', 612], ['Anh Sáu Lặn', 'Lặn xuống nhớ ngoi lên. Kinh nghiệm hai mươi năm đó.', 770], ['Y Điêu', 'Voi nhà mình mới học lùi. Bà con đứng phía sau xin tránh.', 1111],
];
/** Người đi đường nhận ra người nổi tiếng. */
export const NOI_TIENG = ['Ủa, bạn trên Buôn Làng đúng không? Cho mình chụp chung một tấm!', 'Trời ơi người nổi tiếng kìa! Mình theo dõi bạn lâu rồi đó.', 'Bài bữa trước bạn đăng cả nhà mình coi cười quá trời.', 'Ngoài đời nhìn giống trong hình ghê!'];
