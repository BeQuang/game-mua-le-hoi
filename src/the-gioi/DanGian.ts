import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import type { RegionId } from '../data/the-gioi';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const $ = (id: string) => document.getElementById(id)!;
/** Thanh đo dùng chung: `t` là vị trí kim, `d` là phần đã đầy của thanh dưới. */
export function gauge(kind: '' | 'plain' | 'mid', a = '', t = 0, b = '', d = 0) {
  const e = $('reel'); e.hidden = !a;
  if (!a) return;
  e.className = kind; e.children[0].textContent = a; e.children[2].textContent = b;
  (e.children[2] as HTMLElement).hidden = (e.children[3] as HTMLElement).hidden = !b;
  e.style.setProperty('--t', `${t}%`); e.style.setProperty('--d', `${d}%`);
}
/** Phần chung của các trò hội làng: chỗ đứng, người xem, tính điểm lúc xong. */
abstract class Hoi implements TroNho {
  readonly group = new T.Group();
  abstract readonly places: Place[];
  protected y: number;
  protected crowd: Person[] = [];
  constructor(protected w: TheGioi, protected at: { x: number; z: number }, private seats: [number, number, number][], private region: RegionId) { this.y = w.d.world.height(at.x, at.z); }
  abstract get busy(): boolean;
  protected abstract start(): void;
  protected abstract play(dt: number, time: number): void;
  protected idle(_time: number) { /* mỗi trò tự lo cảnh lúc chưa chơi */ }
  protected cheer = 0;
  things(): Thing[] {
    const p = this.w.d.player.pos, q = this.places[0];
    return this.busy || this.w.driving || Math.hypot(p.x - q.x, p.z - q.z) > 7 ? [] : [{ x: q.x, z: q.z, reach: 6, weight: 2, label: q.name, act: () => { this.w.d.player.busy = true; this.start(); } }];
  }
  abstract hook(): boolean;
  abstract hud(): string | null;
  protected over(score: number, title: string, note: string) {
    const { player, view } = this.w.d, q = this.places[0], id = q.game!, before = this.w.state.coins, old = this.w.state.rong.games[id] ?? 0;
    player.busy = false; player.root.visible = true; view.distance = 11; view.first = 0; gauge('');
    Object.assign(player.body, { x: q.x, z: q.z, y: this.w.d.world.floor(q.x, q.z), vy: 0, speed: 0 });
    this.w.send({ type: 'tro-choi', id, score });
    this.w.reward(title, this.w.state.coins - before, score > old ? `Kỷ lục mới! ${note}` : `${note} Kỷ lục: ${old}`);
  }
  update(dt: number, time: number) {
    const p = this.w.d.player.pos, d = Math.hypot(p.x - this.at.x, p.z - this.at.z);
    this.group.visible = d < 170;
    if (!this.group.visible) return;
    if (d < 70) {
      if (!this.crowd.length) for (const [x, z, ry] of this.seats) { const q = new Person(pick(looksFor(this.region))); q.position.set(this.at.x + x, this.w.d.world.floor(this.at.x + x, this.at.z + z), this.at.z + z); q.rotation.y = ry; this.crowd.push(q); this.group.add(q); }
      this.cheer -= dt;
      this.crowd.forEach((q, i) => { if (this.cheer > 0) q.dance(time * 2 + i * 0.3, 1); else { q.pose(0, 0); if ((i + Math.floor(time / 4)) % 5 === 0) q.wave(time); } });
    }
    if (this.busy) this.play(dt, time); else this.idle(time);
  }
}

