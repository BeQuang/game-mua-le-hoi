/** BÃI HỘI XUÂN: đánh đu tiên, đấu vật, đua cà kheo. Luật chơi thuần, không dùng Three.js. */
export const HX = { du: { x: 356, z: 180, giai: 6.9, truc: 6.4, dai: 5.42 }, vat: { x: 353.5, z: 164.5 }, kheo: { x: 343, z0: 187, z1: 151 }, trong: { x: 349.6, z: 172.6 } } as const;

/** Đu: góc a (rad, dương là phía cột giải), tốc độ góc v. Nhún đúng lúc bàn đu ngang qua đáy thì bay cao thêm. */
export interface Du { a: number; v: number; t: number; giay: number; cao: number; giai: number; nhun: boolean; /** Lần nhún gần nhất đẹp cỡ nào, 0 tới 1, âm là nhún hụt. */ dep: number; lan: number }
/** Góc phải bay tới để giật từng túi giải. */
export const GIAI_GOC = [48, 66, 82].map((d) => (d * Math.PI) / 180);
export const moiDu = (): Du => ({ a: -0.3, v: 0, t: 0, giay: 45, cao: 0, giai: 0, nhun: true, dep: 0, lan: 0 });
const G_L = 9.81 / HX.du.dai, TRAN = 1.52;
export function nhunDu(d: Du): number {
  const tre = Math.abs(d.a) / 0.42; if (!d.nhun || !d.v) return -1; d.nhun = false; d.lan++; if (tre > 1) { d.v *= 0.95; return (d.dep = -1); } const k = 1 - tre * tre; d.v += Math.sign(d.v) * (0.07 + 0.15 * k); return (d.dep = k);
}
/** Trả về số túi vừa giật được. */
export function buocDu(d: Du, dt: number): number {
  const h = 1 / 240; let giat = 0; for (let n = Math.max(1, Math.round(dt / h)); n > 0; n--) {
    const cu = d.v; d.v += (-G_L * Math.sin(d.a) - 0.022 * d.v) * h; d.a += d.v * h; if (Math.abs(d.a) > TRAN) { d.a = Math.sign(d.a) * TRAN; d.v = 0; }
    if (cu !== 0 && Math.sign(cu) !== Math.sign(d.v)) d.nhun = true; d.cao = Math.max(d.cao, Math.abs(d.a)); if (d.giai < 3 && d.a >= GIAI_GOC[d.giai]) { d.giai++; giat++; } d.t += h;
  }
  return giat;
}
export const diemDu = (d: Du) => Math.round((d.cao * 180) / Math.PI / 1.45) + d.giai * 13;

