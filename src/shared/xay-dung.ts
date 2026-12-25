import { DOC } from '../data/rong.ts';
import { LAKES, PEAKS, POIS, REGIONS, RIVERS, ROAD, SEA, regionAt, type RegionId } from '../data/the-gioi.ts';
import { MC, RAO } from './me-cung.ts';
import type { Collision } from './Collision.ts';
import { bigHeight, field, inVillage, noise, roadGap, toSegment, type Road } from './dia-hinh.ts';
import { addPlatform } from './san.ts';
import { DAT } from './xay.ts';
import { GA_TL } from './tau-luon.ts';
import { NHA_NM } from './nha-ma.ts';
import { MAU_DOI_CO, SAN_CO, VAT_CAN, deCo } from './cuop-co.ts';
import { CUA } from './hang.ts';
import { COT, HC, NEM } from './hoi-cho.ts';
import { BAI, CHUONG, THU_LAC } from './tia-hut.ts';
import { CAY_GON, LO, NHA_GON, QUAY } from './gon.ts';
import { SAN_QUA } from './tranh-qua.ts';
import { BAO_TANG, BE } from '../data/bao-tang.ts';
import { BOM, CAN, CHO, GIENG, KHO_THOC, TRAI } from '../data/nong-trai.ts';
import { BAO_CAT, GOC_VIT } from '../data/vit-vang.ts';
import { SAN_XE } from './bong-xe.ts';
import { TIEM_AO } from '../data/tu-do.ts';
import { HX } from './hoi-xuan.ts';
import { CHOI_DU } from '../data/nhay-du.ts';
import { DT } from '../data/the-thao.ts';
import { KL } from '../data/khung-long.ts';
import { BOWLING, CAU_TAU, KHACH_SAN, NHA_PB, PB, QUAN_GAME, TU_GAME, tuNha } from '../data/pho-bien.ts';
import { bayBia, duongNgua, KINH, MA_QUAN, QUAN_CHU_KHAO } from '../data/kinh-thanh.ts';
import { BAY, DEM, MAI, PHIM } from '../data/phim.ts';
import { BAN_CO, KARAOKE, XE_PHO } from '../data/pho-vui.ts';
import { HAM } from '../data/phi-vu.ts';
import { CAU_GA } from '../data/duong-sat.ts';
import { duongSat, ganRay, trongGa } from './duong-sat.ts';
import { PARKED } from '../data/xe.ts';
import { QUY_HOACH } from '../data/quy-hoach.ts';
import type { Canh, DatCanh } from './canh/chung.ts';
import { DAT_CANH } from './canh/index.ts';

/** Một vật đặt trong thế giới. `box`/`round` là vật cản; `tint` tô màu tường, sơn. */
export interface Item { m: string; x: number; y: number; z: number; ry: number; s: number; /** Kéo giãn riêng từng chiều, dùng thay `s`. */ keo?: [number, number, number]; tint?: string; box?: [number, number, number]; round?: number; /** Nghiêng theo dốc. */ lean?: boolean; /** Cây cối, cho lá đung đưa. */ plant?: boolean; /** Đồ nhỏ, chỉ vẽ khi ở gần. */ small?: boolean }

const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WALLS = ['#f3dca0', '#e8b4a0', '#a9cfc9', '#f7ecd0', '#c9d9a5', '#d9b8d6', '#f2c879', '#9fc3dc', '#efe3c8', '#e9c1a0'];
const PAINT = ['#d9483b', '#2f8fd6', '#ffb02e', '#3f9f5a', '#8e5bd0', '#e6478f'];
const HALF_PI = Math.PI / 2;

/** Bản đồ chiếm chỗ, ô 4 m, để nhà và cây không chồng lên nhau. */
class Taken {
  private set = new Set<number>();
  private *cells(x: number, z: number, r: number) { for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) yield i * 4000 + j; }
  add(x: number, z: number, r: number) { for (const k of this.cells(x, z, r)) this.set.add(k); }
  free(x: number, z: number, r: number) { for (const k of this.cells(x, z, r)) if (this.set.has(k)) return false; return true; }
}

export interface Layout { items: Item[]; /** Chỗ người đi bộ hay tụ tập. */ spots: { x: number; z: number; region: RegionId }[] }

let made: Layout | undefined;
export const layout = (): Layout => (made ??= build());

