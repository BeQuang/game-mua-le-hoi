/** Cướp Cờ súng nước: hai đội bốn người, lấy cờ đội kia mang về đế của mình. Toạ độ tính từ giữa sân, đội 0 (Ớt) ở phía -z. Không dùng Three.js. */
export const SAN_CO = { x: -264, z: 163, rong: 16, dai: 26, de: 22.5 };
export const CC = { giay: 180, thang: 3, ra: 3.2, che: 1.6, trung: 34, /** Một giọt súng nước của người chơi làm máy ướt chừng này. */ giot: 4.2, kho: 9, tam: 12.5, nhat: 1.5, roi: 14, toc: 5.2, tocCo: 4.4 };
export const TEN_DOI_CO = ['Ớt', 'Biển'] as const, MAU_DOI_CO = ['#e8443a', '#2f8fd6'] as const;
export type DoiCo = 0 | 1;
/** Vật cản: hộp rộng `w` (theo x), dài `d` (theo z). `tron` là vật tròn. */
export interface VatCan { m: string; x: number; z: number; w: number; d: number; cao: number; ry?: number; s?: number; tint?: string; tron?: number }
const NUA: VatCan[] = [
  { m: 'cc-tuong', x: 0, z: -17.5, w: 4, d: 0.8, cao: 1.5, tint: '#ff7a5c' }, { m: 'cc-tuong', x: -8, z: -12.5, w: 0.8, d: 4, cao: 1.5, ry: Math.PI / 2, tint: '#ffd23f' }, { m: 'cc-tuong', x: 7.5, z: -13.5, w: 4, d: 0.8, cao: 1.5, tint: '#ff7a5c' },
  { m: 'cc-tuong', x: -4.5, z: -6.5, w: 4, d: 0.8, cao: 1.5, tint: '#ffd23f' }, { m: 'cc-tuong', x: 11.5, z: -4.5, w: 0.8, d: 4, cao: 1.5, ry: Math.PI / 2, tint: '#7de06a' },
  { m: 'cc-tru', x: 2.6, z: -10, w: 1.7, d: 1.7, cao: 2.2, tint: '#ff8a3d', tron: 0.85 }, { m: 'cc-tru', x: -12.6, z: -6, w: 1.7, d: 1.7, cao: 2.2, tint: '#7de06a', tron: 0.85 }, { m: 'cc-dua', x: -12, z: -19, w: 3, d: 3, cao: 2.7, tron: 1.5 },
  { m: 'cc-phao', x: 6, z: -4, w: 2, d: 2, cao: 2, tron: 1 }, { m: 'cc-phao', x: 12.6, z: -19, w: 2, d: 2, cao: 2, tron: 1 },
];
export const VAT_CAN: VatCan[] = [...NUA, ...NUA.map((v) => ({ ...v, x: -v.x, z: -v.z })), { m: 'cc-thap', x: 0, z: 0, w: 2.6, d: 2.6, cao: 5 }];
/** Đoạn thẳng có bị vật cản chắn không; `no` là nới thêm quanh vật. */
export function chan(ax: number, az: number, bx: number, bz: number, no = 0): boolean {
  const dx = bx - ax, dz = bz - az;
  for (const v of VAT_CAN) {
    let t0 = 0, t1 = 1, ok = true; for (const [a, d, c, h] of [[ax, dx, v.x, v.w / 2 + no], [az, dz, v.z, v.d / 2 + no]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(a - c) > h) ok = false; continue; } const p = (c - h - a) / d, q = (c + h - a) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (ok && t0 < t1) return true;
  }
  return false;
}
// ----- Tìm đường trên lưới một mét -----
const NX = SAN_CO.rong * 2, NZ = SAN_CO.dai * 2, tam = (i: number, n: number) => i - n / 2 + 0.5, o = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v + n / 2)));
const TRONG = Array.from({ length: NX * NZ }, (_, i) => { const x = tam(i % NX, NX), z = tam(Math.floor(i / NX), NZ); return !VAT_CAN.some((v) => Math.abs(x - v.x) < v.w / 2 + 0.5 && Math.abs(z - v.z) < v.d / 2 + 0.5); });
const NHO = new Map<number, Int16Array>();
/** Khoảng cách từ mọi ô tới ô đích; nhớ lại vì các máy hay chạy về cùng một chỗ. */
function toa(dich: number): Int16Array {
  const cu = NHO.get(dich); if (cu) return cu; const d = new Int16Array(NX * NZ).fill(9999), q = [dich]; d[dich] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % NX, z = (c - x) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = z + b, n = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NZ || !TRONG[n] || d[n] < 9999) continue; d[n] = d[c] + 1; q.push(n); } }
  if (NHO.size > 400) NHO.clear(); NHO.set(dich, d); return d;
}
/** Điểm nên đi tới ngay bây giờ để rốt cuộc tới được đích. */
export function buoc(x: number, z: number, tx: number, tz: number): [number, number] {
  if (!chan(x, z, tx, tz, 0.45)) return [tx, tz];
  const d = toa(o(tz, NZ) * NX + o(tx, NX)), cx = o(x, NX), cz = o(z, NZ); let best = 9999, r: [number, number] = [tx, tz];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = cx + a, v = cz + b; if ((!a && !b) || u < 0 || v < 0 || u >= NX || v >= NZ || !TRONG[v * NX + u] || (a && b && (!TRONG[cz * NX + u] || !TRONG[v * NX + cx]))) continue; const k = d[v * NX + u] + (a && b ? -0.3 : 0); if (k < best) { best = k; r = [tam(u, NX), tam(v, NZ)]; } }
  return r;
}
/** Đẩy người ra khỏi vật cản và giữ trong sân. */
export function giuTrong(x: number, z: number, r = 0.4): [number, number] {
  for (const v of VAT_CAN) { const dx = x - v.x, dz = z - v.z, a = v.w / 2 + r - Math.abs(dx), b = v.d / 2 + r - Math.abs(dz); if (a > 0 && b > 0) { if (a < b) x += (dx < 0 ? -1 : 1) * a; else z += (dz < 0 ? -1 : 1) * b; } }
  return [Math.max(-SAN_CO.rong + r, Math.min(SAN_CO.rong - r, x)), Math.max(-SAN_CO.dai + r, Math.min(SAN_CO.dai - r, z))];
}

