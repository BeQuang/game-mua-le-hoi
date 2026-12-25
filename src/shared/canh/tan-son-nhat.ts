import type { Canh } from './chung.ts';
import { bigHeight, roadGap } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';

/** SÂN BAY TÂN SƠN NHẤT. Nhà ga quay mặt ra đường phía nam, lưng ra sân đỗ; mặt đất phẳng ở y = 2.6. */
const P = Math.PI, H = P / 2, DAT = 2.6;
/** Ga quốc tế: thân 112 x 26 m; cầu cạn cao 5,2 m chạy trước mặt, hai đầu có dốc cho xe lên. */
const T2 = { x: 580, z: -195 }, CAU = { z: T2.z + 17.25, rong: 8.5, cao: 5.2, doc: 26 };
/** Ga quốc nội: thân 56 x 20 m. */
const T1 = { x: 668, z: -201 };
/** Chỗ đậu máy bay: trục, mũi máy bay, vách sau của ga và màu đuôi. */
const CHO_DAU: [number, number, number, string][] = [[541, -215, -208, '#d6457f'], [580, -215, -208, '#14907f'], [619, -215, -208, '#e8772a'], [664, -218, -211, '#d6457f']];
const SON_XE = ['#e9eae8', '#b9c0c4', '#30353a', '#9c2f2a', '#27496b', '#d9d2c0', '#5b666b', '#7a2f35'];

