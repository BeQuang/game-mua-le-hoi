import * as T from 'three';
import { regionAt } from '../data/the-gioi';
import { onPavement } from '../shared/xe';
import { deckAt } from '../shared/terrain';
import { matNuoc } from '../shared/lut';
import { CAO_VU_TRU } from '../shared/mat-trang';
import { points } from './Effects';
import type { World } from './World';

/** Đang giẫm lên thứ gì: quyết định màu bụi, dấu chân và tiếng bước. */
export type Mat = 'co' | 'cat' | 'tuyet' | 'cung' | 'go' | 'nuoc' | 'trang';
const MAU: Record<Mat, string> = { co: '#b7a377', cat: '#ecd6a0', tuyet: '#ffffff', cung: '#cfc8ba', go: '#c9b28c', nuoc: '#e4f6ff', trang: '#c4c6ce' };
/** Mặt nào in được dấu chân. */
const IN_DAU: Partial<Record<Mat, string>> = { cat: '#8a6a34', tuyet: '#7f9dbd', trang: '#55565f' };

const HAT = 200, DAU = 56, GIU = 14;
interface Hat { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; dai: number; to: number; nang: number; r: number; g: number; b: number; mo: number }

/** Một bể hạt dùng lại: mỗi hạt có cỡ và độ mờ riêng. */
class BeHat {
  readonly ve: T.Points<T.BufferGeometry, T.PointsMaterial>;
  private list: Hat[] = []; private ke = 0; private dang = false;
  constructor(private so: number) {
    this.ve = points(so, 1, T.NormalBlending) as T.Points<T.BufferGeometry, T.PointsMaterial>;
    this.ve.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(so * 4), 4));
    this.ve.geometry.setAttribute('co', new T.BufferAttribute(new Float32Array(so), 1));
    this.ve.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float co;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * co;'); };
    this.ve.visible = false;
  }
  them(h: Hat) { this.list[this.ke] = h; this.ke = (this.ke + 1) % this.so; this.dang = true; }
  update(dt: number) {
    if (!this.dang) return;
    const g = this.ve.geometry, p = g.getAttribute('position'), c = g.getAttribute('color'), k = g.getAttribute('co'); this.dang = false;
    this.list.forEach((h, i) => {
      if (h.t >= h.dai) { k.setX(i, 0); p.setXYZ(i, 0, -999, 0); return; }
      this.dang = true; h.t += dt;
      const f = Math.min(1, h.t / h.dai), can = Math.exp(-2.6 * dt);
      h.vx *= can; h.vz *= can; h.vy = h.vy * can - h.nang * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
      p.setXYZ(i, h.x, h.y, h.z); c.setXYZW(i, h.r, h.g, h.b, h.mo * (1 - f) * Math.min(1, f * 8 + 0.3)); k.setX(i, h.to * (h.nang > 2 ? 1 - f * 0.5 : 0.5 + f * 0.9));
    });
    p.needsUpdate = c.needsUpdate = k.needsUpdate = true; this.ve.visible = this.dang;
  }
}

/** Bụi bước chân, dấu chân trên cát và tuyết, nước bắn, tia lửa lúc va quẹt. */
export class DauChan {
  readonly group = new T.Group();
  private bui = new BeHat(HAT);
  private lua = new BeHat(90);
  private dau: T.InstancedMesh; private vet: { m: T.Matrix4; t: number }[] = []; private ke = 0;
  private c = new T.Color(); private o = new T.Object3D(); private m = new T.Matrix4();

