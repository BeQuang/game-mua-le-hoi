import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Rect, Spot } from '../data/map-thu-nghiem';
import type { World } from '../world/World';
import { Person } from './Person';

type Kind = 'trau' | 'cho' | 'meo' | 'ga' | 'vit';
const SPECS: Record<Kind, { speed: number; rest: number; bob: number; radius: number }> = {
  trau: { speed: 0.6, rest: 5, bob: 0.01, radius: 0.9 }, cho: { speed: 1.9, rest: 3, bob: 0.03, radius: 0.4 },
  meo: { speed: 1.2, rest: 6, bob: 0.02, radius: 0.3 }, ga: { speed: 0.8, rest: 2, bob: 0.03, radius: 0.25 }, vit: { speed: 0.6, rest: 1, bob: 0.02, radius: 0.3 },
};

/** Hình con vật, chưa có chân với trâu và chó. */
export function body(b: Builder, kind: Kind, color: string) {
  if (kind === 'trau') {
    b.ball(color, 0, 1.05, -0.1, 0.55, 0.52, 1.05).ball(color, 0, 1.2, 1.05, 0.28, 0.3, 0.42).ball('#6b625c', 0, 1.05, 1.42, 0.2, 0.16, 0.14).box(color, 0, 0.95, -1.18, 0.06, 0.7, 0.06, { rx: 0.15 });
    for (const s of [-1, 1]) b.box('#c9bda5', 0.38 * s, 1.52, 0.92, 0.42, 0.09, 0.1, { rz: 0.35 * s }).box('#c9bda5', 0.6 * s, 1.68, 0.8, 0.08, 0.28, 0.09, { rz: -0.35 * s }).box('#1a1212', 0.24 * s, 1.3, 1.25, 0.04, 0.05, 0.05).ball(color, 0.34 * s, 1.32, 0.9, 0.16, 0.07, 0.08);
  } else if (kind === 'cho') {
    b.ball(color, 0, 0.42, 0, 0.15, 0.16, 0.34).ball(color, 0, 0.62, 0.36, 0.14, 0.14, 0.15).ball('#f4f1ea', 0, 0.57, 0.5, 0.07, 0.06, 0.1).box(color, 0, 0.62, -0.38, 0.05, 0.05, 0.28, { rx: 0.8 });
    for (const s of [-1, 1]) b.gem(color, { x: 0.09 * s, y: 0.77, z: 0.34, sx: 0.05, sy: 0.1, sz: 0.04 }).box('#1a1212', 0.06 * s, 0.65, 0.49, 0.03, 0.03, 0.02);
    b.ball('#1a1212', 0, 0.6, 0.59, 0.025);
  } else if (kind === 'meo') {
    b.ball(color, 0, 0.26, 0, 0.11, 0.12, 0.24).ball(color, 0, 0.42, 0.24, 0.11, 0.1, 0.1).box(color, 0, 0.45, -0.28, 0.04, 0.34, 0.04, { rx: -0.3 });
    for (const s of [-1, 1]) { b.gem(color, { x: 0.065 * s, y: 0.53, z: 0.23, sx: 0.04, sy: 0.07, sz: 0.03 }).box('#1a1212', 0.045 * s, 0.44, 0.335, 0.025, 0.03, 0.02); for (const z of [-0.13, 0.13]) b.box('#f4f1ea', 0.06 * s, 0.09, z, 0.05, 0.18, 0.05); }
  } else {
    const duck = kind === 'vit', y = duck ? 0.1 : 0.28;
    b.ball(color, 0, y, 0, 0.15, 0.14, 0.23).ball(color, 0, y + 0.2, 0.16, 0.06, 0.14, 0.06).ball(duck ? '#2f7f4a' : color, 0, y + 0.34, 0.19, 0.085).box('#f2a832', 0, y + 0.32, 0.29, duck ? 0.08 : 0.04, 0.03, 0.1);
    b.gem(color, { y: y + 0.09, z: -0.22, sx: 0.05, sy: 0.13, sz: 0.12, rx: -0.6 });
    if (!duck) { b.box('#e0202a', 0, y + 0.44, 0.19, 0.02, 0.07, 0.1); for (const s of [-1, 1]) b.box('#f2b632', 0.06 * s, 0.08, 0, 0.02, 0.16, 0.02); }
  }
}

