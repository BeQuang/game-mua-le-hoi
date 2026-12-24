/** SỔ CÁ: câu ở đâu, lúc nào, trời nào thì gặp con gì. Thêm cá, sửa giá ở đây; mã `id` đã có trong bản lưu nên đừng đổi. */
export type Nuoc = 'song' | 'ho' | 'bien' | 'khoi' | 'lua' | 'tuyet';
export interface Ca {
  id: string; name: string; note: string; model: string; color: string;
  /** Sống ở đâu; `luc` là đêm hay ngày, `mua` là chỉ cắn câu khi trời mưa. */
  o: Nuoc[]; luc?: 'dem' | 'ngay'; mua?: true;
  /** Nặng bao nhiêu ký, dài bao nhiêu mét khi nặng nhất. */
  kg: [number, number]; dai: number;
  /** Hiếm từ 1 (gặp hoài) tới 4 (hên lắm), và sức kéo. */
  hiem: 1 | 2 | 3 | 4; khoe: number;
}
export const NUOC: Record<Nuoc, string> = { song: 'Sông rạch miền Tây', ho: 'Hồ và sông trong đất liền', bien: 'Ven biển', khoi: 'Ngoài khơi, phải đi thuyền', lua: 'Quanh Đảo Hoả Sơn', tuyet: 'Suối lạnh Đỉnh Tuyết' };
export const CA: Ca[] = [
  { id: 'ca-ro', name: 'Cá rô đồng', note: 'Chiên giòn chấm mắm me là hết sảy', model: 'ca-tron', color: '#8a8f5a', o: ['song', 'ho'], kg: [0.1, 0.5], dai: 0.35, hiem: 1, khoe: 0.5 },
  { id: 'ca-loc', name: 'Cá lóc', note: 'Nướng trui bằng rơm mới đúng điệu', model: 'ca-thon', color: '#5f5a44', o: ['song'], kg: [0.5, 3], dai: 0.7, hiem: 1, khoe: 0.8 },
  { id: 'ca-tre', name: 'Cá trê', note: 'Râu dài mà không già', model: 'ca-dai', color: '#4f4a42', o: ['song', 'ho'], luc: 'dem', kg: [0.4, 2.5], dai: 0.65, hiem: 1, khoe: 0.8 },
  { id: 'tom-cang', name: 'Tôm càng xanh', note: 'Hai càng xanh lè, kẹp đau lắm', model: 'tom', color: '#5fa0c0', o: ['song'], kg: [0.1, 0.5], dai: 0.4, hiem: 2, khoe: 0.6 },
  { id: 'ca-tra-dau', name: 'Cá tra dầu', note: 'Vua của dòng sông, lớn hơn cả người', model: 'ca-dai', color: '#8fa0a8', o: ['song'], kg: [40, 160], dai: 2.4, hiem: 4, khoe: 1.75 },
  { id: 'ca-chep', name: 'Cá chép', note: 'Ông Táo hay hỏi thăm con này', model: 'ca-tron', color: '#d9a441', o: ['ho'], kg: [0.8, 6], dai: 0.75, hiem: 1, khoe: 0.9 },
  { id: 'ca-koi', name: 'Cá koi', note: 'Ai thả xuống hồ mà quên đón về vậy?', model: 'ca-tron', color: '#ff7a3f', o: ['ho'], luc: 'ngay', kg: [1, 8], dai: 0.8, hiem: 2, khoe: 1 },
  { id: 'ca-hoa-rong', name: 'Cá chép sắp hoá rồng', note: 'Đêm mưa nó mới lên, vảy sáng như vàng', model: 'ca-ngu', color: '#ffd23f', o: ['ho', 'song'], luc: 'dem', mua: true, kg: [9, 27], dai: 1.4, hiem: 3, khoe: 1.5 },
  { id: 'ca-nuc', name: 'Cá nục', note: 'Kho với nước mía, ba chén cơm', model: 'ca-thon', color: '#6f9ac0', o: ['bien', 'khoi'], kg: [0.2, 0.9], dai: 0.4, hiem: 1, khoe: 0.6 },
  { id: 'ca-hong', name: 'Cá hồng', note: 'Đỏ từ đầu tới đuôi', model: 'ca-tron', color: '#e85a4a', o: ['bien'], kg: [1, 7], dai: 0.8, hiem: 1, khoe: 1 },
  { id: 'muc-ong', name: 'Mực ống', note: 'Đêm có trăng nó theo ánh đèn mà lên', model: 'muc', color: '#f2b8c6', o: ['bien', 'khoi'], luc: 'dem', kg: [0.2, 1.4], dai: 0.6, hiem: 2, khoe: 0.7 },
  { id: 'cua-bien', name: 'Cua biển', note: 'Nó câu bạn hay bạn câu nó?', model: 'cua', color: '#d96a3a', o: ['bien'], kg: [0.3, 1.6], dai: 0.5, hiem: 2, khoe: 0.8 },
  { id: 'ca-thu', name: 'Cá thu', note: 'Bơi như tên bắn', model: 'ca-ngu', color: '#7f9fb8', o: ['khoi'], kg: [3, 18], dai: 1.2, hiem: 1, khoe: 1.25 },
  { id: 'ca-duoi', name: 'Cá đuối', note: 'Bay dưới nước như cánh diều', model: 'ca-duoi-bien', color: '#7a6f8f', o: ['khoi', 'bien'], kg: [5, 40], dai: 1.7, hiem: 3, khoe: 1.4 },
  { id: 'ca-ngu', name: 'Cá ngừ đại dương', note: 'Kéo mỏi tay, bán mỏi miệng', model: 'ca-ngu', color: '#3f5f9a', o: ['khoi'], luc: 'ngay', kg: [30, 120], dai: 2, hiem: 3, khoe: 1.65 },
  { id: 'ca-lua', name: 'Cá lửa Hoả Sơn', note: 'Quẫy một cái nước bốc hơi', model: 'ca-thon', color: '#ff4a1f', o: ['lua'], kg: [2, 14], dai: 1, hiem: 2, khoe: 1.3 },
  { id: 'ca-hoi', name: 'Cá hồi', note: 'Lội ngược dòng suốt đời không biết mệt', model: 'ca-thon', color: '#f0937a', o: ['tuyet'], kg: [2, 12], dai: 0.95, hiem: 2, khoe: 1.2 },
  { id: 'dep-to-ong', name: 'Dép tổ ong', note: 'Của ai rớt, xin mời lên nhận lại một chiếc', model: 'dep-to-ong', color: '#e8dcae', o: ['song', 'ho', 'bien', 'khoi', 'lua', 'tuyet'], kg: [0.2, 0.3], dai: 0.34, hiem: 3, khoe: 0.4 },
];
export const caOf = (id: string) => CA.find((c) => c.id === id);
/** Đủ số loài này thì mở nhân vật Lão Ngư. */
export const LAO_NGU = 14;
/** Bán được bao nhiêu xu: hiếm và nặng thì nhiều. */
export const giaCa = (c: Ca, kg: number) => (c.id === 'dep-to-ong' ? 1 : Math.max(1, Math.round([0, 1.6, 3.2, 6.5, 13][c.hiem] * (0.7 + 0.6 * ((kg - c.kg[0]) / (c.kg[1] - c.kg[0]))))));
/** Loài mới vào sổ thì được thưởng thêm. */
export const CA_MOI = 3;
export function caCan(o: Nuoc, night: boolean, rain: boolean, roll: () => number): Ca {
  const list = CA.filter((c) => c.o.includes(o) && (!c.luc || (c.luc === 'dem') === night) && (!c.mua || rain)), w = (c: Ca) => [0, 10, 5, 1.8, 0.7][c.hiem] * (c.mua ? 3 : 1) * (c.id === 'dep-to-ong' ? 0.5 : 1);
  let k = roll() * list.reduce((s, c) => s + w(c), 0);
  for (const c of list) if ((k -= w(c)) <= 0) return c;
  return list[0];
}
