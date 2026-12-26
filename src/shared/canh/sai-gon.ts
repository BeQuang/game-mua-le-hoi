import { SEA } from '../../data/the-gioi.ts';
import { bigHeight } from '../dia-hinh.ts';
import { addPlatform } from '../san.ts';
import type { Canh } from './chung.ts';

/** SÀI GÒN. Lưới phố X 255..455, Z -150..50, mỗi ô 50 m; lòng ô (trong vỉa hè) rộng 31 m, nền phẳng y = 1,8. */
const P = Math.PI, H = P / 2;
const UBND = [430, -25], NHA_HAT = [330, 25], LANDMARK = [280, -125], HO = [330, -75];
/** Ô phố đã dành cho địa danh, nhà dân không xây vào. */
export const oDiaDanh = (x: number, z: number) => [UBND, NHA_HAT, LANDMARK].some(([a, b]) => Math.abs(x - a) < 16 && Math.abs(z - b) < 16);
/** Nhà ống: tên và chiều cao; năm kiểu cùng cỡ 5,6 x 9 m. */
export const NHA_ONG: [string, number][] = [['sg-nha-a', 9.3], ['sg-nha-b', 12.4], ['sg-nha-c', 15.5], ['sg-nha-d', 6.2], ['sg-nha-e', 9.3]];
/** Màu vôi tường phố, trầm và hơi bạc như ngoài đời. */
export const VOI_PHO = ['#f6ebc8', '#f0d8c6', '#d6e4dd', '#f8f3e8', '#e0e6cc', '#e8dce0', '#f3e0b6', '#d2dee6', '#ece5d6', '#ecd9c0'];
/** Sơn thùng hàng, sơn kho. */
export const SON_THUNG = ['#a03c30', '#2f6288', '#c08a35', '#40755a', '#8d9496', '#7a4356'];

export function saiGon(c: Canh) {
  const { big, put, chan, giu, spots, taken } = c, dem = (x: number, z: number) => spots.push({ x, z, region: 'pho-thi' });
  const cay = (m: string, x: number, z: number, s: number) => { put(m, x, z, x + z, { s, round: 0.4, plant: true }); taken.add(x, z, 2); };

  // ----- Nhà thờ Đức Bà: thân nhà thờ lùi về bắc, tượng Đức Mẹ đứng trước sân -----
  put('sg-nha-tho-duc-ba', 280, -27); giu(280, -27, 0, 13, 28); taken.add(280, -27, 14.4);
  chan(280, -29.3, 0, 13, 23.4, 14); chan(280, -13.8, 0, 1.8, 1.8, 5);
  for (const s of [-1, 1]) for (const z of [-38, -28, -18]) cay('cay-nhe-1', 280 + s * 11, z, 0.95);

  // ----- Chợ Bến Thành, Bưu điện -----
  big('sg-cho-ben-thanh', 330, -29, 0, 32, 28, 11);
  big('sg-buu-dien', 430, -66.5, 0, 24, 11, 9);

  // ----- UBND Thành phố: nhà ở nửa bắc ô phố, quảng trường hồ sen phía nam -----
  {
    const [x, z] = UBND; put('sg-ubnd', x, z); giu(x, z, 0, 29, 29);
    chan(x, z - 8.5, 0, 30, 10.8, 12);
    for (const s of [-1, 1]) for (const q of [3.2, 11.2]) chan(x + s * 9.2, z + q, 0, 9, 5.4, 0.8);
    put('thung-rac', x, z + 7.4, 0, { s: 0.001, round: 3200 });
    for (const s of [-1, 1]) { dem(x + s * 3.8, z + 1.5); dem(x + s * 4, z + 12.5); }
  }

  // ----- Nhà hát Thành phố: thềm cao, vòm mặt tiền, hai bồn hoa -----
  {
    const [x, z] = NHA_HAT; put('sg-nha-hat', x, z); giu(x, z, 0, 29, 29);
    chan(x, z - 5.4, 0, 15.6, 18, 13);
    for (const s of [-1, 1]) { chan(x + s * 6.6, z + 7.3, 0, 0.7, 3.4, 1.6); chan(x + s * 6.15, z + 4.8, 0, 3.2, 1.7, 11); chan(x + s * 11.4, z + 11, 0, 6.4, 6, 0.8); chan(x + s * 11.8, z - 4, 0, 4.4, 17, 0.8); dem(x + s * 5, z + 11.5); }
    addPlatform({ x, z: z + 4.9, w: 12.4, d: 2.6, ry: 0, y: 3.2 }); addPlatform({ x, z: z + 7.5, w: 12.4, d: 2.8, ry: P, y: 1.85, rise: 1.35 });
  }

  // ----- Cao ốc -----
  { const [x, z] = LANDMARK; big('sg-landmark', x, z, 0, 27, 27, 118); }
  big('sg-bitexco', 380, -75, 0, 26, 26, 68);
  addPlatform({ x: 380, z: -63.5, w: 16.6, d: 16.6, ry: 0, y: bigHeight(380, -75) + 3.2 + 92 * 0.72 + 0.32, round: true });
  big('sg-thap-kinh', 380, -126, 0, 20, 20, 60);
  big('sg-van-phong', 380, -34.5, P, 23, 16, 46);
  big('sg-khach-san', 380, -15.5, 0, 25, 14, 36);
  big('sg-chung-cu', 330, -134.5, P, 26, 11, 33, { tint: '#f2e6c6' });
  big('sg-chung-cu', 330, -115.5, 0, 26, 11, 33, { tint: '#d8e4e0' });
  big('sg-benh-vien', 430, -114.5, 0, 26, 12, 14);
  big('sg-cong-an', 430, -86, P, 16, 10, 8);

  // ----- Hồ Con Rùa: bờ bát giác, hai nhánh cầu xoắn vào đài hoa giữa hồ -----
  {
    const [x, z] = HO, bo = SEA + 2.45;
    put('sg-ho-con-rua', x, z, 0, { y: SEA, round: 1.5 }); taken.add(x, z, 15);
    for (let i = 0; i < 8; i++) { const a = (i + 1) * P / 4, r = 12.05 * Math.cos(P / 8); addPlatform({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, w: 10.6, d: 3.6, ry: a, y: bo }); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) {
      const t = (i + 0.5) / 24, a = k * P + t * P * 0.95, r = 10.5 - 7.1 * t;
      addPlatform({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, w: 1.8, d: 1.7, ry: a + H, y: bo + 0.06 + 0.84 * t });
    }
    addPlatform({ x, z, w: 7.2, d: 7.2, ry: 0, y: bo + 0.9, round: true });
  }
}
