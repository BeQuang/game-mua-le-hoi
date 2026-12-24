import type { Look } from '../entities/Person';

/**
 * HỘI LÀNG: thả cá chép ngày ông Táo và múa lân.
 * Lời thoại, bài trống, tiền thưởng nằm ở đây; luật nằm trong `src/shared/hoi.ts`.
 */
export interface Host { id: 'ba-man' | 'thay-lan'; name: string; x: number; z: number; ry: number; look: Look }
export const HOSTS: Host[] = [
  { id: 'ba-man', name: 'Bà Mận', x: 10.4, z: 20.6, ry: Math.PI / 2, look: { outfit: 'tu-than', top: '#4a5d3a', bottom: '#221d26', accent: '#e5b02e', sash: '#d7263d', hat: 'mo-qua' } },
  { id: 'thay-lan', name: 'Anh Lực lân', x: -7.6, z: -0.9, ry: Math.PI / 2, look: { top: '#d3222a', bottom: '#1e1b22', hat: 'khan', hatColor: '#ffd23f' } },
];

// ----- Thả cá chép -----
export const CARP = {
  need: 3,
  /** Bắt đủ trong ngần này giây thì được thêm thưởng. */
  fast: 60,
  /** Cá giật mình khi người ở gần hơn số mét này, tuỳ cách đi. */
  alertRun: 4.4, alertWalk: 1.5, alertStill: 0.8,
  /** Con sau nhát hơn con trước. */
  shy: 0.35,
  reach: 1.6,
  pay: 6, payFast: 3, payClean: 3, payAgain: 2,
};

export const CARP_TALK = {
  ask: ['Hai mươi ba tháng Chạp, nhà nào cũng tiễn ông Táo về trời. Ông cưỡi cá chép đấy cháu ạ.', 'Ao này có cá chép đỏ. Cháu lội xuống bắt giúp bà ba con nhé? Đi nhẹ thôi, chạy là cá sợ, lặn mất.'],
  again: ['Lại thèm xem cá hoá rồng rồi hả cháu? Bắt cho bà ba con nữa nào.'],
  hunting: ['Đừng giữ Shift. Đi từ từ lại gần, tới sát thì bấm E. Mấy con sau nhát hơn: để nó vùng chạy cho mệt rồi chạy theo mà vớt.'],
  offer: ['Đủ ba con rồi! Bà đã thắp hương, có đủ ba mũ ông Công. Giờ thả cá thế nào cháu?'],
  good: ['Phải rồi. Cúi sát mặt nước mà thả, túi ni lông thì mang về. Thả cá chứ ai thả túi!'],
  bad: ['Ấy chết, ném thế đau cá, mà túi ni lông trôi đầy ao rồi. Để bà vớt. Lần sau nhớ nhé cháu.'],
};
export const RELEASE = [
  { text: 'Cúi xuống thả nhẹ, giữ lại túi', clean: true },
  { text: 'Ném luôn cả túi ra giữa ao', clean: false },
];

// ----- Múa lân -----
export type Lane = 0 | 1 | 2;
export const LANES: { key: string; code: string; name: string; color: string }[] = [
  { key: 'J', code: 'KeyJ', name: 'Tùng', color: '#ff5a4d' },
  { key: 'K', code: 'KeyK', name: 'Cắc', color: '#ffd23f' },
  { key: 'L', code: 'KeyL', name: 'Xèng', color: '#59c3e3' },
];

/**
 * Bài trống: mỗi chuỗi là một ô 4 phách, 16 ký tự. T là tùng, C là cắc, X là xèng, dấu chấm là nghỉ.
 * Các ô được ghép theo `form`.
 */
export interface Song { id: string; name: string; note: string; bpm: number; pay: number; need?: string; bars: Record<string, string>; form: string }
export const SONGS: Song[] = [
  {
    id: 'khai-hoi', name: 'Khai hội', note: 'Chậm, dễ bắt nhịp', bpm: 92, pay: 6,
    bars: { A: 'T...T...C...T...', B: 'T...C...T...X...', C: 'T...T...C.C.X...' },
    form: 'ABABACABCC',
  },
  {
    id: 'lan-choi-xuan', name: 'Lân chơi xuân', note: 'Vừa sức, có đoạn dồn trống', bpm: 112, pay: 10, need: 'khai-hoi',
    bars: { A: 'T...T.T.C...X...', B: 'T.C.T.C.T...X...', C: 'T.T.T.T.C.C.X...', D: 'T...C.C.T...C.X.' },
    form: 'ADABACADBCACBC',
  },
  {
    id: 'hai-loc', name: 'Lân hái lộc', note: 'Nhanh, dành cho tay trống cứng', bpm: 132, pay: 15, need: 'lan-choi-xuan',
    bars: { A: 'T.T.C.T.T.C.X...', B: 'TTT.C.C.T.T.X.X.', C: 'T.C.T.C.TTT.X...', D: 'T...T.CCT...T.CC', E: 'TTTTC.C.TTTTX...' },
    form: 'ADACABADCEABDCAECE',
  },
];
/** Sai lệch cho phép, tính bằng giây. */
export const TIMING = { perfect: 0.065, good: 0.14 };
/** Đạt từ mức này thì qua bài, từ mức sau thì lân leo cột hái lộc. */
export const PASS = 0.55, GREAT = 0.85;

export const LION_TALK = {
  ask: ['Đội lân đang thiếu tay trống! Lân nhảy hay dở là nhờ tiếng trống cả đấy.', 'Nốt chạy tới vạch thì gõ: J là tùng, K là cắc, L là xèng. Đúng nhịp càng lâu, lân càng hăng. Chơi bài nào?'],
  short: ['Trống đây! Hôm nay đánh bài nào?'],
  fail: 'Lân ngồi nghỉ giữa chừng rồi. Đánh lại bài này nhé!',
  pass: 'Được đấy! Bà con vỗ tay quá trời.',
  great: 'Tuyệt! Lân leo cột hái được lộc rồi!',
};
export const COOKING = 'Nồi bánh đang trên bếp, xong đã rồi chơi hội nhé!';
