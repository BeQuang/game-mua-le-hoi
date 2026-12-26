import * as T from 'three';
import { BONES, mergeParts, model, type Tints } from '../core/models';

export interface Look {
  top: string;
  bottom: string;
  hat?: 'non' | 'khan' | 'man' | 'mo-qua' | 'pieu' | 'bao-hiem' | 'canh-chuon' | 'luoi-trai' | 'phot' | 'len' | 'tai-tho' | 'vuong-mien' | 'hoa' | 'tai-nghe' | 'dau-bep' | 'an-ten';
  hatColor?: string;
  beard?: boolean;
  /** Trang phục truyền thống, xem `src/data/trang-phuc-mau.ts`. Bỏ trống là áo sơ mi cộc tay. */
  outfit?: 'tu-than' | 'ngu-than' | 'ao-dai' | 'ba-ba' | 'thai' | 'hoodie' | 'vest';
  /** Màu phụ: yếm, hoa văn, viền. */
  accent?: string;
  sash?: string;
  hair?: 'ngan' | 'dai' | 'bui' | 'be' | 'dung' | 'xoan' | 'duoi-ngua' | 'mohican';
  hairColor?: string;
  /** Gương mặt; bỏ trống thì đoán theo áo và tóc. */
  face?: 'nam' | 'nu' | 'rau';
  glasses?: 'tron' | 'ram' | 'sao';
  /** Đồ đeo sau lưng. */
  back?: 'ba-lo' | 'dan' | 'ao-choang' | 'canh-buom';
  backColor?: string;
  scarf?: 'ran';
  /** Cầm nón quai thao ở tay trái. */
  quaiThao?: boolean;
  /** Mặc quần đùi. */
  shorts?: boolean;
  skin?: string;
}

/** Áo quần gồm những mảnh nào trong file Blender. */
const WEAR: Record<NonNullable<Look['outfit']> | 'thuong', string[]> = {
  thuong: ['ao-thun', 'tay-cut', 'quan-gon'],
  'tu-than': ['ao-tu-than', 'tay-dai', 'vay-dai', 'ta-tu-truoc', 'ta-tu-sau', 'phu-dai-lung'],
  'ngu-than': ['ao-ngu-than', 'tay-rong', 'quan-rong', 'ta-ngu-truoc', 'ta-ngu-sau'],
  'ao-dai': ['ao-dai', 'tay-dai', 'quan-rong', 'ta-dai-truoc', 'ta-dai-sau'],
  'ba-ba': ['ao-ba-ba', 'tay-rong', 'quan-rong'],
  thai: ['ao-thai', 'tay-dai', 'vay-thai'],
  hoodie: ['ao-hoodie', 'tay-dai', 'quan-gon'],
  vest: ['ao-vest', 'tay-dai', 'quan-gon'],
};
const HAT: Record<NonNullable<Look['hat']>, [string, string]> = {
  non: ['mu-non', '#ffffff'], khan: ['mu-khan-dong', '#1b1b2f'], man: ['mu-man', '#d9a520'], 'mo-qua': ['mu-mo-qua', '#2a2028'],
  pieu: ['mu-pieu', '#1f2540'], 'bao-hiem': ['mu-bao-hiem', '#d92b3a'], 'canh-chuon': ['mu-canh-chuon', '#ffffff'],
  'luoi-trai': ['mu-luoi-trai', '#d92b3a'], phot: ['mu-phot', '#8a5a34'], len: ['mu-len', '#2f7fd6'], 'tai-tho': ['mu-tai-tho', '#ffffff'], 'vuong-mien': ['mu-vuong-mien', '#ffffff'], hoa: ['mu-hoa', '#ffffff'], 'tai-nghe': ['mu-tai-nghe', '#d92b3a'], 'dau-bep': ['mu-dau-bep', '#ffffff'], 'an-ten': ['mu-an-ten', '#ffffff'],
};
const SKIN = ['#ffd3ae', '#fbc79e', '#ffdcbc', '#f3bb90'];

function partsOf(look: Look): string[] {
  const list = ['dau', ...WEAR[look.outfit ?? 'thuong']].map((p) => ((p === 'quan-gon' || p === 'quan-rong') && look.shorts ? 'quan-dui' : p));
  const beard = look.beard || look.face === 'rau', lady = look.face ? look.face === 'nu' : !look.beard && (look.outfit === 'tu-than' || look.outfit === 'thai' || look.outfit === 'ao-dai' || ['dai', 'bui', 'be'].includes(look.hair ?? ''));
  list.push(beard ? 'mat-gia' : lady ? 'mat-nu' : 'mat-nam');
  const wrapped = look.hat === 'mo-qua' || look.hat === 'pieu' || (['luoi-trai', 'len', 'phot', 'dau-bep'].includes(look.hat ?? '') && !['dai', 'bui', 'be', 'duoi-ngua'].includes(look.hair ?? ''));
  // Tóc phồng mà đội mũ thì xẹp xuống, khỏi lòi qua mũ.
  const tall = look.hair === 'dung' || look.hair === 'xoan' || look.hair === 'mohican', open = !look.hat || look.hat === 'tai-nghe' || look.hat === 'tai-tho' || look.hat === 'an-ten';
  if (tall && open) list.push(`toc-${look.hair}`);
  else list.push(wrapped ? 'toc-mai' : look.hair === 'duoi-ngua' ? 'toc-duoi-ngua' : look.hair === 'dai' ? 'toc-dai' : look.hair === 'bui' ? 'toc-bui' : look.hair === 'be' ? 'toc-be' : lady ? 'toc-mai' : 'toc-nam');
  if (beard) list.push('rau');
  if (look.glasses) list.push(`phu-kinh-${look.glasses}`);
  if (look.back) list.push(look.back === 'dan' ? 'phu-dan' : `phu-${look.back}`);
  if (look.hat) list.push(HAT[look.hat][0]);
  if (look.hat === 'non') list.push('phu-quai-non');
  if (look.scarf) list.push('phu-khan-ran');
  if (look.quaiThao) list.push('phu-quai-thao');
  return list;
}

