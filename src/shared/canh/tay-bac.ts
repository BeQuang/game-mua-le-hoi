import { SEA } from '../../data/the-gioi.ts';
import { bigHeight, roadGap } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';
import type { Canh } from './chung.ts';

const P = Math.PI, H = P / 2;
/** Làng cổ Đường Lâm nằm trên đảo làng, nền cao 0,6 m. */
const NEN_LANG = 0.6;

/** Núi đá vịnh Hạ Long: kiểu, chỗ, cỡ, hướng; chừa lối cho đua mô tô nước, thuyền vịt và cốt truyện. */
const NUI: [kieu: number, x: number, z: number, s: number, ry: number][] = [[1, -92.8, 539.3, 0.78, 1.83], [2, -171.1, 381.9, 0.63, 5.45], [3, 247.6, 449.0, 0.43, 3.31], [1, -76.5, 215.5, 0.80, 5.36], [2, -259.1, 448.3, 0.43, 1.27], [3, 100.1, 226.6, 0.58, 5.69], [1, 189.4, 520.9, 1.02, 3.56], [2, -227.0, 433.4, 0.87, 1.56], [3, -280.0, 401.8, 0.93, 3.77], [1, 214.0, 446.6, 1.04, 1.69], [2, -218.2, 396.2, 0.57, 0.18], [3, -72.8, 467.6, 0.66, 0.66], [1, -62.5, 262.1, 0.57, 0.14], [2, 95.4, 298.8, 0.43, 5.50], [3, -34.3, 564.8, 0.61, 2.64], [1, 34.7, 248.6, 0.99, 2.31], [2, -154.3, 551.8, 0.60, 5.67], [1, 229.8, 499.0, 0.36, 2.82], [2, -109.9, 497.7, 0.42, 3.44], [1, -41.4, 507.0, 0.36, 2.29], [2, -155.1, 345.5, 0.44, 4.55], [3, -107.7, 241.5, 0.46, 1.24], [1, -247.7, 489.9, 0.67, 2.89], [2, -56.3, 434.2, 0.35, 0.15], [3, 104.3, 532.9, 0.79, 2.12], [1, 97.2, 268.0, 0.55, 0.67], [2, -193.7, 510.1, 0.95, 4.77], [3, -133.6, 239.6, 0.45, 2.26], [1, -188.2, 415.0, 0.45, 5.17], [2, 271.7, 456.7, 0.38, 5.75], [3, -114.2, 202.3, 0.65, 0.76], [1, -84.7, 305.1, 1.02, 1.23], [2, 136.1, 216.4, 0.68, 2.11], [3, -128.0, 544.1, 0.43, 5.35], [1, -134.7, 317.7, 0.39, 2.76], [2, -119.2, 280.9, 0.38, 3.04], [3, -4.2, 568.6, 0.43, 0.97], [1, 126.8, 267.6, 0.59, 4.31]];

