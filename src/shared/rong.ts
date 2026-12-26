import { BAC, bacCua, canDiem, HE_SO, KY_NANG, type NangId } from '../data/ky-nang.ts';
import { REGIONS } from '../data/the-gioi.ts';
import { PHAN, TRUYEN } from '../data/cot-truyen.ts';
import { DOC, DOC_XA, DOC_THUONG, DOC_XU, TRO_CHOI, ANH, ANH_THUONG, ANH_XU, BIRDS, BIRD_BONUS, BIRD_PAY, BIRD_SET, FINE, GARA, HEROES, RACES, REGION_PAY, VIEC_XE, heroOf, raceOf, type ViecXe } from '../data/rong.ts';
import { KET_DAY, NHA_DAT, nhaOf } from '../data/nha.ts';
import { NGOC, NGOC_DU, NGOC_XU, RUONG, RUONG_XU } from '../data/lan-bien.ts';
import { THA_GIAY, THA_XU, THU, thuOf, type ThuId } from '../data/thu-cung.ts';
import { ANH_CHO } from '../data/mang.ts';
import { PHA_LE, PHA_LE_DU, PHA_LE_XU, VE_TAU } from './mat-trang.ts';
import { CANH, CANH_XU, canhOf, type CanhId } from '../data/phim.ts';
import { KHO, NGAN, TONG_DO, docBo, monOf, type BoDo, type Ngan } from '../data/tu-do.ts';
import { dangBai, newMang, taiTro, restoreMang, type MangState } from './mang.ts';
import { CA, CA_MOI, LAO_NGU, caOf, giaCa } from '../data/ca.ts';
import { BAN_VU, TONG_VU, tienVu, vuOf, type BanId } from '../data/phi-vu.ts';
import { CHUYEN_PHU } from '../data/chuyen-phu.ts';
import { NGAY_DU, NGAY_XU, VIEC_NGAY, viecNgay, type ViecNgay } from '../data/viec-ngay.ts';
import { applyVuon, newVuon, restoreVuon, VUON_TYPES, type VuonCommand, type VuonState } from './nong-trai.ts';
import { MOC, MOC_NGUOI } from '../data/bao-tang.ts';
import { GOC_VIT, gocVitOf } from '../data/vit-vang.ts';
import { LAO_NONG } from '../data/nong-trai.ts';
import { HIEP_SI, SU_KIEN, type SuKienId } from '../data/su-kien.ts';
import { XE, type XeId } from '../data/xe.ts';
import { applyXay, goi, mo, type XayCommand } from './xay.ts';
import { XE_LOA_DIEM } from './ruoc-loa.ts';
import { DIA_BAY_DIEM } from './tia-hut.ts';
import { giaSua } from './hu-xe.ts';
import { NHU, NHU_DU, NHU_XU } from './hang.ts';
import { BAN_THAN, QUA_CHI_COT, TIM_DAY, TIM_NHO, banOf, timOf } from '../data/ban-than.ts';