/** Người mặc giống nhau thì dùng chung một hình. */
const shapes = new Map<string, T.BufferGeometry>();
function shapeOf(look: Look) {
  const key = JSON.stringify(look);
  let g = shapes.get(key);
  if (!g) {
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const tints: Tints = {
      da: look.skin ?? SKIN[h % SKIN.length], lung: look.backColor ?? '#d92b3a', toc: look.hairColor ?? (look.beard ? '#efe9df' : ['#2b1d1a', '#211618', '#3a251c'][h % 3]),
      ao: look.top, quan: look.bottom, phu: look.accent ?? '#f4ead2', dai: look.sash ?? look.accent ?? '#ffffff', mu: look.hatColor ?? (look.hat ? HAT[look.hat][1] : '#ffffff'),
    };
    g = mergeParts(partsOf(look).flatMap((name) => model(name).map((part) => ({ part, tint: tints[part.slot] }))), true);
    shapes.set(key, g);
  }
  return g;
}

/** Bản nhẹ cho người đứng xa: gộp các đỉnh nằm chung một ô nhỏ, cùng khớp, cùng màu; dùng lại nguyên bộ đỉnh, chỉ thay danh sách mặt. */
/** Mỗi khung hình chỉ dựng một bản nhẹ, kẻo tới vùng mới gặp cả chục người lạ là khựng; ai chưa tới lượt thì tạm dùng bản đang có. */
let conLuot = 1;
const xa = [new Map<T.BufferGeometry, T.BufferGeometry>(), new Map<T.BufferGeometry, T.BufferGeometry>()];
function banNhe(g: T.BufferGeometry, muc: 0 | 1) {
  // Đầu, mặt, tóc nhỏ mà ai cũng nhìn vào nên gộp ô nhỏ hơn hẳn thân mình.
  const dau = new Set(BONES.flatMap((b, i) => (['dau', 'mat', 'toc'].includes(b.name) ? [i] : []))), m = muc ? 3 : 4; let r = xa[muc].get(g); if (r) return r;
  if (conLuot-- <= 0) return xa[1 - muc].get(g) ?? g;
  const p = g.getAttribute('position'), c = g.getAttribute('color'), k = g.getAttribute('skinIndex'), cho = new Map<number, number>(), doi = new Uint32Array(p.count), mat: number[] = [];
  for (let i = 0; i < p.count; i++) { const o = dau.has(k.getX(i)) ? (muc ? 0.04 : 0.018) : muc ? 0.055 : 0.026;
    // Dồn ô, khớp và màu vào một con số: nhanh hơn ghép chuỗi nhiều lần.
    let key = k.getX(i); for (const v of [p.getX(i), p.getY(i), p.getZ(i)]) key = key * 512 + Math.round(v / o) + 256; for (const v of [c.getX(i), c.getY(i), c.getZ(i)]) key = key * 8 + Math.min(7, Math.round(v * m));
    const cu = cho.get(key); if (cu === undefined) cho.set(key, i); doi[i] = cu ?? i; }
  const n = g.index?.count ?? p.count, dinh = (i: number) => doi[g.index ? g.index.getX(i) : i];
  for (let i = 0; i < n; i += 3) { const a = dinh(i), b = dinh(i + 1), d = dinh(i + 2); if (a !== b && b !== d && a !== d) mat.push(a, b, d); }
  r = new T.BufferGeometry(); for (const [ten, q] of Object.entries(g.attributes)) r.setAttribute(ten, q); r.setIndex(mat); r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; xa[muc].set(g, r); return r;
}

/** Vải và da: thêm viền sáng nhẹ để nhân vật nổi khỏi nền. */
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
material.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
    float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0) * max(0.0, normal.y * 0.5 + 0.5);
    outgoingLight += rim * 0.35 * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + 0.02);
    #include <opaque_fragment>`);
};

type Joint = 'goc' | 'hong' | 'lung' | 'nguc' | 'dau' | 'mat' | 'toc' | 'ta_truoc' | 'ta_truoc2' | 'ta_sau' | 'ta_sau2'
  | `${'vai' | 'khuyu' | 'tay' | 'dui' | 'goi' | 'chan'}_${0 | 1}`;

/** Dài đùi và cẳng chân trong bộ xương, tính bằng mét. */
const DUI = 0.37, CANG = 0.35;
/** Thêm cảm giác cho dáng đi; bỏ trống là đi thẳng trên đất bằng. */
export interface Buoc {
  /** Khuỵu gối, 0 tới 1, lúc vừa tiếp đất. */ nen?: number;
  /** Đang tăng tốc (dương) hay hãm lại (âm), -1 tới 1. */ lao?: number;
  /** Độ dốc phía trước, dương là đang leo lên. */ doc?: number;
  /** Đi lệch hướng nhìn bao nhiêu radian (lúc vừa ngắm vừa né sang bên). */ huong?: number;
}

/** Nhân vật dựng bằng Blender, có xương để cử động. Mặt nhìn về +z; số 0 là tay chân bên -x, số 1 là bên +x. */
export class Person extends T.Group {
  /** Đồng hồ chung cho hơi thở, chớp mắt và chuyển động mềm; vòng lặp chính gọi `Person.tick`. */
  private static time = 0;
  static tick(dt: number) { Person.time += dt; conLuot = 1; }
  /** Chỗ máy quay: người ở xa thì thôi vẽ, hơi xa thì thôi đổ bóng, vì mỗi người có hơn mười nghìn tam giác. */
  static readonly eye = new T.Vector3();
  static reach = 75;

