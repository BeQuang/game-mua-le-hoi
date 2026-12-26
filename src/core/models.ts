import * as T from 'three';
import packed from '../assets/lang-mua-hoi.bin?inline';
import { taiHang } from '../world/ThuongHieu';
import { lopTheoO, soLop, taiChatLieu } from '../world/ChatLieu';

/** Địa danh từng vùng, mỗi nhóm một file để sửa nhóm nào thì gói lại nhóm đó. */
const CANH = Object.values(import.meta.glob<string>('../assets/canh-*.bin', { query: '?inline', import: 'default', eager: true }));

/**
 * Mô hình dựng bằng Blender, gói trong `src/assets/lang-mua-hoi.bin`.
 * Script gốc nằm ở repo BlenderAI, thư mục `script-blender/lang-mua-hoi/`; sửa ở đó rồi chạy `dong_goi.py` để tạo lại file này.
 * Mỗi mô hình gồm vài mảnh; `slot` là ô màu: `goc` giữ nguyên màu Blender, ô khác (tuong, mai, ao...) nhân thêm màu lúc dựng.
 */
export interface Part {
  slot: string;
  /** Số chất liệu bề mặt, xem `world/ChatLieu.ts`; 0 là trơn. */
  lop: number;
  /** Chất liệu riêng cho từng đỉnh, khi một mảnh gồm nhiều thứ (mái, vách, cột). */
  lops?: Uint8Array;
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  index: Uint32Array;
  /** 4 xương và 4 trọng số mỗi đỉnh, chỉ có ở mảnh của nhân vật. */
  joints?: Uint8Array;
  weights?: Uint8Array;
}
export interface BoneSpec { name: string; at: [number, number, number]; parent: number }

const models = new Map<string, Part[]>();
export let BONES: BoneSpec[] = [];

interface Head {
  xuong: [string, [number, number, number], number][];
  mau: Record<string, { o: string; v: number; i: number; lo: number[]; ro: number[]; x?: 1 }[]>;
}

/** Gọi một lần trước khi dựng cảnh. */
export async function loadModels() {
  if (models.size) return;
  await Promise.all([taiChatLieu(), taiHang(), docGoi(packed, true), ...CANH.map((g) => docGoi(g))]);
}
/** Nhà cửa trong kho chung gộp mọi thứ vào ô `goc`: nhìn màu và hướng mặt mà đoán đâu là mái ngói, vách vôi, cột gỗ. */
const NHA = /^(nha-|dinh|chua|tiem-|cho-|cong-(lang|chao|an|te))/, MAI_TRANH = /^nha-(la|rong|san|dai|trinh)/, SAN_THUONG = /^nha-(ong|pho)/;
function doanLop(name: string, normal: Float32Array, color: Float32Array) {
  const out = new Uint8Array(color.length / 3), [voi, xi, ngoi, go, tranh, san] = ['voi', 'be-tong', 'ngoi', 'go', 'tranh', 'gach-san'].map(soLop);
  for (let i = 0; i < out.length; i++) {
    const [r, g, b] = [0, 1, 2].map((k) => Math.sqrt(color[i * 3 + k])), ny = normal[i * 3 + 1], doc = ny > 0.25 && ny < 0.97;
    if (r > 0.24 && r > g * 1.75) out[i] = doc ? ngoi : ny >= 0.97 ? san : go;
    else if (r >= g && g > b && r > b * 1.25 && r < 0.5) out[i] = doc && MAI_TRANH.test(name) ? tranh : ny >= 0.97 && SAN_THUONG.test(name) ? san : go;
    else if (Math.max(r, g, b) - Math.min(r, g, b) < 0.13 && r > 0.22) out[i] = r > 0.45 ? voi : xi;
  }
  return out;
}

