import * as T from 'three';
import { BAI_DAP } from '../data/nhay-du';
import { DT } from '../data/the-thao';
import { KL } from '../data/khung-long';
import { BOWLING, QUAN_GAME } from '../data/pho-bien';
import { HX } from '../shared/hoi-xuan';
import { model, coMau } from '../core/models';
import { CELL, FLATS, HALF, LAKES, RUNWAY, SEA, regionAt } from '../data/the-gioi';
import type { MapData } from '../data/map-thu-nghiem';
import type { Collision } from '../shared/Collision';
import { LO, matCo } from '../shared/gon';
import { BAI, CHUONG } from '../shared/tia-hut';
import { SAN_XE } from '../shared/bong-xe';
import { platformAt } from '../shared/san';
import { bigHeight, field, inVillage, N, noise, roadGap, smooth } from '../shared/dia-hinh';
import { CAO_HANG } from '../shared/hang';
import { CAO_VU_TRU } from '../shared/mat-trang';
import { banGon } from './GonNhe';
import { groundHeight } from '../shared/terrain';
import { addWorldCollision, layout, paddy, ruongToi, type Item } from '../shared/xay-dung';
import { buildRoads } from './DuongLon';
import { VUC } from '../data/lan-bien';
import { LoDat } from './LoDat';
import { night } from './dem';
import { laHang } from '../shared/pho-hang';
import { PhoHang, monLe } from './ThuongHieu';
import { vanChung, vanDat, vanNha } from './ChatLieu';
import { detailTexture, waterMaterial } from './MatDat';
import { nhoLa, tanLa } from './TanLa';
import { GRASS, TREE } from './ThienNhien';

const M2 = new T.Matrix4();
const FALL = { x: -454, z: -296, x1: -447, z1: -269 }, VOLCANO = { x: 540, z: -1010 };
const CHUNK = 80, SPAN = CHUNK / CELL;
const hex = (h: string) => new T.Color(h);
const C = {
  toi: hex('#a9b585'), reu: hex('#6b8238'), doNau: hex('#87604a'), daDo: hex('#8f7460'), lush: hex('#566f35'), light: hex('#7a9048'), dry: hex('#9c945a'), sand: hex('#dcc89a'), wet: hex('#a88e62'), rock: hex('#8b887e'), high: hex('#8f9a6c'), jungle: hex('#3f6a30'),
  town: hex('#c4bba9'), old: hex('#cdb88f'), mud: hex('#86754a'), basalt: hex('#a8643c'), ash: hex('#6b5c50'), dune: hex('#eac57c'), snow: hex('#f2f7fc'), rice: [hex('#6f8f4a'), hex('#7fbf3f'), hex('#b7c24a'), hex('#e0b23f')], tea: hex('#486f34'), field: hex('#7b9253'),
};
/** Đảo Bé Lý Sơn: bãi cát trắng rộng quanh bờ. */
const daoBe = (x: number, z: number) => Math.hypot(x - 232, z + 1108) < 48;
/** Mảng đất đỏ nâu lộ ra trên sườn cỏ núi Thới Lới. */
const datDo = (x: number, z: number, y: number) => smooth(noise(x * 0.055 + 20, z * 0.055 + 3) + (noise(x * 0.2, z * 0.2) - 0.5) * 0.25, 0.66, 0.8) * smooth(y, 9, 16);
const paved = (x: number, z: number) => {
  if ((x > 462 && x < 699 && z > -257 && z < -205) || (x > 520 && x < 640 && z > -206 && z < -161) || (x > 640 && x < 696 && z > -206 && z < -184) || (x > 535 && x < 645 && z > -152 && z < -136)) return 1; // sân đỗ máy bay, trước ga, bãi xe
  if ((x > 264 && x < 312 && z > 96 && z < 128) || (x > 544 && x < 742 && z > -74 && z < 60)) return 1;
  // Phim trường: sân đạo diễn, đường chạy đà và bãi nổ.
  if (x > -560 && x < -400 && z > -784 && z < -676) { if (Math.abs(z + 745) < 6 || (Math.abs(x + 480) < 24 && z > -716)) return 1; if (Math.abs(z + 777) < 6.5 && x > -543 && x < -420) return 2; }
  const a = FLATS[0], b = FLATS[2];
  if (x > a.x0 + 14 && x < a.x1 - 12 && z > a.z0 + 12 && z < a.z1 - 14 && !(Math.abs(x - 330) < 18 && Math.abs(z + 75) < 18)) return 1;
  return x > b.x0 + 12 && x < b.x1 - 10 && z > b.z0 + 10 && z < b.z1 - 8 ? 2 : 0;
};

/** Chất đất từng chỗ, mỗi số từ 0 đến 1: đá, cát, đất, lát đá; luống rau, đá bazan, tuyết, để trống. Phần còn lại là cỏ. */
const lo = [0, 0, 0, 0, 0, 0, 0, 0];
function loaiDat(x: number, z: number, y: number, slope: number) {
  lo.fill(0);
  const p = paved(x, z), region = regionAt(x, z)?.id, b = noise(x * 0.17 + 9, z * 0.17);
  if (p && y > 0.6) { lo[3] = 1; return lo; }
  if (ruongToi(x, z)) { lo[4] = 1; return lo; }
  const beach = region === 'bien' || daoBe(x, z) ? 1.6 : 0.62;
  lo[1] = 1 - smooth(y + (b - 0.5) * 0.5, beach * 0.55, beach);
  if (region === 'doi-cat') lo[1] = Math.max(lo[1], 0.95 * Math.min(1, (190 - Math.hypot(x + 595, z - 420)) / 50));
  if (region === 'pho-bien' && x < -872.5) lo[1] = 1;
  lo[0] = smooth(slope, 0.7, 1.2) * (1 - lo[1]);
  if (region === 'dao-lua') { lo[5] = smooth(slope, 1.05, 1.6) * (1 - lo[1]); lo[0] = 0; }
  if (region === 'dinh-tuyet') { lo[6] = smooth(y + b * 5, 9, 17) * (1 - smooth(slope, 1.1, 1.9) * 0.7); lo[0] *= 1 - lo[6]; }
  if (paddy(x, z) >= 0) lo[2] = 0.7; else if (region === 'cao-nguyen') lo[2] = 0.3 + smooth(noise(x * 0.05, z * 0.05), 0.45, 0.75) * 0.4; else lo[2] = Math.max(0, b - 0.72) * 1.6 * (1 - lo[1]);
  if (region === 'dao-lua') lo[2] = Math.max(lo[2], datDo(x, z, y) * 0.5);
  return lo;
}

