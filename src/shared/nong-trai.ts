import { AM, BOM_GIA, CAY, cayOf, giaNong, LUONG, LUONG_DAU, moGia } from '../data/nong-trai.ts';

/** Một luống đang trồng: `p` là số giây đã lớn tính tới lúc `at`, `am` là số giây còn đủ ẩm. */
export interface LuongTrong { c: string; p: number; am: number; at: number }
export interface VuonState { o: (LuongTrong | null)[]; mo: number; kho: Record<string, number>; gat: number; bom: boolean }
export type VuonCommand = { type: 'gieo'; o: number; c: string } | { type: 'tuoi'; /** -1 là trời mưa, ướt cả ruộng. */ o: number } | { type: 'gat'; o: number; vang: boolean } | { type: 'ban-nong'; c: string; cho: boolean } | { type: 'mo-luong' } | { type: 'mua-bom' };
export const VUON_TYPES = ['gieo', 'tuoi', 'gat', 'ban-nong', 'mo-luong', 'mua-bom'];

export const newVuon = (): VuonState => ({ o: LUONG.map(() => null), mo: LUONG_DAU, kho: {}, gat: 0, bom: false });
/** Đã lớn được bao nhiêu phần, 1 là chín. */
export const lonOf = (v: VuonState, q: LuongTrong, t: number) => { const c = cayOf(q.c)!, d = Math.max(0, t - q.at); return Math.min(1, (q.p + (v.bom ? d : Math.min(q.am, d))) / c.lon); };
export const khatOf = (v: VuonState, q: LuongTrong, t: number) => !v.bom && lonOf(v, q, t) < 1 && t - q.at >= q.am;
/** Còn bao nhiêu giây nữa chín nếu đủ nước. */
export const conOf = (v: VuonState, q: LuongTrong, t: number) => Math.ceil((1 - lonOf(v, q, t)) * cayOf(q.c)!.lon);

function tuoi(v: VuonState, i: number, t: number): boolean {
  const q = v.o[i]; if (!q || lonOf(v, q, t) >= 1) return false;
  const lon = cayOf(q.c)!.lon; q.p = lonOf(v, q, t) * lon; q.at = t; q.am = lon * AM; return true;
}
export function applyVuon(v: VuonState, c: VuonCommand, t: number, ngay: number, buy: (gia: number, ok: () => void) => number | null): number | null {
  const trong = (i: number) => Number.isInteger(i) && i >= 0 && i < v.mo;
  switch (c.type) {
    case 'gieo': { const q = cayOf(c.c); return !q || !trong(c.o) || v.o[c.o] ? null : buy(q.giong, () => { v.o[c.o] = { c: q.id, p: 0, am: q.lon * AM, at: t }; }); }
    case 'tuoi': if (c.o === -1) { let n = 0; for (let i = 0; i < v.mo; i++) n += +tuoi(v, i, t); return n ? 0 : null; } return trong(c.o) && tuoi(v, c.o, t) ? 0 : null;
    case 'gat': { const q = trong(c.o) ? v.o[c.o] : null; if (!q || lonOf(v, q, t) < 1) return null; v.o[c.o] = null; v.kho[q.c] = Math.min(999, (v.kho[q.c] ?? 0) + (c.vang ? 3 : 1)); v.gat++; return 0; }
    case 'ban-nong': { const n = v.kho[c.c] ?? 0; if (!cayOf(c.c) || !n) return null; delete v.kho[c.c]; return n * giaNong(ngay, c.c, c.cho); }
    case 'mo-luong': return v.mo >= LUONG.length ? null : buy(moGia(v.mo), () => { v.mo++; });
    case 'mua-bom': return v.bom ? null : buy(BOM_GIA, () => { for (const q of v.o) if (q) { q.p = lonOf(v, q, t) * cayOf(q.c)!.lon; q.at = t; } v.bom = true; });
  }
}
export function restoreVuon(raw: unknown): VuonState {
  const v = newVuon(), r = raw as Partial<VuonState> | null; if (!r || typeof r !== 'object') return v;
  const so = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (Number.isInteger(r.mo)) v.mo = Math.max(LUONG_DAU, Math.min(LUONG.length, r.mo!)); v.bom = r.bom === true; if (Number.isInteger(r.gat) && r.gat! >= 0) v.gat = r.gat!;
  if (Array.isArray(r.o)) for (let i = 0; i < v.mo; i++) { const q = r.o[i]; if (q && cayOf(q.c) && so(q.p) && so(q.am) && so(q.at)) v.o[i] = { c: q.c, p: q.p, am: q.am, at: q.at }; }
  if (r.kho && typeof r.kho === 'object') for (const c of CAY) { const n = r.kho[c.id]; if (Number.isInteger(n) && n > 0) v.kho[c.id] = Math.min(999, n); }
  return v;
}
