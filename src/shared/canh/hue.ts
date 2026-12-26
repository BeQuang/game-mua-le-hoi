import { bayBia, duongNgua, KINH, MA_QUAN, QUAN_CHU_KHAO } from '../../data/kinh-thanh.ts';
import { bigHeight, field, roadGap } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';
import type { Canh } from './chung.ts';

const V = Math.PI / 2, NEN = 3, VUNG = 'kinh-thanh' as const;
/** Kỳ Đài và chùa Thiên Mụ, lệch theo tâm hoàng cung và toạ độ thật. */
const KY_DAI = { x: KINH.x + 39, z: KINH.z + 91 }, THIEN_MU = { x: 656, z: -619, y: 5.2 };

export function hue(c: Canh) {
  const { x: X, z: Z, tuong: R } = KINH;
  /** Khung toạ độ của một công trình: đặt hộp cản, trụ cản và sàn theo hệ riêng của nó. */
  const khung = (x: number, z: number, ry = 0, y = NEN) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * cs + v * sn, z - u * sn + v * cs];
    return {
      at,
      hop: (u: number, v: number, w: number, d: number, h: number, q = 0) => { const [a, b] = at(u, v); c.put('thung-rac', a, b, ry + q, { y, s: 0.001, box: [w, d, h] }); },
      cot: (u: number, v: number, r: number) => { const [a, b] = at(u, v); c.put('thung-rac', a, b, 0, { y, s: 0.001, round: r * 1000 }); },
      san: (u: number, v: number, w: number, d: number, h: number) => { const [a, b] = at(u, v); addPlatform({ x: a, z: b, w, d, ry, y: y + h }); },
      /** Bậc thềm, đi lên theo hướng `q` tính trong hệ của công trình. */
      bac: (u: number, v: number, w: number, d: number, h: number, q: number) => { const [a, b] = at(u, v); addPlatform({ x: a, z: b, w, d, ry: ry + q, y: y + 0.05, rise: h - 0.05 }); },
    };
  };
  const dai = (m: string, x0: number, z0: number, x1: number, z1: number, ry: number, L: number, box: [number, number, number]) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / L)), k = l / n / L;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; c.put(m, X + x0 + (x1 - x0) * t, Z + z0 + (z1 - z0) * t, ry, { y: NEN, keo: [k, 1, 1], box: [box[0] * k, box[1], box[2]] }); }
  };

  // ----- Hoàng thành: tường, bốn vọng lâu, cửa Hiển Nhơn, Chương Đức, Hoà Bình -----
  const G = R - 3.3, C = 6.7;
  for (const s of [-1, 1]) {
    dai('hue-tuong', s * 22.3, R, s * G, R, 0, 8, [8, 1.7, 4.3]);
    dai('hue-tuong', s * C, -R, s * G, -R, Math.PI, 8, [8, 1.7, 4.3]);
    for (const q of [-1, 1]) { dai('hue-tuong', s * R, q * C, s * R, q * G, s * V, 8, [8, 1.7, 4.3]); c.big('hue-vong-lau', X + s * R, Z + q * R, 0, 6.8, 6.8, 9, { y: NEN }); }
    c.big('hue-cua-cung', X + s * R, Z, s * V, 13.2, 3.4, 6, { y: NEN });
  }
  c.big('hue-cua-cung', X, Z - R, Math.PI, 13.2, 3.4, 6, { y: NEN });
  c.giu(X, Z, 0, 112, 112);

  // ----- Ngọ Môn: lối giữa rộng 6,6 m cho ngựa, hai lối bên và hai lối vòm gấp khúc trong cánh -----
  {
    const z = Z + 58.8, k = khung(X, z);
    c.put('hue-ngo-mon', X, z, 0, { y: NEN }); c.giu(X, z + 4, 0, 46, 19);
    for (const s of [-1, 1]) {
      k.hop(s * 4.9, 0, 3.2, 10, 9); k.hop(s * 11.4, 0, 4.2, 10, 9); k.hop(s * 14.85, 0.3, 2.7, 10.6, 9); k.hop(s * 20.55, 3.85, 3.5, 17.7, 9); k.hop(s * 17.9, 10.45, 8.8, 4.5, 9);
      k.san(s * 13.2, 6.6, 18.2, 12.4, 0.12); k.san(s * 7.9, 0, 2.8, 10.4, 0.08); k.hop(s * 10.1, 12.5, 6.8, 0.3, 1.1);
    }
  }

  // ----- Điện Thái Hoà và sân Đại Triều -----
  {
    const k = khung(X, Z - 18);
    c.put('hue-thai-hoa', X, Z - 18, 0, { y: NEN });
    k.san(0, 0, 38, 25, 1.3); k.bac(0, 13.85, 10.4, 2.7, 1.3, Math.PI);
    k.hop(0, -0.5, 36, 24, 1.2);
    for (const s of [-1, 1]) {
      k.bac(s * 19.9, 0, 3, 1.9, 1.3, -s * V); k.hop(s * 12.1, 12, 13.4, 1, 1.2);
      for (const q of [-1, 1]) k.hop(s * 18.8, q * 7, 0.3, 11, 2.1);
      k.hop(s * 12.1, 12.4, 13.4, 0.3, 2.1); k.hop(s * 16.5, -1.9, 0.4, 16.8, 6); for (let i = 0; i < 3; i++) k.hop(s * (8.05 + i * 3.45), 6.4, 3.1, 0.3, 6);
      for (const x of [2.6, 6.3, 9.8, 13.2, 16.4]) for (const v of [10.2, 6.4, 1.6, -2.6, -6.6]) k.cot(s * x, v, 0.3);
    }
    k.hop(0, -10.2, 33, 0.4, 6); k.hop(0, -12.4, 37.4, 0.3, 2.1); k.hop(0, -4.7, 5, 4.2, 3.6);
    const g = khung(X, Z - 2.9); c.put('hue-san-chau', X, Z - 2.9, 0, { y: NEN + 0.01 }); g.san(0, 4.2, 38, 8.4, 0.28); g.san(0, 16.9, 38, 17, 0.06);
    for (const s of [-1, 1]) { g.cot(s * 13.4, 4.6, 1.4); g.hop(s * 11, 22.6, 1.3, 1.9, 2); }
    c.big('binh-phong', X, Z - 36, Math.PI, 7.4, 1.1, 3.5);
  }
  // Hồ Thái Dịch, cầu Trung Đạo: hồ chỉ dài tới ±36 nên đường ngựa ở ±47 vẫn rộng.
  {
    const k = khung(X, Z + 28); c.put('hue-ho-thai-dich', X, Z + 28, 0, { y: NEN + 0.01 }); k.san(0, 0, 10.4, 9.4, 0.27);
    for (const s of [-1, 1]) { k.hop(s * 20.9, 0, 31.2, 7.4, 1); k.hop(s * 5, 0, 0.3, 7.6, 1.2); for (const z of [-4.3, 4.3]) { k.cot(s * 3.3, z, 0.3); k.cot(s * 4.7, z, 0.3); } }
  }

  // ----- Hiển Lâm Các và Cửu Đỉnh, quay mặt về phía đông -----
  {
    const k = khung(X - 33.4, Z - 12, V); c.put('hue-hien-lam-cac', X - 33.4, Z - 12, V, { y: NEN });
    k.san(0, 0, 18, 10.8, 1.05); k.hop(0, -0.6, 17.6, 9.4, 0.95); k.hop(0, -0.3, 12, 5.4, 15);
    for (const u of [-5.4, 0, 5.4]) k.bac(u, 6.15, 3.4, 1.5, 1.05, Math.PI);
    const d = khung(X - 25.3, Z - 12, V); c.put('hue-cuu-dinh', X - 25.3, Z - 12, V, { y: NEN + 0.01 });
    for (let i = 0; i < 9; i++) d.cot((i - 4) * 4.1, i === 4 ? 0.95 : -0.35, 0.98);
  }

  // ----- Kỳ Đài; lá cờ bay nằm trong `KyXa` -----
  {
    const k = khung(KY_DAI.x, KY_DAI.z); c.put('hue-ky-dai', KY_DAI.x, KY_DAI.z, 0, { y: NEN }); c.giu(KY_DAI.x, KY_DAI.z, 0, 30, 25);
    k.hop(0, 0, 28, 23, 5); k.hop(0, 0, 20, 16, 9); k.hop(0, 0, 12.5, 10, 13); k.hop(0, 0, 1.4, 1.4, 37);
  }

  // ----- Kinh thành kiểu Vauban: luỹ đất ốp gạch, pháo đài góc, ba cửa thành -----
  {
    const T = -112, N = 106, E = 112, xD = field().roads.flatMap((r) => r.line).filter((p) => Math.abs(p.z - Z - N) < 4 && Math.abs(p.x - X) < 6)[0]?.x ?? X, lech = xD - X, B: [number, number, number] = [12, 6, 5];
    dai('hue-luy', lech + 13.4, N, E, N, 0, 12, B); dai('hue-luy', -E, N, lech - 13.4, N, 0, 12, B); dai('hue-luy', -E, T, E, T, Math.PI, 12, B);
    const k = khung(xD, Z + N); c.put('hue-cua-lon', xD, Z + N, 0, { y: NEN }); c.giu(xD, Z + N, 0, 27, 9); for (const s of [-1, 1]) k.hop(s * 9.55, 0, 7.9, 8, 9);
    for (const s of [-1, 1]) {
      dai('hue-luy', s * E, 7.4, s * E, N, s * V, 12, B); dai('hue-luy', s * E, T, s * E, -7.4, s * V, 12, B);
      const g = khung(X + s * E, Z, s * V); c.put('hue-cua-thanh', X + s * E, Z, s * V, { y: NEN }); c.giu(X + s * E, Z, 0, 9, 16); for (const q of [-1, 1]) g.hop(q * 4.85, 0, 5.3, 8, 6);
      for (const [z, ry] of [[N, s * V / 2], [T, s * V * 1.5]] as const) phao(s * E, z, ry);
      phao(s * 62, N, 0); phao(s * E, 56, s * V); phao(s * E, -58, s * V); phao(s * 42, T, Math.PI);
      c.giu(X + s * E, Z + (T + N) / 2, 0, 9, N - T); c.giu(X + s * 62, Z + N, 0, 98, 9);
    }
    c.giu(X, Z + T, 0, 224, 9);
    function phao(x: number, z: number, ry: number) { c.put('hue-phao-dai', X + x, Z + z, ry, { y: NEN }); const p = khung(X + x, Z + z, ry), [a, b] = p.at(0, 4); p.hop(0, -1, 26, 7, 5); p.hop(0, 5, 17, 6, 5); p.hop(0, 9, 9, 7, 5); c.taken.add(a, b, 13); }
    // Hàng cây giữa hào và luỹ: phượng xen thông, chừa đường và công trình.
    for (let i = 0; i < 15; i++) for (const [x, z] of [[-91, -98 + i * 13.5], [91, -98 + i * 13.5], [-98 + i * 14, -93], [-98 + i * 14, 89]] as const) {
      const a = X + x + (c.rnd() - 0.5) * 4, b = Z + z + (c.rnd() - 0.5) * 4, thong = i % 3 === 1, s = (thong ? 1.1 : 1.15) + c.rnd() * 0.4;
      if (roadGap(a, b) < 5 || !c.taken.free(a, b, 2) || Math.abs(bigHeight(a, b) - NEN) > 0.4 || cam(a, b)) continue;
      c.put(thong ? 'thong' : 'phuong-nhe', a, b, c.rnd() * 6, { s, round: 0.4, plant: true }); c.taken.add(a, b, 2);
    }
    // Đường dẫn ra hai cửa bên và ra Hiển Nhơn, Chương Đức: hai hàng đèn đá.
    for (const s of [-1, 1]) for (const x of [84, 96]) for (const q of [-4, 4]) c.put('den-duong', X + s * x, Z + q, 0, { round: 0.2 });
  }

  // ----- Cầu Trường Tiền: dàn thép hai bên bốn nhịp, lòng cầu để nguyên -----
  {
    const duong = field().roads.flatMap((r) => r.line).filter((p) => Math.abs(p.x - X) < 8 && p.z > -600 && p.z < -530).sort((a, b) => a.z - b.z);
    const tai = (z: number) => { const i = Math.max(1, duong.findIndex((p) => p.z >= z)), a = duong[i - 1], b = duong[i], t = (z - a.z) / (b.z - a.z || 1); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
    for (let i = 0; i < 4; i++) {
      const z = -584.5 + i * 12.5, p = tai(z), a = tai(z - 6), b = tai(z + 6), ry = Math.atan2(b.x - a.x, 12), cs = Math.cos(ry), sn = Math.sin(ry);
      c.put('hue-truong-tien', p.x, z, ry, { y: p.y });
      for (const s of [-1, 1]) c.put('thung-rac', p.x + s * 6.6 * cs, z - s * 6.6 * sn, ry, { y: p.y, s: 0.001, box: [2, 12.5, 1.3], day: -0.8 });
      c.giu(p.x, z, ry, 18, 12.5);
    }
  }

  // ----- Chùa Thiên Mụ trên gò Hà Khê, tháp Phước Duyên nhìn xuống sông Hương -----
  {
    const { x, z, y } = THIEN_MU, k = khung(x, z, 0, y);
    c.put('hue-thien-mu', x, z, 0, { y }); c.giu(x, z, 0, 27, 36); k.san(0, -2, 23.6, 27.6, 0.28); addPlatform({ x, z: z + 14.7, w: 6, d: 5.4, ry: Math.PI, y: y - 4, rise: 4.2 });
    for (const s of [-1, 1]) k.hop(s * 3.3, 14.7, 0.6, 5.6, 0.2);
    k.cot(0, 3.6, 5);
    for (const s of [-1, 1]) { k.cot(s * 8, -3.4, 2.6); for (const u of [2.9, 6.2]) k.cot(s * u, 11, 0.55); k.hop(s * 2.3, -11, 2.2, 3, 5); k.hop(s * 5.95, -11, 1.2, 3, 5); k.hop(s * 9.1, -11, 5, 0.7, 3); k.hop(s * 9.2, 11.6, 4.8, 0.3, 1.1); k.hop(s * 11.6, 1.5, 0.3, 20, 1.1); c.spots.push({ x: x + s * 5, z: z + 8.6, region: VUNG }); }
    for (const [u, v] of [[-15, -8], [15.5, -6], [-14.5, 2], [15, 6], [-9, -17], [8, -17], [16, -16], [-13, -34], [13, -36], [-7, -47], [7, -47]] as const) if (bigHeight(x + u, z + v) > 1.5) c.put('thong', x + u, z + v, u, { s: 1.35 + ((u * 7 + v) % 3) * 0.1, round: 0.4, plant: true });
  }

  // Điện Đại Hùng sau cổng tam quan, lối gạch nối thẳng trục với tháp.
  c.big('dinh', THIEN_MU.x, THIEN_MU.z - 36, 0, 15, 9.5, 8, { y: bigHeight(THIEN_MU.x, THIEN_MU.z - 36) - 0.1 }); c.giu(THIEN_MU.x, THIEN_MU.z - 36, 0, 20, 14);

  // ----- Trong cung: nhà bát giác, trường thi, đèn, cây -----
  c.put('nha-bat-giac', X + 31, Z - 26, 0); addPlatform({ x: X + 31, z: Z - 26, w: 8.8, d: 8.8, ry: 0, y: 3.8, round: true });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.put('ban-thi', X + 24 + i * 3.4, Z + 8 - j * 3.4, 0, { box: [1.3, 0.6, 0.5] });
  for (const [x, z] of [[-18, 35.5], [18, 35.5], [-24, 12.5], [22, -4], [38, -40], [-38, 36]] as const) { c.put('den-duong', X + x, Z + z, 0, { round: 0.2 }); c.spots.push({ x: X + x + 1.6, z: Z + z, region: VUNG }); }
  for (const [x, z] of [[-34, 10], [-29, 17], [-36, 19], [34, 14], [36.5, 20], [35, -9], [36, -38], [30, -36], [-29, -37], [-36, -36], [-17, -37], [17, -37]] as const) c.put('phuong-nhe', X + x, Z + z, x, { s: 1 + Math.abs((x * 3 + z) % 5) * 0.06, round: 0.4, plant: true });
  for (const s of [-1, 1]) c.spots.push({ x: X + s * 6, z: Z + 83, region: VUNG });
  c.taken.add(QUAN_CHU_KHAO.x, QUAN_CHU_KHAO.z - 4, 10); c.taken.add(MA_QUAN.x, MA_QUAN.z, 5);
  for (const b of [...bayBia(0), ...bayBia(1)]) { const p = duongNgua(b.s, b.lech); c.taken.add(p.x, p.z, 1.6); }
}
/** Chỗ nhân vật và đồ cốt truyện ngoài cổng, không trồng cây. */
const CAM: [number, number][] = [[832, -632], [776, -628], [790, -616], [796, -622], [824, -620], [818.5, -622], [798, -628], [804, -628]];
const cam = (x: number, z: number) => CAM.some(([a, b]) => Math.hypot(a - x, b - z) < 6);
