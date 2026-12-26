import * as T from 'three';
import goiUrl from '../assets/thuong-hieu.bin?url';
import bienUrl from '../assets/thuong-hieu-bien.webp?url';
import denUrl from '../assets/thuong-hieu-den.jpg?url';
import tranhUrl from '../assets/thuong-hieu-tranh.webp?url';
import { HANG } from '../data/thuong-hieu';
import { soHang } from '../shared/pho-hang';
import type { Item } from '../shared/xay-dung';
import { VAN_GLSL, vanChung } from './ChatLieu';
import { night } from './dem';

/**
 * MÔ HÌNH THƯƠNG HIỆU: xe cộ, cửa hàng, xe đẩy của 100 hãng dựng từ 48 khuôn chung.
 * Màu hãng, biển hiệu tra theo số thứ tự hãng ngay trên card, nên trăm hãng vẫn chỉ tốn bộ nhớ của 48 khuôn.
 * Gói do `cong-cu/goi-thuong-hieu.mjs` tạo từ kho BlenderAI.
 */
interface Manh { banh: boolean; cho: [number, number, number][]; dinh: number; pos: number; nor: number; mau: number; dau: number; uv: number; chi: number; to: 2 | 4; dai: number; muc: [number, number, number][]; hop: [number, number][] }
interface Khuon { manh: Manh[]; den: number }
const khuon = new Map<string, Khuon>(), hinh = new Map<Manh, T.BufferGeometry>();
let kho: ArrayBuffer;

const o1 = (k: number[]) => { const t = new T.DataTexture(new Uint8Array(k), 1, 1); t.needsUpdate = true; return t; };
const dung = {
  uBien: { value: new T.DataArrayTexture(new Uint8Array(4 * HANG.length).fill(255), 1, 1, HANG.length) },
  uAnhDen: { value: new T.DataArrayTexture(new Uint8Array(4).fill(0), 1, 1, 1) },
  uTranh: { value: o1([255, 255, 255, 255]) as T.Texture },
  uMauHang: { value: (() => {
    const d = new Uint8Array(HANG.length * 5 * 4).fill(255);
    HANG.forEach((h, i) => h.mau.forEach((m, k) => { const v = parseInt(m.slice(1), 16); d.set([v >> 16, (v >> 8) & 255, v & 255], (i * 5 + k) * 4); }));
    const t = new T.DataTexture(d, 5, HANG.length); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
  })() },
};

const tai = async (url: string) => {
  // Bản một file nhúng sẵn dữ liệu trong mã: tự giải ra, vì có trang chặn `fetch` địa chỉ `data:`.
  if (url.startsWith('data:')) return new Blob([Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))]);
  const r = await fetch(url); if (!r.ok) throw new Error(`Không tải được ${url}: ${r.status}`); return r.blob();
};
/** Cắt một ảnh lớn thành nhiều lớp. */
async function lop(url: string, w: number, h: number, cot: number, n: number, co: number) {
  const a = await createImageBitmap(await tai(url), { premultiplyAlpha: 'none' }), v = document.createElement('canvas'), W = w * co, H = h * co, ra = new Uint8Array(W * H * 4 * n);
  v.width = W; v.height = H; const g = v.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) { g.clearRect(0, 0, W, H); g.drawImage(a, (i % cot) * w, Math.floor(i / cot) * h, w, h, 0, 0, W, H); ra.set(g.getImageData(0, 0, W, H).data, i * W * H * 4); }
  a.close();
  const t = new T.DataArrayTexture(ra, W, H, n); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
