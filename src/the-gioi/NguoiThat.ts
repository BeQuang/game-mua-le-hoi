import * as T from 'three';
import { GLTFLoader, type GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import { dichXong } from '../core/LamNong';
import { SO_NGUOI, choNguoi, tepNguoi } from '../shared/ban-be';

/** Kho mô hình trên mạng; máy chủ chơi chung thì tự chuyển tiếp ở đường `nguoi-that/`. */
const KHO = (import.meta.env.VITE_KHO_NGUOI as string | undefined) ?? 'https://pub-d199a8e463fb4e8d94cffe11ce76c03b.r2.dev/game-nguoi-that/v1/';
const kep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Lên card rồi thì bỏ bản trong bộ nhớ máy: 29 người là gần nửa GB. Để riêng ở ngoài, viết trong hàm đọc tệp thì nó giữ luôn cả tệp. */
const boBanMay = (t: T.CompressedTexture) => { t.onUpdate = () => { for (const q of t.mipmaps!) q.data = new Uint8Array(0); t.onUpdate = null; }; };

/** Ảnh trong tệp đã nén sẵn kiểu DXT, card dùng thẳng không phải giải nén. */
const docDXT = (nghieng: number) => (p: GLTFParser) => {
  const j = p.json as { images: { bufferView: number }[]; textures: { source: number }[] }, kho = new Map<number, Promise<T.Texture>>();
  const doc = async (i: number) => {
    const d = (await p.getDependency('bufferView', j.images[i].bufferView)) as ArrayBuffer, v = new DataView(d), n = v.getUint32(28, true), nam = v.getUint8(87) === 53, k = nam ? 16 : 8, m: { data: Uint8Array<ArrayBuffer>; width: number; height: number }[] = [];
    let h = v.getUint32(12, true), w = v.getUint32(16, true); const W = w, H = h;
    for (let l = 0, o = 128; l < n; l++) { const s = Math.ceil(w / 4) * Math.ceil(h / 4) * k; m.push({ data: new Uint8Array(d, o, s), width: w, height: h }); o += s; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
    const t = new T.CompressedTexture(m, W, H, nam ? T.RGBA_S3TC_DXT5_Format : T.RGB_S3TC_DXT1_Format);
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = nghieng; t.needsUpdate = true;
    boBanMay(t); return t as T.Texture;
  };
  return { name: 'BLENDERAI_dds', loadTexture: (i: number) => { const s = j.textures[i].source; if (!kho.has(s)) kho.set(s, doc(s)); return kho.get(s)!.then((t) => { p.associations.set(t, { textures: i } as never); return t; }); } };
};

const BAO = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.3);
const A = new T.Vector3(), B = new T.Vector3(), Q = new T.Quaternion();
type Dang = 'dung' | 'di' | 'vay';
/** Tắt vẽ nhưng vẫn đổ bóng. */
const CHI_BONG = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Bóng của lọn tóc theo từng sợi, không in thành ô vuông. */
const BONG_TOC = new T.MeshDepthMaterial(); BONG_TOC.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < 0.55) discard;'); };

/** Có người xuất ra vật liệu thường, có người ra loại đầy đủ. Đưa hết về loại đầy đủ (nhìn y hệt) để mọi người dùng chung chương trình vẽ,
 *  khỏi phải dịch thêm giữa lúc đang dạo. */
function chungLoai(m: T.MeshStandardMaterial): T.MeshStandardMaterial {
  if (m.type !== 'MeshStandardMaterial') return m;
  const v = (m.userData.day ??= new T.MeshPhysicalMaterial()) as T.MeshPhysicalMaterial; if (v.userData.sanSang) return v;
  const { day, ...con } = m.userData; m.userData = con; T.MeshStandardMaterial.prototype.copy.call(v, m); v.defines = { STANDARD: '', PHYSICAL: '' }; m.userData = { day }; v.userData.sanSang = true;
  return v;
}

