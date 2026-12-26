import * as T from 'three';
import { PARKED, TRAFFIC, XE, type XeId } from '../data/xe';
import { CROSS, ROAD, SEA } from '../data/the-gioi';
import { Person, type Look } from '../entities/Person';
import type { Circle } from '../shared/Collision';
import { coMau } from '../core/models';
import { field, inVillage, ROAD_LIFT, type Road } from '../shared/dia-hinh';
import { dang, matNuoc } from '../shared/lut';
import { bietHu, buocChim, conSuc, giayNoi, satThuong, type Chim } from '../shared/hu-xe';
import { angle, newXe, stepXe, type XeBody, type XeEvent, type XeInput } from '../shared/xe';
import { soloMesh } from './DaiLuc';
import type { World } from './World';
import { MonHang } from './ThuongHieu';
import { HANG } from '../data/thuong-hieu';
import { hangXe } from '../shared/pho-hang';

const pick = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
export const RIDERS: Look[] = [
  { top: '#4dabf7', bottom: '#33405c', hat: 'bao-hiem', hatColor: '#f4f4f0' }, { top: '#e8590c', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#2f7fd6' },
  { top: '#f2f0ea', bottom: '#3b2f4a', hat: 'bao-hiem', hatColor: '#d9483b', hair: 'dai' }, { top: '#5c9f4a', bottom: '#4a3a2a', hat: 'non' }, { top: '#8a6fd0', bottom: '#2b2b38', hat: 'bao-hiem', hatColor: '#ffb02e' },
];

/** Một chiếc xe nhìn thấy được: thân, bánh quay, cánh quạt, người lái nếu có. */
export class Xe {
  readonly root = new T.Group();
  readonly body: XeBody;
  /** Vật cản để người và xe khác không đi xuyên qua. */
  readonly circle: Circle;
  driver: Person | null = null;
  /** Xe tuần tra đang làm nhiệm vụ: không cho lên. */
  guard = false;
  private lamps: T.Mesh[] = [];
  private wheels: T.Group[] = [];
  private rotor?: T.Object3D;
  private chan: { dui: T.Group; cang: T.Group; gap: number }[] = [];
  private tay: T.Mesh[] = [];
  private roll = 0;
  /** Thân xe còn rung sau cú va, giảm dần về 0. */
  lac = 0;
  /** Độ bền: 100 là mới, 0 là chết máy. */
  ben = 100;
  /** Số giây từ lúc rớt xuống nước, dưới 0 là đang trên cạn. */
  chim = -1;
  /** Đang nổi, đang chìm hay đã nằm dưới đáy. */
  nuoc: Chim = 'noi';
  /** Đà còn lại sau khi bị xe khác húc. */
  private xo = { x: 0, z: 0, w: 0 };
  /** Hình gốc của thân xe trước khi móp, để sửa lại như mới. */
  private goc: { position: Float32Array; [ten: string]: T.TypedArray } | null = null;
  private get mau() { return this.mon ? 'aMau' : 'color'; }
  private hull: T.Mesh;
  /** Xe thương hiệu: thân, bánh, mức gần xa. Bỏ trống là xe của riêng game (xe lam, xích lô, thuyền...). */
  private mon?: MonHang;
  readonly home: { x: number; z: number; ry: number };
  constructor(readonly id: XeId, x: number, z: number, ry: number, private world: World, public tint: string = pick(hangXe(id)?.map((k) => HANG[k].mau[0]) ?? XE[id].paint ?? ['#ffffff'])) {
    const s = XE[id];
    this.home = { x, z, ry };
    this.body = newXe(id, x, z, ry, world.map);
    const ds = hangXe(id);
    if (ds) {
      // Màu trùng màu hãng nào thì ra xe hãng đó; màu khác thì chọn hãng theo màu, để máy nào nhìn cũng ra cùng một chiếc.
      const dung = ds.find((k) => HANG[k].mau[0] === tint), so = [...tint].reduce((a, c) => a + c.charCodeAt(0), 0);
      this.mon = new MonHang(dung ?? ds[so % ds.length], dung === undefined ? tint : undefined); this.hull = this.mon.than; this.root.add(this.hull);
      for (const b of this.mon.banh) { const g = new T.Group(); g.position.set(...b.cho); g.add(b.m); this.wheels.push(g); this.root.add(g); }
    } else { this.hull = soloMesh(s.model, tint); this.root.add(this.hull); }
    if (!ds) for (const [wx, wy, wz] of s.wheels?.at ?? []) { const g = new T.Group(), w = soloMesh(s.wheels!.model); g.position.set(wx, wy, wz); g.add(w); this.wheels.push(g); this.root.add(g); }
    const kh = s.khop ?? { x: 0.175, y: 1.08, truoc: 0.62, sau: -0.68, goi: 0.5 }; if (s.chan) for (const [x, z] of [[kh.x, kh.truoc], [-kh.x, kh.truoc], [kh.x, kh.sau], [-kh.x, kh.sau]]) { const dui = new T.Group(), cang = new T.Group(); dui.position.set(x, kh.y, z); cang.position.y = -kh.goi; const sau = z < 0 && coMau(`${s.chan}-cang-sau`) ? '-sau' : ''; dui.add(soloMesh(`${s.chan}-dui${sau}`), cang); cang.add(soloMesh(`${s.chan}-cang${sau}`)); /* Khuỷu nhượng ở chân sau gập ngược chiều đầu gối chân trước. */ this.chan.push({ dui, cang, gap: sau ? -0.75 : 1 }); this.root.add(dui); }
    for (const z of s.cheo ?? []) for (const b of [-1, 1]) { const m = soloMesh(b < 0 ? 'gn-cheo-t' : 'gn-cheo-p', tint); m.position.set(b * 0.27, 0.34, z); this.tay.push(m); this.root.add(m); }
    if (s.spin) { this.rotor = soloMesh(s.spin.model); this.rotor.position.set(...s.spin.at); this.root.add(this.rotor); }
    // Xe trên cạn chắn đúng theo chiều dài thân, khỏi đi xuyên qua đầu và đuôi xe; thuyền giữ vòng tròn để còn đứng được ở mép bến.
    const dai = s.way === 'nuoc' ? 0 : Math.max(0, s.long - s.half);
    this.circle = world.collision.addMover(x, z, s.half + (dai ? 0.08 : 0.3));
    if (dai) this.circle.dai = { l: dai, sin: Math.sin(ry), cos: Math.cos(ry) };
    this.circle.top = this.body.y + 2.2;
    this.root.rotation.order = 'YXZ';
    this.draw(0, 0);
  }
  get spec() { return XE[this.id]; }
  /** Đang có người điều khiển nên không tự cản chính mình. */
  solid(on: boolean) { this.circle.x = on ? this.body.x : 1e6; this.circle.z = on ? this.body.z : 1e6; this.circle.top = this.body.y + 2.2; const b = this.body, sin = Math.sin(b.heading), cos = Math.cos(b.heading); if (this.circle.dai) { this.circle.dai.sin = sin; this.circle.dai.cos = cos; } this.circle.vx = on ? sin * b.v : 0; this.circle.vz = on ? cos * b.v : 0; }
  /** Khoảng hở giữa thân hai xe, âm là đang đè lên nhau. */
  ho(o: Xe): number {
    const a = this.body, b = o.body, la = Math.max(0, this.spec.long - this.spec.half), lb = Math.max(0, o.spec.long - o.spec.half); let k = 1e9;
    const doan = (p: XeBody, l: number, x: number, z: number) => Math.hypot(...((t) => [x - p.x - Math.sin(p.heading) * t, z - p.z - Math.cos(p.heading) * t] as const)(Math.max(-l, Math.min(l, (x - p.x) * Math.sin(p.heading) + (z - p.z) * Math.cos(p.heading)))));
    for (const t of [-1, 0, 1]) k = Math.min(k, doan(b, lb, a.x + Math.sin(a.heading) * la * t, a.z + Math.cos(a.heading) * la * t), doan(a, la, b.x + Math.sin(b.heading) * lb * t, b.z + Math.cos(b.heading) * lb * t));
    return k - this.spec.half - o.spec.half;
  }
  /** Chỗ thân xe chạm vật cản gần đây nhất. */
  get cho() { const c = this.world.collision.vaXe; return c && Math.hypot(c.x - this.body.x, c.z - this.body.z) < this.spec.long + 1.5 ? c : null; }
  /** Loại và màu xe: thứ công an ghi lại khi truy tìm. */
  get dang() { return `${this.id} ${this.tint}`; }
  get bietHu() { return bietHu(this.id); }
  /** Xe hư nặng thì ì ra và lệch lái, chết máy thì chỉ còn trôi theo đà. */
  get suc() { return this.bietHu ? conSuc(this.ben) : 1; }
  get lechLai() { return this.bietHu && this.ben < 35 && Math.abs(this.body.v) > 5 ? (35 - this.ben) * 0.006 : 0; }

  /** Bị va ở điểm (x, z) với lực `luc`: mất độ bền và móp đúng chỗ đó. `san` là mức bền thấp nhất được phép tụt tới. */
  hu(x: number, z: number, luc: number, san = 0): number {
    const mat = Math.min(satThuong(this.id, luc), Math.max(0, this.ben - san));
    this.ben -= mat;
    if (this.bietHu && luc > 5) this.mop(x, z, luc);
    return mat;
  }
  /** Đẩy lõm vỏ xe quanh chỗ va, xước sơn. */
  private mop(x: number, z: number, luc: number) {
    const g = this.hull.geometry, b = this.body, s = this.spec, sin = Math.sin(b.heading), cos = Math.cos(b.heading), dx = x - b.x, dz = z - b.z;
    if (!this.goc) {
      // Tách riêng một bản đỉnh cho chiếc này, giữ nguyên kiểu số nhỏ gọn để chép và gửi lên card cho nhanh.
      const giu = (n: string) => { const a = g.getAttribute(n) as T.BufferAttribute, c = new T.BufferAttribute(a.array.slice() as T.TypedArray, a.itemSize, a.normalized); g.setAttribute(n, c); return a.array; };
      this.goc = { position: giu('position') as Float32Array, normal: giu('normal'), [this.mau]: giu(this.mau) };
    }
    const lx = Math.max(-s.half, Math.min(s.half, dx * cos - dz * sin)), lz = Math.max(-s.long, Math.min(s.long, dx * sin + dz * cos)), nl = Math.hypot(lx / s.half, lz / s.long) || 1, nx = -lx / s.half / nl, nz = -lz / s.long / nl;
    const P = g.getAttribute('position') as T.BufferAttribute, N = g.getAttribute('normal') as T.BufferAttribute, C = g.getAttribute(this.mau) as T.BufferAttribute, o = this.goc.position, R = Math.min(1.5, 0.6 + luc * 0.035) * (s.half < 0.7 ? 0.6 : 1), sau = Math.min(0.5, 0.06 + luc * 0.022) * (s.half < 0.7 ? 0.5 : 1);
    for (let i = 0; i < P.count; i++) {
      const ox = o[i * 3], oy = o[i * 3 + 1], oz = o[i * 3 + 2], ex = ox - lx, ey = (oy - 0.75) * 0.6, ez = oz - lz, d2 = ex * ex + ey * ey + ez * ez;
      if (d2 > R * R) continue; // so bình phương trước: phần lớn đỉnh nằm ngoài chỗ móp
      const d = Math.sqrt(d2);
      // Các đỉnh trùng chỗ phải dời như nhau, nên độ nhăn tính từ toạ độ gốc.
      const nhan = 0.65 + 0.35 * Math.sin(ox * 23.1 + oy * 31.7 + oz * 17.3), k = (1 - d / R) * sau * nhan, gioi = 0.55 * (s.half < 0.7 ? 0.5 : 1);
      let mx = P.getX(i) - ox + nx * k, my = P.getY(i) - oy - k * 0.22, mz = P.getZ(i) - oz + nz * k; const l = Math.hypot(mx, my, mz);
      if (l > gioi) { mx *= gioi / l; my *= gioi / l; mz *= gioi / l; }
      P.setXYZ(i, ox + mx, oy + my, oz + mz);
      const xuoc = 1 - (1 - d / R) * Math.min(0.55, luc * 0.03) * nhan; C.setXYZ(i, C.getX(i) * xuoc, C.getY(i) * xuoc, C.getZ(i) * xuoc);
      const vx = N.getX(i) + Math.sin(ox * 19 + oy * 27) * k * 1.6, vy = N.getY(i) + Math.sin(oz * 21 + ox * 13) * k * 1.6, vz = N.getZ(i) + Math.sin(oy * 25 + oz * 15) * k * 1.6, n = Math.hypot(vx, vy, vz) || 1; N.setXYZ(i, vx / n, vy / n, vz / n);
    }
    P.needsUpdate = N.needsUpdate = C.needsUpdate = true;
  }
  /** Sửa lại; đủ 100 thì nắn vỏ và sơn như mới. */
  sua(ben = 100) {
    this.ben = Math.max(this.ben, ben);
    if (this.ben < 100 || !this.goc) return;
    const g = this.hull.geometry; for (const [n, v] of Object.entries(this.goc)) { const a = g.getAttribute(n) as T.BufferAttribute; (a.array as Float32Array).set(v as Float32Array); a.needsUpdate = true; }
    this.goc = null;
  }
  /** Bị xe khác húc: trượt đi và xoay. */
  bixo(nx: number, nz: number, luc: number, xoay = 0) { const k = Math.min(9, luc * 0.42) * (this.spec.long >= 3 ? 0.5 : 1); this.xo.x += nx * k; this.xo.z += nz * k; this.xo.w = Math.max(-2, Math.min(2, this.xo.w + xoay * k * 0.35)); }
  /** Trượt nốt đà bị húc, không xuyên qua nhà cửa. */
  truot(dt: number) {
    const o = this.xo, b = this.body; if (Math.abs(o.x) + Math.abs(o.z) + Math.abs(o.w) < 0.05) return;
    this.solid(false);
    [b.x, b.z] = this.world.collision.resolve(b.x + o.x * dt, b.z + o.z * dt, this.spec.half, b.y + 0.4); b.heading += o.w * dt;
    const f = this.world.floor(b.x, b.z, b.y + 0.9); b.y = f < b.y - 0.4 ? Math.max(f, b.y - 7 * dt) : f;
    const k = Math.exp(-2.6 * dt); o.x *= k; o.z *= k; o.w *= k; this.solid(true);
  }
  /** Rớt xuống nước: từ đây luật chìm lo hết. */
  rotNuoc() { if (this.chim >= 0) return; this.chim = 0; this.nuoc = 'noi'; this.xo.x = this.xo.z = this.xo.w = 0; }
  buocNuoc(dt: number, time: number) {
    this.chim += dt; const w = this.world, b = this.body;
    this.nuoc = buocChim(b, this.chim, dt, matNuoc(b.x, b.z), (x, z) => w.floor(x, z, b.y + 0.9));
    if (this.chim > giayNoi(this.id)) this.ben = 0;
    this.draw(dt, time);
  }
  step(i: XeInput, dt: number): XeEvent { if (this.lechLai) i = { ...i, steer: i.steer + this.lechLai }; if (this.ben <= 0) i = { ...i, gas: Math.min(0, i.gas) && this.body.v > 0.5 ? -1 : 0 }; return stepXe(this.body, i, dt, this.world.map, this.world.collision); }
  draw(dt: number, time: number, engine = 0) {
    const b = this.body, s = this.spec, bob = s.way === 'nuoc' ? Math.sin(time * 1.4 + b.x * 0.2) * 0.06 : 0;
    this.root.position.set(b.x, b.y + bob, b.z);
    this.root.rotation.set(b.pitch + bob * 0.3, b.heading, b.roll + bob * 0.4);
    if (this.lac > 0.01) { this.lac *= Math.exp(-4.5 * dt); this.root.rotation.z += Math.sin(time * 34) * this.lac * 0.07; this.root.rotation.x += Math.cos(time * 27) * this.lac * 0.05; }
    this.roll += (b.v / (this.mon?.banh[0].r ?? 0.4)) * dt;
    const hai = this.wheels.length === 2; // xe hai bánh chỉ bẻ lái một bánh trước, càng xe không quay theo nên bẻ ít thôi
    this.wheels.forEach((w, k) => { w.children[0].rotation.x = this.roll; w.rotation.y = hai ? (k ? 0 : -b.steer * 0.12) : k < 2 ? -b.steer * 0.5 : 0; w.rotation.z = this.ben < 45 && k === 0 ? (45 - this.ben) * 0.007 : 0; });
    if (this.chan.length) { this.phi(dt, time); if (s.pose === 'cuoi') this.driver?.gallop(this.roll * 0.36, Math.min(1, Math.abs(b.v) / 9)); }
    const da = Math.min(1, Math.abs(b.v) / 6), nhip = this.roll * 0.17; this.tay.forEach((m, k) => m.rotation.set(da * (0.26 + Math.sin(nhip) * 0.42), 0, da * (k % 2 ? -0.1 : 0.1) * Math.cos(nhip)));
    if (this.rotor) this.rotor.rotation[s.spin!.axis] += Math.max(engine * 26, s.way === 'bay' ? Math.abs(b.v) * 0.8 : 0) * dt;
  }
  /** Bốn chân ngựa: đi thong thả thì chéo chân, chạy nhanh thì phi nước đại, thân nhấp nhô theo. */
  private phi(dt: number, time: number) {
    const v = Math.abs(this.body.v), k = Math.min(1, v / 1.2), g = Math.min(1, Math.max(0, (v - 5) / 4)), a = (this.roll * 0.4) / (0.42 + g * 0.42);
    this.chan.forEach((c, i) => { const p = a + (i === 0 || i === 3 ? 0 : Math.PI) * (1 - g) + [0.5, 0, Math.PI + 0.4, Math.PI][i] * g, s = Math.sin(p); c.dui.rotation.x = s * (0.42 + g * 0.42) * k; c.cang.rotation.x = Math.max(0, Math.cos(p)) * (0.7 + g * 0.7) * k * c.gap; });
    this.hull.rotation.x = g ? Math.sin(a + 0.6) * 0.07 * g : Math.sin(time * 1.1 + this.home.x) * 0.012 * (1 - k); this.hull.position.y = Math.abs(Math.sin(a)) * 0.07 * k; void dt;
  }
  repaint(color: string) { if (this.mon) { this.mon.sonLai(color); this.tint = color; return; } const c = new T.Color(color), a = this.hull.geometry.getAttribute('iTint') as T.BufferAttribute; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; this.tint = color; }
  /** Đèn chớp xanh đỏ trên nóc xe tuần tra. */
  blink(time: number) {
    const at = this.mon ? [this.hull.geometry.boundingBox!.max.y + 0.06, -0.1] : this.id === 'xe-cuu-thuong' ? [2.42, 0.9] : this.id === 'xe-cuu-hoa' ? [2.6, 2.2] : [1.74, -0.2];
    if (!this.lamps.length) for (const [s, c] of [[1, '#2f6fff'], [-1, '#ff3b30']] as const) { const m = new T.Mesh(new T.BoxGeometry(0.5, 0.2, 0.28), new T.MeshBasicMaterial({ color: c, fog: false })); m.position.set(s * (at[0] > 2 ? 0.45 : 0.3), at[0], at[1]); this.lamps.push(m); this.root.add(m); }
    this.lamps.forEach((m, k) => { m.scale.setScalar(Math.sin(time * 14) * (k ? 1 : -1) > 0 ? 1.25 : 0.4); });
  }
  calm() { for (const m of this.lamps) m.removeFromParent(); this.lamps = []; }
  sight(d: number) { this.root.visible = d < 260; if (this.root.visible) this.mon?.xa(d); const near = d < (this.mon ? 130 : 70); for (const w of this.wheels) w.visible = near; for (const m of this.tay) m.visible = d < 130; for (const c of this.chan) c.dui.visible = d < 130; this.hull.castShadow = d < 90; }
  seat(p: Person) { const [x, y, z] = this.spec.seat ?? [0, 0.35, 0]; p.position.set(x, y, z); p.rotation.set(0, 0, 0); }
  dispose() { this.root.removeFromParent(); this.world.collision.removeMover(this.circle); this.driver?.dispose(); }
}

/** Xe chạy theo làn: đang ở đường nào, chiều nào, được bao nhiêu mét; ở ngã rẽ thì đi theo đường cong. */
interface Drive { xe: Xe; road: Road; dir: 1 | -1; at: number; bend: { p: T.Vector3[]; len: number; run: number; next: { road: Road; dir: 1 | -1 } } | null; v: number; stuck: number; rude: number; stun: number; push: T.Vector3; /** Đầu xe bị húc lệch, tự nắn thẳng lại. */ lech: number; /** Đang phóng ẩu, bỏ chạy. */ flee?: boolean }

const V = new T.Vector3();
/** Điểm trên làn bên phải theo chiều đi. */
export function lane(r: Road, dir: 1 | -1, at: number, side: number, out: T.Vector3): number {
  const n = r.line.length, gap = r.length / (n - 1), u = Math.max(0, Math.min(n - 1.001, (dir > 0 ? at : r.length - at) / gap)), i = Math.floor(u), t = u - i, a = r.line[i], b = r.line[i + 1];
  const tx = (a.tx + (b.tx - a.tx) * t) * dir, tz = (a.tz + (b.tz - a.tz) * t) * dir, l = Math.hypot(tx, tz) || 1;
  out.set(a.x + (b.x - a.x) * t - (tz / l) * side, a.y + (b.y - a.y) * t + ROAD_LIFT, a.z + (b.z - a.z) * t + (tx / l) * side);
  return Math.atan2(tx, tz);
}

/** Toàn bộ xe cộ: xe đậu, giao thông, chiếc đang lái. */
export class XeCo {
  readonly group = new T.Group();
  readonly parked: Xe[] = [];
  readonly traffic: Drive[] = [];
  driving: Xe | null = null;
  /** Xe đang lái hú còi ưu tiên: xe khác dạt vào lề nhường đường. */
  siren = false;
  /** Bao nhiêu xe chạy ngoài đường; máy yếu thì bớt. */
  crowd = 20;
  onHonk = (_: T.Vector3) => {};
  /** Xe người chơi quệt trúng: xe tuần tra thì nặng hơn. */
  onRam = (_: Xe) => {};
  onBump = (_: T.Vector3, _force: number, _xe: Xe) => {};
  /** Xe đậu bên đường tự trôi hoặc bị húc xuống nước. */
  onRot = (_: Xe) => {};
  private byNode = new Map<string, Road[]>();
  private roads: Road[];
  private wait = 0;

  constructor(private world: World) {
    this.roads = field().roads.filter((r) => !r.a.startsWith('lang') && !r.a.startsWith('kl') && r.kind !== 'gach');
    for (const r of this.roads) for (const n of [r.a, r.b]) this.byNode.set(n, [...(this.byNode.get(n) ?? []), r]);
    for (const [id, x, z, ry] of PARKED) this.add(id, x, z, ry);
  }
  add(id: XeId, x: number, z: number, ry: number, tint?: string) { const v = new Xe(id, x, z, ry, this.world, tint); this.parked.push(v); this.group.add(v.root); return v; }
  remove(x: Xe) { x.dispose(); const i = this.parked.indexOf(x); if (i >= 0) this.parked.splice(i, 1); }

  /** Xe gần nhất trong tầm với, kể cả xe đang chạy chậm ngoài đường. */
  nearest(at: T.Vector3, reach = 3.4): Xe | null {
    let best: Xe | null = null, k = reach;
    for (const x of [...this.parked, ...this.traffic.map((d) => d.xe)]) { if (x.guard || x.chim >= 0) continue; const b = x.body, d = Math.hypot(b.x - at.x, b.z - at.z) - x.spec.long * 0.6; if (d < k && Math.abs(b.y - at.y) < 3.2 && Math.abs(b.v) < 7) { k = d; best = x; } }
    return best;
  }
  /** Lấy xe đang chạy ngoài đường: người lái nhường xe. Trả về true nếu xe có chủ. */
  take(x: Xe): boolean {
    const i = this.traffic.findIndex((d) => d.xe === x);
    this.driving = x;
    x.solid(false);
    if (i < 0) return false;
    this.traffic.splice(i, 1);
    this.parked.push(x);
    if (x.driver) { x.driver.removeFromParent(); x.driver.dispose(); x.driver = null; }
    return true;
  }
  leave() { this.driving?.solid(true); this.driving = null; }

  /** Xe nằm dưới đáy hoặc chết máy, người chơi đi xa rồi thì dọn: xe đậu sẵn của thế giới về chỗ cũ, xe khác thì bỏ. */
  don(at: T.Vector3, giu: (x: Xe) => boolean) {
    for (const x of [...this.parked]) {
      if (x === this.driving || x.guard || x.driver || giu(x) || (x.chim < 0 && x.ben > 0) || Math.hypot(x.body.x - at.x, x.body.z - at.z) < 230) continue;
      if (PARKED.some(([id, X, Z]) => id === x.id && X === x.home.x && Z === x.home.z)) this.recall(x); else this.remove(x);
    }
  }

  private spawn(at: T.Vector3) {
    for (let tries = 0; tries < 24; tries++) {
      const r = pick(this.roads), dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1, d = Math.random() * r.length;
      lane(r, dir, d, 0, V);
      const far = Math.hypot(V.x - at.x, V.z - at.z);
      if (far < 95 || far > 230 || (r.kind === 'dat' && Math.random() < 0.6) || inVillage(V.x, V.z) || dang(V.x, V.z) > 0.5) continue;
      if (this.traffic.some((q) => q.road === r && Math.hypot(q.xe.body.x - V.x, q.xe.body.z - V.z) < 16)) continue;
      let roll = Math.random() * TRAFFIC.reduce((s, q) => s + q[1], 0);
      const id = TRAFFIC.find((q) => (roll -= q[1]) < 0)![0], xe = new Xe(id, V.x, V.z, 0, this.world);
      if (XE[id].seat) { xe.driver = new Person(pick(RIDERS)); xe.seat(xe.driver); xe.root.add(xe.driver); }
      this.group.add(xe.root);
      this.traffic.push({ xe, road: r, dir, at: d, bend: null, v: ROAD[r.kind].speed * 0.7, stuck: 0, rude: 0, stun: 0, push: new T.Vector3(), lech: 0 });
      return;
    }
  }

  private side(d: { road: Road }) { return d.road.kind === 'dai-lo' ? 4.4 : d.road.w * 0.25; }
  private flow(d: Drive, dt: number, time: number, at: T.Vector3, foot: boolean) {
    const b = d.xe.body, spec = d.xe.spec, sin = Math.sin(b.heading), cos = Math.cos(b.heading);
    let want = Math.min(ROAD[d.road.kind].speed, spec.top * 0.8) * (d.bend ? 0.6 : 1) * (d.flee ? 1.75 : 1), block = false;
    const look = (x: number, z: number, y: number, r: number, mine: boolean) => {
      const dx = x - b.x, dz = z - b.z, f = dx * sin + dz * cos - spec.long - r;
      if (f < -1 || f > 3 + d.v * 0.9 || Math.abs(dx * cos - dz * sin) > spec.half + r * 0.6 + 0.35 || Math.abs(y - b.y) > 3) return;
      want = Math.min(want, Math.max(0, (f - 1.6) * 1.3));
      block ||= mine;
    };
    if (d.rude <= 0 && !d.flee) for (const o of this.traffic) if (o !== d) look(o.xe.body.x, o.xe.body.z, o.xe.body.y, o.xe.spec.long * 0.8, false);
    for (const p of this.parked) if (p !== this.driving && p.guard) continue; else if (Math.abs(p.body.x - b.x) + Math.abs(p.body.z - b.z) < 30) look(p.body.x, p.body.z, p.body.y, p.spec.half, p === this.driving);
    if (d.flee) want = Math.max(want, 9);
    if (foot) look(at.x, at.z, at.y, 0.5, true);
    if (d.stun > 0) { d.stun -= dt; want = 0; }
    if (this.siren && this.driving && !d.flee) { const m = this.driving.body, dx = m.x - b.x, dz = m.z - b.z; if (Math.abs(dx) + Math.abs(dz) < 34) { want = Math.min(want, 2.5); d.push.x -= cos * 2.6 * dt; d.push.z += sin * 2.6 * dt; } }
    d.v += Math.max(-14 * dt, Math.min(4 * dt, want - d.v));
    d.rude -= dt;
    d.stuck = d.v < 0.6 ? d.stuck + dt : 0;
    if (d.stuck > 2.2 && block) { this.onHonk(d.xe.root.position); d.stuck = 0.4; } else if (d.stuck > 4) { d.rude = 2.5; d.stuck = 0; }
    let face: number;
    if (d.bend) {
      const q = d.bend, t = Math.min(1, (q.run += d.v * dt) / q.len), u = 1 - t, [p0, p1, p2] = q.p;
      V.set(u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, u * p0.y + t * p2.y, u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z);
      face = Math.atan2(u * (p1.x - p0.x) + t * (p2.x - p1.x), u * (p1.z - p0.z) + t * (p2.z - p1.z));
      if (t >= 1) { d.road = q.next.road; d.dir = q.next.dir; d.at = this.cut(d.road, d.dir > 0 ? d.road.a : d.road.b); d.bend = null; }
    } else {
      d.at += d.v * dt;
      face = lane(d.road, d.dir, d.at, this.side(d), V);
      const node = d.dir > 0 ? d.road.b : d.road.a;
      if (d.at >= d.road.length - this.cut(d.road, node)) {
        const ways = this.byNode.get(node)!.filter((r) => r !== d.road), road = ways.length ? pick(ways) : d.road, dir: 1 | -1 = ways.length ? (road.a === node ? 1 : -1) : (-d.dir as 1 | -1);
        const p0 = V.clone(), p2 = new T.Vector3(), f2 = lane(road, dir, this.cut(road, node), this.side({ road }), p2), [cx, cz] = CROSS[node];
        // Điểm uốn là chỗ hai làn cắt nhau; gần song song thì lấy trung điểm.
        const den = Math.sin(face - f2), k = Math.abs(den) > 0.25 ? ((p2.x - p0.x) * Math.cos(f2) - (p2.z - p0.z) * Math.sin(f2)) / den : -1, p1 = k > 0 && k < 24 ? new T.Vector3(p0.x + Math.sin(face) * k, p0.y, p0.z + Math.cos(face) * k) : ways.length ? p0.clone().lerp(p2, 0.5) : new T.Vector3(cx + Math.sin(face) * 5, p0.y, cz + Math.cos(face) * 5);
        d.bend = { p: [p0, p1, p2], len: Math.max(3, p0.distanceTo(p1) * 0.8 + p1.distanceTo(p2) * 0.8), run: 0, next: { road, dir } };
      }
    }
    d.push.multiplyScalar(1 - Math.min(1, 0.8 * dt)); d.lech *= Math.exp(-1.3 * dt); face += d.lech;
    const y0 = b.y;
    b.x = V.x + d.push.x; b.z = V.z + d.push.z; b.y = V.y; b.v = d.v;
    const turn = angle(face - b.heading);
    b.steer += (Math.max(-1, Math.min(1, -turn * 6)) - b.steer) * Math.min(1, 8 * dt);
    b.heading += turn * (1 - Math.exp(-9 * dt));
    b.pitch += (-Math.atan2(b.y - y0, Math.max(0.02, d.v * dt)) * (d.v > 1 ? 1 : 0) - b.pitch) * Math.min(1, 6 * dt);
    if (spec.pose === 'lai') b.roll = b.steer * Math.min(0.3, d.v * 0.03);
    d.xe.solid(true);
    d.xe.draw(dt, time);
    if (d.xe.driver) d.xe.driver.ride(spec.hum ? 0 : time * 6);
  }
  private cut(r: Road, node: string) { return Math.min(r.length * 0.4, Math.max(...this.byNode.get(node)!.map((q) => q.w / 2)) + 1.5); }

  /** Xe người chơi quệt vào xe khác. */
  private bump() {
    const me = this.driving;
    if (!me) return;
    for (const p of this.parked) if (p.guard && Math.abs(p.body.x - me.body.x) + Math.abs(p.body.z - me.body.z) < 24 && me.ho(p) < 0.5 && Math.abs(me.body.v) > 7) this.onRam(p);
    for (const d of this.traffic) {
      const b = d.xe.body, dx = b.x - me.body.x, dz = b.z - me.body.z, l = Math.hypot(dx, dz) || 1;
      if (l > 14 || me.ho(d.xe) > 0.45 || Math.abs(b.y - me.body.y) > 2 || d.stun > 1.5) continue;
      const force = Math.min(3, Math.abs(me.body.v) * 0.16);
      d.stun = 2.4;
      d.push.x += (dx / l) * force; d.push.z += (dz / l) * force;
      // Húc vào đầu hay đuôi thì xe kia xoay đi, húc ngang hông thì chỉ dạt.
      const sin = Math.sin(b.heading), cos = Math.cos(b.heading), doc = -(dx * sin + dz * cos) / l, ngang = (Math.sin(me.body.heading) * cos - Math.cos(me.body.heading) * sin) * Math.sign(me.body.v || 1);
      d.lech = Math.max(-0.6, Math.min(0.6, d.lech + doc * ngang * force * 0.28)); d.xe.lac = Math.min(1, force * 0.4); me.lac = Math.max(me.lac, d.xe.lac * 0.7);
      this.onHonk(d.xe.root.position);
      const force2 = Math.abs(me.body.v); if (force2 > 5) d.xe.hu(me.body.x, me.body.z, force2); if (d.xe.ben <= 0) d.stun = 40;
      if (Math.abs(me.body.v) > 4) this.onBump(V.set((b.x + me.body.x) / 2, (b.y + me.body.y) / 2 + 0.6, (b.z + me.body.z) / 2), Math.abs(me.body.v), d.xe);
    }
  }

  update(dt: number, time: number, at: T.Vector3, eye: T.Vector3, foot: boolean) {
    this.wait -= dt;
    for (let i = this.traffic.length - 1; i >= 0; i--) {
      const d = this.traffic[i], far = Math.hypot(d.xe.body.x - at.x, d.xe.body.z - at.z);
      if (far > 280 || this.traffic.length > this.crowd + 2 || dang(d.xe.body.x, d.xe.body.z) > 2) { d.xe.dispose(); this.traffic.splice(i, 1); continue; }
      this.flow(d, dt, time, at, foot);
      d.xe.sight(d.xe.root.position.distanceTo(eye));
    }
    if (this.traffic.length < this.crowd && this.wait <= 0) { this.wait = 0.25; this.spawn(at); }
    this.bump();
    for (const p of this.parked) {
      const d = p.root.position.distanceTo(eye);
      p.sight(d);
      if (p.chim >= 0) { if (d < 260 || p.nuoc !== 'day') p.buocNuoc(dt, time); if (p !== this.driving) p.solid(true); continue; }
      if (p === this.driving) continue;
      if (!p.driver) { p.truot(dt); if (p.spec.way === 'bo' && p.body.y < matNuoc(p.body.x, p.body.z) - 1 && !p.spec.chan) { p.rotNuoc(); this.onRot(p); continue; } }
      if (p.guard || p.driver) continue;
      // Xe bỏ lại giữa chừng thì lăn thêm một đoạn rồi dừng.
      if (Math.abs(p.body.v) > 0.3 && p.spec.way !== 'bay') { p.solid(false); const e = p.step({ gas: 0, steer: 0, up: true, down: false }, dt); p.solid(true); if (e?.kind === 'chim') { p.rotNuoc(); this.onRot(p); } }
      if (d < 260) p.draw(dt, time);
    }
  }
  /** Đưa xe về chỗ đậu ban đầu, dùng khi xe chìm hoặc rơi. */
  recall(x: Xe) { x.chim = -1; x.sua(); Object.assign(x.body, newXe(x.id, x.home.x, x.home.z, x.home.ry, this.world.map)); x.solid(x !== this.driving); }
  /** Chỗ mặt đường gần nhất, để đặt lại xe khi lỡ xuống nước. */
  roadside(x: number, z: number) {
    let best = { x: 0, z: 40, heading: 0 }, k = 1e9;
    for (const r of field().roads) for (const s of r.line) { if (s.bridge) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < k) { k = d; best = { x: s.x - s.tz * r.w * 0.25, z: s.z + s.tx * r.w * 0.25, heading: Math.atan2(s.tx, s.tz) }; } }
    return best;
  }
}
export { SEA };