/** Luật thế giới mở: việc theo xe, đua, chim Lạc, gara, nhân vật, tiền phạt. Không dùng Three.js. */
export interface RongState {
  /** Số chuyến đã xong của từng loại việc, và chuỗi chuyến liên tiếp hiện tại. */
  trips: Partial<Record<ViecXe, number>>; streak: number;
  /** Giây nhanh nhất và hạng cao nhất của từng cuộc đua. */
  best: Record<string, number>; place: Record<string, number>;
  birds: number[];
  /** Xe riêng, cấp máy, xe đã gắn ni-tơ. */
  cars: XeId[]; tune: Partial<Record<XeId, number>>; nitro: XeId[]; paint: Partial<Record<XeId, string>>;
  /** Xe riêng đang hư bao nhiêu phần trăm; 100 là chết máy hoặc nằm dưới nước. */
  hong: Partial<Record<XeId, number>>;
  hero: string;
  seen: string[];
  fines: number; escapes: number;
  /** Chỗ đứng lần trước, để mở game là chơi tiếp tại đó. */
  at: [number, number] | null;
  /** Cốt truyện: đang ở chương mấy, bước mấy. Chương bằng tổng số chương là đã xong. */
  story: [number, number];
  /** Nơi đã chụp cho album. */
  photos: string[];
  /** Điểm cao nhất của các trò chơi nhỏ. */
  games: Record<string, number>;
  /** Dốc nhảy xe đã chinh phục, và cú bay xa nhất (mét). */
  jumps: number[]; leap: number;
  /** Số giây đã chơi, nhà và tiệm đã mua, lần lấy lời gần nhất của từng tiệm. */
  time: number; nha: string[]; loi: Record<string, number>;
  /** Sổ cá: con nặng nhất từng câu của mỗi loài, tính bằng ký. */
  ca: Record<string, number>;
  /** Việc trong ngày: ngày thứ mấy, đã làm mỗi loại bao nhiêu, việc nào xong rồi. */
  ngay: { d: number; n: Partial<Record<ViecNgay, number>>; xong: ViecNgay[] };
  /** Chuyện phụ đã nghe xong. */
  phu: string[];
  /** Phi vụ đã làm: `vụ.cách` và số sao cao nhất. */
  vu: Record<string, number>;
  /** Ngọc trai và rương báu đã mò được dưới biển Hòn Mun. */
  ngoc: number[];
  /** Pha lê đã nhặt trên Mặt Trăng. */
  phaLe: number[];
  /** Nhũ vàng đã gõ trong Hang Sơn Đoòng. */
  nhu: number[];
  /** Bãi Đất Trống: các viên đã xây, gói gọn thành chuỗi. */
  dat: string;
  /** Số sao mỗi cảnh đóng thế. */
  phim: Partial<Record<CanhId, number>>;
  /** Tủ đồ: món đã mua (`ngăn:món`) và bộ đang mặc; chưa phối đồ thì theo sạp chị Ban. */
  tu: { co: string[]; mac: BoDo | null };
  /** Thú cưng đã nhận nuôi, con đang dẫn theo, lần gần nhất mèo tha xu về. */
  thu: ThuId[]; theo: ThuId | ''; tha: number;
  mang: MangState;
  /** Số lần giúp người dọc đường. */
  helped: number;
  /** Điểm luyện của từng kỹ năng. */
  nang: Partial<Record<NangId, number>>;
  /** Nông trại: luống đang trồng, kho nông sản. */
  vuon: VuonState;
  /** Góc phố đã giành lại từ băng Vịt Vàng. */
  pho: string[];
  /** Mốc khám phá đã lãnh thưởng ở Nhà Truyền Thống. */
  moc: number[];
  /** Bạn thân: điểm thân của từng người đã quen, ngày hỏi thăm gần nhất, lần nhờ gần nhất. */
  than: Record<string, number>; tham: Record<string, number>; nho: Record<string, number>;
}
export type RongCommand =
  | VuonCommand | XayCommand
  | { type: 'giai-phong'; id: string }
  | { type: 'ket-ban'; id: string } | { type: 'tham-ban'; id: string; hop: boolean } | { type: 'di-choi'; id: string; hop: boolean } | { type: 'nho-ban'; id: string }
  | { type: 'moc'; i: number }
  | { type: 'luyen'; id: NangId; n: number }
  | { type: 'xong-chuyen'; viec: ViecXe; metres: number; care: number }
  | { type: 'hong-chuyen' }
  | { type: 'xong-dua'; race: string; seconds: number; place: number }
  | { type: 'nhat-chim'; i: number }
  | { type: 'mua-xe'; xe: XeId } | { type: 'do-may'; xe: XeId } | { type: 'gan-ni-to'; xe: XeId } | { type: 'son-xe'; xe: XeId; color: string }
  /** Sửa chiếc xe đang hư `hu` phần trăm; ghi lại xe riêng đang hư tới đâu. */
  | { type: 'sua-xe'; xe: XeId; hu: number } | { type: 'xe-hong'; xe: XeId; hu: number }
  | { type: 'chon-nguoi'; id: string }
  | { type: 'toi-vung'; id: string }
  | { type: 'nop-phat'; stars: number } | { type: 'thoat-duoi' }
  | { type: 'nho-cho'; x: number; z: number }
  | { type: 'truyen'; ch: number; step: number }
  /** Nhảy cóc tới đầu một phần sau, không thưởng. */
  | { type: 'nhay-chuong'; ch: number }
  | { type: 'chup-anh'; id: string }
  | { type: 'tro-choi'; id: string; score: number }
  | { type: 'bay-doc'; i: number; metres: number }
  | { type: 'mua-nha'; id: string } | { type: 'lay-loi'; id: string } | { type: 'giup-nguoi'; id: SuKienId } | { type: 'chuyen-phu'; id: string } | { type: 'phi-vu'; id: string; cach: string; sao: number; ban: BanId } | { type: 'cau-ca'; id: string; kg: number } | { type: 'sang-ngay'; d: number } | { type: 'mo-ngoc'; i: number }
  | { type: 'go-nhu'; i: number } | { type: 'nhan-nuoi'; id: ThuId } | { type: 'dan-thu'; id: ThuId | '' } | { type: 'thu-tha' } | { type: 'dang-anh'; id: string } | { type: 'tai-tro' } | { type: 'mua-ve' } | { type: 'xong-canh'; id: CanhId; sao: number } | { type: 'mua-do'; ngan: Ngan; id: string } | { type: 'mac-do'; bo: BoDo | null } | { type: 'nhat-pha-le'; i: number };
export const RONG_TYPES = new Set([...VUON_TYPES, 'ket-ban', 'tham-ban', 'di-choi', 'nho-ban', 'xay', 'pha', 'don-dat', 'nhay-chuong', 'giai-phong', 'go-nhu', 'moc', 'luyen', 'phi-vu', 'xong-chuyen', 'hong-chuyen', 'xong-dua', 'nhat-chim', 'mua-xe', 'do-may', 'gan-ni-to', 'son-xe', 'sua-xe', 'xe-hong', 'chon-nguoi', 'toi-vung', 'nop-phat', 'thoat-duoi', 'nho-cho', 'truyen', 'chup-anh', 'tro-choi', 'bay-doc', 'mua-nha', 'lay-loi', 'giup-nguoi', 'chuyen-phu', 'cau-ca', 'sang-ngay', 'mo-ngoc', 'nhan-nuoi', 'dan-thu', 'thu-tha', 'dang-anh', 'tai-tro', 'mua-do', 'mac-do', 'xong-canh', 'mua-ve', 'nhat-pha-le']);

export const newRong = (): RongState => ({ than: {}, tham: {}, nho: {}, dat: '', vuon: newVuon(), pho: [], moc: [], nang: {}, vu: {}, trips: {}, streak: 0, best: {}, place: {}, birds: [], cars: [], tune: {}, nitro: [], paint: {}, hong: {}, hero: 'minh', seen: ['lang'], fines: 0, escapes: 0, at: null, story: [0, 0], photos: [], games: {}, jumps: [], leap: 0, time: 0, nha: [], loi: {}, helped: 0, phu: [], ngoc: [], phaLe: [], nhu: [], phim: {}, tu: { co: [], mac: null }, thu: [], theo: '', tha: 0, mang: newMang(), ca: {}, ngay: { d: 0, n: {}, xong: [] } });

