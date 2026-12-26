import { DO_PK, RO } from '../data/the-thao.ts';

const G = 9.8, kep = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// ===== PICKLEBALL =====
/** Nửa ngang, nửa dọc, vạch bếp, lưới giữa sân. */
export const PK = { w: 3.05, l: 6.7, bep: 2.13, luoi: 0.88, tam: 1.35, het: 7 };
export interface Bong { x: number; y: number; z: number; vx: number; vy: number; vz: number }
export interface TranPk { do: number; bong: Bong; /** Số lần nảy từ cú đánh cuối. */ nay: number; /** Ai đánh cuối: 0 là mình (nửa +z). */ ai: 0 | 1; me: { x: number; z: number }; doi: { x: number; z: number }; diem: [number, number]; pha: 'giao' | 'choi' | 'nghi'; giao: 0 | 1; t: number; loi: string; xong: boolean; dai: number; day: number; /** Đối thủ nhắm chỗ nào, đợi bao lâu mới phản ứng. */ tre: number; hut: boolean; vung: [number, number]; /** Đấu với bạn qua mạng: tin cần gửi đi, bên đón bóng là bên phân xử. */ mang?: boolean; tin?: TinPk | null }
/** Tin một cú đánh (bóng lúc rời vợt) hoặc một pha xong, kèm tỉ số; toạ độ theo phía người gửi. */
export interface TinPk { bong: Bong | null; thang: 0 | 1; diem: [number, number] }
export function moiPk(doi: number): TranPk { const g: TranPk = { do: doi, bong: { x: 0, y: 1, z: 6, vx: 0, vy: 0, vz: 0 }, nay: 0, ai: 0, me: { x: 1.4, z: 7 }, doi: { x: -1.4, z: -6.4 }, diem: [0, 0], pha: 'giao', giao: 0, t: 0, loi: '', xong: false, dai: 0, day: 0, tre: 0, hut: false, vung: [0, 0] }; datGiao(g); return g; }
/** Trận hai người: `giao` là 0 nếu mình phát bóng trước. */
export function moiPkMang(giao: 0 | 1): TranPk { const g = moiPk(0); g.mang = true; g.tin = null; g.giao = giao; datGiao(g); return g; }
/** Nhận tin từ máy bên kia: lật toạ độ cho đúng phía mình. */
export function nhanPk(g: TranPk, t: TinPk): 'doi' | 'diem' | 'thua' | null {
  if (!g.mang || g.xong) return null; const d: [number, number] = [t.diem[1], t.diem[0]];
  if (!t.bong) { const thang = t.thang ? 0 : 1; g.ai = 0; an(g, thang, thang ? 'Bóng hỏng mất rồi!' : 'Ăn điểm! Bạn kia đỡ không kịp'); g.tin = null; g.diem = d; g.xong = Math.max(...d) >= PK.het; return thang ? 'thua' : 'diem'; }
  if (g.pha === 'nghi') datGiao(g); const b = t.bong; g.diem = d; g.bong = { x: -b.x, y: b.y, z: -b.z, vx: -b.vx, vy: b.vy, vz: -b.vz }; g.pha = 'choi'; g.ai = 1; g.nay = 0; g.dai++; g.vung[1] = 1; return 'doi';
}
const gui = (g: TranPk) => { if (g.mang) g.tin = { bong: { ...g.bong }, thang: 0, diem: [...g.diem] }; };
function datGiao(g: TranPk) { const s = g.giao ? -1 : 1, x = (g.diem[g.giao] % 2 ? -1.5 : 1.5) * s; g.pha = 'giao'; g.t = 0; g.nay = 0; const n = g.giao ? g.doi : g.me, k = g.giao ? g.me : g.doi; n.x = x; n.z = 7 * s; k.x = -x; k.z = -6.4 * s; g.bong = { x: x + 0.3 * s, y: 1, z: 6.7 * s, vx: 0, vy: 0, vz: 0 }; }
/** Đánh bóng tới điểm (tx, tz) trong `T` giây; tự nâng cho qua lưới. */
function danh(b: Bong, tx: number, tz: number, T: number) { for (;; T += 0.04) { b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (0.07 - b.y + (G * T * T) / 2) / T; const t = -b.z / b.vz; if (b.y + b.vy * t - (G * t * t) / 2 > PK.luoi + 0.16 || T > 1.7) return; } }
/** Cú đánh của người chơi: `nhe` là bỏ nhỏ, `huong` từ -1 tới 1. Trả về null nếu bóng ngoài tầm. */
export function danhPk(g: TranPk, nhe: boolean, huong: number, rnd: () => number): 'giao' | 'dep' | 'duoc' | 'bep' | null {
  const b = g.bong; if (g.xong) return null;
  if (g.pha === 'giao') { if (g.giao) return null; danh(b, kep(-Math.sign(g.me.x) * 1.5 + huong * 0.9, -2.6, 2.6), -4.9 + (rnd() - 0.5), 0.95); g.pha = 'choi'; g.ai = 0; g.nay = 0; g.dai = 1; phanXa(g, rnd); g.vung[0] = 1; gui(g); return 'giao'; }
  if (g.pha !== 'choi' || g.ai === 0 || b.z < -0.1) return null; const d = Math.hypot(b.x - g.me.x, b.z - g.me.z); if (d > PK.tam || b.y > 2.4) return null; g.vung[0] = 1;
  if (!g.nay && g.me.z < PK.bep) { an(g, 1, 'Giẫm bếp! Đứng trong ô cam thì phải chờ bóng nảy'); return 'bep'; }
  const lech = d * 0.45 * (rnd() - 0.5) * 2, dap = b.y > 1.45 && !nhe; danh(b, kep(huong * 2.5 + lech, -3.3, 3.3), nhe ? -1.25 - rnd() * 0.5 : -5.3 + lech * 1.4, nhe ? 0.75 : dap ? 0.42 : 0.72); g.ai = 0; g.nay = 0; g.dai++; phanXa(g, rnd); gui(g); return d < 0.75 ? 'dep' : 'duoc';
}
function phanXa(g: TranPk, rnd: () => number) { const m = DO_PK[g.do]; g.tre = 0.16 + rnd() * 0.16; g.hut = rnd() < m.hut * (1 + g.dai * 0.06); }
function an(g: TranPk, ai: 0 | 1, loi: string) { g.diem[ai]++; g.loi = loi; g.pha = 'nghi'; g.t = 0; g.giao = ai; g.day = Math.max(g.day, g.dai); if (g.diem[ai] >= PK.het) g.xong = true; if (g.mang) g.tin = { bong: null, thang: ai, diem: [...g.diem] }; }
/** Đoán chỗ đứng đón: điểm bóng sau khi nảy một phần tư giây ở phía `s`. */
export function donBong(b: Bong): [number, number] { let { x, y, z, vx, vy, vz } = b, n = 0, sau = 0; for (let i = 0; i < 240; i++) { const h = 1 / 60; x += vx * h; z += vz * h; vy -= G * h; y += vy * h; if (y < 0.07 && vy < 0) { y = 0.07; vy *= -0.62; vx *= 0.8; vz *= 0.8; if (++n > 1) break; } if (n && ++sau > 17) break; } return [x, z]; }
/** Một bước: người chơi đi theo (mx, mz). Trả về sự kiện để phát tiếng. */
export function buocPk(g: TranPk, mx: number, mz: number, dt: number, rnd: () => number): 'nay' | 'doi' | 'diem' | 'thua' | 'giao' | null {
  if (g.xong) return null; const b = g.bong, m = DO_PK[g.do]; g.t += dt; g.vung[0] = Math.max(0, g.vung[0] - dt * 4); g.vung[1] = Math.max(0, g.vung[1] - dt * 4); let k: 'nay' | 'doi' | 'diem' | 'thua' | 'giao' | null = null;
  if (g.pha === 'nghi') { if (g.t > 1.7) datGiao(g); b.vy -= G * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y < 0.07) { b.y = 0.07; b.vy *= -0.5; b.vx *= 0.7; b.vz *= 0.7; } return null; }
  const l = Math.hypot(mx, mz) || 1; if (g.pha !== 'giao' || g.giao) { g.me.x = kep(g.me.x + (mx / l) * 5.4 * dt, -4.4, 4.4); g.me.z = kep(g.me.z + (mz / l) * 5.4 * dt, 0.5, 8.6); }
  if (g.pha === 'giao') { if (!g.mang && g.giao && g.t > 1.1) { danh(b, kep(-Math.sign(g.doi.x) * 1.5 + (rnd() - 0.5) * 1.4, -2.7, 2.7), 4.8 + (rnd() - 0.5), 1.0); g.pha = 'choi'; g.ai = 1; g.nay = 0; g.dai = 1; g.vung[1] = 1; return 'giao'; } return null; }
  const z0 = b.z; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (g.mang && g.ai === 0) { // Bóng đang bay sang bên kia: chỉ vẽ cho đúng, chờ máy bên kia phân xử.
    if (z0 * b.z <= 0 && b.y < PK.luoi && Math.abs(b.x) < 3.4) { b.vz *= -0.12; b.vx *= 0.2; b.z = 0.12; } if (b.y < 0.07 && b.vy < 0) { b.y = 0.07; b.vy *= -0.62; b.vx *= 0.8; b.vz *= 0.8; g.nay++; return 'nay'; } return null; }
  if (z0 * b.z <= 0 && z0 !== b.z && b.y < PK.luoi && Math.abs(b.x) < 3.4) { b.vz *= -0.12; b.vx *= 0.2; b.z = z0 > 0 ? 0.12 : -0.12; an(g, g.ai ? 0 : 1, 'Vướng lưới!'); return g.diem ? (g.giao ? 'thua' : 'diem') : null; }
  if (b.y < 0.07 && b.vy < 0) {
    b.y = 0.07; b.vy *= -0.62; b.vx *= 0.8; b.vz *= 0.8; g.nay++; k = 'nay'; const trong = Math.abs(b.x) <= PK.w + 0.05 && Math.abs(b.z) <= PK.l + 0.05, san: 0 | 1 = b.z > 0 ? 0 : 1, kia: 0 | 1 = g.ai ? 0 : 1;
    if (g.nay === 1 && (!trong || san === g.ai)) { an(g, kia, trong ? 'Bóng rơi bên mình!' : 'Bóng ra ngoài!'); return kia ? 'thua' : 'diem'; }
    if (g.nay > 1) { an(g, g.ai, g.ai ? 'Để bóng nảy hai lần rồi!' : 'Ăn điểm! Đối thủ đỡ không kịp'); return g.ai ? 'thua' : 'diem'; }
  }
  if (Math.abs(b.z) > 13 || Math.abs(b.x) > 11) { const kia: 0 | 1 = g.nay ? g.ai : g.ai ? 0 : 1; an(g, kia, g.nay ? 'Bóng bay luôn, đỡ không kịp!' : 'Bóng ra ngoài!'); return kia ? 'thua' : 'diem'; }
  if (g.mang) return k;
  // Đối thủ: chạy tới chỗ đón, tới tầm thì đánh trả; rảnh thì lùi về giữa sân.
  const d = g.doi; let [tx, tz] = [0, -5.6]; if (g.ai === 0 && (g.tre -= dt) < 0) { [tx, tz] = donBong(b); tz = Math.min(tz, -0.5) - 0.3; } const e = Math.hypot(tx - d.x, tz - d.z), v = Math.min(e, m.chay * dt); if (e > 0.02) { d.x += ((tx - d.x) / e) * v; d.z += ((tz - d.z) / e) * v; }
  if (g.ai === 0 && b.z < 0 && g.nay === 1 && b.vy < 1.2 && !g.hut && Math.hypot(b.x - d.x, b.z - d.z) < 1.15) {
    const xa = g.me.x > 0 ? -1 : 1, nho = rnd() < (g.do === 1 ? 0.5 : 0.22) && b.z > -4, sai = (rnd() + rnd() - 1) * m.lech * 2; danh(b, kep(xa * (0.6 + rnd() * 1.7) + sai, -3.6, 3.6), nho ? 1.5 + rnd() * 0.6 : 5.1 + sai * 0.9, nho ? 0.8 : 0.84 - g.do * 0.05); g.ai = 1; g.nay = 0; g.dai++; g.vung[1] = 1; return 'doi';
  }
  return k;
}
export const diemPk = (g: TranPk) => (g.diem[0] >= PK.het ? Math.min(100, 58 + g.do * 12 + (PK.het - g.diem[1]) * 2 + Math.min(6, g.day)) : Math.min(50, g.diem[0] * 6 + g.do * 3));

