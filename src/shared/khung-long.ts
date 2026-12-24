import { field, type Sample } from './dia-hinh.ts';

// ===== KHAI QUẬT: hố 7 x 7 ô giấu bốn bộ hoá thạch, có hai mươi bốn nhát chổi =====
export const HO = 7, NHAT = 24;
export interface HoaThach { ten: string; model: string; dai: number }
export const HOA_THACH: HoaThach[] = [
  { ten: 'Sườn cổ dài', model: 'kl-manh-suon', dai: 4 }, { ten: 'Xương đùi ba sừng', model: 'kl-manh-xuong', dai: 3 }, { ten: 'Sọ thằn lằn bay', model: 'kl-manh-so', dai: 2 }, { ten: 'Ốc đá cổ', model: 'kl-manh-oc', dai: 2 },
];
export interface Ho { /** Ô nào giấu hoá thạch số mấy, -1 là đất trơn. */ an: number[]; dao: boolean[]; con: number; du: boolean[]; ngang: boolean[]; xong: boolean }
export function moiHo(rnd: () => number): Ho {
  for (;;) {
    const an: number[] = Array(HO * HO).fill(-1), ngang: boolean[] = []; let ok = true;
    HOA_THACH.forEach((h, i) => {
      for (let t = 0; t < 60; t++) {
        const n = rnd() < 0.5, x = Math.floor(rnd() * (HO - (n ? h.dai - 1 : 0))), y = Math.floor(rnd() * (HO - (n ? 0 : h.dai - 1))), o = Array.from({ length: h.dai }, (_, k) => (y + (n ? 0 : k)) * HO + x + (n ? k : 0));
        // Hai bộ không nằm sát nhau để lời mách không gây rối.
        if (o.some((q) => ke(q).some((e) => an[e] >= 0) || an[q] >= 0)) continue;
        for (const q of o) an[q] = i; ngang[i] = n; return;
      }
      ok = false;
    });
    if (ok) return { an, dao: Array(HO * HO).fill(false), con: NHAT, du: HOA_THACH.map(() => false), ngang, xong: false };
  }
}
/** Tám ô quanh ô `o`. */
export function ke(o: number): number[] { const x = o % HO, y = Math.floor(o / HO), r: number[] = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < HO && y + b >= 0 && y + b < HO) r.push((y + b) * HO + x + a); return r; }
/** Số ô hoá thạch nằm quanh một ô đất trơn. */
export const mach = (h: Ho, o: number) => ke(o).filter((e) => h.an[e] >= 0).length;
export function quet(h: Ho, o: number): 'cu' | 'dat' | 'manh' | 'du' {
  if (h.xong || h.dao[o]) return 'cu'; h.dao[o] = true; h.con--; const i = h.an[o]; let k: 'dat' | 'manh' | 'du' = i < 0 ? 'dat' : 'manh';
  if (i >= 0 && h.an.every((a, q) => a !== i || h.dao[q])) { h.du[i] = true; k = 'du'; }
  if (h.du.every(Boolean) || h.con <= 0) h.xong = true; return k;
}
/** Tối đa 100: mười điểm mỗi bộ trọn vẹn, bốn điểm mỗi mảnh, mỗi nhát còn dư hai điểm. */
export const diemHo = (h: Ho) => Math.min(100, h.du.filter(Boolean).length * 10 + h.an.filter((a, q) => a >= 0 && h.dao[q]).length * 4 + (h.du.every(Boolean) ? h.con * 2 : 0));

// ===== SAFARI CHẠY TRỐN BẠO CHÚA =====
let vong: { s: number[]; p: Sample[]; dai: number } | null = null;
/** Đường safari khép kín, nối bốn khúc đường quanh thung lũng. */
function duong() {
  if (vong) return vong; const p: Sample[] = [], ten = ['kl1', 'kl2', 'kl3', 'kl4'];
  for (let i = 0; i < 4; i++) { const r = field().roads.find((q) => q.a === ten[i] && q.b === ten[(i + 1) % 4])!; p.push(...r.line.slice(0, -1)); }
  const s = [0]; for (let i = 1; i <= p.length; i++) { const a = p[i - 1], b = p[i % p.length]; s.push(s[i - 1] + Math.hypot(b.x - a.x, b.z - a.z)); }
  return (vong = { s, p, dai: s[p.length] });
}
const tho = (s: number): [number, number] => { const v = duong(), q = ((s % v.dai) + v.dai) % v.dai; let a = 0, b = v.p.length; while (b - a > 1) { const m = (a + b) >> 1; if (v.s[m] <= q) a = m; else b = m; } const k = (q - v.s[a]) / (v.s[a + 1] - v.s[a] || 1), c = v.p[a], d = v.p[(a + 1) % v.p.length]; return [c.x + (d.x - c.x) * k, c.z + (d.z - c.z) * k]; };
const muot = (s: number): [number, number] => { let x = 0, z = 0; for (let i = -3; i <= 3; i++) { const [a, b] = tho(s + i * 2.4); x += a / 7; z += b / 7; } return [x, z]; };
export const daiSafari = () => duong().dai;
export function choSafari(s: number, lech = 0) { const [x, z] = muot(s), [a, b] = muot(s + 1.5), [c, d] = muot(s - 1.5), l = Math.hypot(a - c, b - d) || 1, tx = (a - c) / l, tz = (b - d) / l; return { x: x - tz * lech, z: z + tx * lech, ry: Math.atan2(tx, tz) }; }

