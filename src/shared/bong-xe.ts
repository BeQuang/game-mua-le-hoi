/** Bóng đá xe: luật chơi, trái bóng, xe và máy lái. Toạ độ tính từ giữa sân, đội 0 (cam) đá về phía +x. Không dùng Three.js. */
export const SAN_XE = { x: 507, z: -20, dai: 32, rong: 20, goc: 7, bong: 1.7, khungZ: 6.5, khungY: 5.6, sau: 3.6, tran: 13, phut: 150, them: 60 };
export type Doi = 0 | 1;
export interface LenhXe { ga: number; lai: number; nhay: boolean; bom: boolean }
export interface XeSan { id: string; doi: Doi; may: boolean; x: number; y: number; z: number; h: number; v: number; truot: number; vy: number; nang: number; nhay: number; /** Xe do máy khác điều khiển: chỉ dời theo tin nhận được. */ xa: boolean; vx: number; vz: number; lenh: LenhXe; kho: number }
export interface Bong { x: number; y: number; z: number; vx: number; vy: number; vz: number }
export type Pha = 'cho' | 'da' | 'ghi' | 'het';
export interface Tran { pha: Pha; t: number; con: number; them: boolean; tiSo: [number, number]; bong: Bong; xe: XeSan[]; cham: string; lanGhi: { doi: Doi; ai: string; vx: number }; sao: { x: number; z: number; cho: number }[] }
export interface ViecTran { va: number; ghi: boolean; coi: boolean; het: boolean; nhat: string }

