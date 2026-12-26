import * as T from 'three';
import anhMau from '../assets/chat-lieu-mau.jpg?inline';
import anhCao from '../assets/chat-lieu-cao.jpg?inline';

/**
 * CHẤT LIỆU BỀ MẶT: ngói, gạch, đá, cỏ, cát... dùng chung cho nhà cửa, đất và đường.
 * Tất cả nằm trong một mảng ảnh duy nhất (khoảng 31 MB bộ nhớ đồ hoạ), chiếu theo hướng của mặt nên mô hình không cần UV
 * và thêm bao nhiêu mô hình cũng không tốn thêm. Ảnh do `script-blender/canh-quan/gop_chat_lieu.py` ở repo BlenderAI tạo ra.
 * Mô hình chọn chất liệu qua tên vật liệu trong Blender: `goc.ngoi`, `tuong.voi`; phần sau dấu chấm là tên ở bảng dưới.
 */
const LOP = ['voi', 'be-tong', 'gach', 'ngoi', 'da', 'go', 'tranh', 'ton', 'kim-loai', 'gach-san', 'gach-via', 'nhua-duong', 'vai', 'vo-cay', 'dat', 'co', 'cat', 'bazan', 'da-khoi', 'ngoi-ong', 'vach-da', 'luong', 'san-da'] as const;
export type ChatLieu = (typeof LOP)[number] | 'kinh' | 'tron';
/** Một ô ảnh phủ bao nhiêu mét. */
const CO: Record<(typeof LOP)[number], number> = { voi: 3, 'be-tong': 3, gach: 1.3, ngoi: 1.7, da: 2.4, go: 1.5, tranh: 1.6, ton: 1.8, 'kim-loai': 2.6, 'gach-san': 2, 'gach-via': 2.4, 'nhua-duong': 3.4, vai: 1.2, 'vo-cay': 1.2, dat: 3, co: 2.6, cat: 4, bazan: 3, 'da-khoi': 2.8, 'ngoi-ong': 2.1, 'vach-da': 9, luong: 7, 'san-da': 3.2 };
/** Độ bóng: ngói tráng men, kim loại, đá mài thì hắt nắng. */
const BONG: Partial<Record<(typeof LOP)[number], number>> = { ngoi: 0.1, 'ngoi-ong': 0.45, 'kim-loai': 0.5, ton: 0.4, 'san-da': 0.12, 'gach-san': 0.12, go: 0.06 };
const KINH = LOP.length + 1;

/** Số thứ tự chất liệu ghi vào từng đỉnh; 0 là trơn, không vân. Tên lạ coi như trơn. */
export const soLop = (ten: string | undefined) => (ten === 'kinh' ? KINH : LOP.indexOf(ten as (typeof LOP)[number]) + 1);
/** Mô hình cũ chưa ghi chất liệu thì đoán theo ô màu. */
export const lopTheoO = (o: string) => ({ tuong: soLop('voi'), mai: soLop('ngoi'), den: KINH })[o] ?? 0;

const O = 512;
const mang = new T.DataArrayTexture(new Uint8Array(4 * LOP.length).fill(128), 1, 1, LOP.length);
export const vanChung = {
  uVan: { value: mang },
  uCo: { value: [1, ...LOP.map((l) => 1 / CO[l]), 1] },
  uBong: { value: [0, ...LOP.map((l) => BONG[l] ?? 0), 1] },
  /** Màu trời để kính phản chiếu. */
  uTroi: { value: new T.Color('#c8e8f2') },
  /** Màu và độ mạnh của ánh nắng hắt. */
  uNang: { value: new T.Color('#fff0d0') },
};

const anh = async (url: string) => { const i = new Image(); i.src = url; await i.decode(); return i; };
/** Đọc ảnh một lần lúc mở game. `co` nhỏ hơn 512 thì nhẹ bộ nhớ hơn cho máy yếu. */
export async function taiChatLieu(co = O) {
  const [m, c] = await Promise.all([anh(anhMau), anh(anhCao)]), n = LOP.length, ra = new Uint8Array(co * co * 4 * n), v = document.createElement('canvas');
  v.width = v.height = co; const g = v.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) {
    g.drawImage(m, 0, i * O, O, O, 0, 0, co, co); const a = g.getImageData(0, 0, co, co).data;
    g.drawImage(c, 0, i * O, O, O, 0, 0, co, co); const b = g.getImageData(0, 0, co, co).data;
    for (let k = 0; k < a.length; k += 4) a[k + 3] = b[k];
    ra.set(a, i * co * co * 4);
  }
  const t = new T.DataArrayTexture(ra, co, co, n);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  vanChung.uVan.value.dispose(); vanChung.uVan.value = t;
}