/** Vật: đối thủ ra đòn, mình bấm đúng phím đỡ trong lúc thanh còn sáng. */
export type Don = 0 | 1 | 2 | 3;
/** Tên đòn và phím đỡ: W ủi tới, S trụ xuống, A né trái, D né phải. */
export const DON: { ten: string; phim: string }[] = [{ ten: 'Nó lùi lấy đà', phim: 'W' }, { ten: 'Nó ôm chân bốc lên', phim: 'S' }, { ten: 'Nó quật sang phải', phim: 'A' }, { ten: 'Nó quật sang trái', phim: 'D' }];
export interface DoVat { ten: string; loi: string; cua: number; nghi: number; day: number; thuong: number }
export const DO_VAT: DoVat[] = [{ ten: 'Đô Cường', loi: 'Trai làng mới tập, hay cười', cua: 1.15, nghi: 0.75, day: 0.17, thuong: 0 }, { ten: 'Đô Sắt', loi: 'Thợ rèn, tay to hơn cái búa', cua: 0.85, nghi: 0.6, day: 0.21, thuong: 12 }, { ten: 'Đô Vâm', loi: 'Mười năm giữ giải, chưa ai lay được', cua: 0.64, nghi: 0.48, day: 0.25, thuong: 25 }];
export interface Vat { do: number; /** Vị thế: 1 là mình thắng, -1 là thua. */ the: number; don: Don | null; con: number; nghi: number; dung: number; sai: number; chuoi: number; t: number; xong: 0 | 1 | -1 }
export const moiVat = (k: number): Vat => ({ do: k, the: 0, don: null, con: 0, nghi: 1.2, dung: 0, sai: 0, chuoi: 0, t: 0, xong: 0 });
const chot = (v: Vat) => { if (v.the >= 1) v.xong = 1; else if (v.the <= -1) v.xong = -1; };
/** `phim`: phím vừa bấm. Trả về 'dung' | 'sai' | 'don' (ra đòn mới) | null. */
export function buocVat(v: Vat, phim: Don | null, dt: number, rnd: () => number): 'dung' | 'sai' | 'don' | null {
  if (v.xong) return null; const q = DO_VAT[v.do]; v.t += dt; const hong = () => { v.the -= q.day; v.sai++; v.chuoi = 0; v.don = null; v.nghi = q.nghi + 0.25; chot(v); return 'sai' as const; };
  if (v.don === null) { if (phim !== null) { v.the -= 0.04; chot(v); } if ((v.nghi -= dt) > 0) return null; v.don = Math.floor(rnd() * 4) as Don; v.con = q.cua * Math.max(0.7, 1 - v.dung * 0.018); return 'don'; }
  v.con -= dt; if (phim !== null) { if (phim !== v.don) return hong(); v.chuoi++; v.dung++; v.the += 0.13 + Math.min(4, v.chuoi) * 0.02 + 0.05 * Math.max(0, v.con / q.cua); v.don = null; v.nghi = q.nghi * (0.7 + rnd() * 0.6); chot(v); return 'dung'; }
  return v.con <= 0 ? hong() : null;
}
export const diemVat = (v: Vat) => (v.xong > 0 ? Math.max(20, 75 - v.sai * 6) + DO_VAT[v.do].thuong : Math.min(18, v.dung * 2));

/** Cà kheo: bước trái phải thay phiên. Bước nào cũng đẩy người nghiêng sang bên kia. */
export interface Kheo { s: number; v: number; nghieng: number; vn: number; chan: -1 | 1; /** Bước vừa rồi cách đây bao lâu. */ nhip: number; buoc: number; te: number; lanTe: number; t: number; xong: boolean }
export const DUONG_KHEO = 36;
export const moiKheo = (): Kheo => ({ s: 0, v: 0, nghieng: 0, vn: 0, chan: 1, nhip: 1, buoc: 0, te: 0, lanTe: 0, t: 0, xong: false });
export function buocKheo(k: Kheo, phim: -1 | 1 | null, dt: number, gio: number): 'buoc' | 'te' | 'dich' | null {
  if (k.xong) return null; k.t += dt; k.nhip += dt; if (k.te > 0) { k.te -= dt; k.v = 0; if (k.te <= 0) { k.nghieng = k.vn = 0; } return null; } let ra: 'buoc' | null = null;
  if (phim) { const doi = phim !== k.chan, deu = Math.min(1, k.nhip / 0.34); k.vn -= phim * (doi ? 0.5 : 0.62); k.v = Math.min(4.6, k.v + (doi ? 1.5 * deu : 0.25)); k.chan = phim; k.nhip = 0; k.buoc++; ra = 'buoc'; }
  k.vn += (k.nghieng * 3.4 + gio * 0.35 - k.vn * 1.1) * dt; k.nghieng += k.vn * dt; k.v *= Math.exp(-1.05 * dt); k.s += k.v * dt;
  if (Math.abs(k.nghieng) > 0.55) { k.te = 1.7; k.lanTe++; return 'te'; } if (k.s >= DUONG_KHEO) { k.s = DUONG_KHEO; k.xong = true; return 'dich'; } return ra;
}
export const diemKheo = (k: Kheo, hang: number) => Math.max(5, Math.min(100, Math.round(96 - Math.max(0, k.t - 13) * 3.4 - k.lanTe * 5 + (3 - hang) * 6)));