/** Con vật đi quanh quẩn trong một vòng tròn, thỉnh thoảng đứng nghỉ. */
export class Animal extends T.Group {
  private legs: T.Mesh[] = [];
  private to: Spot;
  private rest = Math.random() * 3;
  private phase = 0;

  constructor(readonly kind: Kind, color: string, private home: Spot & { r: number }, private world: World) {
    super();
    const b = new Builder();
    body(b, kind, color);
    this.add(b.build());
    if (kind === 'trau' || kind === 'cho') {
      const big = kind === 'trau', len = big ? 0.75 : 0.34;
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const lb = new Builder().tube(big ? '#4a4340' : color, 0, -len / 2, 0, big ? 0.13 : 0.045, big ? 0.1 : 0.04, len, 6), m = lb.build();
        m.position.set(x * (big ? 0.32 : 0.09), len, z * (big ? 0.65 : 0.22));
        this.legs.push(m);
        this.add(m);
      }
    }
    this.to = home;
    this.position.set(home.x + (Math.random() - 0.5) * home.r, 0, home.z + (Math.random() - 0.5) * home.r);
  }

  update(dt: number, time: number, player: Spot) {
    const s = SPECS[this.kind], away = Math.hypot(player.x - this.position.x, player.z - this.position.z);
    this.visible = away < 75;
    // Chó vẫy đuôi chạy theo khi người chơi lại gần; gà với mèo thì né ra.
    const follow = this.kind === 'cho' && away < 6 && Math.hypot(player.x - this.home.x, player.z - this.home.z) < this.home.r * 2.2;
    const shy = (this.kind === 'ga' || this.kind === 'meo') && away < 2;
    let speed = s.speed;
    if (follow) { this.to = { x: player.x, z: player.z }; this.rest = away < 1.6 ? 0.3 : 0; speed = 3.6; }
    else if (shy) { this.to = { x: this.position.x * 2 - player.x, z: this.position.z * 2 - player.z }; this.rest = 0; speed = 3; }
    const dx = this.to.x - this.position.x, dz = this.to.z - this.position.z, d = Math.hypot(dx, dz);
    this.rest -= dt;
    let moving = false;
    if (this.rest <= 0) {
      if (d < 0.3) {
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * this.home.r;
        this.to = { x: this.home.x + Math.sin(a) * r, z: this.home.z + Math.cos(a) * r };
        this.rest = s.rest * (0.4 + Math.random());
      } else {
        moving = true;
        const turn = Math.atan2(dx, dz) - this.rotation.y;
        this.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-5 * dt));
        const nx = this.position.x + Math.sin(this.rotation.y) * speed * dt, nz = this.position.z + Math.cos(this.rotation.y) * speed * dt;
        const [x, z] = this.kind === 'vit' ? [nx, nz] : this.world.collision.resolve(nx, nz, s.radius);
        if (Math.hypot(x - nx, z - nz) > 0.01 || (this.kind !== 'vit' && this.world.height(x, z) < 0.2)) this.to = this.home;
        if (this.kind === 'vit' || this.world.height(x, z) >= 0.2) { this.position.x = x; this.position.z = z; }
      }
    }
    this.phase += moving ? speed * dt * 6 : 0;
    this.position.y = this.kind === 'vit' ? 0.16 + Math.sin(time * 2 + this.home.x) * 0.02 : this.world.floor(this.position.x, this.position.z) + (moving ? Math.abs(Math.sin(this.phase)) * s.bob : 0);
    this.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(this.phase * (this.kind === 'trau' ? 0.6 : 1) + (i % 3 ? Math.PI : 0)) * 0.5 : 0; });
  }
}

