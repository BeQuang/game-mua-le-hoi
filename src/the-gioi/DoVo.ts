import * as T from 'three';
import type { Item } from '../shared/xay-dung';
import { soloMesh } from '../world/DaiLuc';
import type { TheGioi } from './TheGioi';

/** Đồ bị xe húc: thùng rác, ghế nhựa, cột đèn văng đi, lăn lóc một lúc; đi xa rồi quay lại thì đã được dọn về chỗ cũ. */
export class DoVo {
  readonly group = new T.Group();
  private bits: { item: Item; mesh: T.Mesh; v: T.Vector3; turn: T.Vector3; rest: boolean; age: number }[] = [];
  private wait = 0;
  constructor(private w: TheGioi) {
    w.d.world.collision.onSmash = (item, speed) => {
      const x = w.driving, a = x?.body.heading ?? 0, tall = item.m.startsWith('den'), mesh = soloMesh(item.m, item.tint);
      mesh.position.set(item.x, item.y, item.z); mesh.rotation.y = item.ry; mesh.scale.setScalar(item.s);
      const side = Math.random() - 0.5, push = Math.min(tall ? 5 : 13, speed * (tall ? 0.25 : 0.75));
      this.bits.push({ item, mesh, v: new T.Vector3(Math.sin(a + side) * push, tall ? 1.5 : 3 + speed * 0.16, Math.cos(a + side) * push), turn: tall ? new T.Vector3(Math.cos(a) * 2.2, 0, -Math.sin(a) * 2.2) : new T.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 11), rest: false, age: 0 });
      this.group.add(mesh);
      w.d.world.land.hide(item, true);
      w.d.sound.crash(tall ? 9 : 4);
      w.duoi.add(tall ? 0.2 : 0.06, 'Chạy ẩu, đổ hết đồ rồi!');
      if (this.bits.length > 28) this.back(0);
    };
  }
  private back(i: number) { const [b] = this.bits.splice(i, 1); b.mesh.removeFromParent(); b.mesh.geometry.dispose(); this.w.d.world.land.hide(b.item, false); this.w.d.world.collision.mend(b.item); }
  update(dt: number) {
    for (const b of this.bits) {
      if (b.rest) continue;
      const q = b.mesh.position, tall = b.item.m.startsWith('den'), low = this.w.d.world.floor(q.x, q.z, q.y + 0.5) + (tall ? 0.15 : 0.3);
      b.age += dt; b.v.y -= 18 * dt; q.addScaledVector(b.v, dt);
      if (tall) { const lie = Math.min(1.5, b.age * b.age * 2.6); b.mesh.rotation.set(0, 0, 0); b.mesh.rotateOnWorldAxis(AXIS.copy(b.turn).normalize(), lie); b.mesh.rotateY(b.item.ry); } else { b.mesh.rotation.x += b.turn.x * dt; b.mesh.rotation.y += b.turn.y * dt; b.mesh.rotation.z += b.turn.z * dt; }
      if (q.y < low) { q.y = low; b.v.y = Math.abs(b.v.y) * 0.35; b.v.x *= 0.6; b.v.z *= 0.6; b.turn.multiplyScalar(tall ? 1 : 0.55); if (b.age > (tall ? 1 : 0.6) && b.v.lengthSq() < 0.8) b.rest = true; }
      if (b.age > 6) b.rest = true;
    }
    if ((this.wait -= dt) > 0) return;
    this.wait = 1;
    const p = this.w.d.player.pos;
    for (let i = this.bits.length - 1; i >= 0; i--) if (Math.hypot(this.bits[i].item.x - p.x, this.bits[i].item.z - p.z) > 130) this.back(i);
  }
}
const AXIS = new T.Vector3();
