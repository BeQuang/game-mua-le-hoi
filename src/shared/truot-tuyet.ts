import { CAN_TUYET, CONG_TUYET, DUONG_TUYET, MO_NHAY, TT } from '../data/truot-tuyet.ts';

const G = 9.8, kep = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Đường cong trơn qua các điểm, chia sẵn mỗi mét một mẫu. */
const MAU = (() => {
  const P = DUONG_TUYET, tho: number[][] = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 40; j++) { const t = j / 40, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; tho.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } tho.push([...P[P.length - 1]]);
  const o = [tho[0]]; let du = 0; for (let i = 1; i < tho.length; i++) { const a = tho[i - 1], b = tho[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); let q = 1 - du; while (q <= l) { o.push(a.map((v, k) => v + ((b[k] - v) * q) / l)); q++; } du = l - (q - 1); } return o;
})();
export const DAI_TUYET = MAU.length - 1;
/** Mô nhảy: lên thoai thoải tám mét rồi hụt xuống. */
const mo = (s: number) => { for (const m of MO_NHAY) if (s > m - 8 && s <= m) return 1.5 * (0.5 - 0.5 * Math.cos(((s - m + 8) / 8) * Math.PI * 0.66)); return 0; };
/** Điểm trên mặt tuyết: quãng đường `s`, lệch phải `l`; `ry` là hướng xuống dốc. */
export function choTuyet(s: number, l = 0): { x: number; y: number; z: number; ry: number } {
  const q = kep(s, 0, DAI_TUYET - 0.001), i = Math.floor(q), f = q - i, a = MAU[i], b = MAU[i + 1], c = MAU[Math.max(0, i - 3)], d = MAU[Math.min(DAI_TUYET, i + 4)], ry = Math.atan2(d[0] - c[0], d[2] - c[2]);
  return { x: a[0] + (b[0] - a[0]) * f - Math.cos(ry) * l, y: a[1] + (b[1] - a[1]) * f + mo(s), z: a[2] + (b[2] - a[2]) * f + Math.sin(ry) * l, ry };
}
const goc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export interface Lao { s: number; l: number; y: number; /** Hướng ván so với đường, dương là quẹo trái. */ h: number; v: number; vy: number; bay: number; xoay: number; can: number; nam: number; t: number; te: number; cong: (0 | 1 | -1)[]; tro: number; cuoi: string; nga: number; xong: boolean; nghieng: number }
export const moiLao = (): Lao => ({ s: 6, l: 0, y: choTuyet(6).y, h: 0, v: 4, vy: 0, bay: 0, xoay: 0, can: 0, nam: 0, t: 0, te: 0, cong: CONG_TUYET.map(() => 0), tro: 0, cuoi: '', nga: 0, xong: false, nghieng: 0 });
export interface PhimTuyet { trai: boolean; phai: boolean; khom: boolean; ham: boolean; nhay: boolean; nam: boolean }
export type SuKien = 'cong' | 'hut' | 'bay' | 'dap' | 'tro' | 'te' | 'dich' | null;
export function buocLao(g: Lao, p: PhimTuyet, dt: number): SuKien {
  if (g.xong) return null; g.t += dt; let k: SuKien = null; const te = (loi: string): SuKien => { g.te = 1.3; g.nga++; g.cuoi = loi; g.bay = g.xoay = g.can = g.nam = 0; g.vy = 0; return 'te'; };
  if (g.te > 0) { if ((g.te -= dt) <= 0) { g.v = 6; g.h = 0; g.l = kep(g.l, -4, 4); g.s += 2; g.y = choTuyet(g.s).y; } return null; }
  const lai = +p.trai - +p.phai, s0 = g.s, cu = choTuyet(g.s);
  if (!g.bay) {
    const doc = (cu.y - choTuyet(g.s - 0.8).y) / 0.8 * Math.cos(g.h); g.h = kep(g.h + lai * (p.ham ? 2.4 : p.khom ? 1.1 : 1.7) * dt, -1.35, 1.35);
    g.v += (-G * doc * (p.khom ? 1.5 : 1.15) - 0.25 - (p.khom ? 0.0042 : 0.0058) * g.v * g.v - (lai ? 0.8 : 0) - (p.ham ? 9 : 0)) * dt; g.v = Math.max(4, g.v); g.vy = doc * g.v; if (p.nhay) { g.vy += 4.2; g.y += 0.05; g.bay = 0.001; k = 'bay'; }
  } else { g.bay += dt; g.vy -= G * dt; g.can += (lai * 5.8 - g.can) * Math.min(1, dt * 10); g.xoay += g.can * dt; if (p.nam) g.nam += dt; }
  g.s += Math.cos(g.h) * g.v * dt; g.l -= Math.sin(g.h) * g.v * dt; const moi = choTuyet(g.s); g.h -= goc(moi.ry - cu.ry); g.nghieng += (lai * kep(g.v / 18, 0, 1) * 0.55 - g.nghieng) * Math.min(1, dt * 7);
  if (g.bay) {
    g.y += g.vy * dt; if (g.y <= moi.y) {
      const vong = Math.round(g.xoay / Math.PI), lech = Math.abs(g.xoay - vong * Math.PI), lau = g.bay; g.y = moi.y; g.bay = 0; k = 'dap'; if (Math.abs(g.l) > TT.nua) return te('Văng khỏi đường mây!'); if (lau > 0.3 && lech > 1.05) return te('Đáp ngang ván!');
      const d = Math.abs(vong) * 3 + Math.min(4, Math.round(g.nam * 5)); if (d) { g.tro += d; g.cuoi = [vong ? `Xoay ${Math.abs(vong) * 180}` : '', g.nam > 0.1 ? 'Nắm ván' : ''].filter(Boolean).join(' + '); k = 'tro'; } g.xoay = g.can = g.nam = 0;
    }
  } else { const roi = g.y + g.vy * dt; if (roi > moi.y + 0.12) { g.bay = 0.001; g.y = roi; k = 'bay'; } else g.y = moi.y; if (Math.abs(g.l) > TT.nua) return te('Văng khỏi đường mây!'); }
  if (g.y < moi.y + 1.3) for (const [s, l] of CAN_TUYET) if (s0 < s && g.s >= s && Math.abs(g.l - l) < 0.85) { g.s = s + 0.5; return te('Ôm người tuyết!'); }
  CONG_TUYET.forEach(([s, l], i) => { if (!g.cong[i] && s0 < s && g.s >= s) { g.cong[i] = Math.abs(g.l - l) < TT.rong ? 1 : -1; k = g.cong[i] === 1 ? 'cong' : 'hut'; } });
  if (g.s >= DAI_TUYET - 8) { g.xong = true; k = 'dich'; } return k;
}
/** Mười cổng 60 điểm, nhanh tới 22, nhào lộn tới 18, mỗi lần té trừ 3. */
export const diemLao = (g: Lao) => (!g.xong ? 0 : kep(Math.round(g.cong.filter((c) => c === 1).length * 6 + kep((52 - g.t) * 1.2, 0, 22) + Math.min(18, g.tro) - g.nga * 3), 0, 100));