export type Can = 'go' | 'da' | 'thit' | 'gio';
export interface Vat { s: number; lech: number; k: Can; an: boolean }
export const VONG_CHAY = 1.6, RONG = 2.7;
export interface Chay { s: number; v: number; lech: number; /** Bạo chúa cách đuôi xe bao xa. */ gap: number; thit: number; mang: number; cham: number; nhai: number; bom: number; t: number; vat: Vat[]; dai: number; xong: 0 | 1 | -1; va: number }
/** Rải chướng ngại: mỗi chặng 17 m có một cụm, luôn chừa một lối đi. */
export function moiChay(rnd: () => number): Chay {
  const dai = daiSafari() * VONG_CHAY, vat: Vat[] = [];
  for (let s = 55, i = 0; s < dai - 25; s += 17 - Math.min(4, i * 0.12), i++) { const lan = Math.floor(rnd() * 3) - 1, k = i % 5 === 3 ? 'thit' : i % 7 === 5 ? 'gio' : rnd() < 0.5 ? 'go' : 'da'; vat.push({ s, lech: lan * 2, k, an: false }); if (k !== 'thit' && k !== 'gio' && i > 6 && rnd() < 0.55) vat.push({ s: s + rnd() * 2, lech: (((lan + 2) % 3) - 1) * 2, k: rnd() < 0.5 ? 'go' : 'da', an: false }); }
  return { s: 0, v: 0, lech: 0, gap: 16, thit: 1, mang: 3, cham: 0, nhai: 0, bom: 0, t: 0, vat, dai, xong: 0, va: 0 };
}
export const NHANH = 15;
export function buocChay(c: Chay, lai: number, nem: boolean, dt: number): Can | 'nem' | 'ngoam' | 'dich' | 'thua' | null {
  if (c.xong) return null; c.t += dt; let k: Can | 'nem' | 'ngoam' | 'dich' | 'thua' | null = null;
  c.cham = Math.max(0, c.cham - dt); c.nhai = Math.max(0, c.nhai - dt); c.bom = Math.max(0, c.bom - dt);
  const muon = c.cham > 0 ? 7 : c.bom > 0 ? NHANH + 6 : NHANH; c.v += (muon - c.v) * Math.min(1, dt * (c.v > muon ? 6 : 1.8)); c.s += c.v * dt; c.lech = Math.max(-RONG, Math.min(RONG, c.lech + lai * 6.4 * dt));
  if (nem && c.thit > 0 && c.nhai <= 0) { c.thit--; c.nhai = 2.6; k = 'nem'; }
  // Bạo chúa chạy nhanh dần, đang nhai thịt thì chậm lại; ngoạm trúng một cái là xe mất một miếng.
  const rex = c.nhai > 0 ? 9 : 14.6 + Math.min(1.3, c.t * 0.03); c.gap = Math.min(30, c.gap + (c.v - rex) * dt);
  if (c.gap < 2.2) { c.mang--; c.va++; c.gap = 13; c.cham = 0; c.bom = 1.4; k = 'ngoam'; if (c.mang <= 0) { c.xong = -1; return 'thua'; } }
  for (const o of c.vat) if (!o.an && Math.abs(o.s - c.s) < 1.7 && Math.abs(o.lech - c.lech) < (o.k === 'go' ? 1.45 : 1.3)) { o.an = true; k = o.k; if (o.k === 'thit') c.thit = Math.min(3, c.thit + 1); else if (o.k === 'gio') c.bom = 2; else if (c.bom < 0.6) c.cham = 0.85; else k = null; }
  if (c.s >= c.dai) { c.xong = 1; return 'dich'; } return k;
}
/** Về tới cổng: 55 điểm, cộng số mạng còn và khoảng cách bỏ xa; hụt giữa đường thì tính theo quãng đã chạy. */
export const diemChay = (c: Chay) => (c.xong > 0 ? Math.min(100, Math.round(55 + c.mang * 10 + Math.max(0, c.gap) * 0.6)) : Math.round((c.s / c.dai) * 50));
