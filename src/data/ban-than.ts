import type { XeId } from './xe.ts';

/** BẠN THÂN ngoài đời: hỏi thăm, rủ đi chơi đúng chỗ họ thích thì thêm tim; đủ hai tim thì gọi nhờ được. Thêm người, sửa lời thoại ở đây. Tên phải có trong VAI của `cot-truyen.ts`. */
export interface BanThan {
  id: string; ten: string; nghe: string; at: [number, number]; mau: string;
  /** Lời làm quen. */
  chao: string[];
  /** Câu hỏi thăm mỗi ngày: họ hỏi gì, bạn đáp sao, họ nói lại, hợp ý hay không. */
  hoi: { hoi: string; chon: [string, string, 0 | 1][] }[];
  /** Chỗ rủ đi: trò chơi nào, có thích không. */
  di: [string, 0 | 1][];
  /** Chuyện kể dọc đường. */
  noi: string[];
  vui: string; chan: string;
  giup: { ten: string; note: string; loi: string; cho: number } & ({ k: 'xe'; xe: XeId } | { k: 'nhanh' | 'sao' | 'bay' | 'tieng' | 'hat' } | { k: 'xu'; xu: number });
}
export const TIM_DAY = 10, TIM_NHO = 4, QUA_CHI_COT = 60;
export const BAN_THAN: BanThan[] = [
  { id: 'teo', ten: 'Tèo Giao Hàng', nghe: 'Shipper nhanh nhất Phố Thị', at: [330, -13], mau: '#e8590c', chao: ['Ủa, người giúp em bữa trước nè! Lưu số em đi, có gì cứ gọi.', 'Em chạy cả ngày mà không có ai đi ăn chung hết. Bữa nào rảnh rủ em đi chơi nha, mấy trò có tốc độ là em mê!'], hoi: [
    { hoi: 'Bữa nay em giao trễ có hai phút mà bị khách la quá trời. Buồn ghê.', chon: [['Hai phút thôi mà, em chạy an toàn là được rồi', 'Dạ... nghe vậy em nhẹ cả người. Má em cũng nói y chang.', 1], ['Mai mốt chạy nhanh hơn đi', 'Dạ... mà em sợ té lắm.', 0]] },
    { hoi: 'Đố anh chị biết giao món gì khó nhất?', chon: [['Bánh kem ba tầng', 'Trúng phóc! Bữa đó em chạy như rước dâu vậy đó.', 1], ['Bàn ghế', 'Nặng thôi chớ không khó. Bánh kem mới run tay nè.', 0]] },
    { hoi: 'Em đang để dành tiền mua xe mới. Hay là thôi, dẫn má đi Đảo Ngọc chơi?', chon: [['Dẫn má đi đi, xe tính sau', 'Em cũng nghĩ vậy! Má em chưa thấy biển bao giờ.', 1], ['Mua xe chớ, làm ăn mà', 'Ừa... để em tính thêm.', 0]] }],
    di: [['tau-luon', 1], ['xe-goong', 1], ['co-tuong', 0], ['bida', 0], ['lo-to', 0]], noi: ['Để em chỉ đường tắt cho, em thuộc hết hẻm ở đây.', 'Bữa có con vịt nó chặn xe em đòi bánh mì. Em đưa luôn, sợ mà!', 'Đi chơi mà không phải canh giờ giao hàng, sướng ghê.'], vui: 'Trời ơi đã quá! Tim em còn nhảy lô tô nè.', chan: 'Dạ vui... mà ngồi yên lâu quá em ngứa chân.',
    giup: { ten: 'Trà sữa hoả tốc', note: 'Tèo giao ly trà sữa, bạn chạy bộ nhanh hơn 45% trong hai phút', loi: 'Trà sữa tới! Uống xong chạy còn nhanh hơn xe em luôn.', cho: 240, k: 'nhanh' } },
  { id: 'kim-sa', ten: 'Kim Sa', nghe: 'Người rao lô tô', at: [370, 158], mau: '#e0338a', chao: ['Anh chị ơi! Con mấy, con mấy gì đây... con người dễ thương nè!', 'Em lưu số rồi đó nghen. Em thích chỗ nào có tiếng nhạc, tiếng gõ, tiếng người cười.'], hoi: [
    { hoi: 'Em mới viết câu rao mới: "Con chi nó rớt cái đùng, không sao đứng dậy phủi mông đi liền". Được hông?', chon: [['Hay quá, rao tối nay luôn đi!', 'Hì hì, vậy em để dành cho con số không!', 1], ['Nghe hơi kỳ', 'Ừm... để em sửa lại.', 0]] },
    { hoi: 'Lâu lâu em vẫn sợ mở miệng ra không có tiếng.', chon: [['Lúc đó cứ nhìn xuống, có người đang đợi em mà', 'Ừ hén. Bà ngoại cũng nói rao là để biết có người ở đây.', 1], ['Đừng nghĩ tới nữa', 'Em cũng ráng vậy đó.', 0]] },
    { hoi: 'Nếu được đi hát ở xa, anh chị nghĩ em nên đi hông?', chon: [['Đi đi, rồi về kể cho cả hội nghe', 'Vậy em đi! Mà rằm nào em cũng về.', 1], ['Ở đây vui rồi mà', 'Dạ, ở đây cũng vui thiệt.', 0]] }],
    di: [['karaoke', 1], ['dan-da', 1], ['bong-xe', 0], ['cau-hang', 0], ['gon', 0]], noi: ['Gió lùa qua cửa xe nghe y như tiếng sáo vậy đó.', 'Hồi em mất tiếng, em mới biết cái phố này nhiều âm thanh ghê.', 'Anh chị có hay hát lúc lái xe hông? Có hả? Hát đi!'], vui: 'Vui quá trời! Để em làm câu rao về bữa nay luôn.', chan: 'Cũng vui, mà chỗ này hơi im hén.',
    giup: { ten: 'Rao giùm một tiếng', note: 'Kim Sa rao khắp phố, chuyến chở khách kế tiếp được trả công cao nhất', loi: 'Bà con ơi! Ai cần đi đâu thì gọi người này nè, lái êm nhất phố luôn đó!', cho: 420, k: 'hat' } },
  { id: 'bong', ten: 'Bông thợ máy', nghe: 'Thợ máy sửa được mọi thứ trừ trái tim', at: [334, 22], mau: '#ff8a5a', chao: ['A, phi hành gia nghiệp dư! Tôi đang nghỉ phép dưới đất nè.', 'Lưu số tôi đi. Tôi khoái cái gì có bánh xe, có động cơ, có mùi dầu máy.'], hoi: [
    { hoi: 'Nghe thử tiếng máy này coi: "tạch tạch xì". Bệnh gì?', chon: [['Hở bu gi', 'Giỏi! Qua đây làm thợ phụ cho tôi đi.', 1], ['Hết xăng', 'Hết xăng thì nó im re rồi bạn ơi!', 0]] },
    { hoi: 'Ai cũng nói con gái mà làm thợ máy gì. Bạn thấy sao?', chon: [['Xe chạy được là nhờ tay nghề, có hỏi ai sửa đâu', 'Câu đó để tôi khắc lên cờ lê!', 1], ['Kệ họ đi', 'Ừ thì kệ. Kệ riết quen rồi.', 0]] },
    { hoi: 'Tôi đang tính gắn cánh cho xe lam.', chon: [['Làm đi, tôi lái thử cho!', 'Bạn nói đó nghen! Nhớ mang theo dù.', 1], ['Thôi đi bà ơi', 'Hứ. Hồi đó người ta cũng nói vậy với tên lửa.', 0]] }],
    di: [['bong-xe', 1], ['cau-hang', 1], ['karaoke', 0], ['dan-da', 0], ['lo-to', 0]], noi: ['Xe này kêu hơi lạ nghen. Lát tôi coi cho.', 'Trên trăng yên lắm. Yên tới nỗi tôi nhớ cả tiếng còi kẹt xe.', 'Cua đẹp! Mà vô số hơi trễ.'], vui: 'Đã tay thiệt chớ! Lần sau để tôi độ máy trước rồi chơi.', chan: 'Không có động cơ gì hết trơn. Tôi ngồi mà buồn ngủ.',
    giup: { ten: 'Mượn xe đua', note: 'Bông chạy chiếc Tia Chớp tới cho bạn mượn', loi: 'Xe tới rồi! Trầy một vết là rửa xe cho tôi một tháng nha.', cho: 240, k: 'xe', xe: 'xe-the-thao' } },
  { id: 'co-truong', ten: 'Cơ trưởng Cánh Cò', nghe: 'Bay ba mươi năm, chưa lạc lần nào', at: [407, -241], mau: '#3a7fc4', chao: ['Chào bạn đồng hành. Trên trời thì tôi rành, dưới đất tôi hay đi lạc lắm.', 'Có số tôi rồi đó. Tôi thích chỗ cao, chỗ thoáng, chỗ nào ngắm được đường chân trời.'], hoi: [
    { hoi: 'Bữa nay trời trong, bay ngang làng tôi thấy cả sân phơi. Bạn đoán coi người ta phơi gì?', chon: [['Bánh tráng', 'Đúng rồi! Nhìn từ trên xuống y như ai rải bạc cắc.', 1], ['Quần áo', 'Cũng có, mà ít hơn bánh tráng.', 0]] },
    { hoi: 'Con gái tôi nói tôi ở trên trời nhiều hơn ở nhà.', chon: [['Bữa nào chở nó bay cùng một chuyến đi', 'Ý hay! Ghế phụ còn trống mà tôi không nghĩ ra.', 1], ['Công việc mà chú', 'Ừ... công việc.', 0]] },
    { hoi: 'Sắp có giông. Bay hay hoãn?', chon: [['Hoãn, trễ còn hơn liều', 'Nói như phi công thứ thiệt.', 1], ['Bay luôn cho lẹ', 'Vậy là tôi không cho bạn cầm lái rồi.', 0]] }],
    di: [['duong-may', 1], ['gon', 1], ['nha-ma', 0], ['xe-goong', 0], ['cuop-co', 0]], noi: ['Đường dưới này nhiều đèn đỏ quá. Trên trời đâu có đèn nào.', 'Bạn thấy đám mây kia không? Hình con trâu. Mai chắc có mưa.', 'Mỗi lần hạ cánh, tôi đều nhìn coi nhà nào còn sáng đèn.'], vui: 'Đẹp như một cú hạ cánh êm. Cảm ơn bạn.', chan: 'Ờm... chỗ này không có cửa sổ hén.',
    giup: { ten: 'Trực thăng tới đón', note: 'Cơ trưởng thả chiếc Chuồn Chuồn ngay cạnh bạn', loi: 'Chuồn Chuồn đã đáp. Chúc bạn một chuyến bay êm.', cho: 300, k: 'xe', xe: 'truc-thang' } },
  { id: 'thang', ten: 'Đại uý Thắng', nghe: 'Công an Phố Thị, mê kem', at: [440, -88], mau: '#5f8f4a', chao: ['À, người hay chạy lố tốc độ đây mà. Bữa nay tôi nghỉ, khỏi trốn.', 'Lưu số tôi đi. Nói nhỏ nghen, tôi khoái mấy trò rượt bắt với súng nước lắm.'], hoi: [
    { hoi: 'Nói thiệt coi, tuần này vượt đèn đỏ mấy lần?', chon: [['Dạ... có một lần, em xin lỗi', 'Thật thà vậy là tốt. Lần sau dừng lại nghen.', 1], ['Dạ không có lần nào!', 'Camera nói khác đó.', 0]] },
    { hoi: 'Có đứa nhỏ lạc ở chợ, nó chỉ nhớ nhà có cây ổi. Kiếm sao đây?', chon: [['Dắt nó đi vòng vòng, thấy cây quen nó nhận ra', 'Tôi làm đúng vậy đó! Hai tiếng, ăn ba cây kem.', 1], ['Đợi ba má nó tới', 'Đợi thì cũng được, mà nó khóc quá trời.', 0]] },
    { hoi: 'Làm nghề này, bữa nào không ai gọi là bữa đó vui.', chon: [['Chúc anh thất nghiệp dài dài!', 'Ha ha! Lời chúc hay nhất trong năm.', 1], ['Vậy có buồn không?', 'Có trà đá là hết buồn.', 0]] }],
    di: [['sung-nuoc', 1], ['cuop-co', 1], ['duong-may', 0], ['bida', 0], ['tien-len', 0]], noi: ['Bốn mươi thôi. Tôi ngồi đây mà bạn cũng dám vậy hả?', 'Xe kia đậu sai kìa. Thôi, bữa nay tôi nghỉ, tôi không thấy.', 'Hồi nhỏ tôi toàn làm kẻ cướp, chưa bao giờ được làm công an.'], vui: 'Ướt hết quân hàm mà vui dữ! Đừng kể ai nghe.', chan: 'Cũng được. Mà tôi ngồi không quen, cứ muốn đứng dậy đi tuần.',
    giup: { ten: 'Xin tha một lần', note: 'Đại uý gọi bộ đàm, mọi xe tuần tra thôi đuổi bạn', loi: 'Alo các đội, người này tôi biết. Để tôi nhắc nhở riêng.', cho: 420, k: 'sao' } },
  { id: 'di-tu', ten: 'Dì Tư', nghe: 'Chủ nông trại, nuôi trâu biết bay', at: [-490, -128], mau: '#7a5a9a', chao: ['Con hả? Vô đây ngồi, dì mới luộc khoai xong nè.', 'Số dì đây. Có đi chơi thì rủ dì với, dì thích mấy trò hồi xưa trong làng á.'], hoi: [
    { hoi: 'Con ăn gì chưa?', chon: [['Dạ chưa, dì cho con ăn ké', 'Vậy mới phải! Ngồi xuống, dì dọn liền.', 1], ['Dạ rồi', 'Rồi cũng ăn thêm miếng nữa cho dì vui.', 0]] },
    { hoi: 'Con trâu đực bữa nay cứ nhìn lên trời, chắc nó nhớ cái mâm bay.', chon: [['Để con nhờ Tí Sao ghé thăm nó', 'Trời, con tính chu đáo ghê.', 1], ['Trâu mà biết nhớ gì dì', 'Nhớ chớ con! Nó nhớ dai hơn dì.', 0]] },
    { hoi: 'Năm nay lúa trúng mà giá rớt. Dì tính bớt vài công ruộng.', chon: [['Dì trồng thêm sen, hái bông bán cũng được mà', 'Ờ hén! Mà sen thì đẹp nữa.', 1], ['Thôi nghỉ cho khoẻ dì ơi', 'Nghỉ thì ai cho trâu ăn con.', 0]] }],
    di: [['nem-con', 1], ['dap-nieu', 1], ['tau-luon', 0], ['bida', 0], ['nha-ma', 0]], noi: ['Từ từ thôi con, dì ôm rổ trứng đó.', 'Khúc này hồi xưa toàn ruộng. Giờ nhà không là nhà.', 'Con lái xe êm hơn thằng cháu dì nhiều.'], vui: 'Lâu lắm rồi dì mới cười đau cả bụng vậy đó con!', chan: 'Dì chóng mặt quá con ơi. Lần sau mình chơi trò nào dưới đất nghen.',
    giup: { ten: 'Bán giùm mớ nông sản', note: 'Dì Tư chia cho bạn 16 xu tiền rau', loi: 'Nè, phần của con đó. Đừng có cãi, cầm đi!', cho: 600, k: 'xu', xu: 16 } },
  { id: 'co', ten: 'Cồ', nghe: 'Đại ca Vịt Vàng, giờ bán vé công viên', at: [-300, 296], mau: '#e0a800', chao: ['Quạc! À nhầm, chào cậu. Tật cũ khó bỏ.', 'Số tôi nè. Rủ tôi đi mấy chỗ vui vui, có đu quay có quà cáp là tôi mềm lòng liền.'], hoi: [
    { hoi: 'Anh em vịt đòi tăng lương bằng... bắp luộc. Cậu thấy sao?', chon: [['Tăng đi, mỗi người hai trái', 'Hai trái! Cậu còn hào phóng hơn tôi.', 1], ['Trả tiền cho lẹ', 'Nói tiền là tụi nó giận đó.', 0]] },
    { hoi: 'Có đứa nhỏ hỏi sao tôi mặc đồ vịt. Tôi không biết trả lời sao.', chon: [['Nói là mặc cho người ta cười', 'Ừ. Hồi đầu cũng vì vậy mà.', 1], ['Nói là đồng phục', 'Nghe chán òm.', 0]] },
    { hoi: 'Tôi muốn xin lỗi mấy góc phố hồi trước. Làm sao giờ?', chon: [['Phát vé miễn phí cho tụi nhỏ ở đó', 'Trời đất, vậy mà tôi nghĩ ba đêm không ra!', 1], ['Thời gian qua rồi thôi', 'Qua với người ta, chưa qua với tôi.', 0]] }],
    di: [['ban-na', 1], ['nem-vong', 1], ['co-tuong', 0], ['dan-da', 0], ['gon', 0]], noi: ['Hồi đó tôi ngồi ghế sau xe bọc thép. Giờ ngồi xe này vui hơn.', 'Cậu biết vịt con đi theo ai không? Theo người đầu tiên nó thấy lúc nở.', 'Đừng nói ai nghe tôi thích thú bông nha.'], vui: 'Quạc quạc! Tôi trúng thưởng rồi! Ủa, tôi có quạc hả?', chan: 'Chỗ này nghiêm túc quá, tôi mặc vest mà còn thấy ngộp.',
    giup: { ten: 'Mượn Xe Vịt', note: 'Anh em vịt lái chiếc Xe Vịt màu vàng tới cho bạn', loi: 'Xe Vịt của đại ca đó. Bóp còi một cái là cả phố né!', cho: 240, k: 'xe', xe: 'xe-vit' } },
  { id: 'ti-sao', ten: 'Tí Sao', nghe: 'Khách trọ từ sao Hôm', at: [-446, -44], mau: '#7a5fd0', chao: ['Bíp bíp! Em biết anh chị nè! Mẹ em cho em kết bạn với người Trái Đất rồi.', 'Em muốn thử hết mọi thứ có đèn, có quà, có đồ chơi sáng sáng!'], hoi: [
    { hoi: 'Sao người Trái Đất ăn cay xong khóc mà vẫn ăn tiếp?', chon: [['Tại vì ngon!', 'Ghi chú: "Ngon là khi vừa khóc vừa cười".', 1], ['Tại quen', 'Quen khóc hả? Tội ghê.', 0]] },
    { hoi: 'Em nhớ mẹ. Mà em cũng không muốn về liền.', chon: [['Tối nay mình lên đồi nháy đèn cho mẹ', 'Dạ! Nháy ba cái là "con khoẻ" đó.', 1], ['Vậy ở lại luôn đi', 'Hông được, mẹ em buồn chết.', 0]] },
    { hoi: 'Con mèo ngoài kia nói gì với em mà em không hiểu.', chon: [['Nó kêu em gãi cằm cho nó', 'Trúng rồi! Nó rừ rừ như máy đĩa bay luôn!', 1], ['Mèo đâu biết nói', 'Biết mà, tại anh chị không mở máy dịch.', 0]] }],
    di: [['lo-to', 1], ['tranh-qua', 1], ['sung-nuoc', 0], ['dap-nieu', 0], ['xe-goong', 0]], noi: ['Xe này không bay được thiệt hả? Uổng ghê!', 'Trên nhà em có bốn mặt trời mà không có cái nào ấm như cái này.', 'Đèn đỏ là chào mình đó hả? Chào đèn đỏ!'], vui: 'Bíp bíp bíp! Bữa nay là bữa sáng nhất của em!', chan: 'Em... hơi ướt mạch điện rồi.',
    giup: { ten: 'Đi nhờ đĩa bay', note: 'Tí Sao đưa bạn tới bất kỳ trạm nào trong nháy mắt', loi: 'Thắt dây an toàn chưa? Ủa, đĩa bay hông có dây!', cho: 120, k: 'bay' } },
  { id: 'ba-lua', ten: 'Bà Lụa đại gia', nghe: 'Giàu nhất Đảo Ngọc, sợ buồn nhất Đảo Ngọc', at: [497, 26], mau: '#d9a441', chao: ['Cô cậu à. Tôi có ba cái du thuyền mà không có ai đi chung.', 'Cho số nè. Nhớ là tôi thích mấy trò phải suy nghĩ, có trà ngon thì càng tốt.'], hoi: [
    { hoi: 'Người ta khen áo tôi đẹp cả ngày. Tôi biết họ khen cái giá.', chon: [['Con thấy nút áo cài lệch kìa bà', 'Trời! Cuối cùng cũng có người nhìn áo tôi thiệt.', 1], ['Áo đẹp thiệt mà bà', 'Đó, thấy chưa.', 0]] },
    { hoi: 'Nếu có một ngày không ai biết cô cậu là ai, cô cậu làm gì?', chon: [['Đi ăn hàng rồi ngồi vỉa hè coi người ta qua lại', 'Tôi cũng vậy đó. Mà lâu rồi chưa dám.', 1], ['Đi mua sắm', 'Tôi mua hết rồi, chán lắm.', 0]] },
    { hoi: 'Con trai tôi lại gọi xin tiền. Cho hay không?', chon: [['Bà kêu nó về ăn cơm rồi hẵng tính', 'Ăn cơm... Ừ, lâu rồi nó không ăn cơm nhà.', 1], ['Cho đi, bà giàu mà', 'Giàu tiền thôi cô cậu ơi.', 0]] }],
    di: [['co-tuong', 1], ['tien-len', 1], ['bong-xe', 0], ['cuop-co', 0], ['tau-luon', 0]], noi: ['Xe này không có máy lạnh hả? Kệ, gió trời cũng được.', 'Hồi mười tám tuổi tôi bán vé số ở góc đường kia kìa.', 'Quẹo khéo khéo, tôi mới làm tóc.'], vui: 'Thua hay thắng gì cũng được, có người ngồi đối diện là vui rồi.', chan: 'Ồn quá. Tóc tôi xẹp hết rồi nè.',
    giup: { ten: 'Bao một chầu', note: 'Bà Lụa dúi cho bạn 35 xu, không cho từ chối', loi: 'Cầm lấy. Tôi không cho vay, tôi trả công bầu bạn.', cho: 1200, k: 'xu', xu: 35 } },
  { id: 'co-lam', ten: 'Cô Lam nhà báo', nghe: 'Phóng viên Buôn Làng', at: [180, 638], mau: '#2f7fd6', chao: ['Chào nhân vật chính! Tôi theo tin của bạn từ vụ trống đồng tới giờ.', 'Có số rồi nha. Tôi thích chỗ nào có chuyện lạ, tối tối, bí ẩn càng tốt.'], hoi: [
    { hoi: 'Tôi có hai cái tít: "Người hùng làng Hội" hay "Người hay làm bể đồ". Chọn cái nào?', chon: [['Cái thứ hai, thiệt hơn', 'Ha ha! Người chịu cười mình là người đáng viết nhất.', 1], ['Người hùng chớ!', 'Ai cũng chọn vậy hết á.', 0]] },
    { hoi: 'Có người gửi thư nặc danh nói Hồ Thu có ma.', chon: [['Đi coi thử tối nay luôn!', 'Đúng ý tôi! Để tôi lấy đèn pin.', 1], ['Chắc người ta giỡn', 'Chắc vậy. Mà lỡ không phải thì sao?', 0]] },
    { hoi: 'Tin buồn thì nhiều người đọc, tin vui thì ít. Viết tin nào?', chon: [['Tin vui, rồi viết cho hay vào', 'Khó hơn đó. Mà tôi thích khó.', 1], ['Tin nhiều người đọc', 'Tổng biên tập của tôi cũng nói vậy.', 0]] }],
    di: [['nha-ma', 1], ['karaoke', 1], ['nem-con', 0], ['ban-na', 0], ['bong-xe', 0]], noi: ['Cho tôi phỏng vấn chút: lúc sợ nhất bạn nghĩ gì?', 'Khoan, chạy chậm lại, tôi chụp tấm hoàng hôn.', 'Tôi viết hai trăm bài mà bài về bà bán xôi là tôi thích nhất.'], vui: 'Trang nhất! Bữa nay lên trang nhất luôn!', chan: 'Cũng được, mà chưa đủ viết hai trăm chữ.',
    giup: { ten: 'Lên báo Buôn Làng', note: 'Cô Lam đăng bài về bạn, thêm rất nhiều người theo dõi', loi: 'Bài lên rồi! Mở Buôn Làng ra coi người ta bình luận kìa.', cho: 480, k: 'tieng' } },
];
export const banOf = (id: string) => BAN_THAN.find((b) => b.id === id);
/** Mấy tim: mỗi hai điểm thân là một tim, tối đa năm. */
export const timOf = (n: number) => Math.floor(Math.min(TIM_DAY, n) / 2);
