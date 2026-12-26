import { noise, smooth } from './dia-hinh.ts';

/** Hang Sơn Đoòng: cả một thế giới ngầm. Giống Mặt Trăng, hang là vùng riêng đặt tít trên cao (trên mức `CAO_HANG`) nên dùng chung luật đi lại, người chơi chỉ vào được qua cửa hang. Không dùng Three.js. */
export const HANG = { x: 850, z: 190, y: 1200 }, CAO_HANG = 1000;
/** Cửa hang ngoài đời, ở Thánh địa Mỹ Sơn. */
export const CUA = { x: -275, z: -254, ry: 0 };
export interface Phong { id: string; ten: string; x: number; z: number; r: number; /** Độ cao nền so với gốc. */ y: number; /** Trần cao bao nhiêu mét. */ cao: number }
const p = (id: string, ten: string, x: number, z: number, r: number, y: number, cao: number): Phong => ({ id, ten, x: HANG.x + x, z: HANG.z + z, r, y: HANG.y + y, cao });
export const PHONG: Phong[] = [
  p('cua', 'Cửa Hang Gió Lùa', 0, 112, 17, 0, 15), p('song', 'Sông Ngầm', 4, 46, 27, -5, 23), p('rung', 'Hố Sụt Có Rừng', -44, -6, 31, 1, 60),
  p('dan', 'Phòng Đàn Đá', 47, 8, 20, -2, 19), p('phale', 'Vườn Pha Lê', 44, -56, 23, -8, 19), p('rong', 'Điện Rồng Đá', -8, -84, 31, -11, 36),
];
export const phongOf = (id: string) => PHONG.find((q) => q.id === id)!;
/** Lối nối các phòng: hai đầu, bề rộng nửa, các chỗ uốn ở giữa. */
const LOI: [string, string, number, [number, number][]][] = [
  ['cua', 'song', 6, [[-9, 90]]], ['song', 'rung', 7, [[-20, 26]]], ['song', 'dan', 6, [[30, 30]]], ['dan', 'phale', 5.5, [[58, -24]]], ['phale', 'rong', 7, [[20, -72]]], ['rung', 'rong', 6.5, [[-46, -48]]],
];
interface Ong { ax: number; az: number; bx: number; bz: number; r: number; ay: number; by: number; cao: number }
const ONG: Ong[] = LOI.flatMap(([a, b, r, giua]) => {
  const A = phongOf(a), B = phongOf(b), d = [[A.x, A.z], ...giua.map(([x, z]) => [HANG.x + x, HANG.z + z]), [B.x, B.z]], far = [0];
  for (let i = 1; i < d.length; i++) far.push(far[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
  const y = (k: number) => A.y + (B.y - A.y) * smooth(k / far.at(-1)!, 0.2, 0.8);
  return d.slice(1).map((q, i) => ({ ax: d[i][0], az: d[i][1], bx: q[0], bz: q[1], r, ay: y(far[i]), by: y(far[i + 1]), cao: 8.5 }));
});
/** Mỗi điểm trong hang: cách vách bao xa (âm là trong đá), nền và trần ở đâu. Chỗ các phòng giáp nhau thì trộn mềm. */
function tinh(x: number, z: number): { vach: number; nen: number; tran: number } {
  const lum = noise(x * 0.09, z * 0.09) * 1.8; let vach = -99, s = 0, nen = 0, tran = 0;
  const gop = (d: number, y: number, cao: number, w: number) => { if (d > vach) vach = d; const k = Math.max(0.0001, smooth(d, -5, w)) ** 2; s += k; nen += y * k; tran += cao * k; };
  for (const q of PHONG) { const d = q.r + lum - Math.hypot(x - q.x, z - q.z); gop(d, q.y, q.cao, q.r * 0.5); }
  for (const o of ONG) { const dx = o.bx - o.ax, dz = o.bz - o.az, t = Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz))), d = o.r + lum * 0.6 - Math.hypot(x - o.ax - dx * t, z - o.az - dz * t); gop(d, o.ay + (o.by - o.ay) * t, o.cao, o.r * 0.8); }
  nen /= s; tran /= s;
  const mep = Math.max(0, Math.min(1, vach / Math.min(12, 3 + tran * 0.35)));
  let y = nen + noise(x * 0.12 + 5, z * 0.12) * 0.7 + (1 - Math.min(1, Math.max(0, vach) / 4)) ** 2 * 1.3;
  // Lòng sông ngầm chảy ngang phòng, nước ngập tới gối.
  y -= 1.5 * smooth(3.4 - Math.abs(x - LONG_SONG(z)), 0, 2.4) * smooth(26 - Math.hypot(x - PHONG[1].x, z - PHONG[1].z), 0, 6);
  return { vach, nen: y, tran: y + 0.4 + tran * Math.sqrt(Math.max(0, 1 - (1 - mep) ** 2)) + (vach > 3 ? noise(x * 0.16, z * 0.16 + 8) * Math.min(2, tran * 0.12) : 0) };
}
/** Sông uốn theo hướng nam bắc: hoành độ của tim sông ở mỗi z. */
export const LONG_SONG = (z: number) => HANG.x + 14 + Math.sin((z - HANG.z) * 0.13) * 4;
export const MAT_SONG = HANG.y - 5.65;

