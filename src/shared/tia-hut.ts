import { bigHeight } from './dia-hinh.ts';

/** Luật của trò Đưa thú về chuồng: lái đĩa bay, bật tia hút nhấc thú đi lạc rồi thả vào chuồng. Không dùng Three.js. */
export const BAI = { x: -430, z: -56 }, CHUONG = { x: -402, z: -54, r: 8 }, GIAY = 150, DIA_BAY_DIEM = 80;
export type LoaiThu = 'trau' | 'cho' | 'meo' | 'ga' | 'voi-con';
export interface ThuLac { loai: LoaiThu; x: number; z: number; diem: number }
const t = (loai: LoaiThu, x: number, z: number, diem: number): ThuLac => ({ loai, x, z, diem });
export const THU_LAC: ThuLac[] = [
  t('trau', -500, -42, 10), t('trau', -500, -92, 10), t('trau', -446, -10, 10), t('trau', -452, 6, 10), t('voi-con', -470, -98, 12), t('voi-con', -404, 6, 12),
  t('meo', -440, -98, 7), t('ga', -410, -26, 7), t('cho', -446, -26, 7), t('ga', -392, -10, 7),
];
/** Tia với tới được bao xa: bề rộng dưới đất, độ cao tối đa, số thứ mang theo một lúc. */
export const TIA = { rong: 3.6, cao: 38, mang: 3 };
/** Bề rộng của tia ở cách bụng đĩa bay `sau` mét. */
export const rongTia = (sau: number) => 0.9 + Math.min(1, Math.max(0, sau) / 9) * (TIA.rong - 0.9);
export const trongChuong = (x: number, z: number) => Math.hypot(x - CHUONG.x, z - CHUONG.z) < CHUONG.r;
/** Còn dư giờ thì được thưởng thêm, chỉ khi đã đưa đủ cả đàn. */
export const diemThu = (ve: readonly number[], con: number) => ve.reduce((s, i) => s + THU_LAC[i].diem, 0) + (ve.length === THU_LAC.length ? Math.round(Math.max(0, con) / 5) : 0);
/** Rơi chậm xuống đất trong tia: trả về độ cao mới. */
export const haXuong = (y: number, san: number, dt: number) => Math.max(san, y - (y - san > 3 ? 7 : 3.2) * dt);
export const sanBai = () => bigHeight(BAI.x, BAI.z);
