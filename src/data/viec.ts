/**
 * NHIỆM VỤ VÀ TRÒ CHUYỆN. Thêm việc mới chỉ cần thêm một mục vào VIEC; luật chạy nằm ở `src/shared/viec.ts`.
 * Mỗi việc là một chuỗi bước. Mỗi bước có cảnh nói chuyện với từng người, hoặc các điểm phải tới.
 */
import type { KeeperId } from './lang.ts';

export type ResidentId = 'bac-nam' | 'co-lanh' | 'tuan' | 'minh' | 'ba-tam' | 'chi-hoa' | 'chu-dung' | 'ong-tin' | 'be-na' | 'anh-phuc' | 'co-thu' | 'ong-bay' | 'hung';
export type Who = ResidentId | KeeperId | 'meo' | /** Người chơi tự nghĩ. */ 'toi';
export type GiftId = 'hoa-cuc' | 'keo-dua' | 'ca-phe-goi';

/** Điều kiện của một lựa chọn. Không đủ thì chạy `fail`; không có `fail` thì lựa chọn bị ẩn. */
export interface Need { coins?: number; friend?: [Who, number]; fish?: number; score?: number; under?: number; gift?: GiftId; mark?: string }
export interface Fx { coins?: number; friend?: Partial<Record<Who, number>>; fish?: number; score?: number; /** Trả mỗi điểm chừng này xu. */ payScore?: number; gift?: GiftId; giveGift?: GiftId; mark?: string }
export interface Outcome { say: string[]; fx?: Fx; /** Sang bước khác; 'xong' là hết việc. Bỏ trống là ở lại bước này. */ go?: string }
export interface Choice extends Outcome { text: string; need?: Need; fail?: Outcome }
export interface Scene { lines: string[]; choices: Choice[] }
export interface Step {
  hint: string;
  /** Những người cần gặp, để đặt mũi tên. */
  find?: Who[];
  /** Có nhiều cảnh thì mỗi ngày một cảnh khác. */
  scenes?: Partial<Record<Who, Scene | Scene[]>>;
  /** Mở luôn cảnh với người này khi vừa sang bước. */
  auto?: Who;
  points?: [number, number][];
  prop?: 'lua' | 'vi' | 'meo' | 'cong';
  label?: string;
  /** Phải qua lần lượt từng điểm, chạm là tính. */
  race?: { limit: number; fail: string };
  then?: string;
  /** Chờ kết quả một lượt Rắn săn mồi. */
  net?: { min: number; win: string; lose: string };
}
export interface Viec { id: string; title: string; giver?: Who; daily?: boolean; /** Uy tín tối thiểu để được nhờ. */ rep?: number; vehicle?: boolean; /** Đã dính vào thì phải làm cho xong, không bỏ được. */ bound?: boolean; steps: Record<string, Step> }

const no = (say: string): Choice => ({ text: 'Để lúc khác', say: [say] });

/** Món phở khách gọi: nghe một lần rồi phải nhớ. */
const order = (call: string, right: string, a: string, b: string, at: 0 | 1 | 2, next: string): Scene => {
  const wrong = (text: string): Choice => ({ text, say: ['Ơ, tôi đâu có gọi tô này! Thôi, để bác làm lại.'], go: next });
  const list = [wrong(a), wrong(b)];
  list.splice(at, 0, { text: right, say: ['Đúng tô của tôi rồi, cảm ơn nhé!'], fx: { score: 1 }, go: next });
  return { lines: [`Khách gọi: "${call}"`, 'Bưng tô nào ra đây?'], choices: list };
};
const fix = (sign: string, right: string, a: string, b: string, at: 0 | 1 | 2, next: string): Scene => {
  const wrong = (text: string): Choice => ({ text, say: ['Thử rồi, xe vẫn y nguyên. Để chú chỉ lại cho.'], go: next });
  const list = [wrong(a), wrong(b)];
  list.splice(at, 0, { text: right, say: ['Trúng phóc! Tay nghề khá đấy.'], fx: { score: 1 }, go: next });
  return { lines: [sign], choices: list };
};

