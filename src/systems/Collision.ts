import * as T from 'three';

interface Box { x0: number; x1: number; z0: number; z1: number; top: number }
interface Circle { x: number; z: number; r: number }

/** Va chạm đơn giản trên mặt phẳng: hộp cho nhà, hình tròn cho cây và người. */
export class Collision {
  readonly boxes: Box[] = [];
  readonly circles: Circle[] = [];

  /** w, d là kích thước khi mặt tiền hướng nam; ry phải là bội số của 90 độ. */
  addBox(x: number, z: number, w: number, d: number, ry: number, top: number) {
    if (Math.abs(Math.sin(ry)) > 0.5) [w, d] = [d, w];
    this.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top });
  }
  addCircle(x: number, z: number, r: number) { this.circles.push({ x, z, r }); }

  insideBox(p: T.Vector3) {
    return this.boxes.some((b) => p.y < b.top && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1);
  }

  /** Đẩy một điểm bán kính r ra khỏi mọi vật cản. */
  resolve(x: number, z: number, r: number): [number, number] {
    for (const c of this.circles) {
      const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz), min = c.r + r;
      if (l < min && l > 0) { x = c.x + (dx / l) * min; z = c.z + (dz / l) * min; }
    }
    for (const b of this.boxes) {
      const push = [x - b.x0 + r, b.x1 + r - x, z - b.z0 + r, b.z1 + r - z];
      const m = Math.min(...push);
      if (m <= 0) continue;
      if (m === push[0]) x = b.x0 - r; else if (m === push[1]) x = b.x1 + r;
      else if (m === push[2]) z = b.z0 - r; else z = b.z1 + r;
    }
    return [x, z];
  }

  /** Khung dây để xem vùng va chạm (F3). */
  debugLines(ground: (x: number, z: number) => number): T.Group {
    const g = new T.Group(), mat = new T.LineBasicMaterial({ color: '#ff00aa' });
    for (const b of this.boxes) {
      const l = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(b.x1 - b.x0, 4, b.z1 - b.z0)), mat);
      l.position.set((b.x0 + b.x1) / 2, 2.6, (b.z0 + b.z1) / 2);
      g.add(l);
    }
    for (const c of this.circles) {
      const l = new T.LineSegments(new T.EdgesGeometry(new T.CylinderGeometry(c.r, c.r, 3, 10)), mat);
      l.position.set(c.x, ground(c.x, c.z) + 1.5, c.z);
      g.add(l);
    }
    return g;
  }
}
