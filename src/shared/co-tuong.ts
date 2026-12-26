/** CỜ TƯỚNG: luật đi quân và máy đánh cờ. Bàn 9 x 10, ô (x, y) là số y * 9 + x, y = 9 là hàng dưới cùng của bên Đỏ. Quân Đỏ là số dương, Đen là số âm. */
export const TUONG = 1, SI = 2, TINH = 3, MA = 4, XE = 5, PHAO = 6, TOT = 7;
export const TEN = ['', 'Tướng', 'Sĩ', 'Tượng', 'Mã', 'Xe', 'Pháo', 'Tốt'];
export type Ban = Int8Array;
export type Nuoc = number; // từ * 100 + tới
export const tu = (m: Nuoc) => Math.floor(m / 100), toi = (m: Nuoc) => m % 100;

export function banMoi(): Ban {
  const b = new Int8Array(90), hang = [XE, MA, TINH, SI, TUONG, SI, TINH, MA, XE];
  hang.forEach((q, x) => { b[x] = -q; b[81 + x] = q; });
  for (const x of [1, 7]) { b[2 * 9 + x] = -PHAO; b[7 * 9 + x] = PHAO; }
  for (let x = 0; x < 9; x += 2) { b[3 * 9 + x] = -TOT; b[6 * 9 + x] = TOT; }
  return b;
}
const THANG = [[1, 0], [-1, 0], [0, 1], [0, -1]], CHEO = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Nước đi theo luật từng quân, chưa xét có bị hở mặt tướng hay không. */
function nuocTho(b: Ban, ben: 1 | -1, chiAn = false): Nuoc[] {
  const out: Nuoc[] = [];
  for (let i = 0; i < 90; i++) {
    const q = b[i] * ben; if (q <= 0) continue;
    const x = i % 9, y = (i / 9) | 0, them = (X: number, Y: number) => { const o = Y * 9 + X, c = b[o] * ben; if (c <= 0 && (!chiAn || c < 0)) out.push(i * 100 + o); };
    const cung = (X: number, Y: number) => X > 2 && X < 6 && (ben > 0 ? Y > 6 && Y < 10 : Y >= 0 && Y < 3);
    if (q === TUONG) for (const [a, c] of THANG) { if (cung(x + a, y + c)) them(x + a, y + c); }
    else if (q === SI) for (const [a, c] of CHEO) { if (cung(x + a, y + c)) them(x + a, y + c); }
    else if (q === TINH) for (const [a, c] of CHEO) { const X = x + a * 2, Y = y + c * 2; if (X >= 0 && X < 9 && (ben > 0 ? Y > 4 && Y < 10 : Y >= 0 && Y < 5) && !b[(y + c) * 9 + x + a]) them(X, Y); }
    else if (q === MA) for (const [a, c] of THANG) { const cx = x + a, cy = y + c; if (cx < 0 || cx > 8 || cy < 0 || cy > 9 || b[cy * 9 + cx]) continue; for (const s of [-1, 1]) { const X = x + a * 2 + (a ? 0 : s), Y = y + c * 2 + (c ? 0 : s); if (X >= 0 && X < 9 && Y >= 0 && Y < 10) them(X, Y); } }
    else if (q === XE || q === PHAO) for (const [a, c] of THANG) {
      let X = x + a, Y = y + c, ngoi = false;
      for (; X >= 0 && X < 9 && Y >= 0 && Y < 10; X += a, Y += c) {
        const o = b[Y * 9 + X];
        if (!o) { if (!ngoi && !chiAn) out.push(i * 100 + Y * 9 + X); continue; }
        if (q === XE) { if (o * ben < 0) out.push(i * 100 + Y * 9 + X); break; }
        if (ngoi) { if (o * ben < 0) out.push(i * 100 + Y * 9 + X); break; }
        ngoi = true;
      }
    } else { const Y = y - ben; if (Y >= 0 && Y < 10) them(x, Y); if (ben > 0 ? y < 5 : y > 4) { if (x > 0) them(x - 1, y); if (x < 8) them(x + 1, y); } }
  }
  return out;
}
/** Bên này có đang bị chiếu không (kể cả hai tướng nhìn thẳng mặt nhau). */
export function biChieu(b: Ban, ben: 1 | -1): boolean {
  const k = b.indexOf(TUONG * ben); if (k < 0) return true;
  const x = k % 9;
  for (let y = ((k / 9) | 0) - ben; y >= 0 && y < 10; y -= ben) { const o = b[y * 9 + x]; if (o) { if (o === -TUONG * ben) return true; break; } }
  return nuocTho(b, -ben as 1 | -1, true).some((m) => toi(m) === k);
}
export function di(b: Ban, m: Nuoc): number { const a = tu(m), c = toi(m), an = b[c]; b[c] = b[a]; b[a] = 0; return an; }
export function luiLai(b: Ban, m: Nuoc, an: number) { b[tu(m)] = b[toi(m)]; b[toi(m)] = an; }
/** Mọi nước hợp lệ. Hết nước là thua (chiếu bí hoặc bí nước đều thua). */
export const nuocDi = (b: Ban, ben: 1 | -1) => nuocTho(b, ben).filter((m) => { const an = di(b, m), ok = !biChieu(b, ben); luiLai(b, m, an); return ok; });

