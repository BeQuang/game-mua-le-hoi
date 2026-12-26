import * as T from 'three';
import { BAN_BE, PHO_BAN_BE, SO_NGUOI, choNguoi, oBanBe } from '../shared/ban-be';
import type { Item } from '../shared/xay-dung';
import type { Thing } from '../village/Village';
import { vanDuong } from '../world/ChatLieu';
import { Kind, night, soloMesh } from '../world/DaiLuc';
import { PhoHang } from '../world/ThuongHieu';
import type { Place, TroNho } from './KhuVui';
import { KhoNguoi, type NguoiThat } from './NguoiThat';
import type { TheGioi } from './TheGioi';

const KHOA = 'lang-mua-hoi.pho-ban-be', Y = BAN_BE.y, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3();
const CHAO = ['Ủa, bạn cũng tới đây hả? Vui ghê!', 'Trên này mát quá trời.', 'Đi một vòng phố rồi ghé quán nước nha.', 'Chụp chung tấm hình đi, bấm C đó.', 'Lâu quá mới gặp, khoẻ không?', 'Quán đằng kia mới mở, ghé thử chưa?', 'Đứng đây ngắm mây hoài không chán.', 'Hôm nay trời đẹp ghê ha.'];

/**
 * PHỐ BẠN BÈ: hòn đảo mây riêng, nơi các nhân vật thật đứng chơi và dạo phố.
 * Tắt ở Cài đặt thì không vào được và không tải gì cả. Mô hình nằm trên mạng, chỉ tải khi đang ở trên đảo.
 */
export class PhoBanBe implements TroNho {
  readonly places: Place[] = [];
  readonly busy = false;
  readonly group = new T.Group();
  private kho: KhoNguoi;
  private pho?: PhoHang;
  private do: Kind[] = [];
  private ve: { x: number; z: number; h: number } | null = null;
  private xaLau = 0;
  private noi = 0;
  private frustum = new T.Frustum();
  private ball = new T.Sphere();
  private ro = new Set<NguoiThat>();
  /** Mức đồ hoạ và nơi vẽ, do `main.ts` đưa vào. */
  muc = 2;
  may!: () => { renderer: T.WebGLRenderer; scene: T.Scene; camera: T.Camera };
  constructor(private w: TheGioi) { this.kho = new KhoNguoi(() => this.may()); this.group.visible = false; w.group.add(this.group); }

  get bat() { return localStorage.getItem(KHOA) !== 'tat'; }
  set bat(v: boolean) { localStorage.setItem(KHOA, v ? 'bat' : 'tat'); if (!v) { if (this.dangO) this.ra(); else this.kho.don(); } }
  get dangO() { return oBanBe(this.w.d.player.pos.y) && Math.hypot(this.w.d.player.pos.x - BAN_BE.x, this.w.d.player.pos.z - BAN_BE.z) < BAN_BE.r + 14; }

  vao() {
    const w = this.w, { ui, player } = w.d;
    if (!this.bat) return ui.toast('Phố Bạn Bè đang tắt. Bật lại trong Cài đặt nha.');
    if (this.dangO) return ui.toast('Bạn đang ở Phố Bạn Bè rồi.');
    if (w.busyNow) return ui.toast('Đang dở việc, xong rồi hãy đi.');
    if (w.duoi.stars > 0) return ui.toast('Công an đang đuổi, chưa đi được đâu.');
    const p = player.pos; this.ve = p.y < 200 ? { x: p.x, z: p.z, h: player.body.heading } : null;
    w.fade('Lên Phố Bạn Bè', () => { this.dung(); this.kho.lai(); w.warp(BAN_BE.x, BAN_BE.z + 20.5, Math.PI, Y + 1); player.pos.copy(player.body); ui.toast('Bạn bè đang tới từng người một. Lại gần để chào, tới cổng để về.', 5); return this.nguoiDau(); });
  }
  /** Chờ người đầu tiên vẽ xong sau màn đen: lần đầu card phải dịch chương trình vẽ da, tóc, vải nên khựng một nhịp. */
  private nguoiDau() { return new Promise<void>((r) => { const xem = () => { const n = this.kho.co.values().next().value; if (this.kho.loi || !this.dangO || (n && n.moi <= 0)) setTimeout(r, 250); else setTimeout(xem, 50); }; setTimeout(xem, 100); }); }
  /** Dựng sẵn lúc mở game để card làm nóng chung một lượt. */
  chuan() { if (this.bat) this.dung(); }
  ra() { const w = this.w, v = this.ve ?? { x: 0, z: 22, h: Math.PI }; w.fade('Về lại mặt đất', () => { w.warp(v.x, v.z, v.h); if (!this.bat) this.kho.don(); }); }

