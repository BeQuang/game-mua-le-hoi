import { SEA } from '../../data/the-gioi.ts';
import { bigHeight, roadGap } from '../dia-hinh.ts';
import { CUA } from '../hang.ts';
import { HX } from '../hoi-xuan.ts';
import { addPlatform } from '../san.ts';
import type { Canh } from './chung.ts';

const PI = Math.PI, V = PI / 2;

export function hoiAnNamTrung(c: Canh) {
  /** Khung toạ độ của một công trình: hộp cản, trụ cản, sàn và bậc thềm theo hệ riêng của nó. */
  const khung = (x: number, z: number, ry: number, y: number) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * cs + v * sn, z - u * sn + v * cs];
    return {
      hop: (u: number, v: number, w: number, d: number, h: number, day?: number) => { const [a, b] = at(u, v); c.put('thung-rac', a, b, ry, { y, s: 0.001, box: [w, d, h], day }); },
      cot: (u: number, v: number, r: number) => { const [a, b] = at(u, v); c.put('thung-rac', a, b, 0, { y, s: 0.001, round: r * 1000 }); },
      san: (u: number, v: number, w: number, d: number, h: number, round = false) => { const [a, b] = at(u, v); addPlatform({ x: a, z: b, w, d, ry, y: y + h, round }); },
      /** Bậc thềm phía mặt tiền, lên cao dần về phía công trình. */
      bac: (u: number, v: number, w: number, d: number, h0: number, h1: number) => { const [a, b] = at(u, v); addPlatform({ x: a, z: b, w, d, ry: ry + PI, y: y + h0, rise: h1 - h0 }); },
    };
  };
  const nen = (x: number, z: number, r: number) => Math.min(...[[0, 0], [r, r], [r, -r], [-r, r], [-r, -r]].map(([a, b]) => bigHeight(x + a, z + b)));

  // ===== HỘI AN =====
  // Chùa Cầu: mặt cầu cong đi qua được, lan can chặn rơi xuống sông nhưng ghe vẫn chui dưới.
  {
    c.put('ha-chua-cau', 211, 290, 0, { y: 1.35 }); c.taken.add(211, 290, 9);
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; addPlatform({ x: 202 + t * 18, z: 290, w: 2.02, d: 4.7, ry: 0, y: 1.65 + 1.1 * Math.sin(PI * t) }); }
    const k = khung(211, 290, 0, 1.35); for (const s of [-1, 1]) { k.hop(0, s * 2.45, 17.4, 0.25, 2.5, 0.4); k.san(s * 9.5, 0, 1.2, 4.9, 0.05); }
  }
  // Hội quán Phúc Kiến: cổng tam quan ngó ra phố, sân có bể cá chép, chính điện phía sau.
  {
    const X = 270, Z = 352, y = 2.62, k = khung(X, Z, PI, y); c.put('ha-hoi-quan', X, Z, PI, { y }); c.giu(X, Z - 1, 0, 18, 28); c.taken.add(X, 337, 3);
    k.san(0, 0.3, 18, 23.4, 0.08); k.bac(0, 12.95, 13, 1.95, -0.9, 0.06); k.san(0, -6.6, 15.6, 8.6, 0.6); k.bac(0, -1.76, 6, 1.1, 0.1, 0.6);
    for (const s of [-1, 1]) { k.hop(s * 2.52, 9.6, 2.1, 2.2, 5); k.hop(s * 7.3, 9.6, 3.4, 2, 4); k.hop(s * 8.8, 2.8, 0.4, 13.8, 2.8); for (const u of [1.5, 3.9, 6.6]) k.cot(s * u, -2.9, 0.22); c.spots.push({ x: X + s * 4, z: Z - 3, region: 'pho-co' }); }
    k.hop(0, -7.5, 14, 5.8, 6); k.cot(0, 3.2, 1.9);
  }
  // Bến ghe và ghe đèn lồng trên sông.
  {
    const y = SEA + 0.35, k = khung(214.6, 306, -V, y); c.put('ha-ben-go', 214.6, 306, -V, { y }); c.taken.add(215, 306, 5); k.san(0, 0, 8, 4.4, 1.15); for (const u of [-3.8, 0, 3.8]) k.cot(u, 2, 0.12);
    for (const [x, z, ry] of [[208.6, 305, 0.12], [207, 319, 0.35], [210.4, 274, -0.05], [211.5, 257, 3.2]] as const) c.put('ha-ghe-den', x, z, ry, { y: SEA, round: 1.6 });
    c.spots.push({ x: 218.5, z: 306, region: 'pho-co' });
  }

  // Giữ trống đường đi cà kheo của Bãi Hội Xuân, nhà dọc đường không lấn vào.
  c.giu(HX.kheo.x, (HX.kheo.z0 + HX.kheo.z1) / 2, 0, 8, HX.kheo.z0 - HX.kheo.z1 + 6);

  // ===== THÁNH ĐỊA MỸ SƠN =====
  c.big('ms-thap-lon', -245, -276, 0, 8.4, 8.4, 19); c.big('ms-thap-nho', -230.5, -268, 0, 5.6, 5.6, 12); c.big('ms-thap-nho', -234, -290, 0, 5.6, 5.6, 12);
  c.big('ms-kho-thuyen', -259.5, -278, V, 9.8, 5.4, 9); c.big('ms-thap-do', -219.5, -286, 0.35, 7.2, 7.2, 5, { y: nen(-219.5, -286, 3) - 0.1 }); c.taken.add(-215.5, -282, 3);
  for (const [x, z, ry] of [[-211, -270, 0.3], [-272, -286, 1.4], [-256, -293, 0], [-259, -247, 2], [-216, -252, 0.8]] as const) c.big('ms-tuong', x, z, ry, 8.2, 1, 2.2);
  c.put('ms-linga', -245, -255, 0, { round: 2 }); c.taken.add(-245, -255, 3); c.put('ms-shiva', -236.5, -258, -V, { round: 1.2 }); c.taken.add(-236.5, -258, 2); c.big('ms-apsara', -253, -260, V, 4.4, 1.1, 3.2);
  // Cửa hang Sơn Đoòng: miệng lớn ở chân núi và một hốc nhỏ trên sườn.
  { const y = bigHeight(CUA.x, CUA.z) - 0.3; c.put('sd-mieng-hang', CUA.x, CUA.z, CUA.ry, { y }); c.giu(CUA.x, CUA.z - 3, 0, 21, 14); khung(CUA.x, CUA.z, CUA.ry, y).hop(0, -3, 20, 11, 8); c.taken.add(CUA.x, CUA.z + 6, 7); }
  c.put('sd-cua-hang', -307, -300, 0.7, { y: 26.2, box: [10.5, 4, 6] }); c.taken.add(-307, -300, 7);

  // ===== NHA TRANG: tháp Trầm Hương, tháp Bà Ponagar; khách sạn cao tầng ở Vũng Tàu =====
  {
    const X = -846, Z = 170, y = 2.15, k = khung(X, Z, PI, y); c.put('nt-tram-huong', X, Z, PI, { y }); c.taken.add(X, Z, 13);
    k.san(0, 0, 25.2, 25.2, 0, true); k.san(0, 0, 21.2, 21.2, 0.45, true); k.san(0, 0, 16.6, 16.6, 0.9, true); k.cot(0, 0, 7);
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) * PI) / 3; k.cot(Math.sin(a) * 9.1, Math.cos(a) * 9.1, 1.3); }
    for (const s of [-1, 1]) c.spots.push({ x: X + s * 5, z: Z - 14, region: 'pho-bien' });
  }
  {
    const X = -802, Z = 166, y = 2.15, k = khung(X, Z, PI, y); c.put('nt-ponagar', X, Z, PI, { y }); c.giu(X, Z, PI, 26, 24); c.giu(X, Z - 14, PI, 8, 7);
    k.hop(0, 0, 23.8, 21.8, 2.25); k.san(0, 0, 24, 22, 2.4); k.bac(0, 13.3, 5.6, 4.6, -0.95, 2.4); for (const s of [-1, 1]) { k.hop(s * 3.1, 13.4, 0.6, 4.8, 2.4); k.hop(s * 7.5, 10.75, 9, 0.5, 2.95); k.hop(s * 11.75, 0, 0.5, 22, 2.95); }
    k.hop(0, -10.75, 24, 0.5, 2.95); k.hop(-2.2, -4, 8, 8.4, 20); k.hop(6.9, -4.4, 5.3, 5.8, 14); k.hop(-8.9, -5.2, 3.9, 4.2, 11);
    for (let i = 0; i < 5; i++) for (const v of [8.2, 5.2]) k.cot(i * 3 - 6, v, 0.6);
    c.spots.push({ x: X + 6, z: Z - 14, region: 'pho-bien' });
  }
  c.big('nt-khach-san', -397, 336.5, 0, 28, 15, 47, { y: 2 });

  // ===== MŨI NÉ =====
  {
    const k = khung(-482, 347, V, bigHeight(-482, 347)); c.put('mn-lau-dai-cat', -482, 347, V); c.taken.add(-482, 347, 9);
    for (const a of [-4, 4]) for (const b of [-4, 4]) k.cot(a, b, 1.6); k.cot(0, 0, 2.3); k.hop(0, -4, 6, 0.9, 3); for (const s of [-1, 1]) { k.hop(s * 4, 0, 0.9, 6, 3); k.hop(s * 2.1, 4, 2.4, 1.1, 3); }
  }
  // Điện gió: cánh quay riêng trong `DaiLuc`.
  for (const [x, z] of [[-775, 262], [-727, 272], [-679, 254], [-631, 267], [-583, 262], [-768, 345], [-765, 420], [-758, 495]] as const) if (bigHeight(x, z) > 0.8 && roadGap(x, z) > 5) { c.put('mn-tua-bin', x, z, 0.4, { round: 2 }); c.taken.add(x, z, 5); }
  // Tháp Chăm Poshanư trên đồi cát.
  for (const [m, x, z, s, h] of [['ms-thap-nho', -540, 358, 1.25, 15], ['ms-thap-nho', -529, 351, 0.85, 10], ['ms-thap-do', -550, 351, 0.8, 4]] as const) c.big(m, x, z, 0, 5.6 * s, 5.6 * s, h, { s, y: nen(x, z, 3.4 * s) - 0.1 });
  // Làng chài: nhà, thuyền thúng trên bãi, ghe neo ngoài nước.
  for (const [x, z, t] of [[-481, 489.5, '#a9c4c2'], [-481, 501, '#e2d3ac'], [-480, 512.5, '#cfd6cc'], [-477, 524, '#d8b79c']] as const) if (roadGap(x, z) > 4) { c.big('mn-nha-chai', x, z, V, 7.8, 4.8, 4, { tint: t, y: nen(x, z, 3) + 0.15 }); c.taken.add(x + 3, z, 4); c.spots.push({ x: x + 6.5, z, region: 'doi-cat' }); }
  for (const [x, z, ry] of [[-461, 494, 0.4], [-459, 511, 2.2]] as const) { c.put('mn-thung', x, z, ry, { round: 2.6 }); c.taken.add(x, z, 5); }
  for (const [x, z, ry] of [[-436, 490, 0.5], [-433, 506, 0.2], [-438, 521, 0.9]] as const) c.put('mn-ghe-ca', x, z, ry, { y: SEA, round: 2.4 });
  // Bàu Trắng: sen mọc quanh bờ.
  for (const [x, z, s] of [[-627, 449, 0.85], [-613, 457, 0.8], [-622, 464, 0.7]] as const) c.put('mn-sen', x, z, x, { y: SEA, s });

  // ===== ĐẢO XA =====
  c.big('ms-thap-nho', 300, 652, 0, 5.6, 5.6, 12); c.put('nt-hai-dang', -820, 60, 0, { round: 4.4 }); c.taken.add(-820, 60, 6);
  c.put('dx-tuong-phat', 800, -330, -1.6, { y: 18.8, round: 5.6 }); c.taken.add(800, -330, 7);
}