const S = SAN_XE, KHONG: LenhXe = { ga: 0, lai: 0, nhay: false, bom: false }, kep = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), goc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const TOP = 19, BOM = 28, NAPSAO = 0.5;
export const xeMoi = (id: string, doi: Doi, may: boolean, kho = 1): XeSan => ({ id, doi, may, x: 0, y: 0, z: 0, h: 0, v: 0, truot: 0, vy: 0, nang: 0.5, nhay: 0, xa: false, vx: 0, vz: 0, lenh: { ...KHONG }, kho });
export function tranMoi(xe: XeSan[]): Tran {
  const t: Tran = { pha: 'cho', t: 3, con: S.phut, them: false, tiSo: [0, 0], bong: { x: 0, y: S.bong, z: 0, vx: 0, vy: 0, vz: 0 }, xe, cham: '', lanGhi: { doi: 0, ai: '', vx: 0 }, sao: [[-18, -13], [18, 13], [-18, 13], [18, -13], [0, -16], [0, 16]].map(([x, z]) => ({ x, z, cho: 0 })) };
  giaoBong(t); return t;
}
/** Chỗ đứng lúc giao bóng của xe thứ `i` trong đội. */
export function choDung(doi: Doi, i: number) { const s = doi ? 1 : -1; return { x: s * (13 + (i % 3) * 5), z: [0, -8, 8, -4, 4][i % 5], h: doi ? -Math.PI / 2 : Math.PI / 2 }; }
export function giaoBong(t: Tran) {
  Object.assign(t.bong, { x: 0, y: S.bong + 0.6, z: 0, vx: 0, vy: 0, vz: 0 }); t.pha = 'cho'; t.t = 3; t.cham = '';
  for (const d of [0, 1] as const) t.xe.filter((q) => q.doi === d).sort((a, b) => +a.may - +b.may).forEach((q, i) => { if (!q.xa) { const c = choDung(d, i); Object.assign(q, c, { z: c.z + (Math.random() - 0.5) * 1.6, x: c.x + (Math.random() - 0.5) * 1.6, y: 0, v: 0, vy: 0, truot: 0, vx: 0, vz: 0, nang: Math.max(q.nang, 0.5) }); } });
}
/** Giữ một quả cầu bán kính r trong sân. Trả về lực đập vào vách. */
function giu(p: { x: number; y: number; z: number; vx: number; vz: number }, r: number, nay: number): number {
  let luc = 0;
  const day = (nx: number, nz: number, d: number) => { const s = p.x * nx + p.z * nz - d; if (s <= 0) return; p.x -= nx * s; p.z -= nz * s; const v = p.vx * nx + p.vz * nz; if (v > 0) { luc = Math.max(luc, v); p.vx -= nx * v * (1 + nay); p.vz -= nz * v * (1 + nay); } };
  const trong = Math.abs(p.x) > S.dai - r && Math.abs(p.z) < S.khungZ - r * 0.45 && p.y < S.khungY - r * 0.4;
  if (trong) { day(Math.sign(p.x), 0, S.dai + S.sau - r); if (Math.abs(p.x) > S.dai) day(0, Math.sign(p.z), S.khungZ - r * 0.45); return luc; }
  day(Math.sign(p.x), 0, S.dai - r); day(0, Math.sign(p.z), S.rong - r);
  const k = Math.SQRT1_2; day(Math.sign(p.x) * k, Math.sign(p.z) * k, (S.dai + S.rong - S.goc) * k - r);
  return luc;
}
/** Một bước lái: ga, rẽ, tăng tốc, nhảy. */
export function laiXe(q: XeSan, dt: number) {
  const l = q.lenh, dat = q.y <= 0.001, bom = l.bom && q.nang > 0, top = (bom ? BOM : TOP) * q.kho;
  q.nang = bom ? Math.max(0, q.nang - dt * 0.42) : Math.min(1, q.nang + dt * 0.045); q.nhay = Math.max(0, q.nhay - dt);
  if (dat) {
    const ga = bom ? 1 : l.ga;
    if (ga > 0) q.v += (q.v < 0 ? 46 : 26 * (1 - 0.82 * Math.max(0, q.v / top))) * ga * (bom ? 1.7 : 1) * dt; else if (ga < 0) q.v += (q.v > 0 ? 44 : 20) * ga * dt; else q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), (3 + Math.abs(q.v) * 0.5) * dt);
    if (q.v > top) q.v -= (q.v - top) * 2.4 * dt; q.v = Math.max(-TOP * 0.55, q.v);
    const f = Math.abs(q.v), re = -l.lai * 3.1 * Math.min(1, f / 5) / (1 + f * 0.022) * Math.sign(q.v || 1);
    q.h += re * dt; q.truot += (-re * f * 0.1 - q.truot) * Math.min(1, 7 * dt);
    if (l.nhay && !q.nhay) { q.vy = 8.6; q.nhay = 0.5; }
  } else { q.h -= l.lai * 2.2 * dt; if (bom) { q.v = Math.min(top, q.v + 14 * dt); q.vy += 7 * dt; } }
  q.vy -= 19 * dt; q.y += q.vy * dt; if (q.y <= 0) { q.y = 0; q.vy = Math.max(0, q.vy); }
  const s = Math.sin(q.h), c = Math.cos(q.h); q.vx = s * q.v + c * q.truot; q.vz = c * q.v - s * q.truot;
  q.x += q.vx * dt; q.z += q.vz * dt;
  if (giu(q, 1.35, 0)) q.v = kep(q.vx * s + q.vz * c, -TOP, BOM);
}
/** Bóng chạm thân xe: thân là khối hộp dài 4,2 rộng 2 cao 1,4. */
function chamBong(b: Bong, q: XeSan): number {
  const s = Math.sin(q.h), c = Math.cos(q.h), dx = b.x - q.x, dz = b.z - q.z, dy = b.y - q.y; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) return 0;
  const f = dx * s + dz * c, r = dx * c - dz * s, pf = kep(f, -2.1, 2.1), pr = kep(r, -1, 1), py = kep(dy, 0.2, 1.4);
  let nf = f - pf, nr = r - pr, ny = dy - py, d = Math.hypot(nf, nr, ny); if (d >= S.bong) return 0;
  if (d < 1e-3) { nf = 1; nr = 0; ny = 0.3; d = Math.hypot(1, 0.3); }
  nf /= d; nr /= d; ny /= d;
  const nx = nf * s + nr * c, nz = nf * c - nr * s, sau = S.bong - Math.min(d, S.bong); b.x += nx * sau; b.y += ny * sau; b.z += nz * sau;
  const v = (b.vx - q.vx) * nx + (b.vy - q.vy) * ny + (b.vz - q.vz) * nz; if (v >= 0) return 0;
  // Hất bóng theo hướng va, thêm một chút bổng để bóng bay chứ không lăn sát đất.
  const l = -v * 1.42; b.vx += nx * l; b.vz += nz * l; b.vy += ny * l + Math.min(4.5, -v * 0.15);
  if (!q.xa) q.v *= 0.93;
  const V = Math.hypot(b.vx, b.vy, b.vz); if (V > 42) { b.vx *= 42 / V; b.vy *= 42 / V; b.vz *= 42 / V; }
  return -v;
}
export function lanBong(t: Tran, dt: number): number {
  const b = t.bong; let luc = 0;
  b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const san = b.y <= S.bong; if (san) { b.y = S.bong; if (b.vy < -1.5) { luc = -b.vy * 0.5; b.vy *= -0.66; } else b.vy = 0; }
  if (b.y > S.tran - S.bong) { b.y = S.tran - S.bong; b.vy = -Math.abs(b.vy) * 0.5; }
  const k = Math.exp(-(san ? 0.42 : 0.1) * dt); b.vx *= k; b.vz *= k;
  luc = Math.max(luc, giu(b, S.bong, 0.72));
  const dau = Math.random() < 0.5 ? 0 : t.xe.length >> 1;
  for (let i = 0; i < t.xe.length; i++) { const q = t.xe[(i + dau) % t.xe.length], f = chamBong(b, q); if (f > 0) { luc = Math.max(luc, f); t.cham = q.id; } }
  giu(b, S.bong, 0.72); if (b.y < S.bong) b.y = S.bong;
  return luc;
}
/** Xe máy: một chiếc lao vào bóng, chiếc còn lại lùi về giữ khung thành. */
export function nghi(t: Tran, q: XeSan): LenhXe {
  const b = t.bong, tien = q.doi ? -1 : 1, ban = t.xe.filter((o) => o.doi === q.doi), xa = (o: XeSan) => Math.hypot(o.x - b.x, o.z - b.z) + (tien * (o.x - b.x) > 0 ? 9 : 0), gan = !ban.some((o) => o !== q && xa(o) < xa(q)), d = Math.hypot(q.x - b.x, q.z - b.z), sau = Math.min(0.9, d / 24);
  const bx = kep(b.x + b.vx * sau, -S.dai + 2, S.dai - 2), bz = kep(b.z + b.vz * sau, -S.rong + 2, S.rong - 2);
  const nguy = tien * b.x < -S.dai * 0.45 && tien * b.vx < 3; let mx: number, mz: number, voi = false;
  if (gan || (nguy && d < 14)) {
    const gx = tien * S.dai, gz = kep(bz * 0.25, -3, 3), l = Math.hypot(gx - bx, gz - bz) || 1, ux = (gx - bx) / l, uz = (gz - bz) / l, px = bx - q.x, pz = bz - q.z, p = Math.hypot(px, pz) || 1, thang = (px * ux + pz * uz) / p;
    if (thang > 0.72 || p < 2.6) { mx = bx + ux * 2; mz = bz + uz * 2; voi = true; } else { const ben = Math.sign(px * uz - pz * ux) || 1, vong = tien * (q.x - bx) > 0 ? 5 : 0; mx = bx - ux * 6 + uz * vong * -ben; mz = bz - uz * 6 + ux * vong * ben; }
  } else { mx = tien * -S.dai * 0.72 + b.x * 0.22; mz = kep(bz * 0.42, -6, 6); }
  mx = kep(mx, -S.dai + 2, S.dai - 2); mz = kep(mz, -S.rong + 2, S.rong - 2);
  const e = goc(Math.atan2(mx - q.x, mz - q.z) - q.h), con = Math.hypot(mx - q.x, mz - q.z), lui = Math.abs(e) > 2.3 && con < 9;
  if (!voi && con < 2.5) return { ga: q.v > 2 ? -1 : 0, lai: kep(-goc(Math.atan2(bx - q.x, bz - q.z) - q.h), -1, 1), nhay: false, bom: false };
  return { ga: lui ? -1 : Math.abs(e) > 1.3 && q.v > 9 ? -0.4 : 1, lai: lui ? kep(goc(e + Math.PI) * 2, -1, 1) : kep(-e * 2.6, -1, 1), nhay: voi && d < 4.6 && b.y > 2.7 && b.y < 5 && Math.abs(e) < 0.4, bom: voi && Math.abs(e) < 0.22 && d > 5 && q.nang > 0.2 };
}
/** Một bước của trận. `chu` là máy giữ trận: chỉ máy đó mới tính bàn thắng và đồng hồ. */
export function buocTran(t: Tran, dt: number, chu = true): ViecTran {
  const e: ViecTran = { va: 0, ghi: false, coi: false, het: false, nhat: '' };
  if (t.pha === 'het') return e;
  if (t.pha === 'cho') { t.t -= dt; if (t.t <= 0 && chu) { t.pha = 'da'; e.coi = true; } for (const q of t.xe) if (!q.xa) { q.lenh = { ...KHONG }; laiXe(q, dt); } return e; }
  const n = Math.max(1, Math.ceil(dt / (1 / 90)));
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    for (const q of t.xe) { if (q.xa) { q.x += q.vx * h; q.z += q.vz * h; continue; } if (q.may) q.lenh = nghi(t, q); laiXe(q, h); }
    for (let a = 0; a < t.xe.length; a++) for (let b = a + 1; b < t.xe.length; b++) {
      const p = t.xe[a], q = t.xe[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d > 2.7 || Math.abs(p.y - q.y) > 1.3) continue;
      const nx = dx / d, nz = dz / d, s = (2.7 - d) / 2, v = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      if (!p.xa) { p.x -= nx * s; p.z -= nz * s; if (v > 0) p.v -= v * 0.5 * (nx * Math.sin(p.h) + nz * Math.cos(p.h)); }
      if (!q.xa) { q.x += nx * s; q.z += nz * s; if (v > 0) q.v += v * 0.5 * (nx * Math.sin(q.h) + nz * Math.cos(q.h)); }
      if (v > 6) e.va = Math.max(e.va, v * 0.6);
    }
    e.va = Math.max(e.va, lanBong(t, h));
    if (t.pha === 'da' && chu && Math.abs(t.bong.x) > S.dai + S.bong * 0.55) {
      const doi: Doi = t.bong.x > 0 ? 0 : 1; t.tiSo[doi]++; t.lanGhi = { doi, ai: t.cham, vx: t.bong.vx }; t.pha = 'ghi'; t.t = 2.6; e.ghi = true;
    }
  }
  for (const s of t.sao) if ((s.cho -= dt) <= 0) for (const q of t.xe) if (!q.xa && q.y < 1.5 && q.nang < 0.98 && Math.hypot(q.x - s.x, q.z - s.z) < 2) { q.nang = Math.min(1, q.nang + NAPSAO); s.cho = 7; e.nhat = q.id; break; }
  if (!chu) return e;
  if (t.pha === 'ghi') { t.t -= dt; if (t.t <= 0) { if (t.them || t.con <= 0) { t.pha = 'het'; e.het = true; } else giaoBong(t); } return e; }
  t.con -= dt;
  if (t.con <= 0) { if (!t.them && t.tiSo[0] === t.tiSo[1]) { t.them = true; t.con = S.them; giaoBong(t); } else { t.pha = 'het'; e.het = true; } }
  return e;
}
/** Điểm của một người sau trận. */
export const diemTran = (t: Tran, doi: Doi, banRieng: number) => banRieng * 12 + (t.tiSo[doi] - banRieng) * 6 + (t.tiSo[doi] > t.tiSo[1 - doi] ? 24 : t.tiSo[doi] === t.tiSo[1 - doi] ? 8 : 0);