  /** Dựng đảo khi có khách lần đầu. */
  private dung() {
    if (this.pho) return;
    const { collision } = this.w.d.world, R = BAN_BE.r, g = this.group, nen = (r: number, y: number, mau: string, van: 'gach-via' | 'co') => { const m = new T.Mesh(new T.CircleGeometry(r, 72).rotateX(-Math.PI / 2).translate(BAN_BE.x, Y + y, BAN_BE.z), vanDuong(new T.MeshLambertMaterial({ color: mau }), van)); m.receiveShadow = true; g.add(m); };
    nen(R + 14, -0.02, '#5f8f3f', 'co'); nen(R + 5.4, 0, '#c9c2b2', 'gach-via'); nen(6.2, 0.012, '#b9b0a0', 'gach-via');
    // Thân đảo: khối đá thuôn xuống dưới, lởm chởm.
    const da = new T.ConeGeometry(R + 14, 46, 48, 7).rotateX(Math.PI).translate(BAN_BE.x, Y - 23.05, BAN_BE.z), p = da.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > Y - 1) continue; const a = Math.atan2(p.getX(i) - BAN_BE.x, p.getZ(i) - BAN_BE.z), k = 1 + 0.16 * Math.sin(a * 5 + y * 0.3) + 0.1 * Math.sin(a * 11 - y * 0.7); p.setX(i, BAN_BE.x + (p.getX(i) - BAN_BE.x) * k); p.setZ(i, BAN_BE.z + (p.getZ(i) - BAN_BE.z) * k); }
    da.computeVertexNormals(); g.add(new T.Mesh(da, new T.MeshLambertMaterial({ color: '#7c7264', flatShading: true })));
    // Dãy phố vòng quanh quảng trường, mặt tiền quay vào giữa.
    const items: Item[] = PHO_BAN_BE.map(([a, m]) => ({ m, x: BAN_BE.x + Math.sin(a) * R, y: Y, z: BAN_BE.z + Math.cos(a) * R, ry: a + Math.PI, s: 1 }));
    for (const i of items) collision.addBox(i.x, i.z, 5.8, 9, i.ry, Y + 9, false, Y - 1);
    this.pho = new PhoHang(items); g.add(this.pho.group);
    // Đài phun nước, cây, đèn, ghế ngồi.
    const dat = (m: string, x: number, z: number, ry = 0, s = 1, tint?: string) => { const q = soloMesh(m, tint); q.position.set(BAN_BE.x + x, Y, BAN_BE.z + z); q.rotation.y = ry; q.scale.setScalar(s); g.add(q); };
    dat('dai-phun', 0, 0); collision.addCircle(BAN_BE.x, BAN_BE.z, 4.9, Y + 6, Y - 1);
    const vong = (m: string, n: number, r: number, lech: number, o: Partial<Item>, can = 0, xoay = 0) => {
      const ds = Array.from({ length: n }, (_, i): Item => { const a = ((i + lech) / n) * Math.PI * 2; return { m, x: BAN_BE.x + Math.sin(a) * r, y: Y, z: BAN_BE.z + Math.cos(a) * r, ry: a + xoay, s: 1, ...o }; });
      if (can) for (const i of ds) collision.addCircle(i.x, i.z, can, Y + 5, Y - 1);
      const k = new Kind(m, ds, !!o.plant); this.do.push(k); g.add(...k.tam);
    };
    vong('cay-nhe-2', 9, 18.6, 0.75, { plant: true, s: 0.85 }, 0.35); vong('den-pho', 6, 17.6, 0.5, {}, 0.25, Math.PI); vong('ban-ghe-nhua', 9, 18.4, 0.3, { small: true }, 0.6); vong('phuong-nhe', 14, R + 9.6, 0.5, { plant: true, s: 1.15 });
    this.cong(24.5);
    // Mây bồng bềnh quanh chân đảo.
    const may = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, fog: false }), 90);
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = R + 24 + (i % 9) * 9, s = 7 + ((i * 7) % 5) * 2.4; may.setMatrixAt(i, M.compose(V.set(BAN_BE.x + Math.sin(a) * r, Y - 12 - ((i * 13) % 7) * 2.2, BAN_BE.z + Math.cos(a) * r), Q.identity(), S.set(s * 1.5, s * 0.55, s))); }
    may.frustumCulled = false; g.add(may);
  }

  /** Cổng phố: hai trụ, hai lớp mái và tấm biển tên đọc được từ cả hai phía. */
  private cong(z: number) {
    const go = new T.MeshLambertMaterial({ color: '#8c2f24' }), mai = new T.MeshLambertMaterial({ color: '#2f6f66' }), da = new T.MeshLambertMaterial({ color: '#b8b0a2' }), g = new T.Group();
    const hop = (m: T.Material, w: number, h: number, d: number, x: number, y: number) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, 0); q.castShadow = q.receiveShadow = true; g.add(q); };
    for (const x of [-4.6, 4.6]) { hop(da, 1.1, 0.7, 1.1, x, 0.35); hop(go, 0.62, 5, 0.62, x, 3.2); hop(mai, 1.7, 0.22, 1.7, x, 5.8); this.w.d.world.collision.addCircle(BAN_BE.x + x, BAN_BE.z + z, 0.6, Y + 6, Y - 1); }
    hop(go, 9, 0.32, 0.4, 0, 4.1); hop(go, 9, 0.32, 0.4, 0, 5.75); hop(mai, 8.4, 0.24, 1.7, 0, 6.35); hop(mai, 6.8, 0.24, 1.1, 0, 6.6);
    const v = document.createElement('canvas'); v.width = 1024; v.height = 192; const c = v.getContext('2d')!;
    c.fillStyle = '#5c1a14'; c.fillRect(0, 0, 1024, 192); c.strokeStyle = '#e8c36a'; c.lineWidth = 8; c.strokeRect(12, 12, 1000, 168);
    c.fillStyle = '#ffe3a0'; c.font = '700 112px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Phố Bạn Bè', 512, 102);
    const anh = new T.CanvasTexture(v); anh.colorSpace = T.SRGBColorSpace; anh.anisotropy = 4; const bien = new T.MeshLambertMaterial({ map: anh });
    for (const k of [0, 1]) { const q = new T.Mesh(new T.PlaneGeometry(6.9, 1.3), bien); q.position.set(0, 4.93, k ? -0.12 : 0.12); q.rotation.y = k * Math.PI; g.add(q); }
    g.position.set(BAN_BE.x, Y, BAN_BE.z + z); this.group.add(g);
  }

  things(): Thing[] {
    if (!this.dangO) return [];
    const p = this.w.d.player.pos, ra: Thing[] = [], cx = BAN_BE.x, cz = BAN_BE.z + 23.5;
    if (Math.hypot(p.x - cx, p.z - cz) < 5) ra.push({ x: cx, z: cz, reach: 5, weight: 2, label: 'Về lại mặt đất', act: () => this.ra() });
    for (const n of this.kho.co.values()) { const o = n.o.position; if (Math.hypot(o.x - p.x, o.z - p.z) < 2.6) ra.push({ x: o.x, z: o.z, reach: 2.6, label: 'Chào', act: () => { n.vayLuc = 3.04; this.w.d.sound.talk(); this.w.shout(CHAO[(n.i + this.noi++) % CHAO.length], n.o.position); } }); }
    return ra;
  }
  hook() { return false; }
  hud() { if (!this.dangO) return null; const n = this.kho.so, can = this.can; return this.kho.loi || (n < can ? `Phố Bạn Bè · ${n}/${can} người đã tới` : null); }
  /** Máy yếu thì mời ít người hơn cho đỡ tốn bộ nhớ card. */
  private get can() { return [10, 20, SO_NGUOI][this.muc]; }

  update(dt: number, time: number) {
    const o = this.dangO; this.group.visible = o;
    if (!o) { if (this.kho.so && (this.xaLau += dt) > 60) this.kho.don(); return; }
    this.xaLau = 0; this.dung();
    const { player, view } = this.w.d, p = player.pos, cam = view.camera, b = player.body;
    // Không để ai rơi khỏi mép đảo.
    const dx = b.x - BAN_BE.x, dz = b.z - BAN_BE.z, d = Math.hypot(dx, dz), mep = BAN_BE.r + 11; if (d > mep) { b.x = BAN_BE.x + (dx / d) * mep; b.z = BAN_BE.z + (dz / d) * mep; }
    this.frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.pho!.update(cam.position, this.frustum, 1, this.ball); for (const k of this.do) k.update(cam.position, this.frustum, 1, this.ball);
    this.kho.goi(Array.from({ length: this.can }, (_, i) => i), (n) => { const c = choNguoi(n.i); n.o.position.set(c.x + (c.vong ? Math.sin(n.goc) * c.vong : 0), Y, c.z + (c.vong ? Math.cos(n.goc) * c.vong : 0)); this.group.add(n.o); });
    const ds = [...this.kho.co.values()].map((n) => ({ n, xa: n.o.position.distanceTo(cam.position) })).sort((a, q) => a.xa - q.xa), toiDa = [4, 6, 9][this.muc]; let ro = 0;
    for (const { n, xa } of ds) {
      const c = choNguoi(n.i), v = n.o.position, kx = p.x - v.x, kz = p.z - v.z, gan = Math.hypot(kx, kz);
      if (c.vong) {
        // Đang dạo mà gặp khách trước mặt hoặc người khác chắn đường thì dừng lại.
        const s = Math.sign(c.toc), tx = Math.cos(n.goc) * s, tz = -Math.sin(n.goc) * s, chan = gan < 2.2 || ds.some((q) => { const e = q.n.o.position, ex = e.x - v.x, ez = e.z - v.z; return q.n !== n && ex * tx + ez * tz > 0 && Math.hypot(ex, ez) < 1.1 && (q.n.i < n.i || !choNguoi(q.n.i).vong); });
        n.v += ((chan ? 0 : Math.abs(c.toc)) - n.v) * Math.min(1, dt * 4); n.goc += (s * n.v * dt) / c.vong; v.set(c.x + Math.sin(n.goc) * c.vong, Y, c.z + Math.cos(n.goc) * c.vong);
        n.quay(gan < 2.6 && n.v < 0.2 ? Math.atan2(kx, kz) : Math.atan2(tx, tz), dt);
      } else n.quay(gan < 3.4 ? Math.atan2(kx, kz) : c.huong, dt);
      if (gan < 3 && n.vayLuc < -14) n.vayLuc = 3.04;
      // Đủ nét chỉ cho vài người gần nhất; ra xa thêm một đoạn mới đổi lại, khỏi nhấp nháy.
      const moi = n.moi-- > 0, net = moi || (ro < toiDa && xa < (this.ro.has(n) ? 11.5 : 10)); if (net) { ro++; this.ro.add(n); } else this.ro.delete(n);
      const thay = this.frustum.intersectsSphere(this.ball.set(V.set(v.x, Y + 0.9, v.z), 1.4)); n.net(net, moi || xa < 18); n.dem(night.value); n.o.visible = moi || ((thay || xa < 18) && !(Math.hypot(cam.position.x - v.x, cam.position.z - v.z) < 0.55 && cam.position.y < Y + 2.1)); // máy quay lọt vào người thì giấu người đó if (n.o.visible) n.chay(dt, xa, net, cam.position);
    }
    void time;
  }
}