function build(): Layout {
  // Tuyên Quang làm sau, dùng xúc xắc riêng để các vùng cũ giữ nguyên chỗ.
  let rnd: () => number;
  const items: Item[] = [], spots: Layout['spots'] = [], main = dice(20270206), own = dice(8152026), bien = dice(77145), taken = new Taken(), pick = <X>(a: readonly X[]) => a[Math.floor(rnd() * a.length)];
  rnd = main;
  const put = (m: string, x: number, z: number, ry = 0, o: Partial<Item> = {}) => { const it: Item = { m, x, z, y: bigHeight(x, z), ry, s: 1, ...o }; items.push(it); return it; };
  /** Công trình lớn: chiếm chỗ và chắn đường. */
  const big = (m: string, x: number, z: number, ry: number, w: number, d: number, h: number, o: Partial<Item> = {}) => { taken.add(x, z, Math.hypot(w, d) / 2 - 1); return put(m, x, z, ry, { box: [w, d, h], ...o }); };

  /** Chiếm chỗ cả hình chữ nhật, kể cả khi xoay chéo. */
  const giu = (x: number, z: number, ry: number, w: number, d: number) => { const c = Math.cos(ry), s = Math.sin(ry); for (let a = -w / 2; a <= w / 2 + 0.01; a += Math.min(4, w)) for (let b = -d / 2; b <= d / 2 + 0.01; b += Math.min(4, d)) taken.add(x + a * c + b * s, z - a * s + b * c, 1.5); };
  for (const [m, x, z] of PARKED) if (m === 'khinh-khi-cau') taken.add(x, z, 3);
  // Lô đất chờ xây và địa danh từng vùng giữ chỗ trước, nhà dân với cây cối tránh ra.
  for (const l of QUY_HOACH) giu(l.x, l.z, l.ry, l.w, l.d);
  DAT_CANH.forEach((dat: DatCanh, k: number) => { const c: Canh = { put, big, giu, taken, spots, rnd: dice(9000 + k * 77), chan: (x, z, ry, w, d, h) => put('thung-rac', x, z, ry, { s: 0.001, box: [w, d, h] }) }; dat(c); });

  // ===== PHỐ THỊ =====
  const HOMES: [string, number][] = [['pho-a', 9.3], ['pho-b', 12.4], ['pho-c', 15.5], ['pho-d', 6.2], ['pho-e', 9.3]];
  const home = (x: number, z: number, ry: number) => { const [m, h] = pick(HOMES); big(m, x, z, ry, 5.6, 9, h, { tint: pick(WALLS) }); };
  const OFF = 11;
  const rowN = (cx: number, cz: number) => { for (let i = 0; i < 6; i++) home(cx - 14 + i * 5.6, cz - OFF, Math.PI); };
  const rowS = (cx: number, cz: number) => { for (let i = 0; i < 6; i++) home(cx - 14 + i * 5.6, cz + OFF, 0); };
  const sides = (cx: number, cz: number) => { for (const z of [-2.9, 2.9]) { home(cx - OFF - 0.8, cz + z, -HALF_PI); home(cx + OFF + 0.8, cz + z, HALF_PI); } };
  for (const [cx, cz] of [[280, -125], [430, -25], [280, 25], [330, 25], [430, 25]]) { rowN(cx, cz); rowS(cx, cz); sides(cx, cz); }
  big('cao-oc-1', 380, -126, 0, 20, 20, 60);
  big('chung-cu', 330, -134.5, Math.PI, 26, 11, 33, { tint: '#f0d9a8' });
  big('chung-cu', 330, -115.5, 0, 26, 11, 33, { tint: '#bfd9d4' });
  rowN(430, -125);
  big('benh-vien', 430, -114.5, 0, 26, 12, 14);
  big('thap-sen', 380, -75, 0, 26, 26, 68);
  addPlatform({ x: 380, z: -63.5, w: 16.6, d: 16.6, ry: 0, y: bigHeight(380, -75) + 3.2 + 92 * 0.72 + 0.32, round: true });
  big('cong-an', 430, -86, Math.PI, 16, 10, 8);
  big('buu-dien', 430, -66.5, 0, 24, 11, 9);
  rowN(280, -75);
  big('cay-xang', 280, -66, 0, 1, 1, 5, { box: undefined });
  taken.add(280, -66, 10);
  big('nha-tho', 280, -27, 0, 13, 28, 14);
  big('cho-lon', 330, -29, 0, 32, 28, 11);
  big('khach-san', 380, -15.5, 0, 25, 14, 36);
  big('cao-oc-2', 380, -34.5, Math.PI, 23, 16, 46);
  big('gara', 380, 24, 0, 12.4, 0.4, 5, { tint: '#d9d2bf', box: undefined });
  taken.add(380, 25, 9);
  put('dai-phun', 380, 40, 0, { round: 4.8 }); taken.add(380, 40, 6);
  // Công viên Hồ Con Rùa.
  put('thap-rua', 330, -75, 0, { y: SEA + 0.1, round: 5 }); taken.add(330, -75, 15);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; if (k % 7 !== 3) { put(k % 3 ? 'cay-nhe-1' : 'phuong-nhe', 330 + Math.sin(a) * 19 * 0.86, -75 + Math.cos(a) * 19 * 0.86, a, { s: 1 + rnd() * 0.3, round: 0.4, plant: true }); } }
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 6.283; put('ghe-da', 330 + Math.sin(a) * 14.2, -75 + Math.cos(a) * 14.2, a + Math.PI, { small: true }); spots.push({ x: 330 + Math.sin(a) * 15.4, z: -75 + Math.cos(a) * 15.4, region: 'pho-thi' }); }
  // Dãy nhà vòng ngoài lưới phố.
  for (let t = 0; t < 34; t++) {
    const u = 260 + t * 5.8, v = -145 + t * 5.8;
    for (const [x, z, ry] of [[u, -164, 0], [u, 64, Math.PI], [241, v, HALF_PI], [469, v, -HALF_PI]] as const) if (x < 452 && z < 66 && (z < 46 || z === 64) && roadGap(x, z) > 3.4 && taken.free(x, z, 3) && bigHeight(x, z) > 1.2) home(x, z, ry);
  }

  // ===== PHỐ CỔ =====
  const old = (x: number, z: number, ry: number, wide = false) => { const m = wide ? 'co-c' : pick(['co-a', 'co-b', 'co-b']); big(m, x, z, ry, wide ? 9 : 7, 9, m === 'co-a' ? 5 : 8, { tint: pick(['#f0c04a', '#eab33c', '#f4cf6a', '#e8a944']) }); };
  for (const cx of [252.5, 287.5]) for (const cz of [272.5, 307.5]) for (const x of [-7.2, 0, 7.2]) { old(cx + x, cz - 5.9, Math.PI); old(cx + x, cz + 5.9, 0); }
  for (let t = 0; t < 10; t++) {
    const u = 238 + t * 7.3, v = 258 + t * 7.3;
    for (const [x, z, ry] of [[u, 243.6, 0], [u, 336.4, Math.PI], [316.4, v, -HALF_PI], [223.6, v, HALF_PI]] as const) if (roadGap(x, z) > 1.9 && taken.free(x, z, 3.4) && bigHeight(x, z) > 1 && !(x === 223.6 && Math.abs(z - 290) < 9) && !(z === 243.6 && Math.abs(x - 270) < 8)) old(x, z, ry);
  }
  put('chua-cau', 211, 290, 0, { y: 1.35 }); taken.add(211, 290, 9);
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; addPlatform({ x: 202 + t * 18, z: 290, w: 2.02, d: 4.7, ry: 0, y: 1.65 + 1.1 * Math.sin(Math.PI * t) }); }
  for (const x of [235, 270, 305]) for (let z = 258; z < 324; z += 9.5) if (Math.abs(z - 290) > 4) put('day-den-long', x, z, 0, { s: 0.96 });
  for (const z of [255, 290, 325]) for (let x = 239; x < 304; x += 9.5) if (Math.abs(x - 270) > 4) put('day-den-long', x, z, HALF_PI, { s: 0.96 });
  big('hoi-quan', 270, 351, Math.PI, 16, 11, 9);

  // ===== BẢN MÂY =====
  big('nha-san', -2, -298, 0, 8, 6, 7);
  put('ga-cap', 38, -301, 0); taken.add(38, -301, 8);
  put('ga-cap', -38, -490, Math.PI); taken.add(-38, -490, 8);
  addPlatform({ x: 38, z: -301, w: 13, d: 10, ry: 0, y: bigHeight(38, -301) + 0.8 }); addPlatform({ x: -38, z: -490, w: 13, d: 10, ry: 0, y: bigHeight(-38, -490) + 0.8 });
  put('cot-co', -62, -500, 0, { round: 3.2 }); taken.add(-62, -500, 7);
  for (const [r, y] of [[11.4, 1], [9.4, 2], [7.4, 3]]) addPlatform({ x: -62, z: -500, w: r, d: r, ry: 0, y: bigHeight(-62, -500) + y, round: true });
  big('chua', -118, -446, 0, 14, 8, 11); addPlatform({ x: -118, z: -446, w: 18, d: 13, ry: 0, y: bigHeight(-118, -446) + 1 });
  put('thap-chua', -139, -452, 0, { round: 4.4 }); taken.add(-139, -452, 5);
  put('tuong-phat', -139, -436, 0.6, { round: 5.4 }); taken.add(-139, -436, 6);

  // ===== RỪNG THÁP CỔ =====
  big('thap-cham-1', -245, -274, 0, 8.4, 8.4, 19); big('thap-cham-2', -227, -266, 0, 5.6, 5.6, 12); big('thap-cham-2', -263, -264, 0, 5.6, 5.6, 12); big('thap-cham-2', -236, -289, 0, 5.6, 5.6, 12);
  for (const [x, z, ry] of [[-215, -280, 0.3], [-272, -282, 1.4], [-256, -292, 0], [-262, -248, 2], [-216, -252, 0.8]]) big('tuong-do', x, z, ry, 8, 1, 2.4);
  for (const z of [-256, -262.5]) for (const s of [-1, 1]) put('tuong-da', -245 + s * 4.2, z, s * -HALF_PI, { round: 1.3 });
  put('cua-hang', -307, -300, 0.7, { s: 1.3 }); taken.add(-307, -300, 6);

  // ===== MIỀN TÂY =====
  big('lo-gach', -430, -22, 0.4, 7, 7, 8); big('lo-gach', -441, -36, 1, 7, 7, 8); big('lo-gach', -424, -40, 2, 7, 7, 8);
  for (const r of RIVERS.slice(0, 4)) for (let i = 1; i < r.points.length; i++) {
    const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
    for (let d = 6; d < l; d += 7.5) for (const s of [-1, 1]) {
      const at = (o: number): [number, number] => [ax + tx * d - tz * s * o, az + tz * d + tx * s * o], face = Math.atan2(tz * s, -tx * s), [hx, hz] = at(r.w / 2 + 7.5), [px, pz] = at(r.w / 2 + 2.2);
      if (rnd() < 0.3 && taken.free(hx, hz, 5) && roadGap(hx, hz) > 5 && bigHeight(hx, hz) > 0.5 && bigHeight(hx, hz) < 6) { big('nha-la', hx, hz, face, 7, 4.6, 4, { y: Math.max(0.3, bigHeight(hx, hz) - 0.1) }); addPlatform({ x: hx + Math.sin(face) * 1, z: hz + Math.cos(face) * 1, w: 8.4, d: 7.4, ry: face, y: Math.max(0.3, bigHeight(hx, hz) - 0.1) + 0.78 }); }
      else if (rnd() < 0.75 && roadGap(px, pz) > 2 && taken.free(px, pz, 0.5)) put('cay-ban', px, pz, rnd() * 6, { s: 0.8 + rnd() * 0.7, plant: true, y: Math.max(-1, bigHeight(px, pz)) });
    }
  }
  const khi = (x: number, z: number, ry: number, L: number) => { put('cau-khi', x, z, ry, { y: 0.2, s: L / 14 }); for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10 - 0.5; addPlatform({ x: x + Math.cos(ry) * u * L, z: z - Math.sin(ry) * u * L, w: L / 10 + 0.1, d: 1, ry, y: 0.2 + (1.4 + 0.9 * Math.cos(u * 3)) * (L / 14) + 0.12 }); } };
  khi(-264, -40, 0.15, 19); khi(-240, 1, HALF_PI - 0.2, 21);

  // ===== BIỂN, VỊNH, ĐẢO =====
  put('hai-dang', -388, 278, 2.4, { round: 4.4 }); taken.add(-388, 278, 6);
  for (let i = 0, tries = 0; i < 34 && tries < 3000; tries++) {
    const x = -300 + (rnd() - 0.3) * 190, z = 250 + (rnd() - 0.45) * 190, y = bigHeight(x, z);
    if (y < 0 || y > 0.75 || !taken.free(x, z, 2.5) || roadGap(x, z) < 5) continue;
    if (i % 8 === 5) big('choi-bien', x, z, rnd() * 6, 3.8, 3, 3); else { put('o-bien', x, z, rnd() * 6, { tint: pick(PAINT), small: true }); taken.add(x, z, 2); }
    spots.push({ x: x + 2.6, z, region: 'bien' });
    i++;
  }
  for (let i = 0, tries = 0; i < 40 && tries < 4000; tries++) {
    const a = rnd() * 6.283, r = 40 + Math.sqrt(rnd()) * 220, x = Math.sin(a) * r * 1.15, z = 375 + Math.cos(a) * r * 0.8, k = 1 + (i % 3), s = 0.35 + rnd() * 0.75, w = 16 * s, moonland = z > 540 && x > 30 && x < 330, deep = (a: number, b: number, h: number) => moonland || bigHeight(a, b) <= h;
    if (z < 200 || z > 600 || !deep(x, z, -4) || !taken.free(x, z, w + 9) || Math.hypot(x, z - 14) < 150 || !deep(x - 34, z, -3) || !deep(x + 34, z, -3) || !deep(x, z - 34, -3) || !deep(x, z + 34, -3)) continue;
    const ry = rnd() * 6;
    if (!moonland) put(`nui-${k}`, x, z, ry, { y: SEA - 1.2, s, round: 9.5 * s }); taken.add(x, z, w); i++;
  }
  for (const [x, z] of [[62, 330], [74, 342], [60, 348], [-52, 352], [-66, 344]]) { put('nha-noi', x, z, rnd() * 6, { y: SEA, round: 4.6 }); taken.add(x, z, 8); }
  put('ruong-bau', 4, 326, 0.4);
  // Khu vui chơi Sóng Xanh: vòng quay và đu quay phần động nằm trong `KhuVui`.
  big('vong-quay-chan', -319, 310, HALF_PI, 12, 4.4, 0.36, { box: [14, 0.36, 6.4] }); addPlatform({ x: -319, z: 310, w: 16, d: 7, ry: HALF_PI, y: bigHeight(-319, 310) + 0.36 });
  taken.add(-319, 310, 10); taken.add(-303, 315, 8); taken.add(-306, 298, 7);
  put('cong-vui', -294, 305, HALF_PI); taken.add(-294, 305, 7);
  for (const s of [-1, 1]) put('cong-vui', -294, 305, HALF_PI, { m: 'den-pho', z: 305 + s * 7.6, s: 1, round: 0.3 });
  for (const [x, z, ry] of [[-300, 302, 0.4], [-311, 319, 2.2], [-298, 309, 1.2]] as const) { put('xe-banh-mi', x, z, ry, { box: [1.8, 2, 1.1], small: true }); taken.add(x, z, 2); }
  spots.push({ x: -302, z: 305, region: 'bien' }, { x: -309, z: 309, region: 'bien' }, { x: -307, z: 302, region: 'bien' });
  // Sân khấu nhạc trẻ trên bãi cỏ phía sau khu vui chơi, sân bóng phía nam Sài Gòn.
  big('san-khau', -323, 281, 0, 10, 6, 0.6, { box: undefined }); taken.add(-323, 284, 11); addPlatform({ x: -323, z: 281, w: 10, d: 6, ry: 0, y: bigHeight(-323, 281) + 0.62 });
  for (let k = 0; k < 5; k++) spots.push({ x: -328 + k * 2.5, z: 290, region: 'bien' });
  for (let x = 262; x <= 314; x += 8) for (let z = 92; z <= 132; z += 8) taken.add(x, z, 5);
  for (const s of [-1, 1]) { put('cau-mon', 288 + s * 22, 112, -s * HALF_PI); big('khan-dai', 288 + s * 8.5, 93.6, 0, 14, 4.6, 5.6); for (const z of [95, 129]) put('den-san', 288 + s * 23, z, z < 112 ? 0 : Math.PI, { round: 0.25 }); }
  // Dốc nhảy xe.
  for (const [x, z, ry] of DOC) { put('doc-nhay', x, z, ry); taken.add(x, z, 6); for (const k of [12, 19, 26, 33, 40]) for (const e of [k, -k]) taken.add(x + Math.sin(ry) * e, z + Math.cos(ry) * e, 3.5); addPlatform({ x, z, w: 4.4, d: 9, ry, y: bigHeight(x, z), rise: 2.3 }); }
  big('rap-xiec', 30, 491, Math.PI * 0.75, 12, 12, 9, { box: undefined, round: 9.1 }); taken.add(30, 491, 12);

  // ===== ĐỒI CHÈ, SÂN BAY =====
  put('coi-xay', 262, -326, -0.6, { round: 2.6 }); taken.add(262, -326, 5); put('coi-xay', 172, -338, 0.4, { round: 2.6 }); taken.add(172, -338, 5);
  for (let z = -365; z < -245; z += 2.5) for (let x = 150; x < 292; x += 6.05) {
    const w = Math.floor(z / 2.5) % 9;
    if (w === 0 || Math.hypot((x - 218) / 1.1, z + 306) > 58 || roadGap(x, z) < 3 || !taken.free(x, z, 1.5) || noise(x * 0.03, z * 0.03) > 0.72) continue;
    put('luong-che', x, z, 0, { lean: true, plant: false });
  }
  big('nha-ga', 426, -240, 0, 34, 12, 8.5); put('dai-khong-luu', 470, -240, 0, { round: 2.4 }); taken.add(470, -240, 4);
  for (const x of [372, 392]) { put('nha-chua-may-bay', x, -245, Math.PI, { tint: '#c9d2d8' }); taken.add(x, -245, 10); }

  // ===== NHÀ DỌC ĐƯỜNG =====
  const LINED: Record<string, { every: number; chance: number; kinds: [string, number, number, number][] }> = {
    'cauD-p03': { every: 7, chance: 0.6, kinds: [['pho-d', 5.6, 9, 6], ['pho-a', 5.6, 9, 9], ['pho-e', 5.6, 9, 9]] }, 'p24-noiCo': { every: 7, chance: 0.65, kinds: [['pho-d', 5.6, 9, 6], ['pho-e', 5.6, 9, 9], ['pho-a', 5.6, 9, 9]] },
    'p04-coT': { every: 9, chance: 0.6, kinds: [['pho-d', 5.6, 9, 6], ['co-b', 7, 9, 8]] }, 'noiCo-coB': { every: 9, chance: 0.55, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5], ['pho-d', 5.6, 9, 6]] }, 'coT-c00': { every: 9, chance: 0.8, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5]] },
    'coB-c10': { every: 9, chance: 0.7, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5]] }, 'bienD-noiCo': { every: 14, chance: 0.4, kinds: [['pho-d', 5.6, 9, 6], ['choi-bien', 4, 3, 3]] },
    'che3-ban': { every: 13, chance: 0.6, kinds: [['nha-trinh-tuong', 8.8, 6.6, 6], ['nha-san-nhe', 8, 6, 7]] }, 'ban-ban2': { every: 11, chance: 0.9, kinds: [['nha-trinh-tuong', 8.8, 6.6, 6], ['nha-san-nhe', 8, 6, 7]] }, 'ban2-rung1': { every: 14, chance: 0.5, kinds: [['nha-san-nhe', 8, 6, 7]] }, 'ban-deo1': { every: 12, chance: 0.8, kinds: [['nha-trinh-tuong', 8.8, 6.6, 6], ['nha-san-nhe', 8, 6, 7]] }, 'deo1-deo2': { every: 16, chance: 0.6, kinds: [['nha-trinh-tuong', 8.8, 6.6, 6]] },
    'cauT-tay0': { every: 11, chance: 0.75, kinds: [['nha-la', 7, 4.6, 5], ['pho-d', 5.6, 9, 6], ['nha-trinh-tuong', 8.8, 6.6, 6]] }, 'tayNoi-tay0': { every: 12, chance: 0.6, kinds: [['nha-la', 7, 4.6, 5]] }, 'tay0-noi': { every: 11, chance: 0.7, kinds: [['pho-d', 5.6, 9, 6], ['nha-la', 7, 4.6, 5]] }, 'tay2-tayNoi': { every: 15, chance: 0.5, kinds: [['nha-la', 7, 4.6, 5]] }, 'tayQ-tayX': { every: 14, chance: 0.5, kinds: [['nha-la', 7, 4.6, 5]] }, 'tayX-tayB': { every: 15, chance: 0.45, kinds: [['nha-la', 7, 4.6, 5]] },
    'noi-bien': { every: 10, chance: 0.7, kinds: [['pho-d', 5.6, 9, 6], ['choi-bien', 4, 3, 3], ['pho-a', 5.6, 9, 9]] }, 'bien-bienN': { every: 8, chance: 0.75, kinds: [['pho-d', 5.6, 9, 6], ['pho-a', 5.6, 9, 9], ['pho-e', 5.6, 9, 9]] },
    'trang1-trang2': { every: 10, chance: 0.6, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5]] }, 'trang6-trang1': { every: 10, chance: 0.6, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5]] }, 'trang2-trang3': { every: 10, chance: 0.6, kinds: [['co-a', 7, 9, 5], ['co-b', 7, 9, 8]] }, 'trang4-trang5': { every: 13, chance: 0.55, kinds: [['co-a', 7, 9, 5], ['nha-la', 7, 4.6, 5]] }, 'trang5-trang6': { every: 12, chance: 0.5, kinds: [['co-a', 7, 9, 5], ['nha-la', 7, 4.6, 5]] },
    'cang1-cang2': { every: 90, chance: 0, kinds: [['pho-d', 5.6, 9, 6]] }, 'cn1-cn2': { every: 22, chance: 0.4, kinds: [['nha-san-nhe', 8, 6, 7], ['nha-trinh-tuong', 8.8, 6.6, 6]] }, 'cat1-cat2': { every: 13, chance: 0.5, kinds: [['choi-bien', 4, 3, 3], ['pho-d', 5.6, 9, 6]] }, 'coB-cauN': { every: 10, chance: 0.6, kinds: [['co-b', 7, 9, 8], ['co-a', 7, 9, 5]] }, 'che3-tuyetC': { every: 24, chance: 0.35, kinds: [['nha-san-nhe', 8, 6, 7], ['nha-trinh-tuong', 8.8, 6.6, 6]] },
    'bay-bayT': { every: 40, chance: 0, kinds: [['pho-d', 5.6, 9, 6]] },
  };
  const walk = (r: Road, gap: number, each: (x: number, z: number, y: number, tx: number, tz: number, bridge: boolean, i: number) => void) => { let run = gap / 2, n = 0; for (let i = 1; i < r.line.length; i++) { const a = r.line[i - 1], b = r.line[i], l = Math.hypot(b.x - a.x, b.z - a.z); while (run < l) { const t = run / l; each(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.y + (b.y - a.y) * t, a.tx, a.tz, a.bridge || b.bridge, n++); run += gap; } run -= l; } };
  const moon = (r: Road) => (rnd = /^(bd|kl|tt)/.test(r.a) || /^(bd|kl|tt)/.test(r.b) ? bien : /^(trang|den\d|vt|pt)/.test(r.a) || r.b === 'vt1' || r.b === 'pt1' || r.b.startsWith('trang') ? own : main);
  for (const r of field().roads) {
    moon(r);
    const spec = LINED[`${r.a}-${r.b}`];
    if (!spec) continue;
    walk(r, spec.every, (x, z, y, tx, tz, bridge) => {
      for (const s of [-1, 1]) {
        if (bridge || rnd() > spec.chance) continue;
        const [m, w, d, h] = pick(spec.kinds), o = r.w / 2 + ROAD[r.kind].walk + d / 2 + 3, hx = x - tz * s * o, hz = z + tx * s * o, face = Math.atan2(tz * s, -tx * s), g = bigHeight(hx, hz);
        if (g < 0.9 || Math.abs(g - y) > 1.5 || !taken.free(hx, hz, Math.max(w, d) / 2 + 0.4) || roadGap(hx, hz) < d / 2 - 0.6) continue;
        const low = Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => bigHeight(hx + p * 3, hz + q * 3)));
        if (g - low > 1.6) continue;
        big(m, hx, hz, face, w, d, h, { y: Math.min(g, low + 0.35), tint: pick(WALLS) });
      }
    });
  }

  // ===== ĐỒ NGOÀI ĐƯỜNG =====
  for (const r of field().roads) {
    moon(r);
    const spec = ROAD[r.kind], city = r.kind === 'pho' || r.kind === 'dai-lo', side = r.w / 2 + 0.8;
    if (r.kind === 'dat') continue;
    walk(r, city ? 25 : r.kind === 'gach' ? 17 : 34, (x, z, y, tx, tz, _b, i) => {
      if (inVillage(x, z)) return;
      const s = i % 2 ? 1 : -1, px = x - tz * s * side, pz = z + tx * s * side, face = Math.atan2(tz * s, -tx * s);
      if (r.kind === 'gach') put('den-duong', px, pz, face, { y, round: 0.15 }); else put('den-pho', px, pz, face, { y, round: 0.2 });
    });
    if (spec.walk) walk(r, 8.5, (x, z, y, tx, tz, bridge, i) => {
      const s = rnd() < 0.5 ? 1 : -1, o = r.w / 2 + 2.3, px = x - tz * s * o, pz = z + tx * s * o, face = Math.atan2(tz * s, -tx * s) + Math.PI, k = rnd();
      if (bridge || i === 0 || r.length - i * 8.5 < 14) return;
      const region = regionAt(px, pz)?.id ?? 'pho-thi';
      if (k < 0.16) put('ban-ghe-nhua', px, pz, rnd() * 6, { y, small: true, round: 0.5 });
      else if (k < 0.27) put('quay-via-he', px, pz, face + Math.PI, { y, tint: pick(PAINT), small: true, round: 0.9 });
      else if (k < 0.34) put('thung-rac', px, pz, face, { y, small: true, round: 0.35 });
      else if (k < 0.44 && city) put('cot-dien', px, pz, face, { y, round: 0.25 });
      else if (k < 0.72 && city) put(k < 0.6 ? 'cay-nhe-2' : 'phuong-nhe', px, pz, rnd() * 6, { y, s: 0.85 + rnd() * 0.3, round: 0.3, plant: true });
      if (k < 0.27 || k > 0.9) spots.push({ x: px, z: pz, region });
    });
  }
  rnd = main;
  for (const [x, z] of [[355, -50], [305, -50], [405, -50], [355, -100], [355, 0]]) for (const [a, b, ry] of [[7.6, 7.6, 0], [-7.6, -7.6, Math.PI], [7.6, -7.6, HALF_PI], [-7.6, 7.6, -HALF_PI]]) put('den-giao-thong', x + a, z + b, ry, { round: 0.2 });
  for (const p of POIS) if (p.bus && p.id !== 'dinh') { put('tram-buyt', p.bus[0], p.bus[1], p.id === 'thap-sen' ? -HALF_PI : ['cho-lon', 'pho-co', 'san-bay'].includes(p.id) ? Math.PI * +(p.id === 'pho-co') : 0, { box: [4.6, 0.3, 2.6] }); taken.add(p.bus[0], p.bus[1], 3); }

  // ===== CẢNG RỒNG =====
  for (let i = 0; i < 6; i++) { put('ben-cang', 590 + i * 20, 80, 0, { y: 2.2 }); addPlatform({ x: 590 + i * 20, z: 80, w: 20.2, d: 16, ry: 0, y: 2.2 }); }
  for (const [x, c] of [[606, '#e02a22'], [642, '#ffb02e'], [676, '#2f7fd6']] as const) { put('can-cau-cang', x, 79, 0, { y: 2.2, tint: c }); for (const a of [-6, 6]) for (const b of [-5, 5]) big('can-cau-cang', x + a, 79 + b, 0, 1.4, 2.2, 6, { m: 'thung-rac', y: 2.2, s: 0.01 }); }
  big('tau-hang', 640, 97.5, HALF_PI, 11.6, 60, 9, { y: SEA, tint: '#2f5f9f' }); big('tau-hang', 556, 118, 0.5, 11.6, 60, 9, { y: SEA, tint: '#2f8f6a' });
  for (const [x, z, ry] of [[585, 8, 0], [612, 8, 0], [585, -26, Math.PI], [612, -26, Math.PI]] as const) big('nha-kho', x, z, ry, 20, 12, 8, { tint: pick(WALLS) });
  for (let r = 0; r < 4; r++) for (let q = 0; q < 8; q++) { const x = 640 + q * 6.8 + Math.floor(q / 4) * 5, z = 16 - r * 8.5 - (r > 1 ? 9 : 0); if (rnd() < 0.12) continue; const n = 1 + Math.floor(rnd() * 3); for (let h = 0; h < n; h++) { const it = put('container', x, z, 0, { y: bigHeight(x, z) + h * 2.6, tint: pick(PAINT) }); if (!h) it.box = [6, 2.4, n * 2.6]; } taken.add(x, z, 3.4); addPlatform({ x, z, w: 6, d: 2.4, ry: 0, y: bigHeight(x, z) + n * 2.6 }); }
  for (const [x, z] of [[582, -62], [597, -62], [612, -62]]) { put('bon-dau', x, z, 0, { round: 5.1 }); taken.add(x, z, 6); }
  big('ong-khoi', 660, -66, 0, 6, 8, 12); big('ong-khoi', 676, -66, 0, 6, 8, 12); big('nha-kho', 640, -66, 0, 20, 12, 8, { tint: '#d9d2bf' });
  for (let k = 0; k < 6; k++) spots.push({ x: 590 + k * 18, z: 64 + (k % 2) * 3, region: 'cang' });

  // ===== ĐỒI CÁT BAY =====
  big('lau-dai-cat', -482, 347, HALF_PI, 1, 1, 1, { box: undefined }); taken.add(-482, 347, 9); for (const a of [-4, 4]) for (const b of [-4, 4]) put('lau-dai-cat', -482 + a, 347 + b, 0, { m: 'thung-rac', s: 0.01, round: 160 }); put('lau-dai-cat', -482, 347, 0, { m: 'thung-rac', s: 0.01, round: 215 });
  for (let i = 0; i < 9; i++) { const x = -775 + i * 24, z = 262 + Math.sin(i * 1.3) * 10; if (bigHeight(x, z) > 0.8 && roadGap(x, z) > 6) { put('tua-bin', x, z, 0.4, { round: 1.2 }); taken.add(x, z, 5); } }
  for (let i = 0; i < 4; i++) { const x = -765 + i * 4, z = 300 + i * 60; if (bigHeight(x, z) > 0.8 && roadGap(x, z) > 6) { put('tua-bin', x, z, 0.4, { round: 1.2 }); taken.add(x, z, 5); } }
  for (let z = 350; z < 400; z += 4) for (let x = -470; x < -425; x += 4) if (roadGap(x, z) > 2.5 && bigHeight(x, z) > 1 && taken.free(x, z, 1.5)) { put('thanh-long', x, z, rnd() * 6, { plant: true, s: 0.95 + rnd() * 0.25, round: 0.3 }); taken.add(x, z, 1); }
  for (const [x, z, c] of [[-600, 452, '#d9483b'], [-606, 436, '#2f8fd6'], [-642, 440, '#ffb02e'], [-540, 318, '#3f9f5a'], [-528, 316, '#8e5bd0']] as const) { put('leu-cat', x, z, rnd() * 6, { tint: c }); taken.add(x, z, 4); spots.push({ x: x + 3, z, region: 'doi-cat' }); }
  for (let k = 0; k < 16; k++) { const a = k * 0.4, r = 17.5 + rnd() * 5, x = -622 + Math.sin(a) * r, z = 452 + Math.cos(a) * r; if (taken.free(x, z, 1)) put('dua-nhe', x, z, rnd() * 6, { plant: true, s: 0.9 + rnd() * 0.5, round: 0.35 }); }
  for (let k = 0; k < 90; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 165, x = -600 + Math.sin(a) * r, z = 425 + Math.cos(a) * r; if (bigHeight(x, z) > 1 && roadGap(x, z) > 3 && taken.free(x, z, 1.2)) { put('xuong-rong', x, z, rnd() * 6, { plant: true, s: 0.7 + rnd() * 0.8, round: 0.35 }); taken.add(x, z, 1); } }

  // ===== CAO NGUYÊN CỒNG CHIÊNG =====
  for (const [x, z, ry] of [[-600, -150, 0], [-625, -150, 0], [-650, -150, 0], [-612, -178, 0], [-638, -178, 0]] as const) { big('nha-dai', x, z, ry, 17, 4.4, 6.5, { tint: '#ffffff' }); }
  big('nha-rong', -588, -168, HALF_PI, 10.6, 7, 14);
  put('gian-chieng', -612, -164, 0, { box: [5.4, 0.4, 2.6] }); taken.add(-612, -164, 4);
  for (let k = 0; k < 8; k++) put('tuong-go', -630 + k * 5, -190.5, Math.PI, { small: true, round: 0.35 });
  for (let k = 0; k < 6; k++) spots.push({ x: -618 + k * 2.6, z: -167 + (k % 2) * 2, region: 'cao-nguyen' });
  for (let z = -395; z < -205; z += 3.2) for (let x = -735; x < -520; x += 6.3) {
    const w = Math.floor(z / 3.2) % 7;
    if (w === 0 || roadGap(x, z) < 3 || !taken.free(x, z, 1.6) || bigHeight(x, z) < 2 || noise(x * 0.02 + 9, z * 0.02) > 0.56 || Math.hypot(x + 655, z + 300) < 46) continue;
    put('ca-phe', x, z, 0, { lean: true, plant: false }); taken.add(x, z, 1);
  }

  // ===== ĐỈNH TUYẾT =====
  put('cay-noel', 112, -640, 0, { round: 3.6 }); taken.add(112, -640, 6);
  for (const [x, z, ry] of [[94, -652, 0.5], [112, -660, 0], [131, -652, -0.5], [138, -634, -HALF_PI], [86, -634, HALF_PI], [96, -620, Math.PI], [130, -622, Math.PI + 0.3]] as const) big('nha-go-tuyet', x, z, ry, 8.4, 6.4, 6.5);
  for (const [x, z] of [[104, -632], [120, -633], [118, -649], [103, -648], [54, -812]]) { put('nguoi-tuyet', x, z, rnd() * 6, { small: true, round: 0.6 }); taken.add(x, z, 1.5); }
  for (let k = 0; k < 8; k++) { const a = k * 0.785; spots.push({ x: 112 + Math.sin(a) * 7, z: -640 + Math.cos(a) * 7, region: 'dinh-tuyet' }); }
  put('nha-go-tuyet', 48, -814, HALF_PI, { box: [8.4, 6.4, 6.5] }); taken.add(48, -814, 7);

  // ===== ĐẢO NGỌC =====
  put('cong-chao', 539, 425, Math.atan2(48, 72)); taken.add(539, 425, 8);
  for (const s of [-1, 1]) { const a = Math.atan2(48, 72); put('cong-chao', 539 + Math.cos(a) * 6.5 * s, 425 - Math.sin(a) * 6.5 * s, 0, { m: 'thung-rac', s: 0.01, round: 130 }); }
  const villa = (x: number, z: number, ry: number) => { big('biet-thu', x, z, ry, 14, 8.4, 7.4, { tint: pick(['#f7f1e4', '#e9dcc6', '#d9e6e8', '#f3e0d2']) }); const px = x + Math.sin(ry) * 9.5 - Math.cos(ry) * 1, pz = z + Math.cos(ry) * 9.5 + Math.sin(ry) * 1; put('be-boi', px, pz, ry); taken.add(px, pz, 6); for (const s of [-4, 4]) put('ghe-tam-nang', px + Math.cos(ry) * s, pz - Math.sin(ry) * s, ry, { tint: pick(PAINT), small: true, x: px + Math.sin(ry) * 4.6 + Math.cos(ry) * s, z: pz + Math.cos(ry) * 4.6 - Math.sin(ry) * s }); };
  for (const [x, z, ry] of [[572, 452, 0], [600, 446, 0], [628, 440, 0], [656, 446, 0], [580, 580, Math.PI], [610, 578, Math.PI], [640, 578, Math.PI], [672, 574, Math.PI], [560, 505, HALF_PI], [692, 515, -HALF_PI]] as const) villa(x, z, ry);
  big('khach-san', 626, 536, 0, 25, 14, 36); big('khach-san', 664, 536, 0, 25, 14, 36, { tint: '#f7f1e4' });
  for (let i = 0, k = 0; k < 60 && i < 10; k++) { const a = 2.2 + k * 0.105, dx = Math.sin(a), dz = Math.cos(a); let r = 60; while (r < 230 && bigHeight(625 + dx * r, 520 + dz * r) > -1.4) r += 2; const x = 625 + dx * (r + 5), z = 520 + dz * (r + 5); if (r >= 228 || !taken.free(x, z, 7) || bigHeight(x, z) < -4 || Math.hypot(x - 540, z - 425) < 40) continue; put('nha-lang-nuoc', x, z, a, { y: SEA + 0.2, round: 4 }); taken.add(x, z, 8); addPlatform({ x, z, w: 7.2, d: 7.4, ry: a, y: SEA + 1.8 }); i++; }
  for (let i = 0, t = 0; i < 26 && t < 2500; t++) { const a = rnd() * 6.28, r = 60 + rnd() * 120, x = 625 + Math.sin(a) * r, z = 505 + Math.cos(a) * r, y = bigHeight(x, z); if (y < 0.1 || y > 1.2 || !taken.free(x, z, 2.5) || roadGap(x, z) < 4) continue; put('ghe-tam-nang', x, z, a, { tint: pick(PAINT), small: true }); taken.add(x, z, 2.5); spots.push({ x: x + 2.6, z, region: 'dao-ngoc' }); i++; }
  for (const [x, z, ry] of [[486, 505, 0.4], [478, 540, 0.1], [760, 470, 2]] as const) if (bigHeight(x, z) < -2) { put('du-thuyen', x, z, ry, { y: SEA, round: 4 }); taken.add(x, z, 9); }
  // ===== ĐẢO TRĂNG RẰM =====
  put('cung-trang', 138, 682, 0, { y: SEA + 0.1, round: 5.6 }); taken.add(138, 682, 21);
  put('cay-da-cuoi', 112, 726, 0, { round: 2.7 }); taken.add(112, 726, 10);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = 180 + i * 7.6, z = 652 + s * 7; big('sap-den', x, z, s > 0 ? Math.PI : 0, 4.4, 2.6, 3); if (i < 6) { put('den-sao', x + 3.8, z - s * 1.4, HALF_PI, { round: 0.2 }); spots.push({ x: x + 3.8, z: 652 + s * 2.6, region: 'dao-trang' }); } }
  for (let i = 0; i < 6; i++) put('day-den-long', 183.8 + i * 7.6, 652, HALF_PI, { s: 1.1 });
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, x = 138 + Math.sin(a) * 22.5, z = 682 + Math.cos(a) * 22.5; put('den-sao', x, z, a, { round: 0.2 }); if (i % 2) { put('ghe-da', x + Math.cos(a) * 5, z - Math.sin(a) * 5, a + Math.PI, { small: true }); spots.push({ x: x + Math.cos(a) * 5 + Math.sin(a) * 1.4, z: z - Math.sin(a) * 5 + Math.cos(a) * 1.4, region: 'dao-trang' }); } }
  for (let x = 178; x < 232; x += 5) taken.add(x, 652, 4);
  for (const [x, z] of [[172, 672], [200, 694], [180, 678], [164, 678], [172, 684], [200, 747], [192, 747], [208, 747]]) taken.add(x, z, 6);
  put('den-ca', 165, 640, 0.9, { box: [4, 4, 5] }); taken.add(165, 640, 6); put('den-ca', 152, 716, 2.4, { box: [4, 4, 5] }); taken.add(152, 716, 6);
  put('den-keo-quan', 170, 664, 0, { m: 'thung-rac', s: 0.01, round: 220 }); taken.add(170, 664, 5);
  for (const [x, z, ry] of [[132, 716, 0.3], [131, 733, -0.4], [118, 746, 0]] as const) { put('mam-co', x, z, ry, { box: [5, 1.7, 1] }); taken.add(x, z, 4); spots.push({ x: x + 1.5, z: z + 2.4, region: 'dao-trang' }, { x: x - 1.5, z: z - 2.4, region: 'dao-trang' }); }
  for (const r of RAO) put('hang-rao', r.x, r.z, r.ry, { box: [5.7, 0.9, 2.3] });
  for (let x = MC.x0; x <= MC.x0 + MC.nx * MC.cell; x += 5) for (let z = MC.z0; z <= MC.z0 + MC.nz * MC.cell; z += 5) taken.add(x, z, 4);
  big('dinh-nguyet', 200, 756.5, Math.PI, 25, 12, 12, { tint: '#efe6f7' }); for (const s of [-1, 1]) { put('den-sao', 200 + s * 9, 747.5, 0, { round: 0.2 }); put('tho-ngoc', 200 + s * 4.6, 748, Math.PI, { s: 1.5, round: 0.4 }); }

  // ===== BÃI PHÓNG SAO VÀNG =====
  put('thap-phong', 652, 782, 0, { y: bigHeight(652, 782) - 0.5 }); addPlatform({ x: 652, z: 782, w: 19, d: 19, ry: 0, y: bigHeight(652, 782) + 0.5, round: true }); taken.add(652, 782, 14);
  put('thung-rac', 652, 776.4, 0, { s: 0.01, box: [3.7, 3.3, 28] });
  big('nha-dieu-khien', 652, 807, Math.PI, 18, 10, 8.6); big('ang-ten', 677, 797, -2.2, 4.4, 4.4, 9); big('ang-ten', 627, 799, 2.4, 4.4, 4.4, 9); big('ang-ten', 623, 760, 0.8, 4.4, 4.4, 9);
  for (const [x, z] of [[664, 796], [640, 796], [668, 768], [636, 768]] as const) { put('den-duong', x, z, 0, { round: 0.2 }); spots.push({ x: x + 1.5, z: z + 1.5, region: 'vu-tru' }); }
  for (let i = 0; i < 5; i++) put('co-trang', 641 + i * 5.5, 744, 0, { s: 1.5, round: 0.2 });
  // ===== PHIM TRƯỜNG SAO KHUYA =====
  put('duong-dien', PHIM.x, PHIM.z, HALF_PI); put('doc-nhay', BAY.x, BAY.z, HALF_PI); addPlatform({ x: BAY.x, z: BAY.z, w: 4.4, d: 9, ry: HALF_PI, y: bigHeight(BAY.x, BAY.z), rise: 2.3 });
  BAY.cars.forEach((x, i) => put('xe-con', x, BAY.z, 0, { tint: ['#d92b3a', '#ffcf3f', '#2f6fd0', '#3f9f5a', '#f5f1e6'][i], y: bigHeight(x, BAY.z) + 0.12, box: [1.9, 4.2, 1.35] })); put('vong-lua', BAY.ring, BAY.z, HALF_PI, { y: bigHeight(BAY.ring, BAY.z) - 1.5 });
  big('truong-quay', -532, -704, 0, 26, 18, 11, { tint: '#e8dcc0' }); big('truong-quay', -480, -822, Math.PI, 26, 14, 11, { tint: '#cfd9e0', s: 0.8 }); put('cong-phim', -480, -672, 0); for (const s of [-1, 1]) put('thung-rac', -480 + s * 6.5, -672, 0, { s: 0.01, box: [1.4, 1.4, 7] });
  for (const [m, x] of [['phong-nen-pho', -532], ['phong-nen-pho', -512], ['phong-nen-cung', -488], ['phong-nen-pho', -462], ['phong-nen-cung', -438]] as const) big(m, x, -767, Math.PI, 16, 0.6, 7);
  put('dem-hoi', DEM.x, DEM.z, 0); addPlatform({ x: DEM.x, z: DEM.z, w: DEM.r * 2, d: DEM.r * 2, ry: 0, y: bigHeight(DEM.x, DEM.z) + DEM.y, round: true });
  MAI.forEach(([x, z, w, d, h], i) => { const y = bigHeight(x, z); put('nha-dung', x, z, 0, { keo: [w, h, d], tint: ['#e8c46a', '#c96a4a', '#8fb8a0', '#d9a0a8', '#f0e2c4'][i % 5], box: [w - 0.3, d - 0.3, h - 0.25] }); addPlatform({ x, z, w, d, ry: 0, y: y + h }); });
  for (const [m, x, z, ry] of [['may-quay', -474, -711, 0.6], ['may-quay', -489, -736, 2.6], ['may-quay', -470, -737, -2.4], ['may-quay', -500, -787, 0.2], ['den-phim', -470, -706, -0.8], ['den-phim', -505, -786, 0], ['den-phim', -460, -786, 0], ['ghe-dao-dien', -482.4, -705, 0], ['ghe-dao-dien', -484, -704, 0.3], ['bang-keo', -477, -703, -0.3]] as const) put(m, x, z, ry, { round: 0.35 });
  for (const [x, z] of [[-502, -692], [-455, -692], [-450, -722], [-508, -724]] as const) { put('den-duong', x, z, 0, { round: 0.2 }); spots.push({ x: x + 1.5, z, region: 'phim' }); }
  taken.add(-480, -690, 14);
  for (const [x, z, ry] of TIEM_AO) big('tiem-ao', x, z, ry, 6, 4, 4);
  // ===== NÔNG TRẠI DÌ TƯ =====
  big('kho-thoc', KHO_THOC.x, KHO_THOC.z, -HALF_PI, 9, 7, 5); put('sap-can', CAN.x, CAN.z, Math.PI, { box: [3.8, 1.1, 1.2] }); put('sap-can', CHO.x, CHO.z - 2.4, 0, { box: [3.8, 1.1, 1.2] }); taken.add(CHO.x, CHO.z - 2, 5);
  put('gieng-nuoc', GIENG.x, GIENG.z, 0.3, { round: 1 }); put('bu-nhin', -505, -118.5, Math.PI, { round: 0.2 }); put('dong-rom', -481, -122, 1, { round: 1.5 }); put('dong-rom', -478, -119, 2.4, { s: 0.8, round: 1.2 }); taken.add(TRAI.x, TRAI.z, 27); taken.add(-485, -130, 14); taken.add(BOM.x, BOM.z, 3);
  // ===== GÓC CỦA BĂNG VỊT VÀNG =====
  for (const g of GOC_VIT) { taken.add(g.x, g.z, 14); for (const [x, z, ry] of BAO_CAT) put('bao-cat', g.x + x, g.z + z, ry, { box: [3, 0.6, 0.95] }); }
  // ===== SÂN BÓNG XE =====
  {
    const { x: X, z: Z, dai: D, rong: R, goc: G } = SAN_XE, vach = (x: number, z: number, ry: number, l: number) => put('vach-san', X + x, Z + z, ry, { keo: [l / 8, 1, 1], box: [l, 0.5, 4.6] });
    put('mat-san-xe', X, Z, 0, { y: bigHeight(X, Z) + 0.06, keo: [D / 40, 1, R / 24] }); taken.add(X, Z, 38);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) { const l = ((D - G) * 2) / 6; vach(-(D - G) + l * (i + 0.5), s * (R + 0.25), 0, l); }
      const mo = SAN_XE.khungZ, l = R - G - mo; for (const q of [-1, 1]) { vach(s * (D + 0.25), q * (mo + l / 2), HALF_PI, l); vach(s * (D - G / 2 + 0.18), q * (R - G / 2 + 0.18), s * q * HALF_PI / 2, G * Math.SQRT2); }
      put('khung-thanh-xe', X + s * D, Z, -s * HALF_PI, { keo: [mo / 6, SAN_XE.khungY / 5.2, 0.9], tint: s < 0 ? '#ff7a2e' : '#2f8fe8', box: [mo * 2, 0.4, 0.1] });
      put('thung-rac', X + s * (D + 4), Z, HALF_PI, { s: 0.01, box: [mo * 2, 0.4, 4.4] });
    }
    for (const x of [-16.5, 16.5]) put('khan-dai-xe', X + x, Z + R + 3, Math.PI, { box: [16, 7, 5] });
    put('bang-ti-so', X, Z + R + 5, Math.PI, {}); for (const s of [-1, 1]) put('thung-rac', X + s * 5, Z + R + 5, 0, { s: 0.01, round: 0.4 });
    for (const x of [-30, -8, 8, 30]) { put('den-duong', X + x, Z + R + 1.4, 0, { round: 0.2 }); spots.push({ x: X + x + 1, z: Z + R + 1.8, region: 'pho-thi' }); }
  }
  // ===== KINH THÀNH MÂY VÀNG =====
  {
    const { x: X, z: Z, tuong: R } = KINH, kt = 'kinh-thanh' as const;
    for (let i = 0; i < 14; i++) { const u = -52 + i * 8; for (const [x, z, ry] of [[u, -R, 0], [-R, u, HALF_PI], [R, u, HALF_PI], ...(Math.abs(u) > 20 ? [[u, R, 0]] : [])] as const) if (Math.abs(u) < 56) put('tuong-thanh', X + x, Z + z, ry, { box: [8, 1.9, 4] }); }
    for (const s of [-1, 1]) { put('tuong-thanh', X + s * 20.4, Z + R, 0, { keo: [0.62, 1, 1], box: [5, 1.9, 4] }); for (const q of [-1, 1]) big('vong-canh', X + s * R, Z + q * R, 0, 5.4, 5.4, 4.1); }
    put('ngo-mon', X, Z + R, 0); taken.add(X, Z + R, 19); for (const s of [-1, 1]) put('thung-rac', X + s * 10.4, Z + R, 0, { s: 0.01, box: [13.2, 9, 6.2] });
    put('san-chau', X, Z + 20.2, 0); put('dien-thai-hoa', X, Z - 18, 0); taken.add(X, Z - 18, 21); addPlatform({ x: X, z: Z - 18, w: 34, d: 20, ry: 0, y: 4.25 }); addPlatform({ x: X, z: Z - 6.8, w: 8.6, d: 2.6, ry: Math.PI, y: 3.05, rise: 1.2 });
    for (const [x, z, w, d] of [[0, -25.6, 29, 0.4], [-14.6, -19.6, 0.4, 12], [14.6, -19.6, 0.4, 12], ...[0, 1, 2, 5, 6, 7].map((i) => [-12.6 + i * 3.6, -13.6, 3, 0.3])]) put('thung-rac', X + x, Z + z, 0, { s: 0.01, box: [w, d, 6] });
    for (let i = 0; i < 9; i++) for (const z of [-10.4, -13.6]) if (z < -11 || i !== 4) put('thung-rac', X - 14.4 + i * 3.6, Z + z, 0, { s: 0.01, round: 0.32 });
    big('ky-dai', X + 38, Z + 90, 0, 18, 18, 8);
    for (let i = 0; i < 9; i++) put('dinh-dong', X - 34, Z - 32 + i * 5.4, 0, { round: 0.85 }); taken.add(X - 34, Z - 10, 26);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put('tuong-quan', X + s * 8.5, Z + 4 + i * 6.4, -s * HALF_PI, { round: 0.5 }); taken.add(X, Z + 16, 13);
    put('nha-bat-giac', X + 31, Z - 26, 0); addPlatform({ x: X + 31, z: Z - 26, w: 8.8, d: 8.8, ry: 0, y: 3.8, round: true }); taken.add(X + 31, Z - 26, 6); big('binh-phong', X, Z - 36, Math.PI, 7.4, 1.1, 3.5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put('ban-thi', X + 24 + i * 3.4, Z + 8 - j * 3.4, 0, { box: [1.3, 0.6, 0.5] }); taken.add(QUAN_CHU_KHAO.x, QUAN_CHU_KHAO.z - 4, 10);
    for (const [x, z] of [[-14, 30], [14, 30], [-24, 10], [22, -4], [-22, -14], [38, -40], [-38, 36]] as const) { put('den-duong', X + x, Z + z, 0, { round: 0.2 }); spots.push({ x: X + x + 1.6, z: Z + z, region: kt }); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put('phuong-nhe', X + s * (19 + (i % 2) * 5), Z + 34 - i * 5, i, { s: 1.1, round: 0.4, plant: true });
    for (const s of [-1, 1]) spots.push({ x: X + s * 6, z: Z + 82, region: kt }); taken.add(MA_QUAN.x, MA_QUAN.z, 5); for (const b of [...bayBia(0), ...bayBia(1)]) { const p = duongNgua(b.s, b.lech); taken.add(p.x, p.z, 1.6); }
  }
  // ===== NHA TRANG =====
  {
    const T = -HALF_PI, pb = 'pho-bien' as const, cu = rnd; rnd = bien;
    for (const [m, z, h, tint] of KHACH_SAN) big(m, -839.6, z, T, 17, 12, h, { tint }); const SON = ['#f9bfd0', '#ffd9a8', '#b4dcf7', '#fff0b0', '#aee6da', '#d6c4f4'];
    for (const [i, [x, z, s]] of NHA_PB.entries()) big('nha-pho-bien', x, z, s * HALF_PI, 11, 9, 7, { tint: SON[(i * 5 + (i >> 2)) % 6] });
    // Nhà bowling và quán game để trống bên trong: chỉ chắn vách.
    const nha = (m: string, n: { x: number; z: number; w: number; d: number }, tint: string, san: number) => { const y = bigHeight(n.x, n.z); put(m, n.x, n.z, T, { y, tint }); taken.add(n.x, n.z, Math.hypot(n.w, n.d) / 2); addPlatform({ x: n.x, z: n.z, w: n.w, d: n.d, ry: T, y: y + san }); for (const s of [-1, 1]) { const [x, z] = tuNha(n, s * (n.w / 2 - 0.25), 0); put('thung-rac', x, z, T, { s: 0.01, box: [0.4, n.d, 4.5] }); } const [x, z] = tuNha(n, 0, -n.d / 2 + 0.2); put('thung-rac', x, z, T, { s: 0.01, box: [n.w, 0.4, 4.5] }); return y + san; };
    nha('nha-bowling', BOWLING, '#ff8fbf', 0.15); const sg = nha('quan-game', QUAN_GAME, '#8f6bff', 0.14); { const [x, z] = tuNha(BOWLING, 0, -3); put('thung-rac', x, z, T, { s: 0.01, box: [12, 18.4, 0.7] }); }
    for (const t of TU_GAME) { const [x, z] = tuNha(QUAN_GAME, t.x, t.z); put('may-game', x, z, T + t.ry, { y: sg, tint: t.mau, box: [0.9, 0.95, 2.1] }); } for (const [i, mau] of ['#ffb02e', '#38c6d8', '#b06bff', '#ff7ab8'].entries()) { const s = i % 2 ? 1 : -1, [x, z] = tuNha(QUAN_GAME, s * 6.2, -1.6 + (i >> 1) * 2.2); put('may-game', x, z, T - s * HALF_PI, { y: sg, tint: mau, box: [0.9, 0.95, 2.1] }); }
    // Lối dạo ven biển: cột đèn ống, dừa, ghế; bãi cát có dù, chòi cứu hộ, cầu tàu.
    for (let i = 0; i < 15; i++) { const z = -36 + i * 12.4; if (Math.abs(z - PB.ngang[1]) < 5) continue; put('cot-neon', -868.6, z, 0, { round: 0.2 }); if (i < 14 && Math.abs(z + 6.2 - PB.ngang[1]) > 5) put('dua-nhe', -870.5, z + 6.2, i, { plant: true, s: 1.15 + (i % 3) * 0.14, round: 0.35 }); if (i % 2) spots.push({ x: -866.5, z: z + 2, region: pb }); }
    for (const z of [-22, 0, 21, 42, 79, 101]) put('dua-nhe', -849.2, z, z, { plant: true, s: 1.05, round: 0.3 });
    for (const [z, tint] of [[0, '#ff9ac0'], [96, '#7fe0e8']] as const) { const x = -893; put('choi-cuu-ho', x, z, T, { tint, box: [2.8, 2.8, 4.4] }); taken.add(x, z, 4); }
    for (let i = 0, t = 0; i < 26 && t < 900; t++) { const x = -881 - rnd() * 26, z = -38 + rnd() * 180, y = bigHeight(x, z); if (y < 0.35 || Math.abs(z - CAU_TAU.z) < 7 || !taken.free(x, z, 3.4)) continue; put('du-bien', x, z, T + (rnd() - 0.5) * 0.7, { tint: pick(['#ff5fa8', '#38d6e8', '#ffb347', '#8f6bff', '#4fbf6a']), round: 0.15 }); taken.add(x, z, 3.4); i++; if (i % 4 === 0) spots.push({ x: x + 2.6, z, region: pb }); }
    for (let i = 0; i < CAU_TAU.doan; i++) { const x = CAU_TAU.x - 5 - i * 10; put('cau-tau-bien', x, CAU_TAU.z, 0, { y: CAU_TAU.y }); for (const s of [-1, 1]) put('thung-rac', x, CAU_TAU.z + s * 2.75, 0, { y: CAU_TAU.y - 0.2, s: 0.01, box: [10, 0.16, 1.3] }); }
    addPlatform({ x: CAU_TAU.x - CAU_TAU.doan * 5, z: CAU_TAU.z, w: CAU_TAU.doan * 10, d: 5.4, ry: 0, y: CAU_TAU.y }); spots.push({ x: -906, z: 50, region: pb }, { x: -926, z: 51, region: pb });
    for (const z of [-20, 44, 60, 124]) spots.push({ x: -808.5, z, region: pb }); for (const [x, z] of [[-771, 46], [-771, 54], [-771, -24], [-825, 124], [-750.500, 60]]) spots.push({ x, z, region: pb }); rnd = cu;
  }
  { // ===== ĐẢO CÁT BÀ =====
    const cu = rnd, tt = 'the-thao' as const, { cong: C, nha: N, duoc: Q, pk: P, pk2: P2, br: B, vt: V } = DT; rnd = bien; const chan = (x: number, z: number, w: number, d: number, h: number) => put('thung-rac', x, z, 0, { s: 0.01, box: [w, d, h] });
    chan(CHOI_DU.x, CHOI_DU.z, 4.4, 5.4, 2.8); put('tt-cong', C.x, C.z, Math.PI); for (const s of [-1, 1]) put('thung-rac', C.x + s * 6.6, C.z, 0, { s: 0.01, round: 0.5 }); taken.add(C.x, C.z, 9); big('tt-nha', N.x, N.z, Math.PI, 16, 9, 7, { tint: '#ffe6c9' }); put('tt-duoc', Q.x, Q.z, 0, { round: 2.4 }); taken.add(Q.x, Q.z, 5);
    for (const p of [P, P2]) { put('pk-san', p.x, p.z, 0); addPlatform({ x: p.x, z: p.z, w: 10, d: 18, ry: 0, y: bigHeight(p.x, p.z) + 0.05 }); chan(p.x, p.z, 7, 0.12, 0.95); taken.add(p.x, p.z - 4, 7); taken.add(p.x, p.z + 4, 7); }
    put('br-san', B.x, B.z, 0); addPlatform({ x: B.x, z: B.z, w: 15.6, d: 13.6, ry: 0, y: bigHeight(B.x, B.z) + 0.05 }); put('br-cot', B.x, B.z - 6.15, 0); chan(B.x, B.z - 6.5, 0.5, 0.5, 3.4); put('br-gia', B.x + 6.6, B.z + 5.4, 0.7, { round: 0.6 }); taken.add(B.x, B.z, 11);
    put('vt-mang', V.x, V.z, 0); for (const s of [-1, 1]) { chan(V.x, V.z + s * 5.6, 9, 4.4, 3.1); addPlatform({ x: V.x, z: V.z + s * 5.8, w: 9, d: 2.3, ry: 0, y: bigHeight(V.x, V.z) + 3.2 }); } taken.add(V.x, V.z, 10); for (const [x, z, ry] of [[-318, 838, HALF_PI], [-372, 842, -HALF_PI]] as const) { put('vt-doc', x, z, ry, { box: [3.4, 4, 0.5] }); taken.add(x, z, 4); }
    for (const [x, z, ry] of [[-399, 806, HALF_PI], [-300, 806, -HALF_PI]] as const) { big('khan-dai', x, z, ry, 14, 5, 4); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, x = DT.x + Math.sin(a) * 58, z = 808 + Math.cos(a) * 58; if (roadGap(x, z) > 1.4 && taken.free(x, z, 1)) { put('tt-co', x, z, a, { tint: ['#e8425a', '#2f7fd6', '#ffd23f', '#2fa36b', '#ff8a2e'][i % 5], round: 0.12 }); taken.add(x, z, 1); } }
    for (let i = 0, t = 0; i < 66 && t < 2000; t++) { const a = rnd() * 6.283, r = 20 + Math.sqrt(rnd()) * 88, x = DT.x + Math.sin(a) * r, z = DT.z + Math.cos(a) * r, y = bigHeight(x, z); if (y < 0.9 || roadGap(x, z) < 2.4 || !taken.free(x, z, 2.6)) continue; put('dua-nhe', x, z, rnd() * 6, { plant: true, s: 1 + rnd() * 0.5, round: 0.35 }); taken.add(x, z, 3); i++; }
    for (const [x, z] of [[-336, 779], [-356, 779], [-362, 819], [-378, 794], [-326, 816], [-352, 829], [-338, 829], [-308, 795], [-345, 822]] as const) spots.push({ x, z, region: tt }); rnd = cu; }
  { // ===== KHỦNG LONG CÚC PHƯƠNG =====
    const cu = rnd, kl = 'khung-long' as const, { cong: C, nha: N, xuong: S, chuong: R, ho: H, leu: L } = KL; rnd = bien;
    put('kl-cong', C.x, C.z, C.ry); for (const s of [-1, 1]) put('thung-rac', C.x + Math.cos(C.ry) * s * 6.9, C.z - Math.sin(C.ry) * s * 6.9, 0, { s: 0.01, round: 1.35 }); taken.add(C.x, C.z, 11);
    big('kl-nha', N.x, N.z, HALF_PI, 14.4, 10, 8, { tint: '#f0e2c0' }); put('kl-xuong', S.x, S.z, HALF_PI, { round: 2.7 }); taken.add(S.x, S.z, 5);
    for (let i = 0; i < 22; i++) { const a = ((i + 0.5) / 22) * Math.PI * 2; put('kl-rao', R.x + Math.sin(a) * R.r, R.z + Math.cos(a) * R.r, a, { box: [6.1, 0.3, 3.8] }); } taken.add(R.x, R.z, R.r + 3);
    put('kl-leu', L.x, L.z, HALF_PI, { tint: '#e8a23a', box: [2.4, 1.1, 0.95] }); taken.add(H.x, H.z, 7); taken.add(L.x, L.z, 4); taken.add(KL.coDai.x, KL.coDai.z, KL.coDai.r + 7); taken.add(KL.dan.x, KL.dan.z, KL.dan.r + 3); taken.add(KL.safari.x, KL.safari.z, 5);
    put('kl-o', KL.o.x, KL.o.z, 0, { round: 1 }); for (let i = 0; i < 4; i++) put('kl-trung', KL.o.x + Math.sin(i * 1.6) * 0.42, KL.o.z + Math.cos(i * 1.6) * 0.42, i, { y: bigHeight(KL.o.x, KL.o.z) + 0.1, tint: ['#7fc6a0', '#f2a65a', '#9a8fe0', '#e88aa8'][i], round: 0.01, s: 0.8 }); taken.add(KL.o.x, KL.o.z, 5);
    for (let i = 0, t = 0; i < 210 && t < 4200; t++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 116, x = KL.x + Math.sin(a) * r, z = KL.z + Math.cos(a) * r, y = bigHeight(x, z); if (y < 1 || roadGap(x, z) < 2.6 || !taken.free(x, z, 2.2)) continue; if (i % 14 === 5) { const s = 1.4 + rnd() * 1.9; if (roadGap(x, z) < 4.5 || !taken.free(x, z, 4.5)) continue; put('kl-tang-da', x, z, rnd() * 6, { s, round: 0.8 * s }); taken.add(x, z, 4.5); i++; continue; } const to = i % 5 < 2; put(to ? 'kl-duong-xi' : 'kl-bui', x, z, rnd() * 6, { plant: true, s: to ? 1.1 + rnd() * 0.9 : 0.9 + rnd() * 0.8, round: to ? 0.35 : 0.01 }); taken.add(x, z, to ? 2.4 : 1.4); i++; }
    for (const [x, z] of [[-734, -678], [-733, -702], [-745, -716], [-760, -676], [-775, -700], [-812, -646], [-758, -729], [-724, -664]] as const) spots.push({ x, z, region: kl }); rnd = cu; }
  // Sân Tranh Quà Noel: vòng kẹo gậy, đèn và chỗ ông già Noel đứng.
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * (Math.PI / 8), r = SAN_QUA.r + 1.6; put('keo-gay', SAN_QUA.x + Math.sin(a) * r, SAN_QUA.z + Math.cos(a) * r, a + HALF_PI, { round: 0.25 }); }
  taken.add(SAN_QUA.x, SAN_QUA.z, SAN_QUA.r + 2);
  // Quán Bida Cô Ba ở Sài Gòn: nhà trống, sàn cao một bậc, bàn chắn đường.
  { const X = 280, Z = -72, y = bigHeight(X, Z); put('quan-bida', X, Z, 0, { y, tint: '#d9483b' }); addPlatform({ x: X, z: Z, w: 9.4, d: 8.4, ry: 0, y: y + 0.15 }); put('ban-bida', X, Z, 0, { y: y + 0.15, box: [3, 1.75, 0.9] }); put('thung-rac', X, Z - 3.9, 0, { y, s: 0.01, box: [8.4, 0.3, 3] }); taken.add(X, Z, 7); }
  // Bãi đáp đĩa bay và chuồng thú giữa đồng Miền Tây, cửa chuồng mở về phía bãi đáp.
  { const y = bigHeight(BAI.x, BAI.z); put('bai-dap', BAI.x, BAI.z, 0, { y }); addPlatform({ x: BAI.x, z: BAI.z, w: 9, d: 9, ry: 0, y: y + 0.2, round: true }); put('cot-song', BAI.x - 3, BAI.z - 8, 0.4, { round: 0.9 }); taken.add(BAI.x, BAI.z, 9); taken.add(CHUONG.x, CHUONG.z, CHUONG.r + 3);
    for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * Math.PI * 2, r = CHUONG.r + 0.6; if (Math.abs(a - Math.PI * 1.5) > 0.3) put('rao-go', CHUONG.x + Math.sin(a) * r, CHUONG.z + Math.cos(a) * r, a, { box: [2.6, 0.2, 1.1] }); } for (const l of THU_LAC) taken.add(l.x, l.z, 2.5); }
  // Hội Chợ Đêm cạnh Nhà Truyền Thống: cổng phía bắc, sân khấu lô tô phía nam, cột múa lân phía đông, quầy ném vòng phía tây.
  { const { x: X, z: Z } = HC, y = bigHeight(X, Z); put('cong-hoi-cho', X, Z - 20, Math.PI, { round: 0.01 }); for (const s of [-1, 1]) put('thung-rac', X + s * 4.2, Z - 20, 0, { s: 0.01, round: 0.5 });
    put('san-khau-lo-to', X, Z + 13, Math.PI, { y, box: [10, 5.4, 5] }); addPlatform({ x: X, z: Z + 13, w: 10, d: 5, ry: 0, y: y + 0.75 }); put('gia-long', X - 1.5, Z + 12.4, Math.PI, { y: y + 0.75, round: 0.9 });
    put('quay-nem', NEM.x, NEM.z, Math.PI, { y: bigHeight(NEM.x - 3, NEM.z) }); for (const [x, w, d] of [[0.75, 0.6, 4.6], [5, 3.6, 4.8]]) put('thung-rac', NEM.x - x, NEM.z, 0, { s: 0.01, box: [w, 3, d] });
    put('ban-ghe-nhua', X - 11, Z + 12, 0, { s: 1.35, round: 0.6 }); put('xe-keo-bong', X + 7, Z - 12, 0.5, { round: 1 }); put('loc-do', COT[12].x + 1.1, COT[12].z + 1.1, 0.7, { y: bigHeight(COT[12].x, COT[12].z) + 1.6, round: 0.2 }); for (const c of COT) put('thung-rac', c.x, c.z, 0, { s: 0.01, round: 0.35 });
    for (let i = 0; i < 4; i++) put('day-den-long', X - 9 + i * 6, Z - 8, HALF_PI, { s: 1 }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) put('day-den-long', X + s * 6, Z - 3 + i * 6.4 - 1, 0, { s: 0.95 }); taken.add(X, Z, HC.r); taken.add(X, Z - 32, 9); }
  { // Bãi Hội Xuân cạnh Hội Chợ Đêm: cây đu, sới vật, đường đua cà kheo.
    const { du: D, vat: V, kheo: K, trong: R } = HX; put('du-tien', D.x, D.z, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) put('thung-rac', D.x + s * 1.85, D.z + q * 1.9, 0, { s: 0.01, round: 0.2 }); put('cot-giai', D.x, D.z + D.giai, 0, { round: 0.2 }); put('soi-vat', V.x, V.z, 0); addPlatform({ x: V.x, z: V.z, w: 8.8, d: 8.8, ry: 0, y: bigHeight(V.x, V.z) + 0.12, round: true });
    put('trong-hoi', R.x, R.z, -HALF_PI, { round: 0.8 }); for (const z of [K.z0, K.z1]) { put('cong-dua', K.x, z, 0); for (const s of [-1, 1]) put('thung-rac', K.x + s * 3.7, z, 0, { s: 0.01, round: 0.2 }); } taken.add(D.x, D.z, 8); taken.add(V.x, V.z, 7); for (let i = 0; i < 7; i++) taken.add(K.x, K.z1 + i * 6, 4.6); }
  // Bãi Đất Trống: chừa trống cả bãi, chỉ có tấm bảng ở mép bắc.
  { // Nhà ga tàu lượn Rồng Lửa: hai sân cao và cầu thang phía tây.
    const { x: X, z: Z, san: Y } = GA_TL; put('tl-ga', X, Z, 0, { y: 1.75, round: 0.01 }); for (const s of [-1, 1]) addPlatform({ x: X + s * 2.75, z: Z, w: 3.1, d: 20, ry: 0, y: Y }); for (let i = 0; i < 11; i++) addPlatform({ x: X - 4.6 - i * 0.5, z: Z, w: 0.56, d: 3, ry: 0, y: 1.75 + 3.06 - i * 0.3 });
    put('tl-cong', X - 13, Z, -HALF_PI, { round: 0.01 }); taken.add(X, Z, 12); taken.add(X - 11, Z, 5); for (const [x, z, r] of [[-227, 222, 7], [-227, 240, 7], [-227, 258, 6], [-227, 275, 7], [-228, 290, 7], [-218, 302, 8], [-240, 207, 7], [-240, 247, 5]]) taken.add(x, z, r); }
  { // Công viên Té Nước: tường hơi, đế cờ, rào phao quanh sân, cổng ở phía tây.
    const { x: X, z: Z, rong: R, dai: D } = SAN_CO; for (const v of VAT_CAN) put(v.m, X + v.x, Z + v.z, v.ry ?? 0, { tint: v.tint, ...(v.tron ? { round: v.tron } : { box: v.ry ? [v.d, v.w, v.cao] : [v.w, v.d, v.cao] }) });
    for (const d of [0, 1] as const) put('cc-de', X, Z + deCo(d).z, 0, { tint: MAU_DOI_CO[d] });
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) if (i < 7) put('cc-rao', X + s * (R + 2.2), Z - 23.4 + i * 7.8 * 1, HALF_PI, { s: 1.72, box: [7.8, 0.2, 1.3] }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put('cc-rao', X - 12.6 + i * 8.4, Z + s * (D + 3.4), 0, { s: 1.86, box: [8.4, 0.2, 1.3] });
    put('cong-te-nuoc', X - 22, Z, -HALF_PI, { round: 0.01 }); taken.add(X, Z - 13, 22); taken.add(X, Z + 13, 22); taken.add(X - 22, Z, 7); }
  put('x-bang', DAT.bang.x, DAT.bang.z, Math.PI, { box: [2.2, 0.3, 2.4], tint: '#d9483b' }); taken.add(DAT.x, DAT.z, DAT.r + 1); taken.add(DAT.bang.x, DAT.bang.z, 4);
  // Nhà Ma Ông Kẹ ở Miền Tây.
  big('nm-nha', NHA_NM.x, NHA_NM.z, NHA_NM.ry, 15, 14, 13, { box: [14, 10.6, 9] }); taken.add(NHA_NM.x, NHA_NM.z, 9); taken.add(NHA_NM.x + Math.sin(NHA_NM.ry) * 9, NHA_NM.z + Math.cos(NHA_NM.ry) * 9, 8);
  // Miệng Hang Sơn Đoòng ở Thánh địa Mỹ Sơn.
  big('mieng-hang', CUA.x, CUA.z, CUA.ry, 18, 8, 8, { y: bigHeight(CUA.x, CUA.z) - 0.3, box: [18, 8, 6] }); taken.add(CUA.x, CUA.z + 6, 7);
  // Sân gôn Tân Sơn Nhất: nhà câu lạc bộ, bảng ở chỗ phát, cây trồng hai bên đường bóng.
  big('nha-gon', NHA_GON.x, NHA_GON.z, NHA_GON.ry, 13, 9.4, 5, { tint: '#1f5f3a', box: [11, 5.6, 5] }); put('tui-gay', QUAY.x + 1.4, QUAY.z, 0.4, { round: 0.25 }); addPlatform({ x: NHA_GON.x, z: NHA_GON.z, w: 13, d: 9.4, ry: 0, y: bigHeight(NHA_GON.x, NHA_GON.z) + 0.4 });
  for (const l of LO) { const a = Math.atan2(l.lo[0] - l.phat[0], l.lo[1] - l.phat[1]); put('bang-lo', l.phat[0] - Math.cos(a) * 2.6, l.phat[1] + Math.sin(a) * 2.6, a + Math.PI, { tint: '#1f5f3a', round: 0.4 }); taken.add(...l.phat, 4); taken.add(...l.lo, l.r + 1); for (const c of l.cat) taken.add(...c); }
  for (const [m, x, z] of CAY_GON) { put(m, x, z, x, { s: 1, plant: true, round: 0.35, y: bigHeight(x, z) - 0.1 }); taken.add(x, z, 1); }
  // Đảo xa: vài thứ để người đi tới được có cái mà ngắm.
  put('ruong-bau', -66, 745, 0.4); put('leu-cat', -80, 735, 0, { tint: '#d9483b' }); taken.add(-73, 740, 8); put('thap-cham-2', 300, 652, 0, { box: [5.6, 5.6, 12] }); taken.add(300, 652, 6); put('hai-dang', -820, 60, 0, { round: 4.4 }); taken.add(-820, 60, 6); put('tuong-phat', 800, -330, -1.6, { round: 5.4 }); taken.add(800, -330, 7); put('coi-xay', 430, 770, 2.4, { round: 2.6 }); taken.add(430, 770, 5);

  // ===== GÓC VUI TRONG PHỐ =====
  big('ham-phi-vu', HAM.x, HAM.z, 0, 7, 3, 2.9);
  {
    const { x: X, z: Z, dat, san, w, d } = BAO_TANG, y = dat, vach = (x: number, z: number, a: number, b: number, h = 7) => put('thung-rac', X + x, Z + z, 0, { y, s: 0.01, box: [a, b, h] });
    put('bao-tang', X, Z, 0, { y }); taken.add(X, Z, 19); addPlatform({ x: X, z: Z, w: w + 1.6, d: d + 1.6, ry: 0, y: san }); addPlatform({ x: X, z: Z + d / 2 + 1.5, w: 8, d: 1.4, ry: Math.PI, y: dat, rise: san - dat });
    vach(0, -d / 2, w, 0.4); for (const s of [-1, 1]) { vach(s * w / 2, 0, 0.4, d); vach(s * 9.3, d / 2, 11.5, 0.5); for (const q of [-1, 1]) put('thung-rac', X + s * 4.6, Z + q * 3.4, 0, { y, s: 0.01, round: 0.3 }); }
    for (const [x, z, ry] of BE) put('be-trung-bay', X + x, Z + z, ry, { y: san, box: [1.3, 1.3, 1] }); put('be-tuong', X, Z, 0, { y: san, round: 1.8 });
    for (const [x, z] of [[-7, 15], [7, 15]] as const) { put('den-duong', X + x, Z + z, 0, { round: 0.2 }); spots.push({ x: X + x * 0.6, z: Z + z + 2, region: 'pho-thi' }); }
  }
  put('ban-co', BAN_CO.x, BAN_CO.z, 0, { round: 0.85 }); taken.add(BAN_CO.x, BAN_CO.z, 3); big('karaoke', KARAOKE.x, KARAOKE.z, KARAOKE.ry, 9, 6, 5.4); big('xe-pho', XE_PHO.x, XE_PHO.z, XE_PHO.ry, 3.6, 1.1, 2.6);

  // ===== ĐƯỜNG SẮT TRÊN CAO =====
  for (const g of duongSat().ga) {
    const ry = g.ben > 0 ? g.ry : g.ry + Math.PI, [x, z] = trongGa(g, 8.3, 0), [px, pz] = trongGa(g, 4.1, 0), nen = g.nen;
    put('san-ga', g.x, g.z, ry, { y: g.y }); put('ga-cua', x, z, ry, { y: nen }); put('ga-thap', x, z, ry, { y: nen, keo: [1, g.y + 4 - nen, 1], box: [3.6, 3.6, g.y + 4 - nen] }); taken.add(x, z, 6);
    addPlatform({ x: px, z: pz, w: 5, d: 34, ry, y: g.y + 1 }); const [cx, cz] = trongGa(g, 8.9, 0); addPlatform({ x: cx, z: cz, w: 6.4, d: 5.6, ry, y: nen + 0.21 });
  }
  addPlatform({ x: CAU_GA[0], z: (CAU_GA[1] + CAU_GA[2]) / 2, w: CAU_GA[3], d: CAU_GA[2] - CAU_GA[1], ry: 0, y: 0.72 });

  // ===== CÂY CỐI TỰ NHIÊN =====
  const TREES: Partial<Record<RegionId, { d: number; kinds: string[] }>> = {
    'ban-may': { d: 0.34, kinds: ['thong', 'thong', 'cay-nhe-2', 'cay-nhe-1', 'tre-nhe'] }, 'doi-che': { d: 0.22, kinds: ['cay-nhe-2', 'cay-nhe-1', 'thong'] }, 'rung-thap': { d: 0.78, kinds: ['cay-nhe-1', 'cay-nhe-2', 'tre-nhe', 'cay-nhe-1', 'co-thu'] },
    'mien-tay': { d: 0.3, kinds: ['dua-nhe', 'cay-nhe-1', 'tre-nhe', 'dua-nhe'] }, bien: { d: 0.26, kinds: ['dua-nhe', 'dua-nhe', 'cay-nhe-1'] }, 'san-bay': { d: 0.16, kinds: ['cay-nhe-2', 'thong'] }, 'pho-co': { d: 0.3, kinds: ['cay-nhe-1', 'dua-nhe', 'phuong-nhe'] }, 'pho-thi': { d: 0.24, kinds: ['cay-nhe-1', 'phuong-nhe', 'cay-nhe-2'] }, 'dinh-tuyet': { d: 0.42, kinds: ['thong-tuyet'] }, 'cao-nguyen': { d: 0.2, kinds: ['cay-nhe-1', 'thong', 'cay-nhe-2', 'co-thu'] }, 'kinh-thanh': { d: 0.1, kinds: ['phuong-nhe', 'cay-nhe-1', 'thong'] }, cang: { d: 0.03, kinds: ['cay-nhe-2'] }, 'dao-ngoc': { d: 0.3, kinds: ['dua-nhe', 'dua-nhe', 'phuong-nhe', 'dua-nhe'] }, 'dao-lua': { d: 0.3, kinds: ['dua-nhe', 'cay-nhe-1', 'tre-nhe'] }, 'dao-trang': { d: 0.3, kinds: ['phuong-nhe', 'tre-nhe', 'cay-nhe-1', 'cay-nhe-2'] }, vinh: { d: 0.5, kinds: ['dua-nhe', 'cay-nhe-1', 'tre-nhe'] },
  };
  // Gieo xúc xắc riêng, mỗi ô luôn dùng đủ sáu số: sau này thêm vùng mới cũng không làm cây chỗ khác nhảy lung tung.
  rnd = dice(31);
  for (const [, x, z] of PARKED) taken.add(x, z, 2);
  for (let gz = -1172; gz < 900; gz += 9) for (let gx = -920; gx < 1130; gx += 9) {
    const x = gx + rnd() * 7.5, z = gz + rnd() * 7.5, k = rnd(), q = rnd(), turn = rnd() * 6.28, size = rnd() * 0.6, y = bigHeight(x, z);
    if (y < 0.15 || inVillage(x, z)) continue;
    const region = regionAt(x, z)?.id, spec = TREES[region ?? 'doi-che'];
    if (!spec || k > spec.d * (0.45 + 1.1 * noise(x * 0.025 + 40, z * 0.025))) continue;
    if ((region === 'san-bay' && z < -250) || (region === 'dao-lua' && y > 26)) continue;
    let m = region === 'dinh-tuyet' ? (y > 9 ? 'thong-tuyet' : 'thong') : y < 1 && region !== 'mien-tay' ? 'dua-nhe' : spec.kinds[Math.floor(q * spec.kinds.length)];
    if (y > 34 && region === 'ban-may') { if (y > 76) continue; m = 'thong'; }
    if (m === 'co-thu' && q < 0.93) m = 'cay-nhe-1';
    if (ruongToi(x, z) || (x > 456 && x < 680 && z > -248 && z < -168) || roadGap(x, z) < 1.8 || ganRay(x, z) || !taken.free(x, z, m === 'co-thu' ? 4 : 1.2) || paddy(x, z) >= 0) continue;
    put(m, x, z, turn, { s: 0.9 + size, plant: true, round: m === 'co-thu' ? 1.5 : m === 'tre-nhe' ? 0.7 : 0.35, y: y - 0.1 });
    taken.add(x, z, 1);
  }
  return { items, spots };
}

