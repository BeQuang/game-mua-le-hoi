import * as T from 'three';
import type { Input } from '../core/Input';
import type { World } from '../world/World';
import { spawnBody, stepBody, type Body } from '../shared/movement';
import type { Xe } from '../world/XeCo';
import { Person, type Look } from './Person';

/** Nhân vật người chơi: đọc phím, chạy luật di chuyển chung rồi vẽ lại. */
export class Player {
  readonly root = new T.Group();
  readonly pos = new T.Vector3();
  body: Body;
  private person: Person;
  /** Thân người, để gắn thêm đồ lên. */
  get body3d() { return this.person; }
  private phase = 0;
  /** Chân vừa chạm đất, vừa tiếp đất sau cú nhảy, đang trượt gót, vừa va vào vật gì. Nơi khác gắn hiệu ứng và tiếng. */
  onStep = (_ben: number, _v: number) => {};
  onLand = (_luc: number) => {};
  onSkid = () => {};
  onBump = (_va: NonNullable<Body['va']>, _nga: boolean) => {};
  /** Nhún gối sau khi tiếp đất, loạng choạng sau cú va, chống tay vào tường, độ dốc dưới chân: đều chạy mềm về 0. */
  private nen = 0; private vap = 0; private ngua = 1; private ti = 0; private doc = 0; private lao = 0; private huong = 0; private va = 0; private skid = 0;
  /** Đang té: số giây từ lúc ngã, dưới 0 là không. */
  private te = -1;
  get teNga() { return this.te >= 0; }
  /** Hệ số từ món ăn, do phố làng đặt. */
  speed = 1;
  spring = 1;
  /** Tài riêng của nhân vật đang chọn. */
  /** Đang giả làm đồ vật, người thật ẩn đi. */
  an = false;
  gift = { run: 1, jump: 1, swim: 1 };
  /** Đang ngồi trò chơi hoặc ngắm bắn: chỗ khác lo việc đặt vị trí. */
  busy = false;
  /** Đang bung dù. */
  chute = false;
  private canopy = new T.Group();
  /** Tư thế riêng khi đang làm trò gì đó, thay cho dáng đi. */
  gesture: ((p: Person) => void) | null = null;
  /** Hết hơi: tự ngoi lên mặt nước. */
  gasp = false;
  /** Luôn quay mặt về hướng này (lúc cầm súng nước), null là theo hướng đi. */
  face: number | null = null;
  /** Đang ngồi trên xe, thuyền hay máy bay nào. */
  mount: Xe | null = null;
  riding: false | 'xe-dap' | 'xe-may' = false;