export const medalOf = (id: string, seconds: number | undefined) => { const r = raceOf(id); if (!r || !seconds) return 0; return seconds <= r.medal[0] ? 3 : seconds <= r.medal[1] ? 2 : seconds <= r.medal[2] ? 1 : 0; };
/** Tiền lời đang nằm trong két của một tiệm. */
export const loiOf = (r: RongState, id: string) => (r.nha.includes(id) ? Math.floor(((nhaOf(id)?.loi ?? 0) * Math.min(KET_DAY, Math.max(0, r.time - (r.loi[id] ?? 0)))) / 600) : 0);
const wins = (r: RongState) => RACES.filter((q) => r.place[q.id] === 1).length;
/** Hệ số tiền công: tài của nhân vật cộng thêm bậc Mát tay. */
const congTra = (r: RongState) => (heroOf(r.hero).pay ?? 1) + bacCua(r.nang, 'kheo') * HE_SO.kheo;
/** Đã mở nhân vật này chưa. */
export function heroOpen(r: RongState, id: string): boolean {
  switch (id) {
    case 'minh': return true;
    case 'teo': return (r.trips['cho-khach'] ?? 0) >= 5;
    case 'may': return r.birds.length >= 9;
    case 'ut': return (r.trips.thuyen ?? 0) >= 4;
    case 'ba-don': return r.seen.length >= 10;
    case 'co': return medalOf('troi', r.best.troi) > 0;
    case 'bay': return wins(r) >= 4;
    case 'hiep-si': return r.helped >= HIEP_SI;
    case 'chieng': return (r.games['cong-chieng'] ?? 0) >= 6;
    case 'rong': return (r.games['cau-hang'] ?? 0) >= 25;
    case 'noel': return medalOf('tuyet', r.best.tuyet) > 0;
    case 'ky-thu': return (r.games['co-tuong'] ?? 0) >= 14;
    case 'cuu-ho': return (r.games['cuu-lut'] ?? 0) >= 120;
    case 'trang-nguyen': return (r.games['thi-trang'] ?? 0) >= 90;
    case 'than-tien': return (r.games['ky-xa'] ?? 0) >= 180;
    case 'su-gia': return r.moc.includes(MOC_NGUOI);
    case 'co-thu': return (r.games.bida ?? 0) >= 80;
    case 'ong-dia': return (r.games['mai-hoa'] ?? 0) >= 90;
    case 'do-vat': return (r.games['dau-vat'] ?? 0) >= 85 && (r.games['du-tien'] ?? 0) >= 85;
    case 'be-loc': return (r.games['qua-lang'] ?? 0) >= 80;
    case 'may-tuyet': return (r.games['truot-may'] ?? 0) >= 85 && (r.games['truot-van'] ?? 0) >= 80;
    case 'phi-cong': return (r.games['nhay-du'] ?? 0) >= 85 && (r.games['tau-luon'] ?? 0) >= 80;
    case 'van-dong': return ['pickleball', 'bong-ro', 'truot-van'].every((g) => (r.games[g] ?? 0) >= 80);
    case 'khao-co': return (r.games['khai-quat'] ?? 0) >= 80 && (r.games.safari ?? 0) >= 80;
    case 'vua-ky': return (r.games.bowling ?? 0) >= 90 && (r.games['xep-gach'] ?? 0) >= 1000;
    case 'quen-pho': return Object.values(r.than).filter((n) => n >= TIM_DAY).length >= 4;
    case 'bat-ma': return (r.games['nha-ma'] ?? 0) >= 85;
    case 'cam-chich': return (r.games['ghe-ngo'] ?? 0) >= 85;
    case 'gan-day': return (r.games['tau-luon'] ?? 0) >= 80;
    case 'doi-truong': return (r.games['cuop-co'] ?? 0) >= 80;
    case 'vua-bai': return (r.games['tien-len'] ?? 0) >= 70;
    case 'co-loto': return (r.games['lo-to'] ?? 0) >= 60;
    case 'gon-thu': return (r.games.gon ?? 0) >= 60;
    case 'tham-hiem': return r.nhu.length >= NHU.length;
    case 'ti-sao': return r.story[0] >= 45;
    case 'te-thien': return (r.games['duong-may'] ?? 0) >= 100;
    case 'keo-gay': return (r.games['tranh-qua'] ?? 0) >= 40;
    case 'dai-ca-vit': return r.pho.length >= GOC_VIT.length;
    case 'lao-nong': return r.vuon.gat >= LAO_NONG;
    case 'tien-dao': return (r.games['bong-xe'] ?? 0) >= 54;
    case 'tac-ke': return (r.games['tron-tim'] ?? 0) >= 85;
    case 'ca-si': return (r.games.karaoke ?? 0) >= 90;
    case 'truong-tau': return (r.games['lai-tau'] ?? 0) >= 26;
    case 'chi-hang': return (r.games['an-banh'] ?? 0) >= 60;
    case 'dong-the': return CANH.every((c) => (r.phim[c.id] ?? 0) >= 2);
    case 'phi-hanh': return r.phaLe.length >= PHA_LE.length;
    case 'thuy-cung': return r.ngoc.length >= NGOC.length;
    case 'te-nuoc': return (r.games['sung-nuoc'] ?? 0) >= 40;
    case 'lao-ngu': return Object.keys(r.ca).length >= LAO_NGU;
    case 'dao-vu': return Object.keys(r.vu).length >= TONG_VU;
    case 'ke-chuyen': return r.phu.length >= CHUYEN_PHU.length;
    case 'dai-gia': return r.nha.length >= 6;
    case 'teu': return r.birds.length >= BIRDS.length;
    default: return false;
  }
}
export const tripPay = (r: RongState, viec: ViecXe, metres: number, care: number) => {
  const v = VIEC_XE[viec], full = v.base + (v.rate * Math.min(3000, Math.max(0, metres))) / 100;
  return Math.max(1, Math.round(full * (0.6 + 0.4 * Math.min(1, Math.max(0, care))) * (1 + Math.min(5, r.streak) * 0.08) * congTra(r)));
};
/** Tiền thưởng đua: về nhất lần đầu được đủ, thắng lại hoặc về sau thì ít hơn. */
export const racePay = (r: RongState, id: string, place: number) => { const q = raceOf(id)!, first = r.place[id] !== 1; return place === 1 ? (first ? q.pay : Math.ceil(q.pay * 0.35)) : place === 2 ? Math.ceil(q.pay * 0.25) : place === 3 ? Math.ceil(q.pay * 0.12) : 0; };
export const tuneOf = (r: RongState, x: XeId) => (r.cars.includes(x) ? 1 + (r.tune[x] ?? 0) * 0.07 : 1);