/** Một người thật: thân đủ nét cho lúc đứng gần, thân gọn cho lúc đứng xa, đi lại, vẫy tay, chớp mắt, liếc, mỉm cười, nói. */
export class NguoiThat {
  readonly o = new T.Group();
  readonly dinh: number;
  private tron: T.AnimationMixer;
  private dt: Partial<Record<Dang, T.AnimationAction>> = {};
  private dang: Dang | '' = '';
  private ky: T.Mesh[] = [];
  private gon?: T.Mesh;
  private gonGoc?: T.Material;
  private mat: Record<'nham' | 'liec' | 'noi' | 'cuoi', [number[], number][]> = { nham: [], liec: [], noi: [], cuoi: [] };
  private dau?: T.Object3D;
  private sang: T.MeshStandardMaterial[] = [];
  private toi = -1;
  private don = 0; private t: number; private chop = 1 + Math.random() * 3; private liec = 0; private mieng = 0; private cuoi = 0; private gan = 0; private nhip = 7 + Math.random() * 7;
  /** Vị trí hiện tại, góc trên vòng dạo. */
  goc: number; huong: number; v = 0; vayLuc = 0;
  /** Mấy khung đầu vẽ đủ nét dù đứng xa, mỗi khung một phần, để hình nằm sẵn trên card trước khi khách lại gần mà không dồn vào một khung. */
  moi = 0;
  constructor(readonly i: number, readonly goi: T.Group, clips: T.AnimationClip[]) {
    const c = choNguoi(i); this.goc = c.goc; this.huong = c.huong; this.t = i * 3.7; this.o.add(goi);
    let khung: T.Skeleton | undefined, dinh = 0;
    goi.traverse((h) => {
      if (h.name === 'head') this.dau = h;
      if (!(h instanceof T.Mesh)) return;
      h.material = chungLoai(h.material as T.MeshStandardMaterial);
      const m = h.material as T.MeshStandardMaterial, ten = m.name.split('.')[0]; dinh += h.geometry.getAttribute('position').count;
      h.frustumCulled = false; h.receiveShadow = true;
      // Cho sẵn khối bao: để three.js tự tính theo xương thì mỗi người mất cả chục ms lúc mới tới.
      if (h instanceof T.SkinnedMesh) { h.boundingSphere = BAO.clone(); if (khung && khung.bones.length === h.skeleton.bones.length && khung.bones.every((b, k) => b === h.skeleton.bones[k])) h.skeleton = khung; else khung ??= h.skeleton; }
      if (ten === 'Xa') { this.gon = h; this.gonGoc = m; h.castShadow = true; } else { this.ky.push(h); h.castShadow = false; }
      if (!m.userData.xong) {
        m.userData.xong = true; m.color.multiplyScalar(0.8); m.metalness = Math.min(m.metalness, 0.35);
        if (ten === 'Soi') { m.roughness = 0.6; m.normalScale?.setScalar(0.35); }
        if (ten === 'Toc' && m.map) { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; }
        else if (m.map && !m.emissiveMap) { m.emissiveMap = m.map; m.emissive.set('#000000'); this.sang.push(m); }
        if (m.alphaTest) m.alphaToCoverage = true;
      }
      if (ten === 'Soi') h.customDepthMaterial = BONG_TOC;
      for (const k of ['nham', 'liec', 'noi', 'cuoi'] as const) { const s = h.morphTargetDictionary?.[k]; if (s !== undefined && h.morphTargetInfluences) this.mat[k].push([h.morphTargetInfluences, s]); }
    });
    if (!this.gon) for (const h of this.ky) h.castShadow = true;
    this.dinh = dinh; this.tron = new T.AnimationMixer(goi);
    for (const [k, ten] of [['dung', 'Dung tho'], ['di', 'Di bo'], ['vay', 'Vay tay']] as const) { const q = clips.find((x) => x.name === ten); if (q) this.dt[k] = this.tron.clipAction(q); }
    this.moi = this.ky.length + 1; this.doi('dung'); this.tron.update(i * 0.37); this.net(false, false);
  }
  private doi(k: Dang) { const a = this.dt[k]; if (!a || this.dang === k) return; if (this.dang) this.dt[this.dang]?.fadeOut(0.25); this.dang = k; a.reset().fadeIn(0.25).play(); }
  /** `ro` là vẽ đủ nét; `bong` là có đổ bóng. Đủ nét thì bóng vẫn lấy từ thân gọn cho nhẹ. */
  net(ro: boolean, bong: boolean) {
    if (!this.gon) return; this.ky.forEach((h, k) => { h.visible = ro && (this.moi <= 0 || k === this.moi - 1); });
    this.gon.material = ro ? CHI_BONG : this.gonGoc!; this.gon.visible = !ro || bong; this.gon.castShadow = bong;
  }
  /** Đêm xuống thì hắt thêm chút ánh đèn phố lên người, khỏi đen thui. */
  dem(k: number) { if (Math.abs(k - this.toi) < 0.02) return; this.toi = k; for (const m of this.sang) m.emissive.setRGB(0.2 * k, 0.155 * k, 0.11 * k); }
  chay(dt: number, xa: number, ro: boolean, nhin: T.Vector3) {
    this.vayLuc -= dt; this.doi(this.v > 0.15 ? 'di' : this.vayLuc > 0 ? 'vay' : 'dung'); if (this.dt.di) this.dt.di.timeScale = kep(this.v / 1.35, 0.6, 2);
    // Người ở xa cử động thưa hơn, mắt không nhận ra.
    this.don += dt; if (this.don < (xa > 26 ? 0.1 : xa > 12 ? 0.045 : 0)) return;
    const d = this.don; this.don = 0; this.tron.update(d); if (ro) this.net_mat(d, xa < 4.5 ? nhin : null);
  }
  private net_mat(dt: number, nhin: T.Vector3 | null) {
    this.t += dt; const t = this.t, dat = (k: keyof NguoiThat['mat'], v: number) => { for (const [a, s] of this.mat[k]) a[s] = v; };
    this.chop -= dt; if (this.chop < -0.17) this.chop = 1.8 + Math.random() * 3.6;
    dat('nham', this.chop < 0 ? Math.sin(Math.min(1, -this.chop / 0.17) * Math.PI) ** 0.7 : 0);
    let l = Math.sin(t * 0.37) * Math.sin(t * 0.91) > 0.45 ? 0.55 : 0;
    if (nhin && this.dau) { const e = this.dau.matrixWorld.elements; B.copy(nhin).sub(A.setFromMatrixPosition(this.dau.matrixWorld)); const g = Math.atan2(B.x, B.z) - Math.atan2(e[8], e[10]), q = Math.atan2(Math.sin(g), Math.cos(g)); if (Math.abs(q) < 1.2) l = kep(q / 0.16, -1, 1); }
    dat('liec', this.liec += (l - this.liec) * Math.min(1, dt * 14));
    this.gan = nhin || this.vayLuc > 0 ? this.gan + dt : 0; const noi = this.gan > 0.8 && (this.gan - 0.8) % this.nhip < 2.2;
    dat('noi', this.mieng += ((noi ? kep(0.24 + 0.2 * Math.sin(t * 17.3) + 0.15 * Math.sin(t * 10.7 + 1) + 0.12 * Math.sin(t * 5.1), 0, 0.6) : 0) - this.mieng) * Math.min(1, dt * 22));
    dat('cuoi', this.cuoi += ((this.gan ? (noi ? 0.45 : 0.85) : 0.08) - this.cuoi) * Math.min(1, dt * 4));
  }
  /** Quay dần về hướng `a`. */
  quay(a: number, dt: number) { const d = Math.atan2(Math.sin(a - this.huong), Math.cos(a - this.huong)); this.huong += d * Math.min(1, dt * 5); this.o.quaternion.setFromAxisAngle(A.set(0, 1, 0), this.huong); void Q; }
  bo() {
    this.o.removeFromParent(); this.tron.stopAllAction(); const vl = new Set<T.Material>(); if (this.gon) this.gon.material = this.gonGoc!;
    this.goi.traverse((h) => { if (h instanceof T.Mesh) { h.geometry.dispose(); vl.add(h.material as T.Material); if (h instanceof T.SkinnedMesh) h.skeleton.dispose(); } });
    for (const m of vl) { for (const t of Object.values(m)) if (t instanceof T.Texture) t.dispose(); m.dispose(); }
  }
}