const tmp = new T.Color();
/** Màu mặt đất theo vùng, độ cao, độ dốc và ruộng lúa. */
function groundTone(x: number, z: number, y: number, slope: number, out: T.Color) {
  const a = noise(x * 0.05, z * 0.05), b = noise(x * 0.17 + 9, z * 0.17), town = paved(x, z);
  if (town && y > 0.6) return out.copy(town === 1 ? C.town : C.old).multiplyScalar(0.94 + b * 0.1);
  const crop = paddy(x, z), region = regionAt(x, z)?.id;
  if (region === 'thuy-cung' && y < -6) return out.copy(C.sand).lerp(C.wet, b * 0.7).lerp(C.rock, smooth(slope, 0.3, 0.8) * 0.8);
  if (ruongToi(x, z)) return out.copy(C.toi).multiplyScalar(0.92 + b * 0.16);
  if (crop >= 0) return out.copy(C.rice[crop]).lerp(C.mud, 0.22 + b * 0.12);
  out.copy(C.lush).lerp(C.light, Math.min(1, a * 0.75 + b * 0.45));
  if (region === 'rung-thap') out.lerp(C.jungle, 0.55); else if (region === 'doi-che') out.lerp(C.tea, 0.35); else if (region === 'san-bay') out.lerp(C.field, 0.5);
  out.lerp(C.dry, Math.max(0, b - 0.6) * 1.3);
  out.lerp(C.high, smooth(y, 28, 70) * 0.7);
  if (region === 'cao-nguyen') out.lerp(C.basalt, 0.28 + smooth(a, 0.45, 0.75) * 0.4); else if (region === 'dao-lua') out.lerp(C.reu, smooth(y, 4, 14) * 0.6).lerp(C.doNau, datDo(x, z, y) * 0.7);
  if (region === 'doi-cat') { const k = Math.min(1, (190 - Math.hypot(x + 595, z - 420)) / 50); out.lerp(tmp.copy(C.sand).lerp(C.dune, b), 0.95 * k); }
  out.lerp(region === 'dao-lua' ? C.daDo : C.rock, region === 'dao-lua' ? smooth(slope, 1.05, 1.6) * 0.75 : smooth(slope, 0.75, 1.3));
  if (region === 'dinh-tuyet') out.lerp(C.snow, smooth(y + b * 5, 9, 17) * (1 - smooth(slope, 1.1, 1.9) * 0.7));
  if (region === 'khung-long') { out.lerp(C.jungle, 0.4); if (Math.hypot(x - KL.chuong.x, z - KL.chuong.z) < KL.chuong.r) out.lerp(C.mud, 0.55); if (Math.max(Math.abs(x - KL.ho.x), Math.abs(z - KL.ho.z)) < 5) out.lerp(C.dune, 0.8); }
  if (region === 'the-thao') out.lerp(C.field, 0.3);
  if (region === 'pho-bien' && x < -872.5) out.lerp(C.sand, 0.95 * Math.min(1, (-872.5 - x) / 2));
  const beach = region === 'bien' || daoBe(x, z) ? 1.6 : 0.62;
  out.lerp(C.sand, 1 - smooth(y + (b - 0.5) * 0.5, beach * 0.55, beach));
  return out.lerp(C.wet, 1 - smooth(y, -1.4, -0.35));
}

/** Vật liệu nhà cửa: `iTint` tô tường và sơn, `aGlow` là cửa sổ, bóng đèn sáng về đêm. */
export { night };
/** Cúp điện cả phố: mọi ô cửa và đèn đường quanh người chơi tắt ngóm. */
export const cupDien = { on: false };
export const townMaterial = () => vanNha(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), night);
const TOWN = townMaterial();
/** Hình của một mô hình, đánh dấu chỗ nhuộm màu (x) và chỗ phát sáng (y). */
const shapes = new Map<string, T.BufferGeometry>();
export function markedGeometry(name: string, la = false): T.BufferGeometry {
  const ma = la ? `${name}+la` : name, old = shapes.get(ma);
  if (old) return old;
  const goc = model(name), tan = la && tanLa(name, goc), parts = tan ? [...goc, tan] : goc, nv = parts.reduce((s, p) => s + p.position.length / 3, 0), ni = parts.reduce((s, p) => s + p.index.length, 0);
  // Pháp tuyến 8 bit, màu 16 bit, dấu 8 bit: mỗi đỉnh 26 byte thay vì 48, nhẹ bộ nhớ đồ hoạ gần một nửa.
  const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), c = new Uint16Array(nv * 3), k = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, i = 0;
  for (const q of parts) {
    p.set(q.position, v * 3);
    const count = q.position.length / 3, tint = +['tuong', 'mau'].includes(q.slot), glow = q.slot === 'am' ? 1 : ['den', 'sang'].includes(q.slot) ? 5 : 0;
    for (let j = 0; j < count; j++) {
      for (let e = 0; e < 3; e++) { n[(v + j) * 4 + e] = Math.round(q.normal[j * 3 + e] * 127); c[(v + j) * 3 + e] = Math.round(Math.min(1, q.color[j * 3 + e]) * 65535); }
      k[(v + j) * 4] = tint; k[(v + j) * 4 + 1] = glow; k[(v + j) * 4 + 2] = q.lops?.[j] ?? q.lop;
    }
    for (const j of q.index) idx[i++] = j + v;
    v += count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 4, true));
  g.setAttribute('color', new T.BufferAttribute(c, 3, true)); g.setAttribute('aMark', new T.BufferAttribute(k, 4));
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  shapes.set(ma, g);
  return g;
}