/** Đàn cò bay vòng trên trời, đập cánh. */
export class Birds extends T.Group {
  private wings: [T.Mesh, T.Mesh][] = [];
  constructor() {
    super();
    for (let i = 0; i < 7; i++) {
      const g = new T.Group(), b = new Builder();
      b.gem('#ffffff', { sx: 0.12, sy: 0.1, sz: 0.5 }).box('#f2a832', 0, 0, 0.62, 0.03, 0.03, 0.25);
      const pair = [-1, 1].map((s) => { const w = new Builder().gem('#ffffff', { x: 0.5 * s, sx: 0.55, sy: 0.02, sz: 0.2 }).build(); w.castShadow = false; g.add(w); return w; }) as [T.Mesh, T.Mesh];
      this.wings.push(pair);
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      g.position.set(row * 1.3 * side, 0, -row * 1.2);
      const m = b.build();
      m.castShadow = false;
      g.add(m);
      this.add(g);
    }
  }
  update(time: number, night: number) {
    this.visible = night < 0.7;
    const a = time * 0.07;
    this.position.set(Math.sin(a) * 38, 19 + Math.sin(time * 0.3), 14 + Math.cos(a) * 34);
    this.rotation.y = a + Math.PI / 2;
    this.wings.forEach(([l, r], i) => { const f = Math.sin(time * 6 + i) * 0.5; l.rotation.z = -f; r.rotation.z = f; });
  }
}

/** Xe máy, đầu xe hướng về +z. */
export function motorbike(b: Builder, color: string) {
  for (const k of [-0.62, 0.62]) b.add(new T.TorusGeometry(0.28, 0.075, 7, 16), '#22252b', { y: 0.35, z: k, ry: Math.PI / 2 }).add(new T.CylinderGeometry(0.1, 0.1, 0.1, 8), '#c9d2d8', { y: 0.35, z: k, rz: Math.PI / 2 });
  b.box(color, 0, 0.62, -0.42, 0.26, 0.26, 0.75).box(color, 0, 0.75, 0.42, 0.34, 0.6, 0.12, { rx: -0.3 }).box(color, 0, 0.4, 0.08, 0.3, 0.1, 0.6).box('#22252b', 0, 0.8, -0.35, 0.27, 0.1, 0.8);
  b.box('#22252b', 0, 1.08, 0.36, 0.62, 0.05, 0.05).ball('#fff6d8', 0, 0.98, 0.5, 0.09).box('#c92a2a', 0, 0.68, -0.82, 0.16, 0.08, 0.04).tube('#8f9aa3', 0.19, 0.36, -0.45, 0.05, 0.05, 0.1);
}

/** Xe máy chạy dọc phố, bên phải đường, dừng khi có người phía trước. */
export class Motorbike extends T.Group {
  private rider: Person;
  private speed = 0;
  private dir = 1;
  private pause = 0;
  honk = false;

  constructor(color: string, top: string, private x: number, private range: [number, number], private z: number, private y: number) {
    super();
    const b = new Builder();
    motorbike(b, color);
    this.rider = new Person({ top, bottom: '#2c2a30' });
    // Mũ bảo hiểm.
    const helmet = new Builder().ball(color, 0, 1.72, -0.02, 0.29, 0.22, 0.29).box('#22252b', 0, 1.68, 0.26, 0.34, 0.05, 0.12).build();
    this.rider.add(helmet);
    this.rider.position.set(0, 0.1, -0.25);
    this.rider.sit(0, 1.1);
    this.add(b.build(), this.rider);
    this.position.y = y;
  }

  update(dt: number, time: number, people: Spot[]) {
    this.honk = false;
    this.pause -= dt;
    const lane = this.z + this.dir * 1.55, x = this.x;
    const blocked = people.some((p) => { const ahead = (p.x - x) * this.dir; return ahead > 0 && ahead < 4 && Math.abs(p.z - lane) < 1; });
    if (blocked && this.speed > 2) this.honk = true;
    const want = blocked || this.pause > 0 ? 0 : 5.5;
    this.speed += Math.max(-14 * dt, Math.min(4 * dt, want - this.speed));
    this.x += this.speed * this.dir * dt;
    if ((this.x - this.range[this.dir > 0 ? 1 : 0]) * this.dir > 0) { this.x = this.range[this.dir > 0 ? 1 : 0]; this.dir *= -1; this.pause = 2 + Math.random() * 5; this.speed = 0; }
    this.position.set(this.x, this.y + Math.sin(time * 30) * 0.004 * this.speed, this.position.z + (this.z + this.dir * 1.55 - this.position.z) * (1 - Math.exp(-3 * dt)));
    const turn = (this.dir * Math.PI) / 2 - this.rotation.y;
    this.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
  }
}

