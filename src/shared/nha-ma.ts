/** Nhà Ma Ông Kẹ: mê cung gỗ đổi mới mỗi lần vào, sáu lồng đèn bị giấu, ba con ma Ú Oà và một Ông Kẹ. Giống Hang Sơn Đoòng, bên trong nhà là vùng riêng trên cao. Không dùng Three.js. */
export const NM = { x: 850, z: 190, y: 2000, o: 6, n: 9, den: 6, tu: 7, tim: 3, cao: 3.8 }, CAO_MA = 1800;
/** Căn nhà ngoài đời ở Miền Tây, cửa hướng đông ra đường cái. */
export const NHA_NM = { x: -478, z: -83, ry: Math.PI / 2 };
const { o: O, n: N } = NM, X0 = NM.x - (N * O) / 2, Z0 = NM.z - (N * O) / 2;
/** Ô cửa ra vào: giữa cạnh nam. */
export const CUA_NM = { i: 4, j: N - 1 };
export const oNM = (x: number, z: number): [number, number] => [Math.max(0, Math.min(N - 1, Math.floor((x - X0) / O))), Math.max(0, Math.min(N - 1, Math.floor((z - Z0) / O)))];
export const tamNM = (i: number, j: number): [number, number] => [X0 + (i + 0.5) * O, Z0 + (j + 0.5) * O];
const so = (i: number, j: number) => j * N + i, KE = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const xuc = (s: number) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export interface NhaMa { e: Set<number>; s: Set<number>; /** Lồng đèn, tủ trốn: vị trí trong nhà; tủ kèm hướng. */ den: [number, number][]; tu: [number, number, number][] }
/** Hai ô kề nhau có thông không. */
export const thongNM = (m: NhaMa, i: number, j: number, a: number, b: number) => a >= 0 && b >= 0 && a < N && b < N && (a !== i ? m.e.has(so(Math.min(i, a), j)) : m.s.has(so(i, Math.min(j, b))));
/** Dựng nhà số `n`: ai cầm cùng số thì ra cùng một căn. */
export function dungNha(n: number): NhaMa {
  const r = xuc(n), m: NhaMa = { e: new Set(), s: new Set(), den: [], tu: [] }, mo = (i: number, j: number, a: number, b: number) => (a !== i ? m.e.add(so(Math.min(i, a), j)) : m.s.add(so(i, Math.min(j, b))));
  const seen = new Set([so(4, 4)]), path: [number, number][] = [[4, 4]];
  while (path.length) { const [i, j] = path.at(-1)!, k = KE.map(([a, b]) => [i + a, j + b] as const).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(so(a, b))); if (!k.length) { path.pop(); continue; } const [a, b] = k[Math.floor(r() * k.length)]; mo(i, j, a, b); seen.add(so(a, b)); path.push([a, b]); }
  // Phá bớt vách để có đường vòng, rồi khoét ba căn phòng rộng hai ô.
  for (let k = 0; k < 26; k++) { const i = Math.floor(r() * (N - 1)), j = Math.floor(r() * (N - 1)); if (r() < 0.5) mo(i, j, i + 1, j); else mo(i, j, i, j + 1); }
  for (const [i, j] of [[1, 1], [6, 1], [1 + Math.floor(r() * 2), 5]]) { mo(i, j, i + 1, j); mo(i, j + 1, i + 1, j + 1); mo(i, j, i, j + 1); mo(i + 1, j, i + 1, j + 1); }
  // Lồng đèn rải đều sáu góc nhà, tủ dựa vào vách kín.
  const dung = new Set([so(CUA_NM.i, CUA_NM.j), so(CUA_NM.i, CUA_NM.j - 1)]);
  for (let k = 0; k < NM.den; k++) { const a = (k % 3) * 3, b = k < 3 ? 0 : 4; for (;;) { const i = a + Math.floor(r() * 3), j = b + Math.floor(r() * 4), q = so(i, j); if (dung.has(q)) continue; dung.add(q); m.den.push(tamNM(i, j)); break; } }
  for (let k = 0; k < 400 && m.tu.length < NM.tu; k++) { const i = Math.floor(r() * N), j = Math.floor(r() * N), [a, b] = KE[Math.floor(r() * 4)]; if (dung.has(so(i, j)) || thongNM(m, i, j, i + a, j + b) || m.tu.some((t) => Math.hypot(t[0] - tamNM(i, j)[0], t[1] - tamNM(i, j)[1]) < O * 1.6)) continue; dung.add(so(i, j)); const [x, z] = tamNM(i, j), d = O / 2 - 0.68; m.tu.push([x + a * d, z + b * d, Math.atan2(-a, -b)]); }
  return m;
}
const COT = 0.36, VACH = 0.2;
/** Đẩy ra khỏi vách, cột và mép nhà: trả về chỗ gần nhất đứng được. */
export function trongNha(m: NhaMa, x: number, z: number, r = 0.45): [number, number] {
  const [i, j] = oNM(x, z), [cx, cz] = tamNM(i, j), h = O / 2 - VACH - r; let u = x - cx, v = z - cz;
  if (u > h && !thongNM(m, i, j, i + 1, j)) u = h; if (u < -h && !thongNM(m, i, j, i - 1, j)) u = -h; if (v > h && !thongNM(m, i, j, i, j + 1)) v = h; if (v < -h && !thongNM(m, i, j, i, j - 1)) v = -h;
  const a = Math.sign(u) * O / 2, b = Math.sign(v) * O / 2, dx = u - a, dz = v - b, d = Math.hypot(dx, dz); if (a && b && d < COT + r) { const k = (COT + r) / (d || 1); u = a + (d ? dx * k : -Math.sign(a) * (COT + r)); v = b + (d ? dz * k : -Math.sign(b) * (COT + r)); }
  return [cx + u, cz + v];
}
/** Điểm này có bị vách che không: cho máy quay. */
export const vuongNha = (m: NhaMa, x: number, z: number, r: number) => { const [a, b] = trongNha(m, x, z, r); return Math.abs(a - x) > 0.001 || Math.abs(b - z) > 0.001; };
/** Từ a nhìn thấy b không. */
export function thayNha(m: NhaMa, ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5); for (let k = 1; k < n; k++) if (vuongNha(m, ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, 0.02)) return false; return true; }
/** Ô kế tiếp trên đường ngắn nhất từ ô a tới ô b. */
export function buocToi(m: NhaMa, a: [number, number], b: [number, number]): [number, number] {
  const dich = so(...a), tu = new Map([[so(...b), -1]]), q = [b]; for (let k = 0; k < q.length; k++) { const [i, j] = q[k]; if (so(i, j) === dich) { const t = tu.get(dich)!; return t < 0 ? b : [t % N, Math.floor(t / N)]; } for (const [u, v] of KE) if (thongNM(m, i, j, i + u, j + v) && !tu.has(so(i + u, j + v))) { tu.set(so(i + u, j + v), so(i, j)); q.push([i + u, j + v]); } } return a;
}

