import { GARA } from '../data/rong.ts';
import { XE, type XeId } from '../data/xe.ts';
import type { XeBody } from './xe.ts';

/** Xe hư và xe chìm: tính bằng số, không dùng Three.js. Độ bền từ 100 (mới) xuống 0 (chết máy). */

/** Loại xe biết hư: có máy, chạy trên cạn. Con vật, ván trượt, xích lô thì không. */
export const bietHu = (id: XeId) => XE[id].way === 'bo' && !XE[id].chan && XE[id].hum > 0;
/** Xe to thì lì đòn, xe nhỏ dễ hư. */
const cung = (id: XeId) => (XE[id].long >= 3 ? 0.55 : XE[id].half < 0.7 ? 1.3 : 1);
/** Tông với lực này (m/s lao thẳng vào) thì mất bao nhiêu độ bền. Quẹt nhẹ không sao. */
export const satThuong = (id: XeId, luc: number) => (bietHu(id) ? Math.max(0, luc - 5) * 1.15 * cung(id) : 0);
/** Rơi từ trên cao xuống. */
export const satThuongRoi = (id: XeId, luc: number) => (bietHu(id) ? Math.max(0, luc - 11) * 2.4 * cung(id) : 0);
/** Còn chạy được mấy phần tốc độ. */
export const conSuc = (ben: number) => (ben <= 0 ? 0 : ben >= 50 ? 1 : 0.55 + (ben / 50) * 0.45);
/** Tiền sửa cho phần đã hư (0 tới 100); xe vớt dưới nước lên thì cộng thêm công cẩu. */
export const VOT = 8;
export const giaSua = (id: XeId, hu: number) => (hu <= 0 ? 0 : Math.max(1, Math.ceil(((GARA.price[id] ?? 40) * 0.15 * Math.min(100, hu)) / 100)) + (hu >= 100 ? VOT : 0));

/** Nổi được mấy giây trước khi chìm: xe kín hơi thì lâu, xe hai bánh thì chìm liền. */
export const giayNoi = (id: XeId) => (XE[id].seat ? 0.7 : XE[id].long >= 3 ? 6.5 : 5);
export type Chim = 'noi' | 'chim' | 'day';
/**
 * Xe đang ở dưới nước: trôi theo đà, dập dềnh một lúc, chúi mũi rồi chìm hẳn xuống đáy.
 * `mat` là mặt nước, `day(x, z)` là đáy, `t` là số giây từ lúc rớt xuống.
 */
export function buocChim(b: XeBody, t: number, dt: number, mat: number, day: (x: number, z: number) => number): Chim {
  const gan = (a: number, c: number, k: number) => a + (c - a) * (1 - Math.exp(-k * dt));
  b.v *= Math.exp(-1.1 * dt); b.slip *= Math.exp(-2 * dt); b.steer = gan(b.steer, 0, 4); b.grounded = true;
  const x = b.x + (Math.sin(b.heading) * b.v + Math.cos(b.heading) * b.slip) * dt, z = b.z + (Math.cos(b.heading) * b.v - Math.sin(b.heading) * b.slip) * dt;
  // Trôi vướng bờ thì dừng lại.
  if (day(x, z) < Math.min(mat - 1, b.y + 0.3)) { b.x = x; b.z = z; } else b.v = b.slip = 0;
  const san = day(b.x, b.z), noi = giayNoi(b.id);
  if (t < noi) {
    b.vy = 0;
    b.y = Math.max(san, gan(b.y, mat - 0.6 - (t / noi) * 0.3 + Math.sin(t * 2.4) * 0.07, 3.2));
    b.pitch = gan(b.pitch, 0.06 + (t / noi) * 0.16, 2); b.roll = gan(b.roll, Math.sin(t * 1.7) * 0.05, 3);
    return 'noi';
  }
  b.vy = -Math.min(1.5, 0.35 + (t - noi) * 0.35);
  b.y += b.vy * dt;
  if (b.y > san + 0.02) { b.pitch = gan(b.pitch, 0.5, 0.9); b.roll = gan(b.roll, 0.14, 0.7); return 'chim'; }
  const f = 1.4, doc = Math.atan2(day(b.x - Math.sin(b.heading) * f, b.z - Math.cos(b.heading) * f) - day(b.x + Math.sin(b.heading) * f, b.z + Math.cos(b.heading) * f), f * 2);
  b.y = san; b.vy = b.v = b.slip = 0; b.pitch = gan(b.pitch, Math.max(-0.6, Math.min(0.6, doc)), 2); b.roll = gan(b.roll, 0.1, 2);
  return 'day';
}