  /** Xa hơn chừng này mét thì vẽ bản nhẹ. */
  static gan = 13;
  private mesh: T.SkinnedMesh; private ro: T.BufferGeometry;
  private bone = {} as Record<Joint, T.Bone>;
  private goal: Partial<Record<Joint, [number, number, number, number]>> = {};
  private drop = new T.Vector3();
  private eased = -1;
  private seed = Math.random() * 20;
  private robe: boolean;

  constructor(look: Look) {
    super();
    this.ro = shapeOf(look); this.mesh = new T.SkinnedMesh(this.ro, material);
    const bones = BONES.map((s) => {
      const b = new T.Bone(), up = s.parent < 0 ? [0, 0, 0] : BONES[s.parent].at;
      b.position.set(s.at[0] - up[0], s.at[1] - up[1], s.at[2] - up[2]);
      this.bone[s.name as Joint] = b;
      return b;
    });
    BONES.forEach((s, i) => { if (s.parent >= 0) bones[s.parent].add(bones[i]); });
    this.mesh.add(...bones.filter((_, i) => BONES[i].parent < 0));
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new T.Skeleton(bones));
    // Khung bao cố định, khỏi phải tính lại theo từng tư thế.
    this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1.1, 0), 1.7);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.robe = look.outfit === 'tu-than' || look.outfit === 'thai';
    this.add(this.mesh);
    this.pose(0, 0);
  }

  /** Đeo thêm món đồ vào một khớp; toạ độ tính từ gốc chân nhân vật lúc đứng thẳng. */
  deo(o: T.Object3D, khop: 'dau' | 'hong', x: number, y: number, z: number) { const a = BONES.find((b) => b.name === khop)!.at; o.position.set(x - a[0], y - a[1], z - a[2]); this.bone[khop].add(o); }

  /** Cầm một món trong bàn tay phải; món đó có gốc ở chỗ nắm và chĩa lên theo trục y. */
  cam(o: T.Object3D) { o.position.set(0.02, -0.06, 0.03); o.rotation.set(1.75, 0, 0); this.bone.tay_1.add(o); }

  /** Ghi góc đích cho khớp; lúc vẽ mới xoay mềm dần tới đó, nên gọi nhiều tư thế trong một khung hình thì lần cuối thắng. */
  private turn(j: Joint, x = 0, y = 0, z = 0, quick = 14) {
    const g = (this.goal[j] ??= [0, 0, 0, 0]);
    g[0] = x; g[1] = y; g[2] = z; g[3] = quick;
  }
  private shift(y: number, z = 0, x = 0) { this.drop.set(x, y, z); }
  private ease() {
    const dt = this.eased < 0 ? 9 : Person.time - this.eased;
    if (dt <= 0) return;
    this.eased = Person.time;
    for (const j in this.goal) {
      const g = this.goal[j as Joint]!, r = this.bone[j as Joint].rotation, k = 1 - Math.exp(-g[3] * dt);
      r.set(r.x + (g[0] - r.x) * k, r.y + (g[1] - r.y) * k, r.z + (g[2] - r.z) * k);
    }
    this.bone.goc.position.lerp(this.drop, 1 - Math.exp(-16 * dt));
  }
  override updateMatrixWorld(force?: boolean) {
    const e = this.matrixWorld.elements, d = Math.hypot(e[12] - Person.eye.x, e[13] - Person.eye.y, e[14] - Person.eye.z);
    this.mesh.visible = d < Person.reach;
    this.mesh.castShadow = d < 26; if (this.mesh.visible) this.mesh.geometry = d < Person.gan ? this.ro : banNhe(this.ro, d < Person.gan * 2.5 ? 0 : 1);
    if (this.visible && this.mesh.visible) this.ease();
    super.updateMatrixWorld(force);
  }

  /** Hơi thở, chớp mắt, tóc và đầu lắc nhẹ: luôn chạy, kể cả khi đứng yên. */
  private alive(sway = 1, nod = 0, twist = 0) {
    const t = Person.time + this.seed, breath = Math.sin(t * 1.9);
    this.bone.nguc.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.022);
    const look = Math.sin(t * 0.43) * Math.sin(t * 0.19 + 1) * 0.35 * sway;
    this.turn('dau', nod + breath * 0.012, twist + look, Math.sin(t * 0.6) * 0.035 * sway, 7);
    const blink = t % 3.7, lid = blink < 0.13 ? 0.08 + Math.abs(blink - 0.065) * 14 : 1;
    this.bone.mat.scale.y = Math.min(1, lid);
    this.turn('toc', 0.05 + Math.sin(t * 1.3) * 0.03 - nod * 0.6, 0, Math.sin(t * 1.1) * 0.03, 6);
  }

  /** Sải bước ở tốc độ v (m/s, người cỡ chuẩn): bàn chân chạm đất đi lùi bao xa, chiếm mấy phần chu kỳ, và mức chạy từ 0 tới 1. */
  private static sai(v: number) {
    const chay = T.MathUtils.smoothstep(v, 2.2, 4.2), nhanh = T.MathUtils.clamp((v - 4.2) / 3.4, 0, 1.5);
    return { dai: T.MathUtils.lerp(Math.min(0.72, 0.36 + 0.24 * v), 0.84 + nhanh * 0.03, chay), cham: T.MathUtils.lerp(0.62, 0.34, chay) - nhanh * 0.08, chay, nhanh };
  }
  /** Mỗi mét đường thì `phase` tăng bao nhiêu, để chân chạm đất không bị trượt. */
  nhip(v: number) { const k = this.scale.y || 1, s = Person.sai(v / k); return (Math.PI * 2 * s.cham) / (s.dai * k); }

  /** Dáng cũ gọi theo mức 0 tới 1; quy ra tốc độ rồi dùng chung dáng đi mới. */
  pose(phase: number, amount: number, airborne = false) {
    if (airborne) return this.bay(0, phase);
    const a = amount, v = a <= 0 ? 0 : a < 0.62 ? a * 2.6 : a < 0.68 ? 1.6 + (a - 0.62) * 50 : 4.6 + (a - 0.68) * 9.4;
    this.di(phase, v * (this.scale.y || 1));
  }

  /**
   * Đi, chạy: bàn chân bám đúng một chỗ trên đất lúc chạm, rồi mới nhấc lên đưa tới trước; gối và hông tính ngược từ chỗ đặt chân.
   * phase 0 là chân 0 vừa chạm đất, π là chân 1.
   */
  di(phase: number, speed: number, o: Buoc = {}) {
    const v = speed / (this.scale.y || 1), { dai, cham, chay, nhanh } = Person.sai(v), g = T.MathUtils.smoothstep(v, 0, 0.7), TAU = Math.PI * 2, nen = o.nen ?? 0, doc = o.doc ?? 0, lao = o.lao ?? 0, huong = o.huong ?? 0;
    const L = dai * g * (this.robe ? 0.62 : 1), u0 = (((phase / TAU) % 1) + 1) % 1, giua = (u0 - cham / 2) * TAU, truoc = Math.cos(u0 * TAU - 0.35);
    // Đi bộ thì người cao nhất lúc đứng một chân; chạy thì ngược lại, nhún xuống rồi bật lên.
    const nhun = Math.cos(giua * 2) * T.MathUtils.lerp(0.016, -0.042 - nhanh * 0.012, chay) * g, ha = -g * T.MathUtils.lerp(0.035, 0.075, chay) - nen * 0.27 + nhun;
    this.shift(ha, 0, -Math.cos(giua) * 0.022 * g * (1 - chay * 0.6));
    this.turn('hong', 0, truoc * 0.15 * g + huong * 0.75, -Math.cos(giua) * 0.055 * g, 26);
    this.turn('lung', 0.03 * g + chay * 0.1 + nhanh * 0.1 + nen * 0.42 + lao * 0.32 + doc * 0.35, -truoc * 0.17 * g - huong * 0.45, Math.cos(giua) * 0.05 * g, 20);
    this.turn('nguc', chay * 0.03, -truoc * (0.13 + chay * 0.08) * g - huong * 0.3, 0, 20);
    let xa = 0, gan = 0;
    for (const i of [0, 1] as const) {
      const n = i ? 1 : -1, u = (u0 + i * 0.5) % 1; let z: number, y: number, ban: number;
      if (u < cham) {
        // Chân trụ: lùi đều đúng bằng tốc độ, cuối bước nhón gót.
        const t = u / cham, got = Math.max(0, t - 0.55) / 0.45;
        z = L * (0.5 - t); y = got * got * 0.085 * g; ban = (got * got * 0.62 - Math.max(0, 1 - t / 0.2) * 0.3 * (1 - chay * 0.7)) * g;
      } else {
        // Chân đưa: rời đất theo đà lùi, vung lên rồi hạ xuống đã có đà lùi sẵn nên chạm đất êm.
        const t = (u - cham) / (1 - cham), m = (-L * (1 - cham)) / cham, t2 = t * t, t3 = t2 * t;
        z = -L / 2 + m * (t3 - 2 * t2 + t) + L * (3 * t2 - 2 * t3) + m * (t3 - t2);
        const nhac = T.MathUtils.lerp(0.1, 0.27 + nhanh * 0.09, chay) * (this.robe ? 0.55 : 1), dinh = T.MathUtils.lerp(1, 0.75, chay);
        y = ((1 - t) ** 3 * 0.085 + Math.sin(Math.PI * t ** dinh) * nhac) * g; ban = ((1 - t) ** 2 * (0.62 + chay * 0.5) - t2 * 0.3 * (1 - chay * 0.7)) * g;
      }
      y += doc * z;
      // Từ chỗ đặt cổ chân tính ngược ra góc đùi và góc gối.
      const dy = 0.72 + ha - y, d = Math.min(0.7199, Math.max(0.2, Math.hypot(z, dy))), goi = Math.acos(T.MathUtils.clamp((d * d - DUI * DUI - CANG * CANG) / (2 * DUI * CANG), -1, 1)), dui = Math.atan2(-z, dy) - Math.atan2(CANG * Math.sin(goi), DUI + CANG * Math.cos(goi));
      this.turn(`dui_${i}`, dui, 0, n * nen * 0.12, 48); this.turn(`goi_${i}`, goi, 0, 0, 48); this.turn(`chan_${i}`, ban - dui - goi - doc * g, 0, 0, 40);
      xa = Math.min(xa, dui); gan = Math.max(gan, dui);
      // Tay vung ngược chân; chạy thì gập khuỷu, đánh tay gọn trước ngực.
      const s = i ? -truoc : truoc, out = n * (this.robe ? 0.2 : 0.13);
      this.turn(`vai_${i}`, s * g * (0.42 + chay * 0.3 + nhanh * 0.12) - chay * 0.05 + nen * 0.35, -n * chay * 0.18 * g, out + n * nen * 0.45 + Math.sin(Person.time * 1.9 + this.seed) * 0.012 * n, 24);
      this.turn(`khuyu_${i}`, -0.14 - g * 0.16 - chay * 1.05 - nhanh * 0.15 + s * g * (0.16 + chay * 0.2), 0, 0, 24);
      this.turn(`tay_${i}`, -0.08);
    }
    // Tà trước và tà sau bật theo đùi, vạt dưới trễ nhịp nên vải lượn.
    const wind = Math.sin(Person.time * 1.4 + this.seed) * 0.025, flow = Math.sin(phase * 2 + 0.8) * 0.09 * g;
    this.turn('ta_truoc', xa * 0.88 - 0.02 + wind, 0, wind, 26); this.turn('ta_truoc2', -xa * 0.4 + flow + chay * 0.1, 0, 0, 12);
    this.turn('ta_sau', gan * 0.85 + 0.02 + wind + chay * 0.12 + nhanh * 0.12, 0, wind, 26); this.turn('ta_sau2', flow - gan * 0.2 + chay * 0.14 + nhanh * 0.2, 0, 0, 12);
    this.alive(1 - g * 0.75, -chay * 0.08 - nhanh * 0.08 - nen * 0.25 - lao * 0.2 - doc * 0.25, truoc * 0.12 * g - huong * 0.1);
  }

  /** Trên không: đang bật lên thì co một gối, vung tay; đang rơi thì duỗi chân tìm đất, dang tay giữ thăng bằng. */
  bay(vy: number, phase = 0) {
    const len = T.MathUtils.clamp(vy / 5, 0, 1), roi = T.MathUtils.clamp(-vy / 9, 0, 1), k = Math.cos(phase) >= 0 ? 0 : 1, quo = Math.sin(Person.time * 13) * 0.16 * roi;
    this.shift(0); this.turn('hong', 0); this.turn('lung', 0.12 - len * 0.1 + roi * 0.16); this.turn('nguc', 0);
    for (const i of [0, 1] as const) {
      const n = i ? 1 : -1, co = i === k;
      this.turn(`dui_${i}`, co ? -1.0 + roi * 0.55 : 0.28 - roi * 0.5, 0, n * roi * 0.1, 16); this.turn(`goi_${i}`, co ? 1.35 - roi * 0.75 : 0.55 - roi * 0.1, 0, 0, 16); this.turn(`chan_${i}`, 0.35 - roi * 0.35);
      this.turn(`vai_${i}`, -0.35 - len * (co ? 0.5 : 1.0) - roi * 0.25, 0, n * (0.45 + roi * 0.95) + quo * n, 14); this.turn(`khuyu_${i}`, -0.75 + roi * 0.35, 0, 0, 14); this.turn(`tay_${i}`, -0.08);
    }
    this.turn('ta_truoc', -0.45 - roi * 0.3, 0, 0, 14); this.turn('ta_truoc2', 0.25 - roi * 0.3); this.turn('ta_sau', 0.35 + roi * 0.6, 0, 0, 14); this.turn('ta_sau2', 0.2 + roi * 0.5);
    this.alive(0.2, roi * 0.2 - len * 0.12);
  }

  /** Loạng choạng sau cú va, chồng lên dáng đang đi: `k` giảm dần từ 1 về 0, `ngua` 1 là bật ngửa ra sau, -1 là chúi tới trước. */
  vap(k: number, ngua: number) {
    if (k <= 0) return;
    const r = Math.sin(k * 15) * 0.35 * k;
    this.add2('lung', -ngua * 0.55 * k, 0, r * 0.5); this.add2('dau', ngua * 0.4 * k, 0, -r * 0.4);
    for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.add2(`vai_${i}`, -0.75 * k, 0, n * (0.95 * k + r * n)); this.add2(`khuyu_${i}`, -0.35 * k); }
  }
  private add2(j: Joint, x = 0, y = 0, z = 0) { const g = (this.goal[j] ??= [0, 0, 0, 14]); g[0] += x; g[1] += y; g[2] += z; g[3] = Math.max(g[3], 22); }

  /** Ủi vào tường: hai tay chống tới trước, `k` 0 tới 1 là tì mạnh cỡ nào. */
  tua(k: number) {
    this.add2('lung', 0.16 * k); this.add2('dau', -0.1 * k);
    for (const i of [0, 1] as const) { const n = i ? 1 : -1, g = this.goal[`vai_${i}`]!, e = this.goal[`khuyu_${i}`]!; g[0] += (-1.3 - g[0]) * k; g[2] += (n * 0.05 - g[2]) * k; e[0] += (-0.62 - e[0]) * k; this.turn(`tay_${i}`, -0.75 * k); }
  }

  /** Té ngã rồi lồm cồm bò dậy; `t` tính bằng giây từ lúc ngã, xong ở `Person.NGA`. `ngua` 1 là té ngửa, -1 là té sấp. Trả về góc nghiêng cả người. */
  static readonly NGA = 1.75;
  nga(t: number, ngua: number): number {
    const nga = T.MathUtils.smoothstep(t, 0, 0.3), day = T.MathUtils.smoothstep(t, 1.0, Person.NGA), nam = nga * (1 - day), nay = t > 0.28 && t < 0.6 ? Math.sin(((t - 0.28) / 0.32) * Math.PI) * 0.12 : 0, quo = Math.sin(t * 22) * 0.25 * (1 - nga);
    this.di(0, 0, { nen: Math.sin(day * Math.PI) * 0.9 });
    this.add2('dau', ngua * 0.35 * nam);
    for (const i of [0, 1] as const) {
      const n = i ? 1 : -1;
      this.add2(`vai_${i}`, (ngua > 0 ? -0.5 : -2.0) * nam + quo * n, 0, n * 1.05 * nam); this.add2(`khuyu_${i}`, -0.45 * nam);
      this.add2(`dui_${i}`, (ngua > 0 ? -0.55 - i * 0.3 : 0.05) * nam, 0, n * 0.16 * nam); this.add2(`goi_${i}`, (0.5 + i * 0.5) * nam);
    }
    return -ngua * (1.42 * nam - nay);
  }

  /** Ngồi ghế thấp; người gọi tự hạ thấp cả nhân vật. */
  sit(time: number, reach = 0.7) {
    this.shift(0);
    this.turn('hong', 0);
    this.turn('lung', 0.05);
    this.turn('nguc', 0.03);
    for (const i of [0, 1] as const) {
      this.turn(`dui_${i}`, -1.45, 0, (i ? 1 : -1) * 0.12);
      this.turn(`goi_${i}`, 1.42);
      this.turn(`chan_${i}`, 0.02);
      this.turn(`vai_${i}`, -reach * 0.75 + Math.sin(time * 2 + i * 2) * 0.09, 0, (i ? 1 : -1) * 0.1);
      this.turn(`khuyu_${i}`, -0.75 + Math.sin(time * 2.6 + i * 2) * 0.14);
    }
    this.turn('ta_truoc', -1.38);
    this.turn('ta_truoc2', 1.3);
    this.turn('ta_sau', 0.2);
    this.turn('ta_sau2', 0);
    this.alive(0.8, 0.1);
  }
  /** Cưỡi ngựa: hai chân kẹp hai bên, tay cầm cương, người nhún theo nước chạy. */
  gallop(phase: number, hard: number) {
    this.sit(0, 1.1); this.shift(Math.abs(Math.sin(phase)) * 0.05 * hard); this.turn('lung', 0.1 + hard * 0.22);
    for (const i of [0, 1] as const) { this.turn(`dui_${i}`, -0.75, 0, (i ? 1 : -1) * 0.62); this.turn(`goi_${i}`, 0.85); }
  }
  /** Đạp xe; phase đứng yên là ngồi xe máy. */
  /** Ngồi tàu lượn: tay nắm thanh chắn, `tay` = 1 là giơ hết hai tay lên trời. */
  ngoiTau(time: number, tay: number) {
    this.sit(time, 0.9); if (tay <= 0) return;
    for (const i of [0, 1] as const) { this.turn(`vai_${i}`, -0.7 - tay * 2.2 + Math.sin(time * 9 + i) * 0.08, 0, (i ? 1 : -1) * 0.22, 30); this.turn(`khuyu_${i}`, -0.6 * (1 - tay), 0, 0, 30); }
  }
  ride(phase: number) {
    this.shift(0, -0.2);
    this.turn('hong', 0.12);
    this.turn('lung', 0.22);
    this.turn('nguc', 0.1);
    for (const i of [0, 1] as const) {
      const p = phase + i * Math.PI;
      this.turn(`dui_${i}`, -1.0 + Math.sin(p) * 0.38, 0, (i ? 1 : -1) * 0.06, 30);
      this.turn(`goi_${i}`, 0.95 - Math.cos(p) * 0.35, 0, 0, 30);
      this.turn(`chan_${i}`, 0.1);
      this.turn(`vai_${i}`, -1.2, 0, (i ? 1 : -1) * 0.12);
      this.turn(`khuyu_${i}`, -0.22);
    }
    this.turn('ta_truoc', -0.95);
    this.turn('ta_truoc2', 0.7);
    this.turn('ta_sau', 0.45 + Math.sin(Person.time * 9) * 0.05);
    this.turn('ta_sau2', 0.35 + Math.sin(Person.time * 9 - 1) * 0.12);
    this.alive(0.3, -0.38);
  }
  /** Bơi: đứng nước thì quạt tay, bơi tới thì sải. */
  swim(phase: number, moving: boolean) {
    const t = moving ? phase * 1.3 : Person.time * 3;
    this.pose(0, 0, false);
    for (const i of [0, 1] as const) {
      const p = t + i * Math.PI;
      this.turn(`dui_${i}`, Math.sin(p * 2) * (moving ? 0.3 : 0.45), 0, 0, 24);
      this.turn(`goi_${i}`, 0.3 + Math.sin(p * 2 + 1) * 0.25, 0, 0, 24);
      if (moving) { this.turn(`vai_${i}`, -1.6 + Math.sin(p) * 1.4, 0, (i ? 1 : -1) * (0.25 + Math.max(0, Math.cos(p)) * 0.5), 20); this.turn(`khuyu_${i}`, -0.35 - Math.max(0, Math.cos(p)) * 0.8); } else { this.turn(`vai_${i}`, -0.7, 0, (i ? 1 : -1) * (0.9 + Math.sin(t) * 0.35), 16); this.turn(`khuyu_${i}`, -0.5); }
    }
    if (moving) this.turn('dau', -0.85);
  }
  /** Đứng chèo ghe. */
  row(phase: number, power: number) {
    this.pose(0, 0);
    const s = Math.sin(phase * 1.2) * power;
    this.turn('lung', 0.18 + s * 0.16, 0.3);
    for (const i of [0, 1] as const) { this.turn(`vai_${i}`, -1.0 + s * 0.45, 0, (i ? 1 : -1) * 0.1); this.turn(`khuyu_${i}`, -0.6 - s * 0.3); }
    this.turn('dui_0', -0.25); this.turn('goi_0', 0.3); this.turn('dui_1', 0.2);
  }
  /** Đánh trống: left, right là 1 lúc vừa gõ, giảm dần về 0. */
  drum(left: number, right: number) {
    this.pose(0, 0);
    this.turn('lung', 0.12);
    this.turn('vai_1', -1.35 + left * 0.6, 0, 0.05, 60);
    this.turn('khuyu_1', -0.85 + left * 0.55, 0, 0, 60);
    this.turn('vai_0', -1.35 + right * 0.6, 0, -0.05, 60);
    this.turn('khuyu_0', -0.85 + right * 0.55, 0, 0, 60);
  }
  /** Cúi xuống làm ruộng. */
  stoop(time: number) {
    this.pose(0, 0);
    this.turn('lung', 0.4);
    for (const i of [0, 1] as const) {
      this.turn(`dui_${i}`, -0.35);
      this.turn(`goi_${i}`, 0.45);
      this.turn(`vai_${i}`, -0.9 + Math.sin(time * 3) * 0.35, 0, (i ? 1 : -1) * 0.08);
      this.turn(`khuyu_${i}`, -0.35 + Math.sin(time * 3 + 1) * 0.25);
    }
  }
  /** Nhảy theo nhịp: `t` tính bằng phách, `move` chọn động tác. */
  dance(t: number, move: number) {
    this.pose(0, 0);
    const p = t * Math.PI, s = Math.sin(p), b = Math.abs(Math.cos(p)), k = ((move % 4) + 4) % 4;
    this.shift(-0.07 * b, 0);
    this.turn('hong', 0, s * 0.3, s * 0.1); this.turn('lung', 0.04, -s * 0.22, -s * 0.12);
    for (const i of [0, 1] as const) {
      const e = i ? 1 : -1, up = Math.max(0, s * e);
      this.turn(`dui_${i}`, -0.16 * b - (k === 2 ? up * 0.9 : 0), 0, e * 0.1, 24); this.turn(`goi_${i}`, 0.34 * b + (k === 2 ? up * 1.1 : 0), 0, 0, 24);
      if (k === 0) { this.turn(`vai_${i}`, -0.4 - up * 0.8, 0, e * (0.5 + up * 0.5), 20); this.turn(`khuyu_${i}`, -1.3); } else if (k === 1) { this.turn(`vai_${i}`, -0.2, 0, e * (2.3 + s * 0.35), 20); this.turn(`khuyu_${i}`, 0, 0, e * 0.4 * s); } else if (k === 2) { this.turn(`vai_${i}`, -1.1 + s * e * 0.7, 0, e * 0.2, 20); this.turn(`khuyu_${i}`, -0.9); } else { this.turn(`vai_${i}`, -1.45, 0, e * 0.15 + s * 0.35, 20); this.turn(`khuyu_${i}`, -0.35 - b * 0.4); }
    }
    this.turn('dau', 0.05 * b, s * 0.2, 0);
  }
  /** Vươn người bay chụp bóng: `side` 1 là sang trái nhân vật. */
  dive(k: number) {
    this.pose(0, 0);
    for (const i of [0, 1] as const) { this.turn(`vai_${i}`, -0.3, 0, (i ? 1 : -1) * (0.9 + 1.9 * k), 30); this.turn(`dui_${i}`, -0.2, 0, (i ? 1 : -1) * 0.25); this.turn(`goi_${i}`, 0.35 * (1 - k)); }
  }
  /** Câu cá: `back` là ngả cần ra sau, `show` là giơ con cá lên khoe. */
  fish(back: number, show = false) {
    this.pose(0, 0);
    if (show) { for (const i of [0, 1] as const) { this.turn(`vai_${i}`, -1.25, 0, (i ? 1 : -1) * 0.28); this.turn(`khuyu_${i}`, -0.45); } return; }
    this.turn('lung', 0.05 - back * 0.32); this.turn('dui_0', -0.2); this.turn('goi_0', 0.22); this.turn('dui_1', 0.16);
    this.turn('vai_0', -0.62 - back * 0.5, 0, -0.02); this.turn('khuyu_0', -0.85 - back * 0.5);
    this.turn('vai_1', -0.5 - back * 0.4, 0, -0.3); this.turn('khuyu_1', -1.15 - back * 0.4);
  }
  /** Cầm súng nước bằng hai tay, `pitch` dương là chúi xuống. Gọi sau `pose` để chân vẫn bước. */
  aim(pitch: number) {
    this.turn('lung', 0.04 + pitch * 0.2);
    this.turn('vai_0', -1.18 + pitch * 0.8, 0, -0.1, 30); this.turn('khuyu_0', -0.42, 0, 0, 30);
    this.turn('vai_1', -1.05 + pitch * 0.8, 0, -0.42, 30); this.turn('khuyu_1', -0.5, 0, 0, 30);
  }
  /** Cúi người cầm cơ bida, `k` là 1 lúc vừa thọc cơ. */
  bida(k: number) {
    this.pose(0, 0); this.turn('lung', 0.85, 0.2); this.turn('dau', -0.6, 0, 0, 12); this.turn('dui_0', -0.35); this.turn('goi_0', 0.3); this.turn('dui_1', 0.3);
    this.turn('vai_1', -1.75, 0, 0.1, 20); this.turn('khuyu_1', -0.1); this.turn('vai_0', -0.2 - k * 0.5, 0, -0.15, 40); this.turn('khuyu_0', -1.5 + k * 0.5, 0, 0, 40);
  }
  /** Vung vợt chồng lên dáng chạy: `k` từ 1 lúc vừa đánh về 0 là thủ vợt trước ngực. */
  vot(k: number) { const v = k > 0 ? Math.sin(Math.min(1, k) * Math.PI) : 0; this.turn('nguc', 0.05, -v * 0.45, 0, 30); this.turn('vai_1', -0.75 - v * 0.75, -0.2 - v * 0.6, 0.35 - v * 0.5, 34); this.turn('khuyu_1', -0.95 + v * 0.6, 0, 0, 34); this.turn('vai_0', -0.55, 0, -0.3); this.turn('khuyu_0', -0.8); }
  /** Ném bóng rổ: `k` 0 ôm bóng trước ngực, 1 đưa bóng qua đầu, hơn 1 là vẩy cổ tay. */
  nem(k: number) { const g = Math.min(1, k), v = Math.max(0, k - 1); this.shift(-0.12 * Math.sin(g * Math.PI)); this.turn('dau', -0.25); for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.turn(`vai_${i}`, -0.75 - g * 1.75 - v * 0.3, 0, -n * 0.12, 24); this.turn(`khuyu_${i}`, -1.25 + v * 3, 0, 0, 24); this.turn(`dui_${i}`, -0.35 * Math.sin(g * Math.PI)); this.turn(`goi_${i}`, 0.6 * Math.sin(g * Math.PI)); } }
  /** Rơi tự do: dang tay dang chân úp bụng; `lao` là khép tay chúi đầu. */
  roiDu(time: number, lao: boolean) { const r = Math.sin(time * 23) * 0.05; this.shift(0); this.turn('hong', 0); this.turn('lung', -0.22); this.turn('nguc', -0.1); this.turn('dau', -0.65); for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.turn(`vai_${i}`, lao ? 0.35 : -0.35, 0, n * (lao ? 0.25 : 1.75 + r), 10); this.turn(`khuyu_${i}`, lao ? -0.1 : -0.95 + r, 0, 0, 10); this.turn(`dui_${i}`, 0.15, 0, n * (lao ? 0.05 : 0.42), 10); this.turn(`goi_${i}`, lao ? 0.1 : 0.85 + r * n, 0, 0, 10); this.turn(`chan_${i}`, 0.6); } this.turn('ta_truoc', 0.2); this.turn('ta_sau', 0.7 + r); }
  /** Treo dưới dù, hai tay nắm dây lái: kéo bên nào thì tay bên đó hạ xuống. */
  treoDu(time: number, trai: number, phai: number, ham: boolean) { const r = Math.sin(time * 1.7) * 0.12; this.shift(0); this.turn('lung', 0.05); this.turn('dau', 0.3); for (const i of [0, 1] as const) { const n = i ? 1 : -1, keo = Math.max(ham ? 1 : 0, i ? trai : phai); this.turn(`vai_${i}`, -2.75 + keo * 1.1, 0, n * 0.22, 12); this.turn(`khuyu_${i}`, -0.35 - keo * 0.9, 0, 0, 12); this.turn(`dui_${i}`, -0.5 + r * n, 0, n * 0.1); this.turn(`goi_${i}`, 0.6 - r * n); this.turn(`chan_${i}`, 0.3); } }
  /** Đứng ván trượt, vai quay về hướng chạy: `k` 0 đứng thẳng, 1 co gối sát ván. */
  truot(k: number) { this.shift(-k * 0.34); this.turn('hong', 0); this.turn('lung', 0.12 + k * 0.4, 0, 0, 20); this.turn('nguc', 0.05); this.turn('dau', -0.1 - k * 0.2, 0.7, 0, 16); for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.turn(`dui_${i}`, -k * 1.15, 0, n * (0.26 + k * 0.1), 22); this.turn(`goi_${i}`, 0.12 + k * 1.75, 0, 0, 22); this.turn(`chan_${i}`, -k * 0.6, 0, 0, 22); this.turn(`vai_${i}`, -0.15 - k * 0.4, 0, n * (0.75 + k * 0.35), 18); this.turn(`khuyu_${i}`, -0.35); } }
  /** Đánh gôn: hai tay chụm trước bụng, `g` là góc gậy, âm lúc đưa gậy lên. */
  gon(g: number) {
    this.pose(0, 0); this.shift(-0.05);
    this.turn('lung', 0.3, g * 0.32, 0, 40); this.turn('dau', 0.28, -g * 0.3, 0, 30);
    for (const i of [0, 1] as const) { const e = i ? 1 : -1; this.turn(`vai_${i}`, -0.62, 0, g * 0.6 - e * 0.28, 40); this.turn(`khuyu_${i}`, -0.12, 0, 0, 40); this.turn(`dui_${i}`, -0.18, 0, e * 0.12); this.turn(`goi_${i}`, 0.24); }
  }
  /** Giương cung: `xoay` là góc vặn mình sang bên, `keo` 0 đến 1 là kéo dây cung tới đâu. */
  bow(pitch: number, xoay: number, keo: number) {
    this.turn('lung', pitch * 0.3, xoay * 0.62); this.turn('dau', pitch * 0.4, xoay * 0.38, 0, 20);
    this.turn('vai_0', -1.5 + pitch * 0.7, 0, -0.25, 30); this.turn('khuyu_0', -0.08, 0, 0, 30);
    this.turn('vai_1', -1.42 + pitch * 0.7, 0, 0.25 - keo * 0.9, 30); this.turn('khuyu_1', -0.7 - keo * 1.35, 0, 0, 30);
  }
  /** Đứng nắm hai dây đu, nhún gối `k` 0 tới 1. */
  du(k: number) {
    this.shift(-k * 0.22); this.turn('hong', 0); this.turn('lung', -0.05 + k * 0.25); this.turn('nguc', 0);
    for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.turn(`dui_${i}`, -k * 0.95); this.turn(`goi_${i}`, k * 1.5); this.turn(`chan_${i}`, -k * 0.5); this.turn(`vai_${i}`, -2.0, 0, n * 0.42, 20); this.turn(`khuyu_${i}`, -0.75); }
    this.turn('ta_truoc', -k * 0.5); this.turn('ta_sau', 0.15); this.alive(0.4, 0);
  }
  /** Thế vật: hạ tấn, hai tay ôm tới trước; `day` là đang ủi tới hay bị đẩy lùi. */
  vat(time: number, day: number) {
    const r = Math.sin(time * 9) * 0.03; this.shift(-0.16); this.turn('hong', 0.1); this.turn('lung', 0.42 + day * 0.18); this.turn('nguc', 0.1);
    for (const i of [0, 1] as const) { const n = i ? 1 : -1; this.turn(`dui_${i}`, i ? -0.85 : 0.35, 0, n * 0.22); this.turn(`goi_${i}`, i ? 0.95 : 0.55); this.turn(`chan_${i}`, i ? -0.1 : 0.2); this.turn(`vai_${i}`, -1.35 + r * n, 0, -n * 0.1, 18); this.turn(`khuyu_${i}`, -0.5 + r, 0, 0, 18); }
    this.turn('ta_truoc', -0.6); this.turn('ta_sau', 0.3); this.alive(0.3, -0.3);
  }
  wave(time: number) {
    this.turn('vai_1', -0.25, 0, 2.55 + Math.sin(time * 7) * 0.12, 18);
    this.turn('khuyu_1', 0, 0, 0.35 + Math.sin(time * 7) * 0.4, 18);
  }

  dispose() { this.mesh.skeleton.dispose(); }
}