async function docGoi(packed: string, chinh = false) {
  const text = atob(packed.slice(packed.indexOf(',') + 1)), zip = Uint8Array.from(text, (c) => c.charCodeAt(0));
  const raw = new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const size = new DataView(raw.buffer).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size)));
  let at = 4 + size;
  const take = (n: number) => raw.subarray(at, (at += n));
  if (chinh) BONES = head.xuong.map(([name, pos, parent]) => ({ name, at: pos, parent }));
  for (const [name, list] of Object.entries(head.mau)) models.set(name, list.map((e) => {
    const position = new Float32Array(e.v * 3), normal = new Float32Array(e.v * 3), color = new Float32Array(e.v * 3), index = new Uint32Array(e.i);
    for (let k = 0; k < 3; k++) {
      const low = take(e.v), high = take(e.v);
      for (let i = 0, v = 0; i < e.v; i++) { v = (v + low[i] + high[i] * 256) & 65535; position[i * 3 + k] = e.lo[k] + (v / 65535) * e.ro[k]; }
    }
    for (let k = 0; k < 3; k++) { const n = take(e.v); for (let i = 0; i < e.v; i++) normal[i * 3 + k] = ((n[i] << 24) >> 24) / 127; }
    for (let k = 0; k < 3; k++) { const c = take(e.v); for (let i = 0; i < e.v; i++) color[i * 3 + k] = (c[i] / 255) ** 2; }
    const a = take(e.i), b = take(e.i), c = take(e.i);
    for (let i = 0, v = 0; i < e.i; i++) { const z = a[i] | (b[i] << 8) | (c[i] << 16); v += (z >>> 1) ^ -(z & 1); index[i] = v; }
    const [o, chat] = e.o.split('.'), part: Part = { slot: o, lop: chat ? soLop(chat) : lopTheoO(o), position, normal, color, index };
    if (chinh && e.o === 'goc' && !e.x && NHA.test(name)) part.lops = doanLop(name, normal, color);
    if (e.x) {
      const spread = () => { const out = new Uint8Array(e.v * 4); for (let k = 0; k < 4; k++) { const s = take(e.v); for (let i = 0; i < e.v; i++) out[i * 4 + k] = s[i]; } return out; };
      part.joints = spread();
      part.weights = spread();
    }
    return part;
  }));
}

export const coMau = (name: string) => models.has(name);
export function model(name: string): Part[] {
  const m = models.get(name);
  if (!m) throw new Error(`Không có mô hình "${name}" trong lang-mua-hoi.bin`);
  return m;
}

/** Gộp các mảnh thành một hình, tô màu theo ô. */
export function mergeParts(list: { part: Part; tint?: string }[], skin = false): T.BufferGeometry {
  const nv = list.reduce((s, l) => s + l.part.position.length / 3, 0), ni = list.reduce((s, l) => s + l.part.index.length, 0);
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const j = new Uint8Array(skin ? nv * 4 : 0), w = new Uint8Array(skin ? nv * 4 : 0), dau = new Uint8Array(nv * 4), tone = new T.Color();
  let v = 0, i = 0;
  for (const { part, tint } of list) {
    p.set(part.position, v * 3);
    n.set(part.normal, v * 3);
    tone.set(tint ?? '#ffffff');
    for (let k = 0; k < part.color.length; k += 3) { c[v * 3 + k] = part.color[k] * tone.r; c[v * 3 + k + 1] = part.color[k + 1] * tone.g; c[v * 3 + k + 2] = part.color[k + 2] * tone.b; }
    if (skin) { j.set(part.joints!, v * 4); w.set(part.weights!, v * 4); }
    for (let k = 0; k < part.position.length / 3; k++) dau[(v + k) * 4 + 2] = part.lops?.[k] ?? part.lop;
    for (const q of part.index) idx[i++] = q + v;
    v += part.position.length / 3;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('normal', new T.BufferAttribute(n, 3));
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  if (!skin) g.setAttribute('aMark', new T.BufferAttribute(dau, 4));
  if (skin) { g.setAttribute('skinIndex', new T.BufferAttribute(j, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4, true)); }
  g.setIndex(new T.BufferAttribute(idx, 1));
  return g;
}

export type Tints = Record<string, string>;
export const modelGeometry = (name: string, tints: Tints = {}) => mergeParts(model(name).map((part) => ({ part, tint: tints[part.slot] })));
