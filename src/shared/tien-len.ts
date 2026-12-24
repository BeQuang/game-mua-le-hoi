/** TIẾN LÊN MIỀN NAM, bốn người, chơi lấy điểm. Lá là số 0 tới 51: hạng = lá >> 2 (0 là ba, 12 là heo), chất = lá & 3 (bích, chuồn, rô, cơ). Không dùng Three.js. */
export const HANG = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'], CHAT = ['♠', '♣', '♦', '♥'];
export const hang = (l: number) => l >> 2, HEO = 12;
export const tenLa = (l: number) => HANG[l >> 2] + CHAT[l & 3];
export type Loai = 'le' | 'doi' | 'sam' | 'tu' | 'sanh' | 'thong';
export interface Bo { loai: Loai; la: number[]; /** Lá to nhất, để so. */ to: number }
export interface BanBai { tay: number[][]; luot: number; /** Bộ đang nằm trên chiếu và ai đánh. */ ban: Bo | null; ai: number; /** Đã bỏ lượt trong vòng này. */ bo: boolean[]; /** Thứ tự về đích. */ xong: number[]; /** Nước đầu phải có lá này; -1 là thôi. */ phai: number; chat: number[]; nuoc: number; trang: boolean }

const sap = (a: readonly number[]) => [...a].sort((x, y) => x - y);
/** Nhận mặt bộ bài; không thành bộ thì null. */
export function nhanBo(la: readonly number[]): Bo | null {
  const a = sap(la), n = a.length, to = a[n - 1], h = a.map(hang); if (!n) return null; const cung = h.every((x) => x === h[0]);
  if (n === 1) return { loai: 'le', la: a, to }; if (cung) return n === 2 ? { loai: 'doi', la: a, to } : n === 3 ? { loai: 'sam', la: a, to } : { loai: 'tu', la: a, to };
  if (h[n - 1] === HEO || n < 3) return null; if (h.every((x, i) => !i || x === h[i - 1] + 1)) return { loai: 'sanh', la: a, to };
  if (n >= 6 && n % 2 === 0 && h.every((x, i) => (i % 2 ? x === h[i - 1] : !i || x === h[i - 1] + 1))) return { loai: 'thong', la: a, to };
  return null;
}
/** Bộ `b` có chặn được bộ `a` đang nằm trên chiếu không, kể cả các kiểu chặt. */
export function chanDuoc(a: Bo, b: Bo): boolean {
  if (a.loai === b.loai && a.la.length === b.la.length) return b.to > a.to;
  const heo = hang(a.to) === HEO, thong = b.loai === 'thong' ? b.la.length / 2 : 0;
  if (a.loai === 'le' && heo) return b.loai === 'tu' || thong >= 3; if (a.loai === 'doi' && heo) return b.loai === 'tu' || thong >= 4;
  if (a.loai === 'thong') return (b.loai === 'tu' && a.la.length === 6) || (thong > a.la.length / 2); if (a.loai === 'tu') return thong >= 4;
  return false;
}
export const laChat = (a: Bo | null, b: Bo) => !!a && a.loai !== b.loai;
/** Xáo bài theo hạt giống, ai có cùng hạt giống thì ra cùng ván. */
export function chiaBai(hat: number): number[][] {
  let s = (Math.abs(Math.floor(hat)) % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, a = Array.from({ length: 52 }, (_, i) => i); for (let i = 0; i < 9; i++) r();
  for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return [0, 1, 2, 3].map((k) => sap(a.slice(k * 13, k * 13 + 13)));
}
/** Tới trắng: tứ quý heo, sảnh rồng, sáu đôi hoặc năm đôi thông. */
export function toiTrang(tay: readonly number[]): string | null {
  const d = Array<number>(13).fill(0); for (const l of tay) d[hang(l)]++; if (tay.length !== 13) return null; if (d[12] === 4) return 'tứ quý heo'; if (d.slice(0, 12).every((n) => n > 0)) return 'sảnh rồng'; if (d.reduce((s, n) => s + (n >> 1), 0) >= 6) return 'sáu đôi';
  let k = 0; for (let i = 0; i < 12; i++) { k = d[i] >= 2 ? k + 1 : 0; if (k >= 5) return 'năm đôi thông'; } return null;
}
/** Ván mới; `dau` là người về nhất ván trước, -1 thì ai cầm ba bích đánh trước. */
export function vanMoi(hat: number, dau = -1): BanBai {
  const tay = chiaBai(hat), b: BanBai = { tay, luot: dau >= 0 ? dau : tay.findIndex((t) => t.includes(0)), ban: null, ai: -1, bo: [false, false, false, false], xong: [], phai: dau >= 0 ? -1 : 0, chat: [0, 0, 0, 0], nuoc: 0, trang: false };
  const t = [0, 1, 2, 3].map((k) => (b.luot + k) % 4).find((k) => toiTrang(tay[k])); if (t !== undefined) { b.trang = true; b.xong = [t, ...[1, 2, 3].map((k) => (t + k) % 4)]; } return b;
}
export const hetVan = (b: BanBai) => b.xong.length >= 4;
export function danhDuoc(b: BanBai, ai: number, la: readonly number[]): Bo | null {
  if (hetVan(b) || b.luot !== ai || !la.every((l) => b.tay[ai].includes(l)) || new Set(la).size !== la.length) return null; const bo = nhanBo(la); if (!bo || (b.phai >= 0 && !la.includes(b.phai))) return null; return !b.ban || chanDuoc(b.ban, bo) ? bo : null;
}
function sang(b: BanBai) {
  for (let k = 1; k <= 4; k++) {
    const i = (b.luot + k) % 4; if (i === b.ai) { b.ban = null; b.bo = [false, false, false, false]; b.luot = i; if (!b.tay[i].length) { b.luot = [1, 2, 3].map((q) => (i + q) % 4).find((q) => b.tay[q].length)!; } return; }
    if (b.tay[i].length && !b.bo[i]) { b.luot = i; return; }
  }
}
/** Đánh một bộ, mảng rỗng là bỏ lượt. Trả về bộ vừa đánh, 'bo' hoặc null nếu không hợp luật. */
export function danh(b: BanBai, ai: number, la: readonly number[]): Bo | 'bo' | null {
  if (!la.length) { if (hetVan(b) || b.luot !== ai || !b.ban) return null; b.bo[ai] = true; b.nuoc++; sang(b); return 'bo'; }
  const bo = danhDuoc(b, ai, la); if (!bo) return null; if (laChat(b.ban, bo)) b.chat[ai]++; b.ban = bo; b.ai = ai; b.phai = -1; b.nuoc++; b.tay[ai] = b.tay[ai].filter((l) => !la.includes(l));
  if (!b.tay[ai].length) { b.xong.push(ai); if (b.xong.length === 3) { b.xong.push([0, 1, 2, 3].find((k) => !b.xong.includes(k))!); return bo; } }
  sang(b); return bo;
}
/** Mọi bộ có thể đánh từ một tay bài. */
export function moiBo(tay: readonly number[]): Bo[] {
  const t = sap(tay), theo: number[][] = Array.from({ length: 13 }, () => []); for (const l of t) theo[hang(l)].push(l); const o: Bo[] = t.map((l) => ({ loai: 'le', la: [l], to: l }));
  const them = (la: number[]) => { const q = nhanBo(la); if (q) o.push(q); };
  for (const n of theo) { for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) { them([n[i], n[j]]); } if (n.length >= 3) them(n.slice(0, 3)); if (n.length === 4) { them(n.slice(1)); them(n); } }
  for (let i = 0; i < 12; i++) { const la: number[] = []; for (let j = i; j < 12 && theo[j].length; j++) { la.push(theo[j][0]); if (la.length >= 3) { them(la); if (theo[j].length > 1) them([...la.slice(0, -1), theo[j].at(-1)!]); } } const d: number[] = []; for (let j = i; j < 12 && theo[j].length >= 2; j++) { d.push(theo[j][0], theo[j].at(-1)!); if (d.length >= 6) them(d); } }
  return o;
}
/** Đếm số bộ rời còn lại nếu gom bài gọn nhất kiểu tham lam: càng ít càng gần thắng. */
function roi(tay: readonly number[]): number {
  const d = Array<number>(13).fill(0); for (const l of tay) d[hang(l)]++; let n = 0;
  for (let i = 0; i < 12; i++) { while (d[i] > 0) { let j = i; while (j < 12 && d[j] > 0) j++; if (j - i >= 3 && d.slice(i, j).filter((x) => x === 1).length >= 2) { for (let k = i; k < j; k++) d[k]--; } else d[i] = 0; n++; } }
  return n + (d[12] ? 0.6 * d[12] : 0);
}
/** Máy đánh, không dùng ngẫu nhiên nên máy nào tính cũng ra cùng nước. Mảng rỗng là bỏ lượt. */
export function mayBai(b: BanBai, ai: number): number[] {
  const tay = b.tay[ai], duoc = moiBo(tay).filter((q) => danhDuoc(b, ai, q.la)); if (!duoc.length) return []; const sapHet = Math.min(...[0, 1, 2, 3].filter((k) => k !== ai && b.tay[k].length).map((k) => b.tay[k].length)), nay = roi(tay);
  const diem = (q: Bo) => {
    const con = tay.filter((l) => !q.la.includes(l)); if (!con.length) return -999; const heo = q.la.filter((l) => hang(l) === HEO).length, vua = roi(con) - nay;
    let s = vua * 6 + hang(q.to) * 0.35 + (q.to & 3) * 0.05 - q.la.length * (b.ban ? 0 : 1.1) + heo * (con.length <= 4 || sapHet <= 3 ? 1.5 : 7); if (q.loai === 'tu' || q.loai === 'thong') s += b.ban && laChat(b.ban, q) ? -14 : 12;
    if (sapHet === 1 && q.loai === 'le') s += b.ban ? -hang(q.to) * 1.2 : 9 - hang(q.to) * 0.9; return s;
  };
  const best = duoc.map((q) => ({ q, s: diem(q) })).sort((x, y) => x.s - y.s || x.q.to - y.q.to || x.q.la.length - y.q.la.length)[0]; if (b.ban && best.s > (sapHet <= 3 ? 14 : 8.5)) return []; return best.q.la;
}
/** Gợi ý cho người chơi: lần lượt các bộ đánh được, từ nhẹ tới nặng. */
export const goiY = (b: BanBai, ai: number) => moiBo(b.tay[ai]).filter((q) => danhDuoc(b, ai, q.la)).sort((x, y) => (laChat(b.ban, x) ? 99 : 0) - (laChat(b.ban, y) ? 99 : 0) || (b.ban ? x.to - y.to : y.la.length - x.la.length || x.to - y.to)).map((q) => q.la);
export const diemBai = (b: BanBai, ai: number) => (b.trang && b.xong[0] === ai ? 100 : [60, 35, 20, 5][b.xong.indexOf(ai)] ?? 0) + b.chat[ai] * 10;
export const tenBo = (q: Bo) => (q.loai === 'le' ? tenLa(q.to) : q.loai === 'doi' ? `Đôi ${HANG[hang(q.to)]}` : q.loai === 'sam' ? `Sám ${HANG[hang(q.to)]}` : q.loai === 'tu' ? `Tứ quý ${HANG[hang(q.to)]}` : q.loai === 'sanh' ? `Sảnh ${q.la.length} lá` : `${q.la.length / 2} đôi thông`);