/** Ruộng lúa miền Tây và ruộng bậc thang: trả về giai đoạn lúa 0 đến 3, hoặc -1 nếu không phải ruộng. */
export function paddy(x: number, z: number): number {
  if (roadGap(x, z) < 3) return -1;
  const y = bigHeight(x, z);
  if (x < -190 && x > -660 && z > -170 && z < 130 && y > 0.5) {
    for (const r of RIVERS.slice(0, 4)) for (let i = 1; i < r.points.length; i++) if (toSegment(x, z, ...r.points[i - 1], ...r.points[i])[0] < r.w / 2 + 15) return -1;
    if (LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + 14)) return -1;
    const i = Math.floor((x + (Math.floor(z / 17) % 2) * 9) / 26), j = Math.floor(z / 17), f = noise(i * 3.7, j * 5.1);
    return f < 0.3 ? -1 : Math.min(3, Math.floor((f - 0.3) * 6.5));
  }
  if (Math.hypot(x - 60, z + 372) < 58 || Math.hypot(x + 128, z + 372) < 54) return y > 5 ? 2 + (Math.floor(y / 1.7) % 2) : -1;
  return -1;
}

/** Ruộng tỏi Lý Sơn: từng thửa chữ nhật trên bãi phẳng giữa đảo, chừa bờ đá bazan và lối đi. */
export const TOI = { x0: 372, x1: 476, z0: -1030, z1: -952, w: 26, d: 15.6, bo: 1.6 };
export const ruongToi = (x: number, z: number) => {
  if (x < TOI.x0 || x > TOI.x1 || z < TOI.z0 || z > TOI.z1) return false;
  const u = (x - TOI.x0) % TOI.w, v = (z - TOI.z0) % TOI.d;
  return u > TOI.bo && v > TOI.bo && bigHeight(x, z) > 1.4;
};

