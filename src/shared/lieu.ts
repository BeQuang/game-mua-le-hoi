/** Điểm liều khi lái xe: trôi bánh, lách sát xe khác, bay xa. Nối các pha liên tiếp thì hệ số nhân tăng, đụng xe thì mất hết. */
export interface Lieu { diem: number; lan: number; con: number; troi: number; nghi: number; bay: number; pha: string }
export interface XeLieu { slip: number; v: number; datDuoc: boolean; dung: boolean; sat: boolean }
export type PhaLieu = { k: 'sat' } | { k: 'bay'; giay: number } | { k: 'chot'; diem: number; nhan: number } | { k: 'mat'; diem: number } | null;
export const NOI = 2.2, NHAN_CAO = 6;
export const moiLieu = (): Lieu => ({ diem: 0, lan: 0, con: 0, troi: 0, nghi: 1, bay: 0, pha: '' });
export const nhanLieu = (g: Lieu) => Math.min(NHAN_CAO, 1 + Math.floor(g.lan / 2));
export const dangTroi = (q: XeLieu) => q.datDuoc && Math.abs(q.v) > 6 && Math.abs(q.slip) > 2.4;
export function buocLieu(g: Lieu, q: XeLieu, dt: number): PhaLieu {
  let k: PhaLieu = null;
  if (q.dung) { const diem = Math.round(g.diem) * nhanLieu(g); Object.assign(g, moiLieu()); return diem >= 60 ? { k: 'mat', diem } : null; }
  if (dangTroi(q)) {
    // Quay vòng tròn mãi một chỗ thì điểm nguội dần, phải thả ra rồi vào cua khác.
    const truoc = Math.floor(g.troi / 1.2), nguoi = g.troi < 3 ? 1 : g.troi < 6 ? 0.35 : 0; g.troi += dt; g.nghi = 0; g.diem += Math.min(16, Math.abs(q.slip)) * 9 * nguoi * dt;
    if (nguoi) { g.con = NOI; g.pha = 'Trôi bánh'; if (g.troi < 3.7 && Math.floor(g.troi / 1.2) > truoc) g.lan++; }
  } else if ((g.nghi += dt) > 0.9) g.troi = 0;
  if (!q.datDuoc) g.bay += dt; else { if (g.bay > 0.45) { g.diem += Math.min(4, g.bay) * 180; g.lan++; g.con = NOI; g.pha = 'Bay xa'; k = { k: 'bay', giay: g.bay }; } g.bay = 0; }
  if (q.sat) { g.diem += 120; g.lan++; g.con = NOI; g.pha = 'Lách sát xe'; k = { k: 'sat' }; }
  if (g.con > 0 && q.datDuoc && !dangTroi(q) && (g.con -= dt) <= 0) { const diem = Math.round(g.diem), nhan = nhanLieu(g), nguoi = { troi: g.troi, nghi: g.nghi }; Object.assign(g, moiLieu(), nguoi); return diem >= 60 ? { k: 'chot', diem: diem * nhan, nhan } : null; }
  return k;
}
/** Điểm của lượt thi 75 giây: 5000 điểm liều là trọn 100. */
export const diemThi = (tong: number) => Math.min(100, Math.round(tong / 50));