export function tanSonNhat(c: Canh) {
  const { put, giu, chan, rnd } = c;
  // ----- Nền -----
  put('tsn-san-do', 580, -232); put('tsn-san-truoc', 580, -165);
  giu(580, -231, 0, 236, 50); giu(580, -173, 0, 166, 22); giu(590, -144, 0, 112, 18); giu(400, -244, 0, 66, 24);

  // ----- Ga quốc tế, cầu cạn -----
  put('tsn-ga-quoc-te', T2.x, T2.z, 0, { box: [112, 26, 13] });
  addPlatform({ x: T2.x, z: CAU.z, w: 112, d: CAU.rong, ry: 0, y: DAT + CAU.cao });
  for (const s of [-1, 1]) {
    addPlatform({ x: T2.x + s * 69, z: CAU.z, w: CAU.rong, d: CAU.doc, ry: -s * H, y: DAT, rise: CAU.cao });
    chan(T2.x + s * 56.2, CAU.z, 0, 0.4, CAU.rong, 4.2);
    // Lan can hai bên dốc, cao dần theo mặt dốc.
    for (let i = 0; i < 6; i++) for (const q of [-1, 1]) chan(T2.x + s * (82 - (i + 0.5) * (CAU.doc / 6)), CAU.z + q * 4.2, 0, CAU.doc / 6, 0.3, CAU.cao * ((i + 0.5) / 6) ** 1.35 + 0.95);
  }
  put('thung-rac', T2.x, T2.z + 21.45, 0, { s: 0.001, box: [112, 0.3, CAU.cao + 1.1], day: CAU.cao - 0.8 });
  for (let i = 0; i < 9; i++) {
    const x = T2.x - 56 + 14 * i;
    chan(x, T2.z + 20.2, 0, 1.1, 1.1, 4.2);
    put('thung-rac', x, T2.z + 20.3, 0, { s: 0.001, box: [0.9, 0.9, CAU.cao + 6], day: CAU.cao - 0.5 });
  }

  // ----- Ga quốc nội -----
  put('tsn-ga-quoc-noi', T1.x, T1.z, 0, { box: [56, 20, 10] }); giu(T1.x, T1.z + 3, 0, 60, 28);
  for (let i = 0; i < 6; i++) chan(T1.x - 25 + 10 * i, T1.z + 13.4, 0, 2.2, 2.2, 5);

  // ----- Máy bay và ống lồng -----
  for (const [x, mui, vach, tint] of CHO_DAU) {
    const z = mui - 18.5;
    put('tsn-may-bay', x, z, 0, { tint });
    chan(x, z, 0, 3.9, 37, 5.8); chan(x, z - 0.6, 0, 13.6, 5.6, 3.2);
    put('tsn-ong-long', x, vach);
    chan(x + 12, vach - 5.2, 0, 2.6, 2.6, 7); chan(x + 7, vach - 10.2, -0.79, 4.2, 1.2, 7);
  }

  // ----- Đài không lưu, nhà chứa máy bay -----
  put('tsn-dai-khong-luu', 482, -211, 0, { round: 4.4 }); chan(482, -205, 0, 15, 9, 5); giu(482, -207, 0, 18, 18);
  for (const x of [384, 416.5]) {
    const z = -243.8;
    put('tsn-hangar', x, z, P, { tint: x < 400 ? '#2f7f86' : '#b8553a' });
    for (const s of [-1, 1]) { chan(x + s * 15.5, z, 0, 0.5, 22.5, 9); chan(x + s * 13, z - 11.6, 0, 4.4, 1.2, 9); }
    chan(x, z + 11.2, 0, 31, 0.5, 9);
  }

  // ----- Xe phục vụ -----
  const xe: [string, number, number, number, number, number, number][] = [
    ['tsn-xe-keo', 531, -231, 0.15, 1.8, 12.5, 2.2], ['tsn-xe-keo', 571, -211, H, 1.8, 12.5, 2.2], ['tsn-xe-keo', 610, -233, 0.1, 1.8, 12.5, 2.2], ['tsn-xe-keo', 505, -231, 1.2, 1.8, 12.5, 2.2],
    ['tsn-bang-chuyen', 536.2, -242, H, 1.8, 7, 2], ['tsn-bang-chuyen', 575.2, -224.4, H, 1.8, 7, 2], ['tsn-bang-chuyen', 659.2, -245, H, 1.8, 7, 2],
    ['tsn-xe-bon', 592.5, -240, 0.05, 2.3, 10, 3.2], ['tsn-xe-bon', 500.5, -218.6, 0, 2.3, 10, 3.2],
    ['tsn-xe-thang', 624.95, -242.7, -H, 2, 7.4, 4.4], ['tsn-xe-thang', 506.5, -218.4, 0, 2, 7.4, 4.4], ['tsn-xe-thang', 512.5, -218.4, 0, 2, 7.4, 4.4],
  ];
  for (const [m, x, z, ry, w, d, h] of xe) put(m, x, z, ry, { box: [w, d, h] });
  for (const [x, z] of [[521, -212], [560.5, -210.4], [599.5, -210.4], [639, -214], [694, -214], [466, -226]]) put('tsn-den-pha', x, z, rnd(), { round: 0.75 });

  // ----- Trước ga: ô tô đậu, bồn hoa, biển, hàng dừa -----
  for (const [z, ry, n, x0] of [[-164.3, 0, 33, 538.4], [-149.4, P, 38, 539.4], [-139, 0, 38, 539.4]] as const) for (let i = 0; i < n; i++) {
    if (rnd() > 0.52 || (z === -164.3 && i > 32)) continue;
    put('tsn-o-to', x0 + i * 2.75, z + (rnd() - 0.5) * 0.4, ry + (rnd() < 0.3 ? P : 0), { tint: SON_XE[Math.floor(rnd() * SON_XE.length)], box: [1.8, 4.3, 1.5] });
  }
  for (const x of [545, 573, 601]) put('tsn-bon-hoa', x, -172.6, 0, { box: [7, 1.7, 0.6] });
  for (const x of [645, 656, 667, 678]) put('tsn-bon-hoa', x, -184.6, 0, { box: [7, 1.7, 0.6] });
  for (const x of [552, 566, 594, 608]) put('tsn-xe-hanh-ly', x, -181, H, { box: [2.9, 0.7, 1] });
  // Giá biển bắc ngang đường, chữ quay về phía xe từ phố chạy tới.
  { const x = 513, z = -162.5, ry = -1.76; put('tsn-bien-chi-dan', x, z, ry); for (const s of [-6, 6]) chan(x + Math.cos(ry) * s, z - Math.sin(ry) * s, 0, 0.7, 0.7, 7); }
  const dua = (x: number, z: number) => { if (roadGap(x, z) > 1.2 && Math.abs(bigHeight(x, z) - DAT) < 0.5) { put('dua-nhe', x, z, rnd() * 6, { plant: true, round: 0.35, s: 0.9 + rnd() * 0.25 }); c.taken.add(x, z, 1); } };
  for (let x = 536; x <= 646; x += 10) dua(x, -134.2);
  for (const [x, z] of [[506, -171], [514, -169.5], [533, -164.5], [634, -165], [634, -170.4], [640, -170.5], [650, -171], [499, -187], [508, -188], [516, -190], [500, -197], [510, -198], [518, -200], [492, -190], [641, -186], [694, -190]]) dua(x, z);

  // ----- Hàng rào khu bay; chừa cổng phía tây cho xe và máy bay nhỏ -----
  const rao = (x: number, z: number, ry: number) => { put('tsn-hang-rao', x, z, ry, { box: [12, 0.4, 2.7] }); };
  for (const x of [497, 509, 517.5]) rao(x, -204.5, 0);
  for (const z of [-212, -224, -236, -248]) rao(699.2, z, H);

  for (const [x, z] of [[552, -172], [580, -172], [608, -172], [566, -180.5], [595, -180.5], [650, -185.5], [672, -185.5], [625, -172]]) c.spots.push({ x, z, region: 'san-bay' });
}
