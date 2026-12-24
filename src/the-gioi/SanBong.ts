import * as T from 'three';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

/** Sân bóng Cây Bàng: khung thành phía tây ở x = 266, chấm phạt đền cách 11 mét. */
const C = { x: 288, z: 112 }, GOAL = 266, SPOT = 277, WIDE = 3.66, HIGH = 2.44, V = new T.Vector3();
interface Shot { from: T.Vector3; to: T.Vector3; t: number; time: number; done: '' | 'vao' | 'cuu' | 'truot'; dir: number; vy: number; speed: number }

/** Sút phạt đền: ngắm bằng chuột, giữ để lấy lực, thả ra để sút. Mười quả một lượt. */
export class SanBong implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Sút phạt đền', note: '10 quả luân lưu ở sân bóng Cây Bàng', x: SPOT + 4, z: C.z, game: 'sut-phat' }];
  private ball = soloMesh('bong-da');
  private keeper = new Person({ top: '#ffd23f', bottom: '#23232b', shorts: true });
  private fans: Person[] = [];
  private y: number;
  private game: { n: number; goals: number; charge: number; wait: number; shot: Shot | null } | null = null;
  constructor(private w: TheGioi) {
    const y = this.y = w.d.world.height(C.x, C.z), c = document.createElement('canvas'), g = c.getContext('2d')!, k = 20;
    c.width = 48 * k; c.height = 32 * k;
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#5fae3c' : '#53a035'; g.fillRect(i * 4 * k, 0, 4 * k, c.height); }
    g.strokeStyle = '#ffffffe0'; g.lineWidth = 3;
    const box = (x0: number, z0: number, w0: number, d: number) => g.strokeRect(x0 * k, z0 * k, w0 * k, d * k), ring = (x: number, z: number, r: number, a = 0, b = 6.29) => { g.beginPath(); g.arc(x * k, z * k, r * k, a, b); g.stroke(); };
    box(2, 2, 44, 28); g.beginPath(); g.moveTo(24 * k, 2 * k); g.lineTo(24 * k, 30 * k); g.stroke(); ring(24, 16, 5);
    box(2, 7, 9, 18); box(37, 7, 9, 18); box(2, 11.5, 4, 9); box(42, 11.5, 4, 9);
    g.fillStyle = '#fff'; for (const x of [13, 24, 35]) { g.beginPath(); g.arc(x * k, 16 * k, 4, 0, 7); g.fill(); }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const lawn = new T.Mesh(new T.PlaneGeometry(48, 32).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    lawn.position.set(C.x, y + 0.05, C.z); lawn.receiveShadow = true;
    this.ball.position.set(SPOT, y + 0.2, C.z); this.keeper.position.set(GOAL + 0.3, y + 0.05, C.z);
    this.group.add(lawn, this.ball, this.keeper);
  }
  things(): Thing[] { const p = this.w.d.player.pos; return this.game || this.w.driving || Math.hypot(p.x - SPOT, p.z - C.z) > 8 ? [] : [{ x: SPOT + 1, z: C.z, reach: 6, weight: 2, label: 'Sút phạt đền', act: () => this.start() }]; }
  private start() {
    const { player, view, input, sound, ui } = this.w.d;
    this.game = { n: 0, goals: 0, charge: -1, wait: 0.8, shot: null };
    player.busy = true; player.hold(SPOT + 3.4, this.y + 0.05, C.z, -Math.PI / 2);
    view.yaw = Math.PI / 2; view.pitch = 0.06; view.first = 48; input.free = true;
    document.body.classList.add('aim'); player.root.visible = false;
    this.rest(); sound.whistle();
    ui.toast('Rê chuột chọn góc, giữ chuột hoặc Space lấy lực rồi thả ra để sút!', 5);
  }
  private rest() { this.ball.position.set(SPOT, this.y + 0.2, C.z); }
  private kick(power: number) {
    const g = this.game!, { view, sound } = this.w.d;
    view.camera.getWorldDirection(V);
    const o = view.camera.position, t = (GOAL - o.x) / Math.min(-0.05, V.x), wild = Math.max(0, power - 0.86) * 9;
    const to = new T.Vector3(GOAL, Math.max(this.y + 0.2, o.y + V.y * t + (power - 0.62) * 0.7 + (Math.random() - 0.35) * wild), o.z + V.z * t + (Math.random() - 0.5) * wild), speed = 13 + power * 17;
    // Thủ môn đoán: sút càng chậm càng dễ bị đọc đúng góc.
    const right = Math.random() < 0.72 - power * 0.28, side = Math.sign(to.z - C.z) || 1, dir = Math.abs(to.z - C.z) < 0.8 && Math.random() < 0.6 ? 0 : right ? side : -side;
    g.shot = { from: this.ball.position.clone(), to, t: 0, time: 11 / speed, done: '', dir, vy: 0, speed };
    g.n++; sound.kick();
  }
  private end() {
    const g = this.game!, { player, view, input } = this.w.d, before = this.w.state.coins, old = this.w.state.rong.games['sut-phat'] ?? 0;
    this.game = null; player.busy = false; view.first = 0; view.pitch = 0.36; input.free = false; player.root.visible = true;
    document.body.classList.remove('aim', 'charge');
    this.w.send({ type: 'tro-choi', id: 'sut-phat', score: g.goals });
    this.w.reward(`Ghi ${g.goals}/10 bàn`, this.w.state.coins - before, g.goals === 10 ? 'Hoàn hảo! Cả sân đứng dậy vỗ tay.' : g.goals > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
  }
  get busy() { return !!this.game; }
  nghi() { if (this.game) this.end(); }
  hook() { if (this.game && this.game.n >= 0) { return true; } return false; }
  hud() { const g = this.game; return g ? `Phạt đền · ${g.goals} bàn · quả ${Math.min(10, g.n + +!g.shot)}/10` : null; }
  update(dt: number, time: number) {
    const { player, input, sound, ui } = this.w.d, d = Math.hypot(player.pos.x - C.x, player.pos.z - C.z);
    this.group.visible = d < 520;
    if (d > 130) return;
    if (!this.fans.length) for (let i = 0; i < 7; i++) { const f = new Person({ top: ['#d9483b', '#2f7fd6', '#ffb02e', '#3f9f6a'][i % 4], bottom: '#2b2b38', hair: i % 2 ? 'dai' : 'bui' }); f.position.set(276 + i * 1.7 + (i % 3) * 0.4, this.y + 0.5 + (i % 4) * 0.44, 95 - (i % 4) * 0.85); this.fans.push(f); this.group.add(f); }
    const g = this.game, s = g?.shot, cheer = s?.done === 'vao';
    this.fans.forEach((f, i) => { if (cheer) { f.dance(time * 2 + i, 1); } else f.pose(0, 0); });
    const k = this.keeper, y = this.y + 0.05;
    if (!s) { k.position.set(GOAL + 0.3, y, C.z + (g ? Math.sin(time * 2.1) * 0.9 : 0)); k.rotation.set(0, Math.PI / 2, 0); if (g) k.pose(time * 9, 0.4); else k.pose(0, 0); }
    if (!g) return;
    player.hold(SPOT + 3.4, y, C.z, -Math.PI / 2);
    player.root.visible = false;
    if (g.wait > 0) g.wait -= dt;
    else if (!s) {
      const held = input.mouse || input.down('Space');
      if (held) { g.charge = Math.min(1, Math.max(0, g.charge) + dt / 1.05); } else if (g.charge > 0) { this.kick(Math.max(0.2, g.charge)); g.charge = -1; }
      const e = document.getElementById('cross')!;
      e.style.setProperty('--p', String(Math.max(0, g.charge))); document.body.classList.toggle('charge', g.charge > 0);
    }
    if (!s) return;
    s.t += dt;
    const q = Math.min(1, s.t / s.time), b = this.ball.position, go = Math.max(0, Math.min(1, (s.t - 0.17) / 0.42)), lean = s.dir * go;
    // Thủ môn bay người theo hướng đã đoán.
    k.rotation.set(-lean * 1.25, Math.PI / 2, 0, 'YXZ'); k.position.z = C.z + lean * 2.15; k.position.y = y + Math.sin(go * Math.PI) * 0.5 + Math.abs(lean) * 0.25; k.dive(go);
    if (!s.done) {
      b.lerpVectors(s.from, s.to, q); b.y += Math.sin(q * Math.PI) * 0.35; this.ball.rotation.z += dt * 18;
      if (q >= 1) {
        const dz = b.z - C.z, h = b.y - this.y, inside = Math.abs(dz) < WIDE - 0.1 && h < HIGH - 0.1, hand = Math.abs(dz - lean * 2.5) < 0.62 + 0.45 * go && h < 1.0 + 1.15 * (1 - Math.abs(lean) * 0.35);
        s.done = !inside ? 'truot' : hand ? 'cuu' : 'vao'; s.t = 0;
        if (s.done === 'vao') { g.goals++; sound.win(); ui.toast(['Vào! Góc cao không tưởng!', 'Vào rồi! Cả sân hò reo!', 'Bàn thắng đẹp mắt!'][g.goals % 3], 1.4); } else { sound.bad(); if (s.done === 'cuu') sound.kick(); ui.toast(s.done === 'cuu' ? 'Thủ môn bắt được rồi!' : Math.abs(Math.abs(dz) - WIDE) < 0.3 || Math.abs(h - HIGH) < 0.25 ? 'Dội khung! Tiếc quá!' : 'Ra ngoài mất rồi!', 1.4); }
        s.vy = 0;
      }
    } else {
      s.vy -= 14 * dt; b.y += s.vy * dt; if (b.y < this.y + 0.2) { b.y = this.y + 0.2; s.vy = Math.abs(s.vy) * 0.5; }
      b.x += (s.done === 'vao' ? (b.x > GOAL - 1.5 ? -5 : 0) : s.done === 'cuu' ? 4 : -s.speed * 0.8) * dt * Math.max(0, 1 - s.t);
      if (s.t > 1.3) { g.shot = null; g.wait = 0.25; this.rest(); if (g.n >= 10) this.end(); }
    }
  }
}
