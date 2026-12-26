import { DOC, DOC_XA } from '../data/rong';
import type { TheGioi } from './TheGioi';

/** Bay xe: đo quãng bay của mọi xe trên bờ; lao từ dốc nhảy và đáp an toàn thì được tính dốc đó. */
export class BayDoc {
  /** Rơi xuống nước hoặc bị kéo về chỗ khác thì cú bay không tính. */
  cancel() { this.air = null; }
  private air: { x: number; z: number; t: number; ramp: number; top: number } | null = null;
  constructor(private w: TheGioi) {}
  /** Đang bay cao, để máy quay và chữ trên màn hình biết. */
  text: string | null = null;
  update(dt: number) {
    const x = this.w.driving, { ui, sound } = this.w.d;
    this.text = null;
    if (!x || x.spec.way !== 'bo') { this.air = null; return; }
    const b = x.body, high = b.y - this.w.d.world.floor(b.x, b.z, b.y + 0.5);
    if (!b.grounded && high > 0.35) {
      const a = (this.air ??= { x: b.x, z: b.z, t: 0, ramp: DOC.findIndex(([X, Z]) => Math.hypot(X - b.x, Z - b.z) < 9), top: 0 });
      a.t += dt; a.top = Math.max(a.top, high);
      const far = Math.hypot(b.x - a.x, b.z - a.z);
      if (a.t > 0.45) this.text = `Đang bay ${Math.round(far)} m`;
      return;
    }
    const a = this.air;
    if (!a || !b.grounded) return;
    this.air = null;
    const far = Math.hypot(b.x - a.x, b.z - a.z), rong = this.w.state.rong, fresh = a.ramp >= 0 && !rong.jumps.includes(a.ramp);
    if (a.t < 0.6 || far < 9) return;
    if (a.ramp >= 0 && far < DOC_XA) { if (fresh) ui.toast(`Bay được ${Math.round(far)} m. Cần ${DOC_XA} m, thử xe jeep và lấy đà xa hơn!`, 3); return; }
    const before = this.w.state.coins, best = far > rong.leap && rong.leap > 0;
    if (this.w.d.world.height(b.x, b.z) < -0.6) return;
    this.w.send({ type: 'bay-doc', i: a.ramp, metres: far });
    if (fresh && a.ramp >= 0) { sound.win(); this.w.reward(`Bay dốc ${Math.round(far)} m!`, this.w.state.coins - before, `Đã chinh phục ${rong.jumps.length}/${DOC.length} dốc`); } else if (far > 14) { sound.good(); ui.toast(`Cú bay ${Math.round(far)} m, ${a.t.toFixed(1)} giây trên không!${best ? ' Xa nhất từ trước tới nay!' : ''}`, 2.5); }
  }
}
