/**
 * Gói 48 khuôn và 100 thương hiệu của kho BlenderAI cho game: hình rút gọn có ba mức gần xa, màu và bóng khe nướng vào đỉnh, biển hiệu gom một ảnh.
 *   npm i --no-save meshoptimizer sharp
 *   node cong-cu/goi-thuong-hieu.mjs <thư mục BlenderAI> src/assets
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const [kho, ra] = process.argv.slice(2), KHUON = join(kho, 'mo-hinh/thuong-hieu/khuon');
await MeshoptSimplifier.ready;

const LOP = ['voi', 'be-tong', 'gach', 'ngoi', 'da', 'go', 'tranh', 'ton', 'kim-loai', 'gach-san', 'gach-via', 'nhua-duong', 'vai', 'vo-cay'];
/** Tên vật liệu trong Blender ứng với chất liệu nào của game. */
const CHAT = { 'vua-min': 'voi', 'be-tong': 'be-tong', gach: 'gach', ngoi: 'ngoi', da: 'da', go: 'go', ton: 'ton', 'kim-loai': 'kim-loai', 'gach-san': 'gach-san', 'gach-bong': 'gach-san', 'gach-via': 'gach-via', vai: 'vai', 'vo-cay': 'vo-cay' };
const DUOI = { nen: 1, chinh: 2, nhan: 3, tuong: 4, cua: 5 };
/** Kiểu mặt: 0 mờ, 1 bóng nhẹ, 2 sơn xe hoặc kim loại sáng, 3 kính, 4 biển hiệu, 5 tranh ảnh, 6 đèn. */
const kieu = (n) => (/^(kinh|nuoc)/.test(n) ? 3 : /^(bien-(ngang|vuong)|huy-hieu|ten-hang|tem-)/.test(n) ? 4 : /^(menu|tranh$|bang-dung|bao-bi|bien-so|la$)/.test(n) ? 5 : /^(den$|den-(trang|hau|do|vang))/.test(n) ? 6 : /^(son-(nen|chinh|nhan)$|chrome|bac|mam|guong|thep|dong|den-bong|long-den)/.test(n) ? 2 : /^(son-bong|trang-men|da-mai|nhua)/.test(n) ? 1 : 0);
/** Ô của từng loại biển trong ảnh một hãng 512 x 256: x, y, rộng, cao. */
const O = { 'bien-ngang': [0, 0, 512, 128], 'dan-ngang': [0, 128, 256, 64], 'bien-vuong': [256, 128, 128, 128], 'huy-hieu': [384, 128, 128, 128] };
const ANH = { 'bien-ngang': 'bien-ngang', 'tem-ngang': 'bien-ngang', 'bien-vuong': 'bien-vuong', 'tem-vuong': 'bien-vuong', 'huy-hieu': 'huy-hieu', 'ten-hang': 'dan-ngang' };
/** Ảnh in sẵn trên khuôn (thực đơn, tranh, bao bì, biển số) xếp chung một tấm 1024. */
const TRANH = ['menu', 'menu-do-an', 'menu-pho', 'menu-tra', 'tranh', 'bang-dung', 'bao-bi', 'bien-so', 'la'], tranhCho = new Map(), tranhVe = [];

