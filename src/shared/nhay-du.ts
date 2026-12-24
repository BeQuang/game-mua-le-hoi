import { BAI_DAP } from '../data/nhay-du.ts';

export const CAO = 400, VONG = 10, TU_BUNG = 62;
export interface Nhay { bai: number; x: number; y: number; z: number; h: number; v: number; vy: number; pha: 'roi' | 'du' | 'dat'; vong: { x: number; y: number; z: number; an: boolean; qua: boolean }[]; n: number; t: number; /** Bung dù ở cao bao nhiêu mét so với đất. */ mo: number; tu: boolean; em: boolean; xa: number }
const gan = (a: number, b: number, k: number) => a + (b - a) * k;
/** Sáu vòng khói uốn lượn từ chỗ thả xuống tới lúc nên bung dù. */
export function moiNhay(bai: number, rnd: () => number = Math.random): Nhay {
  const b = BAI_DAP[bai], sx = b.x - Math.sin(b.h) * 215, sz = b.z - Math.cos(b.h) * 215, a0 = rnd() * 6.28;
  return { bai, x: sx, y: CAO, z: sz, h: b.h, v: 14, vy: -3, pha: 'roi', n: 0, t: 0, mo: 0, tu: false, em: false, xa: 0, vong: Array.from({ length: 6 }, (_, i) => { const d = 36 + i * 19, l = (Math.sin(a0 + i * 0.85) - Math.sin(a0)) * 13; return { x: sx + Math.sin(b.h) * d + Math.cos(b.h) * l, y: CAO - 52 - i * 38, z: sz + Math.cos(b.h) * d - Math.sin(b.h) * l, an: false, qua: false }; }) };
}
export interface PhimDu { trai: boolean; phai: boolean; toi: boolean; ham: boolean; bung: boolean }
/** Một bước nhảy; `dat` là cao độ mặt đất hoặc mặt nước ngay bên dưới. */
export function buocNhay(g: Nhay, p: PhimDu, dat: number, dt: number): 'vong' | 'hut' | 'bung' | 'dap' | null {
  if (g.pha === 'dat') return null; let k: 'vong' | 'hut' | 'bung' | 'dap' | null = null; g.t += dt; const du = g.pha === 'du', b = BAI_DAP[g.bai], y0 = g.y;
  g.h += (+p.trai - +p.phai) * (du ? 1.15 : 1.5) * dt; const [v, vy] = du ? (p.ham ? [3.5, -3.4] : p.toi ? [13.5, -8.5] : [9.5, -5.6]) : p.toi ? [22, -40] : p.ham ? [4, -21] : [13, -27];
  g.v = gan(g.v, v, 1 - Math.exp(-1.7 * dt)); g.vy = gan(g.vy, vy, 1 - Math.exp(-(du ? 1.9 : 1.1) * dt)); g.x += (Math.sin(g.h) * g.v + (du ? b.gio[0] : 0)) * dt; g.z += (Math.cos(g.h) * g.v + (du ? b.gio[1] : 0)) * dt; g.y += g.vy * dt;
  for (const q of g.vong) if (!q.qua && y0 >= q.y && g.y < q.y) { q.qua = true; if (Math.hypot(q.x - g.x, q.z - g.z) < VONG) { q.an = true; g.n++; k = 'vong'; } else k = 'hut'; }
  const cao = g.y - dat; if (!du && ((p.bung && g.t > 1) || cao < TU_BUNG)) { g.pha = 'du'; g.mo = cao; g.tu = !p.bung; return 'bung'; }
  if (cao <= 0) { g.y = dat; g.pha = 'dat'; g.em = -g.vy < 4.4; g.xa = Math.hypot(g.x - b.x, g.z - b.z); return 'dap'; } return k;
}
/** Vòng khói 30, đáp gần tâm 55, đáp êm 10, tự tay bung dù thấp hơn 130 mét 5. */
export const diemNhay = (g: Nhay) => (g.pha !== 'dat' ? 0 : Math.round(g.n * 5 + 55 * Math.max(0, 1 - Math.max(0, g.xa - 1.2) / 28) + (g.em ? 10 : 0) + (!g.tu && g.mo < 130 ? 5 : 0)));