export const VIEC: Viec[] = [
  {
    id: 'gat-lua', title: 'Gặt lúa giúp bác Năm', giver: 'bac-nam', daily: true,
    steps: {
      moi: { hint: 'Hỏi việc bác Năm', scenes: { 'bac-nam': { lines: ['Lúa chín vàng cả rồi mà lưng bác đau quá.', 'Cháu gặt giúp bác 8 khóm nhé, xong bác trả công.'], choices: [
        { text: 'Để cháu gặt cho', say: ['Tốt quá! Mấy khóm vàng óng có mũi tên ấy, đừng gặt nhầm lúa non.'], go: 'gat' }, no('Ừ, lúc nào rảnh thì qua giúp bác.')] } } },
      gat: { hint: 'Gặt 8 khóm lúa ở ruộng', points: [[37.6, 1.2], [39.2, 0.4], [40.8, 1.4], [38.4, -2.6], [40.4, -3.2], [31.6, -7], [33.4, -10.8], [34.6, -6.6]], prop: 'lua', label: 'Gặt lúa', then: 'tra' },
      tra: { hint: 'Báo bác Năm đã gặt xong', find: ['bac-nam'], scenes: { 'bac-nam': { lines: ['Gặt gọn gàng ghê! Bác trả công 6 xu nhé?'], choices: [
        { text: 'Dạ cháu xin', say: ['Của cháu đây, mồ hôi nước mắt cả đấy.'], fx: { coins: 6, friend: { 'bac-nam': 1 } }, go: 'xong' },
        { text: 'Bác thêm chút được không ạ?', need: { friend: ['bac-nam', 3] }, say: ['Người nhà cả, bác thêm cho 3 xu!'], fx: { coins: 9 }, go: 'xong', fail: { say: ['Chưa quen biết gì đã kỳ kèo... Thôi 5 xu, cầm lấy.'], fx: { coins: 5, friend: { 'bac-nam': -1 } }, go: 'xong' } },
        { text: 'Cháu giúp thôi, không lấy tiền', say: ['Trời ơi, thời nay còn có người như cháu! Bác nhớ mãi.'], fx: { friend: { 'bac-nam': 3, 'co-lanh': 1 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'canh-chua', title: 'Nồi canh chua của cô Lành', giver: 'co-lanh', daily: true,
    steps: {
      moi: { hint: 'Hỏi việc cô Lành', scenes: { 'co-lanh': { lines: ['Nhà cô có khách mà thiếu cá nấu canh chua.', 'Em kiếm cho cô 2 con cá, cô trả cao hơn ngoài chợ.'], choices: [
        { text: 'Em đi câu ngay', say: ['Bến câu ở phía nam. Chưa có cần thì hỏi cô Sáu.'], go: 'cau' }, no('Vậy để cô hỏi người khác xem.')] } } },
      cau: { hint: 'Mang 2 con cá cho cô Lành', find: ['co-lanh'], scenes: { 'co-lanh': { lines: ['Có cá chưa em? Nồi nước sôi rồi đây.'], choices: [
        { text: 'Đưa 2 con cá', need: { fish: 2 }, say: ['Cá tươi quá! 8 xu của em. Tối qua ăn canh nhé.'], fx: { fish: -2, coins: 8, friend: { 'co-lanh': 1 } }, go: 'xong', fail: { say: ['Giỏ em có đủ 2 con đâu. Cô đợi được mà.'] } },
        { text: 'Hay cô ăn canh rau cho khoẻ?', say: ['Em khéo đùa! Thôi mau ra bến đi.'], fx: {} },
        { text: 'Em chịu, không câu được', say: ['Không sao, cô nấu canh trứng vậy.'], go: 'xong' }] } } },
    },
  },
  {
    id: 'vi-roi', title: 'Chiếc ví rơi', bound: true,
    steps: {
      moi: { hint: 'Có vật gì rơi bên đường', points: [[29.6, 14.6]], prop: 'vi', label: 'Nhặt chiếc ví', then: 'nghi' },
      nghi: { hint: 'Trả ví cho chú Dũng, hoặc giữ lấy', auto: 'toi', scenes: { toi: { lines: ['Trong ví có 12 xu và tấm ảnh chú Dũng ngồi câu cá.'], choices: [
        { text: 'Cất ví, đi tìm chú Dũng', say: ['Bạn cất ví cẩn thận. Chú Dũng hay ngồi câu ở cuối bến.'], go: 'tra' },
        { text: 'Giữ luôn 12 xu', say: ['Bạn nhét tiền vào túi. Hình như có ai vừa nhìn thấy...'], fx: { coins: 12, friend: { 'chu-dung': -3, 'ong-tin': -2, 'ba-tam': -1 } }, go: 'giu' }] } } },
      tra: { hint: 'Trả ví cho chú Dũng', find: ['chu-dung'], scenes: { 'chu-dung': { lines: ['Chú tìm cái ví cả sáng nay mà không thấy...'], choices: [
        { text: 'Ví của chú đây ạ', say: ['Còn nguyên 12 xu! Cháu thật thà quá, chú biếu cháu 6 xu uống nước.', 'Chuyện này chú phải kể cho cả làng nghe.'], fx: { coins: 6, friend: { 'chu-dung': 3, 'ong-tin': 1, 'ba-tam': 1 } }, go: 'xong' },
        { text: 'Trả ví, không nhận tiền', say: ['Chú nợ cháu một lần đấy. Cần gì cứ nói với chú!'], fx: { friend: { 'chu-dung': 5, 'ong-tin': 2 } }, go: 'xong' },
        { text: 'Cháu nhặt được cái ví rỗng...', say: ['Rỗng à? Lạ nhỉ... Chú nhớ rõ có 12 xu mà.'], fx: { coins: 12, friend: { 'chu-dung': -4 } }, go: 'xong' }] } } },
      giu: { hint: 'Chú Dũng đang tìm ví. Bạn có muốn thú nhận?', find: ['chu-dung'], scenes: { 'chu-dung': { lines: ['Nghe nói có người thấy cháu nhặt được ví của chú?'], choices: [
        { text: 'Cháu xin lỗi, cháu trả lại 12 xu', need: { coins: 12 }, say: ['Biết nhận lỗi là tốt rồi. Chú không giận nữa.'], fx: { coins: -12, friend: { 'chu-dung': 4, 'ong-tin': 2, 'ba-tam': 1 } }, go: 'xong', fail: { say: ['Tiêu mất rồi à? Bao giờ có thì mang trả chú nhé.'] } },
        { text: 'Đâu có, người ta nhìn nhầm đấy', say: ['Vậy à... Chú cũng chỉ hỏi thế thôi.'], fx: { friend: { 'chu-dung': -2 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'meo-lac', title: 'Con mèo lạc của bà Tám', giver: 'ba-tam',
    steps: {
      moi: { hint: 'Hỏi chuyện bà Tám', scenes: { 'ba-tam': { lines: ['Cháu ơi, con Mướp nhà bà đi đâu từ tối qua!', 'Bà già rồi không đi tìm xa được. Cháu hỏi bé Na hay cậu Tuấn xem, tụi nó hay chơi với mèo.'], choices: [
        { text: 'Bà yên tâm, cháu tìm cho', say: ['Cảm ơn cháu, bà có để dành ít tiền đây.'], go: 'hoi' }, no('Tội nghiệp con Mướp của bà...')] } } },
      hoi: { hint: 'Hỏi bé Na hoặc Tuấn về con mèo', find: ['be-na', 'tuan'], scenes: {
        'be-na': { lines: ['Em thấy con Mướp đó! Nhưng em chỉ nói nếu có kẹo cơ.'], choices: [
          { text: 'Đưa em gói kẹo dừa', need: { gift: 'keo-dua' }, say: ['Ngon quá! Nó trốn sau cây dừa ở bãi biển phía tây, em thấy tận mắt.'], fx: { giveGift: 'keo-dua', friend: { 'be-na': 2 } }, go: 'tim', fail: { say: ['Xạo, anh chị có kẹo đâu! Cô Sáu có bán đó.'] } },
          { text: 'Kể em nghe một câu đố vui', say: ['Con gì đập thì sống, không đập thì chết? Trái tim! Ha ha, hay quá.', 'Con Mướp ở bãi biển phía tây đó.'], fx: { friend: { 'be-na': 1 } }, go: 'tim' },
          { text: 'Nói ngay, không là mách mẹ!', say: ['Hu hu... Em không biết gì hết!'], fx: { friend: { 'be-na': -2 } } }] },
        tuan: { lines: ['Mèo á? Đợi hết trận... Mà thôi, trả tôi 2 xu tiền giờ chơi thì tôi nhớ ra liền.'], choices: [
          { text: 'Trả 2 xu', need: { coins: 2 }, say: ['Bãi biển phía tây, gần cây dừa. Sáng tôi đi ngang thấy nó.'], fx: { coins: -2 }, go: 'tim', fail: { say: ['Không có xu thì thôi vậy.'] } },
          { text: 'Bà Tám lo lắm, giúp bà đi', say: ['Ờ... nói thế thì tôi ngại. Bãi biển phía tây ấy, khỏi trả.'], fx: { friend: { tuan: 1 } }, go: 'tim' }] } } },
      tim: { hint: 'Tìm con Mướp ở bãi biển phía tây', points: [[-46, 13.5]], prop: 'meo', label: 'Lại gần con mèo', then: 'do' },
      do: { hint: 'Dỗ con Mướp', auto: 'meo', scenes: { meo: { lines: ['Con Mướp nép sau gốc dừa, lông dựng đứng, nhìn bạn chằm chằm.'], choices: [
        { text: 'Lao tới vồ lấy nó', say: ['Vụt một cái, con Mướp phóng mất về phía bụi tre!'], go: 'tim-2' },
        { text: 'Ngồi xuống, chìa tay ra chờ', say: ['Một lúc sau, nó rón rén lại gần, dụi đầu vào tay bạn.'], fx: { score: 1 }, go: 've' },
        { text: 'Đưa nó một con cá', need: { fish: 1 }, say: ['Con Mướp chén sạch rồi leo tót lên vai bạn.'], fx: { fish: -1, score: 1 }, go: 've' }] } } },
      'tim-2': { hint: 'Đuổi theo con Mướp tới bụi tre phía đông bắc', points: [[24.4, -17]], prop: 'meo', label: 'Bế con mèo lên', then: 've' },
      ve: { hint: 'Đưa con Mướp về cho bà Tám', find: ['ba-tam'], scenes: { 'ba-tam': { lines: ['Mướp ơi! Về với bà rồi! Bà gửi cháu 7 xu.'], choices: [
        { text: 'Cháu cảm ơn bà', say: ['Lúc nào rảnh qua chơi với nó nhé.'], fx: { coins: 7, friend: { 'ba-tam': 2 } }, go: 'xong' },
        { text: 'Bà giữ mà mua cá cho Mướp', say: ['Cháu ngoan quá. Bà cho cháu bó hoa cúc này vậy.'], fx: { friend: { 'ba-tam': 4 }, gift: 'hoa-cuc' }, go: 'xong' }] } } },
    },
  },
  {
    id: 'cai-cho', title: 'Chuyện cãi nhau ở chợ', giver: 'cho-hoa',
    steps: {
      moi: { hint: 'Hỏi chuyện cô Cúc ở chợ', scenes: { 'cho-hoa': { lines: ['Tức quá! Chị Bống bán cá để nước chảy lênh láng, khách mua hoa bịt mũi đi hết.', 'Em phân xử giúp cô với!'], choices: [
        { text: 'Để em nghe thử hai bên', say: ['Ừ, em sang hỏi chị ấy đi. Cô đợi.'], go: 'nghe' }, no('Chẳng ai chịu giúp cô cả...')] } } },
      nghe: { hint: 'Nghe chị Bống bán cá nói', find: ['cho-ca'], scenes: { 'cho-ca': { lines: ['Nước nào? Cống tắc chứ chị có đổ đâu! Cô Cúc bày chậu hoa chặn mất rãnh thì có.', 'Em nói xem ai đúng?'], choices: [
        { text: 'Chị nói đúng, tại chậu hoa', say: ['Đó! Có người hiểu lẽ phải. 4 xu chị mời nước.'], fx: { coins: 4, friend: { 'cho-ca': 2, 'cho-hoa': -3 } }, go: 'xong' },
        { text: 'Em thấy cô Cúc thiệt hơn', say: ['Vậy sang mà mua hoa đi, cá chị không bán nữa!'], fx: { friend: { 'cho-ca': -3, 'cho-hoa': 1 } }, go: 've-cuc' },
        { text: 'Dời chậu hoa, chị quét nước là xong', say: ['Ừ... cũng phải. Cô ấy dời chậu thì chị quét ngay.'], fx: { friend: { 'cho-ca': 1 } }, go: 'hoa-giai' }] } } },
      've-cuc': { hint: 'Quay lại báo cô Cúc', find: ['cho-hoa'], scenes: { 'cho-hoa': { lines: ['Em bênh cô à? Quý hoá quá.'], choices: [{ text: 'Em chỉ nói thật thôi', say: ['Cô biếu em 4 xu. Mà giờ chị ấy giận, chợ nặng nề ghê.'], fx: { coins: 4, friend: { 'cho-hoa': 1 } }, go: 'xong' }] } } },
      'hoa-giai': { hint: 'Khuyên cô Cúc dời chậu hoa', find: ['cho-hoa'], scenes: { 'cho-hoa': { lines: ['Sao? Chị ấy bảo cô dời chậu á? Sao cô phải dời trước?'], choices: [
        { text: 'Rãnh thông thì hoa cô cũng tươi hơn', say: ['Ừ nhỉ, nghe có lý. Cô dời ngay!', 'Hai chị em góp 8 xu cảm ơn em. Chợ vui trở lại rồi.'], fx: { coins: 8, friend: { 'cho-hoa': 2, 'cho-ca': 2 } }, go: 'xong' },
        { text: 'Vì cô sai mà', say: ['Hừ! Vậy thôi, cô để nguyên đấy.'], fx: { friend: { 'cho-hoa': -2 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'phu-pho', title: 'Bưng phở giúp bác Tư', giver: 'pho', daily: true,
    steps: {
      moi: { hint: 'Hỏi việc bác Tư', scenes: { pho: { lines: ['Đông khách quá, bác bưng không kịp! Cháu phụ bác ba bàn nhé?', 'Nghe khách gọi cho kỹ, đúng mỗi tô bác trả 2 xu.'], choices: [{ text: 'Cháu làm ngay', say: ['Bàn một kìa!'], go: 'ban-1' }, no('Vậy bác ráng một mình.')] } } },
      'ban-1': { hint: 'Bưng phở cho bàn một', auto: 'pho', find: ['pho'], scenes: { pho: [
        order('Tái, không hành, thêm giá.', 'Tái, nhiều giá, không hành', 'Tái, nhiều hành, thêm giá', 'Chín, không hành, thêm giá', 1, 'ban-2'),
        order('Chín nạm, ít bánh, nhiều hành.', 'Chín nạm, ít bánh, nhiều hành', 'Chín nạm, nhiều bánh, ít hành', 'Tái nạm, ít bánh, nhiều hành', 2, 'ban-2'),
        order('Gà xé, không giá, thêm chanh.', 'Gà xé, thêm chanh, không giá', 'Gà xé, thêm giá, không chanh', 'Bò tái, thêm chanh, không giá', 0, 'ban-2')] } },
      'ban-2': { hint: 'Bưng phở cho bàn hai', auto: 'pho', find: ['pho'], scenes: { pho: [
        order('Hai tô: một tái, một gà. Tô gà không hành.', 'Tái có hành, gà không hành', 'Tái không hành, gà có hành', 'Hai tô gà không hành', 0, 'ban-3'),
        order('Hai tô bò viên, một tô thêm trứng, đừng cho ớt.', 'Hai bò viên, một trứng, không ớt', 'Hai bò viên, hai trứng, không ớt', 'Hai bò viên, một trứng, nhiều ớt', 1, 'ban-3')] } },
      'ban-3': { hint: 'Bưng phở cho bàn ba', auto: 'pho', find: ['pho'], scenes: { pho: [
        order('Tô lớn, nạm gầu, nước trong, bánh mềm, quẩy để riêng.', 'Nạm gầu, nước trong, quẩy riêng', 'Nạm gầu, nước béo, quẩy riêng', 'Nạm gầu, nước trong, quẩy thả vào', 2, 'cong'),
        order('Tô nhỏ, tái gân, nước béo, không giá, thêm rau thơm.', 'Tái gân, nước béo, thêm rau thơm', 'Tái gân, nước trong, thêm rau thơm', 'Tái gân, nước béo, thêm giá', 1, 'cong')] } },
      cong: { hint: 'Nhận công từ bác Tư', auto: 'pho', find: ['pho'], scenes: { pho: { lines: ['Hết khách rồi, để bác tính công cho.'], choices: [
        { text: 'Đúng cả ba tô ạ!', need: { score: 3 }, say: ['Trí nhớ tốt thật! Bác thưởng thêm 2 xu.'], fx: { payScore: 2, coins: 2, friend: { pho: 2 } }, go: 'xong' },
        { text: 'Cháu nhầm mất vài tô...', need: { under: 2 }, say: ['Lần đầu ai chẳng vậy. Đúng tô nào bác trả tô đó.'], fx: { payScore: 2, friend: { pho: 1 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'sua-xe', title: 'Thử tay nghề sửa xe', giver: 'xe-dap', daily: true,
    steps: {
      moi: { hint: 'Hỏi việc chú Ba', scenes: { 'xe-dap': { lines: ['Có hai chiếc xe khách gửi sửa mà chú bận tay. Cháu đoán bệnh giúp chú được không?'], choices: [{ text: 'Để cháu xem', say: ['Đây, chiếc thứ nhất.'], go: 'xe-1' }, no('Ừ, để chú làm từ từ.')] } } },
      'xe-1': { hint: 'Đoán bệnh chiếc xe thứ nhất', auto: 'xe-dap', find: ['xe-dap'], scenes: { 'xe-dap': [
        fix('Đạp thì chân quay vù vù mà xe không chạy.', 'Lắp lại xích bị tuột', 'Bơm bánh trước', 'Thay chuông', 0, 'xe-2'),
        fix('Đi qua ổ gà một cái, giờ bánh sau cứ xẹp dần.', 'Tìm lỗ thủng, vá săm', 'Siết lại phanh', 'Tra dầu xích', 2, 'xe-2'),
        fix('Bóp phanh hết cỡ mà xe vẫn trôi xuống dốc.', 'Thay má phanh mòn', 'Nâng yên xe', 'Vá săm', 1, 'xe-2')] } },
      'xe-2': { hint: 'Đoán bệnh chiếc xe thứ hai', auto: 'xe-dap', find: ['xe-dap'], scenes: { 'xe-dap': [
        fix('Đạp tới đâu kêu cót két tới đó, xích khô queo.', 'Tra dầu vào xích', 'Thay lốp', 'Siết ghi đông', 1, 'cong'),
        fix('Bánh trước đảo qua đảo lại như say rượu.', 'Cân lại nan hoa', 'Thay xích', 'Bơm bánh sau', 0, 'cong')] } },
      cong: { hint: 'Nhận công từ chú Ba', auto: 'xe-dap', find: ['xe-dap'], scenes: { 'xe-dap': { lines: ['Rồi, xong hai chiếc. Mỗi chiếc đoán trúng chú trả 3 xu.'], choices: [
        { text: 'Cháu cảm ơn chú', say: ['Mai lại ghé nhé, xe hỏng thì ngày nào chẳng có.'], fx: { payScore: 3, friend: { 'xe-dap': 1 } }, go: 'xong' },
        { text: 'Cháu xin học nghề, khỏi trả công', say: ['Có chí đấy! Chú coi cháu như con cháu trong nhà.'], fx: { friend: { 'xe-dap': 3 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'thu-tay', title: 'Bức thư của Minh', giver: 'minh',
    steps: {
      moi: { hint: 'Hỏi chuyện Minh', scenes: { minh: { lines: ['Suỵt! Bạn chuyển bức thư này cho chị Hoa giúp mình nhé. Mình ngại lắm.', 'Đừng có đọc trộm đấy!'], choices: [
        { text: 'Yên tâm, mình đưa tận tay', say: ['Cảm ơn bạn! Chị ấy hay ở quán phở, đình, hoặc quán cà phê.'], go: 'dua' }, no('Thôi mình để dịp khác vậy...')] } } },
      dua: { hint: 'Đưa thư cho chị Hoa', find: ['chi-hoa'], scenes: { 'chi-hoa': { lines: ['Thư gửi chị à? Của ai thế em?'], choices: [
        { text: 'Của Minh, bạn ấy ngại nên nhờ em', say: ['Ra là Minh... Bạn ấy viết thơ dễ thương ghê.', 'Em nói giúp: chị thích thơ, nhưng chị chỉ coi Minh như em trai thôi.'], fx: { friend: { 'chi-hoa': 1 } }, go: 'bao' },
        { text: 'Của người hâm mộ giấu tên', say: ['Bí mật thế? Chị tò mò quá! Bảo người đó chiều ra quán cà phê gặp chị.'], fx: { mark: 'hen' }, go: 'bao' },
        { text: 'Em lỡ đọc rồi, sến lắm chị ơi', say: ['Sao em lại đọc thư của người khác? Chị không vui đâu.'], fx: { friend: { 'chi-hoa': -2 } }, go: 'bao' }] } } },
      bao: { hint: 'Báo tin cho Minh', find: ['minh'], scenes: { minh: { lines: ['Sao rồi? Chị ấy nói gì?'], choices: [
        { text: 'Chị ấy hẹn chiều ra quán cà phê!', need: { mark: 'hen' }, say: ['Thật á?! Trời ơi, mình phải đi cắt tóc! 7 xu mình để dành, tặng bạn hết.'], fx: { coins: 7, friend: { minh: 3 } }, go: 'xong' },
        { text: 'Chị ấy thích thơ, nhưng coi bạn như em trai', say: ['Ừ... Buồn, nhưng cảm ơn bạn đã nói thật. 4 xu này mình hứa rồi.'], fx: { coins: 4, friend: { minh: 2, 'chi-hoa': 1 } }, go: 'xong' },
        { text: 'Chị ấy mê bạn lắm! Cho mình 9 xu đi', say: ['Thật hả?! Đây, cầm hết đi!', '(Hôm sau Minh biết sự thật và rất giận bạn.)'], fx: { coins: 9, friend: { minh: -4, 'chi-hoa': -1 } }, go: 'xong' }] } } },
    },
  },
  {
    id: 'thach-dau', title: 'Kèo Rắn săn mồi của Tuấn', giver: 'tuan', daily: true,
    steps: {
      moi: { hint: 'Hỏi chuyện Tuấn', scenes: { tuan: { lines: ['Nghe đồn bạn chơi Rắn săn mồi ghê lắm? Cược không: một lượt được 8 điểm thì tôi trả 9 xu, thua thì mất 3.'], choices: [
        { text: 'Chơi luôn, đặt 3 xu', need: { coins: 5 }, say: ['Được! Vào máy trống đi, tôi ngồi đây coi.'], fx: { coins: -3 }, go: 'choi', fail: { say: ['Bạn phải có ít nhất 5 xu: 3 xu cược, 2 xu tiền máy.'] } },
        { text: 'Mình không cá cược', say: ['Chán thế! Mà thôi, nghĩ lại thì bạn khôn hơn tôi.'] }] } } },
      choi: { hint: 'Được 8 điểm trong một lượt ở tiệm net', find: ['net'], net: { min: 8, win: 'thang', lose: 'thua' } },
      thang: { hint: 'Gặp Tuấn nhận tiền cược', find: ['tuan'], scenes: { tuan: { lines: ['Không thể tin được! Bạn chơi hack hả?'], choices: [
        { text: 'Trả tiền đây, 9 xu', say: ['Biết rồi, biết rồi... Mai đấu lại!'], fx: { coins: 9 }, go: 'xong' },
        { text: 'Trả 5 xu thôi, để mua phở ăn chung', say: ['Chơi đẹp vậy! Từ giờ bạn là anh em của tôi.'], fx: { coins: 5, friend: { tuan: 3 } }, go: 'xong' }] } } },
      thua: { hint: 'Gặp Tuấn', find: ['tuan'], scenes: { tuan: { lines: ['Ha ha, còn non lắm! 3 xu này tôi xin nhé.'], choices: [
        { text: 'Bạn giỏi thật, mai chỉ mình với', say: ['Dễ thôi: đừng ham mồi sát tường. Mai qua tôi chỉ tiếp.'], fx: { friend: { tuan: 2 } }, go: 'xong' },
        { text: 'Tại máy lag!', say: ['Ai thua cũng nói vậy hết á.'], go: 'xong' }] } } },
    },
  },
  {
    id: 'dua-xe', title: 'Đua xe vòng quanh làng', giver: 'hung', daily: true, vehicle: true,
    steps: {
      moi: { hint: 'Hỏi chuyện Hùng', scenes: { hung: { lines: ['Có xe rồi hả? Đua một vòng quanh làng đi! Qua đủ 8 cổng trong 24 giây là ăn 8 xu.'], choices: [
        { text: 'Nổ máy!', say: ['Bấm F lên xe. Cổng đầu tiên ở đầu phố phía đông, qua cổng đó mới tính giờ.'], go: 'dua' }, no('Sợ rồi chứ gì!')] } } },
      dua: { hint: 'Chạy qua 8 cổng', points: [[30.5, 38], [30.5, 22], [26.5, 5], [12, 10.4], [0, 16], [-15, 16.2], [-31, 17], [-20, 40]], prop: 'cong', race: { limit: 24, fail: 'hong' }, then: 've' },
      ve: { hint: 'Gặp Hùng nhận thưởng', find: ['hung'], scenes: { hung: { lines: ['Gió còn chưa đuổi kịp bạn! 8 xu đây.'], choices: [
        { text: 'Mai đua tiếp nhé', say: ['Chốt! Mai tôi sẽ khó tính hơn.'], fx: { coins: 8, friend: { hung: 1 } }, go: 'xong' },
        { text: 'Tiền này mình góp sửa đường', say: ['Bạn chơi được đấy. Cả xóm sẽ nhớ.'], fx: { friend: { hung: 3, 'ong-tin': 1 } }, go: 'xong' }] } } },
      hong: { hint: 'Hết giờ rồi, gặp lại Hùng', find: ['hung'], scenes: { hung: { lines: ['Hết giờ! Rẽ chậm quá, để ý mũi tên chứ.'], choices: [
        { text: 'Đua lại!', say: ['Vào vị trí... Chạy!'], go: 'dua' }, { text: 'Hôm nay nghỉ thôi', say: ['Ừ, mai phục thù.'], go: 'xong' }] } } },
    },
  },
  {
    id: 'do-chu', title: 'Câu đố của ông Tín', giver: 'ong-tin', daily: true,
    steps: {
      moi: { hint: 'Trả lời câu đố của ông Tín', scenes: { 'ong-tin': [
        { lines: ['Ngồi xuống đây ông đố. "Uống nước nhớ..." gì?'], choices: [{ text: 'Nhớ nguồn', say: ['Đúng! Trẻ mà biết lễ nghĩa. 4 xu ông thưởng.'], fx: { coins: 4, friend: { 'ong-tin': 1 } }, go: 'xong' }, { text: 'Nhớ trả ly', say: ['Hà hà, cái đứa này... Vui đấy, nhưng sai rồi! 1 xu cho tiếng cười.'], fx: { coins: 1, friend: { 'ong-tin': 1 } }, go: 'xong' }, { text: 'Nhớ đậy nắp', say: ['Sai rồi. Mai quay lại ông đố câu khác.'], go: 'xong' }] },
        { lines: ['Mâm ngũ quả miền Nam hay có mãng cầu, dừa, đu đủ, xoài. Đọc lên nghe thành câu gì?'], choices: [{ text: 'Vui vẻ cả nhà', say: ['Không phải. Đọc nhanh lên thử xem: cầu, dừa, đủ, xoài.'], go: 'xong' }, { text: 'Cầu vừa đủ xài', say: ['Giỏi! Ăn ở vừa đủ là phúc. 4 xu của cháu.'], fx: { coins: 4, friend: { 'ong-tin': 1 } }, go: 'xong' }, { text: 'Cháu không biết, ông dạy cháu với', say: ['Biết hỏi là quý. "Cầu vừa đủ xài", nhớ nhé. Ông cho 2 xu.'], fx: { coins: 2, friend: { 'ong-tin': 2 } }, go: 'xong' }] },
        { lines: ['Ngày ông Công ông Táo, người ta thả con gì để ông Táo cưỡi về trời?'], choices: [{ text: 'Con gà trống', say: ['Gà thì bay được mấy bước! Sai rồi.'], go: 'xong' }, { text: 'Con trâu', say: ['Trâu mà lên trời thì ai cày ruộng? Sai rồi.'], go: 'xong' }, { text: 'Cá chép', say: ['Phải! Cá chép hoá rồng. 4 xu thưởng cháu.'], fx: { coins: 4, friend: { 'ong-tin': 1 } }, go: 'xong' }] }] } },
    },
  },
  {
    id: 'doi-lan', title: 'Lập đội văn nghệ cho hội làng', giver: 'co-thu', rep: 12,
    steps: {
      moi: { hint: 'Hỏi chuyện cô Thu', scenes: { 'co-thu': { lines: ['Cả làng ai cũng nhắc tên em, nên cô mới dám nhờ việc lớn này.', 'Hội xuân cần một đội văn nghệ: ông Bảy đánh trống, anh Phúc đàn, chị Hoa múa. Em rủ được cả ba không?'], choices: [
        { text: 'Cứ để em lo', say: ['Cô có quỹ 25 xu. Đi gặp ông Bảy trước nhé, ông khó tính nhất đó.'], go: 'trong' }, no('Cô vẫn chờ em đấy.')] } } },
      trong: { hint: 'Rủ ông Bảy đánh trống', find: ['ong-bay'], scenes: { 'ong-bay': { lines: ['Đánh trống á? Tay ông run rồi, tụi trẻ nó cười cho.'], choices: [
        { text: 'Không có tiếng trống của ông thì đâu ra hội', say: ['Hừm... Nói nghe cũng xuôi. Được, ông lau lại dùi trống!'], fx: { friend: { 'ong-bay': 2 }, score: 1 }, go: 'dan' },
        { text: 'Vậy để cháu nhờ người trẻ hơn', say: ['Ê khoan! Ai nói ông không đánh được? Ông làm cho mà xem!'], fx: { friend: { 'ong-bay': -1 }, score: 1 }, go: 'dan' },
        { text: 'Cháu trả ông 5 xu', need: { coins: 5 }, say: ['Tiền bạc gì! Thôi được, ông nhận cho cháu vui.'], fx: { coins: -5 }, go: 'dan', fail: { say: ['Không có xu mà cũng đòi thuê ông!'] } }] } } },
      dan: { hint: 'Rủ anh Phúc đánh đàn', find: ['anh-phuc'], scenes: { 'anh-phuc': { lines: ['Đàn thì anh mê, mà dây đàn đứt mất rồi, chưa có tiền thay.'], choices: [
        { text: 'Góp cho anh 4 xu thay dây', need: { coins: 4 }, say: ['Em tốt quá! Tối nay anh tập liền.'], fx: { coins: -4, friend: { 'anh-phuc': 3 }, score: 1 }, go: 'mua', fail: { say: ['Em cũng hết xu à? Khi nào có thì mình tính tiếp.'] } },
        { text: 'Anh gõ thùng thay đàn đi', say: ['Ha ha, ý hay! Gõ thùng cũng ra nhịp chứ bộ.'], fx: { friend: { 'anh-phuc': 1 } }, go: 'mua' }] } } },
      mua: { hint: 'Rủ chị Hoa múa', find: ['chi-hoa'], scenes: { 'chi-hoa': { lines: ['Múa trước cả làng hả? Chị run lắm...'], choices: [
        { text: 'Tặng chị bó hoa cúc cho may mắn', need: { gift: 'hoa-cuc' }, say: ['Đẹp quá! Được rồi, chị sẽ cài hoa này lên tóc khi múa.'], fx: { giveGift: 'hoa-cuc', friend: { 'chi-hoa': 3 }, score: 1 }, go: 'tong', fail: { say: ['Em nói tặng hoa mà... hoa đâu? Cô Cúc ngoài chợ có bán đó.'] } },
        { text: 'Cả làng ai cũng run, mình run chung', say: ['Em nói vui ghê. Ừ, chị múa!'], fx: { friend: { 'chi-hoa': 1 } }, go: 'tong' }] } } },
      tong: { hint: 'Báo tin vui cho cô Thu', find: ['co-thu'], scenes: { 'co-thu': { lines: ['Đủ đội rồi à? Em đúng là linh hồn của làng này!'], choices: [
        { text: 'Cả đội đang hăng lắm cô ơi!', need: { score: 3 }, say: ['Hội năm nay chắc chắn to nhất từ trước tới giờ. 25 xu, và cô thưởng riêng 10 xu nữa!'], fx: { coins: 35, friend: { 'co-thu': 5 } }, go: 'xong' },
        { text: 'Có hơi tạm bợ, nhưng đủ người rồi', need: { under: 2 }, say: ['Đủ người là vui rồi. 25 xu của em đây.'], fx: { coins: 25, friend: { 'co-thu': 3 } }, go: 'xong' }] } } },
    },
  },
];

// ----- Hỏi thăm mỗi ngày -----
/** hi: câu chào khi lạnh nhạt, bình thường, thân thiết. ask: câu chuyện hôm nay. picks: [bạn đáp, người ấy nói, thân thêm]. */
export interface Chat { hi: [string, string, string]; ask: string; picks: [string, string, number][]; likes: GiftId }
export const CHATS: Record<ResidentId, Chat> = {
  'bac-nam': { hi: ['Ờ... bác đang bận.', 'Chào cháu, trời này lúa mau chín lắm.', 'A, cháu đây rồi! Uống nước chè với bác.'], ask: 'Theo cháu, làm ruộng bây giờ có còn đáng không?', picks: [['Có chứ, cơm ngon nhờ bác cả', 'Nghe mát cả ruột!', 1], ['Chắc cực lắm bác nhỉ?', 'Cực, nhưng quen rồi, không làm là nhớ.', 1], ['Bán ruộng mua xe cho sướng', 'Hừ, nói thế mà cũng nói!', -1]], likes: 'ca-phe-goi' },
  'co-lanh': { hi: ['Có gì không em?', 'Em ăn cơm chưa?', 'Vào đây, cô để phần xôi cho em này!'], ask: 'Cô nấu ăn hay bị chê mặn. Em nói thật xem?', picks: [['Hơi mặn chút, nhưng ngon ạ', 'Thật thà vậy cô mới sửa được!', 1], ['Đậm đà đưa cơm mà cô', 'Khéo miệng quá đi!', 1], ['Mặn muốn uống cả ao', 'Quá đáng nha!', -1]], likes: 'hoa-cuc' },
  tuan: { hi: ['Gì? Đang bận.', 'Ê, vô làm trận không?', 'Chiến hữu! Ngồi đây, tôi chừa máy cho.'], ask: 'Mẹ tôi bảo chơi game là vô bổ. Bạn thấy sao?', picks: [['Chơi có giờ giấc thì vui mà', 'Ừ, chắc tôi nên về sớm hơn.', 1], ['Mẹ nói gì cũng đúng', 'Bạn về phe mẹ tôi à?', -1], ['Biết đâu sau này làm ra game', 'Ồ! Làm game về làng mình luôn!', 2]], likes: 'ca-phe-goi' },
  minh: { hi: ['À... chào.', 'Chào bạn, mình đang nghĩ một câu thơ.', 'Gặp bạn là mình có hứng làm thơ!'], ask: 'Nghe thử nhé: "Trăng làng treo đỉnh ngọn tre..." Tiếp sao cho hay?', picks: [['"...nghe câu hát cũ em về lối xưa"', 'Hay quá! Mình chép lại liền.', 2], ['"...con muỗi vo ve bên hè"', 'Ha ha, cũng vần đấy chứ.', 1], ['Thơ thẩn gì, đi ngủ đi', 'Bạn không hiểu nghệ thuật gì cả.', -1]], likes: 'hoa-cuc' },
  'ba-tam': { hi: ['Bà nghe người ta nói về cháu rồi đấy.', 'Cháu nhà ai mà lễ phép thế?', 'Cháu cưng của bà đây rồi!'], ask: 'Hồi trẻ bà múa dẻo nhất làng, cháu tin không?', picks: [['Cháu tin, dáng bà vẫn đẹp mà', 'Cái miệng này, thương quá!', 1], ['Bà múa thử đi bà!', 'Ôi, đau lưng... mà một điệu thôi nhé!', 2], ['Khó tin ghê', 'Hứ, trẻ con bây giờ!', -1]], likes: 'keo-dua' },
  'chi-hoa': { hi: ['Chị hơi vội.', 'Chào em, hôm nay trời đẹp nhỉ.', 'Em tới rồi! Chị có chuyện muốn kể.'], ask: 'Chị định mặc áo dài xanh hay đỏ đi hội?', picks: [['Áo xanh hợp với chị hơn', 'Chị cũng nghĩ thế!', 1], ['Đỏ cho may mắn đầu năm', 'Ừ, Tết thì phải đỏ.', 1], ['Mặc gì cũng thế thôi', 'Em chẳng tinh tế gì cả.', -1]], likes: 'hoa-cuc' },
  'chu-dung': { hi: ['...', 'Khẽ thôi, cá nghe thấy đấy.', 'Lại đây ngồi, chú chia cho chỗ câu ngon.'], ask: 'Câu cá quan trọng nhất là gì, cháu biết không?', picks: [['Kiên nhẫn ạ', 'Chuẩn! Cháu có khiếu đấy.', 2], ['Cần câu xịn', 'Cần tre của chú vẫn câu được cá mú nhé.', 0], ['Lấy lưới quăng cho nhanh', 'Thế thì còn gì là câu cá!', -1]], likes: 'ca-phe-goi' },
  'ong-tin': { hi: ['Làm người phải giữ chữ tín, cháu ạ.', 'Cháu ngồi đây, ông kể chuyện làng.', 'Ông khen cháu với cả hội đồng làng đấy!'], ask: 'Đình làng này mấy trăm tuổi rồi. Theo cháu nên sửa mới hay giữ cũ?', picks: [['Giữ nét cũ, chỗ hỏng thì sửa', 'Đúng ý ông! Hậu sinh khả uý.', 2], ['Xây mới cho to đẹp', 'Mới thì đẹp, nhưng hồn làng đâu còn.', -1], ['Cháu nghe theo các cụ', 'Biết kính trên là tốt.', 1]], likes: 'ca-phe-goi' },
  'be-na': { hi: ['Em không chơi với người xấu!', 'Chơi trốn tìm không?', 'A! Anh chị thích nhất của em tới rồi!'], ask: 'Sau này em làm phi hành gia hay bán kẹo thì vui hơn?', picks: [['Bán kẹo trên mặt trăng', 'Woa! Đúng rồi, em làm cả hai!', 2], ['Phi hành gia, ngắm cả làng từ trên cao', 'Em sẽ vẫy tay với mọi người!', 1], ['Lo học bài đi đã', 'Chán quá à...', -1]], likes: 'keo-dua' },
  'anh-phuc': { hi: ['Ờ, chào.', 'Chào em, xe anh lại hỏng rồi.', 'Chào người anh em! Khoẻ không?'], ask: 'Anh tính lên phố làm hay ở lại làng. Em khuyên sao?', picks: [['Đi cho biết, làng vẫn ở đây', 'Ừ, đi rồi về, đâu mất gì.', 1], ['Ở lại mở quán nhạc đi anh', 'Quán nhạc ở làng... sao anh không nghĩ ra!', 2], ['Tuỳ anh, em không quan tâm', 'Hỏi em cũng như không.', -1]], likes: 'ca-phe-goi' },
  'co-thu': { hi: ['Cô đang tính sổ, lát nhé.', 'Chào em, hội xuân sắp tới rồi đấy.', 'Có em là cô yên tâm hẳn!'], ask: 'Hội xuân năm nay em muốn có trò gì?', picks: [['Kéo co, cả làng cùng chơi', 'Vui mà rẻ, duyệt!', 1], ['Thi gói bánh chưng', 'Hay! Trưởng làng chấm luôn.', 1], ['Miễn có đồ ăn là được', 'Ha ha, em giống hệt chồng cô.', 1]], likes: 'hoa-cuc' },
  'ong-bay': { hi: ['Tránh ra cho ông đi bộ.', 'Đi bộ đi cháu, ngồi mãi hỏng người.', 'Đi một vòng với ông nào!'], ask: 'Ông đi mỗi ngày ba vòng làng. Cháu theo nổi không?', picks: [['Cháu xin đi cùng ông', 'Tốt! Mai 5 giờ sáng nhé.', 2], ['Cháu đạp xe theo được không?', 'Gian lận! Nhưng thôi, cũng được.', 1], ['Đi chi cho mệt ông ơi', 'Trẻ mà lười hơn già!', -1]], likes: 'keo-dua' },
  hung: { hi: ['Nhìn gì?', 'Ê, đường này chạy đã lắm.', 'Tay đua số một của làng đây rồi!'], ask: 'Xe tôi mới dán lửa hai bên, ngầu không?', picks: [['Ngầu! Chạy chắc nhanh gấp đôi', 'Chứ còn gì nữa!', 1], ['Ngầu, mà nhớ đội mũ bảo hiểm', 'Ừ, mẹ tôi cũng nói thế.', 2], ['Giống xe đồ chơi', 'Thích gây sự hả?', -1]], likes: 'keo-dua' },
};
/** Quà hợp ý người bán. */
export const KEEPER_LIKES: Record<Exclude<KeeperId, 'noi-that'>, GiftId> = { pho: 'ca-phe-goi', 'tap-hoa': 'hoa-cuc', net: 'ca-phe-goi', 'ca-phe': 'hoa-cuc', 'xe-dap': 'keo-dua', 'banh-mi': 'keo-dua', 'cho-ca': 'hoa-cuc', 'cho-hoa': 'keo-dua' };
/** Từ mức này thì được giảm một xu mỗi món. */
export const CLOSE = 3;
