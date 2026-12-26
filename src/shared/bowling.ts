/** BOWLING BA LÀN: bóng và ky là đĩa tròn trượt trên làn, tính theo bước cố định. Không dùng Three.js. x ngang làn, z từ vạch ném (0) chạy vào ky. */
export const LAN = { rong: 0.62, r: 0.108, ky: 0.06, dau: 15.6, dai: 17, het: 17.4, buoc: 1 / 400, v: [6.5, 13] as const, nang: 4.6, luot: 5 };
export interface Dia { x: number; z: number; vx: number; vz: number }
export interface Ky extends Dia { nga: boolean; /** Hướng ngã, để vẽ. */ huong: number; t: number }
export interface Lan { bong: Dia & { mang: boolean; xoay: number; lan: number }; ky: Ky[]; t: number }
const BUOC_X = 0.305;
export const xepKy = (): Ky[] => Array.from({ length: 4 }, (_, h) => Array.from({ length: h + 1 }, (_, j) => ({ x: (j - h / 2) * BUOC_X, z: LAN.dau + h * BUOC_X * 0.866, vx: 0, vz: 0, nga: false, huong: 0, t: 0 }))).flat();
/** Ném: chỗ đứng x, góc lệch (rad), lực 0..1, xoáy -1..1. */
export function nem(ky: Ky[], x: number, goc: number, luc: number, xoay: number): Lan { const v = LAN.v[0] + (LAN.v[1] - LAN.v[0]) * luc; return { bong: { x, z: 0, vx: Math.sin(goc) * v, vz: Math.cos(goc) * v, mang: false, xoay, lan: 0 }, ky, t: 0 }; }
const cham = (a: Dia, b: Dia, ra: number, rb: number, ma: number, mb: number, nay: number) => {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), l = ra + rb; if (d >= l || d === 0) return 0; const nx = dx / d, nz = dz / d, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, s = ma + mb;
  a.x -= nx * (l - d) * (mb / s); a.z -= nz * (l - d) * (mb / s); b.x += nx * (l - d) * (ma / s); b.z += nz * (l - d) * (ma / s); if (v <= 0) return 0; const j = ((1 + nay) * v) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * nx; a.vz -= (j / ma) * nz; b.vx += (j / mb) * nx; b.vz += (j / mb) * nz; return v;
};
/** Đi một khoảng thời gian; trả về cú chạm mạnh nhất để phát tiếng. */
export function buocLan(l: Lan, dt: number): number {
  let to = 0; const b = l.bong, h = LAN.buoc;
  for (let n = Math.round(dt / h); n > 0; n--) {
    l.t += h; if (b.z < LAN.het) { b.x += b.vx * h; b.z += b.vz * h; b.lan += (b.vz * h) / LAN.r; if (!b.mang && b.z > 6) b.vx += b.xoay * h * 0.95; if (!b.mang && Math.abs(b.x) > LAN.rong && b.z < LAN.dau - 0.3) { b.mang = true; b.vx = 0; b.x = Math.sign(b.x) * 0.78; } }
    for (const [i, k] of l.ky.entries()) {
      if (k.nga && k.t > 1.2) continue; if (k.nga) k.t += h; const v = Math.hypot(k.vx, k.vz); if (v) { k.x += k.vx * h; k.z += k.vz * h; const q = Math.max(0, v - 3.2 * h) / v; k.vx *= q; k.vz *= q; if (Math.abs(k.x) > 0.95) { k.x = Math.sign(k.x) * 0.95; k.vx *= -0.35; } }
      if (!b.mang && b.z < LAN.het) to = Math.max(to, cham(b, k, LAN.r, k.nga ? 0.07 : LAN.ky, LAN.nang, 1.5, 0.55));
      for (let j = i + 1; j < l.ky.length; j++) { const m = l.ky[j]; if ((k.vx || k.vz || m.vx || m.vz) && !(m.nga && m.t > 1.2)) to = Math.max(to, cham(k, m, k.nga ? 0.1 : LAN.ky, m.nga ? 0.1 : LAN.ky, 1.5, 1.5, 0.5) * 0.6); }
      if (!k.nga && Math.hypot(k.vx, k.vz) > 0.32) { k.nga = true; k.huong = Math.atan2(k.vx, k.vz); }
    }
  }
  return to;
}
/** Cú ném đã xong: bóng qua hết ky và ky đã nằm yên. */
export const xongLan = (l: Lan) => (l.bong.z >= LAN.het && l.ky.every((k) => !k.nga || k.t > 1.2 || Math.hypot(k.vx, k.vz) < 0.05)) || l.t > 9;

/** Sổ điểm: danh sách số ky đổ mỗi cú. Lượt cuối được thêm cú khi đổ hết. */
export interface So { luot: number; cu: 0 | 1 | 2; /** Ky còn đứng trước cú tới. */ con: number; xong: boolean; o: { cu: number[]; tong: number | null }[] }
export function soDiem(nem: number[], N = LAN.luot): So {
  const o: So['o'] = []; let i = 0, tong = 0, ngung = false;
  for (let f = 0; f < N; f++) {
    if (i >= nem.length) return { luot: f, cu: 0, con: 10, xong: false, o }; const cuoi = f === N - 1, a = nem[i], b = nem[i + 1], c = nem[i + 2], strike = a === 10, spare = !strike && a + (b ?? 0) === 10, can = strike || spare ? 3 : 2, du = nem.length - i >= can;
    if (du && !ngung) tong += a + b + (can === 3 ? c : 0); else ngung = true; const dung = cuoi ? nem.slice(i) : strike ? [a] : nem.slice(i, i + 2); o.push({ cu: dung, tong: du && !ngung ? tong : null });
    if (cuoi) { if (du) return { luot: f, cu: 2, con: 0, xong: true, o }; const n = dung.length as 1 | 2, con = n === 1 ? (strike ? 10 : 10 - a) : strike ? (b === 10 ? 10 : 10 - b) : 10; return { luot: f, cu: n, con, xong: false, o }; }
    if (!strike && b === undefined) return { luot: f, cu: 1, con: 10 - a, xong: false, o }; i += strike ? 1 : 2;
  }
  return { luot: N, cu: 0, con: 0, xong: true, o };
}
export const tongDiem = (nem: number[]) => soDiem(nem).o.reduce((s, q) => q.tong ?? s, 0);