/** Tải lần lượt từng người khi có khách trên đảo, bỏ khỏi bộ nhớ khi khách về đã lâu. */
export class KhoNguoi {
  readonly co = new Map<number, NguoiThat>();
  loi = '';
  private tai: GLTFLoader | null = null;
  private dang = false;
  private luot = 0;
  /** Mỗi người lỡ tải hụt mấy lần, và lúc nào được thử tiếp. */
  private hut = new Map<number, number>();
  private cho = 0;
  constructor(private ve: () => { renderer: T.WebGLRenderer; scene: T.Scene; camera: T.Camera }) {}
  /** Số người đã tới. */
  get so() { return this.co.size; }
  private async lay(tep: string) {
    try { return await this.tai!.loadAsync(KHO + tep); } catch (e) { if (KHO.startsWith('nguoi-that/')) throw e; return this.tai!.loadAsync(`nguoi-that/${tep}`); }
  }
  /** Gọi đều đặn: mỗi lúc chỉ tải một người, ai được cần trước thì tới trước. */
  goi(can: number[], them: (n: NguoiThat) => void) {
    const i = can.filter((k) => !this.co.has(k)).sort((a, b) => (this.hut.get(a) ?? 0) - (this.hut.get(b) ?? 0))[0]; if (this.dang || this.loi || i === undefined || performance.now() < this.cho) return;
    const { renderer, scene, camera } = this.ve();
    if (!this.tai) {
      if (!renderer.extensions.has('WEBGL_compressed_texture_s3tc')) { this.loi = 'Card đồ hoạ này không đọc được ảnh của nhân vật thật.'; return; }
      this.tai = new GLTFLoader(); renderer.domElement.addEventListener('webglcontextrestored', () => this.don()); this.tai.register(docDXT(Math.min(4, renderer.capabilities.getMaxAnisotropy())));
    }
    this.dang = true; const luot = this.luot;
    void this.lay(tepNguoi(i)).then(async (g) => {
      const n = new NguoiThat(i, g.scene as T.Group, g.animations), anh = new Set<T.Texture>();
      if (luot !== this.luot) return n.bo();
      // Đưa ảnh lên card mỗi khung một tấm và dịch chương trình vẽ ở luồng phụ, để người mới tới không làm khựng.
      g.scene.traverse((h) => { if (h instanceof T.Mesh) for (const t of Object.values(h.material as T.Material)) if (t instanceof T.Texture) anh.add(t); });
      for (const t of anh) { renderer.initTexture(t); await new Promise((r) => setTimeout(r, 20)); }
      for (const ro of [true, false]) { n.net(ro, true); await dichXong(renderer, n.o, camera, scene); }
      if (luot !== this.luot) return n.bo();
      this.co.set(i, n); them(n);
    }).catch((e) => { console.warn('Không tải được nhân vật', e); const h = (this.hut.get(i) ?? 0) + 1; this.hut.set(i, h); this.cho = performance.now() + 1500 * h; if (h > 2) this.loi = 'Chưa tải được đủ nhân vật, kiểm tra mạng rồi vào lại nha.'; }).finally(() => { this.dang = false; });
  }
  /** Khách vừa vào lại: quên các lần hụt trước, thử tiếp. */
  lai() { this.loi = ''; this.hut.clear(); this.cho = 0; }
  don() { this.luot++; this.loi = ''; this.hut.clear(); for (const n of this.co.values()) n.bo(); this.co.clear(); }
}
export { SO_NGUOI };