/** Miền Bắc: Hạ Long, Sa Pa, Fansipan, Mộc Châu, Mẫu Sơn, Tuyên Quang, Cổ Loa, Đường Lâm, Cúc Phương. */
export function tayBac(c: Canh) {
  const { put, big, giu, chan, taken } = c;
  const trong = (x: number, z: number, ry: number, u: number, v: number): [number, number] => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)];

  // ===== VỊNH HẠ LONG: Hòn Trống Mái nhìn từ bến làng, du thuyền buồm nâu, làng chài nổi =====
  {
    const [X, Z, ry] = [-44, 152, 0.35], s = 1.25;
    put('hon-trong-mai', X, Z, ry, { y: SEA - 1.6 * s, s }); taken.add(X, Z, 14);
    for (const u of [-5.4, 5.4]) { const [x, z] = trong(X, Z, ry, u * s, 0); put('thung-rac', x, z, 0, { y: SEA - 2, s: 0.001, round: 4600 }); }
    for (const [x, z, r] of [[-28, 278, 0.5], [30, 276, -0.9], [116, 336, 2.5]]) { put('du-thuyen-hl', x, z, r, { y: SEA, box: [7.4, 27, 7] }); taken.add(x, z, 13); }
    for (const [k, x, z, s, ry] of NUI) { put(`nui-hl-${k}`, x, z, ry, { y: SEA - 1.6 * s, s, round: 9.5 * s }); taken.add(x, z, 16 * s); }
    for (const [x, z, r] of [[78, 326, 0.4], [74, 357, 2.2], [-52, 336, 1.1], [-68, 360, 2.9]]) { put('nha-noi-hl', x, z, r, { y: SEA, round: 4.6 }); taken.add(x, z, 8); }
  }

  // ===== SA PA: nhà thờ đá quay mặt ra đường =====
  {
    const [X, Z] = [60, -301], y = bigHeight(X, Z) + 0.2;
    put('nha-tho-da-sp', X, Z, 0, { y }); giu(X, Z - 1, 0, 17, 36);
    chan(X, Z - 4.6, 0, 9.8, 22, 9); chan(X, Z - 9, 0, 14.4, 6.6, 8); chan(X, Z + 8.2, 0, 5.8, 5.4, 19);
    for (const s of [-1, 1]) chan(X + s * 1.9, Z + 11.9, 0, 1.2, 2.4, 5);
    addPlatform({ x: X, z: Z - 3.4, w: 14.6, d: 27.6, ry: 0, y: y + 0.5 }); addPlatform({ x: X, z: Z + 12, w: 5.6, d: 3.4, ry: 0, y: y + 0.4 });
    c.spots.push({ x: X - 5, z: Z + 16, region: 'ban-may' }, { x: X + 5, z: Z + 17, region: 'ban-may' });
  }

  // ===== FANSIPAN: sân đá khu tâm linh, chóp inox cạnh cột cờ =====
  {
    const [X, Z] = [-126.5, -444], y = bigHeight(-118, -446);
    put('san-chua-fan', X, Z, 0, { y }); giu(X, Z, 0, 43, 28); addPlatform({ x: X, z: Z, w: 43, d: 28, ry: 0, y: y + 0.17 });
    chan(-68.4, -493.8, 0.5, 3.4, 3.2, 2.4);
  }

  // ===== MỘC CHÂU: đồi chè trái tim trên sườn nam, luống chạy theo đường tim =====
  {
    const X = 226, Z = -339, S = 1.82, tim = (t: number, k: number): [number, number] => [X + 16 * Math.sin(t) ** 3 * S * k, Z - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * S * k];
    const da: [number, number][] = [];
    for (let k = 1; k > 0.12; k -= 0.094) {
      const N = 720, dai = k > 0.45 ? 5.4 : 3; let run = dai / 2, [ax, az] = tim(0.02, k); const vong: [number, number][] = [];
      for (let i = 1; i <= N; i++) {
        const [x, z] = tim(0.02 + (i / N) * P * 2, k); run += Math.hypot(x - ax, z - az);
        if (run >= dai) { run -= dai; if (roadGap(x, z) > 2.5 && !da.some(([p, q]) => Math.hypot(p - x, q - z) < 2.05)) { put('luong-che-mc', x, z, Math.atan2(az - z, x - ax), { lean: true, plant: false, keo: [dai / 5.9, 1, 1] }); vong.push([x, z]); } }
        ax = x; az = z;
      }
      da.push(...vong); for (const [x, z] of vong) taken.add(x, z, 2.4);
    }
    for (const [x, z, r] of [[232, -243, 0], [214, -241, 0.12], [262, -240, -0.1]]) { big('nha-san-thai', x, z, r, 12.4, 7, 8, { y: bigHeight(x, z) - 0.1 }); taken.add(x, z + 7, 3); }
    c.spots.push({ x: 224, z: -234, region: 'doi-che' }, { x: 256, z: -320, region: 'doi-che' });
  }

  // ===== MẪU SƠN: cổng làng, phế tích biệt thự Pháp =====
  {
    put('cong-mau-son', 112, -622, 0); for (const s of [-1, 1]) chan(112 + s * 4.3, -622, 0, 1.6, 1.6, 6); taken.add(112, -622, 6);
    const [X, Z, ry] = [51, -668, 0.55], y = 12.9, o = (u: number, v: number, w: number, d: number, h: number) => { const [x, z] = trong(X, Z, ry, u, v); put('thung-rac', x, z, ry, { y, s: 0.001, box: [w, d, h] }); };
    put('biet-thu-phap-ms', X, Z, ry, { y }); giu(X, Z, ry, 18, 15);
    for (const s of [-1, 1]) { o(s * 4.1, 4.6, 6.5, 0.8, 7); o(s * 6.7, 0, 0.8, 9.6, 6); } o(0, -4.6, 14, 0.8, 6);
    addPlatform({ x: X, z: Z, w: 16.6, d: 11.6, ry, y: y + 0.56 }); { const [x, z] = trong(X, Z, ry, 0, 6.4); addPlatform({ x, z, w: 3.4, d: 1.3, ry, y: y + 0.25 }); }
  }

  // ===== TUYÊN QUANG: cổng thành nhà Mạc, đình và cây đa Tân Trào, đèn ông sao khổng lồ =====
  {
    const [X, Z] = [98, 704];
    put('cong-thanh-mac', X, Z, -H); giu(X, Z, -H, 28, 7);
    for (const s of [-1, 1]) { chan(X, Z + s * 3.3, -H, 2.5, 6.4, 7); chan(X, Z + s * 9.1, -H, 9.2, 3.2, 3.4); }
    put('dinh-tan-trao', 152, 757, P); giu(152, 757, 0, 15, 11); chan(152, 760.1, 0, 10.8, 0.4, 3);
    for (const s of [-1, 1]) { chan(152 + s * 3.3, 757, 0, 4.4, 6.4, 1.8); addPlatform({ x: 152 + s * 3.3, z: 757, w: 4.4, d: 6.2, ry: 0, y: bigHeight(152, 757) + 1.12 }); }
    addPlatform({ x: 152, z: 757, w: 13.4, d: 8.8, ry: 0, y: bigHeight(152, 757) + 0.3 });
    put('cay-da-lang', 168, 755, 0.8, { round: 1.9, plant: true }); taken.add(168, 755, 7);
    put('den-long-to', 143, 741, 0.25, { box: [5.6, 3.8, 3] }); taken.add(143, 741, 5);
    c.spots.push({ x: 138, z: 746, region: 'dao-trang' }, { x: 160, z: 749, region: 'dao-trang' }, { x: 90, z: 700, region: 'dao-trang' });
  }

  // ===== CỔ LOA: cổng thành và luỹ đất ngay lối vào phim trường, tượng vua cầm nỏ =====
  {
    const [X, Z] = [-480, -687];
    put('cong-co-loa', X, Z, 0); giu(X, Z, 0, 31, 9);
    for (const s of [-1, 1]) { chan(X + s * 3.35, Z, 0, 2.7, 5.4, 8); chan(X + s * 8.6, Z, 0, 7.8, 6.4, 4); }
    put('tuong-an-duong-vuong', -455, -709, -0.85, { round: 2.4 }); taken.add(-455, -709, 5); addPlatform({ x: -455, z: -709, w: 5.6, d: 5.6, ry: -0.85, y: bigHeight(-455, -709) + 0.8 }); addPlatform({ x: -455, z: -709, w: 7, d: 7, ry: -0.85, y: bigHeight(-455, -709) + 0.4 });
    c.spots.push({ x: -461, z: -703, region: 'phim' }, { x: -474, z: -680, region: 'phim' });
  }

  // ===== CÚC PHƯƠNG: cây chò ngàn năm =====
  put('cay-cho-ngan-nam', -702, -664, 0.6, { round: 2.2, plant: true }); taken.add(-702, -664, 5);

  // ===== ĐƯỜNG LÂM: cây đa và giếng cổ sau cổng làng (cổng đá ong đặt trong world/nha.ts) =====
  put('cay-da-lang', -6.4, 56, 0, { y: NEN_LANG, s: 0.8, round: 1.6, plant: true });
  put('gieng-da-ong', 5.2, 52.6, 0.3, { y: NEN_LANG, round: 1.4 });
}
