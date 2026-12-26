import * as T from 'three';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const AT = { x: -612, z: -164 }, X = [-1.9, -0.95, 0, 0.95, 1.9], COLOR = ['#ff5d73', '#ffb52e', '#7de06a', '#48b6ff', '#c98bff'], KEYS = [['Digit1', 'KeyA'], ['Digit2', 'KeyS'], ['Digit3', 'KeyD'], ['Digit4', 'KeyW'], ['Digit5', 'Space']];

/** Đánh chiêng: già làng gõ trước một bài, người chơi gõ lại đúng thứ tự; mỗi lượt dài thêm một tiếng. */
export class CongChieng implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Cồng chiêng Buôn Ako Dhong', note: 'Nghe già làng đánh rồi đánh lại cho đúng', x: AT.x, z: AT.z + 4, game: 'cong-chieng' }];
  private lamps: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>[];
  private crowd: Person[] = [];
  private game: { song: number[]; i: number; show: boolean; wait: number; cheer: number } | null = null;
  private glow = [0, 0, 0, 0, 0];
  private y: number;
  constructor(private w: TheGioi) {
    this.y = w.d.world.height(AT.x, AT.z);
    this.lamps = X.map((x, i) => { const m = new T.Mesh(new T.CircleGeometry(0.42, 24), new T.MeshBasicMaterial({ color: COLOR[i], transparent: true, opacity: 0, depthWrite: false, fog: false, blending: T.AdditiveBlending })); m.position.set(AT.x + x, this.y + 1.35, AT.z + 0.32); this.group.add(m); return m; });
  }
  get busy() { return !!this.game; }
  things(): Thing[] { const p = this.w.d.player.pos; return this.game || this.w.driving || Math.hypot(p.x - AT.x, p.z - AT.z) > 8 ? [] : [{ x: AT.x, z: AT.z + 2, reach: 4.5, weight: 2, label: 'Đánh cồng chiêng', act: () => this.start() }]; }
  private start() {
    const { player, view, sound, ui } = this.w.d;
    this.game = { song: [], i: 0, show: true, wait: 1.4, cheer: 0 };
    player.busy = true; view.yaw = 0; view.pitch = 0.22; view.distance = 6.5;
    if (sound.station) sound.tune(-sound.station);
    this.more();
    ui.toast('Nhìn chiêng sáng, nhớ thứ tự rồi đánh lại bằng phím 1 tới 5. Bấm E để nghỉ.', 5);
  }
  private more() { const g = this.game!; g.song.push(Math.floor(Math.random() * 5)); if (g.song.length === 1) g.song.push(Math.floor(Math.random() * 5)); g.i = 0; g.show = true; }
  /** Số bài đã đánh đúng trọn vẹn. */
  private get score() { return this.game ? this.game.song.length - 2 : 0; }
  private end() {
    const { player, view } = this.w.d, score = this.score, before = this.w.state.coins, old = this.w.state.rong.games['cong-chieng'] ?? 0;
    this.game = null; player.busy = false; view.distance = 11;
    this.w.send({ type: 'tro-choi', id: 'cong-chieng', score });
    this.w.reward(`Đánh đúng ${score} bài chiêng`, this.w.state.coins - before, score > old ? 'Kỷ lục mới! Cả buôn vỗ tay.' : `Kỷ lục: ${old}`);
  }
  nghi() { if (this.game) this.end(); }
  hook() { if (!this.game) return false; this.end(); return true; }
  hud() { const g = this.game; return g ? `Cồng chiêng · ${g.show ? 'nghe cho kỹ' : `tới lượt bạn ${g.i}/${g.song.length}`} · ${this.score} bài` : null; }
  private hit(i: number) { this.glow[i] = 1; this.w.d.sound.gong(i); }
  update(dt: number, time: number) {
    const { player, input, sound, ui } = this.w.d, d = Math.hypot(player.pos.x - AT.x, player.pos.z - AT.z), g = this.game;
    this.group.visible = d < 90;
    if (!this.group.visible) return;
    if (!this.crowd.length) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 + i * 0.095) * 1, p = new Person({ outfit: 'thai', top: ['#20203a', '#7a1f2a', '#1f3f2f'][i % 3], bottom: '#1a1a24', accent: '#c9304b', sash: '#ffd23f', beard: i % 4 === 0, hair: i % 2 ? 'dai' : 'bui' }), x = AT.x + Math.cos(a) * 6.2, z = AT.z - 0.5 + Math.sin(a) * -4.6 * -1 + 3.4; p.position.set(x, this.w.d.world.floor(x, z), z); p.rotation.y = Math.atan2(AT.x - x, AT.z - z); this.crowd.push(p); this.group.add(p); }
    this.crowd.forEach((p, i) => { if (g ? g.cheer > 0 || g.song.length > 6 : i % 3 === 0) p.dance(time * 1.6, 1 + (i % 2)); else p.pose(0, 0); });
    this.lamps.forEach((m, i) => { this.glow[i] = Math.max(0, this.glow[i] - dt * 2.4); m.material.opacity = this.glow[i] * 0.85; m.scale.setScalar(1 + this.glow[i] * 0.35); });
    if (!g) return;
    g.cheer -= dt; g.wait -= dt;
    player.hold(AT.x, this.y, AT.z + 1.7, Math.PI, false, (p) => { const k = Math.max(...this.glow); if (!g.show && k > 0.3) p.dance(k * 2, 0); else p.pose(0, 0); });
    if (g.show) {
      if (g.wait > 0) return;
      if (g.i < g.song.length) { this.hit(g.song[g.i++]); g.wait = Math.max(0.3, 0.72 - g.song.length * 0.035); } else { g.show = false; g.i = 0; g.wait = 6; }
      return;
    }
    if (g.wait < 0) { ui.toast('Lâu quá, bài chiêng nguội mất rồi!'); sound.bad(); return this.end(); }
    for (let k = 0; k < 5; k++) {
      if (!KEYS[k].some((c) => input.hit(c))) continue;
      this.hit(k); g.wait = 6;
      if (g.song[g.i] !== k) { sound.bad(); ui.toast('Lạc nhịp mất rồi!', 2); return this.end(); }
      if (++g.i < g.song.length) continue;
      g.cheer = 1.6; ui.toast(['Hay lắm!', 'Chiêng ngân vang cả buôn!', 'Đúng rồi, nữa nào!'][g.song.length % 3], 1.4);
      this.more(); g.wait = 1.5;
      return;
    }
  }
}