/** Đọc gói một lần lúc mở game. */
export async function taiHang() {
  if (khuon.size) return;
  const [goi, bien, den, tranh] = await Promise.all([
    tai(goiUrl).then((b) => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
    lop(bienUrl, 512, 256, 4, HANG.length, 1), lop(denUrl, 512, 512, 4, 11, 0.5),
    tai(tranhUrl).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none' })),
  ]);
  const n = new DataView(goi).getUint32(0, true), dau = JSON.parse(new TextDecoder().decode(new Uint8Array(goi, 4, n))) as { khuon: Record<string, Khuon> };
  kho = goi.slice(4 + n);
  for (const [k, v] of Object.entries(dau.khuon)) { v.manh.sort((a, b) => +a.banh - +b.banh); khuon.set(k, v); }
  dung.uBien.value = bien; dung.uAnhDen.value = den;
  const t = new T.Texture(tranh); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; dung.uTranh.value = t;
}

/** Vẽ khuôn thương hiệu. `trong` là kính nhìn xuyên được, chỉ dùng ở gần; xa thì kính vẽ đặc cho nhẹ. */
function vatLieu(trong: boolean) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, transparent: trong, depthWrite: !trong });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vanChung, dung, { uNight: night });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMau, aDau; attribute vec3 iHang; uniform sampler2D uMauHang;
      varying vec3 vMau, vCho, vHuong; varying vec2 vO; varying float vSang; flat varying vec4 vLoai; flat varying vec2 vHang;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMau = aMau.rgb * aMau.rgb; int o = int(aMau.a * 255.0 + 0.5), hang = int(iHang.x + 0.5);
      if (o > 0) vMau *= o == 1 && iHang.z >= 0.0 ? pow(vec3(floor(iHang.z / 65536.0), mod(floor(iHang.z / 256.0), 256.0), mod(iHang.z, 256.0)) / 255.0, vec3(2.2)) : texelFetch(uMauHang, ivec2(o - 1, hang), 0).rgb;
      vCho = position; vHuong = normal; vO = uv; vSang = aDau.x / 255.0; vLoai = aDau; vHang = iHang.xy;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uNight, uCo[25]; uniform vec3 uTroi, uNang; uniform mediump sampler2DArray uBien, uAnhDen; uniform sampler2D uTranh;
      varying vec3 vMau, vCho, vHuong; varying vec2 vO; varying float vSang; flat varying vec4 vLoai; flat varying vec2 vHang; ${VAN_GLSL}`)
      .replace('#include <color_fragment>', `
      int lop = int(vLoai.y + 0.5), kieu = int(vLoai.z + 0.5); float caoVan = 0.5, xa = length(vViewPosition); bool coVan = lop > 0;
      diffuseColor.rgb = vMau;
      if (coVan) { vec4 van = texture(uVan, vec3(chieu(vCho, normalize(vHuong)) * uCo[lop], float(lop - 1))); diffuseColor.rgb *= mix(vec3(1.0), van.rgb * 2.0, (lop == 1 ? 0.35 : 1.0) * (1.0 - 0.65 * smoothstep(70.0, 170.0, xa))); caoVan = van.a; }
      vec4 hinhVe = vec4(1.0);
      if (kieu == 4) hinhVe = texture(uBien, vec3(vO, floor(vHang.x + 0.5))); else if (kieu == 5) hinhVe = texture2D(uTranh, vO);
      if (hinhVe.a < 0.45) discard;
      if (kieu == 4 || kieu == 5) diffuseColor.rgb = hinhVe.rgb;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (coVan && xa < 40.0) normal = normalize(mix(normal, goGhe(normal, -vViewPosition, caoVan * (lop == 1 ? 0.008 : 0.025)), 1.0 - smoothstep(12.0, 40.0, xa)));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (kieu == 6) totalEmissiveRadiance += vMau * vSang * (0.35 + 1.5 * uNight);
      else if (vSang > 0.0) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * vSang * vSang * 4.0 * uNight;
      if (kieu == 4) totalEmissiveRadiance += diffuseColor.rgb * 0.75 * uNight;
      if (vHang.y > -0.5 && kieu != 3 && kieu != 4 && kieu != 5) totalEmissiveRadiance += diffuseColor.rgb * texture(uAnhDen, vec3(vO, vHang.y)).rgb * (0.3 + 1.35 * uNight);
      else if (vHang.y > -0.5 && kieu == 5) totalEmissiveRadiance += diffuseColor.rgb * (0.15 + 0.4 * uNight);`)
      .replace('#include <opaque_fragment>', `
      if (kieu == 1 || kieu == 2 || kieu == 3) {
        vec3 mat = normalize(vViewPosition), phan = reflect(-mat, normal); float fr = pow(1.0 - max(0.0, dot(mat, normal)), 4.0), len = dot(phan, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), nang = 0.0;
        vec3 troi = mix(uTroi * 0.16, uTroi, smoothstep(-0.12, 0.4, len));
        #if NUM_DIR_LIGHTS > 0
          nang = pow(max(0.0, dot(phan, directionalLights[0].direction)), kieu == 1 ? 40.0 : 220.0) * min(1.0, dot(reflectedLight.directDiffuse, vec3(1.2)) + 0.25);
        #endif
        if (kieu == 3) {
          float trong = ${trong ? '0.22 + 0.35 * vLoai.w * 0.0' : '1.0'};
          vec3 am = vHang.y > -0.5 ? vec3(1.0, 0.72, 0.4) * uNight * 0.55 : vec3(0.0);
          outgoingLight = ${trong ? 'mix(outgoingLight, troi, clamp(0.35 + 0.65 * fr, 0.0, 1.0))' : 'mix(vec3(0.03, 0.04, 0.05), troi, clamp(0.22 + 0.7 * fr, 0.0, 0.9)) + am'} + uNang * nang * 2.0;
          diffuseColor.a = clamp(trong * (vLoai.w > 0.5 ? 1.0 : 1.4) + 0.65 * fr + nang, 0.0, 1.0);
        } else outgoingLight += (troi * (kieu == 2 ? 0.07 + 0.55 * fr : 0.02 + 0.2 * fr) + uNang * nang * (kieu == 2 ? 1.2 : 0.35));
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `thuong-hieu-${trong}`;
  return m;
}
const DAC = vatLieu(false), KINH = vatLieu(true), HAI = [DAC, KINH];

