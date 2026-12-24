import type { Look } from '../entities/Person';

/** Tủ đồ: mỗi ngăn chọn một món, màu thì tuỳ thích. Món giá 0 là có sẵn. */
export type Ngan = 'ao' | 'quan' | 'mu' | 'toc' | 'mat' | 'kinh' | 'lung';
export interface MonDo { id: string; name: string; gia: number }
/** Thứ tự màu trong `c`: áo, quần, hoạ tiết, mũ, tóc, sau lưng, da. */
export interface BoDo { ao: string; quan: string; mu: string; toc: string; mat: string; kinh: string; lung: string; c: number[] }

const m = (id: string, name: string, gia = 0): MonDo => ({ id, name, gia });
export const KHO: Record<Ngan, { name: string; mon: MonDo[] }> = {
  ao: { name: 'Áo', mon: [m('thuong', 'Áo sơ mi cộc tay'), m('ba-ba', 'Áo bà ba'), m('hoodie', 'Áo nỉ có mũ', 12), m('vest', 'Áo vest cà vạt', 25), m('ngu-than', 'Áo ngũ thân', 15), m('ao-dai', 'Áo dài', 15), m('tu-than', 'Áo tứ thân', 18), m('thai', 'Áo cóm Thái', 18)] },
  quan: { name: 'Quần', mon: [m('dai', 'Quần dài'), m('dui', 'Quần đùi')] },
  mat: { name: 'Gương mặt', mon: [m('nam', 'Mày rậm'), m('nu', 'Mi cong'), m('rau', 'Râu dài', 8)] },
  toc: { name: 'Kiểu tóc', mon: [m('ngan', 'Tóc ngắn'), m('dai', 'Tóc dài'), m('bui', 'Tóc búi'), m('be', 'Hai chỏm nơ', 6), m('duoi-ngua', 'Đuôi ngựa', 8), m('dung', 'Tóc dựng', 10), m('xoan', 'Tóc xoăn bông', 12), m('mohican', 'Tóc mào gà', 14)] },
  mu: { name: 'Mũ nón', mon: [m('', 'Để đầu trần'), m('non', 'Nón lá'), m('khan', 'Khăn đóng', 5), m('luoi-trai', 'Mũ lưỡi trai', 8), m('len', 'Mũ len', 8), m('phot', 'Mũ phớt', 14), m('hoa', 'Vòng hoa', 10), m('tai-tho', 'Tai thỏ', 10), m('tai-nghe', 'Tai nghe', 16), m('dau-bep', 'Mũ đầu bếp', 12), m('man', 'Mấn', 10), m('bao-hiem', 'Mũ bảo hiểm', 6), m('vuong-mien', 'Vương miện', 60)] },
  kinh: { name: 'Kính', mon: [m('', 'Không đeo'), m('tron', 'Kính tròn', 8), m('ram', 'Kính râm', 15), m('sao', 'Kính ngôi sao', 18)] },
  lung: { name: 'Sau lưng', mon: [m('', 'Không đeo'), m('ba-lo', 'Ba lô', 10), m('dan', 'Đàn ghi ta', 30), m('ao-choang', 'Áo choàng', 35), m('canh-buom', 'Cánh bướm', 45)] },
};
export const NGAN = Object.keys(KHO) as Ngan[];
/** Ô màu nào chỉnh ngăn nào. */
export const O_MAU: { ngan: Ngan; i: number; name: string }[] = [{ ngan: 'ao', i: 0, name: 'Màu áo' }, { ngan: 'ao', i: 2, name: 'Hoạ tiết' }, { ngan: 'quan', i: 1, name: 'Màu quần' }, { ngan: 'mat', i: 6, name: 'Màu da' }, { ngan: 'toc', i: 4, name: 'Màu tóc' }, { ngan: 'mu', i: 3, name: 'Màu mũ' }, { ngan: 'lung', i: 5, name: 'Màu đồ lưng' }];
const VAI = ['#d92b3a', '#e8590c', '#ffcf3f', '#3f9f5a', '#2fa39a', '#2f6fd0', '#6b4a8c', '#ff7fa8', '#8a5a34', '#f5f1e6', '#7d8494', '#22242c'];
const TOC = ['#2b1d1a', '#5a3620', '#a8693a', '#e0b04a', '#c9ccd4', '#d9303a', '#ff7fb8', '#4f8fe8', '#3fae7a', '#8a5fd0'], DA = ['#ffdcbc', '#ffd3ae', '#fbc79e', '#f3bb90', '#d99a6c', '#a86f48'];
export const bangMau = (i: number) => (i === 4 ? TOC : i === 6 ? DA : VAI);
export const DO_MOI: BoDo = { ao: 'thuong', quan: 'dai', mu: '', toc: 'ngan', mat: 'nam', kinh: '', lung: '', c: [5, 11, 9, 0, 0, 0, 1] };
export const monOf = (n: Ngan, id: string) => KHO[n].mon.find((q) => q.id === id);
export const TONG_DO = NGAN.reduce((s, n) => s + KHO[n].mon.filter((q) => q.gia).length, 0);

/** Đọc bộ đồ từ ngoài vào (bản lưu, máy bạn bè): sai chỗ nào thay chỗ đó. */
export function docBo(x: unknown): BoDo | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>, b: BoDo = { ...DO_MOI, c: [...DO_MOI.c] };
  for (const n of NGAN) if (typeof o[n] === 'string' && monOf(n, o[n])) b[n] = o[n];
  if (Array.isArray(o.c)) b.c = b.c.map((v, i) => { const q = (o.c as unknown[])[i]; return Number.isInteger(q) && (q as number) >= 0 && (q as number) < bangMau(i).length ? (q as number) : v; });
  return b;
}
export const boThanhLook = (b: BoDo): Look => ({
  top: VAI[b.c[0]], bottom: VAI[b.c[1]], accent: VAI[b.c[2]], sash: VAI[b.c[2]], hatColor: b.mu === 'non' ? '#ffffff' : VAI[b.c[3]], hairColor: TOC[b.c[4]], backColor: VAI[b.c[5]], skin: DA[b.c[6]],
  outfit: b.ao === 'thuong' ? undefined : (b.ao as Look['outfit']), shorts: b.quan === 'dui', hat: (b.mu || undefined) as Look['hat'], hair: b.toc as Look['hair'], face: b.mat as Look['face'], glasses: (b.kinh || undefined) as Look['glasses'], back: (b.lung || undefined) as Look['back'],
});

/** Các sạp của cô Mai: chỗ đứng và hướng quay mặt tiền. */
export const TIEM_AO: [number, number, number][] = [[371.5, 14.5, -Math.PI / 2], [289.5, 342, Math.PI], [608, 435, Math.PI], [-297, 278, Math.PI / 2]];
