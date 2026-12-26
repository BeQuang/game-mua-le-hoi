/** BIDA LỖ TÁM BÓNG: luật bi lăn, luật chơi và người máy. Tính theo bước cố định nên hai máy cùng một cú đánh thì ra cùng kết quả. Không dùng Three.js. */
export const BAN = { dai: 1.27, rong: 0.635, r: 0.034, /** Tốc độ cú đánh mạnh nhất (m/s). */ v: 5.2, can: 0.52, buoc: 1 / 300 };
export const LO_BAN: [number, number, number][] = [[-1.285, -0.65, 0.074], [1.285, -0.65, 0.074], [-1.285, 0.65, 0.074], [1.285, 0.65, 0.074], [0, -0.675, 0.066], [0, 0.675, 0.066]];
export interface Bi { x: number; z: number; vx: number; vz: number; /** Đã bao vào lỗ. */ roi: boolean }
/** Bi 0 là bi trắng, 1 tới 7 bi trơn, 8 bi đen, 9 tới 15 bi khoang. */
export type Nhom = 'tron' | 'khoang';
export interface VanBida { bi: Bi[]; luot: 0 | 1; nhom: [Nhom | null, Nhom | null]; thang: 0 | 1 | null; vua: string; /** Mấy cú đánh đã qua. */ so: number }
export interface KetCu { cham: number | null; roi: number[]; bang: boolean }
export const nhomCua = (i: number): Nhom | null => (i > 0 && i < 8 ? 'tron' : i > 8 ? 'khoang' : null);

export function xepBan(luot: 0 | 1 = 0): VanBida {
  const bi: Bi[] = Array.from({ length: 16 }, () => ({ x: 0, z: 0, vx: 0, vz: 0, roi: false })), thu = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15], d = BAN.r * 2 + 0.0006; let k = 0;
  bi[0].x = -0.7; for (let h = 0; h < 5; h++) for (let j = 0; j <= h; j++) Object.assign(bi[thu[k++]], { x: 0.6 + h * d * 0.8661, z: (j - h / 2) * d });
  return { bi, luot, nhom: [null, null], thang: null, vua: '', so: 0 };
}
export const danhBi = (v: VanBida, goc: number, suc: number) => { const b = v.bi[0]; b.vx = Math.sin(goc) * BAN.v * suc; b.vz = Math.cos(goc) * BAN.v * suc; };
export const dangLan = (v: VanBida) => v.bi.some((b) => !b.roi && (b.vx !== 0 || b.vz !== 0));