function doc(f) {
  const b = readFileSync(f), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const lay = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), sl = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], C = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType]; return new C(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + sl * C.BYTES_PER_ELEMENT)); };
  const anh = (i) => { const m = g.images[g.textures[i].source]; if (m.uri) return { ten: m.uri, tep: decodeURIComponent(m.uri) }; const v = g.bufferViews[m.bufferView]; return { ten: m.name, d: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) }; };
  return { g, lay, anh };
}
const diem = async (d) => { const { data, info } = await sharp(d).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const tt = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Màu trung bình (tuyến tính) của ảnh bề mặt: vân lấy từ kho ảnh của game, chỉ cần nhớ tông màu. */
const tongCu = new Map(), tong = async (f) => { if (!tongCu.has(f)) { const { data } = await sharp(f).resize(32, 32).removeAlpha().raw().toBuffer({ resolveWithObject: true }), t = [0, 0, 0]; for (let i = 0; i < data.length; i++) t[i % 3] += tt(data[i] / 255) / 1024; tongCu.set(f, t); } return tongCu.get(f); };
const a0 = (a) => a.d ?? join(KHUON, a.tep);
const maDen = [], denVe = [], CO_DEN = 512, XE = /^(xe-(con|sang|the-thao|mui-tran|dia-hinh|ban-tai|mui-bat|nho|buyt|tai|so|dap)|mao-taxi|tay-ga|con-tay|mo-to|thung-hang)/;

const than = [], dau = { khuon: {} }; let dai = 0;
const ghi = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = dai; than.push(b); dai += b.length; const du = -b.length & 3; if (du) { than.push(Buffer.alloc(du)); dai += du; } return o; };
/** Ba mức gần xa nằm nối tiếp trong một danh sách: mặt đặc trước, kính sau. */
const chiSo = (so, dinh) => { let o = 0; const muc = so.map(([a, b]) => { const m = [o, a.length, b.length]; o += a.length + b.length; return m; }), to = dinh > 65535 ? 4 : 2; return { chi: ghi((to === 4 ? Uint32Array : Uint16Array).from(so.flatMap(([a, b]) => [...a, ...b]))), to, dai: o, muc }; };
/** Bớt mặt cho tới gần `dich` tam giác, sai lệch không quá `loi` mét. */
function got(p, thuoc, idx, dich, loi, ep = false) {
  if (idx.length / 3 <= dich) return idx;
  return MeshoptSimplifier.simplifyWithAttributes(idx, p, 3, thuoc, 6, [0.25, 0.25, 0.25, 0.5, 0.5, 0.5], null, dich * 3, loi, ep ? ['ErrorAbsolute', 'Prune', 'Permissive'] : ['ErrorAbsolute', 'Prune'])[0];
}