// ===== BÓNG RỔ: năm chỗ đứng quanh vạch ba điểm, mỗi chỗ bốn quả =====
export const CHO_NEM = [-1.3, -0.68, 0, 0.68, 1.3].map((a) => ({ x: Math.sin(a) * 6.95, z: RO.z + Math.cos(a) * 6.95 })), MOI_CHO = 4, GIAY_RO = 60;
/** Lực chuẩn khác nhau chút xíu ở mỗi chỗ, vạch xanh trên thanh lực chạy theo. */
export const lucChuan = (cho: number) => 0.66 + [0.06, -0.03, 0, 0.09, -0.06][cho];
export interface Ro { /** Chơi chung thì mỗi người bắt đầu từ một chỗ khác. */ dau: number; cho: number; qua: number; luc: number; giu: boolean; diem: number; vao: number; chuoi: number; t: number; bay: { t: number; T: number; cho: number; lech: number; vao: boolean; vang: boolean; dem: boolean } | null; xong: boolean; doi: number }
export const choRo = (r: Ro) => (Math.min(4, r.cho) + r.dau) % 5;
export const moiRo = (dau = 0): Ro => ({ dau, cho: 0, qua: 0, luc: 0, giu: false, diem: 0, vao: 0, chuoi: 0, t: 0, bay: null, xong: false, doi: 0 });
export const NGON = 0.032, VUA = 0.075;
export function buocRo(r: Ro, giu: boolean, dt: number, rnd: () => number): 'nem' | 'xoet' | 'vao' | 'truot' | 'doi' | 'het' | null {
  if (r.xong) return null; r.t += dt; let k: 'nem' | 'xoet' | 'vao' | 'truot' | 'doi' | 'het' | null = null; const b = r.bay;
  if (b) { b.t += dt; if (!b.dem && b.t >= b.T) { b.dem = true; if (b.vao) { r.vao++; r.chuoi++; r.diem += b.vang ? 8 : 4; k = Math.abs(b.lech) < NGON ? 'xoet' : 'vao'; } else { r.chuoi = 0; k = 'truot'; } } if (b.t > b.T + 0.35) { r.bay = null; if (r.cho >= CHO_NEM.length) { r.xong = true; return 'het'; } } }
  if (r.t >= GIAY_RO && !r.bay) { r.xong = true; return 'het'; } if (r.doi > 0) { r.doi -= dt; return k; } if (r.cho >= CHO_NEM.length || (b && b.t < 0.45)) return k;
  if (giu) { r.giu = true; r.luc += dt / 1.05; if (r.luc < 1.12) return k; }
  if (r.giu && !r.bay) { const lech = r.luc - lucChuan(choRo(r)), a = Math.abs(lech); r.bay = { t: 0, T: 0.98, cho: choRo(r), lech, vao: a < NGON || (a < VUA && rnd() < 0.62), vang: r.qua === MOI_CHO - 1, dem: false }; r.giu = false; r.luc = 0; if (++r.qua >= MOI_CHO) { r.qua = 0; r.cho++; r.doi = 0.75; } return 'nem'; }
  return k;
}
/** Vị trí quả bóng đang bay, tính từ giữa sân. */
export function bongRo(b: NonNullable<Ro['bay']>): [number, number, number] {
  const c = CHO_NEM[b.cho], xa = b.vao ? 0 : kep(b.lech * 4.5, -0.75, 0.75) || 0.3, dx = RO.x - c.x, dz = RO.z - c.z, l = Math.hypot(dx, dz), tx = RO.x + (dx / l) * xa, tz = RO.z + (dz / l) * xa, y0 = 2.15, q = Math.min(1, b.t / b.T), vy = (RO.y + (b.vao ? 0.02 : 0.1) - y0 + (G * b.T * b.T) / 2) / b.T, t = Math.min(b.t, b.T), y = y0 + vy * t - (G * t * t) / 2, s = b.t - b.T;
  if (s <= 0) return [c.x + (tx - c.x) * q, y, c.z + (tz - c.z) * q]; if (b.vao) return [RO.x, Math.max(0.12, RO.y - 1.6 * s - 4.9 * s * s), RO.z]; return [tx - (dx / l) * s * 3.2, Math.max(0.12, RO.y + 0.1 + 2.2 * s - 4.9 * s * s), tz - (dz / l) * s * 3.2];
}
export const diemRo = (r: Ro) => Math.min(100, r.diem);

