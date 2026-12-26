import { noise, smooth } from './dia-hinh.ts';

/** Mặt Trăng: một vùng đất riêng lơ lửng rất cao trên góc biển vắng, nên dùng chung được luật đi lại. Ở trên mức `CAO_VU_TRU` là coi như ngoài không gian. */
export const TRANG = { x: -720, z: 740, y: 600, r: 150 }, CAO_VU_TRU = 400;
/** Bãi đáp, trạm, xe, pha lê: toạ độ tính từ tâm. */
export const BAI_DAP = { x: TRANG.x, z: TRANG.z + 62 }, TRAM = { x: TRANG.x, z: TRANG.z - 6 };
const HO: [number, number, number, number][] = [[-62, 34, 24, 7], [58, 26, 18, 5], [-48, -58, 30, 9], [64, -62, 26, 8], [10, -96, 17, 5], [-104, -10, 15, 4.5], [104, -14, 16, 5], [-24, 96, 13, 3.5], [44, 92, 15, 4], [-86, 78, 12, 3.5]];
export const PHA_LE: [number, number][] = [[-62, 34], [58, 26], [-48, -58], [64, -62], [10, -96], [-104, -10], [104, -14], [-24, 96], [44, 92], [-86, 78]].map(([x, z]) => [TRANG.x + x, TRANG.z + z]);
export const PHA_LE_XU = 6, PHA_LE_DU = 60, VE_TAU = 15;

function raw(x: number, z: number) {
  const dx = x - TRANG.x, dz = z - TRANG.z, d = Math.hypot(dx, dz);
  let y = noise(x * 0.021 + 9, z * 0.021) * 8 + noise(x * 0.08, z * 0.08 + 4) * 1.6;
  // Miệng hố: lòng chảo, gờ nhô cao quanh miệng.
  for (const [cx, cz, r, deep] of HO) { const q = Math.hypot(dx - cx, dz - cz) / r; if (q < 1.6) y += q < 1 ? -deep * (1 - q * q) + deep * 0.3 * q ** 4 : deep * 0.3 * (1 - (q - 1) / 0.6) ** 2; }
  for (const [p, r] of [[TRAM, 24], [BAI_DAP, 11]] as const) y += (5 - y) * (1 - smooth(Math.hypot(x - p.x, z - p.z), r, r + 14));
  return TRANG.y + y + smooth(d, 116, 158) * 44;
}
const O = 2, N = (TRANG.r + 20) / O * 2 + 1, X0 = TRANG.x - TRANG.r - 20, Z0 = TRANG.z - TRANG.r - 20;
let grid: Float32Array | undefined;
/** Lưới độ cao dùng chung cho hình vẽ và bước chân. */
export function luoiTrang() { if (!grid) { grid = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = raw(X0 + i * O, Z0 + j * O); } return { y: grid, n: N, o: O, x0: X0, z0: Z0 }; }
export function caoTrang(x: number, z: number): number | null {
  const u = (x - X0) / O, v = (z - Z0) / O, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return null;
  const { y } = luoiTrang(), fx = u - i, fz = v - j, q = j * N + i, a = y[q], b = y[q + 1], c = y[q + N], d = y[q + N + 1];
  return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