  constructor(private world: World) {
    const g = new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2).scale(0.15, 1, 0.29);
    this.dau = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), DAU);
    this.dau.frustumCulled = false; this.dau.count = 0; this.dau.setColorAt(0, this.c.set('#ffffff')); // có sẵn màu từ đầu, kẻo dấu chân đầu tiên bắt card dịch lại vật liệu
    this.group.add(this.bui.ve, this.lua.ve, this.dau);
  }

  mat(x: number, y: number, z: number): Mat {
    const w = this.world, r = y > CAO_VU_TRU ? 'mat-trang' : regionAt(x, z)?.id;
    if (y > CAO_VU_TRU) return 'trang';
    if (y < matNuoc(x, z) - 0.05) return 'nuoc';
    if (deckAt(w.map, x, z)) return 'go';
    if (w.room({ x, z }) || y - w.height(x, z) > 0.12 || onPavement(x, z)) return 'cung';
    if (r === 'dinh-tuyet' && y > 11) return 'tuyet';
    if (r === 'doi-cat' || (r === 'pho-bien' && x < -872) || (r !== 'lang' && y < 1.5)) return 'cat';
    return 'co';
  }

  private phun(n: number, x: number, y: number, z: number, mau: string, o: { toa: number; len: number; to: number; dai: number; nang?: number; mo?: number; vx?: number; vz?: number; lua?: boolean }) {
    this.c.set(mau);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = o.toa * (0.4 + Math.random() * 0.8), sang = 0.9 + Math.random() * 0.12;
      (o.lua ? this.lua : this.bui).them({ x: x + Math.sin(a) * 0.08, y, z: z + Math.cos(a) * 0.08, vx: Math.sin(a) * v + (o.vx ?? 0), vz: Math.cos(a) * v + (o.vz ?? 0), vy: o.len * (0.5 + Math.random() * 0.8), t: 0, dai: o.dai * (0.7 + Math.random() * 0.6), to: o.to * (0.7 + Math.random() * 0.6), nang: o.nang ?? 0.6, r: this.c.r * sang, g: this.c.g * sang, b: this.c.b * sang, mo: o.mo ?? 0.5 });
    }
  }

  /** Một bước chân; `ben` là 0 hoặc 1. Trả về loại mặt đất để phát tiếng. */
  buoc(x: number, y: number, z: number, heading: number, ben: number, v: number): Mat {
    const n = ben ? 0.1 : -0.1, px = x + Math.cos(heading) * n, pz = z - Math.sin(heading) * n, mat = this.mat(x, y, z), chay = v > 6, bx = -Math.sin(heading), bz = -Math.cos(heading);
    if (mat === 'nuoc') this.phun(chay ? 9 : 5, px, matNuoc(x, z) + 0.05, pz, MAU.nuoc, { toa: chay ? 1.5 : 0.8, len: chay ? 3.2 : 1.9, to: 0.13, dai: 0.5, nang: 9, mo: 0.8 });
    else if (chay || mat === 'cat' || mat === 'tuyet' || mat === 'trang') this.phun(mat === 'cung' || mat === 'go' ? 1 : chay ? 4 : 2, px + bx * 0.1, y + 0.07, pz + bz * 0.1, MAU[mat], { toa: 0.45, len: 0.75, to: chay ? 0.4 : 0.26, dai: 0.55, mo: mat === 'cung' || mat === 'go' ? 0.22 : 0.42, vx: bx * v * 0.12, vz: bz * v * 0.12 });
    const vet = IN_DAU[mat]; if (vet) this.in(px, y, pz, heading, vet);
    return mat;
  }
  private in(x: number, y: number, z: number, heading: number, mau: string) {
    const w = this.world, e = 0.25, h = (dx: number, dz: number) => w.floor(x + dx, z + dz, y + 0.7), o = this.o;
    // Dấu chân nằm sát theo mặt dốc.
    const up = new T.Vector3(h(-e, 0) - h(e, 0), 2 * e, h(0, -e) - h(0, e)).normalize();
    o.position.set(x, h(0, 0) + 0.025, z); o.quaternion.setFromUnitVectors(o.up, up).multiply(new T.Quaternion().setFromAxisAngle(o.up, heading)); o.scale.setScalar(1); o.updateMatrix();
    this.vet[this.ke] = { m: o.matrix.clone(), t: 0 }; this.dau.setColorAt(this.ke, this.c.set(mau)); this.dau.instanceColor!.needsUpdate = true; this.ke = (this.ke + 1) % DAU;
  }

  /** Tiếp đất, `luc` là tốc độ rơi. */
  dap(x: number, y: number, z: number, luc: number) { const mat = this.mat(x, y, z), k = Math.min(1, luc / 14); if (mat === 'nuoc') this.phun(16, x, matNuoc(x, z) + 0.05, z, MAU.nuoc, { toa: 2, len: 4, to: 0.16, dai: 0.6, nang: 9, mo: 0.85 }); else this.phun(5 + Math.round(k * 12), x, y + 0.08, z, MAU[mat], { toa: 1.4 + k * 2, len: 0.7, to: 0.45 + k * 0.25, dai: 0.65, mo: 0.42 }); return mat; }
  /** Đang chạy mà hãm hoặc quay ngoắt: gót cày một vệt bụi. */
  truot(x: number, y: number, z: number, vx: number, vz: number) { const mat = this.mat(x, y, z); this.phun(1, x, y + 0.06, z, MAU[mat], { toa: 0.4, len: 0.8, to: 0.42, dai: 0.55, mo: 0.35, vx: vx * 0.35, vz: vz * 0.35 }); }
  /** Người va vào tường hay vào nhau. */
  cham(x: number, y: number, z: number, luc: number) { this.phun(4 + Math.min(8, Math.round(luc)), x, y, z, '#fff3cf', { toa: 1.3, len: 1.1, to: 0.26, dai: 0.4, mo: 0.6 }); }
  /** Xe quẹt, húc: tia lửa và khói bụi. */
  xe(x: number, y: number, z: number, luc: number) {
    const k = Math.min(1, luc / 20);
    this.phun(6 + Math.round(k * 26), x, y, z, '#ffc233', { lua: true, toa: 2.5 + k * 5, len: 2.5 + k * 3, to: 0.24, dai: 0.55, nang: 10, mo: 1 });
    this.phun(3 + Math.round(k * 9), x, y, z, '#b9b3a8', { toa: 1.2 + k, len: 1.3, to: 0.8 + k * 0.6, dai: 0.9, nang: -0.4, mo: 0.35 });
  }

  /** Khói từ nắp máy: `k` càng lớn khói càng đen và dày. */
  khoi(x: number, y: number, z: number, k: number, vx = 0, vz = 0) { this.phun(k > 0.9 ? 2 : 1, x, y, z, k > 0.7 ? '#2a2826' : k > 0.35 ? '#6b6864' : '#d6d3cc', { toa: 0.35, len: 1.9, to: 0.9 + k * 1.1, dai: 1.5 + k * 0.6, nang: -0.9, mo: 0.3 + k * 0.25, vx, vz }); }
  /** Xe lao xuống nước: cột nước bắn cao rồi rơi xuống. */
  toe(x: number, y: number, z: number, co: number) { for (const [n, toa, len, to] of [[26, 2 + co, 8, 0.42], [22, 4 + co, 4.5, 0.3], [14, 1.4 + co, 2, 1.1]] as const) this.phun(n, x, y + 0.1, z, MAU.nuoc, { toa, len, to, dai: 1.1, nang: 9, mo: 0.85 }); }
  /** Bọt khí nổi lên chỗ xe chìm. */
  bot(x: number, y: number, z: number) { this.phun(2, x, y, z, MAU.nuoc, { toa: 0.5, len: 0.5, to: 0.3, dai: 0.8, nang: 0.6, mo: 0.7 }); }

  /** `light` là màu ánh sáng chung, để bụi ban đêm không tự phát sáng. */
  update(dt: number, light: T.Color) {
    this.bui.ve.material.color.copy(light); this.bui.update(dt); this.lua.update(dt);
    if (!this.vet.length) return;
    let con = false;
    this.vet.forEach((v, i) => { v.t += dt; const k = v.t > GIU ? 0 : Math.min(1, (GIU - v.t) / 3); if (k > 0) con = true; this.dau.setMatrixAt(i, this.m.copy(v.m).scale(this.o.scale.setScalar(Math.max(0.0001, k)))); });
    this.dau.count = con ? this.vet.length : 0; this.dau.instanceMatrix.needsUpdate = true;
  }
}
