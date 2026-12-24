/** Ba tủ game thùng: Rắn Săn Mồi, Xếp Gạch, Phá Gạch. Chỉ có luật chơi, vẽ ở nơi khác. Không dùng Three.js. */
export interface Nut { trai: boolean; phai: boolean; len: boolean; xuong: boolean; /** Vừa bấm. */ xoay: boolean; tha: boolean }
export const KHONG: Nut = { trai: false, phai: false, len: false, xuong: false, xoay: false, tha: false };
export type Keu = 'an' | 'cham' | 'no' | 'thua' | null;
type Rnd = () => number;

export interface Ran { loai: 'ran-san-moi'; w: number; h: number; than: [number, number][]; di: [number, number]; ke: [number, number][]; moi: [number, number]; vang: { x: number; y: number; t: number } | null; diem: number; an: number; t: number; thua: boolean }
export const moiRan = (rnd: Rnd): Ran => { const g: Ran = { loai: 'ran-san-moi', w: 18, h: 20, than: [[8, 10], [7, 10], [6, 10]], di: [1, 0], ke: [], moi: [13, 10], vang: null, diem: 0, an: 0, t: 0, thua: false }; void rnd; return g; };
const trong = (g: Ran, rnd: Rnd): [number, number] => { for (let i = 0; i < 400; i++) { const x = Math.floor(rnd() * g.w), y = Math.floor(rnd() * g.h); if (!g.than.some((q) => q[0] === x && q[1] === y)) return [x, y]; } return [0, 0]; };
export function choiRan(g: Ran, n: Nut, dt: number, rnd: Rnd): Keu {
  if (g.thua) return null; const cu = g.ke.at(-1) ?? g.di, xin = (x: number, y: number) => { if (g.ke.length < 2 && (cu[0] !== -x || cu[1] !== -y) && (cu[0] !== x || cu[1] !== y)) g.ke.push([x, y]); };
  if (n.trai) xin(-1, 0); else if (n.phai) xin(1, 0); else if (n.len) xin(0, -1); else if (n.xuong) xin(0, 1);
  if (g.vang && (g.vang.t -= dt) <= 0) g.vang = null; g.t += dt; const nhip = Math.max(0.065, 0.16 - g.an * 0.0032); if (g.t < nhip) return null; g.t -= nhip; g.di = g.ke.shift() ?? g.di;
  const x = (g.than[0][0] + g.di[0] + g.w) % g.w, y = (g.than[0][1] + g.di[1] + g.h) % g.h; if (g.than.slice(0, -1).some((q) => q[0] === x && q[1] === y)) { g.thua = true; return 'thua'; }
  g.than.unshift([x, y]); if (g.vang && g.vang.x === x && g.vang.y === y) { g.vang = null; g.diem += 5; return 'no'; }
  if (g.moi[0] === x && g.moi[1] === y) { g.diem++; g.an++; g.moi = trong(g, rnd); if (g.an % 5 === 0) { const [a, b] = trong(g, rnd); g.vang = { x: a, y: b, t: 6 }; } return 'an'; }
  g.than.pop(); return null;
}

