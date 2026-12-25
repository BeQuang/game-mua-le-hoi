import type { Part } from '../core/models';

/** Cây được rắc lá thật khi đứng gần; dừa, cỏ, thông đã có lá riêng. */
const CO_TAN = /^(cay-(nhe-)?\d|cay-(da|ban|bang|cho|gao|lon)|phuong|co-thu|dao$|mai$|bui-\d|tre|luong-che|bmt-ca-phe)/;
/** Luống chè, bụi cà phê: có hàng trăm bụi nên chỉ rắc lá khi thật gần. */
export const nhoLa = (name: string) => /^(luong|bmt)/.test(name);
const nho = new Map<string, Part>();
/** Màu lá hay hoa (không phải thân cây). */
const laLa = (r: number, g: number, b: number) => g > r * 1.04 || r > g * 2.2 || (r > 0.35 && (g > b * 2.2 || b > g * 1.05));

/**
 * Rắc lá lên mặt tán cây: mỗi lá là một hình thoi hai tam giác, chĩa ra ngoài và lệch màu nhau chút ít.
 * Nhờ vậy tán hết trơn như quả bóng mà không cần ảnh trong suốt. Trả về null nếu cây không có tán.
 */
export function tanLa(name: string, parts: Part[]): Part | null {
  if (!CO_TAN.test(name)) return null;
  const co = nho.get(name); if (co) return co;
  const mat: { p: Float32Array; n: Float32Array; c: Float32Array; i: [number, number, number]; s: number }[] = []; let tong = 0;
  for (const { position: p, normal: n, color: c, index } of parts) for (let k = 0; k < index.length; k += 3) {
    const i = [index[k], index[k + 1], index[k + 2]] as [number, number, number], mau = (e: number) => (c[i[0] * 3 + e] + c[i[1] * 3 + e] + c[i[2] * 3 + e]) / 3;
    if (!laLa(mau(0), mau(1), mau(2))) continue;
    const [a, b, d] = i.map((v) => v * 3), ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2];
    tong += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; mat.push({ p, n, c, i, s: tong });
  }
  if (!mat.length) return null;
  let hat = 7; const rnd = () => { hat = (hat * 16807) % 2147483647; return hat / 2147483647; };
  // Cây to thì lá to hơn, để số lá không phình theo.
  const so = Math.round(Math.min(nhoLa(name) ? 220 : name.startsWith('cay-da') ? 2600 : 620, Math.max(120, tong * 9))), dai = Math.min(0.95, Math.max(0.2, Math.sqrt(tong / so) * 1.25)), P = new Float32Array(so * 12), N = new Float32Array(so * 12), C = new Float32Array(so * 12), I = new Uint32Array(so * 6);
  for (let q = 0; q < so; q++) {
    const can = ((q + rnd()) / so) * tong; let lo = 0, hi = mat.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (mat[m].s < can) lo = m + 1; else hi = m; }
    const { p, n, c, i } = mat[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const tron = (a: Float32Array, e: number) => a[i[0] * 3 + e] * (1 - u - v) + a[i[1] * 3 + e] * u + a[i[2] * 3 + e] * v;
    const nx = tron(n, 0), ny = tron(n, 1), nz = tron(n, 2), l = Math.hypot(nx, ny, nz) || 1, m = [nx / l, ny / l, nz / l];
    // Hướng lá: phần lớn nằm theo mặt tán, chĩa ra ngoài và rủ xuống một chút.
    let t = [rnd() - 0.5, rnd() - 0.62, rnd() - 0.5]; const d = t[0] * m[0] + t[1] * m[1] + t[2] * m[2]; t = t.map((e, k) => e - m[k] * d); const tl = Math.hypot(...t) || 1, ngoai = 0.25 + rnd() * 0.6;
    t = t.map((e, k) => e / tl + m[k] * ngoai); const w = [t[1] * m[2] - t[2] * m[1], t[2] * m[0] - t[0] * m[2], t[0] * m[1] - t[1] * m[0]], wl = Math.hypot(...w) || 1;
    const L = dai * (0.7 + rnd() * 0.6), W = L * (name.startsWith('tre') ? 0.13 : 0.27), sang = 0.72 + rnd() * 0.75, vang = 1 + (rnd() - 0.4) * 0.3;
    for (let k = 0; k < 4; k++) {
      const doc = [-0.15, 0.42, 1, 0.42][k] * L, ngang = [0, W, 0, -W][k], o = q * 12 + k * 3;
      for (let e = 0; e < 3; e++) { P[o + e] = tron(p, e) + t[e] * doc + (w[e] / wl) * ngang; N[o + e] = m[e]; C[o + e] = Math.min(1, tron(c, e) * sang * (k === 2 ? 1.25 : k ? 1 : 0.7) * (e ? 1 : vang)); }
    }
    I.set([0, 1, 2, 0, 2, 3].map((e) => e + q * 4), q * 6);
  }
  const la: Part = { slot: 'goc', lop: 0, position: P, normal: N, color: C, index: I };
  nho.set(name, la);
  return la;
}
