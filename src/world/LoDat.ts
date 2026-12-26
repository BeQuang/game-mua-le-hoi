import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { QUY_HOACH, type Lo } from '../data/quy-hoach';
import { bigHeight } from '../shared/dia-hinh';
import { vanDuong } from './ChatLieu';

const GAN = 170, XA = 280, COT = 2, O_RONG = 512, O_CAO = 128;

/** Các lô đất chờ xây: viền bó vỉa, bảng tên; lô nào có file .glb thì tải khi tới gần và bỏ khi đi xa. */
export class LoDat {
  readonly group = new T.Group();
  private co = new Map<Lo, T.Object3D | 'dang-tai' | 'hong'>();
  private bang?: T.MeshBasicMaterial;
  private nghi = 0;
  private tai: GLTFLoader;
  /** Ảnh bề mặt dùng chung giữa các mô hình trong kho, đếm số nơi đang dùng. */
  private anh = new Map<string, { t: T.Texture; so: number }>();

  constructor() {
    // Mô hình trong kho BlenderAI trỏ ảnh kiểu ../../../chat-lieu/go-mau.jpg: tìm ảnh đó ngay trong public/mo-hinh/.
    const noi = new T.LoadingManager(); noi.setURLModifier((u) => u.replace(/^(?!blob:|data:).*\/(?:\.\.\/)+/, `${import.meta.env.BASE_URL}mo-hinh/`));
    this.tai = new GLTFLoader(noi);
    const trong = QUY_HOACH.filter((l) => !l.mau), p: number[] = [], c: number[] = [];
    const hop = (l: Lo, u: number, v: number, w: number, d: number, y0: number, y1: number, mau: string) => {
      const g = new T.BoxGeometry(w, y1 - y0, d).toNonIndexed(), a = g.getAttribute('position'), co = Math.cos(l.ry), si = Math.sin(l.ry), nen = bigHeight(l.x, l.z), k = new T.Color(mau);
      for (let i = 0; i < a.count; i++) { const x = a.getX(i) + u, z = a.getZ(i) + v; p.push(l.x + x * co + z * si, nen + a.getY(i) + (y0 + y1) / 2, l.z - x * si + z * co); c.push(k.r, k.g, k.b); }
      g.dispose();
    };
    for (const l of trong) {
      const W = l.w / 2, D = l.d / 2;
      for (const s of [-1, 1]) { hop(l, 0, s * D, l.w, 0.3, -0.6, 0.14, '#b9b4a8'); hop(l, s * W, 0, 0.3, l.d, -0.6, 0.14, '#b9b4a8'); hop(l, s * 1.75, D - 1.6, 0.12, 0.12, -0.3, 2.9, '#5b5f63'); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) hop(l, a * W, b * D, 0.34, 0.34, -0.5, 0.75, '#e6e2d6');
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const vien = new T.Mesh(g, vanDuong(new T.MeshLambertMaterial({ vertexColors: true }), 'be-tong')); vien.receiveShadow = true;
    this.group.add(vien, this.bien(trong));
  }

  /** Mọi bảng tên chung một ảnh và một lần vẽ. */
  private bien(ds: Lo[]) {
    const hang = Math.ceil(ds.length / COT), v = document.createElement('canvas'); v.width = COT * O_RONG; v.height = hang * O_CAO;
    const b = v.getContext('2d')!, p: number[] = [], uv: number[] = [], chu = 'system-ui, "Segoe UI", sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle';
    ds.forEach((l, i) => {
      const x = (i % COT) * O_RONG, y = Math.floor(i / COT) * O_CAO;
      b.fillStyle = '#1f5a46'; b.fillRect(x, y, O_RONG, O_CAO); b.strokeStyle = '#e9dcb8'; b.lineWidth = 5; b.strokeRect(x + 8, y + 8, O_RONG - 16, O_CAO - 16);
      b.fillStyle = '#ffffff'; let co = 50; do b.font = `700 ${co}px ${chu}`; while (b.measureText(l.ten).width > O_RONG - 50 && (co -= 3) > 20); b.fillText(l.ten, x + O_RONG / 2, y + 50);
      b.fillStyle = '#e9dcb8'; b.font = `500 24px ${chu}`; b.fillText(`Lô ${l.id.toUpperCase()} · ${l.w} × ${l.d} m · chờ xây`, x + O_RONG / 2, y + 96);
      const u0 = x / v.width, u1 = (x + O_RONG) / v.width, v1 = 1 - y / v.height, v0 = 1 - (y + O_CAO) / v.height, c = Math.cos(l.ry), s = Math.sin(l.ry), nen = bigHeight(l.x, l.z);
      const dinh = (a: number, h: number, d: number) => [l.x + a * c + (l.d / 2 - 1.6 + d) * s, nen + h, l.z - a * s + (l.d / 2 - 1.6 + d) * c];
      for (const m of [1, -1]) { const q = [dinh(-1.9 * m, 1.75, 0.08 * m), dinh(1.9 * m, 1.75, 0.08 * m), dinh(1.9 * m, 2.7, 0.08 * m), dinh(-1.9 * m, 2.7, 0.08 * m)], t = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); uv.push(...t[k]); } }
    });
    const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    this.bang = new T.MeshBasicMaterial({ map: t });
    return new T.Mesh(g, this.bang);
  }

  update(at: T.Vector3, sang: T.Color) {
    this.bang?.color.copy(sang).multiplyScalar(0.85);
    if (this.nghi-- > 0) return;
    this.nghi = 20;
    for (const l of QUY_HOACH) {
      if (!l.mau) continue;
      const d = Math.hypot(at.x - l.x, at.z - l.z), o = this.co.get(l);
      if (!o && d < GAN) { this.co.set(l, 'dang-tai'); this.tai.loadAsync(`${import.meta.env.BASE_URL}mo-hinh/${l.mau}`).then((g) => this.dat(l, g.scene), (e) => { console.warn(`Không tải được mô hình ${l.mau}`, e); this.co.set(l, 'hong'); }); }
      if (o instanceof T.Object3D && d > XA) { this.co.delete(l); this.boDi(o); }
    }
  }
  /** Đặt giữa lô, chân chạm đất, to quá thì thu cho vừa. */
  private dat(l: Lo, o: T.Object3D) {
    const h = new T.Box3().setFromObject(o), s = h.getSize(new T.Vector3()), k = Math.min(1, l.w / Math.max(s.x, 0.01), l.d / Math.max(s.z, 0.01)), g = new T.Group();
    o.position.sub(new T.Vector3((h.min.x + h.max.x) / 2, h.min.y, (h.min.z + h.max.z) / 2)); g.add(o); g.scale.setScalar(k); g.rotation.y = l.ry; g.position.set(l.x, bigHeight(l.x, l.z) + 0.02, l.z);
    g.traverse((m) => { if (m instanceof T.Mesh) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); for (const v of [m.material].flat()) this.sua(v); } });
    this.group.add(g); this.co.set(l, g);
  }

  /** Game không có ảnh phản chiếu nên kim loại thuần sẽ đen: hạ bớt; ảnh trùng tên thì dùng chung một bản. */
  private sua(v: T.Material) {
    if (v.userData.xong) return;
    v.userData.xong = true;
    if (v instanceof T.MeshStandardMaterial) v.metalness = Math.min(v.metalness, 0.25);
    for (const [k, t] of Object.entries(v)) {
      if (!(t instanceof T.Texture) || !t.name.includes('/')) continue;
      const ma = `${t.name}|${t.colorSpace}|${t.repeat.x}|${t.repeat.y}`, a = this.anh.get(ma) ?? { t, so: 0 };
      a.so++; this.anh.set(ma, a); t.userData.ma = ma;
      if (a.t !== t) Object.assign(v, { [k]: a.t });
    }
  }

  /** Gỡ khỏi cảnh và trả lại bộ nhớ đồ hoạ. */
  private boDi(o: T.Object3D) {
    o.removeFromParent();
    const vl = new Set<T.Material>();
    o.traverse((m) => { if (m instanceof T.Mesh) { m.geometry.dispose(); for (const v of [m.material].flat()) vl.add(v); } });
    for (const v of vl) {
      for (const t of Object.values(v)) {
        if (!(t instanceof T.Texture)) continue;
        const a = this.anh.get(t.userData.ma);
        if (!a) t.dispose(); else if (--a.so <= 0) { a.t.dispose(); this.anh.delete(t.userData.ma); }
      }
      v.dispose();
    }
  }
}