const manh = (k: string) => { const q = khuon.get(k); if (!q) throw new Error(`Không có khuôn "${k}" trong thuong-hieu.bin`); return q; };
/** Hình gốc của một mảnh, nằm trên card đúng một bản. */
function goc(m: Manh) {
  let g = hinh.get(m); if (g) return g;
  g = new T.BufferGeometry(); const n = m.dinh, a = (t: string, d: T.TypedArray, c: number, chuan: boolean) => g!.setAttribute(t, new T.BufferAttribute(d, c, chuan));
  a('position', new Float32Array(kho, m.pos, n * 3), 3, false); a('normal', new Int8Array(kho, m.nor, n * 4), 4, true); a('aMau', new Uint8Array(kho, m.mau, n * 4), 4, true); a('aDau', new Uint8Array(kho, m.dau, n * 4), 4, false); a('uv', new Uint16Array(kho, m.uv, n * 2), 2, true);
  g.setIndex(new T.BufferAttribute(new (m.to === 4 ? Uint32Array : Uint16Array)(kho, m.chi, m.dai), 1));
  const [x, y, z] = m.hop; g.boundingBox = new T.Box3(new T.Vector3(x[0], y[0], z[0]), new T.Vector3(x[1], y[1], z[1])); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  hinh.set(m, g); return g;
}
/** Bản dùng chung đỉnh với hình gốc nhưng có danh sách hãng riêng. */
function ban(m: Manh, hang: T.InstancedBufferAttribute) {
  const b = goc(m), g = new T.BufferGeometry(); for (const [k, a] of Object.entries(b.attributes)) g.setAttribute(k, a);
  g.setIndex(b.index); g.boundingSphere = b.boundingSphere; g.boundingBox = b.boundingBox; g.setAttribute('iHang', hang); return g;
}
/** Chọn mức gần xa. `kinh` là vẽ kính trong suốt riêng. */
function chonMuc(g: T.BufferGeometry, m: Manh, k: number, kinh: boolean) {
  const [o, d, t] = m.muc[Math.min(k, m.muc.length - 1)]; g.clearGroups();
  if (t && kinh) { g.addGroup(o, d, 0); g.addGroup(o + d, t, 1); } else g.addGroup(o, d + t, 0);
}

