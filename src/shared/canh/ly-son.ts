import { SEA } from '../../data/the-gioi.ts';
import { bigHeight } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';
import { TOI } from '../xay-dung.ts';
import type { Canh } from './chung.ts';

const H = Math.PI / 2;
const SON = ['#2f6f9f', '#2f7f8f', '#a8382c', '#2a5f94', '#b5472f', '#3a86a8'];
const VOI = ['#e9dcb4', '#cfe0d8', '#e8c9b4', '#d7dcc0', '#c6d6e2', '#efe6d0', '#e3cf9a'];
/** Tên và cỡ ba kiểu nhà cấp bốn: rộng, sâu, cao. */
const NHA = [['nha-ls-a', 7.2, 5.6, 4.6], ['nha-ls-b', 6.6, 5.4, 4], ['nha-ls-c', 7.8, 6, 4.2]] as const;

export function lySon(c: Canh) {
  const { put, chan, taken, rnd } = c, dem = (x: number, z: number) => c.spots.push({ x, z, region: 'dao-lua' });
  const nha = (k: number, x: number, z: number, ry: number) => { const [m, w, d, h] = NHA[k % 3]; c.big(m, x, z, ry, w, d, h, { tint: VOI[(k * 3) % VOI.length] }); taken.add(x + Math.sin(ry) * 5, z + Math.cos(ry) * 5, 2); };

  // ===== RUỘNG TỎI: bờ đá bazan theo thửa, luống lá trùng với vân luống trên đất =====
  {
    const { x0, z0, w, d, bo } = TOI, HANG = 7 / 9, bo5 = (x: number, z: number, ry: number) => put('bo-da-ls', x, z, ry, { box: [5.2, 0.55, 0.68] });
    c.giu(x0 + 52.5, z0 + 39.5, 0, 108, 82);
    for (let j = 0; j <= 5; j++) for (let s = 0; s < 20; s++) { const i = Math.floor(s / 5); if (s % 5 !== (i * 2 + j) % 4 || (i + j) % 3 === 1) bo5(x0 + bo / 2 + 2.6 + s * 5.2, z0 + j * d + bo / 2, 0); }
    for (let i = 0; i <= 4; i++) for (let s = 0; s < 15; s++) if (s % 3 !== 1 || (i + Math.floor(s / 3)) % 2) bo5(x0 + i * w + bo / 2, z0 + bo / 2 + 2.6 + s * 5.2, H);
    const LAN = [1, 7, 12, 18], BO_HOA = [5, 15];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const o = i * 5 + j, x = x0 + i * w + bo, z = z0 + j * d + bo, k = Math.ceil((x + 0.55 - HANG / 2) / HANG);
      if (LAN.includes(o)) { put('lan-toi-ls', x + 20.6, z + 3.2, 0, { box: [4.2, 3, 2.3] }); dem(x + 20, z + 7.2); }
      if (!BO_HOA.includes(o)) for (let m = 0; m < 4; m++) for (const e of [3.6, 10.4]) if (!(LAN.includes(o) && m === 3)) put('luong-toi-ls', (k + 3 + 7 * m) * HANG + HANG / 2, z + e, 0, { small: true });
      if (o % 2 === 0) put('voi-tuoi-ls', x + 8, z + 7, 0, { small: true });
    }
  }

  // ===== NÚI THỚI LỚI: cột cờ Tổ quốc trên vành miệng núi =====
  put('cot-co-ls', 566, -1041, 2.6, { y: bigHeight(566, -1041) + 0.3, round: 2.9 }); taken.add(566, -1041, 8);

  // ===== CHÙA HANG dưới vách trầm tích, quay mặt ra biển bắc =====
  {
    const X = 564, Z = -1091, y = 2.6, at = (a: number, b: number): [number, number] => [X - a, Z - b];
    put('chua-hang-ls', X, Z, Math.PI, { y }); c.giu(X, Z + 3, 0, 54, 14); taken.add(X, Z - 8, 9);
    for (const [a, w] of [[-17.2, 19.4], [18.4, 17.6]]) chan(...at(a, -4.4), 0, w, 6, 14);
    chan(...at(1, -4.2), 0, 17, 1.2, 9); chan(...at(12.5, 3.4), 0, 1.8, 1.8, 4);
    addPlatform({ x: X - 1, z: Z + 3, w: 13.4, d: 4.6, ry: 0, y: y + 0.44 }); addPlatform({ x: X - 1, z: Z + 0.2, w: 5.2, d: 1.2, ry: 0, y: y + 0.24 });
    for (const [x, z, s] of [[547, -1106, 1.15], [583, -1103, 1], [575, -1109, 0.85]]) { put('cay-bang-ls', x, z, x, { s, round: 0.45, plant: true }); taken.add(x, z, 4); }
    dem(X - 4, Z - 9); dem(X + 5, Z - 7);
  }

  // ===== CỔNG TÒ VÒ và bãi đá bazan phía tây bắc =====
  {
    const X = 334, Z = -1079, ry = 0.2;
    put('cong-to-vo', X, Z, ry, { y: -0.7 }); taken.add(X, Z, 13); dem(X - 3, Z + 9);
    for (const s of [-1, 1]) chan(X + Math.cos(ry) * 7.4 * s, Z - Math.sin(ry) * 7.4 * s, ry, 6, 5.5, 8);
    const da = (n: number, x0: number, x1: number, z0: number, z1: number, thap: number, cao: number) => {
      for (let i = 0, t = 0; i < n && t < n * 60; t++) {
        const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), y = bigHeight(x, z), s = 0.55 + rnd() * 0.9;
        if (y < thap || y > cao || !taken.free(x, z, 2.5 * s)) continue;
        put('da-bazan-ls', x, z, rnd() * 6.28, { y: y - 0.15, s, round: 1.7 * s }); taken.add(x, z, 2 * s); i++;
      }
    };
    da(30, 284, 392, -1098, -1062, -1.9, 0.8); da(14, 246, 292, -1064, -960, -1.6, 0.7); da(12, 590, 650, -1080, -930, -1.8, 0.7); da(8, 500, 600, -1130, -1096, -1.6, 0.4);
    // ===== ĐẢO BÉ (An Bình): vài nhà, dừa, đá đen quanh bãi cát trắng =====
    nha(0, 227, -1101, 0.1); nha(4, 239, -1102, -0.15); nha(2, 232, -1112, Math.PI);
    for (let i = 0; i < 16; i++) { const a = i * 0.41 + 0.2, r = 17 + (i % 3) * 3.5, x = 232 + Math.sin(a * 0.98 + (i > 7 ? 2.9 : 0)) * r, z = -1107 + Math.cos(a * 0.98 + (i > 7 ? 2.9 : 0)) * r; if (bigHeight(x, z) > 0.5 && taken.free(x, z, 1)) { put('dua-nhe', x, z, i * 1.7, { plant: true, s: 1 + (i % 4) * 0.14, round: 0.35 }); taken.add(x, z, 1.5); } }
    da(13, 196, 270, -1146, -1068, -1.7, 0.3); put('thung-chai-ls', 214, -1093, 0.6, { round: 1 }); put('thung-chai-ls', 247, -1093, 2, { round: 1 }); put('luoi-ca-ls', 236, -1092, 0.2, { small: true });
  }

  // ===== HẢI ĐĂNG ở mũi đông =====
  put('hai-dang-ls', 623, -965, 0, { y: 4.7, round: 3.2 }); chan(614.4, -963.7, 0, 8.6, 7.4, 4); c.giu(618, -964, 0, 22, 14); dem(619, -954);

  // ===== ĐÌNH LÀNG AN VĨNH, TƯỢNG ĐÀI HẢI ĐỘI HOÀNG SA =====
  {
    const X = 350, Z = -963, y = bigHeight(X, Z);
    put('dinh-an-vinh', X, Z, 0, { y }); c.giu(X, Z + 4, 0, 19, 24);
    chan(X, Z - 1.2, 0, 14.4, 6.4, 6); chan(X, Z + 14.1, 0, 5.6, 0.9, 3); for (const s of [-1, 1]) { chan(X + s * 7.4, Z + 14.4, 0, 0.8, 0.8, 5); chan(X + s * 8.3, Z + 9.8, 0, 0.35, 9.2, 1.3); }
    addPlatform({ x: X, z: Z, w: 16, d: 10.6, ry: 0, y: y + 0.8 }); addPlatform({ x: X, z: Z + 5.65, w: 5.2, d: 0.8, ry: 0, y: y + 0.45 }); addPlatform({ x: X, z: Z + 9.6, w: 17, d: 11, ry: 0, y: y + 0.18 });
    for (const [x, z] of [[X - 12, Z + 9], [X + 12.4, Z - 4]]) { put('cay-bang-ls', x, z, z, { s: 1.1, round: 0.45, plant: true }); taken.add(x, z, 4); }
    dem(X - 4, Z + 9); dem(X + 4, Z + 11);
    const T = 374, U = -945.5, v = bigHeight(T, U);
    put('tuong-dai-ls', T, U, 0, { y: v }); c.giu(T, U, 0, 16, 14); chan(T, U - 1.2, 0, 7.4, 4.4, 9); addPlatform({ x: T, z: U, w: 15, d: 13, ry: 0, y: v + 0.37 }); dem(T + 1, U + 5);
  }

  // ===== CẢNG CÁ AN VĨNH: cầu cảng, bờ kè, đê tetrapod, tàu thuyền =====
  {
    const X = 396, Y = 2.1, san = (x: number, z: number, w: number, d: number, y: number) => { addPlatform({ x, z, w, d, ry: 0, y }); put('thung-rac', x, z, 0, { y: y - 4, s: 0.001, box: [w, d, 3.85] }); };
    for (let i = 0; i < 6; i++) put('cau-cang-ls', X, -921 + i * 10, 0, { y: Y });
    san(X, -896, 7, 60, Y); taken.add(X, -922, 6);
    for (let i = 0; i < 6; i++) { const x = 406 + i * 12; put('bo-ke-ls', x, -920, 0, { y: 2.4 }); chan(x - 1.5, -919.8, 0, 9, 0.4, 0.8); addPlatform({ x: x + 4.2, z: -917.3, w: 2.2, d: 5, ry: Math.PI, y: -2, rise: 4 }); for (let q = -4; q <= 4; q += 4) taken.add(x + q, -917, 3); }
    const de = (x: number, z: number, ry: number) => { put('ke-tetrapod-ls', x, z, ry, { y: SEA }); const [w, d] = ry ? [6.4, 10] : [10, 6.4]; san(x, z, w, d, SEA + 1.9); };
    for (let i = 0; i < 4; i++) de(484, -911 + i * 10, H);
    for (let i = 0; i < 5; i++) de(482 - i * 10, -873, 0);
    const tau = (m: string, x: number, z: number, ry: number, k: number) => put(m, x, z, ry, { y: SEA, tint: SON[k % SON.length], box: m === 'tau-ca-ls' ? [4.3, 15, 3] : [3.1, 10, 2.4] });
    tau('tau-ca-ls', 402.4, -889, 0.03, 0); tau('tau-ca-ls', 402.4, -872, 0, 2); tau('tau-ca-ls', 389.6, -896, Math.PI, 1); tau('tau-ca-ls', 456, -885, 1.25, 4); tau('tau-ca-ls', 474, -896, 0.1, 3); tau('tau-ca-ls', 366, -888, 2.2, 5);
    tau('ghe-ca-ls', 440, -905, 1.7, 2); tau('ghe-ca-ls', 458, -907, 1.4, 5); tau('ghe-ca-ls', 389.8, -878, Math.PI, 0); tau('ghe-ca-ls', 446, -893, 0.7, 1);
    for (const [x, z, ry] of [[495, -912, 0.3], [499, -914, 1.4], [508, -911.5, 2.2], [512, -913.5, 0.8], [526, -912, 4], [383, -926, 1], [379, -927, 2.4]]) { put('thung-chai-ls', x, z, ry, { round: 1 }); taken.add(x, z, 2); }
    for (const [x, z] of [[431, -909], [465, -913], [408, -910]]) put('thung-chai-ls', x, z, x, { y: SEA + 0.05, round: 1 });
    for (const [x, z, ry] of [[503, -915.5, 0.2], [518, -914, -0.3], [388, -929, 0.4]]) { put('luoi-ca-ls', x, z, ry, { round: 0.9 }); taken.add(x, z, 4); }
    put('luoi-ca-ls', X + 1.8, -903, H, { y: Y, small: true }); put('luoi-ca-ls', X - 1.9, -880, -H, { y: Y, small: true });
    dem(X - 1, -900); dem(X + 1, -884); dem(505, -924); dem(428, -923.2); dem(456, -923.2);

    // Làng chài hai dãy nhà quay ra biển, chừa lối đi ở giữa.
    [392, 403, 414, 425.5, 436.5, 447, 458.5, 469.5, 481].forEach((x, i) => nha(i, x, -941.5 + (i % 3) * 0.5, (rnd() - 0.5) * 0.1));
    [408, 420, 434, 448, 462, 476].forEach((x, i) => nha(i + 1, x, -929.6, (rnd() - 0.5) * 0.08));
    for (const x of [427, 441, 455.5]) { put('cay-bang-ls', x, -927.5, x, { s: 0.72, round: 0.4, plant: true }); taken.add(x, -927.5, 2); }
    for (const [x, z] of [[487, -925], [401, -926], [491, -936], [469, -924.5], [386.6, -934]]) { put('dua-nhe', x, z, x, { plant: true, s: 1.25, round: 0.35 }); taken.add(x, z, 1.5); }
    for (const x of [410, 442, 472]) dem(x, -935);
  }
}