for (const f of readdirSync(KHUON).filter((q) => q.endsWith('.glb')).sort()) {
  const ten = f.slice(0, -4), { g, lay, anh } = doc(join(KHUON, f)), xe = XE.test(ten), bong = new Map();
  for (const m of g.materials) for (const t of [m.pbrMetallicRoughness?.baseColorTexture]) if (t) { const a = anh(t.index); if (a?.ten === 'xe-bui' && !bong.has(t.index)) bong.set(t.index, await diem(a.d)); }
  const den = !xe && g.images?.find((i) => /-anh-den$/.test(i.name)); let lopDen = -1;
  if (den) { const v = g.textures.findIndex((t) => g.images[t.source] === den), co = /^(nha|ruot)/.test(ten) ? CO_DEN : CO_DEN / 2; if (co === CO_DEN) { lopDen = maDen.length; maDen.push(ten); denVe.push(await sharp(anh(v).d).resize(co, co).removeAlpha().toBuffer()); } else bong.set('den', await diem(anh(v).d)); }
  const phan = new Map(); // lưới -> chỗ đặt
  g.nodes.forEach((n) => { if (n.mesh !== undefined) phan.set(n.mesh, [...(phan.get(n.mesh) ?? []), n]); });
  const kq = { manh: [] };
  for (const [mi, cho] of phan) {
    const P = [], N = [], C = [], M = [], U = [], dac = [], trong = []; let nen = 0;
    for (const q of g.meshes[mi].primitives) {
      const m = g.materials[q.material], tm = m.name.split('.')[0], k = kieu(tm), r = m.pbrMetallicRoughness ?? {}, he = r.baseColorFactor ?? [1, 1, 1, 1], tach = tm.split('-'), d = DUOI[tach.at(-1)], goc = d ? tach.slice(0, -1).join('-') : tm;
      const p = lay(q.attributes.POSITION), nn = lay(q.attributes.NORMAL), u0 = q.attributes.TEXCOORD_0 !== undefined ? lay(q.attributes.TEXCOORD_0) : null, u1 = q.attributes.TEXCOORD_1 !== undefined ? lay(q.attributes.TEXCOORD_1) : null, c0 = q.attributes.COLOR_0 !== undefined ? lay(q.attributes.COLOR_0) : null, idx = lay(q.indices), sv = p.length / 3;
      const mat = r.baseColorTexture && anh(r.baseColorTexture.index), nenAnh = mat?.tep && k < 3 ? await tong(join(KHUON, mat.tep)) : [1, 1, 1];
      const bui = r.baseColorTexture && bong.get(r.baseColorTexture.index), dl = bong.get('den'), lop = xe ? 0 : LOP.indexOf(CHAT[goc]) + 1;
      if (k === 5 && tm !== 'bien-so' && TRANH.includes(tm) && !tranhCho.has(tm)) { const a = r.baseColorTexture && anh(r.baseColorTexture.index); if (a) { tranhCho.set(tm, tranhVe.length); tranhVe.push({ tm, d: a.d ?? join(KHUON, a.tep) }); } }
      if (tm === 'bien-so' && !tranhCho.has(tm)) { tranhCho.set(tm, tranhVe.length); tranhVe.push({ tm, d: a0(anh(r.baseColorTexture.index)) }); }
      for (let i = 0; i < sv; i++) {
        P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]);
        let c = d ? [1, 1, 1] : he.map((v, j) => v * nenAnh[j]).slice(0, 3); if (c0) c = c.map((v, j) => v * c0[i * 3 + j]);
        const cham = (b, u, j) => { const x = Math.min(b.w - 1, Math.max(0, Math.floor((u[i * 2] % 1) * b.w))), y = Math.min(b.h - 1, Math.max(0, Math.floor((u[i * 2 + 1] % 1) * b.h))); return tt(b.data[(y * b.w + x) * 3 + j] / 255); };
        if (bui && u0) c = c.map((v, j) => v * cham(bui, u0, j));
        let sang = k === 6 ? (tm === 'den' ? 255 : tm === 'den-trang' ? 200 : 120) : 0; if (dl && u1 && !k) sang = Math.min(110, Math.round(110 * Math.sqrt((cham(dl, u1, 0) + cham(dl, u1, 1) + cham(dl, u1, 2)) / 3)));
        if (tm === 'den') c = [1, 0.62, 0.3];
        C.push(...c.map((v) => Math.round(255 * Math.sqrt(Math.min(1, v)))), d ?? 0); M.push(sang, k === 3 ? 0 : lop, k, tm === 'kinh' || tm === 'kinh-ly' || tm === 'nuoc' ? 1 : 0);
        let u = [0, 0];
        if (k === 4) { const [x, y, w, h] = O[ANH[tm]]; u = [(x + Math.min(1, Math.max(0, u0[i * 2])) * w) / 512, (y + Math.min(1, Math.max(0, u0[i * 2 + 1])) * h) / 256]; } else if (k === 5) u = [tranhCho.get(tm) ?? 0, 0, u0[i * 2], u0[i * 2 + 1]]; else if (u1 && lopDen >= 0) u = [u1[i * 2], u1[i * 2 + 1]];
        U.push(u);
      }
      const vao = (k === 3 ? trong : dac); for (const v of idx) vao.push(v + nen); nen += sv;
    }
    const p = new Float32Array(P), th = new Float32Array(nen * 6); for (let i = 0; i < nen; i++) for (let j = 0; j < 3; j++) { th[i * 6 + j] = N[i * 3 + j]; th[i * 6 + 3 + j] = C[i * 4 + j] / 255; }
    const banh = cho.length > 1 || /^banh-/.test(cho[0].name), lon = /^(nha|ruot)/.test(ten), D = new Uint32Array(dac), G = new Uint32Array(trong);
    const muc = banh ? [[2600, 0.004], [500, 0.02], [90, 0.08]] : lon ? [[30000, 0.004], [6500, 0.03], [900, 0.22]] : xe ? [[/^(xe-buyt)/.test(ten) ? 26000 : 20000, 0.0025], [4200, 0.014], [800, 0.07]] : [[14000, 0.002], [2600, 0.015], [420, 0.08]];
    let truoc = D, truocG = G; const cap = muc.map(([so, loi], c) => { truoc = got(p, th, truoc, so, loi, c > 0); truocG = truocG.length ? got(p, th, truocG, Math.max(60, so * 0.12), loi) : truocG; return [truoc, truocG]; });
    // Chỉ giữ đỉnh còn dùng, xếp lại theo thứ tự gặp.
    const moi = new Int32Array(nen).fill(-1), giu = []; const doi = (a) => a.map((v) => { if (moi[v] < 0) { moi[v] = giu.length; giu.push(v); } return moi[v]; }), so = cap.map(([a, b]) => [doi(a), doi(b)]);
    const pos = new Float32Array(giu.length * 3), nor = new Int8Array(giu.length * 4), mau = new Uint8Array(giu.length * 4), dau2 = new Uint8Array(giu.length * 4), uv = [];
    giu.forEach((v, i) => { for (let j = 0; j < 3; j++) { pos[i * 3 + j] = P[v * 3 + j]; nor[i * 4 + j] = Math.round(127 * N[v * 3 + j]); } for (let j = 0; j < 4; j++) { mau[i * 4 + j] = C[v * 4 + j]; dau2[i * 4 + j] = M[v * 4 + j]; } uv.push(U[v]); });
    const hop = [0, 1, 2].map((j) => { let a = 1e9, b = -1e9; for (let i = j; i < pos.length; i += 3) { a = Math.min(a, pos[i]); b = Math.max(b, pos[i]); } return [a, b]; });
    kq.manh.push({ banh, cho: cho.map((n) => n.translation ?? [0, 0, 0]), dinh: giu.length, pos: ghi(pos), nor: ghi(nor), mau: ghi(mau), dau: ghi(dau2), uvTam: uv, ...chiSo(so, giu.length), hop });
    console.log(ten, banh ? 'bánh' : 'thân', 'gốc', (dac.length + trong.length) / 3, '→', so.map(([a, b]) => `${a.length / 3}+${b.length / 3}`).join(' / '), 'đỉnh', giu.length);
  }
  kq.den = lopDen; dau.khuon[ten] = kq;
}
// Tấm tranh: mỗi ảnh một ô 256.
{ const cot = 4, o = 256, W = cot * o, H = Math.ceil(tranhVe.length / cot) * o, lop = []; for (const [i, t] of tranhVe.entries()) lop.push({ input: await sharp(t.d).resize(o, o, { fit: 'fill' }).png().toBuffer(), left: (i % cot) * o, top: Math.floor(i / cot) * o });
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(lop).webp({ quality: 88 }).toFile(join(ra, 'thuong-hieu-tranh.webp'));
  for (const k of Object.values(dau.khuon)) for (const m of k.manh) { const u = new Uint16Array(m.uvTam.length * 2); m.uvTam.forEach((q, i) => { let [x, y] = q; if (q.length === 4) { const c = q[0], fx = Math.min(0.995, Math.max(0.005, q[2])), fy = Math.min(0.995, Math.max(0.005, q[3])); x = ((c % cot) + fx) * o / W; y = (Math.floor(c / cot) + fy) * o / H; } u[i * 2] = Math.round(65535 * Math.min(1, Math.max(0, x))); u[i * 2 + 1] = Math.round(65535 * Math.min(1, Math.max(0, y))); }); delete m.uvTam; m.uv = ghi(u); } }