/** Bảy khối gạch, mỗi khối bốn ô quanh tâm. */
export const KHOI: [number, number][][] = [[[-1, 0], [0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[-1, 0], [0, 0], [1, 0], [0, -1]], [[-1, 0], [0, 0], [0, -1], [1, -1]], [[-1, -1], [0, -1], [0, 0], [1, 0]], [[-1, -1], [-1, 0], [0, 0], [1, 0]], [[1, -1], [-1, 0], [0, 0], [1, 0]]];
export interface Xep { loai: 'xep-gach'; w: number; h: number; o: number[]; k: number; o4: [number, number][]; x: number; y: number; sau: number; tui: number[]; t: number; giu: number; diem: number; hang: number; thua: boolean; /** Hàng vừa nổ, để nháy. */ no: number[]; chop: number }
const lay = (g: Xep, rnd: Rnd) => { if (!g.tui.length) { g.tui = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [g.tui[i], g.tui[j]] = [g.tui[j], g.tui[i]]; } } return g.tui.pop()!; };
export const vua = (g: Xep, o: [number, number][], x: number, y: number) => o.every(([a, b]) => x + a >= 0 && x + a < g.w && y + b < g.h && (y + b < 0 || !g.o[(y + b) * g.w + x + a]));
export function moiXep(rnd: Rnd): Xep { const g: Xep = { loai: 'xep-gach', w: 10, h: 18, o: Array(180).fill(0), k: 0, o4: [], x: 4, y: 1, sau: 0, tui: [], t: 0, giu: 0, diem: 0, hang: 0, thua: false, no: [], chop: 0 }; g.k = lay(g, rnd); g.sau = lay(g, rnd); g.o4 = KHOI[g.k]; return g; }
const cap = (g: Xep) => Math.floor(g.hang / 6);
export const bong = (g: Xep) => { let y = g.y; while (vua(g, g.o4, g.x, y + 1)) y++; return y; };
function dat(g: Xep, rnd: Rnd): Keu {
  for (const [a, b] of g.o4) if (g.y + b >= 0) g.o[(g.y + b) * g.w + g.x + a] = g.k + 1; g.no = []; for (let y = 0; y < g.h; y++) if (g.o.slice(y * g.w, (y + 1) * g.w).every(Boolean)) g.no.push(y);
  for (const y of g.no) { g.o.splice(y * g.w, g.w); g.o.unshift(...Array(g.w).fill(0)); } const n = g.no.length; if (n) { g.hang += n; g.diem += [0, 40, 100, 200, 400][n]; g.chop = 0.25; }
  g.k = g.sau; g.sau = lay(g, rnd); g.o4 = KHOI[g.k]; g.x = 4; g.y = 1; g.t = 0; if (!vua(g, g.o4, g.x, g.y)) { g.thua = true; return 'thua'; } return n ? 'no' : 'cham';
}
export function choiXep(g: Xep, n: Nut, dt: number, rnd: Rnd): Keu {
  if (g.thua) return null; g.chop = Math.max(0, g.chop - dt); const huong = +n.phai - +n.trai; if (!huong) g.giu = 0; else { const moi = g.giu === 0; g.giu += dt; if ((moi || g.giu > 0.24) && vua(g, g.o4, g.x + huong, g.y)) { g.x += huong; if (!moi) g.giu -= 0.05; } }
  if (n.xoay && g.k !== 1) { const o = g.o4.map(([a, b]): [number, number] => [-b, a]); for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) if (vua(g, o, g.x + a, g.y + b)) { g.o4 = o; g.x += a; g.y += b; break; } }
  if (n.tha) { const y = bong(g); g.diem += y - g.y; g.y = y; return dat(g, rnd); }
  g.t += dt * (n.xuong ? 14 : 1); const nhip = Math.max(0.09, 0.62 * 0.84 ** cap(g)); if (g.t < nhip) return null; g.t = Math.min(g.t - nhip, nhip); if (vua(g, g.o4, g.x, g.y + 1)) { g.y++; return null; } return dat(g, rnd);
}

