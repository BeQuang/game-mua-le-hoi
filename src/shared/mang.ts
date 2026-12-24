import { ANH_CHO, BAI, BA_CON, MOC, type BaiId } from '../data/mang.ts';

/** Mạng xã hội Buôn Làng: bài đăng của người chơi và số người theo dõi. Không dùng Three.js. */
export interface Bai { k: BaiId; v: string; /** Giây chơi lúc đăng. */ t: number; like: number }
export interface MangState { fan: number; bai: Bai[]; /** Đã nhận mấy mốc tài trợ. */ moc: number; /** Lần tự đăng ảnh gần nhất. */ anh: number }
export const newMang = (): MangState => ({ fan: 0, bai: [], moc: 0, anh: -ANH_CHO });
const GIU = 24;
/** Đăng một bài. Càng đông người theo dõi thì bài mới càng lan nhanh. */
export function dangBai(m: MangState, k: BaiId, v: string, time: number, nhan = 1) {
  const add = Math.round(BAI[k].fan * nhan * Math.min(6, 1 + m.fan / 1500));
  m.fan += add;
  m.bai.unshift({ k, v: v.slice(0, 60), t: Math.round(time), like: Math.round(add * 3.7 + m.fan * 0.24) });
  m.bai.length = Math.min(m.bai.length, GIU);
}
/** Đủ mốc người theo dõi thì nhãn hàng trả tiền, mỗi mốc một lần. */
export const taiTro = (m: MangState): number | null => (m.moc < MOC.length && m.fan >= MOC[m.moc][0] ? MOC[m.moc++][1] : null);
/** Lời bài, lời bình lấy theo thời điểm đăng nên mở lại vẫn y nguyên. */
export const loiBai = (b: Bai) => { const q = BAI[b.k]; return { loi: q.loi[b.t % q.loi.length].replace('{v}', b.v), binh: q.binh[(b.t * 7 + 3) % q.binh.length] }; };
export const baiBaCon = (day: number, n: number) => Array.from({ length: n }, (_, i) => BA_CON[(day * 5 + i * 3) % BA_CON.length]);
export const dem = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} triệu` : n >= 1e4 ? `${Math.floor(n / 1000)} nghìn` : n.toLocaleString('vi-VN'));
export function restoreMang(raw: unknown): MangState {
  const m = newMang(), r = raw as Partial<MangState> | null, ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (!r || typeof r !== 'object') return m;
  if (ok(r.fan)) m.fan = Math.round(r.fan);
  if (Number.isInteger(r.moc) && r.moc! >= 0 && r.moc! <= MOC.length) m.moc = r.moc!;
  if (ok(r.anh)) m.anh = r.anh;
  if (Array.isArray(r.bai)) m.bai = r.bai.filter((b) => b && Object.hasOwn(BAI, b.k) && typeof b.v === 'string' && Number.isInteger(b.t) && b.t >= 0 && ok(b.like)).slice(0, GIU).map((b) => ({ k: b.k, v: b.v.slice(0, 60), t: b.t, like: b.like }));
  return m;
}