/** Trận bóng của lũ trẻ. Người chơi chạy vào bóng là sút. */
export class Football {
  readonly group = new T.Group();
  readonly ball: T.Mesh;
  onGoal: (byPlayer: boolean) => void = () => {};
  onKick = () => {};
  private kids: Person[];
  private v = new T.Vector3();
  private last = false;
  private pause = 0;
  private cooldown = 0;
  private spin = new T.Quaternion();

  constructor(private area: Rect, private y: number) {
    const b = new Builder().ball('#f7f7f2', 0, 0, 0, 0.24);
    for (let k = 0; k < 8; k++) b.ball('#22252b', Math.sin(k * 2.4) * 0.17, ((k % 4) - 1.5) * 0.1, Math.cos(k * 2.4) * 0.17, 0.07);
    this.ball = b.build();
    this.kids = [['#e8442e', '#ffffff'], ['#2f9ad6', '#ffffff'], ['#e8442e', '#ffffff'], ['#2f9ad6', '#ffffff']].map(([top, bottom], i) => {
      const k = new Person({ top, bottom });
      k.scale.setScalar(0.68);
      k.position.set(this.cx + (i < 2 ? -2 : 2), y, this.cz + (i % 2 ? 4 : -4));
      return k;
    });
    this.group.add(this.ball, ...this.kids);
    this.center();
  }
  private get cx() { return (this.area.x0 + this.area.x1) / 2; }
  private get cz() { return (this.area.z0 + this.area.z1) / 2; }
  private center() { this.ball.position.set(this.cx, this.y + 0.26, this.cz); this.v.set(0, 0, 0); this.last = false; }

  update(dt: number, time: number, player: { x: number; y: number; z: number; heading: number; speed: number }, night: boolean) {
    const p = this.ball.position, a = this.area;
    this.kids.forEach((k) => { k.visible = !night; });
    this.cooldown -= dt;
    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.center(); }
    const kick = (dx: number, dz: number, power: number, mine: boolean) => {
      const l = Math.hypot(dx, dz) || 1;
      this.v.set((dx / l) * power, power * 0.28, (dz / l) * power);
      this.last = mine;
      this.cooldown = 0.35;
      if (mine) this.onKick();
    };
    if (this.pause <= 0 && this.cooldown <= 0 && Math.hypot(player.x - p.x, player.z - p.z) < 0.85 && player.y < this.y + 0.8)
      kick(Math.sin(player.heading) * 0.8 + (p.x - player.x) * 0.5, Math.cos(player.heading) * 0.8 + (p.z - player.z) * 0.5, 4 + player.speed * 1.1, true);
    // Mỗi đội có một đứa đuổi bóng, đứa kia giữ nhà.
    if (!night) this.kids.forEach((k, i) => {
      const red = i % 2 === 0, chase = i < 2, goalZ = red ? a.z1 : a.z0;
      const tx = chase ? p.x + (red ? -0.3 : 0.3) : T.MathUtils.clamp(p.x, this.cx - 1.3, this.cx + 1.3), tz = chase ? p.z - Math.sign(goalZ - p.z) * 0.4 : red ? a.z0 + 1 : a.z1 - 1;
      const dx = tx - k.position.x, dz = tz - k.position.z, d = Math.hypot(dx, dz), v = this.pause > 0 ? 0 : Math.min(chase ? 2.9 : 2, d * 3);
      if (d > 0.05) { k.position.x += (dx / d) * v * dt; k.position.z += (dz / d) * v * dt; k.rotation.y = v > 0.3 ? Math.atan2(dx, dz) : Math.atan2(p.x - k.position.x, p.z - k.position.z); }
      if (this.pause > 0) { k.pose(0, 0); k.wave(time + i); k.position.y = this.y + Math.abs(Math.sin(time * 7 + i)) * 0.2; } else { k.pose(time * 11 + i, v > 0.3 ? 0.8 : 0); k.position.y = this.y; }
      if (this.pause <= 0 && this.cooldown <= 0 && Math.hypot(k.position.x - p.x, k.position.z - p.z) < 0.6) kick(this.cx - p.x + (Math.random() - 0.5) * 7, goalZ - p.z, 4 + Math.random() * 3, false);
    });
    this.v.y -= 14 * dt;
    p.addScaledVector(this.v, dt);
    if (p.y < this.y + 0.26) { p.y = this.y + 0.26; this.v.y = Math.abs(this.v.y) > 1.2 ? Math.abs(this.v.y) * 0.5 : 0; }
    const drag = Math.exp(-(p.y < this.y + 0.3 ? 0.9 : 0.1) * dt);
    this.v.x *= drag;
    this.v.z *= drag;
    const axis = new T.Vector3(this.v.z, 0, -this.v.x), sp = axis.length();
    if (sp > 0.05) this.ball.quaternion.premultiply(this.spin.setFromAxisAngle(axis.divideScalar(sp), (sp * dt) / 0.24));
    if (this.pause > 0) { this.v.x *= 0.9; this.v.z *= 0.9; return; }
    const out = p.z < a.z0 ? -1 : p.z > a.z1 ? 1 : 0;
    if (out && Math.abs(p.x - this.cx) < 1.6 && p.y < this.y + 1.8) { this.pause = 2; this.onGoal(this.last); return; }
    // Quanh sân có lưới thấp nên bóng bật lại.
    if (p.x < a.x0) { p.x = a.x0; this.v.x = Math.abs(this.v.x) * 0.6; }
    if (p.x > a.x1) { p.x = a.x1; this.v.x = -Math.abs(this.v.x) * 0.6; }
    if (out) { p.z = out < 0 ? a.z0 : a.z1; this.v.z *= -0.6; }
  }
}

