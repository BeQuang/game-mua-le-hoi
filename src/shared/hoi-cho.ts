/** Luật ba trò ở Hội Chợ Đêm: lô tô, lân nhảy Mai Hoa Thung, ném vòng cổ chai. Không dùng Three.js. */
export const HC = { x: 382, z: 162, r: 24 };
export const LO_TO = { x: HC.x, z: HC.z + 5 }, NEM = { x: HC.x - 13, z: HC.z - 2 };

// ----- Lô tô -----
export const SO_TO = 60, HANG_VE = 3, SO_HANG = 5, NHIP = 2.6, PHAT = 3;
/** Vé dò: ba hàng, mỗi hàng năm số, xếp theo cột chục, không trùng số. */
export type Ve = number[][];
export function veMoi(rnd: () => number = Math.random): Ve {
  const o: Ve = [], co = new Set<number>();
  while (o.length < HANG_VE) { const cot = [0, 1, 2, 3, 4, 5].sort(() => rnd() - 0.5).slice(0, SO_HANG).sort((a, b) => a - b), h = cot.map((c) => { let n = 0; do n = c * 10 + 1 + Math.floor(rnd() * 10); while (co.has(n)); co.add(n); return n; }); o.push(h); }
  return o;
}
export function tronSo(rnd: () => number = Math.random): number[] { const a = Array.from({ length: SO_TO }, (_, i) => i + 1); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export interface VanLoTo { so: number[]; keu: number; ve: Ve; dau: Set<number>; may: Ve[]; t: number; phat: number; thang: number | null; sai: number }
export const moiLoTo = (may = 3, rnd: () => number = Math.random): VanLoTo => ({ so: tronSo(rnd), keu: 0, ve: veMoi(rnd), dau: new Set(), may: Array.from({ length: may }, () => veMoi(rnd)), t: -1.5, phat: 0, thang: null, sai: 0 });
export const daKeu = (v: VanLoTo, n: number) => { const i = v.so.indexOf(n); return i >= 0 && i < v.keu; };
export const duHang = (ve: Ve, co: (n: number) => boolean) => ve.some((h) => h.every(co));
/** Hàng tốt nhất đã được mấy số. */
export const totNhat = (ve: Ve, co: (n: number) => boolean) => Math.max(...ve.map((h) => h.filter(co).length));
/** Một nhịp thời gian: tới giờ thì kêu số tiếp theo. Bà con chậm tay một nhịp mới hô kinh. Trả về số vừa kêu. */
export function buocLoTo(v: VanLoTo, dt: number): number | null {
  if (v.thang !== null) return null; v.t += dt; if (v.t < NHIP) return null; v.t = 0; v.phat = Math.max(0, v.phat - 1);
  for (let i = 0; i < v.may.length; i++) if (duHang(v.may[i], (n) => v.so.indexOf(n) < v.keu)) { v.thang = i + 1; return null; }
  return v.so[v.keu++] ?? null;
}
/** Người chơi hô kinh: đúng thì thắng, sai thì ngậm miệng vài nhịp. */
export function hoKinh(v: VanLoTo): boolean { if (v.thang !== null || v.phat > 0) return false; if (duHang(v.ve, (n) => v.dau.has(n) && daKeu(v, n))) { v.thang = 0; return true; } v.phat = PHAT; v.sai++; return false; }
export const diemLoTo = (v: VanLoTo) => (v.thang === 0 ? Math.max(60, 120 - v.keu - v.sai * 10) : totNhat(v.ve, (n) => v.dau.has(n) && daKeu(v, n)) * 6);
/** Câu rao theo kiểu gánh hát lô tô, theo chữ số cuối. */
export const RAO: string[] = [
  'Tròn như trái bưởi, ai nhìn cũng thương', 'Một mình một chợ, hỏi ai dám giành', 'Hai đứa hai đầu, chung một cây cầu', 'Ba chân kiềng vững, bão tới không lung', 'Bốn mùa hoa nở, chợ mở quanh năm',
  'Năm ngón tay xinh, bưng ly trà đá', 'Sáu câu vọng cổ, nghe mà xốn xang', 'Bảy sắc cầu vồng, vắt ngang đồng ruộng', 'Tám chuyện đầu hẻm, quên nồi cá kho', 'Chín rồng uống nước, Miền Tây phù sa',
];

// ----- Mai Hoa Thung -----
export interface Cot { x: number; z: number; y: number }
/** Hàng cột thép uốn vòng phía đông hội chợ, cột sau thường xa và cao hơn. */
export const COT: Cot[] = (() => {
  const o: Cot[] = [], buoc = [0, 2, 2.4, 2.1, 2.9, 2.3, 3.2, 2.5, 2.2, 3.4, 2.6, 3.0, 2.4], cao = [1, 1.2, 1.5, 1.4, 1.9, 2.3, 2, 2.5, 2.9, 2.6, 3.1, 3.4, 3.8]; let a = -1.02;
  buoc.forEach((b, i) => { a += b / 17; o.push({ x: HC.x + Math.cos(a) * 17, z: HC.z + Math.sin(a) * 17, y: cao[i] }); }); return o;
})();
export const khoang = (i: number) => Math.hypot(COT[i + 1].x - COT[i].x, COT[i + 1].z - COT[i].z);
/** Lực đúng để qua cột kế tiếp: xa hơn, cao hơn thì phải lấy đà lâu hơn. */
export const lucDung = (i: number) => Math.min(0.93, 0.2 + (khoang(i) - 1.9) * 0.36 + Math.max(0, COT[i + 1].y - COT[i].y) * 0.24);
export const LECH = { dep: 0.045, duoc: 0.125 }, MANG = 3, LAC = 1;
export interface VanThung { i: number; mang: number; dep: number; luc: number; lac: number; vl: number; pha: 'dung' | 'bay' | 'nga'; t: number; toi: boolean; xong: boolean }
export const moiThung = (): VanThung => ({ i: 0, mang: MANG, dep: 0, luc: 0, lac: 0, vl: 0, pha: 'dung', t: 0, toi: false, xong: false });
/** Buông phím: nhảy với lực đang có. */
export function nhayThung(v: VanThung): 'dep' | 'duoc' | 'hut' { const d = Math.abs(v.luc - lucDung(v.i)), k = d < LECH.dep ? 'dep' : d < LECH.duoc ? 'duoc' : 'hut'; v.pha = 'bay'; v.t = 0; v.toi = k !== 'hut'; if (k === 'dep') v.dep++; return k; }
/** Đứng trên cột thì con lân cứ nghiêng dần, phải bấm ngược lại cho thăng bằng. Trả về true nếu vừa té. */
export function thangBang(v: VanThung, giu: number, gio: number, dt: number): boolean { v.vl += (v.lac * 2.3 + gio * (0.5 + v.i * 0.05) - giu * 3.4 - v.vl * 1.1) * dt; v.lac += v.vl * dt; return Math.abs(v.lac) > LAC; }
export const diemThung = (v: VanThung) => v.i * 5 + v.dep * 3 + (v.xong ? 10 + v.mang * 6 : 0);

// ----- Ném vòng -----
export interface Chai { x: number; z: number; diem: number }
/** Mười hai chai xếp ba hàng, hàng xa điểm cao. Toạ độ tính từ quầy, x là chiều ném tới. */
export const CHAI: Chai[] = [3.4, 4.5, 5.6].flatMap((x, h) => [-1.5, -0.5, 0.5, 1.5].map((z) => ({ x, z: z + (h % 2 ? 0.25 : -0.1), diem: [5, 10, 20][h] })));
export const SO_VONG = 10, BAN_VONG = 0.27, TAM_NEM = 6.6;
/** Vòng ném với góc `g` (0 là thẳng) và lực 0 tới 1 thì rơi ở đâu. */
export const roiVong = (g: number, luc: number): [number, number] => { const d = 1.6 + luc * (TAM_NEM - 1.6); return [Math.cos(g) * d, Math.sin(g) * d]; };
export const trungChai = (x: number, z: number, co: ReadonlySet<number>) => CHAI.findIndex((c, i) => !co.has(i) && Math.hypot(c.x - x, c.z - z) < BAN_VONG);
