/** Đổi ngày âm lịch Việt Nam sang dương lịch (thuật toán Hồ Ngọc Đức, múi giờ +7). */
const TZ = 7 / 24;
const RAD = Math.PI / 180;
const DAY = 864e5;

const toJd = (d: number, m: number, y: number) => {
  const a = Math.floor((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3;
  return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
};
const fromJd = (jd: number) => new Date(1970, 0, 1 + jd - 2440588);

/** Ngày (Julius) của lần trăng non thứ k kể từ 1/1/1900. */
function newMoon(k: number) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, s = Math.sin;
  const J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s((166.56 + 132.87 * T - 0.009173 * T2) * RAD);
  const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * RAD;
  const P = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * RAD;
  const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * RAD;
  const c = (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(P) + 0.0161 * s(2 * P) - 0.0004 * s(3 * P)
    + 0.0104 * s(2 * F) - 0.0051 * s(M + P) - 0.0074 * s(M - P) + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M)
    - 0.0006 * s(2 * F + P) + 0.001 * s(2 * F - P) + 0.0005 * s(2 * P + M);
  const dt = -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(J + c - dt + 0.5 + TZ);
}

/** Cung hoàng đạo (0-11) của mặt trời vào đầu ngày jd. */
function sunSegment(jd: number) {
  const T = (jd - 2451545.5 - TZ) / 36525, T2 = T * T;
  const M = (357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2) * RAD;
  let L = 280.46645 + 36000.76983 * T + 0.0003032 * T2 + (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.00029 * Math.sin(3 * M);
  L -= 360 * Math.floor(L / 360);
  return Math.floor(L / 30);
}

/** Ngày đầu tháng 11 âm lịch của năm y (tháng chứa đông chí). */
function month11(y: number) {
  const k = Math.floor((toJd(31, 12, y) - 2415021) / 29.530588853), n = newMoon(k);
  return sunSegment(n) >= 9 ? newMoon(k - 1) : n;
}

/** Ngày d tháng m (không nhuận) năm âm lịch y. */
export function lunarToSolar(d: number, m: number, y: number): Date {
  const a = month11(m < 11 ? y - 1 : y), b = month11(m < 11 ? y : y + 1);
  const k = Math.floor(0.5 + (a - 2415021.076998695) / 29.530588853);
  let off = m < 11 ? m + 1 : m - 11;
  if (b - a > 365) {
    // Năm có tháng nhuận: tìm tháng không chứa trung khí.
    let i = 1, arc = sunSegment(newMoon(k + 1)), last: number;
    do { last = arc; i++; arc = sunSegment(newMoon(k + i)); } while (arc !== last && i < 14);
    if (off >= i - 1) off++;
  }
  return fromJd(newMoon(k + off) + d - 1);
}

const midnight = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate());
export const daysBetween = (from: Date, to: Date) => Math.round((midnight(to).getTime() - midnight(from).getTime()) / DAY);

function firstUpcoming(today: Date, make: (year: number) => Date): Date {
  for (let y = today.getFullYear() - 1; ; y++) { const d = make(y); if (daysBetween(today, d) >= 0) return d; }
}
export const nextSolar = (d: number, m: number, today: Date) => firstUpcoming(today, (y) => new Date(y, m - 1, d));
export const nextLunar = (d: number, m: number, today: Date) => firstUpcoming(today, (y) => lunarToSolar(d, m, y));