/** Trả về số xu được hoặc mất; null là lệnh không hợp lệ. */
/** Đã có món này trong tủ chưa. */
export const coDo = (r: RongState, n: Ngan, id: string) => { const q = monOf(n, id); return !!q && (!q.gia || r.tu.co.includes(`${n}:${id}`)); };

export function applyRong(r: RongState, c: RongCommand, money: { coins: number; spendable: number }): number | null {
  const known = c.type === 'cau-ca' && c.id in r.ca, record = c.type === 'tro-choi' ? r.games[c.id] ?? 0 : 0, got = run(r, c, money), k = got === null ? null : c.type === 'xong-chuyen' ? 'chuyen' : c.type === 'xong-dua' ? (c.place <= 3 ? 'dua' : null) : c.type === 'tro-choi' ? (c.score > 0 ? 'tro' : null) : c.type === 'cau-ca' ? 'ca' : c.type === 'giup-nguoi' ? (got ? 'giup' : null) : c.type === 'bay-doc' ? (c.metres >= DOC_XA ? 'bay' : null) : null;
  if (got !== null) post(r, c, got, known, record);
  if (got === null || !k) return got;
  const q = r.ngay, job = viecNgay(q.d).find((v) => v.k === k);
  q.n[k] = (q.n[k] ?? 0) + 1;
  if (!job || q.xong.includes(k) || q.n[k]! < job.n) return got;
  q.xong.push(k);
  return got + NGAY_XU + (q.xong.length === 3 ? NGAY_DU : 0);
}
/** Chuyện nào đáng khoe thì tự lên mạng. */
function post(r: RongState, c: RongCommand, got: number, known: boolean, record: number) {
  const m = r.mang, t = r.time;
  switch (c.type) {
    case 'truyen': if (r.story[0] > c.ch) dangBai(m, 'truyen', TRUYEN[c.ch].ten, t); break;
    case 'xong-dua': if (c.place <= 3) dangBai(m, 'dua', raceOf(c.race)!.name, t, c.place === 1 ? 1.3 : 0.6); break;
    case 'toi-vung': dangBai(m, 'vung', REGIONS.find((q) => q.id === c.id)!.name, t); break;
    case 'mua-xe': dangBai(m, 'xe', XE[c.xe].name, t); break;
    case 'mua-nha': dangBai(m, 'nha', nhaOf(c.id)!.name, t); break;
    case 'cau-ca': if (!known) dangBai(m, 'ca', caOf(c.id)!.name, t); break;
    case 'giup-nguoi': if (got) dangBai(m, 'giup', '', t); break;
    case 'chuyen-phu': dangBai(m, 'phu', CHUYEN_PHU.find((q) => q.id === c.id)!.ten, t); break;
    case 'phi-vu': dangBai(m, 'vu', vuOf(c.id)!.ten, t, 0.5 + c.sao * 0.3); break;
    case 'bay-doc': if (c.metres >= DOC_XA) dangBai(m, 'doc', String(Math.round(c.metres)), t); break;
    case 'thoat-duoi': dangBai(m, 'thoat', '', t); break;
    case 'nop-phat': dangBai(m, 'phat', '', t); break;
    case 'mo-ngoc': dangBai(m, 'ngoc', c.i === RUONG ? 'rương báu' : 'viên ngọc trai', t); break;
    case 'xong-canh': dangBai(m, 'phim', canhOf(c.id)!.name, t); break;
    case 'nhat-pha-le': dangBai(m, 'pha-le', '', t); break;
    case 'nhan-nuoi': dangBai(m, 'thu', thuOf(c.id)!.name, t); break;
    case 'dang-anh': dangBai(m, 'anh', REGIONS.find((q) => q.id === c.id)?.name ?? 'ngoài khơi', t); break;
    case 'tro-choi': if (record > 0 && c.score > record) dangBai(m, 'tro', TRO_CHOI[c.id].name, t); break;
  }
}
/** Chơi được bao nhiêu phần của thế giới mở: từng mục có mấy trên mấy. */
export const tienDo = (r: RongState): { name: string; have: number; all: number }[] => [
  { name: 'Cốt truyện', have: r.story[0], all: TRUYEN.length }, { name: 'Chuyện của người lạ', have: r.phu.length, all: CHUYEN_PHU.length },
  { name: 'Phi vụ', have: Object.keys(r.vu).length, all: TONG_VU }, { name: 'Vùng đã tới', have: r.seen.length, all: REGIONS.length }, { name: 'Chim Lạc vàng', have: r.birds.length, all: BIRDS.length },
  { name: 'Cuộc đua về nhất', have: wins(r), all: RACES.length }, { name: 'Dốc bay xe', have: r.jumps.length, all: DOC.length },
  { name: 'Album ảnh', have: r.photos.length, all: ANH.length }, { name: 'Sổ cá', have: Object.keys(r.ca).length, all: CA.length },
  { name: 'Kho báu đáy biển', have: r.ngoc.length, all: NGOC.length }, { name: 'Trò chơi đã thử', have: Object.values(r.games).filter((n) => n > 0).length, all: Object.keys(TRO_CHOI).length }, { name: 'Nhà và tiệm', have: r.nha.length, all: NHA_DAT.length },
  { name: 'Sao đóng phim', have: CANH.reduce((s, c) => s + (r.phim[c.id] ?? 0), 0), all: CANH.length * 3 }, { name: 'Món trong tủ đồ', have: r.tu.co.length, all: TONG_DO }, { name: 'Nhũ vàng trong hang', have: r.nhu.length, all: NHU.length }, { name: 'Pha lê Mặt Trăng', have: r.phaLe.length, all: PHA_LE.length }, { name: 'Thú cưng', have: r.thu.length, all: THU.length }, { name: 'Nhân vật đã mở', have: HEROES.filter((h) => heroOpen(r, h.id)).length, all: HEROES.length }, { name: 'Giúp người dọc đường', have: Math.min(HIEP_SI, r.helped), all: HIEP_SI },
  { name: 'Bạn chí cốt', have: Object.values(r.than).filter((n) => n >= TIM_DAY).length, all: BAN_THAN.length }, { name: 'Góc phố giành lại', have: r.pho.length, all: GOC_VIT.length },
];
export const phanTram = (r: RongState) => { const l = tienDo(r); return Math.floor((l.reduce((s, q) => s + q.have / q.all, 0) / l.length) * 100); };
/** Còn mấy giây nữa mới nhờ người này được tiếp. */
export const choNho = (r: RongState, id: string) => (id in r.nho ? Math.max(0, (banOf(id)?.giup.cho ?? 0) - (r.time - r.nho[id])) : 0);
/** Thêm điểm thân; lần đầu đầy tim thì được tặng quà chí cốt. */
const than = (r: RongState, id: string, n: number) => { const cu = r.than[id]; r.than[id] = Math.min(TIM_DAY, cu + n); return cu < TIM_DAY && r.than[id] >= TIM_DAY ? QUA_CHI_COT : 0; };
function run(r: RongState, c: RongCommand, money: { coins: number; spendable: number }): number | null {
  const buy = (price: number | undefined, act: () => void) => { if (price === undefined || money.spendable < price) return null; act(); return -price; };
  switch (c.type) {
    case 'xong-chuyen': {
      if (!Object.hasOwn(VIEC_XE, c.viec) || !Number.isFinite(c.metres) || !Number.isFinite(c.care)) return null;
      const pay = tripPay(r, c.viec, c.metres, c.care);
      r.trips[c.viec] = (r.trips[c.viec] ?? 0) + 1;
      r.streak++;
      return pay;
    }
    case 'giai-phong': {
      const g = gocVitOf(c.id); if (!g || r.pho.includes(g.id)) return null;
      r.pho.push(g.id); if (r.pho.length === GOC_VIT.length && !r.cars.includes('xe-vit')) r.cars.push('xe-vit');
      return Math.round(g.xu * congTra(r));
    }
    case 'ket-ban': if (!banOf(c.id) || c.id in r.than) return null; r.than[c.id] = 0; return 0;
    case 'tham-ban': if (!(c.id in r.than) || r.tham[c.id] === r.ngay.d) return null; r.tham[c.id] = r.ngay.d; return than(r, c.id, c.hop ? 1 : 0);
    case 'di-choi': if (!(c.id in r.than)) return null; return 5 + timOf(r.than[c.id]) * 2 + than(r, c.id, c.hop ? 2 : 1);
    case 'nho-ban': {
      const g = banOf(c.id)?.giup; if (!g || !((r.than[c.id] ?? 0) >= TIM_NHO) || choNho(r, c.id) > 0) return null;
      r.nho[c.id] = r.time; if (g.k === 'hat') r.streak = Math.max(r.streak, 5); if (g.k === 'tieng') dangBai(r.mang, 'phu', 'buổi phỏng vấn với Cô Lam', r.time, 2.5); return g.k === 'xu' ? g.xu : 0;
    }
    case 'moc': {
      const m = MOC[c.i]; if (!m || r.moc.includes(c.i) || phanTram(r) < m.p) return null;
      r.moc.push(c.i); return m.xu;
    }
    case 'xay': case 'pha': case 'don-dat': return applyXay(r, c, buy);
    case 'gieo': case 'tuoi': case 'gat': case 'ban-nong': case 'mo-luong': case 'mua-bom': return applyVuon(r.vuon, c, r.time, r.ngay.d, buy);
    case 'hong-chuyen': r.streak = 0; return 0;
    case 'xong-dua': {
      if (!raceOf(c.race) || !(c.seconds > 5) || !Number.isInteger(c.place) || c.place < 1) return null;
      const pay = Math.round(racePay(r, c.race, c.place) * congTra(r));
      r.best[c.race] = Math.min(r.best[c.race] ?? Infinity, Math.round(c.seconds * 10) / 10);
      r.place[c.race] = Math.min(r.place[c.race] ?? 99, c.place);
      return pay;
    }
    case 'nhat-chim':
      if (!Number.isInteger(c.i) || c.i < 0 || c.i >= BIRDS.length || r.birds.includes(c.i)) return null;
      r.birds.push(c.i);
      return BIRD_PAY + (r.birds.length % BIRD_SET ? 0 : BIRD_BONUS);
    case 'mua-xe': return r.cars.includes(c.xe) ? null : buy(GARA.price[c.xe], () => r.cars.push(c.xe));
    case 'do-may': { const k = r.tune[c.xe] ?? 0; return r.cars.includes(c.xe) ? buy(GARA.tune[k], () => { r.tune[c.xe] = k + 1; }) : null; }
    case 'gan-ni-to': return !r.cars.includes(c.xe) || r.nitro.includes(c.xe) ? null : buy(GARA.nitro, () => r.nitro.push(c.xe));
    case 'son-xe': return /^#[0-9a-f]{6}$/i.test(c.color) && Object.hasOwn(XE, c.xe) ? buy(GARA.paint, () => { if (r.cars.includes(c.xe)) r.paint[c.xe] = c.color; }) : null;
    case 'sua-xe': return Object.hasOwn(XE, c.xe) && c.hu > 0 && c.hu <= 100 ? buy(giaSua(c.xe, c.hu), () => { delete r.hong[c.xe]; }) : null;
    case 'xe-hong': if (!r.cars.includes(c.xe) || !(c.hu >= 0 && c.hu <= 100)) return null; if (c.hu < 1) delete r.hong[c.xe]; else r.hong[c.xe] = Math.round(c.hu); return 0;
    case 'chon-nguoi': if (!HEROES.some((h) => h.id === c.id) || !heroOpen(r, c.id) || r.hero === c.id) return null; r.hero = c.id; return 0;
    case 'toi-vung': if (!REGIONS.some((q) => q.id === c.id) || r.seen.includes(c.id)) return null; r.seen.push(c.id); return REGION_PAY;
    case 'nop-phat': if (!(c.stars >= 1 && c.stars <= 5)) return null; r.fines++; return -Math.min(money.coins, Math.ceil(c.stars) * FINE);
    case 'thoat-duoi': r.escapes++; return 0;
    case 'nhay-chuong': if (c.ch <= r.story[0] || !PHAN.some((p) => p.tu === c.ch)) return null; r.story = [c.ch, 0]; return 0;
    case 'truyen': {
      // Chỉ đi tới đúng bước kế tiếp; xong bước cuối thì sang chương sau và nhận thưởng.
      const [ch, step] = r.story, q = TRUYEN[ch];
      if (!q || c.ch !== ch || c.step !== step) return null;
      if (step + 1 < q.buoc.length) { r.story = [ch, step + 1]; return 0; }
      r.story = [ch + 1, 0];
      if (q.xe && !r.cars.includes(q.xe)) r.cars.push(q.xe);
      return Math.round(q.xu * congTra(r));
    }
    case 'chup-anh': if (!ANH.some((a) => a.id === c.id) || r.photos.includes(c.id)) return null; r.photos.push(c.id); return ANH_XU + (r.photos.length === ANH.length ? ANH_THUONG : 0);
    case 'tro-choi': {
      const g = Object.hasOwn(TRO_CHOI, c.id) ? TRO_CHOI[c.id] : undefined;
      if (!g || !Number.isInteger(c.score) || c.score < 0) return null;
      const old = r.games[c.id] ?? 0;
      r.games[c.id] = Math.max(old, c.score);
      // Lên tới đỉnh Đường Lên Mây thì được tặng mây cưỡi.
      if (c.id === 'tia-hut' && c.score >= DIA_BAY_DIEM && !r.cars.includes('dia-bay')) r.cars.push('dia-bay');
      if (c.id === 'ruoc-loa' && c.score >= XE_LOA_DIEM && !r.cars.includes('xe-loa')) r.cars.push('xe-loa');
      if (c.id === 'ghe-ngo' && c.score >= 70 && !r.cars.includes('ghe-ngo')) r.cars.push('ghe-ngo');
      if (c.id === 'duong-may' && c.score >= 100 && !r.cars.includes('can-dau-van')) r.cars.push('can-dau-van');
      // Điểm càng cao thưởng càng nhiều, phá kỷ lục được thêm.
      return Math.min(g.max, Math.floor(c.score / g.per)) + (c.score > old && c.score >= g.per ? 2 : 0);
    }
    case 'bay-doc': {
      if (!(c.metres > 0 && c.metres < 400) || !Number.isInteger(c.i)) return null;
      r.leap = Math.max(r.leap, Math.round(c.metres));
      if (c.i < 0 || c.i >= DOC.length || r.jumps.includes(c.i)) return 0;
      r.jumps.push(c.i);
      return DOC_XU + (r.jumps.length === DOC.length ? DOC_THUONG : 0);
    }
    case 'mua-nha': return r.nha.includes(c.id) ? null : buy(nhaOf(c.id)?.price, () => { r.nha.push(c.id); r.loi[c.id] = r.time; });
    case 'lay-loi': { const n = loiOf(r, c.id); if (!n) return null; r.loi[c.id] = r.time; return n; }
    case 'luyen': if (!KY_NANG.some((k) => k.id === c.id) || !(c.n > 0) || c.n > 2000) return null; r.nang[c.id] = Math.min(canDiem(c.id, BAC), (r.nang[c.id] ?? 0) + c.n); return 0;
    case 'giup-nguoi': { const e = Object.hasOwn(SU_KIEN, c.id) ? SU_KIEN[c.id] : undefined; if (!e) return null; if (e.pay) r.helped++; return Math.round(e.pay * congTra(r)); }
    case 'chuyen-phu': { const q = CHUYEN_PHU.find((x) => x.id === c.id); if (!q || r.phu.includes(q.id)) return null; r.phu.push(q.id); return Math.round(q.xu * congTra(r)); }
    case 'phi-vu': {
      const v = vuOf(c.id), k = `${c.id}.${c.cach}`;
      if (!v || !v.cach.some((q) => q.id === c.cach) || ![1, 2, 3].includes(c.sao) || !BAN_VU.some((b) => b.id === c.ban)) return null;
      const first = !r.vu[k]; r.vu[k] = Math.max(r.vu[k] ?? 0, c.sao);
      return Math.round(tienVu(v, c.sao, first, c.ban) * congTra(r));
    }
    case 'cau-ca': {
      const q = caOf(c.id);
      if (!q || !(c.kg >= q.kg[0] - 0.06 && c.kg <= q.kg[1] + 0.06)) return null;
      const fresh = !(q.id in r.ca);
      r.ca[q.id] = Math.max(r.ca[q.id] ?? 0, c.kg);
      return Math.round((giaCa(q, c.kg) + (fresh ? CA_MOI : 0)) * congTra(r));
    }
    case 'mo-ngoc':
      if (!Number.isInteger(c.i) || c.i < 0 || c.i >= NGOC.length || r.ngoc.includes(c.i)) return null;
      r.ngoc.push(c.i);
      return (c.i === RUONG ? RUONG_XU : NGOC_XU) + (r.ngoc.length === NGOC.length ? NGOC_DU : 0);
    case 'mua-do': { const q = Object.hasOwn(KHO, c.ngan) ? monOf(c.ngan, c.id) : undefined; return !q || !q.gia || r.tu.co.includes(`${c.ngan}:${c.id}`) ? null : buy(q.gia, () => r.tu.co.push(`${c.ngan}:${c.id}`)); }
    case 'mac-do': {
      const bo = c.bo && docBo(c.bo);
      if (bo && !NGAN.every((n) => coDo(r, n, bo[n]))) return null;
      r.tu.mac = bo; if (bo) r.hero = 'minh';
      return 0;
    }
    case 'xong-canh': {
      if (!canhOf(c.id) || ![1, 2, 3].includes(c.sao)) return null;
      const old = r.phim[c.id] ?? 0; r.phim[c.id] = Math.max(old, c.sao);
      return Math.max(0, c.sao - old) * CANH_XU + 3;
    }
    case 'mua-ve': return buy(VE_TAU, () => {});
    case 'nhat-pha-le':
      if (!Number.isInteger(c.i) || c.i < 0 || c.i >= PHA_LE.length || r.phaLe.includes(c.i)) return null;
      r.phaLe.push(c.i);
      return PHA_LE_XU + (r.phaLe.length === PHA_LE.length ? PHA_LE_DU : 0);
    case 'go-nhu':
      if (!Number.isInteger(c.i) || c.i < 0 || c.i >= NHU.length || r.nhu.includes(c.i)) return null;
      r.nhu.push(c.i);
      return NHU_XU + (r.nhu.length === NHU.length ? NHU_DU : 0);
    case 'nhan-nuoi': return r.thu.includes(c.id) ? null : buy(thuOf(c.id)?.price, () => { r.thu.push(c.id); r.theo = c.id; r.tha = r.time; });
    case 'dan-thu': if ((c.id !== '' && !r.thu.includes(c.id)) || r.theo === c.id) return null; r.theo = c.id; r.tha = r.time; return 0;
    case 'thu-tha': if (r.theo !== 'meo' || r.time - r.tha < THA_GIAY) return null; r.tha = r.time; return THA_XU;
    case 'dang-anh': if (r.time - r.mang.anh < ANH_CHO) return null; r.mang.anh = r.time; return 0;
    case 'tai-tro': return taiTro(r.mang);
    case 'sang-ngay': if (!Number.isInteger(c.d) || c.d < 0 || c.d === r.ngay.d) return null; r.ngay = { d: c.d, n: {}, xong: [] }; return 0;
    case 'nho-cho': if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return null; r.at = [Math.round(c.x), Math.round(c.z)]; return 0;
  }
}