/** Đồ xe húc văng được: tốc độ tối thiểu (m/s) và phần đà bị mất. */
const NHE: Record<string, [number, number]> = { 'thung-rac': [4, 0.05], 'ban-ghe-nhua': [4, 0.05], 'quay-via-he': [8, 0.16], 'nguoi-tuyet': [4, 0.06], 'den-pho': [11, 0.28], 'den-duong': [11, 0.28], 'den-giao-thong': [11, 0.28] };
/** Thêm vật cản của mọi công trình vào bộ va chạm. */
export function addWorldCollision(c: Collision) {
  for (const l of QUY_HOACH) if (l.mau) c.addBox(l.x, l.z, l.w * 0.9, l.d * 0.9, l.ry, bigHeight(l.x, l.z) + (l.cao ?? 8));
  for (const i of layout().items) {
    if (i.box) c.addBox(i.x, i.z, i.box[0], i.box[1], i.ry, i.y + i.box[2]);
    if (i.round) { const q = c.addCircle(i.x, i.z, i.round * (i.m.startsWith('nui') ? 1 : i.s), i.y + (i.plant ? 6 : i.m === 'hai-dang' ? 24 : i.m.startsWith('nui') ? 36 * i.s : 8)); if (NHE[i.m] && i.round < 5) q.soft = { item: i, speed: NHE[i.m][0], drag: NHE[i.m][1], gone: false }; }
  }
  // Trụ cầu cạn và lan can sân ga của đường sắt trên cao.
  const { tru, ga } = duongSat();
  for (const t of tru) c.addCircle(t.x, t.z, 0.75, t.y - 0.5);
  for (const g of ga) {
    const ry = g.ry, wall = (ra: number, doc: number, w: number, d: number) => { const [x, z] = trongGa(g, ra, doc); c.addBox(x, z, w, d, ry, g.y + 2, true, g.y + 0.4); };
    wall(6.6, -9.7, 0.16, 14.6); wall(6.6, 9.7, 0.16, 14.6); wall(4.2, -17, 4.8, 0.16); wall(4.2, 17, 4.8, 0.16);
  }
  c.addBox(CAU_GA[0], (CAU_GA[1] + CAU_GA[2]) / 2, CAU_GA[3], CAU_GA[2] - CAU_GA[1], 0, 0.5); // thuyền không chui qua bến gỗ
  c.addCircle(380, -75, 5.5, 97);
  // Vách gara ba mặt.
  const g = layout().items.find((i) => i.m === 'gara')!;
  c.addBox(g.x, g.z - 2.5, 12, 0.4, 0, g.y + 5);
  for (const s of [-1, 1]) c.addBox(g.x + s * 5.9, g.z + 0.5, 0.4, 6.4, 0, g.y + 5);
}
export { PEAKS, REGIONS };
