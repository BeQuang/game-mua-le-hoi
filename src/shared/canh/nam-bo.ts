import { SEA } from '../../data/the-gioi.ts';
import { bigHeight } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';
import type { Canh } from './chung.ts';

const H = Math.PI / 2;
const SON = ['#5b6f63', '#7a5a44', '#4f6a7a', '#8a4a38', '#6b6a48', '#46605a'];
/** Đổi từ hệ của mô hình (x ngang, z ra mặt tiền) ra toạ độ thế giới. */
const he = (X: number, Z: number, ry: number) => (x: number, z: number): [number, number] => [X + x * Math.cos(ry) + z * Math.sin(ry), Z - x * Math.sin(ry) + z * Math.cos(ry)];
/** Sàn đứng được, tính theo hệ của mô hình. */
const san = (X: number, Z: number, ry: number, x: number, z: number, w: number, d: number, y: number) => { const [a, b] = he(X, Z, ry)(x, z); addPlatform({ x: a, z: b, w, d, ry, y }); };
/** `n` bậc dọc trục z của mô hình từ (z0, y0) tới (z1, y1). */
const bac = (X: number, Z: number, ry: number, x: number, w: number, z0: number, y0: number, z1: number, y1: number, n: number) => { const d = Math.abs(z1 - z0) / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; san(X, Z, ry, x, z0 + (z1 - z0) * t, w, d + 0.04, y0 + (y1 - y0) * t); } };
/** Mặt cầu dọc trục x: cao độ theo hàm của khoảng cách tới giữa cầu. */
const cau = (X: number, Z: number, ry: number, L: number, w: number, n: number, y: (x: number) => number) => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * L; san(X, Z, ry, x, 0, L / n + 0.1, w, y(x)); } };

export function namBo(c: Canh) {
  buonMaThuot(c); canTho(c); phuQuoc(c); vungTau(c); hoaLac(c);
}

function buonMaThuot({ put, chan, giu, taken, spots, rnd }: Canh) {
  const dem = (x: number, z: number) => spots.push({ x, z, region: 'cao-nguyen' });
  put('bmt-nha-mo', -628, -189.5, 0, { box: [5.6, 4.6, 3] }); taken.add(-628, -189.5, 5);

  // Bảo tàng cà phê trên khoảnh đất giữa hai con đường, sân quay ra phía buôn.
  {
    const X = -616, Z = -242, y = bigHeight(X, Z);
    put('bmt-bao-tang-cf', X, Z, 0, { y }); giu(X, Z + 2, 0, 34, 28);
    for (const x of [-11.6, -5.9, 0, 5.9, 11.6]) chan(X + x, Z - 1, 0, 5, 15, 8);
    addPlatform({ x: X, z: Z, w: 31, d: 21, ry: 0, y: y + 0.3 }); dem(X - 3, Z + 9); dem(X + 5, Z + 12);
  }
  // Đài chiến thắng ở ngã rẽ vào buôn.
  put('bmt-dai-xe-tang', -598, -215, 0, { round: 4.2 }); taken.add(-598, -215, 6);

  // Cầu treo bắc qua sông dưới chân thác Dray Nur.
  {
    const X = -428, Z = -228, ry = -Math.atan2(8, 38), y = 7.25;
    put('bmt-cau-treo', X, Z, ry, { y }); giu(X, Z, ry, 48, 4);
    cau(X, Z, ry, 41, 2, 26, (x) => y + 0.05 - 1.15 * Math.cos(Math.max(-0.5, Math.min(0.5, x / 39)) * Math.PI));
  }
  // Thác Dray Nur: cột đá bazan dựng hai bên, cây rừng che đầu thác và mép hồ.
  const A = [-454, -296], B = [-447, -269], l = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / l, tz = (B[1] - A[1]) / l;
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const t = i / 8, d = t * (l + 2) - 1, o = 3.6 + t * 2.4 + (i % 2) * 0.7, x = A[0] + tx * d - tz * s * o, z = A[1] + tz * d + tx * s * o, k = 0.9 + rnd() * 0.65;
    put('da-bazan-cot', x, z, rnd() * 6.28, { y: bigHeight(x, z) - 0.5, s: k, round: 1.3 * k }); taken.add(x, z, 2);
    if (i % 2) { const u = x - tz * s * 2.8, v = z + tx * s * 2.8, q = 0.8 + rnd() * 0.5; put('da-bazan-cot', u, v, rnd() * 6.28, { y: bigHeight(u, v) - 0.7, s: q, round: 1.3 * q }); taken.add(u, v, 2); }
    if (i % 2 === 0) { const u = x - tz * s * (3.6 + rnd() * 2), v = z + tx * s * (3.6 + rnd() * 2); if (bigHeight(u, v) > 1) { put(i % 4 ? 'cay-nhe-2' : 'cay-nhe-1', u, v, rnd() * 6.28, { y: bigHeight(u, v) - 0.15, s: 1.2 + rnd() * 0.6, round: 0.4, plant: true }); taken.add(u, v, 1.5); } }
  }
  for (let i = 0; i < 12; i++) { const a = i * 0.52 + 0.2, r = 14.4 + rnd() * 1.6, x = -446 + Math.sin(a) * r, z = -262 + Math.cos(a) * r, y = bigHeight(x, z); if (y > 5 || Math.hypot(x + 447, z + 269) < 6 || !taken.free(x, z, 1)) continue; if (i % 3) put('da-bazan-cot', x, z, i, { y: y - 0.9, s: 0.5 + rnd() * 0.4, round: 0.8 }); else put('cay-ban', x, z, i, { y: Math.max(-1, y), plant: true, s: 1.1 }); taken.add(x, z, 1.5); }
}

