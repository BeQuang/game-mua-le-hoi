import { regionAt, ROAD } from '../data/the-gioi.ts';
import { bigHeight, field } from './dia-hinh.ts';
import { HC } from './hoi-cho.ts';

/** RƯỚC KHÁCH VỀ HỘI: lái xe loa dạo phố, bà con nghe nhạc thì nối đuôi nhảy theo sau xe, chở về cổng hội chợ. Không dùng Three.js. */
export const CONG_HC = { x: HC.x, z: HC.z - 27, r: 11 }, GIAY_RUOC = 210, NHOM = 10, MOI_NHOM = 3;
/** Nghe nhạc xa bao nhiêu mét, người nối đuôi chạy nhanh nhất bao nhiêu, tụt lại bao xa thì thôi không theo nữa. */
export const NGHE = 9, CHAY_THEO = 10, DUT = 16, DUOI = 5.2, CACH = 1.25, XE_LOA_DIEM = 60;
export interface CumKhach { x: number; z: number; ry: number }
let san: CumKhach[] | undefined;
/** Mười cụm bà con đứng ở lề đường quanh hội chợ, cách nhau đủ xa. */
export function cumKhach(): CumKhach[] {
  if (san) return san; const o: CumKhach[] = [];
  const ung = field().roads.flatMap((r) => r.line.filter((_, i) => i % 8 === 4).map((p) => { const s = r.id % 2 ? 1 : -1, l = Math.hypot(p.tx, p.tz) || 1, g = r.w / 2 + Math.max(1.4, ROAD[r.kind].walk * 0.5); return { x: p.x - (p.tz / l) * g * s, z: p.z + (p.tx / l) * g * s, ry: Math.atan2((p.tz / l) * s, (-p.tx / l) * s) }; }))
    .filter((p) => { const d = Math.hypot(p.x - HC.x, p.z - HC.z); return d > 55 && d < 330 && bigHeight(p.x, p.z) > 0.6 && regionAt(p.x, p.z) && p.x < 520; }).sort((a, b) => Math.hypot(a.x - HC.x, a.z - HC.z) - Math.hypot(b.x - HC.x, b.z - HC.z));
  for (const p of ung) if (o.length < NHOM && o.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 58)) o.push(p);
  return (san = o);
}
/** Dấu bánh xe: đuôi người đi đúng theo vệt này. */
export class Vet {
  private d: { x: number; z: number; s: number }[] = [];
  s = 0;
  them(x: number, z: number) { const l = this.d.at(-1); if (!l) { this.d.push({ x, z, s: 0 }); return; } const g = Math.hypot(x - l.x, z - l.z); if (g < 0.35) return; this.s = l.s + g; this.d.push({ x, z, s: this.s }); if (this.d.length > 700) this.d.shift(); }
  /** Chỗ trên vệt đã đi được quãng `s`. */
  tai(s: number): [number, number, number] | null {
    const d = this.d; if (d.length < 2) return null; let i = d.length - 1; while (i > 1 && d[i - 1].s > s) i--; const a = d[i - 1], b = d[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))); return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, Math.atan2(b.x - a.x, b.z - a.z)];
  }
}
export const diemRuoc = (ve: number, con: number) => ve * 4 + (ve >= NHOM * MOI_NHOM ? 20 + Math.floor(Math.max(0, con) / 5) : 0);
