import type { Look } from '../entities/Person';
import type { Buoc, Diem } from './cot-truyen.ts';

/** PHI VỤ: mỗi vụ có hai cách làm, làm lại bao nhiêu lần cũng được. Cùng loại bước với cốt truyện, luật chạy ở `the-gioi/CotTruyen.ts`. */
export interface CachLam { id: string; ten: string; note: string; /** Xong trong bấy nhiêu giây mà không hỏng lần nào thì ba sao. */ giay: number; buoc: Buoc[] }
export interface PhiVu { id: string; ten: string; note: string; ke: string[]; xu: number; cach: [CachLam, CachLam] }
/** Hầm bí mật sau dãy phố, mở về hướng nam. */
export const HAM = { x: 421.5, z: 89 };
const VE: Diem = [421.5, 98];

/** Bạn đồng hành: mỗi vụ rủ được một người, chia phần `phan` tiền thưởng. */
export type BanId = 'mot-minh' | 'may' | 'teo' | 'bong';
export const BAN_VU: { id: BanId; name: string; note: string; phan: number; /** Người gác nhìn gần hơn, thêm giờ, bớt sao truy đuổi. */ xa: number; gio: number; sao: number; look?: Look; dung?: [number, number] }[] = [
  { id: 'mot-minh', name: 'Làm một mình', note: 'Ăn trọn tiền thưởng', phan: 0, xa: 1, gio: 1, sao: 0 },
  { id: 'may', name: 'Mây', note: 'Rải lá thơm cho người gác díu mắt: đèn pin soi ngắn đi. Chia 10%', phan: 0.1, xa: 0.68, gio: 1, sao: 0, look: { outfit: 'thai', top: '#8a2f4f', bottom: '#1a1a24', accent: '#ffd23f', sash: '#2fa36b', hat: 'pieu', hair: 'bui' }, dung: [-1.75, 2.4] },
  { id: 'teo', name: 'Tèo Giao Hàng', note: 'Biết hết đường tắt: các đoạn tính giờ dài thêm một phần ba. Chia 10%', phan: 0.1, xa: 1, gio: 1.34, sao: 0, look: { top: '#e8590c', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#e8590c' }, dung: [1.9, 2.3] },
  { id: 'bong', name: 'Bông thợ máy', note: 'Phá sóng bộ đàm: lúc bị đuổi bớt hai sao. Chia 15%', phan: 0.15, xa: 1, gio: 1, sao: -2, look: { top: '#ff8a5a', bottom: '#3a4660', hat: 'bao-hiem', hatColor: '#f4f2ec', hair: 'dai' }, dung: [3.4, 3.2] },
];
export const banVu = (id: BanId) => BAN_VU.find((b) => b.id === id)!;

export const PHI_VU: PhiVu[] = [
  { id: 'kho', ten: 'Kho Số Bảy', note: 'Cảng Hải Phòng', xu: 55,
    ke: ['Bọn Lươn Vàng còn sót mấy tên, giấu đồ diễn hội của ba làng trong bãi thùng Cảng Hải Phòng.', 'Mình không trộm của ai hết. Mình lấy lại đồ của bà con, rồi trả về từng làng!'], cach: [
      { id: 'len', ten: 'Lẻn vào ban đêm', note: 'Khoác áo công nhân, né đèn pin, chuồn bằng ca nô', giay: 260, buoc: [
        { k: 'toi', at: [604, -2], r: 9, muon: { xe: 'xe-con', at: [429, 97, 0] }, task: 'Lái xe ra bãi thùng Cảng Hải Phòng' },
        { k: 'lam', at: [[612, -4]], label: 'Khoác áo công nhân', thay: ['Áo phản quang, mũ bảo hộ, tay cầm bìa kẹp giấy. Có bìa kẹp giấy thì đi đâu cũng lọt!'], task: 'Tìm bộ đồ công nhân Bông giấu sẵn' },
        { k: 'len', dem: true, vao: [622, 1, 1.57], gac: [[[640, -14], [712, -14]], [[712, 1], [644, 1]], [[642, 12], [710, 12]], [[666, 20], [666, -2]]], lay: [[664, -14], [700, 12], [712, -5]], model: 'bao-vat', den: [676, 66], task: 'Lấy đồ diễn hội, né đèn pin' },
        { k: 'toi', dem: true, at: [180, 78], r: 20, di: 'nuoc', giay: 150, muon: { xe: 'ca-no', at: [680, 96, 0] }, task: 'Nhảy lên ca nô, chở đồ về bờ Sài Gòn', sau: { who: 'Mây', lines: ['Khèn, trống, mặt nạ, không thiếu món nào. Người ta còn đang ngủ gật bên đó kìa!'] } },
      ] },
      { id: 'xong', ten: 'Lao xe tải vào', note: 'Ồn ào, nhanh gọn, bị rượt cả đường về', giay: 230, buoc: [
        { k: 'lam', at: [[592, 47]], label: 'Gắn còi hụ và đèn chớp giả', thay: ['Reng reng reng! Xe thu gom ve chai đặc biệt đây, tránh đường!'], muon: { xe: 'xe-the-thao', at: [429, 97, 0] }, task: 'Ra Cảng Hải Phòng, hoá trang chiếc xe tải' },
        { k: 'toi', at: [668, 1], r: 8, giay: 32, muon: { xe: 'xe-tai', at: [586, 34, 1.57] }, task: 'Lái xe tải vào giữa bãi thùng' },
        { k: 'lam', at: [[662, -5], [676, -4], [672, 11]], label: 'Khiêng đồ lên xe', thay: ['Một thùng mặt nạ!', 'Hai cái trống cơm!', 'Đủ rồi, đi mau!'], model: 'thung-hang', task: 'Khiêng đồ diễn hội lên xe' },
        { k: 'thoat', sao: 4, task: 'Bảo vệ cảng gọi cả phường! Cắt đuôi họ' },
        { k: 'toi', at: VE, r: 13, giay: 150, task: 'Chở đồ về hầm trước khi trời sáng', sau: { who: 'Tèo Giao Hàng', lines: ['Cái cản trước rớt đâu mất rồi bạn ơi... Thôi, đồ còn là được!'] } },
      ] },
    ] },
  { id: 'thuyen', ten: 'Du Thuyền Lươn Vàng', note: 'Phú Quốc', xu: 65,
    ke: ['Ba rương đèn lồng cổ của Hội An nằm trên du thuyền neo ngoài Phú Quốc.', 'Có hai đường: chui từ dưới nước lên, hoặc thả dây từ trên trời xuống. Bạn chọn đi!'], cach: [
      { id: 'lan', ten: 'Lặn từ dưới lên', note: 'Mô tô nước, nín thở, mò ba rương dưới đáy', giay: 300, buoc: [
        { k: 'toi', at: [512, 470], r: 12, muon: { xe: 'truc-thang', at: [432, 100, 0] }, task: 'Bay ra bãi tắm phía tây Phú Quốc' },
        { k: 'lam', at: [[507, 474]], label: 'Đeo kính lặn', thay: ['Hít sâu ba cái. Bấm X để lặn, Space để ngoi lên thở.'], task: 'Chuẩn bị đồ lặn trên bãi cát' },
        { k: 'nhat', day: true, at: [[462, 503, 0.6], [456, 516, 0.6], [468, 488, 0.6]], model: 'ruong-bau', task: 'Lặn mò ba rương đèn lồng dưới đáy' },
        { k: 'toi', at: [180, 78], r: 20, di: 'nuoc', giay: 90, muon: { xe: 'moto-nuoc', at: [472, 478, -2] }, task: 'Phóng mô tô nước về bờ Sài Gòn', sau: { who: 'Bông thợ máy', lines: ['Đèn còn khô ráo nguyên! Người xưa bọc sáp ong khéo thiệt.'] } },
      ] },
      { id: 'troi', ten: 'Thả dây từ trên trời', note: 'Trực thăng qua vòng, móc rương lơ lửng', giay: 210, buoc: [
        { k: 'bay', muon: { xe: 'truc-thang', at: [432, 100, 0] }, qua: [[440, 200, 45], [470, 330, 45], [470, 440, 30]], task: 'Bay theo các vòng ra Phú Quốc' },
        { k: 'nhat', at: [[470, 510, 7], [450, 498, 9], [456, 530, 7]], model: 'ruong-bau', task: 'Sà xuống móc ba rương treo bằng bóng bay' },
        { k: 'bay', muon: { xe: 'truc-thang', at: [432, 100, 0] }, qua: [[430, 420, 40], [410, 280, 50], [418, 160, 30]], task: 'Chở rương về, đừng làm rớt' },
        { k: 'toi', at: [424, 101], r: 14, giay: 70, task: 'Hạ cánh cạnh hầm', sau: { who: 'Tèo Giao Hàng', lines: ['Ai thả bóng bay buộc rương vậy trời? Ý tưởng của Bông hả? Thiên tài!'] } },
      ] },
    ] },
  { id: 'xu', ten: 'Xe Chở Xu Sô Cô La', note: 'Sài Gòn', xu: 60,
    ke: ['Lươn Vàng đúc cả xe xu giả bằng sô cô la để lừa trẻ con ở chợ đêm.', 'Mình chặn chiếc xe đó lại. Xu giả thì... chia cho con nít ăn thiệt!'], cach: [
      { id: 'bam', ten: 'Bám theo tới xưởng', note: 'Giữ khoảng cách, tìm ra xưởng rồi tráo hàng', giay: 240, buoc: [
        { k: 'theo', xe: 'xe-tai', tu: [355, 0], den: [286, -262], muon: { xe: 'xe-tay-ga', at: [426, 97, -1.57] }, task: 'Bám theo xe tải, đừng gần quá cũng đừng xa quá' },
        { k: 'lam', at: [[290, -270], [282, -274], [297, -276]], label: 'Tráo thùng xu', thay: ['Thùng này bỏ sỏi vào thế.', 'Thùng này bỏ khoai lang!', 'Thùng này bỏ thư chúc Tết. Xong!'], model: 'thung-hang', task: 'Tráo ba thùng xu sô cô la' },
        { k: 'thoat', sao: 2, task: 'Có người thấy rồi! Cắt đuôi' },
        { k: 'toi', at: VE, r: 13, giay: 170, muon: { xe: 'xe-jeep', at: [276, -258, 1.2] }, task: 'Chở sô cô la về hầm', sau: { who: 'Mây', lines: ['Ngon ghê! Ủa, tui mới ăn có hai mươi đồng thôi mà.'] } },
      ] },
      { id: 'chan', ten: 'Rượt đuổi giữa phố', note: 'Xe thể thao, áp sát, bốn sao', giay: 200, buoc: [
        { k: 'duoi', xe: 'xe-tai', tu: [405, 0], qua: [[405, -50], [355, -50], [355, 50], [255, 50], [255, -50], [355, -50]], giu: 7, muon: { xe: 'xe-the-thao', at: [429, 97, 0] }, task: 'Áp sát xe chở xu giả' },
        { k: 'thoat', sao: 4, task: 'Cả phố náo loạn! Cắt đuôi công an' },
        { k: 'toi', at: VE, r: 13, giay: 120, task: 'Về hầm chia sô cô la', sau: { who: 'Bông thợ máy', lines: ['Đếm được một ngàn hai trăm đồng, bốn trăm đồng bị chảy. Chia phần thôi!'] } },
      ] },
    ] },
];
export const vuOf = (id: string) => PHI_VU.find((v) => v.id === id);
export const TONG_VU = PHI_VU.length * 2;
/** Mấy sao: ba sao khi không hỏng lần nào và kịp giờ. */
export const saoVu = (c: CachLam, giay: number, hong: number) => (!hong && giay <= c.giay ? 3 : hong <= 1 && giay <= c.giay * 1.6 ? 2 : 1);
/** Tiền thưởng: càng nhiều sao càng cao, lần đầu làm theo cách này được trọn, làm lại được một nửa. */
export const tienVu = (v: PhiVu, sao: number, lanDau: boolean, ban: BanId) => Math.round(v.xu * [0.65, 0.85, 1.1][sao - 1] * (lanDau ? 1 : 0.5) * (1 - banVu(ban).phan));
