import { nextLunar, nextSolar } from '../systems/calendar';

/** Danh sách lễ hội. Thêm một mục là có thêm một mùa trong lịch. */
export interface Festival {
  id: string;
  name: string;
  /** Ngày chính hội gần nhất, tính từ hôm nay (kể cả hôm nay). */
  next: (today: Date) => Date;
}

const solar = (d: number, m: number) => (t: Date) => nextSolar(d, m, t);
const lunar = (d: number, m: number) => (t: Date) => nextLunar(d, m, t);

export const FESTIVALS: Festival[] = [
  { id: 'noel', name: 'Giáng sinh', next: solar(25, 12) },
  { id: 'ong-tao', name: 'Ông Công Ông Táo', next: lunar(23, 12) },
  { id: 'tet', name: 'Tết Nguyên Đán', next: lunar(1, 1) },
  { id: 'hoa-ban', name: 'Hội hoa ban', next: solar(13, 3) },
  { id: 'gio-to', name: 'Giỗ Tổ Hùng Vương', next: lunar(10, 3) },
  { id: 'phat-dan', name: 'Lễ Phật Đản', next: lunar(15, 4) },
  { id: 'doan-ngo', name: 'Tết Đoan Ngọ', next: lunar(5, 5) },
  { id: 'hoi-dieu', name: 'Hội diều mùa hạ', next: solar(15, 7) },
  { id: 'vu-lan', name: 'Lễ Vu Lan', next: lunar(15, 7) },
  { id: 'trung-thu', name: 'Tết Trung Thu', next: lunar(15, 8) },
  { id: 'phu-nu', name: 'Ngày Phụ nữ Việt Nam', next: solar(20, 10) },
  { id: 'nha-giao', name: 'Ngày Nhà giáo', next: solar(20, 11) },
];