export function restoreRong(raw: unknown): RongState {
  const base = newRong(), r = raw as Partial<RongState> | null;
  if (!r || typeof r !== 'object') return base;
  const nums = (v: unknown, ok: (k: string) => boolean) => { const o: Record<string, number> = {}; if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (ok(k) && typeof n === 'number' && Number.isFinite(n) && n >= 0) o[k] = n; return o; };
  const list = <X>(v: unknown, ok: (x: X) => boolean) => (Array.isArray(v) ? [...new Set(v as X[])].filter(ok) : []);
  const isXe = (k: string) => Object.hasOwn(XE, k), isRace = (k: string) => !!raceOf(k);
  base.trips = nums(r.trips, (k) => Object.hasOwn(VIEC_XE, k));
  base.best = nums(r.best, isRace); base.place = nums(r.place, isRace);
  base.birds = list<number>(r.birds, (i) => Number.isInteger(i) && i >= 0 && i < BIRDS.length);
  base.cars = list<XeId>(r.cars, isXe); base.nitro = list<XeId>(r.nitro, (x) => base.cars.includes(x));
  base.hong = nums(r.hong, (k) => base.cars.includes(k as XeId)); for (const k of Object.keys(base.hong) as XeId[]) base.hong[k] = Math.min(100, base.hong[k]!);
  base.tune = nums(r.tune, isXe); for (const k of Object.keys(base.tune) as XeId[]) base.tune[k] = Math.min(GARA.tune.length, Math.floor(base.tune[k]!));
  if (r.paint && typeof r.paint === 'object') for (const [k, v] of Object.entries(r.paint)) if (isXe(k) && /^#[0-9a-f]{6}$/i.test(String(v))) base.paint[k as XeId] = v;
  base.seen = [...new Set(['lang', ...list<string>(r.seen, (id) => REGIONS.some((q) => q.id === id))])];
  for (const k of ['streak', 'fines', 'escapes', 'helped'] as const) if (Number.isInteger(r[k]) && r[k]! >= 0) base[k] = r[k]!;
  if (r.ngay && Number.isInteger(r.ngay.d) && r.ngay.d >= 0) base.ngay = { d: r.ngay.d, n: nums(r.ngay.n, (k) => Object.hasOwn(VIEC_NGAY, k)), xong: list<ViecNgay>(r.ngay.xong, (k) => Object.hasOwn(VIEC_NGAY, k)) };
  base.moc = list<number>(r.moc, (i) => !!MOC[i]);
  base.than = nums(r.than, (id) => !!banOf(id)); for (const k of Object.keys(base.than)) base.than[k] = Math.min(TIM_DAY, Math.floor(base.than[k])); base.tham = nums(r.tham, (id) => id in base.than); base.nho = nums(r.nho, (id) => id in base.than);
  base.pho = list<string>(r.pho, (id) => !!gocVitOf(id));
  base.vuon = restoreVuon(r.vuon);
  base.dat = goi(mo(r.dat));
  base.nang = nums(r.nang, (k) => KY_NANG.some((q) => q.id === k)); for (const k of KY_NANG) if (base.nang[k.id]) base.nang[k.id] = Math.min(canDiem(k.id, BAC), base.nang[k.id]!);
  base.ca = nums(r.ca, (id) => !!caOf(id)); for (const id of Object.keys(base.ca)) base.ca[id] = Math.min(caOf(id)!.kg[1], base.ca[id]);
  base.phu = list<string>(r.phu, (id) => CHUYEN_PHU.some((q) => q.id === id));
  base.vu = nums(r.vu, (k) => { const [id, c] = k.split('.'); return !!vuOf(id)?.cach.some((q) => q.id === c); }); for (const k of Object.keys(base.vu)) base.vu[k] = Math.max(1, Math.min(3, Math.round(base.vu[k])));
  base.thu = list<ThuId>(r.thu, (id) => !!thuOf(id)); if (r.theo && base.thu.includes(r.theo)) base.theo = r.theo;
  if (typeof r.tha === 'number' && r.tha >= 0) base.tha = r.tha;
  base.mang = restoreMang(r.mang);
  { const t = (r.tu ?? {}) as Partial<RongState['tu']>; base.tu.co = list<string>(t.co, (k) => { if (typeof k !== 'string') return false; const [n, id] = k.split(':') as [Ngan, string]; return Object.hasOwn(KHO, n) && !!monOf(n, id)?.gia; }); const bo = docBo(t.mac); base.tu.mac = bo && NGAN.every((n) => coDo(base, n, bo[n])) ? bo : null; }
  for (const c of CANH) { const n = (r.phim as Record<string, unknown> | undefined)?.[c.id]; if (n === 1 || n === 2 || n === 3) base.phim[c.id] = n; }
  base.nhu = list<number>(r.nhu, (i) => Number.isInteger(i) && i >= 0 && i < NHU.length);
  base.phaLe = list<number>(r.phaLe, (i) => Number.isInteger(i) && i >= 0 && i < PHA_LE.length);
  base.ngoc = list<number>(r.ngoc, (i) => Number.isInteger(i) && i >= 0 && i < NGOC.length);
  if (typeof r.hero === 'string' && heroOpen(base, r.hero)) base.hero = r.hero;
  if (Array.isArray(r.story) && Number.isInteger(r.story[0]) && r.story[0] >= 0 && r.story[0] <= TRUYEN.length) { const [ch, s] = r.story; base.story = [ch, Number.isInteger(s) && s >= 0 && s < (TRUYEN[ch]?.buoc.length ?? 1) ? s : 0]; }
  base.photos = list<string>(r.photos, (id) => ANH.some((a) => a.id === id));
  base.games = nums(r.games, (k) => Object.hasOwn(TRO_CHOI, k));
  base.jumps = list<number>(r.jumps, (i) => Number.isInteger(i) && i >= 0 && i < DOC.length);
  if (typeof r.time === 'number' && r.time >= 0 && Number.isFinite(r.time)) base.time = r.time;
  base.nha = list<string>(r.nha, (id) => NHA_DAT.some((n) => n.id === id));
  base.loi = nums(r.loi, (id) => base.nha.includes(id));
  if (typeof r.leap === 'number' && r.leap > 0 && r.leap < 400) base.leap = Math.round(r.leap);
  if (Array.isArray(r.at) && r.at.length === 2 && r.at.every((v) => Number.isFinite(v) && Math.abs(v) < 950)) base.at = [r.at[0], r.at[1]];
  return base;
}
