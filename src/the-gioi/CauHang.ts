import * as T from 'three';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

/** Chỗ xếp chồng trên bến và độ cao mặt bến. */
const AT = { x: 624, z: 68, y: 2.2 }, H = 2.6, WIDE = 6, COLORS = ['#d9483b', '#2f7fd6', '#ffb02e', '#3f9f6a', '#8a5fd0', '#e8782a', '#2a9d95'];
interface Box { mesh: T.Mesh; x: number; y: number; vx: number; vy: number; spin: number; state: 'treo' | 'roi' | 'yen' | 'do' }

/** Cẩu hàng ở Cảng Hải Phòng: thùng đung đưa trên cẩu, thả đúng lúc để xếp chồng càng cao càng tốt. */
export class CauHang implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Cẩu hàng Hải Phòng', note: 'Thả thùng đúng lúc, xếp chồng cao nhất có thể', x: AT.x, z: 60, game: 'cau-hang' }];
  private rope: T.Mesh;
  private boxes: Box[] = [];
  private game: { n: number; score: number; lives: number; t: number; wait: number; perfect: number; top: number; look: number } | null = null;
  constructor(private w: TheGioi) {
    this.rope = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 30, 6).translate(0, 15, 0), new T.MeshLambertMaterial({ color: '#33363f' }));
    this.rope.visible = false;
    this.group.add(this.rope);
  }
  get busy() { return !!this.game; }
  things(): Thing[] { const p = this.w.d.player.pos; return this.game || this.w.driving || Math.hypot(p.x - AT.x, p.z - 62) > 9 ? [] : [{ x: AT.x, z: 62, reach: 8, weight: 2, label: 'Lái cẩu xếp hàng', act: () => this.start() }]; }
  private start() {
    const { player, view, ui, sound } = this.w.d;
    this.wipe();
    this.game = { n: 0, score: 0, lives: 3, t: 0, wait: 0.3, perfect: 0, top: AT.y, look: AT.y };
    player.busy = true; player.root.visible = false; view.yaw = Math.PI; view.pitch = 0.16; view.distance = 22; sound.horn();
    ui.toast('Bấm Space hoặc E để thả thùng. Lệch nhiều là đổ, có ba lần lỡ tay.', 5);
  }
  private wipe() { for (const b of this.boxes) b.mesh.removeFromParent(); this.boxes = []; }
  private end() {
    const g = this.game!, { player, view } = this.w.d, before = this.w.state.coins, old = this.w.state.rong.games['cau-hang'] ?? 0;
    this.game = null; player.busy = false; player.root.visible = true; view.distance = 11; this.rope.visible = false;
    Object.assign(player.body, { x: AT.x, z: 60, y: this.w.d.world.floor(AT.x, 60) });
    this.boxes = this.boxes.filter((b) => b.state === 'yen' || (b.mesh.removeFromParent(), false));
    this.w.send({ type: 'tro-choi', id: 'cau-hang', score: g.score });
    this.w.reward(`Xếp được ${g.n} thùng, ${g.score} điểm`, this.w.state.coins - before, g.score > old ? 'Kỷ lục mới của cảng!' : `Kỷ lục: ${old}`);
  }
  nghi() { if (this.game) this.end(); }
  hook() { if (!this.game) return false; this.drop(); return true; }
  hud() { const g = this.game; return g ? `Cẩu hàng · ${g.score} điểm · cao ${g.n} thùng · còn ${g.lives} lần lỡ` : null; }
  private drop() { const b = this.boxes.at(-1); if (b?.state === 'treo') { b.state = 'roi'; b.vy = 0; this.w.d.sound.door(); } }
  private below() { return this.boxes.filter((b) => b.state === 'yen').at(-1); }

  update(dt: number) {
    const { player, input, view, sound, ui } = this.w.d, g = this.game, d = Math.hypot(player.pos.x - AT.x, player.pos.z - AT.z);
    this.group.visible = d < 260;
    if (!g) { if (d > 260 && this.boxes.length) this.wipe(); return; }
    if (input.hit('Space')) this.drop();
    // Đứng giữa chỗ thoáng, máy quay nhìn lên cao dần theo chồng thùng.
    g.look += (g.top - g.look) * (1 - Math.exp(-2 * dt));
    player.hold(AT.x, g.look + 1.5, AT.z, 0); player.root.visible = false;
    void view;
    let b = this.boxes.at(-1);
    if (g.lives > 0 && (g.wait -= dt) <= 0 && (!b || b.state !== 'treo') && !this.boxes.some((q) => q.state === 'roi')) {
      const mesh = soloMesh('sg-container', COLORS[this.boxes.length % COLORS.length]);
      this.group.add(mesh); g.t = Math.random() < 0.5 ? 0 : Math.PI;
      b = { mesh, x: 0, y: 0, vx: 0, vy: 0, spin: 0, state: 'treo' }; this.boxes.push(b);
    }
    this.rope.visible = b?.state === 'treo';
    if (b?.state === 'treo') {
      g.t += dt * Math.min(3.1, 1.25 + g.n * 0.11);
      b.x = AT.x + Math.cos(g.t) * (6.5 + Math.min(3, g.n * 0.25)); b.y = g.top + 7.5;
      this.rope.position.set(b.x, b.y + H, AT.z);
    }
    for (const q of this.boxes) {
      if (q.state === 'roi') {
        q.vy -= 26 * dt; q.y += q.vy * dt;
        const under = this.below(), off = under ? q.x - under.x : q.x - AT.x, floor = under ? under.y + H : AT.y;
        if (q.y <= floor) {
          if (under && Math.abs(off) > WIDE * 0.48) { q.state = 'do'; q.vx = Math.sign(off) * 3; q.spin = -Math.sign(off) * 1.8; g.lives--; g.perfect = 0; sound.crash(9); ui.toast(g.lives ? 'Đổ mất rồi!' : 'Hết lượt!', 1.6); g.wait = 1.1; } else {
            const sharp = Math.abs(off) < 0.45;
            q.y = floor; q.state = 'yen'; g.n++; g.top = floor + H; g.perfect = sharp ? g.perfect + 1 : 0;
            // Thả thật khít thì thùng tự ngay ngắn và được cộng dồn.
            if (sharp && under) q.x = under.x;
            g.score += sharp ? 3 + Math.min(4, g.perfect) : Math.abs(off) < 1.4 ? 2 : 1; g.wait = 0.45;
            sound.crash(3); if (sharp) { sound.good(); ui.toast(g.perfect > 1 ? `Khít rịt! Liên tiếp ${g.perfect}` : 'Khít rịt!', 1.2); }
          }
        }
      } else if (q.state === 'do') { q.vy = Math.max(-30, q.vy - 26 * dt); q.x += q.vx * dt; q.y += q.vy * dt; q.mesh.rotation.z += q.spin * dt; q.mesh.visible = q.y > AT.y - 12; }
      q.mesh.position.set(q.x, q.y, AT.z);
    }
    if (g.lives <= 0 && g.wait < -0.4) this.end();
  }
}