const GIA = [0, 10000, 200, 200, 420, 950, 470, 100];
/** Thế đứng: quân ra giữa và tiến lên thì tốt hơn, tốt qua sông đáng giá gấp đôi. */
function theDung(q: number, x: number, y: number): number {
  const giua = 4 - Math.abs(x - 4), len = 9 - y;
  return q === TOT ? (len > 4 ? 90 + giua * 10 - (len === 9 ? 60 : 0) : len === 4 ? 12 : 0) : q === MA ? giua * 6 + Math.min(len, 6) * 5 - (x === 0 || x === 8 ? 20 : 0) : q === XE ? giua * 3 + (len > 0 ? 14 : 0) + (len > 4 ? 10 : 0) : q === PHAO ? giua * 6 : q === TUONG ? -len * 20 : q === SI || q === TINH ? giua * 2 : 0;
}
const diem = (b: Ban, ben: 1 | -1) => { let s = 0; for (let i = 0; i < 90; i++) { const q = b[i]; if (q > 0) s += GIA[q] + theDung(q, i % 9, (i / 9) | 0); else if (q < 0) s -= GIA[-q] + theDung(-q, 8 - (i % 9), 9 - ((i / 9) | 0)); } return s * ben; };

/** Máy nghĩ một nước. `sau` là số nước tính trước, `han` là thời gian nghĩ tối đa (mili giây), `lo` là độ hay đi nhầm. */
export function mayDanh(b: Ban, ben: 1 | -1, sau: number, han = 350, lo = 0, may = Math.random): Nuoc | null {
  const het = Date.now() + han, ds = nuocDi(b, ben); let dem = 0, dung = false;
  if (!ds.length) return null;
  const xep = (l: Nuoc[]) => l.map((m) => [m, b[toi(m)] ? GIA[Math.abs(b[toi(m)])] * 10 - GIA[Math.abs(b[tu(m)])] : 0] as const).sort((p, q) => q[1] - p[1]).map((p) => p[0]);
  const tim = (s: 1 | -1, d: number, a: number, z: number, an: boolean): number => {
    if ((++dem & 255) === 0 && Date.now() > het) dung = true;
    if (dung) return 0;
    if (d <= 0) {
      // Hết tầm tính thì chỉ xét tiếp các nước ăn quân, kẻo tưởng lầm là được lợi.
      const yen = diem(b, s); if (yen >= z || d < -3) return yen; a = Math.max(a, yen);
      for (const m of xep(nuocTho(b, s, true))) { if (Math.abs(b[toi(m)]) === TUONG) return 9000 + d; const q = di(b, m), v = -tim(-s as 1 | -1, d - 1, -z, -a, true); luiLai(b, m, q); if (v >= z) return v; a = Math.max(a, v); }
      return a;
    }
    void an; let any = false;
    for (const m of xep(nuocTho(b, s))) {
      if (Math.abs(b[toi(m)]) === TUONG) return 9000 + d;
      const q = di(b, m); if (biChieu(b, s)) { luiLai(b, m, q); continue; }
      any = true; const v = -tim(-s as 1 | -1, d - 1, -z, -a, false); luiLai(b, m, q);
      if (v >= z) return v; a = Math.max(a, v);
    }
    return any ? a : -9000 - d;
  };
  let hay = xep(ds), chon = hay[0];
  for (let d = 1; d <= sau; d++) {
    const kq: [Nuoc, number][] = []; let a = -1e9;
    for (const m of hay) { const q = di(b, m), v = -tim(-ben as 1 | -1, d - 1, -1e9, lo ? 1e9 : -a, false); luiLai(b, m, q); if (dung) break; kq.push([m, v]); a = Math.max(a, v); }
    if (dung && kq.length < hay.length) break;
    kq.sort((p, q) => q[1] - p[1]); hay = kq.map((p) => p[0]); chon = hay[0];
    if (lo) { const gan = kq.filter((p) => p[1] > kq[0][1] - lo); chon = gan[Math.floor(may() * gan.length)][0]; }
  }
  return chon;
}