/** Một bước cố định của cả bàn; ghi vào `k` chuyện đã xảy ra. Trả về độ mạnh của cú chạm to nhất để phát tiếng. */
export function buocBida(bi: Bi[], k: KetCu): number {
  const h = BAN.buoc, r = BAN.r; let to = 0;
  for (const [i, b] of bi.entries()) {
    if (b.roi) continue; const v = Math.hypot(b.vx, b.vz); if (!v) continue;
    b.x += b.vx * h; b.z += b.vz * h; const q = Math.max(0, v - BAN.can * h) / v; if (v < 0.012) b.vx = b.vz = 0; else { b.vx *= q; b.vz *= q; }
    let mieng = false;
    for (const [lx, lz, lr] of LO_BAN) { const d = Math.hypot(b.x - lx, b.z - lz); if (d < lr) { b.roi = true; b.vx = b.vz = 0; k.roi.push(i); mieng = true; break; } if (d < lr + 0.03) mieng = true; }
    if (mieng) continue;
    if (Math.abs(b.x) > BAN.dai - r) { b.x = Math.sign(b.x) * (BAN.dai - r); to = Math.max(to, Math.abs(b.vx) * 0.4); b.vx *= -0.78; k.bang = true; }
    if (Math.abs(b.z) > BAN.rong - r) { b.z = Math.sign(b.z) * (BAN.rong - r); to = Math.max(to, Math.abs(b.vz) * 0.4); b.vz *= -0.78; k.bang = true; }
  }
  for (let i = 0; i < 16; i++) {
    const a = bi[i]; if (a.roi) continue;
    for (let j = i + 1; j < 16; j++) {
      const b = bi[j]; if (b.roi || (!a.vx && !a.vz && !b.vx && !b.vz)) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * r * r || !d2) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ho = (2 * r - d) / 2; a.x -= nx * ho; a.z -= nz * ho; b.x += nx * ho; b.z += nz * ho;
      const p = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (i === 0 && k.cham === null) k.cham = j; if (p <= 0) continue;
      const q = p * 0.975; a.vx -= q * nx; a.vz -= q * nz; b.vx += q * nx; b.vz += q * nz; to = Math.max(to, p);
    }
  }
  return to;
}
export const conLai = (v: VanBida, ben: 0 | 1) => { const n = v.nhom[ben]; return n ? v.bi.filter((b, i) => !b.roi && nhomCua(i) === n).length : 7; };
/** Bi mà bên `ben` được phép chạm trước. */
export const duocDanh = (v: VanBida, ben: 0 | 1) => v.bi.map((_, i) => i).filter((i) => i && !v.bi[i].roi && (v.nhom[ben] ? (conLai(v, ben) ? nhomCua(i) === v.nhom[ben] : i === 8) : i !== 8));
/** Đặt lại bi trắng ở chỗ trống gần vạch phát. */
export function datTrang(v: VanBida) { const b = v.bi[0]; for (let k = 0; k < 60; k++) { const x = -0.7 + (k % 6) * 0.06, z = Math.ceil(k / 12) * 0.1 * (k % 2 ? 1 : -1); if (v.bi.every((q, i) => !i || q.roi || Math.hypot(q.x - x, q.z - z) > BAN.r * 2.2)) { Object.assign(b, { x, z, vx: 0, vz: 0, roi: false }); return; } } }
/** Bi đã dừng hết: xét luật, đổi lượt nếu cần. */
export function xetCu(v: VanBida, k: KetCu, truoc: number[]) {
  const t = v.luot, kia = (1 - t) as 0 | 1, bao = k.roi.filter((i) => i), chet = k.roi.includes(0), saiBi = k.cham === null || !truoc.includes(k.cham), loi = chet || saiBi; v.so++;
  if (bao.includes(8)) { v.thang = !loi && truoc.length === 1 && truoc[0] === 8 ? t : kia; v.vua = v.thang === t ? 'Bi đen vào lỗ!' : 'Bi đen vào sai lúc'; if (chet) v.bi[0].roi = true; return; }
  if (!v.nhom[0] && !loi && v.so > 1) { const dau = bao.find((i) => nhomCua(i)); if (dau) { v.nhom[t] = nhomCua(dau); v.nhom[kia] = nhomCua(dau) === 'tron' ? 'khoang' : 'tron'; } }
  const an = bao.some((i) => (v.nhom[t] ? nhomCua(i) === v.nhom[t] : true));
  if (loi) { v.vua = chet ? 'Bi trắng bao lỗ, mất lượt' : k.cham === null ? 'Không chạm bi nào, mất lượt' : 'Chạm nhầm bi, mất lượt'; datTrang(v); v.luot = kia; } else if (an) v.vua = 'Vào lỗ, được đánh tiếp'; else { v.vua = 'Đổi lượt'; v.luot = kia; }
}
/** Có bi nào chắn đường từ (x, z) tới (u, w) không, trừ các bi trong `bo`. */
function vuong(v: VanBida, x: number, z: number, u: number, w: number, bo: number[]) {
  const dx = u - x, dz = w - z, l = Math.hypot(dx, dz) || 1e-6; return v.bi.some((b, i) => { if (b.roi || bo.includes(i)) return false; const t = ((b.x - x) * dx + (b.z - z) * dz) / l; return t > 0 && t < l + BAN.r && Math.abs((b.x - x) * dz - (b.z - z) * dx) / l < BAN.r * 1.98; });
}
/** Người máy chọn cú đánh: tìm bi dễ vào lỗ nhất. `run` là độ run tay, `xx` là hàm ngẫu nhiên. */
export function mayDanh(v: VanBida, run: number, xx: () => number): { goc: number; suc: number } {
  const c = v.bi[0], cho = duocDanh(v, v.luot); let hay = { diem: -9, goc: 0, suc: 0.5 }; if (!v.so) return { goc: Math.PI / 2 + (xx() - 0.5) * 0.02, suc: 0.96 };
  for (const i of cho) for (const [lx, lz] of LO_BAN) {
    const b = v.bi[i], mx = lx * 0.985, mz = lz * 0.985, dx = mx - b.x, dz = mz - b.z, d = Math.hypot(dx, dz), gx = b.x - (dx / d) * BAN.r * 2, gz = b.z - (dz / d) * BAN.r * 2, ex = gx - c.x, ez = gz - c.z, e = Math.hypot(ex, ez), cos = (ex * dx + ez * dz) / (e * d || 1);
    if (cos < 0.22 || vuong(v, b.x, b.z, mx, mz, [0, i]) || vuong(v, c.x, c.z, gx, gz, [0, i])) continue;
    const diem = cos * 1.6 - d * 0.35 - e * 0.25 - (lz && !lx && Math.abs(dx) > Math.abs(dz) * 1.4 ? 0.8 : 0); if (diem > hay.diem) hay = { diem, goc: Math.atan2(ex, ez), suc: Math.min(0.9, 0.24 + (d / Math.max(0.35, cos) + e) * 0.17) };
  }
  if (hay.diem < -8) { const gan = cho.map((i) => ({ b: v.bi[i], i })).sort((a, b) => +vuong(v, c.x, c.z, a.b.x, a.b.z, [0, a.i]) - +vuong(v, c.x, c.z, b.b.x, b.b.z, [0, b.i]) || Math.hypot(a.b.x - c.x, a.b.z - c.z) - Math.hypot(b.b.x - c.x, b.b.z - c.z))[0]; if (gan) hay = { diem: 0, goc: Math.atan2(gan.b.x - c.x, gan.b.z - c.z), suc: 0.5 }; }
  return { goc: hay.goc + (xx() + xx() - 1) * run, suc: hay.suc * (0.94 + xx() * 0.12) };
}
/** Đường ngắm: bi trắng đi tới đâu thì chạm, và bi bị chạm văng hướng nào. */
export function ngam(v: VanBida, goc: number): { x: number; z: number; bi: number | null; hx: number; hz: number } {
  const c = v.bi[0], dx = Math.sin(goc), dz = Math.cos(goc); let t = 9, bi: number | null = null;
  for (const [i, b] of v.bi.entries()) { if (!i || b.roi) continue; const ex = b.x - c.x, ez = b.z - c.z, doc = ex * dx + ez * dz, ngang = Math.abs(ex * dz - ez * dx); if (doc <= 0 || ngang >= 2 * BAN.r) continue; const s = doc - Math.sqrt(4 * BAN.r * BAN.r - ngang * ngang); if (s < t) { t = s; bi = i; } }
  const bx = dx > 0 ? (BAN.dai - BAN.r - c.x) / dx : dx < 0 ? (-BAN.dai + BAN.r - c.x) / dx : 9, bz = dz > 0 ? (BAN.rong - BAN.r - c.z) / dz : dz < 0 ? (-BAN.rong + BAN.r - c.z) / dz : 9; if (Math.min(bx, bz) < t) { t = Math.min(bx, bz); bi = null; }
  const x = c.x + dx * t, z = c.z + dz * t, b = bi === null ? null : v.bi[bi], l = b ? Math.hypot(b.x - x, b.z - z) || 1 : 1; return { x, z, bi, hx: b ? (b.x - x) / l : 0, hz: b ? (b.z - z) / l : 0 };
}
/** Điểm một ván: thắng được 50, mỗi bi đối thủ còn trên bàn thêm 7. */
export const diemBida = (v: VanBida, ben: 0 | 1) => (v.thang === ben ? 50 + conLai(v, (1 - ben) as 0 | 1) * 7 : Math.max(0, 7 - conLai(v, ben)) * 4);