/** Ghe, thuyền thúng nhấp nhô cạnh bến. */
export class Boats extends T.Group {
  constructor(seaY: number) {
    super();
    const boat = new Builder();
    boat.box('#2f7f79', 0, 0.2, 0, 1.6, 0.6, 4.4).add(new T.ConeGeometry(0.8, 1.6, 4).rotateY(Math.PI / 4), '#2f7f79', { y: 0.2, z: 2.9, rx: Math.PI / 2, sx: 1.4, sz: 0.5 });
    boat.box('#a07a4c', 0, 0.48, 0, 1.3, 0.1, 4).box('#c92a2a', 0, 0.44, 0, 1.66, 0.12, 4.46).box('#f4f1ea', 0, 1, -0.9, 1.1, 1, 1.3).box('#c92a2a', 0, 1.55, -0.9, 1.4, 0.1, 1.6).tube('#8b5e38', 0, 1.6, 0.8, 0.05, 0.06, 2.4);
    boat.gem('#e8302a', { y: 2.6, z: 0.62, sx: 0.02, sy: 0.18, sz: 0.3 }).gem('#ffd23f', { y: 2.6, z: 0.62, sx: 0.03, sy: 0.07, sz: 0.07 });
    for (const s of [-1, 1]) boat.ball('#ffffff', 0.55 * s, 0.35, 3, 0.1).ball('#1a1212', 0.58 * s, 0.35, 3.06, 0.05);
    const round = (x: number, z: number) => { const b = new Builder().tube('#a58a52', 0, 0.12, 0, 0.85, 0.6, 0.45, 14).tube('#7d6535', 0, 0.35, 0, 0.72, 0.72, 0.02, 14).box('#8b5e38', 0.2, 0.42, 0, 0.1, 0.05, 1.6, { ry: 0.5 }), m = b.build(); m.position.set(x, seaY, z); return m; };
    const m = boat.build(), far = boat.build();
    m.position.set(-6.4, seaY, 75.5);
    far.position.set(24, seaY, 84);
    far.rotation.y = 1.9;
    this.add(m, far, round(5.6, 77.5), round(7.4, 79.5), round(-5.6, 80.8));
  }
  update(time: number, y: number) {
    this.children.forEach((m, i) => { m.position.y = y + Math.sin(time * 1.1 + i * 1.9) * 0.14; m.rotation.z = Math.sin(time * 0.9 + i) * 0.05; m.rotation.x = Math.cos(time * 0.8 + i * 2) * 0.04; });
  }
}