export interface Khach { id: string; x: number; z: number; /** Hướng rọi đèn. */ h: number; den: boolean; nap: boolean; on: number }
/** `u` là ma Ú Oà nhát ánh đèn, `k` là Ông Kẹ không sợ đèn nhưng chậm và ồn. */
export interface Ma { loai: 'u' | 'k'; x: number; z: number; h: number; tt: 'di' | 'duoi' | 'so' | 'cuoi'; t: number; ai: string; toi: [number, number] | null; /** Chỗ máy giữ nhà báo về, máy khác trượt tới đó. */ ox?: number; oz?: number }
export const TOC = { u: { di: 1.7, duoi: 4.9, so: 3.4 }, k: { di: 2.1, duoi: 5.7, so: 0 } }, ROI = { xa: 10, goc: 0.42 };
export const dungMa = (n: number): Ma[] => { const r = xuc(n + 77); return ([['u', 1, 1], ['u', 7, 1], ['u', 1, 5], ['k', 4, 2]] as const).map(([loai, i, j]) => { const [x, z] = tamNM(i, j); return { loai, x, z, h: r() * 6, tt: 'di', t: 0, ai: '', toi: null }; }); };
const quay = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const roiTrung = (m: NhaMa, p: Khach, q: Ma) => { if (!p.den || p.nap) return false; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > ROI.xa) return false; const g = Math.atan2(q.x - p.x, q.z - p.z) - p.h; return (d < 1.4 || Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) < ROI.goc) && thayNha(m, p.x, p.z, q.x, q.z); };
/** Một nhịp của lũ ma; `lay` là số lồng đèn đã tìm được, càng nhiều Ông Kẹ càng nôn. Trả về ai vừa bị hù. */
export function chayMa(m: NhaMa, ma: Ma[], khach: Khach[], lay: number, dt: number, rnd = Math.random): { ai: string; ma: number }[] {
  const ra: { ai: string; ma: number }[] = [], hang = 1 + lay * 0.035;
  ma.forEach((q, k) => {
    q.t = Math.max(0, q.t - dt); const toc = TOC[q.loai];
    if (q.tt === 'cuoi') { if (q.t <= 0) { q.tt = 'di'; q.toi = null; } return; }
    const soi = q.loai === 'u' ? khach.find((p) => roiTrung(m, p, q)) : undefined; if (soi) { if (q.tt !== 'so') q.toi = null; q.tt = 'so'; q.t = 2.2; q.ai = soi.id; }
    if (q.tt === 'so' && q.t <= 0) { q.tt = 'di'; q.toi = null; }
    if (q.tt !== 'so') {
      // Thấy ai trước mắt, hoặc nghe tiếng chạy gần đó, thì đuổi; mất dấu vài giây thì thôi.
      let gan: Khach | null = null, xa = q.loai === 'k' ? 13 : 9; for (const p of khach) { if (p.nap) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < xa && (thayNha(m, q.x, q.z, p.x, p.z) || (p.on > 6 && d < (q.loai === 'k' ? 10 : 6)))) { gan = p; xa = d; } }
      if (gan) { q.tt = 'duoi'; q.ai = gan.id; q.t = q.loai === 'k' ? 4 : 3; } else if (q.tt === 'duoi') { const p = khach.find((c) => c.id === q.ai); if (q.t <= 0 || !p || p.nap) { q.tt = 'di'; q.toi = null; } }
    }
    const p = khach.find((c) => c.id === q.ai), o = oNM(q.x, q.z); let tx = q.x, tz = q.z, v = toc.di * hang;
    if (q.tt === 'duoi' && p) {
      v = toc.duoi * hang; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 1.15) { ra.push({ ai: p.id, ma: k }); q.tt = 'cuoi'; q.t = 3.4; q.h = Math.atan2(p.x - q.x, p.z - q.z); return; }
      const c = oNM(p.x, p.z); [tx, tz] = c[0] === o[0] && c[1] === o[1] ? [p.x, p.z] : tamNM(...buocToi(m, o, c));
      if (thayNha(m, q.x, q.z, p.x, p.z)) [tx, tz] = [p.x, p.z];
    } else {
      if (q.tt === 'so') v = toc.so;
      if (!q.toi || Math.hypot(tamNM(...q.toi)[0] - q.x, tamNM(...q.toi)[1] - q.z) < 0.35) {
        const ke = KE.map(([a, b]) => [o[0] + a, o[1] + b] as [number, number]).filter(([a, b]) => thongNM(m, o[0], o[1], a, b)), diem = ([a, b]: [number, number]) => { const [x, z] = tamNM(a, b), g = Math.atan2(x - q.x, z - q.z) - q.h; return q.tt === 'so' && p ? Math.hypot(x - p.x, z - p.z) : rnd() * 1.6 + Math.cos(g) + (q.loai === 'k' && khach.length ? -Math.min(...khach.map((c) => Math.hypot(c.x - x, c.z - z))) * 0.05 : 0); };
        // Cửa ra vào là chỗ an toàn, ma không bén mảng.
        const duoc = ke.filter(([a, b]) => !(a === CUA_NM.i && b === CUA_NM.j)); q.toi = (duoc.length ? duoc : ke).sort((a, b) => diem(b) - diem(a))[0] ?? o;
      }
      [tx, tz] = tamNM(...q.toi);
    }
    const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d > 0.02) { q.h = quay(q.h, Math.atan2(dx, dz), Math.min(1, dt * 7)); const b = Math.min(d, v * dt); [q.x, q.z] = trongNha(m, q.x + (dx / d) * b, q.z + (dz / d) * b, 0.6); }
  });
  return ra;
}
export const diemNM = (lay: number, tim: number, thoat: boolean) => lay * 10 + (thoat ? 25 + tim * 5 : 0);
/** Gói lũ ma để máy giữ nhà gửi cho bạn bè. */
export const goiMa = (ma: Ma[]) => ma.map((q) => [Math.round(q.x * 50) / 50, Math.round(q.z * 50) / 50, Math.round(q.h * 100) / 100, ['di', 'duoi', 'so', 'cuoi'].indexOf(q.tt)]);
export function moMa(ma: Ma[], g: unknown): boolean {
  if (!Array.isArray(g) || g.length !== ma.length || !g.every((q) => Array.isArray(q) && q.length === 4 && q.every((v) => typeof v === 'number' && Number.isFinite(v)))) return false;
  (g as number[][]).forEach(([x, z, h, t], i) => { ma[i].tt = (['di', 'duoi', 'so', 'cuoi'] as const)[Math.max(0, Math.min(3, Math.round(t)))]; [ma[i].ox, ma[i].oz] = [Math.max(X0, Math.min(X0 + N * O, x)), Math.max(Z0, Math.min(Z0 + N * O, z))]; ma[i].h = h; }); return true;
}