export interface NguoiCo { id: string; doi: DoiCo; may: boolean; x: number; z: number; h: number; uot: number; /** Còn bao lâu mới được vào lại, 0 là đang chơi. */ ra: number; che: number; /** Đếm số lần bóp cò, và đang nhắm ai. */ phat: number; ngam: string; ban: number; ben: number; nghi: number; dich: [number, number]; khoLai: number; di: boolean }
export interface CoDoi { x: number; z: number; /** Ai đang cầm. */ giu: string; /** Nằm đất bao lâu rồi; -1 là đang ở đế. */ dat: number }
export type ViecCo = { v: 'lay' | 'roi' | 've' | 'diem' | 'ra' | 'het'; doi: DoiCo; ai: string };
export interface TranCo { t: number; tiSo: [number, number]; co: [CoDoi, CoDoi]; ng: NguoiCo[]; het: boolean; kho: number }
export const deCo = (d: DoiCo) => ({ x: 0, z: d ? SAN_CO.de : -SAN_CO.de });
export const choVao = (d: DoiCo, i: number): [number, number] => [[-3.5, 3.5, -6.5, 6.5][i % 4], (d ? 1 : -1) * (SAN_CO.dai - 2.2)];
const coNha = (d: DoiCo): CoDoi => ({ ...deCo(d), giu: '', dat: -1 });
export const nguoiMoi = (id: string, doi: DoiCo, may: boolean, i: number): NguoiCo => { const [x, z] = choVao(doi, i); return { id, doi, may, x, z, h: doi ? Math.PI : 0, uot: 0, ra: 0, che: CC.che, phat: 0, ngam: '', ban: 1.5 + (i % 4) * 0.3, ben: i % 2 ? 1 : -1, nghi: 0, dich: [x, z], khoLai: 0, di: false }; };
/** Tám máy đánh số 0..7, bốn máy đầu là đội 0. Người thật vào đội nào thì máy đội đó bớt đi. `kho` từ 0.6 (dễ) tới 1.2. */
export const tranCo = (kho = 0.85): TranCo => ({ t: 0, tiSo: [0, 0], co: [coNha(0), coNha(1)], ng: [], het: false, kho });
export function capNhatNguoi(t: TranCo, that: { id: string; doi: DoiCo }[]) {
  t.ng = t.ng.filter((q) => q.may || that.some((p) => p.id === q.id && p.doi === q.doi));
  for (const p of that) if (!t.ng.some((q) => q.id === p.id)) t.ng.push(nguoiMoi(p.id, p.doi, false, t.ng.length));
  for (const d of [0, 1] as const) { const n = Math.max(0, 4 - that.filter((p) => p.doi === d).length), cu = t.ng.filter((q) => q.may && q.doi === d); for (let k = 0; k < 4; k++) { const id = `b${d * 4 + k}`, co = cu.some((q) => q.id === id), can = k < n; if (can && !co) t.ng.push(nguoiMoi(id, d, true, 3 - k)); else if (!can && co) { roiCo(t, id); t.ng = t.ng.filter((q) => q.id !== id); } } }
  for (const c of t.co) if (c.giu && !t.ng.some((q) => q.id === c.giu)) { c.giu = ''; c.dat = 0; }
}
const roiCo = (t: TranCo, id: string) => { for (const c of t.co) if (c.giu === id) { c.giu = ''; c.dat = 0; return true; } return false; };
/** Ai đó ướt nhẹp: rớt cờ, về đế hong khô. */
export function uotNhep(t: TranCo, q: NguoiCo, viec: ViecCo[]) { if (q.ra > 0) return; if (roiCo(t, q.id)) viec.push({ v: 'roi', doi: q.doi, ai: q.id }); q.ra = CC.ra; q.uot = 0; viec.push({ v: 'ra', doi: q.doi, ai: q.id }); if (q.may) { [q.x, q.z] = choVao(q.doi, Number(q.id.slice(1))); q.h = q.doi ? Math.PI : 0; } }
export function lamUot(t: TranCo, q: NguoiCo, n: number, viec: ViecCo[]) { if (q.ra > 0 || q.che > 0 || t.het) return; q.uot += n; q.khoLai = 2.5; if (q.uot >= 100) uotNhep(t, q, viec); }