/** Trạng thái gọn để máy giữ trận gửi cho bạn bè. */
const r1 = (v: number) => Math.round(v * 100) / 100, PHA: Pha[] = ['cho', 'da', 'ghi', 'het'];
export const goiTran = (t: Tran): unknown[] => [PHA.indexOf(t.pha), r1(t.t), r1(t.con), +t.them, ...t.tiSo, r1(t.bong.x), r1(t.bong.y), r1(t.bong.z), r1(t.bong.vx), r1(t.bong.vy), r1(t.bong.vz), t.lanGhi.doi, t.lanGhi.ai, t.xe.filter((q) => q.may).map((q) => [q.id, q.doi, r1(q.x), r1(q.y), r1(q.z), r1(goc(q.h)), r1(q.v)])];
/** Đọc gói tin của máy giữ trận; số lạ thì kẹp lại, gói hỏng thì bỏ. */
export function docTran(t: Tran, g: unknown): boolean {
  if (!Array.isArray(g) || g.length < 15 || !g.slice(0, 13).every((v) => typeof v === 'number' && Number.isFinite(v)) || !PHA[g[0]]) return false;
  const [p, tt, con, them, a, b, x, y, z, vx, vy, vz, doi, ai, may] = g as [number, number, number, number, number, number, number, number, number, number, number, number, number, unknown, unknown];
  t.pha = PHA[p]; t.t = kep(tt, 0, 9); t.con = kep(con, -1, 999); t.them = !!them; t.tiSo = [kep(Math.round(a), 0, 99), kep(Math.round(b), 0, 99)]; t.lanGhi = { doi: doi ? 1 : 0, ai: String(ai).slice(0, 40), vx: 0 };
  const q = t.bong, xa = Math.hypot(x - q.x, y - q.y, z - q.z), k = xa > 6 ? 1 : 0.35; q.x += (kep(x, -40, 40) - q.x) * k; q.y += (kep(y, 0, 20) - q.y) * k; q.z += (kep(z, -30, 30) - q.z) * k; q.vx = kep(vx, -60, 60); q.vy = kep(vy, -60, 60); q.vz = kep(vz, -60, 60);
  const thay = new Set<string>();
  for (const m of Array.isArray(may) ? may.slice(0, 6) : []) {
    if (!Array.isArray(m) || m.length < 7 || !m.slice(1).every((v) => typeof v === 'number' && Number.isFinite(v)) || !/^may\d$/.test(String(m[0]))) continue;
    const id = String(m[0]); thay.add(id); let o = t.xe.find((c) => c.id === id); if (!o) t.xe.push((o = xeMoi(id, m[1] ? 1 : 0, true)));
    const h = kep(m[5], -4, 4), v = kep(m[6], -40, 40); Object.assign(o, { xa: true, doi: m[1] ? 1 : 0, y: kep(m[3], 0, 20), h, v, vx: Math.sin(h) * v, vz: Math.cos(h) * v, x: o.x + (kep(m[2], -40, 40) - o.x) * 0.5, z: o.z + (kep(m[4], -30, 30) - o.z) * 0.5 });
  }
  t.xe = t.xe.filter((c) => !c.may || thay.has(c.id));
  return true;
}