const son = (c?: string) => (c ? parseInt(c.slice(1), 16) : -1);
const donLe = (hang: number, den: number, mau?: string) => new T.InstancedBufferAttribute(new Float32Array([hang, den, son(mau)]), 3);
/** Một mô hình lẻ (xe cộ): thân và các bánh rời, tự đổi mức gần xa. */
export class MonHang {
  readonly root = new T.Group();
  readonly than: T.Mesh;
  /** Bánh xếp trước sau, bánh trước đứng đầu. */
  readonly banh: { cho: [number, number, number]; r: number; m: T.Mesh }[] = [];
  private tatCa: { m: T.Mesh; manh: Manh }[] = [];
  private muc = -1;
  constructor(readonly hang: number, mau?: string) {
    let than: T.Mesh | undefined;
    for (const [ten, x, y, z] of HANG[hang].phan) {
      const k = manh(ten);
      for (const q of k.manh) for (const [bx, by, bz] of q.cho) {
        const m = new T.Mesh(ban(q, donLe(hang, k.den, mau)), HAI); m.castShadow = m.receiveShadow = true; this.tatCa.push({ m, manh: q });
        if (q.banh) this.banh.push({ cho: [x + bx, y + by, z + bz], r: q.hop[1][1], m }); else if (!than) { than = m; this.root.add(m); } else { m.position.set(x + bx, y + by, z + bz); than.add(m); }
      }
    }
    this.than = than!; this.banh.sort((a, b) => b.cho[2] - a.cho[2]); this.xa(0);
  }
  /** Đổi độ mịn theo khoảng cách tới máy quay. */
  xa(d: number) {
    const k = d < (this.muc > 0 ? 15 : 18) ? 0 : d < (this.muc > 1 ? 50 : 56) ? 1 : 2; if (k === this.muc) return;
    this.muc = k; for (const q of this.tatCa) chonMuc(q.m.geometry, q.manh, k, k < 2);
  }
  sonLai(mau: string) { for (const q of this.tatCa) { const a = q.m.geometry.getAttribute('iHang') as T.BufferAttribute; a.setZ(0, son(mau)); a.needsUpdate = true; } }
}
export const monLe = (m: string) => { const q = new MonHang(soHang(m)); return q.than; };

