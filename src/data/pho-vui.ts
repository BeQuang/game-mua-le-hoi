/** GÓC VUI TRONG PHỐ: bàn cờ bờ hồ, quán karaoke, xe phở. */
export const BAN_CO = { x: 320.5, z: -87 };
export const KARAOKE = { x: 470.5, z: -74, ry: -Math.PI / 2 };
export const XE_PHO = { x: 305.5, z: 243.5, ry: 0 };

/** Một nốt của bài hát: [chữ, cao độ (69 là La), dài mấy phách]. Chữ rỗng là ngân tiếp hoặc nghỉ. */
export type Not = [string, number, number];
export interface BaiHat { id: string; name: string; note: string; nhip: number; not: Not[] }
const N = (s: string): Not[] => s.trim().split(/\s+/).map((q) => { const [a, b, c] = q.split(':'); return [a.replace(/_/g, ' ').replace('-', ''), +b, +c]; });
export const BAI: BaiHat[] = [
  { id: 'trong-com', name: 'Trống cơm', note: 'Dân ca Bắc Bộ, nhịp vừa', nhip: 104, not: N(`Tình:67:.5 bằng:64:.5 có:69:1 cái:71:.5 trống:69:.5 cơm:67:1 khen:67:.5 ai:69:.5 khéo:71:.5 vỗ:69:.5 ố:67:.5 mấy:71:.5 bông:67:.5 mà:64:.5 nên:67:1 bông:67:2 -:0:1
    ố:67:.5 mấy:71:.5 bông:67:.5 mà:64:.5 nên:67:1 bông:67:2 -:0:1 Một:62:.5 bầy:62:.5 tang:67:1 tình:64:.5 con:67:.5 xít:71:1 ố:69:.5 mấy:71:.5 lội:67:.5 lội:67:.5 sông:69:1 -:69:1 ố:67:.5 mấy:71:.5 đi:67:.5 tìm:64:.5 em:67:.5 nhớ:71:.5 thương:69:1 ai:67:2`) },
  { id: 'ly-cay-bong', name: 'Lý cây bông', note: 'Dân ca Nam Bộ, tươi vui', nhip: 112, not: N(`Bông:67:1 xanh:67:1 bông:69:1 trắng:74:1 rồi:67:.5 lại:67:.5 vàng:64:1 bông:67:2 ơ:71:.5 rồi:67:.5 lại:67:.5 vàng:64:.5 bông:67:2 -:0:1
    Bông:69:1 lê:69:1 cho:67:1 bằng:62:1 bông:67:.5 lựu:62:.5 ơi:67:1 bạn:62:.5 ơi:67:2 -:0:1 ơi:71:1 tính:74:.5 tang:71:.5 tang:69:1 tình:64:1 rồi:67:.5 lại:67:.5 vàng:64:1 bông:67:2`) },
  { id: 'vao-hoi', name: 'Làng mình vào hội', note: 'Bài riêng của Làng Mùa Hội, nhanh nhất', nhip: 128, not: N(`Làng:64:.5 mình:64:.5 vào:62:.5 hội:67:1 trống:74:.5 vang:71:.5 lừng:67:1 đèn:64:.5 treo:69:.5 đầu:67:.5 ngõ:71:1 cả:69:.5 xóm:74:.5 đi:71:.5 mừng:67:1.5 -:0:.5
    Tàu:64:.5 trên:69:.5 cao:71:1 chạy:67:.5 quanh:69:.5 bờ:64:.5 biển:69:1 người:64:.5 lên:69:.5 trăng:71:1 hái:74:.5 lá:74:.5 đa:71:.5 về:67:1.5 -:0:.5
    Ai:71:.5 đi:71:.5 đâu:74:1 nhớ:76:.5 mùa:71:.5 hội:69:1 nhớ:74:.5 tô:71:.5 phở:69:.5 nóng:74:.5 bên:71:.5 hè:67:2 -:0:.5 về:64:.5 đây:67:.5 nha:69:.5 bạn:67:.5 ơi:71:1 về:67:.5 đây:69:.5 nha:71:2.5`) },
];
/** Nguyên liệu nấu phở: phím 1 tới 8. */
export const NGUYEN_LIEU = [
  { name: 'Bánh phở', color: '#f7f1e2' }, { name: 'Bò tái', color: '#d9626a' }, { name: 'Bò chín', color: '#8a5240' }, { name: 'Gà xé', color: '#f0d29a' },
  { name: 'Hành lá', color: '#5fae4a' }, { name: 'Rau thơm', color: '#2f8a4a' }, { name: 'Chanh', color: '#c8e04a' }, { name: 'Ớt', color: '#e23a2a' },
];
export const PHO_GIAY = 80;
/** Khách gọi món: càng về sau càng nhiều thứ. `k` từ 0 tới 1 là đã qua bao nhiêu phần buổi bán. */
export function goiMon(k: number, dice: () => number): number[] {
  const mon = [0, 1 + Math.floor(dice() * 3)], them = Math.min(4, 1 + Math.floor(dice() * (1.6 + k * 2.8))), con = [4, 5, 6, 7];
  for (let i = 0; i < them; i++) mon.push(con.splice(Math.floor(dice() * con.length), 1)[0]);
  if (k > 0.55 && dice() < 0.25) mon.splice(2, 0, [1, 2, 3].filter((v) => v !== mon[1])[Math.floor(dice() * 2)]);
  return mon.sort((a, b) => a - b);
}
export const giongMon = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === b[i]);