  constructor(private world: World, look: Look) {
    this.person = new Person(look);
    this.root.add(this.person);
    this.body = spawnBody(world.map);
    this.pos.copy(this.body);
    const dome = new T.SphereGeometry(2.6, 16, 6, 0, Math.PI * 2, 0, 1.15), c: number[] = [], n = dome.getAttribute('position');
    for (let i = 0; i < n.count; i++) { const k = Math.floor(((Math.atan2(n.getZ(i), n.getX(i)) + Math.PI) / 6.284) * 8) % 2; c.push(...(k ? [0.85, 0.08, 0.1] : [1, 0.75, 0.12])); }
    dome.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const cloth = new T.Mesh(dome, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    cloth.position.y = 2.6; cloth.scale.y = 0.75; cloth.castShadow = true;
    const cords: number[] = [];
    for (let k = 0; k < 8; k++) cords.push(0, 1.4, 0, Math.sin(k * 0.785) * 2.3, 3.4, Math.cos(k * 0.785) * 2.3);
    this.canopy.add(cloth, new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(cords, 3)), new T.LineBasicMaterial({ color: '#f4efe2' })));
    this.canopy.visible = false;
    this.root.add(this.canopy);
  }
  /** Dù rơi chậm, WASD để lái, Shift để xuống nhanh. */
  private float(dt: number, input: Input, yaw: number, locked: boolean) {
    const b = this.body, mx = locked ? 0 : input.moveX, mz = locked ? 0 : input.moveZ, sin = Math.sin(yaw), cos = Math.cos(yaw), dx = mx * cos + mz * sin, dz = -mx * sin + mz * cos, l = Math.hypot(dx, dz) || 1, v = 9;
    const [x, z] = this.world.collision.resolve(b.x + (dx / l) * v * dt, b.z + (dz / l) * v * dt, 0.5, b.y);
    b.x = x; b.z = z;
    b.vy += ((input.down('ShiftLeft', 'ShiftRight') ? -11 : -4.6) - b.vy) * Math.min(1, 2.5 * dt);
    b.y += b.vy * dt;
    if (mx || mz) { const t = Math.atan2(dx, dz) - b.heading; b.heading += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 4 * dt); }
    const floor = this.world.floor(b.x, b.z, b.y + 1);
    if (b.y <= Math.max(floor, -1.6)) { b.y = Math.max(floor, -1.6); b.vy = 0; this.chute = false; }
    this.pos.copy(b);
    this.root.position.copy(this.pos); this.root.rotation.set(0, b.heading, 0);
    this.person.visible = true; this.person.position.set(0, 0, 0); this.person.rotation.x = 0;
    this.nghi(); this.person.bay(-3);
    this.canopy.visible = this.chute;
  }

  /** Giữ người chơi ở đúng một chỗ, đứng hoặc ngồi. */
  hold(x: number, y: number, z: number, heading: number, sit = false, act?: (p: Person) => void) {
    Object.assign(this.body, { x, y, z, heading, vy: 0, speed: 0, grounded: true });
    this.pos.copy(this.body); this.root.position.copy(this.pos); this.root.rotation.set(0, heading, 0);
    this.person.position.set(0, 0, 0); this.person.rotation.set(0, 0, 0);
    this.nghi();
    if (act) act(this.person); else if (sit) this.person.sit(0, 0.4); else this.person.pose(0, 0);
  }

  /** Thôi mọi đà và dư âm va chạm. */
  private nghi() { this.nen = this.vap = this.ti = this.lao = this.huong = 0; this.te = -1; this.body.vx = this.body.vz = 0; this.body.va = null; }

  /** Dáng đi của người chơi lúc này; trò khác (như cầm súng nước) gọi rồi chồng thêm tay. */
  buoc = (p: Person) => {
    const b = this.body;
    if (!b.grounded) return p.bay(b.vy, this.phase);
    p.di(this.phase, b.speed, { nen: this.nen, lao: this.lao, doc: this.doc, huong: this.huong });
    if (this.ti > 0.02) p.tua(this.ti);
    p.vap(this.vap, this.ngua);
  };

  /** Bị đẩy ngã theo hướng (nx, nz). */
  nga(nx: number, nz: number, luc: number) {
    const b = this.body; if (this.te >= 0 || b.swim) return;
    this.te = 0; b.vx = nx * Math.min(6, luc * 0.7); b.vz = nz * Math.min(6, luc * 0.7);
    // Đẩy từ phía trước thì té ngửa, từ phía sau thì té sấp.
    this.ngua = Math.sin(b.heading) * nx + Math.cos(b.heading) * nz < 0 ? 1 : -1;
  }

  /** Phản ứng với cú va vừa rồi. */
  private phanUng(dt: number) {
    const b = this.body, c = b.va; this.va -= dt;
    if (!c || this.te >= 0) return;
    const xe = !!c.vat && Math.hypot(c.vat.vx ?? 0, c.vat.vz ?? 0) > 3;
    c.vat?.day?.(-c.nx, -c.nz, Math.max(0, c.luc));
    if (this.va > 0 || c.luc < (c.vat?.nguoi ? 2 : 4.8)) return;
    this.va = 0.5;
    const nga = xe && c.luc > 4;
    this.ngua = Math.sin(b.heading) * c.nx + Math.cos(b.heading) * c.nz < 0 ? 1 : -1;
    if (nga) this.nga(c.nx, c.nz, c.luc); else { this.vap = Math.min(1, c.luc / 7.5); const day = c.vat?.nguoi ? 1.2 : 2.6; b.vx = (b.vx ?? 0) + c.nx * day; b.vz = (b.vz ?? 0) + c.nz * day; }
    this.onBump(c, nga);
  }

  showChute(on: boolean) { this.canopy.visible = on; }
  reset() { this.body = spawnBody(this.world.map); this.nghi(); }

  wear(look: Look) {
    this.person.removeFromParent();
    this.person.dispose();
    this.person = new Person(look);
    this.root.add(this.person);
  }

  update(dt: number, input: Input, cameraYaw: number, locked: boolean) {
    if (this.mount) return this.ride(dt);
    if (this.busy) return;
    if (this.chute) return this.float(dt, input, cameraYaw, locked);
    if (this.te >= 0 && (this.te += dt) > Person.NGA) this.te = -1;
    const nam = this.te >= 0, mx = locked || nam ? 0 : input.moveX, mz = locked || nam ? 0 : input.moveZ, sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    const b = this.body, h0 = b.heading, vx0 = b.vx ?? 0, vz0 = b.vz ?? 0, y0 = this.pos.y;
    stepBody(b, {
      dx: mx * cos + mz * sin, dz: -mx * sin + mz * cos,
      run: input.down('ShiftLeft', 'ShiftRight'), jump: !locked && !nam && !this.riding && input.hit('Space'), dive: !locked && b.swim ? (this.gasp || input.down('Space') ? 1 : input.down('KeyX') ? -1 : 0) : 0, speed: this.speed * (this.body.swim ? this.gift.swim : this.gift.run), spring: this.spring * this.gift.jump,
    }, dt, this.world.map, this.world.collision);
    const ngam = this.face !== null;
    if (this.face !== null) { b.heading = this.face; this.face = null; }
    this.phanUng(dt);
    this.camGiac(dt, h0, vx0, vz0, !!(mx || mz), ngam);
    this.pos.copy(b);
    // Bước lên bậc thềm thì nhấc người lên dần, máy quay đỡ giật.
    if (b.grounded && !b.swim && Math.abs(b.y - y0) < 0.8) this.pos.y = y0 + (b.y - y0) * (1 - Math.exp(-22 * dt));
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, b.heading, 0);
    this.person.visible = !this.an;
    const lie = b.swim && b.speed > 0 ? 1.15 - (b.under ? b.vy * 0.16 : 0) : b.under && b.vy < -0.5 ? 2.2 : 0, k = 1 - Math.exp(-7 * dt);
    if (nam) {
      const n = this.person.nga(this.te, this.ngua);
      this.person.rotation.x = n; this.person.position.set(0, Math.abs(Math.sin(n)) * 0.03, Math.sin(-n) * 0.75);
      return;
    }
    this.person.rotation.x += (lie - this.person.rotation.x) * k;
    this.person.position.set(0, this.riding ? 0.28 : this.person.rotation.x * 0.95, -this.person.rotation.x * 0.7);
    if (b.swim) this.person.swim(this.phase, b.speed > 0);
    else if (this.riding) this.person.ride(this.riding === 'xe-may' ? 0 : this.phase * 0.7);
    else if (this.gesture) this.gesture(this.person);
    else this.buoc(this.person);
  }

  /** Nhịp chân, độ nghiêng, dốc, trượt gót: những thứ chỉ để nhìn, không đổi luật đi lại. */
  private camGiac(dt: number, h0: number, vx0: number, vz0: number, bam: boolean, ngam: boolean) {
    const b = this.body, v = b.speed, vx = b.vx ?? 0, vz = b.vz ?? 0, mem = (n: number) => 1 - Math.exp(-n * dt), sin = Math.sin(b.heading), cos = Math.cos(b.heading), di = b.grounded && !b.swim && !this.riding;
    const goc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    // Đang ngắm thì chân bước theo hướng đi thật: né ngang, hoặc đi lùi (nhịp chân chạy ngược).
    let lech = ngam && v > 0.3 ? goc(Math.atan2(vx, vz) - b.heading) : 0, lui = 1;
    if (Math.abs(lech) > 1.75) { lech = goc(lech + Math.PI); lui = -1; }
    this.huong += (lech - this.huong) * mem(12);
    const cu = Math.floor(this.phase / Math.PI);
    this.phase += v * dt * (di ? this.person.nhip(v) * lui : v > 6 ? 1.65 : 2.1);
    const moi = Math.floor(this.phase / Math.PI);
    if (di && moi !== cu && v > 1) this.onStep(((moi % 2) + 2) % 2, v);
    // Nghiêng người theo gia tốc dọc và theo khúc cua.
    const doi = dt ? (Math.hypot(vx, vz) - Math.hypot(vx0, vz0)) / dt : 0;
    this.lao += (T.MathUtils.clamp(doi / 38, -1, 1) * (di ? 1 : 0) - this.lao) * mem(9);
    const cua = dt ? goc(b.heading - h0) / dt : 0, nghieng = di && !ngam && this.te < 0 ? T.MathUtils.clamp(-cua * v * 0.0055, -0.24, 0.24) : 0;
    this.person.rotation.z += (nghieng - this.person.rotation.z) * mem(9);
    // Dốc dưới chân, đo một quãng ngắn trước và sau.
    let doc = 0;
    if (di && v > 0.3) { const w = this.world, e = 0.3, s = (w.floor(b.x + sin * e, b.z + cos * e, b.y + 0.7) - w.floor(b.x - sin * e, b.z - cos * e, b.y + 0.7)) / (2 * e); doc = T.MathUtils.clamp(s, -0.55, 0.55); }
    this.doc += (doc - this.doc) * mem(10);
    // Tiếp đất.
    if (b.roi && b.roi > 3.5 && !b.swim) { this.nen = Math.max(this.nen, Math.min(1, b.roi / 13)); this.onLand(b.roi); }
    this.nen *= Math.exp(-(this.nen > 0.75 ? 4 : 7) * dt); if (this.nen < 0.01) this.nen = 0;
    this.vap = Math.max(0, this.vap - dt * 1.9);
    // Bấm đi mà bị tường chặn đứng thì chống tay ủi.
    const c = b.va, ui = di && bam && v < 0.9 && !!c && !c.vat && sin * c.nx + cos * c.nz < -0.75;
    this.ti += ((ui ? 1 : 0) - this.ti) * mem(ui ? 6 : 12);
    // Hãm gấp hoặc quay ngoắt khi đang chạy.
    if (di && Math.hypot(vx0, vz0) > 5 && doi < -18 && !c && (this.skid -= dt) <= 0) { this.skid = 0.035; this.onSkid(); }
  }

  private ride(dt: number) {
    const x = this.mount!, s = x.spec, b = this.body, q = x.body;
    Object.assign(b, { x: q.x, y: q.y, z: q.z, heading: q.heading, speed: 0, vy: 0, grounded: true, swim: false });
    this.pos.copy(b);
    this.root.position.copy(x.root.position);
    this.root.rotation.copy(x.root.rotation);
    this.person.visible = !!s.seat;
    this.nghi(); this.person.rotation.x = s.pose === 'nam' ? 1.25 : 0; this.person.rotation.z = 0;
    if (!s.seat) return;
    this.person.position.set(...s.seat);
    this.phase += Math.abs(q.v) * dt * 0.9;
    if (this.gesture) this.gesture(this.person); else if (s.pose === 'lai') this.person.ride(s.hum ? 0 : this.phase); else if (s.pose === 'cuoi') this.person.gallop(this.phase * 0.9, Math.min(1, Math.abs(q.v) / 9)); else if (s.pose === 'ngoi') this.person.sit(0, 1); else if (s.pose === 'nam') this.person.pose(0, 0); else this.person.row(this.phase, Math.min(1, Math.abs(q.v) / 4));
  }
}