/** Một nấc gần xa: tới bao nhiêu mét, dùng hình mức mấy, kính có nhìn xuyên được không. */
type Tang = [number, number, boolean];
const TANG = (ten: string): Tang[] => (ten.startsWith('nha-') ? [[11, 0, true], [27, 1, true], [58, 1, false], [420, 2, false]] : ten.startsWith('ruot-') ? [[6, 0, true], [27, 1, true]] : ten.startsWith('do-') ? [[8, 0, true], [32, 1, false]] : [[10, 0, true], [38, 1, false], [170, 2, false]]);
interface Cho { m: T.Matrix4; at: T.Vector3; r: number; hang: number; off: boolean; item: Item }
/** Một khuôn đứng ở nhiều nơi: ba mức gần xa, mỗi nấc một lần vẽ. */
class KhuonPho {
  readonly tam: T.InstancedMesh[] = [];
  private iHang: T.InstancedBufferAttribute[] = [];
  private cu = '';
  private bong: number[];
  private moc: number[];
  constructor(q: Manh, private den: number, private cho: Cho[], tang: Tang[]) {
    const moc = (this.moc = tang.map((t) => t[0])); this.bong = moc.map(() => 0);
    for (let k = 0; k < moc.length; k++) {
      const h = new T.InstancedBufferAttribute(new Float32Array(cho.length * 3), 3), g = ban(q, h); chonMuc(g, q, tang[k][1], tang[k][2]);
      const m = new T.InstancedMesh(g, HAI as unknown as T.Material, cho.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; this.tam.push(m); this.iHang.push(h);
      let n = 0; m.onBeforeShadow = (_r, _o, _c, _s, _g, _m, nhom) => { n = m.count; m.count = (nhom as unknown as { materialIndex?: number })?.materialIndex ? 0 : this.bong[k]; }; m.onAfterShadow = () => { m.count = n; };
    }
  }
  doi() { this.cu = '?'; }
  update(eye: T.Vector3, view: T.Frustum, reach: number, ball: T.Sphere) {
    const l: number[][] = this.moc.map(() => []), gan: number[][] = this.moc.map(() => []);
    this.cho.forEach((c, i) => {
      if (c.off) return; const d = c.at.distanceTo(eye) - c.r; if (d > this.moc.at(-1)! * reach || (d > 30 && !view.intersectsSphere(ball.set(c.at, c.r)))) return;
      const k = this.moc.findIndex((x, j) => d < x * (j ? reach : 1)); if (k >= 0) (d < 45 ? gan : l)[k].push(i);
    });
    gan.forEach((g, k) => { this.bong[k] = g.length; l[k].unshift(...g); });
    const key = `${this.bong}|${l.join('|')}`; if (key === this.cu) return; this.cu = key;
    this.tam.forEach((m, k) => {
      m.count = l[k].length; m.visible = m.count > 0; m.castShadow = this.bong[k] > 0; if (!m.count) return;
      l[k].forEach((i, j) => { m.setMatrixAt(j, this.cho[i].m); this.iHang[k].setXYZ(j, this.cho[i].hang, this.den, -1); });
      for (const a of [m.instanceMatrix, this.iHang[k]] as T.BufferAttribute[]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; }
    });
  }
}
/** Mọi cửa hàng và xe đẩy đứng yên trong thế giới. */
export class PhoHang {
  readonly group = new T.Group();
  private ds: KhuonPho[] = [];
  private theo = new Map<Item, Cho[]>();
  constructor(items: Item[]) {
    const nhom = new Map<string, Cho[]>(), v = new T.Vector3(), q = new T.Quaternion(), truc = new T.Vector3(0, 1, 0), mot = new T.Vector3(1, 1, 1);
    for (const i of items) {
      const hang = soHang(i.m); q.setFromAxisAngle(truc, i.ry);
      for (const [ten, x0, y0, z0] of HANG[hang].phan) for (const [k, b] of manh(ten).manh.entries()) for (const [bx, by, bz] of b.cho) {
        const x = x0 + bx, y = y0 + by, z = z0 + bz, s = goc(b).boundingSphere!, m = new T.Matrix4().compose(v.set(x, y, z).applyQuaternion(q).add(new T.Vector3(i.x, i.y, i.z)), q, mot);
        const c: Cho = { m, at: s.center.clone().applyMatrix4(m), r: s.radius, hang, off: false, item: i }; nhom.set(`${ten}/${k}`, [...(nhom.get(`${ten}/${k}`) ?? []), c]); this.theo.set(i, [...(this.theo.get(i) ?? []), c]);
      }
    }
    for (const [ma, cho] of nhom) { const [ten, so] = ma.split('/'), b = manh(ten).manh[+so]; const k = new KhuonPho(b, manh(ten).den, cho, TANG(ten)); this.ds.push(k); this.group.add(...k.tam); }
  }
  hide(i: Item, off: boolean) { for (const c of this.theo.get(i) ?? []) c.off = off; for (const k of this.ds) k.doi(); }
  update(eye: T.Vector3, view: T.Frustum, reach: number, ball: T.Sphere) { for (const k of this.ds) k.update(eye, view, reach, ball); }
}