/** Ném còn Bản Mây: giữ Space lấy lực, thả ra để quả còn bay lọt vòng trên ngọn cây còn. */
export class NemCon extends Hoi {
  readonly places: Place[] = [{ name: 'Ném còn Bản Mây', note: 'Tám quả, ném lọt vòng tròn trên ngọn tre', x: -20, z: -254, game: 'nem-con' }];
  private ball = soloMesh('qua-con');
  private pole = soloMesh('cot-con');
  private g: { n: number; score: number; row: number; power: number; aim: number; wind: number; wait: number; fly: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; done: boolean } | null } | null = null;
  constructor(w: TheGioi) {
    super(w, { x: -20, z: -266 }, [[-5, 5, 1.4], [-5.4, 7, 1.5], [-5, 9.4, 1.8], [5, 5.4, -1.4], [5.3, 7.6, -1.5], [5, 10, -1.9]], 'ban-may');
    this.pole.position.set(this.at.x, this.y, this.at.z); this.group.add(this.pole, this.ball);
    w.d.world.collision.addCircle(this.at.x, this.at.z, 0.35);
    this.ball.position.set(this.at.x + 1.2, this.y + 0.9, this.at.z + 9);
  }
  get busy() { return !!this.g; }
  private gust() { return Math.round((Math.random() * 2 - 1) * 10) / 10; }
  protected start() {
    const { view, ui, sound } = this.w.d;
    this.g = { n: 0, score: 0, row: 0, power: -1, aim: 0, wind: this.gust(), wait: 0.5, fly: null };
    view.yaw = 0; view.first = 58; this.w.d.player.root.visible = false; sound.gong(2);
    ui.toast('Giữ Space lấy lực rồi thả ra để ném. A D để nhắm, nhớ coi chừng gió.', 5);
  }
  private get far() { return 9 + Math.min(4, Math.floor(this.g!.n / 2)); }
  nghi() { const g = this.g; if (!g) return; this.g = null; this.over(g.score, `Ném còn được ${g.score} điểm`, 'Nghỉ tay chút, quả còn vẫn đợi.'); }
  hook() { return !!this.g; }
  hud() { const g = this.g; return g ? `Ném còn · ${g.score} điểm · quả ${Math.min(8, g.n + 1)}/8 · gió ${Math.abs(g.wind) < 0.15 ? 'lặng' : `${g.wind > 0 ? 'sang phải' : 'sang trái'} ${['nhẹ', 'vừa', 'mạnh'][Math.min(2, Math.floor(Math.abs(g.wind) * 3))]}`}` : null; }
  protected play(dt: number, time: number) {
    const g = this.g!, { player, input, sound, ui, view } = this.w.d, x = this.at.x, z = this.at.z + this.far;
    if (g.wait > 0) g.wait -= dt;
    const ready = !g.fly && g.wait <= 0;
    if (ready) {
      g.aim = Math.max(-0.35, Math.min(0.35, g.aim + input.moveX * dt * 0.28));
      if (input.down('Space') || input.mouse) g.power = Math.min(1, Math.max(0, g.power) + dt * 0.62);
      else if (g.power > 0.05) {
        const v = 12 + g.power * 10, a = 1.08;
        g.fly = { x, y: this.y + 1.95, z: z - 0.4, vx: Math.sin(g.aim) * v * Math.cos(a), vy: v * Math.sin(a), vz: -Math.cos(g.aim) * v * Math.cos(a), t: 0, done: false };
        g.power = -1; sound.pour();
      } else g.power = -1;
    }
    view.yaw = -g.aim; view.pitch = -0.52;
    const swing = time * (g.power > 0 ? 9 : 4), f = g.fly;
    player.hold(x, this.w.d.world.floor(x, z), z, Math.PI - g.aim, false, (p) => { p.pose(0, 0); if (!f || f.t < 0.35) p.wave(f ? 0 : time * 1.3); });
    player.root.visible = false;
    if (!f) this.ball.position.set(x + 0.5 + Math.sin(swing) * 0.22, this.y + 1.95 + Math.cos(swing) * 0.25, z - 1.3);
    else {
      const z0 = f.z;
      f.t += dt; f.vy -= 14 * dt; f.vx += g.wind * 1.5 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      if (!f.done && z0 >= this.at.z && f.z < this.at.z) {
        f.done = true;
        const miss = Math.hypot(f.x - x, f.y - (this.y + 9.35));
        if (miss < 0.86) { const mid = miss < 0.35; g.row++; g.score += (mid ? 3 : 2) + +(g.row > 2); this.cheer = 1.6; sound.win(); ui.toast(mid ? 'Trúng hồng tâm! Bản mình được mùa rồi!' : g.row > 2 ? `Lọt vòng ${g.row} quả liên tiếp!` : 'Lọt vòng rồi!', 1.8); }
        else { g.row = 0; sound.bad(); ui.toast(miss < 1.25 ? 'Chạm vòng, tiếc quá!' : f.y > this.y + 9.35 ? 'Mạnh tay quá!' : 'Nhẹ tay quá!', 1.6); if (miss < 1.25) { f.vz *= -0.3; f.vx *= -0.5; } }
      }
      if (f.y < this.y + 0.2 || f.t > 4) { g.fly = null; g.n++; g.wind = this.gust(); g.wait = 0.45; if (g.n >= 8) { const s = g.score; this.g = null; this.over(s, `Ném còn được ${s} điểm`, s >= 14 ? 'Già bản khen nức nở.' : 'Hội còn dài, ném nữa đi!'); return; } }
      else this.ball.position.set(f.x, f.y, f.z);
    }
    this.ball.rotation.set(f ? Math.atan2(-f.vy, f.vz) : 0, 0, Math.sin(time * 3) * 0.2);
    gauge(ready ? 'plain' : '', ready ? 'Lực ném' : '', Math.max(0, g.power) * 100);
  }
}