// ===== MÁNG TRƯỢT VÁN =====
export const MANG = { r: 3.2, day: 1.5, giay: 60 }, CUNG = MANG.day + (MANG.r * Math.PI) / 2;
export type Tro = 'xoay' | 'lat' | 'nam';
export interface Truot { /** Quãng dọc mặt máng tính từ giữa, dương là phía +z. */ u: number; v: number; /** Đang bay: cao so với mép, tốc độ đứng, bên nào. */ bay: { y: number; vy: number; ben: 1 | -1; T: number; t: number } | null; xoay: number; lat: number; nam: number; muc: { xoay: number; lat: number; nam: boolean }; diem: number; t: number; te: number; chuoi: number; cuoi: string; bay2: number; cao: number; xong: boolean; dap: number }
export const moiTruot = (): Truot => ({ u: CUNG - 0.05, v: -0.4, bay: null, xoay: 0, lat: 0, nam: 0, muc: { xoay: 0, lat: 0, nam: false }, diem: 0, t: 0, te: 0, chuoi: 0, cuoi: '', bay2: 0, cao: 0, xong: false, dap: 0 });
/** Cao độ và góc nghiêng mặt máng ở quãng u. */
export function matMang(u: number) { const a = Math.max(0, Math.abs(u) - MANG.day) / MANG.r, s = Math.sign(u); return { z: s * (Math.min(Math.abs(u), MANG.day) + MANG.r * Math.sin(Math.min(a, Math.PI / 2))), y: MANG.r * (1 - Math.cos(Math.min(a, Math.PI / 2))), a: s * Math.min(a, Math.PI / 2) }; }
export interface PhimTruot { day: boolean; trai: boolean; phai: boolean; lat: boolean; nam: boolean }
export function buocTruot(g: Truot, p: PhimTruot, dt: number): 'bay' | 'dap' | 'te' | 'day' | 'hut' | null {
  if (g.xong) return null; g.t += dt; let k: 'bay' | 'dap' | 'te' | 'day' | 'hut' | null = null; if (g.t >= MANG.giay && !g.bay) { g.xong = true; return null; }
  if (g.te > 0) { g.te -= dt; if (g.te <= 0) { g.u = Math.sign(g.u || 1) * (CUNG - 0.05); g.v = -Math.sign(g.u) * 0.4; } return null; } g.dap = Math.max(0, g.dap - dt);
  if (g.bay) {
    const b = g.bay; b.t += dt; b.vy -= G * dt; b.y += b.vy * dt; g.cao = Math.max(g.cao, b.y);
    // Mỗi phím ra một động tác, làm xong mới làm tiếp cái khác; đáp xuống khi chưa xong là té.
    if (p.trai) g.muc.xoay += 1; if (p.phai) g.muc.xoay -= 1; if (p.lat) g.muc.lat += 1; g.muc.nam = p.nam; const dx = g.muc.xoay * Math.PI - g.xoay, dl = g.muc.lat * Math.PI * 2 - g.lat; g.xoay += kep(dx, -11 * dt, 11 * dt); g.lat += kep(dl, 0, 14 * dt); if (p.nam) g.nam += dt;
    if (b.y <= 0 && b.vy < 0) {
      const chua = Math.abs(dx) > 0.75 || dl > 0.9, n = Math.abs(Math.round(g.xoay / Math.PI)), l = Math.round(g.lat / (Math.PI * 2)), o = Math.round(g.nam * 3); g.u = b.ben * (CUNG - 0.02); g.bay = null;
      if (chua) { g.te = 1.5; g.chuoi = 0; g.cuoi = 'Té rồi!'; g.v = 0; k = 'te'; }
      else { const ten = [n ? `Xoay ${n * 180}` : '', l ? `Lật ván${l > 1 ? ` x${l}` : ''}` : '', o ? 'Nắm ván' : ''].filter(Boolean), d = n * 2 + l * 3 + o + (ten.length > 1 ? 2 : 0), moi = ten.join(' + '); if (d) { g.chuoi = moi === g.cuoi ? 0 : Math.min(4, g.chuoi + 1); g.diem += d + Math.max(0, g.chuoi - 1); g.cuoi = moi; } g.v = -b.ben * Math.max(0, -b.vy) * 0.985; k = 'dap'; g.dap = 0.5; }
      g.xoay = g.lat = g.nam = 0; g.muc = { xoay: 0, lat: 0, nam: false };
    } return k;
  }
  // Nhún ở đáy máng thì được thêm đà, càng đúng giữa càng nhiều.
  if (p.day) { const a = Math.abs(g.u); if (a < 2.4 && g.bay2 <= 0) { g.v += Math.sign(g.v || 1) * 1.5 * (1 - a / 3.2); g.bay2 = 0.5; k = 'day'; } else { g.bay2 = 0.5; k = 'hut'; } } g.bay2 = Math.max(0, g.bay2 - dt);
  const { a } = matMang(g.u); g.v -= G * Math.sin(a) * dt; g.v *= 1 - 0.035 * dt; g.v = kep(g.v, -11.5, 11.5); g.u += g.v * dt;
  if (Math.abs(g.u) >= CUNG) { const ben = g.u > 0 ? 1 : -1, vy = Math.abs(g.v); if (vy < 1.1) { g.u = ben * (CUNG - 0.01); g.v = -ben * 0.3; } else { g.bay = { y: 0, vy, ben, T: (2 * vy) / G, t: 0 }; g.bay2 = 0; k = 'bay'; } }
  return k;
}
export const diemTruot = (g: Truot) => Math.min(100, g.diem);
