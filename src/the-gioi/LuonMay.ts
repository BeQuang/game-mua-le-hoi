import * as T from 'three';
import { SEA } from '../data/the-gioi';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const HO = { x: 138, z: 682 }, R = 12.6, DOT = 9, MAU = 480, V = new T.Vector3(), W = new T.Vector3();
/** Chương mở trận đấu lại sau khi đã thắng trong cốt truyện. */
export const CHUONG_LUON = 22;
type Pha = 'boi' | 'ngoi' | 'phun' | 'dap' | 'thua';

/** LƯƠN MÁY trong Hồ Trăng: bơi quanh cung trăng, ngóc đầu phun nước, quật đuôi tạo sóng. Bắn nước vào miệng lúc nó há ra. */
export class LuonMay implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Đấu Lươn Máy', note: 'Mở khi xong chương Lươn Máy của cốt truyện', x: HO.x + 23, z: HO.z + 14, game: 'luon-may' }];
  private head = soloMesh('luon-dau');
  private body = Array.from({ length: DOT }, (_, i) => { const m = soloMesh('luon-dot'); m.scale.setScalar(1.05 - i * 0.075); return m; });
  private wave = new T.Mesh(new T.TorusGeometry(1, 0.05, 8, 72).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.85 }));
  private y: number;
  private trail: { x: number; y: number; z: number }[] = [];
  private g: { hp: number; dry: number; safe: number; a: number; dir: number; up: number; pha: Pha; t: number; shot: number; wave: number; hurt: number; time: number; turn: number; win?: () => void; lose?: () => void } | null = null;

  private left = MAU;
  constructor(private w: TheGioi) {
    this.y = w.d.world.height(HO.x + 24, HO.z);
    this.head.rotation.order = 'YXZ'; this.wave.visible = false;
    this.group.add(this.head, ...this.body, this.wave); this.group.visible = false;
  }
  get on() { return !!this.g; }
  /** Đang phun nước bắn thoải mái, không tính là một trò khoá phím. */
  get busy() { return false; }
  things(): Thing[] {
    const p = this.w.d.player.pos, q = this.places[0];
    return this.g || this.w.driving || this.w.state.rong.story[0] <= CHUONG_LUON || Math.hypot(p.x - q.x, p.z - q.z) > 6 ? [] : [{ x: q.x, z: q.z, reach: 4, weight: 2, label: 'Đấu lại với Lươn Máy', act: () => this.start() }];
  }
  hook() { return false; }
  hud(): string | null { const g = this.g; return g && g.pha !== 'thua' ? `Lươn Máy ${'█'.repeat(Math.ceil((g.hp / MAU) * 12))}${'░'.repeat(12 - Math.ceil((g.hp / MAU) * 12))} · còn khô ${'●'.repeat(g.dry)}${'○'.repeat(5 - g.dry)}` : null; }
  /** `win`, `lose`: dùng trong cốt truyện; bỏ trống thì là đấu lại lấy điểm. */
  start(win?: () => void, lose?: () => void) {
    const { ui, sound } = this.w.d, sung = this.w.vui.sung;
    if (!sung.on) sung.toggle(true);
    // Thua thì lần sau con lươn chưa kịp hồi hết sức.
    const hp = win ? Math.min(MAU, this.left + 140) : MAU;
    this.g = { hp, dry: 5, safe: 3, a: Math.PI, dir: 1, up: -2, pha: 'boi', t: 3.5, shot: 0, wave: 0, hurt: 0, time: 0, turn: 0, win, lose };
    this.trail = []; this.group.visible = true;
    sound.gong(0); sound.boom();
    ui.toast('Lươn Máy trồi lên kìa! Chờ nó há miệng rồi phun nước vào. Thấy sóng thì bấm Space nhảy qua.', 5);
  }
  stop() { this.g = null; this.group.visible = false; this.wave.visible = false; }
  /** Giọt nước của người chơi có trúng con lươn không. */
  hit(p: T.Vector3): boolean {
    const g = this.g; if (!g || g.pha === 'thua') return false;
    if (p.distanceTo(W.set(0, 0.2, 0.9).applyMatrix4(this.head.matrixWorld)) < 2.1) { const open = g.pha === 'phun' || g.pha === 'ngoi'; g.hp -= open ? 1.5 : 0.35; g.hurt = 0.12; if (g.hp <= 0) this.fall(); return true; }
    return this.body.some((m) => p.distanceTo(m.position) < 1.4);
  }
  /** Quả nước của lươn trúng người chơi. */
  splash(p: T.Vector3): boolean {
    const g = this.g, q = this.w.d.player.pos;
    if (!g || g.safe > 0 || Math.hypot(p.x - q.x, p.z - q.z) > 0.8 || p.y > q.y + 1.8) return false;
    this.wet(); return true;
  }
  private wet() {
    const g = this.g!, { sound } = this.w.d, e = document.getElementById('flash')!;
    g.dry--; g.safe = 1.3; sound.pour(); sound.bad();
    e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.4 }, { opacity: 0 }], 500);
    this.left = g.hp;
    if (g.dry <= 0) { const lose = g.lose; this.stop(); this.w.vui.sung.toggle(false); if (lose) lose(); else this.w.d.ui.toast('Ướt như chuột lột! Nghỉ một chút rồi thử lại nhé.', 3); }
  }
  private fall() {
    const g = this.g!; g.pha = 'thua'; g.t = 3.6; g.hp = 0; this.wave.visible = false;
    this.w.d.sound.crash(20); this.w.d.ui.toast('Xẹt xẹt... Lươn Máy chập mạch rồi!', 3);
  }
  private finish() {
    const g = this.g!, { win } = g; this.stop(); this.w.vui.sung.toggle(false); this.w.d.sound.win();
    if (win) return win();
    const score = Math.max(1, g.dry * 4 + Math.max(0, Math.round(40 - g.time / 5))), before = this.w.state.coins, old = this.w.state.rong.games['luon-may'] ?? 0;
    this.w.send({ type: 'tro-choi', id: 'luon-may', score });
    this.w.reward(`Hạ Lươn Máy, ${score} điểm`, this.w.state.coins - before, score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
  }
  update(dt: number, time: number) {
    const g = this.g; if (!g) return;
    const { player, sound, world } = this.w.d, p = player.pos, half = g.hp < MAU / 2;
    g.time += dt; g.safe -= dt; g.hurt -= dt; g.t -= dt;
    if (g.pha !== 'thua' && Math.hypot(p.x - HO.x, p.z - HO.z) > 75) { const lose = g.lose; this.stop(); this.w.vui.sung.toggle(false); if (lose) lose(); return; }
    // Bơi vòng quanh hồ, ưu tiên lại gần phía người chơi.
    const want = Math.atan2(p.x - HO.x, p.z - HO.z), off = Math.atan2(Math.sin(want - g.a), Math.cos(want - g.a)), still = g.pha !== 'boi';
    if (g.pha === 'boi') { if ((g.turn -= dt) <= 0) { g.turn = 2.5 + Math.random() * 2; g.dir = Math.sign(off) || 1; } g.a += g.dir * dt * (half ? 0.62 : 0.46); }
    const high = { boi: -0.4, ngoi: 4.2, phun: 4.4, dap: 5.6, thua: -4 }[g.pha];
    g.up += (high - g.up) * (1 - Math.exp(-(g.pha === 'thua' ? 0.9 : 3) * dt));
    const x = HO.x + Math.sin(g.a) * R, z = HO.z + Math.cos(g.a) * R, y = SEA + g.up + Math.sin(time * 3) * 0.25;
    if (g.pha === 'boi' && g.t <= 0) { g.pha = 'ngoi'; g.t = 0.9; sound.horn(); }
    else if (g.pha === 'ngoi' && g.t <= 0) { g.pha = Math.random() < (half ? 0.45 : 0.25) ? 'dap' : 'phun'; g.t = g.pha === 'phun' ? (half ? 3.4 : 2.8) : 0.8; g.shot = 0.2; }
    else if (g.pha === 'phun') {
      if ((g.shot -= dt) <= 0) {
        g.shot = half ? 0.42 : 0.62;
        const from = W.set(0, 0, 3).applyMatrix4(this.head.matrixWorld).clone(), n = half ? 3 : 1;
        for (let i = 0; i < n; i++) { const tx = p.x + (i - (n - 1) / 2) * 3 + player.body.speed * Math.sin(player.body.heading) * 0.35, tz = p.z + player.body.speed * Math.cos(player.body.heading) * 0.35, dx = tx - from.x, dz = tz - from.z, d = Math.hypot(dx, dz), s = d / 13; V.set(dx / s, (p.y + 0.9 - from.y) / s + 4.5 * s, dz / s); this.w.vui.sung.shoot(from, V, V.length(), 'luon', 4.5, 0.03); }
        sound.pour();
      }
      if (g.t <= 0) { g.pha = 'boi'; g.t = half ? 2.2 : 3.4; }
    } else if (g.pha === 'dap' && g.t <= 0) { g.pha = 'boi'; g.t = 2.6; g.wave = 0.01; sound.boom(); }
    else if (g.pha === 'thua' && g.t <= 0) return this.finish();
    // Sóng nước lan ra từ hồ, đứng dưới đất là bị ướt.
    if (g.wave > 0) {
      g.wave += dt; const r = 17 + g.wave * 9;
      this.wave.visible = r < 34; this.wave.position.set(HO.x, this.y + 0.3, HO.z); this.wave.scale.set(r, 14, r);
      (this.wave.material as T.MeshBasicMaterial).opacity = Math.max(0, 0.9 - (r - 17) / 22);
      if (g.safe <= 0 && Math.abs(Math.hypot(p.x - HO.x, p.z - HO.z) - r) < 0.6 && p.y < world.floor(p.x, p.z) + 0.45) this.wet();
      if (r > 34) { g.wave = 0; this.wave.visible = false; }
      if (!this.g) return;
    }
    // Đầu nhìn theo người chơi khi ngóc lên, nhìn theo hướng bơi khi bơi.
    const face = still ? Math.atan2(p.x - x, p.z - z) : g.a + (g.dir * Math.PI) / 2, da = Math.atan2(Math.sin(face - this.head.rotation.y), Math.cos(face - this.head.rotation.y));
    this.head.position.set(x, y, z); this.head.rotation.y += da * Math.min(1, 5 * dt);
    this.head.rotation.x += ((g.pha === 'phun' ? 0.16 : g.pha === 'dap' ? -0.7 : g.pha === 'thua' ? Math.sin(time * 20) * 0.2 : 0) - this.head.rotation.x) * Math.min(1, 6 * dt);
    this.head.rotation.z = g.hurt > 0 || g.pha === 'thua' ? Math.sin(time * 50) * 0.06 : 0;
    this.head.updateMatrixWorld();
    // Thân nối theo vệt đầu, uốn lên xuống mặt nước.
    const last = this.trail[0];
    if (!last || Math.hypot(last.x - x, last.z - z) > 0.2) this.trail.unshift({ x, y, z });
    this.trail.length = Math.min(this.trail.length, DOT * 10 + 12);
    let px = x, py = y, pz = z;
    this.body.forEach((m, i) => {
      const k = (i + 1) * 0.165, a = g.a - g.dir * k, tx = HO.x + Math.sin(a) * R, tz = HO.z + Math.cos(a) * R, hump = Math.sin(time * 2.4 - i * 1.05) * 0.9 - 0.7, neck = Math.max(0, 1 - i / 2.6);
      const ty = SEA + hump * (1 - neck) + (g.up - 0.9 - i * 0.7) * neck;
      const q = m.position; if (!this.trail[1]) q.set(tx, ty, tz); q.lerp(V.set(tx, g.pha === 'thua' ? SEA - 3 : ty, tz), Math.min(1, 6 * dt));
      m.lookAt(px, py, pz); px = q.x; py = q.y; pz = q.z;
    });
  }
}