/** Một loại vật được vẽ nhiều bản; mỗi khung hình chỉ gửi những bản đang thấy. */
export class Kind {
  /** Bản đủ nét cho vật ở gần, bản gọn cho vật ở xa. */
  readonly tam: T.InstancedMesh[];
  private all: { m: T.Matrix4; at: T.Vector3; r: number; far: number; tint: T.Color }[];
  private shown = '';
  private bong = [0, 0];
  private xa: number;
  constructor(name: string, items: Item[], private plant: boolean) {
    const coLa = !!tanLa(name, model(name)), base = markedGeometry(name, coLa), g = new T.BufferGeometry();
    for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
    g.setIndex(base.index);
    const ball = base.boundingSphere!, q = new T.Quaternion(), tilt = new T.Quaternion(), up = new T.Vector3(0, 1, 0), nor = new T.Vector3();
    this.all = items.map((i, k) => {
      q.setFromAxisAngle(up, i.ry);
      if (i.lean) { const e = 1.5; nor.set(bigHeight(i.x - e, i.z) - bigHeight(i.x + e, i.z), 2 * e, bigHeight(i.x, i.z - e) - bigHeight(i.x, i.z + e)).normalize(); q.premultiply(tilt.setFromUnitVectors(up, nor)); }
      const m = new T.Matrix4().compose(new T.Vector3(i.x, i.y, i.z), q, i.keo ? new T.Vector3(...i.keo) : new T.Vector3(i.s, i.s, i.s)), r = ball.radius * (i.keo ? Math.max(...i.keo) : i.s);
      const tint = i.tint ? new T.Color(i.tint) : this.plant ? new T.Color(1 + Math.sin(k * 12.9) * 0.1, 1 + Math.sin(k * 7.3) * 0.07, 1 + Math.cos(k * 5.1) * 0.1) : new T.Color(1, 1, 1);
      return { m, at: ball.center.clone().applyMatrix4(m), r, far: i.small ? 75 : Math.min(560, 70 + r * (plant ? 52 : 46)), tint };
    });
    // Công trình lớn có mô hình nhìn xa riêng, tên thêm đuôi `-xa`; đồ nhỏ thì tự gom đỉnh.
    const nhinXa = coMau(`${name}-xa`) ? markedGeometry(`${name}-xa`) : coLa ? markedGeometry(name) : null, gon = nhinXa ? null : banGon(g, GON), hinh = [g];
    this.xa = coLa ? (nhoLa(name) ? 26 : Math.min(110, 24 + ball.radius * 6)) : nhinXa ? Math.max(XA_GON, 26 + ball.radius * 1.1) : XA_GON;
    if (nhinXa) { const h = new T.BufferGeometry(); for (const [k, a] of Object.entries(nhinXa.attributes)) h.setAttribute(k, a); h.setIndex(nhinXa.index); hinh.push(h); }
    if (gon) { const h = new T.BufferGeometry(); for (const [k, a] of Object.entries(base.attributes)) h.setAttribute(k, a); h.setIndex(g.index); h.setDrawRange(...gon.gon); hinh.push(h); }
    this.tam = hinh.map((h, xa) => {
      const m = new T.InstancedMesh(h, plant ? TREE : TOWN, items.length);
      if (plant) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3);
      else h.setAttribute('iTint', new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3));
      m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; m.userData.gon = true;
      let n = 0; m.onBeforeShadow = () => { n = m.count; m.count = this.bong[xa]; if (gon && !xa) h.setDrawRange(...gon.gon); }; m.onAfterShadow = () => { m.count = n; if (gon && !xa) h.setDrawRange(0, gon.het); };
      return m;
    });
  }
  /** Tạm cất một vật (vừa bị xe húc văng). */
  hide(k: number, off: boolean) { if (off) this.off.add(k); else this.off.delete(k); this.shown = '?'; }
  private off = new Set<number>();
  update(eye: T.Vector3, view: T.Frustum, scale: number, ball: T.Sphere) {
    const keep: number[][] = this.tam.map(() => []), gan: number[][] = this.tam.map(() => []);
    for (let i = 0; i < this.all.length; i++) {
      const a = this.all[i], d = a.at.distanceTo(eye) - a.r;
      if (this.off.has(i) || d > a.far * scale || (d > 48 && !view.intersectsSphere(ball.set(a.at, a.r)))) continue;
      (d < BONG_GAN ? gan : keep)[keep.length > 1 && d > this.xa ? 1 : 0].push(i);
    }
    // Vật ở gần xếp trước, để lượt vẽ bóng chỉ vẽ đúng những vật ấy.
    gan.forEach((l, q) => { this.bong[q] = l.length; keep[q].unshift(...l); });
    const key = `${this.bong} ${keep.join('|')}`;
    if (key === this.shown) return;
    this.shown = key;
    this.tam.forEach((mesh, q) => {
      const tint = (this.plant ? mesh.instanceColor! : mesh.geometry.getAttribute('iTint')) as T.BufferAttribute, l = keep[q];
      mesh.count = l.length; mesh.visible = l.length > 0; mesh.castShadow = this.bong[q] > 0; if (!l.length) return;
      l.forEach((i, k) => { mesh.setMatrixAt(k, this.all[i].m); tint.setXYZ(k, this.all[i].tint.r, this.all[i].tint.g, this.all[i].tint.b); });
      for (const a of [mesh.instanceMatrix, tint] as T.BufferAttribute[]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.length * a.itemSize); a.needsUpdate = true; }
    });
  }
}
/** Bóng đổ chỉ phủ khoảng 40 m quanh người chơi, vật xa hơn mức này khỏi vẽ vào ảnh bóng. */
const BONG_GAN = 85;
/** Xa hơn chừng này mét thì vẽ bản gọn; gom đỉnh trong ô lưới cỡ `GON`. */
const XA_GON = 34, GON = 0.14;