function canTho({ put, chan, giu, spots }: Canh) {
  const dem = (x: number, z: number) => spots.push({ x, z, region: 'mien-tay' });
  // ===== BẾN NINH KIỀU bên bờ đông, cầu đi bộ đài sen sang bờ tây =====
  {
    const X = -341.2, Z = 52.5, ry = Math.atan2(-0.937, -0.35), y = 1.75, at = he(X, Z, ry);
    put('ct-ninh-kieu', X, Z, ry, { y }); giu(X, Z, ry, 40, 15);
    for (const s of [-1, 1]) san(X, Z, ry, s * 11.5, 0, 15, 13, y + 0.2);
    san(X, Z, ry, 0, -1.4, 8, 10.2, y + 0.2); bac(X, Z, ry, 0, 8, 3.7, y - 0.1, 7.1, y - 2.9, 9);
    chan(...at(0, -1.6), ry, 4.2, 3.4, 5); for (const s of [-1, 1]) { chan(...at(s * 4.6, -5.8), ry, 0.9, 0.9, 4.5); for (const x of [8, 15]) chan(...at(s * x, -4), ry, 3.6, 1.5, 1.2); }
    dem(...at(-6, 1)); dem(...at(8, 0.5)); dem(...at(2, 2.8)); dem(...at(-13, 3));
    const x0 = -366.5, z0 = 61.7, r = 0.038, Y = 1.93;
    put('ct-cau-sen', x0, z0, r, { y: Y }); giu(x0, z0, r, 42, 5); cau(x0, z0, r, 41.5, 3.4, 24, (x) => Y + 0.03 + 2 * Math.cos(Math.max(-0.5, Math.min(0.5, x / 39)) * Math.PI));
  }
  // ===== CHỢ NỔI CÁI RĂNG: ghe cắm cây bẹo =====
  [[-366, 15, 0.5], [-349, 11, 2.7], [-372, 28, 0.15], [-368.5, 38, -0.5], [-358, 43, 1.8], [-348, 38.5, 0.45], [-405, 35, 1.4], [-399, -92, 0.3]].forEach(([x, z, ry], i) => put('ct-ghe-beo', x, z, ry, { y: SEA, tint: SON[i % SON.length], box: [2.7, 9.4, 1.8] }));

  // ===== NHÀ CỔ BÌNH THUỶ, mặt tiền nhìn ra đường =====
  {
    const X = -317, Z = 38, y = 1.85, at = he(X, Z, H);
    put('ct-nha-co', X, Z, H, { y }); giu(X + 1, Z, H, 23, 18); chan(X, Z, H, 20, 11.4, 7);
    san(X, Z, H, 0, 0, 20.6, 13, y + 1.1); bac(X, Z, H, 0, 5, 6.45, y + 1.1, 8.35, y + 0.1, 6); dem(...at(-3, 10)); dem(...at(4, 11));
  }
  // ===== CHÙA KHMER bên đường về Mỹ Sơn =====
  {
    const X = -338, Z = -66, y = 2, at = he(X, Z, H);
    put('ct-chua-khmer', X, Z, H, { y }); giu(X, Z, H, 17, 28); chan(X, Z, H, 7.6, 15, 12);
    san(X, Z, H, 0, 0, 13.6, 21.4, y + 1.3); san(X, Z, H, 0, 0, 15, 23, y + 0.6);
    for (const s of [-1, 1]) bac(X, Z, H, 0, 3.6, s * 10.7, y + 1.3, s * 12.7, y + 0.1, 7);
    dem(...at(4, 15)); dem(...at(-4, 14.5));
  }
  // ===== CẦU CẦN THƠ: trụ tháp và cáp ôm hai bên cầu lớn sang Nha Trang =====
  {
    const X = -608, Z = 28, ry = 0.288, at = he(X, Z, ry);
    put('ct-cau-day-vang', X, Z, ry, { y: 3.42 }); for (const x of [-28, 28]) for (const z of [-7.4, 7.4]) chan(...at(x, z), ry, 2.4, 1.9, 14);
  }
}

