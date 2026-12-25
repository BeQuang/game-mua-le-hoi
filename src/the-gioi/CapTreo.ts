import type { Thing } from '../village/Village';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const ENDS = [{ x: 38, z: -301, name: 'ga Sa Pa', to: 'lên đỉnh Fansipan' }, { x: -38, z: -490, name: 'ga Fansipan', to: 'về Sa Pa' }];
/** Cáp treo Sa Pa: đứng ở ga bấm E, cabin tới thì lên, sang ga bên kia thì tự xuống. */
export class CapTreo implements TroNho {
  readonly places: Place[] = [{ name: 'Cáp treo Sa Pa', note: 'Từ ruộng bậc thang lên tới đỉnh Fansipan', x: ENDS[0].x, z: ENDS[0].z }];
  private ride: { from: number; k: number; on: boolean; time: number } | null = null;
  constructor(private w: TheGioi) {}
  things(): Thing[] { const p = this.w.d.player.pos; return this.ride || this.w.driving ? [] : ENDS.flatMap((e, i) => Math.hypot(e.x - p.x, e.z - p.z) < 9 ? [{ x: e.x, z: e.z, reach: 8, label: `Đi cáp treo ${e.to}`, act: () => { this.ride = { from: i, k: -1, on: false, time: 0 }; this.w.d.player.busy = true; this.w.d.ui.toast('Đợi cabin tới rồi lên nhé. Bấm E nếu đổi ý.', 3); } }] : []); }
  get busy() { return !!this.ride; }
  hud() { return this.ride ? (this.ride.on ? `Cáp treo ${ENDS[this.ride.from].to} · kéo chuột để ngắm cảnh` : 'Cabin sắp tới...') : null; }
  /** Giữa đường mà bấm E thì vẫn ngồi yên; chưa lên cabin thì được đổi ý. */
  hook() { if (!this.ride) return false; if (!this.ride.on) { this.ride = null; this.w.d.player.busy = false; } return true; }
  update(dt: number) {
    const r = this.ride, { player, world, sound } = this.w.d;
    if (!r) return;
    r.time += dt;
    const e = ENDS[r.from], land = world.land;
    if (!r.on) {
      const y = world.floor(e.x, e.z);
      player.hold(e.x, y, e.z, player.body.heading);
      for (let k = 0; k < land.cabinCount; k++) { const c = land.cabin(k); if (Math.hypot(c.x - e.x, c.z - e.z) < 4.5 && land.leaving(k, r.from)) { r.on = true; r.k = k; r.time = 0; sound.door(); break; } }
      return;
    }
    const c = land.cabin(r.k), o = ENDS[1 - r.from];
    player.hold(c.x, c.y - land.cabinDrop, c.z, Math.atan2(o.x - e.x, o.z - e.z));
    if (r.time < 6 || Math.hypot(c.x - o.x, c.z - o.z) > 4.2) return;
    this.toi();
  }
  /** Phím X: chưa lên cabin thì thôi không đi, đang ngồi thì tới ga bên kia luôn. */
  nghi() { if (this.ride?.on) this.w.fade('Tới ga', () => this.toi()); else this.hook(); }
  private toi() {
    const r = this.ride, { player, world, sound, ui } = this.w.d; if (!r) return; const o = ENDS[1 - r.from];
    this.ride = null; player.busy = false;
    Object.assign(player.body, { x: o.x, z: o.z + (r.from ? 1 : -1), y: world.floor(o.x, o.z), vy: 0, speed: 0 });
    sound.door(); ui.toast(`Tới ${o.name} rồi!`);
  }
}