interface Chunk { x: number; z: number; near?: T.Mesh; far: T.Mesh }

/** Thế giới quanh đảo làng: đất, nước, đường sá, nhà cửa, cây cối. Chỉ vẽ phần quanh máy quay. */
export class DaiLuc {
  readonly group = new T.Group();
  /** Máy yếu thì thu ngắn tầm nhìn đồ vật. */
  reach = 1;
  private chunks: Chunk[] = [];
  private kinds: Kind[] = [];
  private named = new Map<string, { k: Kind; items: Item[] }>();
  private soil: T.MeshLambertMaterial;
  private sea: T.ShaderMaterial;
  private spin: { mesh: T.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[] = [];
  private cabins: T.Object3D[] = [];
  private cable!: T.CatmullRomCurve3;
  private flag!: T.Mesh;
  private beam!: T.Mesh;
  private tufts: Tufts[];
  private lo = new LoDat();
  private pho: PhoHang;
  private duong: T.Group;
  /** Vệt sáng dưới chân đèn đường và trước đầu xe lúc trời tối. */
  private pools!: T.InstancedMesh;
  private lamps: T.Matrix4[] = [];
  lights: { x: number; y: number; z: number; ry: number }[] = [];
  private frustum = new T.Frustum();
  private matrix = new T.Matrix4();
  private ball = new T.Sphere();

  constructor(private map: MapData, collision: Collision) {
    field();
    addWorldCollision(collision);
    this.soil = vanDat(detailTexture());
    for (let z = -HALF; z < HALF; z += CHUNK) for (let x = -HALF; x < HALF; x += CHUNK) {
      let top = -9;
      for (let j = 0; j <= SPAN; j += 4) for (let i = 0; i <= SPAN; i += 4) top = Math.max(top, bigHeight(Math.min(x + i * CELL, HALF - 0.1), Math.min(z + j * CELL, HALF - 0.1)));
      if (top < -5.5 && Math.hypot(x + CHUNK / 2 - VUC.x, z + CHUNK / 2 - VUC.z) > VUC.r + 45) continue;
      const far = this.patch(x, z, 4);
      this.chunks.push({ x: x + CHUNK / 2, z: z + CHUNK / 2, far });
      this.group.add(far);
    }
    this.duong = buildRoads(collision); this.group.add(this.duong, this.lo.group);
    const by = new Map<string, Item[]>();
    const hang: Item[] = [];
    for (const i of layout().items) if (laHang(i.m)) hang.push(i); else by.set(i.m, [...(by.get(i.m) ?? []), i]);
    this.pho = new PhoHang(hang); this.group.add(this.pho.group);
    for (const [name, items] of by) { const k = new Kind(name, items, !!items[0].plant || name === 'cay-da-cuoi'); this.kinds.push(k); this.named.set(name, { k, items }); this.group.add(...k.tam); }
    this.sea = waterMaterial('#6fded0', '#1f86b0', 1);
    this.group.add(this.water());
    this.moving();
    this.lampLight();
    this.tufts = [new Tufts('co-1', 1.5, 34, 'co'), new Tufts('co-3', 2.1, 40, 'co'), new Tufts('hoa-2', 4.7, 34, 'co'), new Tufts('lua-khom', 0.95, 27, 'lua')];
    for (const t of this.tufts) this.group.add(t.mesh);
  }

  hide(item: Item, off: boolean) { if (laHang(item.m)) return this.pho.hide(item, off); const q = this.named.get(item.m); if (q) q.k.hide(q.items.indexOf(item), off); }
  private low(x: number, z: number) { return Math.abs(x - this.map.center.x) < 72 && Math.abs(z - this.map.center.z) < 72; }

  /** Một mảnh đất; `skip` là bỏ bớt mấy ô lưới, 1 là mịn nhất. Viền gập xuống để che khe giữa hai mức mịn. */
  private patch(x0: number, z0: number, skip: number): T.Mesh {
    const n = SPAN / skip, w = n + 3, p = new Float32Array(w * w * 3), c = new Float32Array(w * w * 3), dat = new Uint8Array(w * w * 4), them = new Uint8Array(w * w * 4), nor = new Float32Array(w * w * 3), idx: number[] = [], tone = new T.Color(), v = new T.Vector3(), step = CELL * skip, at = (x: number, z: number) => bigHeight(Math.max(-HALF + 0.01, Math.min(HALF - 0.01, x)), Math.max(-HALF + 0.01, Math.min(HALF - 0.01, z)));
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const x = x0 + Math.max(0, Math.min(n, i - 1)) * step, z = z0 + Math.max(0, Math.min(n, j - 1)) * step, edge = i === 0 || j === 0 || i === w - 1 || j === w - 1, y = at(x, z), q = (j * w + i) * 3;
      v.set(at(x - 2, z) - at(x + 2, z), 4, at(x, z - 2) - at(x, z + 2));
      const slope = Math.hypot(v.x, v.z) / 4;
      v.normalize();
      groundTone(x, z, y, slope, tone);
      const lo = loaiDat(x, z, y, slope); for (let k = 0; k < 4; k++) { dat[(j * w + i) * 4 + k] = lo[k] * 255; them[(j * w + i) * 4 + k] = lo[k + 4] * 255; }
      p[q] = x; p[q + 1] = y - (edge ? 1.2 * skip : 0) - (this.low(x, z) ? 6 : 0); p[q + 2] = z;
      nor[q] = v.x; nor[q + 1] = v.y; nor[q + 2] = v.z;
      c[q] = tone.r; c[q + 1] = tone.g; c[q + 2] = tone.b;
      // Đường chéo ô vuông phải trùng với `bigHeight` để chân không lún.
      if (i < w - 1 && j < w - 1) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; idx.push(a, d, b, b, d, e); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('aDat', new T.BufferAttribute(dat, 4, true)); g.setAttribute('aThem', new T.BufferAttribute(them, 4, true));
    g.setIndex(idx);
    const m = new T.Mesh(g, this.soil);
    m.receiveShadow = true;
    return m;
  }

  private water() {
    const half = new Uint16Array(N * N), { y } = field(), m = this.map;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF;
      half[j * N + i] = T.DataUtils.toHalfFloat(SEA - (Math.hypot(x - m.center.x, z - m.center.z) < m.radius + 18 ? groundHeight(m, x, z) : y[j * N + i]));
    }
    const t = new T.DataTexture(half, N, N, T.RedFormat, T.HalfFloatType);
    t.minFilter = t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    const s = this.sea;
    s.uniforms.uDeepMap = { value: t };
    s.uniforms.uPond = { value: new T.Vector3(m.pond.x, m.pond.z, m.pond.r + 1.5) };
    s.vertexShader = s.vertexShader.replace('attribute float depth;', '').replace('vDepth = depth;', 'vDepth = 3.0;').replace(/w\.y \+= [^;]+;/, '');
    s.fragmentShader = s.fragmentShader.replaceAll('vDepth', 'deep').replace('varying float deep;', 'uniform sampler2D uDeepMap; uniform vec3 uPond;')
      .replace('vec2 p = vAt.xz; float t = uTime;', `vec2 p = vAt.xz; float t = uTime;
        float deep = max(abs(p.x), abs(p.y)) > ${HALF - 3}.0 ? 6.0 : texture2D(uDeepMap, (p + ${(HALF + CELL / 2).toFixed(1)}) / ${(N * CELL).toFixed(1)}).r;
        if (deep < -0.35 || distance(p, uPond.xy) < uPond.z) discard;`);
    const g = new T.PlaneGeometry(6400, 6400).rotateX(-Math.PI / 2), mesh = new T.Mesh(g, s);
    mesh.position.y = SEA;
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Cối xay gió, guồng nước, cáp treo, lá cờ, đèn biển. */
  private moving() {
    const add = (name: string, x: number, y: number, z: number, ry: number, axis: 'x' | 'y' | 'z', speed: number, s = 1) => {
      const hub = new T.Group(), m = this.solo(name);
      hub.position.set(x, y, z); hub.rotation.y = ry; hub.scale.setScalar(s); hub.add(m);
      this.group.add(hub);
      if (speed) this.spin.push({ mesh: m, axis, speed });
      return m;
    };
    for (const i of layout().items) if (i.m.startsWith('coi-xay')) { const o = 2.75; add(i.m === 'coi-xay-mc' ? 'coi-canh-mc' : 'coi-canh', i.x + Math.sin(i.ry) * o, i.y + 8.6, i.z + Math.cos(i.ry) * o, i.ry, 'z', 0.7); }
    for (const i of layout().items) if (i.m === 'mn-tua-bin') add('mn-tua-bin-canh', i.x + Math.sin(i.ry) * 2.6, i.y + 42, i.z + Math.cos(i.ry) * 2.6, i.ry, 'z', 0.75 + (Math.abs(i.x) % 3) * 0.1);
    this.wonders();
    add('coi-nuoc', -193.6, SEA + 2.1, -300, 0.2, 'z', -0.5);
    const pole = layout().items.find((i) => i.m === 'cot-co-fan')!;
    this.flag = add('co-to', pole.x + 0.15, pole.y + 21.6, pole.z, 0.5, 'y', 0);
    // Cáp treo từ Sa Pa lên đỉnh Fansipan, đi vòng trên đầu các trụ.
    const a = new T.Vector3(38, bigHeight(38, -301) + 6.4, -301), b = new T.Vector3(-38, bigHeight(-38, -490) + 6.4, -490), up: T.Vector3[] = [a];
    for (let k = 1; k < 5; k++) {
      const x = a.x + ((b.x - a.x) * k) / 5, z = a.z + ((b.z - a.z) * k) / 5, y = bigHeight(x, z), s = 1 + Math.max(0, (a.y + ((b.y - a.y) * k) / 5 - y - 13) / 14);
      const t = this.solo('tru-cap');
      t.position.set(x, y, z); t.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); t.scale.set(1, s, 1);
      this.group.add(t);
      up.push(new T.Vector3(x, y + 13.6 * s, z));
    }
    up.push(b);
    this.cable = new T.CatmullRomCurve3(up, false, 'centripetal');
    for (const side of [-1.9, 1.9]) {
      const dir = new T.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(side), pts = this.cable.getPoints(60).map((p) => p.add(dir));
      this.group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.045, 4), new T.MeshLambertMaterial({ color: '#3d4048' })));
    }
    for (let k = 0; k < 10; k++) { const c = this.solo('cap-treo', ['#d9483b', '#ffb02e', '#2f8fd6', '#3f9f5a'][k % 4]); this.cabins.push(c); this.group.add(c); }
    const lamp = layout().items.find((i) => i.m === 'vt-hai-dang')!;
    this.beam = new T.Mesh(new T.CylinderGeometry(0.4, 9, 120, 16, 1, true).translate(0, -60, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }));
    this.beam.position.set(lamp.x, lamp.y + 18, lamp.z);
    this.group.add(this.beam);
  }

  private lampLight() {
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = c.height = 128;
    const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(255,190,105,.95)'); q.addColorStop(0.35, 'rgba(255,160,70,.5)'); q.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    const glow = new T.CanvasTexture(c);
    glow.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshBasicMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
    this.pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, 360);
    this.pools.frustumCulled = false;
    for (const i of layout().items) if (i.m === 'den-pho' || i.m === 'den-duong') { const o = i.m === 'den-pho' ? 2.4 : 0, r = o ? 17 : 11; this.lamps.push(new T.Matrix4().makeScale(r, 1, r).setPosition(i.x + Math.sin(i.ry) * o, i.y + 0.16, i.z + Math.cos(i.ry) * o)); }
    this.group.add(this.pools);
  }
  private shine(eye: T.Vector3) {
    const dark = night.value, p = this.pools;
    p.visible = dark > 0.02;
    if (!p.visible) return;
    (p.material as T.MeshBasicMaterial).opacity = dark * 0.85;
    let n = 0;
    for (const m of this.lamps) { const e = m.elements; if (n < 300 && Math.hypot(e[12] - eye.x, e[14] - eye.z) < 260) p.setMatrixAt(n++, m); }
    for (const l of this.lights) { if (n >= 360) break; p.setMatrixAt(n++, this.matrix.makeRotationY(l.ry).multiply(M2.makeScale(6, 1, 13)).setPosition(l.x + Math.sin(l.ry) * 7.5, l.y + 0.14, l.z + Math.cos(l.ry) * 7.5)); }
    p.count = n;
    p.instanceMatrix.needsUpdate = true;
  }

  /** Thác Dray Nur đổ xuống đầu nguồn sông và hồ dung nham trong miệng núi Thới Lới. */
  private falls = { uTime: { value: 0 } };
  private wonders() {
    // Thác bám theo vách đá: lưới 8 x 26 ô, mỗi hàng lấy độ cao mặt đất ở đó.
    const g = new T.PlaneGeometry(1, 1, 8, 26), p = g.getAttribute('position') as T.BufferAttribute, uv = g.getAttribute('uv') as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i) - 0.5, v = 1 - uv.getY(i), w = 5.5 + v * 4, x = FALL.x + (FALL.x1 - FALL.x) * v + u * w, z = FALL.z + (FALL.z1 - FALL.z) * v; p.setXYZ(i, x, Math.max(SEA + 0.05, bigHeight(x, z) + 0.45 - Math.abs(u) * 0.5), z); }
    g.computeVertexNormals();
    const flow = (frag: string, blend: T.Blending = T.NormalBlending) => new T.ShaderMaterial({ uniforms: this.falls, transparent: true, depthWrite: false, side: T.DoubleSide, blending: blend, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uTime; varying vec2 vUv; float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); } void main() { ${frag} }` });
    const m = new T.Mesh(g, flow('float s = n(vec2(vUv.x * 16.0, vUv.y * 3.0 + uTime * 2.4)) * 0.6 + n(vec2(vUv.x * 40.0, vUv.y * 5.0 + uTime * 3.6)) * 0.4; float e = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x); gl_FragColor = vec4(mix(vec3(0.55, 0.78, 0.86), vec3(1.0), smoothstep(0.35, 0.7, s)), e * (0.62 + s * 0.4));'));
    const foam = new T.Mesh(new T.CircleGeometry(8, 28).rotateX(-Math.PI / 2), flow('float r = distance(vUv, vec2(0.5)) * 2.0; float s = n(vUv * 14.0 + vec2(0.0, uTime)) ; gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(1.0, 0.2, r) * s * 0.9);'));
    foam.position.set(FALL.x1, SEA + 0.08, FALL.z1 + 2);
    // Hồ nước ngọt trong miệng núi Thới Lới.
    const hot = new T.Mesh(new T.CircleGeometry(19, 40).rotateX(-Math.PI / 2), flow('vec2 p = vUv * 11.0; float s = n(p + vec2(uTime * 0.25, uTime * 0.1)) * 0.6 + n(p * 2.7 - uTime * 0.3) * 0.4; vec3 c = mix(vec3(0.10, 0.36, 0.40), vec3(0.26, 0.60, 0.58), s); c += smoothstep(0.72, 0.86, s) * 0.35; gl_FragColor = vec4(c, 0.93);'));
    hot.position.set(VOLCANO.x, bigHeight(VOLCANO.x, VOLCANO.z) + 6, VOLCANO.z);
    this.group.add(m, foam, hot);
  }
  /** Một bản riêng lẻ của mô hình, dùng chung vật liệu với nhà cửa. */
  solo(name: string, tint = '#ffffff') { return soloMesh(name, tint); }
  /** Chỗ cabin cáp treo thứ k, để người chơi bước lên. */
  cabin(k: number) { return this.cabins[k].position; }
  /** Từ dây cáp xuống tới sàn cabin. */
  readonly cabinDrop = (() => { const g = markedGeometry('cap-treo'); g.computeBoundingBox(); return -g.boundingBox!.min.y - 0.62; })();
  /** Cabin thứ k vừa rời ga `from` (0 là ga dưới, 1 là ga trên). */
  leaving(k: number, from: number) { const t = (this.spun * 0.011 + k / this.cabins.length) % 1, d = t - from * 0.5; return d >= 0 && d < 0.05; }
  private spun = 0;
  get cabinCount() { return this.cabins.length; }

  update(dt: number, time: number, dark: number, at: T.Vector3, camera: T.PerspectiveCamera, light: T.Color, sky: T.Color) {
    night.value = cupDien.on ? 0 : at.y > CAO_HANG ? 0.2 : at.y > CAO_VU_TRU ? 0.6 : smooth(dark, 0.35, 0.8); // trên Mặt Trăng trời đen nên đèn lúc nào cũng sáng
    const u = this.sea.uniforms;
    u.uTime.value = time; u.uLight.value.copy(light); u.uSky.value.copy(sky);
    vanChung.uTroi.value.copy(sky);
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    // Mảnh đất gần thì vẽ mịn; mỗi khung hình dựng nhiều nhất một mảnh để không giật.
    let budget = this.chunks.some((c) => c.near) ? 1 : 99;
    for (const c of this.chunks) {
      const d = Math.max(Math.abs(c.x - camera.position.x), Math.abs(c.z - camera.position.z)), close = d < 150;
      if (close && !c.near && budget > 0) { budget--; c.near = this.patch(c.x - CHUNK / 2, c.z - CHUNK / 2, 1); this.group.add(c.near); }
      if (c.near && d > 330) { c.near.removeFromParent(); c.near.geometry.dispose(); c.near = undefined; }
      if (c.near) c.near.visible = close || d < 170;
      c.far.visible = !c.near?.visible && d < 640;
    }
    // Ngoài 600 m sương đã che kín.
    for (const m of this.duong.children as T.Mesh[]) { const b = m.geometry.boundingSphere!; m.visible = b.center.distanceTo(camera.position) - b.radius < 600; }
    for (const k of this.kinds) k.update(camera.position, this.frustum, this.reach, this.ball);
    this.pho.update(camera.position, this.frustum, this.reach, this.ball);
    for (const s of this.spin) s.mesh.rotation[s.axis] += s.speed * dt;
    this.flag.rotation.y = Math.sin(time * 1.3) * 0.12;
    this.flag.scale.z = 1 + Math.sin(time * 5) * 0.5;
    this.cabins.forEach((c, k) => {
      const t = (time * 0.011 + k / this.cabins.length) % 1, back = t > 0.5, s = Math.min(1, Math.max(0, back ? 2 - t * 2 : t * 2)), p = this.cable.getPointAt(s), q = this.cable.getTangentAt(s), l = Math.hypot(q.x, q.z), side = back ? 1.9 : -1.9;
      c.position.set(p.x - (q.z / l) * side * -1, p.y, p.z - (q.x / l) * side);
      c.rotation.set(Math.sin(time * 1.1 + k) * 0.04, Math.atan2(q.x, q.z), Math.sin(time * 0.9 + k * 2) * 0.05);
    });
    this.spun = time; this.falls.uTime.value = time;
    this.beam.visible = dark > 0.5;
    this.beam.rotation.y = time * 0.7;
    this.tufts.some((t) => t.update(at, this.reach)); // mỗi khung chỉ một loại cỏ được trồng tiếp
    this.lo.update(at, light);
    this.shine(camera.position);
  }
}

/** Nhiều bản của một mô hình trong một lần vẽ; chỗ đứng đặt bằng `setMatrixAt`. */
export function soMesh(name: string, n: number, tint: (i: number) => string = () => '#ffffff') {
  const base = markedGeometry(name), g = new T.BufferGeometry(), t = new Float32Array(n * 3), c = new T.Color();
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
  g.setIndex(base.index);
  for (let i = 0; i < n; i++) c.set(tint(i)).toArray(t, i * 3);
  g.setAttribute('iTint', new T.InstancedBufferAttribute(t, 3));
  const m = new T.InstancedMesh(g, TOWN, n);
  m.frustumCulled = false; m.receiveShadow = true;
  return m;
}
export function soloMesh(name: string, tint = '#ffffff') {
  if (laHang(name)) return monLe(name);
  const base = markedGeometry(name), g = new T.BufferGeometry(), n = base.getAttribute('position').count, c = new T.Color(tint), t = new Float32Array(n * 3);
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
  g.setIndex(base.index);
  for (let i = 0; i < n; i++) { t[i * 3] = c.r; t[i * 3 + 1] = c.g; t[i * 3 + 2] = c.b; }
  g.setAttribute('iTint', new T.BufferAttribute(t, 3));
  const m = new T.Mesh(g, TOWN);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Chỗ không mọc cỏ: cát, tuyết, tro núi lửa. */
const bare = (x: number, z: number, y: number) => { const r = regionAt(x, z)?.id; return r === 'doi-cat' || (r === 'pho-bien' && x < -872) || (r === 'dinh-tuyet' && y > 10) || (r === 'dao-lua' && ruongToi(x, z)); };
/** Cỏ và lúa mọc quanh người chơi, đi tới đâu trồng tới đó. */
class Tufts {
  readonly mesh: T.InstancedMesh;
  private x = 1e9;
  private z = 1e9;
  private old = 1;
  /** Hàng đang trồng dở, số bụi đã trồng và bản nháp; trồng xong cả lượt mới chép sang bản đang vẽ. */
  private hang = Infinity;
  private n = 0;
  private nhap: Float32Array;
  constructor(name: string, private gap: number, private radius: number, private what: 'co' | 'lua') {
    const n = Math.ceil((Math.PI * radius * radius) / gap / gap) + 40, base = markedGeometry(name);
    this.mesh = new T.InstancedMesh(base, GRASS, n);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.nhap = new Float32Array(n * 16);
  }
  /** Trồng lại cả lượt tốn tới vài chục mili giây lúc máy bận, nên chia ra: mỗi khung chừng một mili giây, cỏ cũ vẫn đứng yên cho tới lúc xong. Trả về `true` khi còn dở. */
  update(at: T.Vector3, reach: number): boolean {
    const xa = Math.hypot(at.x - this.x, at.z - this.z);
    if (this.hang === Infinity) {
      if (xa < 5 && reach === this.old) return false;
      this.x = at.x; this.z = at.z; this.old = reach; this.n = 0; this.hang = this.dau();
    } else if (xa > this.radius) { this.x = at.x; this.z = at.z; this.old = reach; this.n = 0; this.hang = this.dau(); }
    const cuoi = (this.z + this.radius) / this.o(), het = xa > this.radius ? Infinity : performance.now() + 1;
    do this.trong(this.hang++); while (this.hang <= cuoi && performance.now() < het);
    if (this.hang <= cuoi) return true;
    const e = this.mesh.instanceMatrix; this.hang = Infinity; this.mesh.count = this.n;
    (e.array as Float32Array).set(this.nhap.subarray(0, this.n * 16)); e.clearUpdateRanges(); e.addUpdateRange(0, this.n * 16); e.needsUpdate = true; return false;
  }
  /** Cạnh một ô trồng, thưa ra khi giảm tầm nhìn. */
  private o() { return this.gap / Math.sqrt(Math.max(0.3, this.old)); }
  private dau() { return Math.floor((this.z - this.radius) / this.o()); }
  /** Trồng một hàng ô theo chiều x. */
  private trong(j: number) {
    const at = { x: this.x, z: this.z }, g = this.o(), r = this.radius, e = this.nhap, max = this.mesh.instanceMatrix.count;
    let n = this.n;
    for (let i = Math.floor((at.x - r) / g); i <= (at.x + r) / g; i++) {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, a = s - Math.floor(s), s2 = Math.sin(i * 269.5 + j * 183.3) * 43758.5453, b = s2 - Math.floor(s2), x = (i + a) * g, z = (j + b) * g;
      const d = Math.hypot(x - at.x, z - at.z);
      if (n >= max || d > r || inVillage(x, z)) continue;
      if (this.what === 'co' && d > 16 && (a * 7.31) % 1 < (d - 16) / 26) continue; // càng xa càng thưa, mắt không nhận ra
      const y = bigHeight(x, z), crop = paddy(x, z);
      const lat = platformAt(x, z); if (lat !== null && lat > y - 0.2 && lat < y + 1.4) continue; // sân lát, thềm nhà: cỏ không đâm qua
      if (Math.hypot(x - HX.vat.x, z - HX.vat.z) < 4.7) continue;
      if (BAI_DAP.some((b) => Math.abs(x - b.x) < 9 && Math.hypot(x - b.x, z - b.z) < 9)) continue;
      if (z > 770 && x < -300 && x > -400 && ((Math.abs(z - DT.pk.z) < 9.4 && Math.min(Math.abs(x - DT.pk.x), Math.abs(x - DT.pk2.x)) < 5.4) || (Math.abs(x - DT.vt.x) < 5 && Math.abs(z - DT.vt.z) < 7.4))) continue;
      if (Math.abs(x - DT.br.x) < 8.2 && Math.abs(z - DT.br.z) < 7.2) continue;
      if (x < -700 && z < -600 && (Math.max(Math.abs(x - KL.ho.x), Math.abs(z - KL.ho.z)) < 4.4 || Math.hypot(x - KL.xuong.x, z - KL.xuong.z) < 3)) continue;
      if (x < -770 && [BOWLING, QUAN_GAME].some((h) => Math.abs(x - h.x) < h.d / 2 + 0.3 && Math.abs(z - h.z) < h.w / 2 + 0.3)) continue;
      if (Math.hypot(x - BAI.x, z - BAI.z) < 6 || Math.hypot(x - CHUONG.x, z - CHUONG.z) < CHUONG.r + 1) continue;
      if (this.what === 'lua' ? crop < 1 : crop >= 0 || y < 0.75 || bare(x, z, y) || roadGap(x, z) < 0.6 || paved(x, z) || (Math.abs(x - SAN_XE.x) < SAN_XE.dai + 1 && Math.abs(z - SAN_XE.z) < SAN_XE.rong + 1) || (x > RUNWAY.x0 - 8 && x < RUNWAY.x1 + 8 && ((z > -280 && z < -230) || (z > -400 && z < -380))) || (x > 497 && x < 663 && z > -183 && z < -161) || (x > 355 && x < 500 && z < -290 && z > -356 && LO.some((_, n) => matCo(n, x, z) !== 'ram')) || LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.r) || noise(x * 0.09, z * 0.09) < 0.25) continue;
      const k = this.what === 'lua' ? 0.8 + crop * 0.22 + a * 0.3 : 0.7 + b * 0.8, t = a * 6.283, c = Math.cos(t) * k, q = Math.sin(t) * k;
      e.set([c, 0, -q, 0, 0, k, 0, 0, q, 0, c, 0, x, y - 0.03, z, 1], n * 16);
      n++;
    }
    this.n = n;
  }
}
