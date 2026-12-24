import type { Item } from './xay-dung.ts';

/** Hộp chắn; `turn` có khi nhà xoay góc lẻ, lúc đó x0..z1 chỉ là khung bao. */
export interface Box { x0: number; x1: number; z0: number; z1: number; top: number; /** Đáy vật cản, ví dụ lan can cầu: thuyền đi bên dưới không vướng. */ base?: number; /** Vách mỏng: chặn người, không chặn máy quay. */ thin?: boolean; turn?: { x: number; z: number; w: number; d: number; c: number; s: number } }
export interface Circle { x: number; z: number; r: number; /** Đỉnh vật cản, bỏ trống là cao vô hạn. */ top?: number; /** Chân vật cản, cho đồ ở tít trên cao. */ base?: number; /** Đồ nhẹ: xe chạy từ tốc độ này trở lên thì húc văng. */ soft?: { item: Item; speed: number; drag: number; gone: boolean } }

const CELL = 16, PAD = 2.6;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 2000) * 5000 + Math.floor(z / CELL) + 2000;

/** Va chạm trên mặt phẳng: hộp cho nhà, hình tròn cho cây và người. Vật đứng yên được chia ô để map lớn vẫn nhanh. */
export class Collision {
  readonly boxes: Box[] = [];
  readonly circles: Circle[] = [];
  /** Người và vật có thể đổi chỗ, luôn được xét. */
  private movers: Circle[] = [];
  private grid = new Map<number, { boxes: Box[]; circles: Circle[] }>();

  private file(x0: number, x1: number, z0: number, z1: number, put: (c: { boxes: Box[]; circles: Circle[] }) => void) {
    for (let x = Math.floor((x0 - PAD) / CELL); x <= Math.floor((x1 + PAD) / CELL); x++) for (let z = Math.floor((z0 - PAD) / CELL); z <= Math.floor((z1 + PAD) / CELL); z++) {
      const k = (x + 2000) * 5000 + z + 2000;
      let c = this.grid.get(k);
      if (!c) this.grid.set(k, (c = { boxes: [], circles: [] }));
      put(c);
    }
  }

  /** w, d là kích thước khi mặt tiền hướng nam. */
  addBox(x: number, z: number, w: number, d: number, ry: number, top: number, thin = false, base?: number): Box {
    const s = Math.sin(ry), c = Math.cos(ry);
    let b: Box;
    if (Math.abs(s) < 0.001 || Math.abs(c) < 0.001) {
      if (Math.abs(s) > 0.5) [w, d] = [d, w];
      b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, thin, base };
    } else {
      const hx = (Math.abs(c) * w + Math.abs(s) * d) / 2, hz = (Math.abs(s) * w + Math.abs(c) * d) / 2;
      b = { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, top, thin, base, turn: { x, z, w: w / 2, d: d / 2, c, s } };
    }
    this.boxes.push(b);
    this.file(b.x0, b.x1, b.z0, b.z1, (q) => q.boxes.push(b));
    return b;
  }
  /** Dỡ một vật cản đứng yên. */
  remove(o: Box | Circle) {
    const bo = <X>(a: X[], x: X) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); };
    if ('x0' in o) { bo(this.boxes, o); this.file(o.x0, o.x1, o.z0, o.z1, (q) => bo(q.boxes, o)); } else { bo(this.circles, o); this.file(o.x - o.r, o.x + o.r, o.z - o.r, o.z + o.r, (q) => bo(q.circles, o)); }
  }
  addCircle(x: number, z: number, r: number, top?: number, base?: number): Circle {
    const c = { x, z, r, top, base };
    this.circles.push(c);
    this.file(x - r, x + r, z - r, z + r, (q) => q.circles.push(c));
    return c;
  }
  /** Vật cản biết đi: đổi x, z của kết quả trả về là vật cản dời theo. */
  addMover(x: number, z: number, r: number): Circle { const c = { x, z, r }; this.movers.push(c); return c; }

  removeMover(c: Circle) { const i = this.movers.indexOf(c); if (i >= 0) this.movers.splice(i, 1); }

  /** Có đồ nhẹ bị húc văng. */
  onSmash: (item: Item, speed: number) => void = () => {};
  /** Xe lao qua: hất văng đồ nhẹ trên đường đi, trả về phần tốc độ bị mất. */
  smash(x: number, z: number, r: number, y: number, speed: number): number {
    let lost = 0;
    for (const c of this.grid.get(key(x, z))?.circles ?? []) {
      if (!c.soft || c.soft.gone || speed < c.soft.speed || y > c.top! || Math.hypot(x - c.x, z - c.z) > c.r + r) continue;
      c.soft.gone = true; lost = Math.max(lost, c.soft.drag);
      this.onSmash(c.soft.item, speed);
    }
    return lost;
  }
  mend(item: Item) { for (const c of this.circles) if (c.soft?.item === item) c.soft.gone = false; }

  /** Khối chắn tầm nhìn máy quay. */
  insideBox(p: { x: number; y: number; z: number }) {
    return !!this.grid.get(key(p.x, p.z))?.boxes.some((b) => {
      if (b.thin || p.y >= b.top || (b.base !== undefined && p.y < b.base) || p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1) return false;
      const t = b.turn;
      if (!t) return true;
      const dx = p.x - t.x, dz = p.z - t.z;
      return Math.abs(dx * t.c - dz * t.s) < t.w && Math.abs(dx * t.s + dz * t.c) < t.d;
    });
  }

  /** Đẩy một điểm bán kính r ra khỏi mọi vật cản. `y` là độ cao của vật bay, cao hơn nóc thì không vướng. */
  resolve(x: number, z: number, r: number, y = -99): [number, number] {
    const cell = this.grid.get(key(x, z));
    for (const list of [this.movers, cell?.circles]) if (list) for (const c of list) {
      if ((c.top !== undefined && y > c.top) || (c.base !== undefined && y < c.base) || c.soft?.gone) continue;
      const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz), min = c.r + r;
      if (l < min && l > 0) { x = c.x + (dx / l) * min; z = c.z + (dz / l) * min; }
    }
    if (cell) for (const b of cell.boxes) {
      if (y > b.top || (b.base !== undefined && y < b.base)) continue;
      const t = b.turn;
      if (t) {
        const dx = x - t.x, dz = z - t.z, lx = dx * t.c - dz * t.s, lz = dx * t.s + dz * t.c, px = t.w + r - Math.abs(lx), pz = t.d + r - Math.abs(lz);
        if (px <= 0 || pz <= 0) continue;
        const nx = px < pz ? Math.sign(lx || 1) * (t.w + r) : lx, nz = px < pz ? lz : Math.sign(lz || 1) * (t.d + r);
        x = t.x + nx * t.c + nz * t.s;
        z = t.z - nx * t.s + nz * t.c;
        continue;
      }
      const push = [x - b.x0 + r, b.x1 + r - x, z - b.z0 + r, b.z1 + r - z], m = Math.min(...push);
      if (m <= 0) continue;
      if (m === push[0]) x = b.x0 - r; else if (m === push[1]) x = b.x1 + r;
      else if (m === push[2]) z = b.z0 - r; else z = b.z1 + r;
    }
    return [x, z];
  }
}