/** Máy quyết định chạy đi đâu. Máy số 0 mỗi đội giữ nhà, số 1 và 2 đi cướp, số 3 tuỳ lúc. */
function chonDich(t: TranCo, q: NguoiCo, rnd: () => number): [number, number] {
  const ta = t.co[q.doi], dich = t.co[1 - q.doi], vai = Number(q.id.slice(1)) % 4, nha = deCo(q.doi), dau = q.doi ? -1 : 1, gan = (c: CoDoi) => t.ng.filter((p) => p.may && p.doi === q.doi && !p.ra).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]?.id === q.id;
  if (dich.giu === q.id) return [nha.x, nha.z];
  if (ta.giu) { if (vai !== 2 || Math.hypot(ta.x - q.x, ta.z - q.z) < 14) return [ta.x, ta.z]; } else if (ta.dat >= 0 && (gan(ta) || vai === 0)) return [ta.x, ta.z];
  if (vai === 0) { const e = t.ng.filter((p) => p.doi !== q.doi && !p.ra && p.z * dau < -4).sort((a, b) => Math.hypot(a.x, a.z - nha.z) - Math.hypot(b.x, b.z - nha.z))[0]; return e ? [e.x * 0.6, (e.z + nha.z) / 2] : [(rnd() - 0.5) * 12, nha.z + dau * (3 + rnd() * 5)]; }
  if (dich.giu) { const c = t.ng.find((p) => p.id === dich.giu); return c ? [c.x + (vai - 2) * 2.5, c.z + dau * -1.5] : [0, 0]; }
  if (vai === 3 && rnd() < 0.45) return [(rnd() - 0.5) * 20, (rnd() - 0.5) * 12];
  // Đi vòng một bên trước khi vào đế cờ.
  if (Math.abs(q.z - dich.z) > 16 && rnd() < 0.7) return [(vai === 1 ? -1 : 1) * q.ben * (5 + rnd() * 8), dich.z - dau * 13]; return [dich.x, dich.z];
}
/** Một bước của trận, chỉ máy giữ trận chạy. Người thật do nơi khác đặt x, z trước. */
export function chayTran(t: TranCo, dt: number, rnd: () => number = Math.random): ViecCo[] {
  const viec: ViecCo[] = []; if (t.het) return viec; t.t += dt;
  for (const q of t.ng) {
    if (q.ra > 0) { q.ra -= dt; if (q.ra <= 0) { q.ra = 0; q.che = CC.che; q.uot = 0; } continue; }
    q.che = Math.max(0, q.che - dt); q.khoLai -= dt; if (q.khoLai <= 0) q.uot = Math.max(0, q.uot - CC.kho * dt); if (!q.may) continue;
    if ((q.nghi -= dt) <= 0) { const xa = Math.hypot(q.dich[0] - q.x, q.dich[1] - q.z), gap = !!t.co[q.doi].giu || t.co[1 - q.doi].giu === q.id || t.co[q.doi].dat >= 0; q.nghi = 0.35 + rnd() * 0.25; if (gap || xa < 1.6 || rnd() < 0.16) { q.dich = chonDich(t, q, rnd); q.dich = giuTrong(...q.dich); } if (rnd() < 0.12) q.ben *= -1; }
    const mang = t.co[1 - q.doi].giu === q.id, e = t.ng.filter((p) => p.doi !== q.doi && !p.ra && !p.che && Math.hypot(p.x - q.x, p.z - q.z) < CC.tam && !chan(q.x, q.z, p.x, p.z)).sort((a, b) => (t.co[q.doi].giu === a.id ? -20 : 0) + Math.hypot(a.x - q.x, a.z - q.z) - (t.co[q.doi].giu === b.id ? -20 : 0) - Math.hypot(b.x - q.x, b.z - q.z))[0];
    const [bx, bz] = buoc(q.x, q.z, ...q.dich); let vx = bx - q.x, vz = bz - q.z; const l = Math.hypot(vx, vz); q.di = l > 0.35; if (l > 0.01) { vx /= l; vz /= l; }
    if (e && !mang) { const d = Math.hypot(e.x - q.x, e.z - q.z) || 1; vx = vx * 0.75 - ((e.z - q.z) / d) * q.ben * 0.55; vz = vz * 0.75 + ((e.x - q.x) / d) * q.ben * 0.55; q.di = true; }
    for (const p of t.ng) if (p !== q && !p.ra) { const ex = q.x - p.x, ez = q.z - p.z, d = Math.hypot(ex, ez) || 1; if (d < 1.2) { vx += (ex / d) * (1.2 - d); vz += (ez / d) * (1.2 - d); } }
    const v = (mang ? CC.tocCo : CC.toc) * (0.82 + 0.18 * t.kho) * (e && !mang ? 0.72 : 1), n = Math.hypot(vx, vz) || 1; if (q.di) [q.x, q.z] = giuTrong(q.x + (vx / n) * v * dt, q.z + (vz / n) * v * dt);
    const h = e ? Math.atan2(e.x - q.x, e.z - q.z) : Math.atan2(vx, vz); if (e || q.di) q.h += Math.atan2(Math.sin(h - q.h), Math.cos(h - q.h)) * Math.min(1, dt * 9);
    if ((q.ban -= dt) <= 0) { if (!e) q.ban = 0.2; else { q.ban = (0.75 + rnd() * 0.7) / t.kho; q.phat++; q.ngam = e.id; if (e.may && rnd() < 0.5 - Math.hypot(e.x - q.x, e.z - q.z) * 0.024) lamUot(t, e, CC.trung, viec); } }
  }
  for (const d of [0, 1] as const) {
    const c = t.co[d]; if (c.giu) { const q = t.ng.find((p) => p.id === c.giu)!; c.x = q.x; c.z = q.z; const n = deCo(q.doi); if (Math.hypot(q.x - n.x, q.z - n.z) < 2) { t.tiSo[q.doi]++; t.co[d] = coNha(d); viec.push({ v: 'diem', doi: q.doi, ai: q.id }); } continue; }
    if (c.dat >= 0 && (c.dat += dt) > CC.roi) { t.co[d] = coNha(d); viec.push({ v: 've', doi: d, ai: '' }); continue; }
    for (const q of t.ng) { if (q.ra || Math.hypot(q.x - c.x, q.z - c.z) > CC.nhat) continue; if (q.doi !== d) { c.giu = q.id; c.dat = 0; viec.push({ v: 'lay', doi: q.doi, ai: q.id }); break; } if (c.dat > 0.4) { t.co[d] = coNha(d); viec.push({ v: 've', doi: d, ai: q.id }); break; } }
  }
  if (Math.max(...t.tiSo) >= CC.thang || t.t >= CC.giay) { t.het = true; viec.push({ v: 'het', doi: t.tiSo[0] >= t.tiSo[1] ? 0 : 1, ai: '' }); }
  return viec;
}
/** Gói trận thành mảng số cho bạn bè; mở ra bằng `moTran`. */
const r1 = (v: number) => Math.round(v * 10) / 10;
export const goiTran = (t: TranCo): unknown[] => [r1(t.t), ...t.tiSo, +t.het, ...t.co.flatMap((c) => [r1(c.x), r1(c.z), c.giu, r1(c.dat)]), t.ng.filter((q) => q.may).map((q) => [Number(q.id.slice(1)), r1(q.x), r1(q.z), r1(q.h), Math.round(q.uot), r1(q.ra), q.phat, q.ngam, +q.di])];
export function moTran(t: TranCo, g: unknown[]): boolean {
  const so = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo), chu = (v: unknown) => (typeof v === 'string' ? v.slice(0, 40) : ''); if (!Array.isArray(g) || g.length < 13 || !Array.isArray(g[12])) return false;
  t.t = so(g[0], 0, 999); t.tiSo = [so(g[1], 0, 99), so(g[2], 0, 99)]; t.het = g[3] === 1; t.co = [0, 1].map((i) => ({ x: so(g[4 + i * 4], -30, 30), z: so(g[5 + i * 4], -30, 30), giu: chu(g[6 + i * 4]), dat: so(g[7 + i * 4], -1, 99) })) as [CoDoi, CoDoi];
  const moi: NguoiCo[] = []; for (const b of g[12].slice(0, 8)) { if (!Array.isArray(b)) continue; const k = Math.round(so(b[0], 0, 7)), id = `b${k}`, q = t.ng.find((p) => p.id === id) ?? nguoiMoi(id, k > 3 ? 1 : 0, true, 3 - (k % 4)); q.dich = [so(b[1], -30, 30), so(b[2], -30, 30)]; if (!t.ng.includes(q) || Math.hypot(q.dich[0] - q.x, q.dich[1] - q.z) > 5) [q.x, q.z] = q.dich; q.h = so(b[3], -99, 99); q.uot = so(b[4], 0, 100); q.ra = so(b[5], 0, 9); q.phat = so(b[6], 0, 1e6); q.ngam = chu(b[7]); q.di = b[8] === 1; moi.push(q); }
  t.ng = moi; return true;
}
/** Điểm của một người sau trận. */
export const diemCo = (q: { diem: number; tra: number; ha: number; thang: boolean }) => q.diem * 20 + q.tra * 6 + q.ha * 4 + (q.thang ? 20 : 0);