// Ánh đèn nướng sẵn trong nhà.
await sharp({ create: { width: CO_DEN * 4, height: CO_DEN * Math.ceil(denVe.length / 4), channels: 3, background: '#000' } }).composite(denVe.map((input, i) => ({ input, left: (i % 4) * CO_DEN, top: Math.floor(i / 4) * CO_DEN }))).jpeg({ quality: 84 }).toFile(join(ra, 'thuong-hieu-den.jpg'));
// Biển hiệu và màu của từng hãng.
const ds = JSON.parse(readFileSync(join(kho, 'thuong-hieu/danh-sach.json'), 'utf8')), lin = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), hex = (c) => '#' + c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const hsv = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, M ? d / M : 0, M]; };
const rgb = (h, s, v) => { const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; };
const bien = [], hang = [];
for (const [i, h] of ds.entries()) {
  const m = [h.mau.nen, h.mau.chinh, h.mau.nhan], hs = m.map((c) => hsv(lin(c)));
  const [a, b] = [...hs].sort((x, y) => y[1] * (y[2] > 0.35 ? 1 : 0) - x[1] * (x[2] > 0.35 ? 1 : 0))[0], tuong = rgb(a, Math.min(b, 0.6) * 0.42, 0.93).map((v, j) => v * 0.62 + [0.93, 0.87, 0.75][j] * 0.38);
  const c = [...hs].sort((x, y) => Math.abs(x[2] - 0.42) - 0.25 * x[1] - Math.abs(y[2] - 0.42) + 0.25 * y[1])[0], cua = rgb(c[0], Math.min(c[1], 0.55), Math.min(Math.max(c[2], 0.22), 0.46));
  const { g } = doc(join(kho, 'mo-hinh/thuong-hieu', h.loai, `${h.ma}.glb`)), dd = g.nodes[0].children?.map((j) => g.nodes[j]) ?? [];
  hang.push({ loai: h.loai, ma: h.ma, ten: h.ten, ban: h.mat_hang, mau: [...m, hex(tuong), hex(cua)], phan: dd.filter((n) => dau.khuon[n.name] ).map((n) => [n.name, ...(n.translation ?? [0, 0, 0])]) });
  for (const [t, [x, y, w, cao]] of Object.entries(O)) { const f = join(kho, 'thuong-hieu', h.loai, h.ma, `${t}.png`); if (existsSync(f)) bien.push({ input: await sharp(f).resize(w, cao, { fit: 'fill' }).png().toBuffer(), left: (i % 4) * 512 + x, top: Math.floor(i / 4) * 256 + y }); }
}
await sharp({ create: { width: 2048, height: 25 * 256, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(bien).webp({ quality: 88, alphaQuality: 90 }).toFile(join(ra, 'thuong-hieu-bien.webp'));
const j = Buffer.from(JSON.stringify(dau)), dem = Buffer.alloc(-(4 + j.length) & 3, 32), d4 = Buffer.alloc(4); d4.writeUInt32LE(j.length + dem.length);
const goi = gzipSync(Buffer.concat([d4, j, dem, ...than]), { level: 9 }); writeFileSync(join(ra, 'thuong-hieu.bin'), goi);
writeFileSync(join(ra, '../data/thuong-hieu.ts'), `/** 100 thương hiệu tự nghĩ ra, do cong-cu/goi-thuong-hieu.mjs tạo từ kho BlenderAI: đừng sửa tay.
 *  mau: nền, chính, nhấn, tường, cửa. phan: khuôn và chỗ đặt. Tên chưa đối chiếu với nhãn hiệu đã đăng ký. */
export interface Hang { loai: string; ma: string; ten: string; ban: string; mau: string[]; phan: [string, number, number, number][] }
export const HANG: Hang[] = [\n${hang.map((h) => `  ${JSON.stringify(h)},`).join('\n')}\n];
`);
console.log('XONG', (goi.length / 1e6).toFixed(1), 'MB', 'chưa nén', (dai / 1e6).toFixed(1), 'MB; tranh', tranhVe.map((t) => t.tm).join(' '), '; đèn', maDen.join(' '));
