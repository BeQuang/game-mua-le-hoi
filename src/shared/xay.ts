/** BÃI ĐẤT TRỐNG: người chơi tự dựng nhà từ các mảnh ghép. Mỗi viên gói gọn trong sáu ký tự để cất và gửi cho bạn bè. Không dùng Three.js. */
export const DAT = { x: -360, z: 172, y: 1.85, r: 31, bang: { x: -360, z: 139.5 } }, XAY_MAX = 160, CAO_MAX = 40;
export type NhomXay = 'nha' | 'do' | 'cay' | 'to' | 'vui';
export const NHOM_XAY: { id: NhomXay; ten: string }[] = [{ id: 'nha', ten: 'Nhà cửa' }, { id: 'do', ten: 'Đồ đạc' }, { id: 'cay', ten: 'Cây cảnh' }, { id: 'to', ten: 'Công trình' }, { id: 'vui', ten: 'Đồ chơi' }];
export interface MonXay {
  id: string; ten: string; nhom: NhomXay; model: string; gia: number;
  /** Khớp theo lưới bao nhiêu nửa mét, và xoay mỗi lần mấy phần tám vòng. */ luoi?: number; xoay?: number;
  /** Hộp chắn [lệch ngang, rộng, dày, cao, chân]. */ hop?: [number, number, number, number, number][];
  /** Chắn hình tròn: bán kính, cao. */ tron?: [number, number];
  /** Mặt đứng được: rộng, dài, cao, dốc lên. */ san?: [number, number, number, number?];
  /** Vật dài cỡ nào, để bóng mờ đứng cách người chơi cho vừa. */ co?: number; s?: number;
}
const T3 = { luoi: 3, xoay: 2, co: 1.6 };
/** Thứ tự là mã lưu của từng món: chỉ thêm vào cuối, không đổi chỗ. */
export const MON_XAY: MonXay[] = [
  { id: 'tuong', ten: 'Vách tường', nhom: 'nha', model: 'x-tuong', gia: 2, ...T3, hop: [[0, 3, 0.2, 3, 0]] },
  { id: 'cua', ten: 'Vách có cửa', nhom: 'nha', model: 'x-tuong-cua', gia: 2, ...T3, hop: [[-1.09, 0.82, 0.2, 3, 0], [1.09, 0.82, 0.2, 3, 0]] },
  { id: 'so', ten: 'Vách cửa sổ', nhom: 'nha', model: 'x-tuong-so', gia: 2, ...T3, hop: [[0, 3, 0.2, 3, 0]] },
  { id: 'san', ten: 'Sàn gỗ', nhom: 'nha', model: 'x-san', gia: 1, ...T3, san: [3, 3, 0.18] },
  { id: 'thang', ten: 'Cầu thang', nhom: 'nha', model: 'x-thang', gia: 3, ...T3, san: [1.5, 3, 0, 3] },
  { id: 'mai', ten: 'Mái ngói', nhom: 'nha', model: 'x-mai', gia: 2, ...T3 },
  { id: 'chop', ten: 'Mái chóp', nhom: 'nha', model: 'x-chop', gia: 3, ...T3 },
  { id: 'cot', ten: 'Cột tròn', nhom: 'nha', model: 'x-cot', gia: 1, luoi: 3, xoay: 2, co: 0.4, tron: [0.2, 3] },
  { id: 'lan-can', ten: 'Lan can', nhom: 'nha', model: 'x-lan-can', gia: 1, ...T3, hop: [[0, 3, 0.16, 1, 0]] },
  { id: 'khoi', ten: 'Khối một mét', nhom: 'nha', model: 'x-khoi', gia: 1, luoi: 1, xoay: 2, co: 0.8, hop: [[0, 1, 1, 0.9, 0]], san: [1, 1, 1] },
  { id: 'ban-ghe', ten: 'Bàn ghế nhựa', nhom: 'do', model: 'ban-ghe-nhua', gia: 2, tron: [0.5, 0.8] },
  { id: 'ghe-da', ten: 'Ghế đá', nhom: 'do', model: 'ghe-da', gia: 2, hop: [[0, 1.6, 0.5, 0.5, 0]] },
  { id: 'den-duong', ten: 'Đèn đường', nhom: 'do', model: 'den-duong', gia: 4, tron: [0.18, 5] },
  { id: 'den-sao', ten: 'Đèn ông sao', nhom: 'do', model: 'den-ong-sao', gia: 2 },
  { id: 'day-den', ten: 'Dây đèn lồng', nhom: 'do', model: 'day-den-long', gia: 5, co: 4 },
  { id: 'long-den', ten: 'Lồng đèn', nhom: 'do', model: 'long-den', gia: 1 },
  { id: 'bep', ten: 'Bếp nấu', nhom: 'do', model: 'bep-nau', gia: 4, tron: [0.6, 1] },
  { id: 'nam-sang', ten: 'Nấm sáng', nhom: 'do', model: 'nam-sang', gia: 2 },
  { id: 'trong', ten: 'Trống đồng', nhom: 'do', model: 'trong-dong', gia: 8, tron: [0.7, 0.8] },
  { id: 'bang', ten: 'Bảng tin', nhom: 'do', model: 'x-bang', gia: 2, hop: [[0, 2.2, 0.3, 2.4, 0]] },
  { id: 'bang-lang', ten: 'Cây xanh', nhom: 'cay', model: 'cay-nhe-1', gia: 2, tron: [0.35, 9] },
  { id: 'thong', ten: 'Cây thông', nhom: 'cay', model: 'thong', gia: 2, tron: [0.35, 9] },
  { id: 'tre', ten: 'Bụi tre', nhom: 'cay', model: 'tre-nhe', gia: 2, tron: [0.6, 9] },
  { id: 'phuong', ten: 'Cây phượng', nhom: 'cay', model: 'phuong-nhe', gia: 3, tron: [0.4, 9] },
  { id: 'dua', ten: 'Cây dừa', nhom: 'cay', model: 'dua-nhe', gia: 2, tron: [0.35, 9] },
  { id: 'chau', ten: 'Chậu quất', nhom: 'cay', model: 'chau-quat', gia: 2, tron: [0.4, 1.4] },
  { id: 'hoa', ten: 'Bó hoa', nhom: 'cay', model: 'bo-hoa', gia: 1 },
  { id: 'cuc', ten: 'Chậu cúc', nhom: 'cay', model: 'chau-da', gia: 2, tron: [0.4, 1] },
  { id: 'bat-giac', ten: 'Nhà bát giác', nhom: 'to', model: 'nha-bat-giac', gia: 30, co: 5, san: [8.8, 8.8, 0.45] },
  { id: 'gieng', ten: 'Giếng nước', nhom: 'to', model: 'gieng-nuoc', gia: 8, co: 1.4, tron: [1, 1.2] },
  { id: 'coi-xay', ten: 'Cối xay gió', nhom: 'to', model: 'coi-xay', gia: 35, co: 4, tron: [2.6, 9] },
  { id: 'phun', ten: 'Đài phun nước', nhom: 'to', model: 'dai-phun', gia: 40, co: 5.5, tron: [4.8, 1.2] },
  { id: 'rong', ten: 'Rồng đá', nhom: 'to', model: 'rong-da', gia: 15, co: 1.5, tron: [0.8, 1.6] },
  { id: 'noel', ten: 'Cây thông Noel', nhom: 'to', model: 'cay-noel', gia: 30, co: 4, tron: [2, 14] },
  { id: 'nguoi-tuyet', ten: 'Người tuyết', nhom: 'to', model: 'nguoi-tuyet', gia: 4, co: 1, tron: [0.6, 1.8] },
  { id: 'keo-gay', ten: 'Kẹo gậy', nhom: 'to', model: 'keo-gay', gia: 2, tron: [0.2, 3] },
  { id: 'nem', ten: 'Nệm nhún', nhom: 'vui', model: 'x-nem', gia: 10, co: 1.6, san: [2, 2, 0.46] },
  { id: 'phao', ten: 'Giàn pháo bông', nhom: 'vui', model: 'x-phao', gia: 12, co: 1, hop: [[0, 1.5, 0.7, 1.1, 0]] },
  { id: 'doc', ten: 'Dốc nhảy xe', nhom: 'vui', model: 'doc-nhay', gia: 15, co: 5 },
  { id: 'keo-bong', ten: 'Xe kẹo bông', nhom: 'vui', model: 'xe-keo-bong', gia: 12, co: 1.4, tron: [1, 2.6] },
  { id: 'nha-hoi', ten: 'Cầu trượt bãi biển', nhom: 'vui', model: 'choi-bien', gia: 10, co: 2.4, hop: [[0, 3.8, 3, 3, 0]] },
];
export const MAU_SON = ['#fff3d9', '#d9483b', '#ffd23f', '#3f9f6a', '#2f8fd6', '#8e5bd0', '#ef7fa6', '#5b6474'];
/** Một viên: món, vị trí tính theo nửa mét (0 tới 127, tâm bãi là 63), tầng cao nửa mét, hướng phần tám vòng, màu. */
export interface Vien { m: number; x: number; z: number; y: number; r: number; c: number }
export const toaDo = (v: Vien): [number, number, number, number] => [DAT.x + (v.x - 63) / 2, DAT.y + v.y / 2, DAT.z + (v.z - 63) / 2, (v.r * Math.PI) / 4];
export function hopLe(v: Vien): boolean {
  const so = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
  return so(v.m, MON_XAY.length - 1) && so(v.x, 126) && so(v.z, 126) && so(v.y, CAO_MAX) && so(v.r, 7) && so(v.c, MAU_SON.length - 1) && Math.hypot(v.x - 63, v.z - 63) / 2 <= DAT.r - 1;
}
const CHU = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
/** 36 bit: món 7, x 7, z 7, y 6, hướng 3, màu 3, dư 3. */
export function goi(ds: readonly Vien[]): string {
  return ds.map((v) => { const a = v.m * 2 ** 11 + v.x * 16 + (v.z >> 3), b = (v.z & 7) * 2 ** 15 + v.y * 2 ** 9 + v.r * 64 + v.c * 8, s = (n: number) => CHU[(n >> 12) & 63] + CHU[(n >> 6) & 63] + CHU[n & 63]; return s(a) + s(b); }).join('');
}
export function mo(s: unknown): Vien[] {
  const o: Vien[] = []; if (typeof s !== 'string') return o;
  for (let i = 0; i + 6 <= s.length && o.length < XAY_MAX; i += 6) {
    const n = [...s.slice(i, i + 6)].map((c) => CHU.indexOf(c)); if (n.some((k) => k < 0)) continue; const a = n[0] * 4096 + n[1] * 64 + n[2], b = n[3] * 4096 + n[4] * 64 + n[5];
    const v: Vien = { m: a >> 11, x: (a >> 4) & 127, z: ((a & 15) << 3) | (b >> 15), y: (b >> 9) & 63, r: (b >> 6) & 7, c: (b >> 3) & 7 }; if (hopLe(v)) o.push(v);
  }
  return o;
}
/** Mẫu dựng sẵn, đặt quanh tâm: [món, x mét, z mét, tầng mét, hướng, màu]. */
type M = [string, number, number, number, number, number];
const o3 = (x0: number, x1: number, z0: number, z1: number, f: (x: number, z: number) => M) => { const o: M[] = []; for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) o.push(f(x, z)); return o; };
export const MAU_NHA: { id: string; ten: string; note: string; ds: M[] }[] = [
  { id: 'cap-bon', ten: 'Nhà cấp bốn', note: 'Sáu ô sàn, mái ngói đỏ, có sân trước', ds: [
    ...o3(-3, 3, -1.5, 1.5, (x, z) => ['san', x, z, 0, 0, 0]), ['cua', 0, 3, 0, 0, 0], ['so', -3, 3, 0, 0, 0], ['so', 3, 3, 0, 0, 0], ['tuong', -3, -3, 0, 0, 0], ['so', 0, -3, 0, 0, 0], ['tuong', 3, -3, 0, 0, 0],
    ['so', -4.5, 1.5, 0, 2, 0], ['tuong', -4.5, -1.5, 0, 2, 0], ['so', 4.5, 1.5, 0, 2, 0], ['tuong', 4.5, -1.5, 0, 2, 0], ...[-3, 0, 3].flatMap((x): M[] => [['mai', x, 1.5, 3, 4, 1], ['mai', x, -1.5, 3, 0, 1]]), ['ban-ghe', 1.5, 0, 0, 0, 0], ['chau', -2, 5, 0, 0, 0], ['chau', 2, 5, 0, 0, 0], ['long-den', 0, 3.5, 2, 0, 0]] },
  { id: 'choi', ten: 'Chòi ngắm cảnh', note: 'Hai tầng, cầu thang, mái chóp, lan can', ds: [
    ...o3(-1.5, 1.5, -1.5, 1.5, (x, z) => ['san', x, z, 3, 0, 2]), ...[-3, 3].flatMap((x) => [-3, 3].map((z): M => ['cot', x, z, 0, 0, 1])), ['thang', 1.5, 4.5, 0, 4, 3], ['lan-can', -1.5, 3, 3, 0, 3], ...[-1.5, 1.5].flatMap((q): M[] => [['lan-can', q, -3, 3, 0, 3], ['lan-can', -3, q, 3, 2, 3], ['lan-can', 3, q, 3, 2, 3]]),
    ...[-3, 3].flatMap((x) => [-3, 3].map((z): M => ['cot', x, z, 3, 0, 1])), ...o3(-1.5, 1.5, -1.5, 1.5, (x, z) => ['chop', x, z, 6, 0, 1]), ['den-sao', 0, 0, 3, 0, 0]] },
  { id: 'san-choi', ten: 'Sân chơi xóm', note: 'Ba nệm nhún, cầu trượt, giàn pháo bông, xe kẹo bông', ds: [['nem', -4, 0, 0, 0, 1], ['nem', 0, 0, 0, 0, 4], ['nem', 4, 0, 0, 0, 2], ['nha-hoi', -5, -6, 0, 0, 0], ['phao', 4, -5, 0, 0, 0], ['keo-bong', 7, 3, 0, 6, 0], ['ghe-da', -3, 5, 0, 4, 0], ['ghe-da', 2, 5, 0, 4, 0], ['day-den', 0, -3, 0, 0, 0]] },
];
export function vienMau(id: string, tx: number, tz: number): Vien[] | null {
  const q = MAU_NHA.find((k) => k.id === id); if (!q) return null; const o = q.ds.map(([m, x, z, y, r, c]): Vien => ({ m: MON_XAY.findIndex((k) => k.id === m), x: tx + Math.round(x * 2), z: tz + Math.round(z * 2), y: Math.round(y * 2), r, c })); return o.every(hopLe) ? o : null;
}
export const giaXay = (ds: readonly Vien[]) => ds.reduce((s, v) => s + MON_XAY[v.m].gia, 0);
export type XayCommand = { type: 'xay'; ds: Vien[] } | { type: 'pha'; i: number } | { type: 'don-dat' };
/** Dựng tốn xu, dỡ ra thì lấy lại đủ, khỏi lo xây lộn. Trả về số xu thay đổi, null là không làm được. */
export function applyXay(r: { dat: string }, c: XayCommand, buy: (price: number, act: () => void) => number | null): number | null {
  const ds = mo(r.dat);
  if (c.type === 'xay') { if (!Array.isArray(c.ds) || !c.ds.length || !c.ds.every(hopLe) || ds.length + c.ds.length > XAY_MAX) return null; const moi = c.ds.map(goi1); if (c.ds.length === 1 && ds.some((q) => goi1({ ...q, c: 0 }) === goi1({ ...c.ds[0], c: 0 }))) return null; return buy(giaXay(c.ds), () => { r.dat += moi.join(''); }); }
  if (c.type === 'pha') { const v = ds[c.i]; if (!v) return null; ds.splice(c.i, 1); r.dat = goi(ds); return MON_XAY[v.m].gia; }
  if (!ds.length) return null; r.dat = ''; return giaXay(ds);
}
const goi1 = (v: Vien) => goi([v]);