export interface Pha { loai: 'pha-gach'; w: number; h: number; vot: number; rong: number; bong: { x: number; y: number; vx: number; vy: number }[]; gach: { x: number; y: number; mau: number; mang: number }[]; qua: { x: number; y: number; k: 'dai' | 'ba' }[]; mang: number; man: number; diem: number; dai: number; cho: boolean; thua: boolean }
const xepTuong = (man: number) => { const o: Pha['gach'] = []; for (let y = 0; y < 5 + Math.min(3, man); y++) for (let x = 0; x < 9; x++) if ((man % 3 === 0 || (man % 3 === 1 ? (x + y) % 3 : Math.abs(x - 4) + (y % 4) < 7 - (y % 2))) as boolean) o.push({ x: 10 + x * 20, y: 34 + y * 11, mau: y % 6, mang: y === 0 ? 2 : 1 }); return o; };
const giao = (g: Pha) => { g.cho = true; g.bong = [{ x: g.vot, y: 226, vx: 0, vy: 0 }]; g.dai = 0; g.qua = []; };
export function moiPha(): Pha { const g: Pha = { loai: 'pha-gach', w: 180, h: 240, vot: 90, rong: 34, bong: [], gach: xepTuong(0), qua: [], mang: 3, man: 0, diem: 0, dai: 0, cho: true, thua: false }; giao(g); return g; }
export function choiPha(g: Pha, n: Nut, dt: number, rnd: Rnd): Keu {
  if (g.thua) return null; let keu: Keu = null; g.dai = Math.max(0, g.dai - dt); g.rong = g.dai ? 52 : 34; g.vot = Math.max(g.rong / 2, Math.min(g.w - g.rong / 2, g.vot + (+n.phai - +n.trai) * 190 * dt)); const toc = 118 + g.man * 14 + Math.min(40, g.diem / 25);
  if (g.cho) { g.bong[0].x = g.vot; if (n.xoay || n.tha) { g.cho = false; const a = (rnd() - 0.5) * 0.9; g.bong[0].vx = Math.sin(a) * toc; g.bong[0].vy = -Math.cos(a) * toc; } return null; }
  for (const b of g.bong) for (let i = 0; i < 4; i++) {
    const h = dt / 4; b.x += b.vx * h; b.y += b.vy * h; if (b.x < 3 || b.x > g.w - 3) { b.x = Math.max(3, Math.min(g.w - 3, b.x)); b.vx *= -1; keu ??= 'cham'; } if (b.y < 19) { b.y = 19; b.vy = Math.abs(b.vy); keu ??= 'cham'; }
    if (b.vy > 0 && b.y > 226 && b.y < 233 && Math.abs(b.x - g.vot) < g.rong / 2 + 3) { const a = ((b.x - g.vot) / (g.rong / 2)) * 1.05; b.vx = Math.sin(a) * toc; b.vy = -Math.cos(a) * toc; keu ??= 'cham'; }
    const q = g.gach.findIndex((k) => Math.abs(b.x - k.x) < 12.5 && Math.abs(b.y - k.y) < 8); if (q < 0) continue; const k = g.gach[q]; if (Math.abs(b.x - k.x) / 12.5 > Math.abs(b.y - k.y) / 8) b.vx = Math.abs(b.vx) * Math.sign(b.x - k.x || 1); else b.vy = Math.abs(b.vy) * Math.sign(b.y - k.y || 1);
    if (--k.mang <= 0) { g.gach.splice(q, 1); g.diem += 10; if (rnd() < 0.12) g.qua.push({ x: k.x, y: k.y, k: rnd() < 0.5 ? 'dai' : 'ba' }); } keu = 'an';
  }
  g.bong = g.bong.filter((b) => b.y < g.h + 6);
  g.qua = g.qua.filter((q) => { q.y += 62 * dt; if (q.y > 224 && q.y < 236 && Math.abs(q.x - g.vot) < g.rong / 2 + 6) { keu = 'no'; if (q.k === 'dai') g.dai = 12; else { const b = g.bong[0]; if (b) for (const a of [-0.5, 0.5]) g.bong.push({ x: b.x, y: b.y, vx: b.vx * Math.cos(a) - b.vy * Math.sin(a), vy: b.vx * Math.sin(a) + b.vy * Math.cos(a) }); } return false; } return q.y < g.h + 8; });
  if (!g.gach.length) { g.man++; g.diem += 100; g.gach = xepTuong(g.man); giao(g); return 'no'; }
  if (!g.bong.length) { if (--g.mang <= 0) { g.thua = true; return 'thua'; } giao(g); return 'thua'; }
  return keu;
}
export type Game = Ran | Xep | Pha;
export const moiGame = (id: Game['loai'], rnd: Rnd): Game => (id === 'ran-san-moi' ? moiRan(rnd) : id === 'xep-gach' ? moiXep(rnd) : moiPha());
export const choiGame = (g: Game, n: Nut, dt: number, rnd: Rnd): Keu => (g.loai === 'ran-san-moi' ? choiRan(g, n, dt, rnd) : g.loai === 'xep-gach' ? choiXep(g, n, dt, rnd) : choiPha(g, n, dt, rnd));