/** Hàm GLSL dùng chung: chiếu ảnh theo hướng mặt, dựng gồ ghề từ độ cao. */
export const VAN_GLSL = `
uniform mediump sampler2DArray uVan;
vec2 chieu(vec3 p, vec3 n) { vec3 a = abs(n); if (a.y > 0.93) return p.xz; vec2 h = a.x > a.z ? vec2(p.z * -sign(n.x), p.y) : vec2(p.x * sign(n.z), p.y); h.y /= max(0.36, sqrt(1.0 - a.y * a.y)); return h; }
vec3 goGhe(vec3 nor, vec3 pos, float cao) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, nor), r2 = cross(nor, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(cao) * r1 + dFdy(cao) * r2); return normalize(abs(det) * nor - g); }
`;

/** Nơi có đèn hắt từ chân công trình lên vào ban đêm: x, z, bán kính. */
const DEN_HAT = [[812, -765, 175], [-245, -275, 62]];

/** Gắn chất liệu vào một vật liệu Lambert có thuộc tính đỉnh `aMark` (nhuộm, sáng đêm, số chất liệu). `night` là độ tối của trời. */
export function vanNha(m: T.MeshLambertMaterial, night: { value: number }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vanChung, { uNight: night });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMark; attribute vec3 iTint; varying float vGlow; varying vec3 vCho, vHuong; flat varying float vLop, vHat;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
      vColor.rgb *= mix(vec3(1.0), iTint, aMark.x); vGlow = aMark.y * 0.2; vLop = aMark.z; vHuong = normal; vCho = position;
      #ifdef USE_INSTANCING
        vCho *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec2 goc = (modelMatrix * instanceMatrix[3]).xz; vHat = ${DEN_HAT.map(([x, z, r]) => `step(distance(goc, vec2(${x}.0, ${z}.0)), ${r}.0)`).join(' + ')};
      #else
        vHat = 0.0;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uNight, uCo[${KINH + 1}], uBong[${KINH + 1}]; uniform vec3 uTroi, uNang; varying float vGlow; varying vec3 vCho, vHuong; flat varying float vLop, vHat; ${VAN_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int lop = int(vLop + 0.5); float gan = 1.0 - smoothstep(70.0, 170.0, length(vViewPosition)), caoVan = 0.5; bool coVan = lop > 0 && lop < ${KINH};
      if (coVan) { vec4 van = texture(uVan, vec3(chieu(vCho, normalize(vHuong)) * uCo[lop], float(lop - 1))); diffuseColor.rgb *= mix(vec3(1.0), van.rgb * 2.0, (0.35 + 0.65 * gan) * (lop == 1 ? 0.35 : 1.0)); caoVan = van.a; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (coVan) { float g2 = 1.0 - smoothstep(16.0, 60.0, length(vViewPosition)); if (g2 > 0.01) normal = normalize(mix(normal, goGhe(normal, -vViewPosition, caoVan * (lop == 1 ? 0.008 : 0.03)), g2)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float den = 1.25;
      // Ô kính ban đêm: mỗi ô sáng một kiểu, có ô kéo rèm, dưới sáng hơn trên.
      if (lop == ${KINH} && vGlow * uNight > 0.0) { vec2 oKinh = chieu(vCho, normalize(vHuong)) / vec2(2.3, 3.1), so = floor(oKinh), le = fract(oKinh); float rieng = fract(sin(dot(so, vec2(12.9, 78.2))) * 43758.5); den = (0.22 + 0.75 * rieng) * mix(1.1, 0.7, le.y); }
      totalEmissiveRadiance += vGlow * uNight * mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.36), diffuseColor.r > diffuseColor.g * 3.0 ? 0.0 : 0.6) * den;
      if (vHat * uNight > 0.0) { float dung = 1.0 - abs(normalize(vHuong).y); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * uNight * (0.25 + 0.75 * dung) * (0.12 + 0.75 * exp(-max(0.0, vCho.y) / 7.0)); }`)
      .replace('#include <opaque_fragment>', `
      { vec3 mat = normalize(vViewPosition); float bong = uBong[lop];
        if (bong > 0.0) {
          vec3 phan = reflect(-mat, normal); float fr = pow(1.0 - max(0.0, dot(mat, normal)), 4.0), len = dot(phan, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          vec3 troi = mix(uTroi * 0.34, uTroi, smoothstep(-0.25, 0.45, len));
          float nang = 0.0;
          #if NUM_DIR_LIGHTS > 0
            nang = pow(max(0.0, dot(phan, directionalLights[0].direction)), lop == ${KINH} ? 260.0 : 38.0) * min(1.0, dot(reflectedLight.directDiffuse, vec3(1.2)));
          #endif
          outgoingLight = lop == ${KINH} ? mix(outgoingLight * 0.75, troi, clamp(0.26 + 0.7 * fr, 0.0, 0.9) * (1.0 - vGlow * uNight * 0.7)) + uNang * nang * 2.5 : outgoingLight + (troi * fr * 0.35 + uNang * nang * 0.8) * bong;
        } }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pho-van-hat';
  return m;
}

/** Đường, vỉa hè, sân: vân theo toạ độ thế giới; màu xám sẫm là nhựa, xám sáng là gạch vỉa, nâu là đất. */
export function vanDuong<M extends T.Material>(m: M, so: ChatLieu): M {
  const l = soLop(so);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vanChung);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCho;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCho = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCho; uniform float uCo[${KINH + 1}]; ${VAN_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float am = diffuseColor.r - diffuseColor.b, sang = diffuseColor.r; int lop = am > 0.16 ? ${soLop('dat')} : sang > 0.36 ? ${soLop('gach-via')} : ${l};
        diffuseColor.rgb *= mix(vec3(1.0), texture(uVan, vec3(vCho.xz * uCo[lop], float(lop - 1))).rgb * 2.0, 0.85) * (0.95 + 0.1 * texture(uVan, vec3(vCho.xz / 31.0, float(${soLop('da') - 1}))).g); }`);
  };
  m.customProgramCacheKey = () => `duong-${so}`;
  return m;
}

/** Mặt đất: cỏ là nền, trộn thêm đá, cát, đất, đá lát, luống rau, bazan, tuyết theo hai thuộc tính đỉnh `aDat`, `aThem`. */
export function vanDat(chiTiet: T.Texture) {
  const m = new T.MeshLambertMaterial({ vertexColors: true }), l = (t: ChatLieu) => soLop(t) - 1;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vanChung, { uDetail: { value: chiTiet } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDat, aThem; varying vec4 vDat, vThem; varying vec3 vCho, vHuong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCho = position; vHuong = normal; vDat = aDat; vThem = aThem;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uDetail; varying vec4 vDat, vThem; varying vec3 vCho, vHuong; ${VAN_GLSL}
      vec4 o(vec2 p, int i) { return texture(uVan, vec3(p, float(i))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float xa = length(vViewPosition), caoVan; {
        vec2 p = vCho.xz, q = chieu(vCho, normalize(vHuong)); vec2 rong = texture2D(uDetail, p / 41.0).rg;
        vec4 co = o(p / 3.7, ${l('co')}), v = co; float hon = 0.5 + (rong.r - 0.5) * 0.9;
        // Trộn hai cỡ để nhìn xa không thấy ô lặp.
        v = mix(v, o(vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) / 11.3, ${l('co')}), 0.35 + 0.45 * smoothstep(20.0, 90.0, xa)); v.rgb = mix(v.rgb, vec3(0.5), smoothstep(60.0, 260.0, xa) * 0.75);
        vec4 tong = v;
        float d1 = smoothstep(0.25, 0.75, vDat.z + (v.a - 0.5) * 0.5); if (d1 > 0.01) tong = mix(tong, o(p / 3.0, ${l('dat')}), d1);
        if (vDat.y > 0.01) tong = mix(tong, o(p / 4.0, ${l('cat')}), smoothstep(0.2, 0.8, vDat.y + (co.a - 0.5) * 0.4));
        if (vDat.x > 0.01) tong = mix(tong, o(q / 9.0, ${l('vach-da')}), smoothstep(0.2, 0.7, vDat.x + (co.a - 0.5) * 0.4));
        if (vThem.y > 0.01) tong = mix(tong, o(q / 5.0, ${l('da')}), smoothstep(0.2, 0.7, vThem.y));
        if (vThem.z > 0.01) tong = mix(tong, mix(vec4(0.5), o(p / 6.0, ${l('cat')}), 0.3), smoothstep(0.2, 0.7, vThem.z));
        if (vThem.x > 0.5) tong = o(p / 7.0, ${l('luong')});
        if (vDat.w > 0.5) tong = o(p / 3.2, ${l('san-da')});
        diffuseColor.rgb *= mix(vec3(1.0), tong.rgb * 2.0, 0.9) * (0.82 + 0.36 * hon); caoVan = tong.a; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float g2 = 1.0 - smoothstep(12.0, 45.0, xa); if (g2 > 0.01) normal = normalize(mix(normal, goGhe(normal, -vViewPosition, caoVan * 0.05), g2)); }`);
  };
  m.customProgramCacheKey = () => 'dat-van';
  return m;
}