function phuQuoc({ put, chan, giu, taken, spots }: Canh) {
  const dem = (x: number, z: number) => spots.push({ x, z, region: 'dao-ngoc' });
  // Khu nghỉ dưỡng dựa lưng vào đồi, hồ bơi quay ra dãy biệt thự.
  {
    const X = 644, Z = 551, y = bigHeight(X, Z);
    put('pq-nghi-duong', X, Z, 0, { y }); giu(X, Z, 0, 68, 21);
    chan(X, Z - 3.6, 0, 47, 10, 16); for (const s of [-1, 1]) chan(X + s * 27.6, Z - 2.6, 0, 8.6, 11, 11);
    addPlatform({ x: X, z: Z + 0.8, w: 66, d: 19.6, ry: 0, y: y + 0.2 }); for (const x of [-16, -8, 8, 17]) dem(X + x, Z + 2.8 + (Math.abs(x) < 10 ? 4 : 0));
  }
  // Phố Hoàng Hôn trên bờ tây, tháp đồng hồ đầu bắc.
  {
    const X = 512.6, Z = 508, ry = -H, y = 1.9, at = he(X, Z, ry);
    put('pq-pho-hoang-hon', X, Z, ry, { y }); giu(X, Z, ry, 45, 13); chan(...at(3.7, 0), ry, 34.4, 8, 12); chan(...at(-17.6, 0), ry, 5.4, 5.4, 28);
    san(X, Z, ry, 0, 0.6, 43, 11.6, y + 0.3); for (const x of [-12, -2, 9, 17]) dem(...at(x, 5.4));
  }
  // Dinh Cậu trên mỏm đá mép nước.
  {
    const X = 485, Z = 553, ry = H, y = 0, at = he(X, Z, ry);
    put('pq-dinh-cau', X, Z, ry, { y }); taken.add(X, Z, 11); chan(...at(0, -2), ry, 11, 8, 4.8 - bigHeight(X, Z)); chan(...at(0, -2.6), ry, 5.4, 3.8, 9);
    san(X, Z, ry, 0, -1.5, 9.8, 7.6, y + 5); bac(X, Z, ry, 0, 2.8, 10.8, y + 0.5, 2.2, y + 5, 20); dem(...at(2.5, 1.2)); dem(...at(-1.5, 12.5));
  }
}

function vungTau({ put, chan, giu, taken, spots }: Canh) {
  // Tượng Chúa dang tay trên sườn nam núi Nhỏ, thang đá dốc xuống bãi.
  {
    const X = -371, Z = 291, y = 14.6;
    put('vt-tuong-kito', X, Z, 0, { y }); taken.add(X, Z, 10); giu(X, Z + 18, 0, 7, 22); chan(X, Z, 0, 7.6, 7.6, 26);
    addPlatform({ x: X, z: Z, w: 16.4, d: 16.4, ry: 0, y, round: true }); bac(X, Z, 0, 0, 4.4, 7.6, y, 27.6, y - 12.2, 40);
    spots.push({ x: X - 5, z: Z + 4, region: 'bien' }, { x: X + 5, z: Z + 3.6, region: 'bien' });
  }
  // Dãy khách sạn Bãi Sau, ban công nhìn ra biển đông.
  put('vt-khach-san', -258, 269, H, { box: [28.4, 8.6, 24] }); giu(-258, 269, H, 30, 12);
}

function hoaLac({ put, chan, giu, spots }: Canh) {
  { const X = 637.2, Z = 712, ry = 0.177, at = he(X, Z, ry); put('hl-cong', X, Z, ry, { y: 2.75 }); giu(X, Z, ry, 26, 4); for (const s of [-1, 1]) chan(...at(s * 7.6, 0), ry, 2, 2.6, 7); }
  put('hl-toa', 650, 851, Math.PI, { y: 2.3 }); giu(650, 850, 0, 34, 15); chan(650, 851, 0, 29, 9, 13);
  spots.push({ x: 645, z: 840.5, region: 'vu-tru' }, { x: 657, z: 840.5, region: 'vu-tru' });
}