const NIEU = [['5 xu và kẹo dừa!', 5], ['Kẹo đậu phộng!', 3], ['Bánh cốm!', 3], ['Một con gà luộc! Trúng lớn!', 6], ['Bột mì trắng xoá cả đầu!', 1], ['Nước! Ướt như chuột lột!', 0], ['Trái ớt... chia buồn nha.', 1]] as const;
/** Bịt mắt đập niêu: nghe bà con chỉ đường, canh đúng chỗ rồi vung gậy. */
export class DapNieu extends Hoi {
  readonly places: Place[] = [{ name: 'Bịt mắt đập niêu', note: 'Nghe bà con chỉ đường rồi vung gậy, ba lượt đập', x: 320, z: 85.5, game: 'dap-nieu' }];
  private pots: { mesh: T.Mesh; x: number; what: number; gone: boolean }[] = [];
  private bits: { mesh: T.Mesh; v: T.Vector3; t: number }[] = [];
  private stick = soloMesh('gay-tre');
  private g: { x: number; z: number; ry: number; left: number; score: number; hits: number; swing: number; peek: number; tell: number; t: number; walk: number } | null = null;
  constructor(w: TheGioi) {
    super(w, { x: 320, z: 71 }, [[-6, 3, 1.2], [-6.2, 5.4, 1.4], [-6, 8, 1.6], [6, 3.2, -1.2], [6.2, 5.6, -1.4], [6, 8.2, -1.6], [-6, 10.6, 1.9], [6, 10.8, -1.9]], 'pho-thi');
    const rack = soloMesh('gia-nieu'); rack.position.set(this.at.x, this.y, this.at.z); this.group.add(rack, this.stick);
    for (const s of [-4.6, 4.6]) w.d.world.collision.addCircle(this.at.x + s, this.at.z, 0.4);
    for (let i = 0; i < 7; i++) { const mesh = soloMesh('nieu-dat'), x = this.at.x - 3.6 + i * 1.2; mesh.position.set(x, this.y + 2.62, this.at.z); this.pots.push({ mesh, x, what: i, gone: false }); this.group.add(mesh); }
    this.stick.visible = false;
  }
  get busy() { return !!this.g; }
  protected start() {
    const { view, ui, sound } = this.w.d, order = NIEU.map((_, i) => i).sort(() => Math.random() - 0.5);
    this.pots.forEach((p, i) => { p.gone = false; p.mesh.visible = true; p.what = order[i]; });
    this.g = { x: this.at.x + (Math.random() - 0.5) * 4, z: this.at.z + 11.5, ry: Math.PI + (Math.random() - 0.5) * 1.2, left: 3, score: 0, hits: 0, swing: 0, peek: 3.2, tell: 1, t: 60, walk: 0 };
    view.pitch = 0.16; view.distance = 6; sound.hitDrum(0, true);
    ui.toast('Nhìn kỹ hàng niêu đi, sắp bịt mắt rồi! W S để bước, A D để xoay, Space để đập.', 3.4);
  }
  nghi() { const g = this.g; if (!g) return; this.g = null; this.stick.visible = false; document.body.classList.remove('blind'); this.over(g.score, `Đập bể ${g.hits} niêu, ${g.score} điểm`, 'Tháo khăn ra cho dễ thở.'); }
  hook() { if (this.g) this.hit(); return !!this.g; }
  hud() { const g = this.g; return g ? g.peek > 0 ? `Bịt mắt sau ${Math.ceil(g.peek)}...` : `Đập niêu · còn ${g.left} lượt · ${Math.ceil(g.t)} giây · ${g.score} điểm` : null; }
  private hit() { const g = this.g!; if (g.peek > 0 || g.swing > 0 || g.left <= 0) return; g.swing = 0.6; this.w.d.sound.pour(); }
  /** Bà con đứng ngoài hò: xoay trái, xoay phải, tới, lui, hay đập. */
  private call() {
    const g = this.g!, p = this.pots.filter((q) => !q.gone).sort((a, b) => Math.hypot(a.x - g.x, this.at.z + 1 - g.z) - Math.hypot(b.x - g.x, this.at.z + 1 - g.z))[0];
    if (!p) return '';
    const dx = p.x - g.x, dz = this.at.z - g.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - g.ry, off = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.abs(off) > 2.2 ? 'Quay lưng lại rồi, xoay người đi!' : Math.abs(off) > (d < 2.4 ? 0.42 : 0.24) ? `${Math.abs(off) > 0.8 ? 'Xoay' : 'Nhích'} sang ${off > 0 ? 'trái' : 'phải'}!` : d > 5 ? 'Đúng hướng rồi, tới nữa đi!' : d > 1.7 ? 'Tới chút nữa, chút nữa thôi!' : d < 0.8 ? 'Lui lại, lui lại!' : 'ĐẬP ĐI! ĐẬP!';
  }
  protected play(dt: number) {
    const g = this.g!, { player, input, sound, ui, view } = this.w.d;
    if (g.peek > 0) { if ((g.peek -= dt) <= 0) { document.body.classList.add('blind'); sound.gong(1); } } else {
      g.t -= dt;
      if (input.hit('Space')) this.hit();
      g.ry -= input.moveX * dt * 1.15;
      const v = -input.moveZ * 2.3; g.walk += Math.abs(v) * dt * 2.1;
      g.x = Math.max(this.at.x - 5.4, Math.min(this.at.x + 5.4, g.x + Math.sin(g.ry) * v * dt)); g.z = Math.max(this.at.z - 2, Math.min(this.at.z + 13, g.z + Math.cos(g.ry) * v * dt));
      if ((g.tell -= dt) <= 0) { g.tell = 0.3; const t = this.call(), e = $('blindtell'); if (e.textContent !== t) { e.textContent = t; if (t.startsWith('ĐẬP')) sound.good(); else sound.talk(); } }
    }
    if (g.swing > 0) {
      const was = g.swing; g.swing -= dt;
      if (was > 0.3 && g.swing <= 0.3) {
        g.left--;
        const hx = g.x + Math.sin(g.ry) * 1.35, hz = g.z + Math.cos(g.ry) * 1.35, p = this.pots.filter((q) => !q.gone).sort((a, b) => Math.hypot(a.x - hx, this.at.z - hz) - Math.hypot(b.x - hx, this.at.z - hz))[0];
        if (p && Math.hypot(p.x - hx, this.at.z - hz) < 0.85) {
          const [t, n] = NIEU[p.what]; p.gone = true; p.mesh.visible = false; g.score += n; g.hits++; this.cheer = 1.8; sound.crash(8); if (n > 2) sound.win();
          for (let i = 0; i < 9; i++) { const m = soloMesh('manh-nieu'); m.position.copy(p.mesh.position); this.group.add(m); this.bits.push({ mesh: m, v: new T.Vector3((Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4), t: 0 }); }
          ui.toast(`Bể rồi! ${t}`, 2.2);
        } else { sound.bad(); ui.toast('Vụt trúng không khí! Bà con cười nghiêng ngả.', 1.8); }
      }
    }
    const k = g.swing > 0 ? Math.sin((1 - g.swing / 0.6) * Math.PI) : 0;
    player.hold(g.x, this.w.d.world.floor(g.x, g.z), g.z, g.ry, false, (p) => { p.pose(g.walk, input.moveZ && g.peek <= 0 ? 0.5 : 0); p.drum(0, 0); p.drum(-1.6 * (1 - k), -1.6 * (1 - k)); });
    this.stick.visible = true; this.stick.position.set(g.x + Math.sin(g.ry) * 0.42, player.pos.y + 1.25 + (1 - k) * 0.25, g.z + Math.cos(g.ry) * 0.42); this.stick.rotation.set(-1.25 + k * 1.5, g.ry, 0, 'YXZ');
    view.yaw = g.ry + Math.PI;
    this.litter(dt);
    if (g.swing <= 0 && (g.left <= 0 || g.t <= 0 || g.hits >= 3)) { const s = g.score; this.g = null; this.stick.visible = false; document.body.classList.remove('blind'); this.over(s, `Đập bể ${g.hits} niêu, ${s} điểm`, g.hits === 3 ? 'Bịt mắt mà như không bịt!' : 'Vui là chính!'); }
  }
  private litter(dt: number) {
    for (const b of this.bits) { b.t += dt; b.v.y -= 16 * dt; b.mesh.position.addScaledVector(b.v, dt); b.mesh.rotation.x += dt * 7; if (b.mesh.position.y < this.y + 0.06) { b.mesh.position.y = this.y + 0.06; b.v.set(0, 0, 0); b.mesh.rotation.x = 0; } if (b.t > 5) b.mesh.removeFromParent(); }
    this.bits = this.bits.filter((b) => b.t <= 5);
  }
  protected idle(time: number) { this.litter(1 / 60); this.pots.forEach((p, i) => { p.mesh.rotation.z = Math.sin(time * 1.3 + i) * 0.05; }); }
}

/** Kéo co miền Tây: bấm Space đúng nhịp hò dô, sai nhịp là trượt chân. */
export class KeoCo extends Hoi {
  readonly places: Place[] = [{ name: 'Kéo co miền Tây', note: 'Bấm đúng nhịp hò dô, thắng ba hiệp', x: -313, z: 61.5, game: 'keo-co' }];
  private rope: T.Mesh;
  private flag: T.Mesh;
  private us: Person[] = [];
  private them: Person[] = [];
  private g: { round: number; won: number; t: number; pos: number; v: number; hit: number; wait: number; clean: number; last: number; long: number } | null = null;
  constructor(w: TheGioi) {
    super(w, { x: -313, z: 57 }, [[-4, -3.4, 0.2], [-1.6, -3.6, 0], [1, -3.5, 0], [3.6, -3.4, -0.2], [-6, -3.2, 0.4], [6, -3.2, -0.4]], 'mien-tay');
    this.rope = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 14, 7).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: '#d9b98a' }));
    this.flag = new T.Mesh(new T.BoxGeometry(0.05, 0.5, 0.34).translate(0, -0.2, 0), new T.MeshLambertMaterial({ color: '#d92b3a' }));
    const mark = (x: number, c: string) => { const m = new T.Mesh(new T.PlaneGeometry(0.12, 3).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.position.set(this.at.x + x, w.d.world.floor(this.at.x + x, this.at.z) + 0.06, this.at.z); this.group.add(m); };
    mark(0, '#ffffff'); mark(-2.4, '#d92b3a'); mark(2.4, '#d92b3a');
    this.group.add(this.rope, this.flag);
  }
  get busy() { return !!this.g; }
  protected start() {
    const { view, ui, sound } = this.w.d;
    this.g = { round: 1, won: 0, t: 0, pos: 0, v: 0, hit: 0, wait: 1.4, clean: 0, last: 0, long: 0 };
    view.yaw = 0.25; view.pitch = 0.22; view.distance = 11; sound.whistle();
    ui.toast('Bấm Space khi kim ở giữa vạch xanh. Hò dô ta nào!', 4);
  }
  nghi() { const g = this.g; if (!g) return; this.g = null; this.over(g.won * 4, `Thắng ${g.won}/3 hiệp kéo co`, 'Buông dây rồi, bên kia té ngửa!'); this.line(0, 0, 0); }
  hook() { if (this.g) this.pull(); return !!this.g; }
  hud() { const g = this.g; return g ? `Kéo co · hiệp ${g.round}/3 · thắng ${g.won} hiệp${g.clean > 2 ? ` · ${g.clean} nhịp liền` : ''}` : null; }
  private get pin() { return 50 + 50 * Math.sin(this.g!.t * (2.7 + this.g!.round * 0.55)); }
  private pull() {
    const g = this.g!, { sound, ui } = this.w.d;
    if (g.wait > 0 || g.t - g.last < 0.28) return;
    g.last = g.t;
    const off = Math.abs(this.pin - 50);
    if (off < 9) { g.v -= 0.95 + Math.min(0.4, g.clean * 0.08); g.clean++; g.hit = 1; sound.hitDrum(0, true); if (g.clean % 4 === 0) ui.toast('Hò dô! Đều tay lắm!', 1); } else if (off < 20) { g.v -= 0.55; g.hit = 0.6; g.clean = 0; sound.hitDrum(0, false); } else { g.v += 0.5; g.clean = 0; sound.bad(); ui.toast('Trượt chân rồi!', 0.9); }
  }
  protected play(dt: number, time: number) {
    const g = this.g!, { player, input, sound, ui } = this.w.d;
    if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) sound.gong(0); } else {
      g.t += dt; g.hit = Math.max(0, g.hit - dt * 2.5);
      if (input.hit('Space')) this.pull();
      // Đội bạn kéo đều, hiệp sau khoẻ hơn, lâu lâu gồng lên một nhịp.
      g.v += (0.5 + g.round * 0.14 + Math.max(0, Math.sin(g.t * 1.1)) * 0.25 + Math.max(0, g.long - 22) * 0.04 * Math.sign(g.pos || 1)) * dt; g.long += dt; g.v *= Math.exp(-1.5 * dt); g.pos += g.v * dt;
      if (Math.abs(g.pos) >= 2.4) {
        const win = g.pos < 0; if (win) { g.won++; this.cheer = 2; sound.win(); } else sound.bad();
        ui.toast(win ? 'Thắng hiệp này rồi! Cả xóm hò reo!' : 'Đội bạn khoẻ quá! Hiệp sau gỡ lại.', 2);
        g.round++; g.pos = 0; g.v = 0; g.wait = 2.2; g.clean = 0; g.long = 0; g.last = 0;
        if (g.round > 3) { const n = g.won; this.g = null; this.over(n * 4, `Thắng ${n}/3 hiệp kéo co`, n === 3 ? 'Vô địch miền Tây!' : 'Tập thêm rồi quay lại nghen!'); this.line(time, 0, 0); return; }
      }
    }
    this.line(time, g.pos, g.wait > 0 ? 0 : 0.5 + g.hit);
    player.hold(this.at.x - 1.5 + g.pos, this.w.d.world.floor(this.at.x - 1.5 + g.pos, this.at.z), this.at.z, Math.PI / 2, false, (p) => { p.row(time * 3, 0.4 + g.hit); p.rotation.x = -0.22 - g.hit * 0.16; });
    if (g.round <= 3) gauge('mid', 'Nhịp hò dô', this.pin, 'Dây kéo về phía mình', 50 - g.pos * 20.8);
  }
  /** Đặt hai đội dọc sợi dây, lệch theo dây. */
  private line(time: number, pos: number, power: number) {
    const x0 = this.at.x + pos, y = this.y + 0.86;
    this.rope.position.set(x0, y, this.at.z - 0.16); this.flag.position.set(x0, y, this.at.z - 0.16);
    if (!this.us.length) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const p = new Person(pick(looksFor('mien-tay'))); (s < 0 ? this.us : this.them).push(p); this.group.add(p); }
    for (const [team, s] of [[this.us, -1], [this.them, 1]] as const) team.forEach((p, i) => { const x = x0 + s * (i * 1.15 + (s < 0 ? 2.7 : 1.6)); p.position.set(x, this.w.d.world.floor(x, this.at.z), this.at.z); p.rotation.set(power ? -0.22 - power * 0.1 : 0, -s * Math.PI / 2, 0, 'YXZ'); if (power) p.row(time * 3 + i * 0.2, power); else p.row(0, 0); });
  }
  protected idle(time: number) { this.line(time, 0, 0); }
}