const O = 2, X0 = HANG.x - 92, Z0 = HANG.z - 126, NX = 92, NZ = 133;
let luoi: { vach: Float32Array; nen: Float32Array; tran: Float32Array } | undefined;
export function luoiHang() {
  if (!luoi) { luoi = { vach: new Float32Array(NX * NZ), nen: new Float32Array(NX * NZ), tran: new Float32Array(NX * NZ) }; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = tinh(X0 + i * O, Z0 + j * O), k = j * NX + i; luoi.vach[k] = q.vach; luoi.nen[k] = q.nen; luoi.tran[k] = q.tran; } }
  return { ...luoi, nx: NX, nz: NZ, o: O, x0: X0, z0: Z0 };
}
function lay(a: 'vach' | 'nen' | 'tran', x: number, z: number): number | null {
  const u = (x - X0) / O, v = (z - Z0) / O, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return null;
  const g = luoiHang()[a], fx = u - i, fz = v - j, q = j * NX + i; return (g[q] * (1 - fx) + g[q + 1] * fx) * (1 - fz) + (g[q + NX] * (1 - fx) + g[q + NX + 1] * fx) * fz;
}
/** Nền hang; ngoài lưới thì null. */
export const nenHang = (x: number, z: number) => lay('nen', x, z);
export const tranHang = (x: number, z: number) => lay('tran', x, z) ?? HANG.y;
/** Cách vách bao xa, âm là đã vào trong đá. */
export const cachVach = (x: number, z: number) => lay('vach', x, z) ?? -99;
/** Đẩy ra khỏi vách: trả về chỗ gần nhất còn cách vách `r` mét. */
export function trongHang(x: number, z: number, r = 0.9): [number, number] {
  for (let i = 0; i < 6; i++) {
    const d = cachVach(x, z); if (d >= r) return [x, z]; if (d < -40) return [phongOf('cua').x, phongOf('cua').z];
    const gx = cachVach(x + 0.5, z) - cachVach(x - 0.5, z), gz = cachVach(x, z + 0.5) - cachVach(x, z - 0.5), l = Math.hypot(gx, gz) || 1; x += (gx / l) * (r - d + 0.02); z += (gz / l) * (r - d + 0.02);
  }
  return [x, z];
}
/** Đang đứng ở phòng nào; ở trong lối đi thì không thuộc phòng nào. */
export const phongAt = (x: number, z: number) => PHONG.find((q) => Math.hypot(x - q.x, z - q.z) < q.r) ?? null;

/** Nhũ vàng giấu trong hang: chỗ đứng để gõ lấy. */
export const NHU: [number, number][] = ([[8, 118], [-10, 88], [-12, 60], [26, 58], [-60, 10], [-32, -28], [-66, -16], [58, 16], [60, -26], [52, -68], [30, -46], [-34, -92], [16, -98], [-2, -110]] as const).map(([x, z]) => trongHang(HANG.x + x, HANG.z + z, 2.2));
export const NHU_XU = 5, NHU_DU = 60;

/** Đàn đá năm thanh trong Phòng Đàn Đá: nghe tiếng vọng rồi gõ lại cho đúng. */
export const DAN = { x: HANG.x + 41, z: HANG.z - 3, thanh: 5, dau: 3, toi: 9 };
/** Dãy nốt của ván này: mỗi lượt dài thêm một nốt, hai nốt liền nhau không trùng. */
export function dayNot(rnd: () => number = Math.random): number[] { const o: number[] = []; while (o.length < DAN.toi) { const n = Math.floor(rnd() * DAN.thanh); if (n !== o.at(-1)) o.push(n); } return o; }
export const diemDan = (dung: number) => (dung < DAN.dau ? 0 : (dung - DAN.dau + 1) * 12 + (dung >= DAN.toi ? 16 : 0));
