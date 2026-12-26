/** SÂN GÔN CÁNH CÒ: sáu lỗ trên bãi cỏ cạnh sân bay. Sửa chỗ phát, lỗ, hố cát ở `LO`. Luật bóng lăn cũng ở đây; không dùng Three.js. */
import { bigHeight, isWater, roadGap } from './dia-hinh.ts';

export interface Lo { ten: string; par: number; phat: [number, number]; lo: [number, number]; /** Bán kính vùng cỏ mịn quanh lỗ. */ r: number; cat: [x: number, z: number, r: number][] }
export const LO: Lo[] = [
  { ten: 'Cất cánh', par: 3, phat: [364, -301], lo: [420, -300], r: 7, cat: [[411, -306, 3]] },
  { ten: 'Lên đồi', par: 3, phat: [434, -302], lo: [488, -323], r: 7.5, cat: [[479, -315, 3.2], [495, -330, 3]] },
  { ten: 'Lưng trâu', par: 3, phat: [495, -340], lo: [440, -345], r: 7, cat: [[450, -339, 3.4]] },
  { ten: 'Đổ dốc', par: 3, phat: [428, -345], lo: [374, -333], r: 7, cat: [[383, -339, 3], [368, -326, 2.6]] },
  { ten: 'Băng đồng', par: 4, phat: [364, -318], lo: [462, -311], r: 6.5, cat: [[416, -318, 4], [453, -317, 2.8]] },
  { ten: 'Về nhà', par: 4, phat: [470, -304], lo: [383, -311], r: 7.5, cat: [[430, -308, 3.6], [392, -306, 2.8]] },
];
export const PAR = LO.reduce((s, l) => s + l.par, 0);
export const NHA_GON = { x: 352, z: -286, ry: Math.PI }, QUAY = { x: 356, z: -294.5 };
/** Cây trồng tay, tránh đường bóng. */
export const CAY_GON: [string, number, number][] = [
  ['cay-nhe-1', 392, -293], ['cay-nhe-2', 404, -311.5], ['cay-nhe-1', 444, -294], ['cay-nhe-2', 470, -294], ['thong', 500, -308], ['thong', 503, -318], ['thong', 478, -334], ['thong', 466, -332.5], ['cay-nhe-1', 455, -355], ['cay-nhe-2', 425, -355], ['thong', 410, -331],
  ['cay-nhe-1', 396, -346], ['cay-nhe-2', 380, -347], ['cay-nhe-1', 356, -336], ['cay-nhe-2', 350, -322], ['phuong-nhe', 346, -304], ['cay-nhe-1', 400, -325], ['cay-nhe-2', 444, -327], ['thong', 422, -329], ['phuong-nhe', 490, -300],
];
export type MatCo = 'phat' | 'min' | 'san' | 'cat' | 'ram';
const sat = (x: number, z: number, a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const SAN_RONG = 6.5;
/** Bóng đang nằm trên loại cỏ nào của lỗ `n`. */
export function matCo(n: number, x: number, z: number): MatCo {
  const l = LO[n]; for (const c of l.cat) if (Math.hypot(x - c[0], z - c[1]) < c[2]) return 'cat';
  return Math.hypot(x - l.lo[0], z - l.lo[1]) < l.r ? 'min' : Math.hypot(x - l.phat[0], z - l.phat[1]) < 2.5 ? 'phat' : sat(x, z, l.phat, l.lo) < SAN_RONG ? 'san' : 'ram';
}
export const TEN_CO: Record<MatCo, string> = { phat: 'bệ phát', min: 'cỏ mịn', san: 'đường bóng', cat: 'hố cát', ram: 'cỏ rậm' };
/** Lực cản khi lăn (m/s²), độ nảy, đất nghiêng kéo bóng mấy phần, và gậy ăn bóng mấy phần sức. */
const CO: Record<MatCo, { can: number; nay: number; doc: number; suc: number }> = { phat: { can: 2.4, nay: 0.36, doc: 0.55, suc: 1 }, min: { can: 1.25, nay: 0.24, doc: 0.3, suc: 1 }, san: { can: 2.4, nay: 0.36, doc: 0.55, suc: 1 }, cat: { can: 16, nay: 0.02, doc: 0, suc: 0.68 }, ram: { can: 5.6, nay: 0.24, doc: 0.4, suc: 0.86 } };
export interface Gay { ten: string; model: string; goc: number; v: number; /** Bay và lăn xa chừng bao nhiêu mét khi đánh hết sức. */ xa: number }
export const GAY: Gay[] = [
  { ten: 'Gậy phát', model: 'gay-phat', goc: 0.5, v: 30.5, xa: 97 }, { ten: 'Gậy sắt', model: 'gay-sat', goc: 0.74, v: 23.2, xa: 60 }, { ten: 'Gậy móc', model: 'gay-sat', goc: 1, v: 16.8, xa: 28 }, { ten: 'Gậy gạt', model: 'gay-gat', goc: 0, v: 7.6, xa: 23 },
];
/** Nên dùng gậy nào khi còn `d` mét. */
export const nenDung = (d: number, co: MatCo) => (co === 'min' ? 3 : d > 62 ? 0 : d > 30 ? 1 : 2);
export interface Bong { x: number; y: number; z: number; vx: number; vy: number; vz: number; bay: boolean; dung: boolean; vao: boolean }
export const datBong = (x: number, z: number): Bong => ({ x, z, y: bigHeight(x, z), vx: 0, vy: 0, vz: 0, bay: false, dung: true, vao: false });
/** Đánh bóng theo hướng `huong` với sức `suc` từ 0 tới 1. */
export function danh(b: Bong, n: number, gay: number, huong: number, suc: number) {
  const g = GAY[gay], v = g.v * suc * (gay === 3 ? 1 : CO[matCo(n, b.x, b.z)].suc), ngang = Math.cos(g.goc) * v;
  Object.assign(b, { vx: Math.sin(huong) * ngang, vz: Math.cos(huong) * ngang, vy: Math.sin(g.goc) * v, bay: g.goc > 0, dung: false, vao: false }); if (b.bay) b.y += 0.05;
}
/** Bóng ra ngoài sân: rơi xuống biển, ra đường băng hoặc đi quá xa. */
export const raNgoai = (x: number, z: number) => isWater(x, z) || roadGap(x, z) < 0 || z > -279 || z < -372 || x < 326 || x > 522;
/** Một bước của bóng. Trả về chuyện vừa xảy ra để phát tiếng. */
export function lan(b: Bong, n: number, dt: number, vuong?: (x: number, z: number, y: number) => [number, number]): 'cham' | 'vao' | 'cay' | null {
  if (b.dung) return null; let tin: 'cham' | 'vao' | 'cay' | null = null; const l = LO[n], buoc = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vz) * dt) / 0.12)), h = dt / buoc;
  for (let k = 0; k < buoc; k++) {
    b.x += b.vx * h; b.z += b.vz * h;
    if (vuong && b.y - bigHeight(b.x, b.z) < 3.4) { const [x, z] = vuong(b.x, b.z, b.y), ux = x - b.x, uz = z - b.z, m = Math.hypot(ux, uz); if (m > 1e-4) { b.x = x; b.z = z; const d = (b.vx * ux + b.vz * uz) / m; if (d < 0) { b.vx -= (1.45 * d * ux) / m; b.vz -= (1.45 * d * uz) / m; tin = 'cay'; } } }
    const dat = bigHeight(b.x, b.z), co = CO[matCo(n, b.x, b.z)], gx = (bigHeight(b.x + 0.3, b.z) - bigHeight(b.x - 0.3, b.z)) / 0.6, gz = (bigHeight(b.x, b.z + 0.3) - bigHeight(b.x, b.z - 0.3)) / 0.6;
    if (b.bay) {
      b.vy -= 9.8 * h; b.y += b.vy * h;
      if (b.y <= dat) {
        b.y = dat; const m = Math.hypot(gx, 1, gz), d = (-b.vx * gx + b.vy - b.vz * gz) / m;
        if (d < 0) { const q = (1 + co.nay) * d; b.vx += (q * gx) / m; b.vy -= q / m; b.vz += (q * gz) / m; b.vx *= co.nay < 0.1 ? 0.12 : 0.66; b.vz *= co.nay < 0.1 ? 0.12 : 0.66; tin ??= 'cham'; }
        if (b.vy < 1.1) { b.bay = false; b.vy = 0; }
      }
      continue;
    }
    b.y = dat; b.vx -= 9.8 * gx * co.doc * h; b.vz -= 9.8 * gz * co.doc * h;
    const v = Math.hypot(b.vx, b.vz), giam = co.can * h, xa = Math.hypot(b.x - l.lo[0], b.z - l.lo[1]);
    if (xa < 0.3 && v < 5.2) { Object.assign(b, { x: l.lo[0], z: l.lo[1], vx: 0, vz: 0, dung: true, vao: true }); return 'vao'; }
    if (v <= giam + 0.02 || (v < 0.14 && Math.hypot(gx, gz) * 9.8 * co.doc < co.can)) { b.vx = b.vz = 0; b.dung = true; return tin; }
    b.vx *= 1 - giam / v; b.vz *= 1 - giam / v;
  }
  return tin;
}
/** Điểm cả vòng sáu lỗ: ngang gậy chuẩn được 60. */
export const diemGon = (gay: number) => Math.max(5, 60 + (PAR - gay) * 8);
export const GON_THU = 60;
export function goiTen(gay: number, par: number) { const k = gay - par; return gay === 1 ? 'Một gậy vào lỗ!' : k <= -2 ? 'Đại bàng! Dưới chuẩn hai gậy' : k === -1 ? 'Chim non! Dưới chuẩn một gậy' : k === 0 ? 'Đúng gậy chuẩn' : `Hơn chuẩn ${k} gậy`; }
