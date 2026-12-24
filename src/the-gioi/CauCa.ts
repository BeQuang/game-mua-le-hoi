import * as T from 'three';
import { caCan, CA, type Ca, type Nuoc } from '../data/ca';
import { SEA, regionAt } from '../data/the-gioi';
import type { Person } from '../entities/Person';
import { bigHeight, inVillage, isWater } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { gauge } from './DanGian';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), TIP = new T.Vector3(), HAND = new T.Vector3(0.16, 0.86, 0.3);
/** Vùng nào thì coi là nước gì; vùng không ghi là ven biển hoặc ngoài khơi. */
const HO: Partial<Record<string, Nuoc>> = { 'mien-tay': 'song', 'pho-thi': 'ho', 'rung-thap': 'ho', 'ban-may': 'ho', 'doi-che': 'ho', 'cao-nguyen': 'ho', 'dinh-tuyet': 'tuyet', 'dao-lua': 'lua' };

/** Câu cá ở bất cứ bờ nước nào, hoặc ngay trên thuyền: chờ phao chìm, giật cần, rồi giữ Space vừa sức để kéo. */
export class CauCa implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Câu cá Miền Tây', note: 'Cá lóc, cá trê, tôm càng, có khi gặp cá tra dầu', x: -308, z: 26 },
    { name: 'Câu cá Biển Hồ', note: 'Hồ trên cao nguyên, đêm mưa có cá lạ', x: -638, z: -275 },
    { name: 'Câu cá Bãi Biển Nắng', note: 'Muốn cá lớn thì lấy thuyền ra khơi rồi bấm E', x: -214, z: 316 },
  ];
  private rod = soloMesh('can-cau');
  private float = soloMesh('phao');
  private line: T.Line;
  private catch: T.Object3D | null = null;
  private game: { at: 'quang' | 'cho' | 'can' | 'keo' | 'khoe'; t: number; x: number; z: number; o: Nuoc; ry: number; fish: Ca | null; kg: number; dist: number; pull: number; burst: number; swap: number; slack: number; boat: boolean; nib: number } | null = null;
  constructor(private w: TheGioi) {
    this.line = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(30), 3)), new T.LineBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.8 }));
    this.line.frustumCulled = false;
    this.rod.visible = this.float.visible = this.line.visible = false;
    this.group.add(this.rod, this.float, this.line);
  }
  get busy() { return !!this.game; }
  /** Chỗ thả phao: phía trước mặt có nước đủ sâu. */
  private spot(): { x: number; z: number; ry: number } | null {
    const { player } = this.w.d, p = player.pos, boat = this.w.driving, side = boat ? Math.PI / 2 : 0;
    for (const turn of [0, 0.5, -0.5, 1, -1]) for (const far of boat ? [7] : [5, 7.5]) { const a = player.body.heading + side + turn, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far; if (isWater(x, z) && bigHeight(x, z) < SEA - 0.5 && this.w.d.world.floor(x, z, SEA + 1) < SEA - 0.3) return { x, z, ry: a }; }
    return null;
  }
  things(): Thing[] {
    const { player } = this.w.d, b = player.body, boat = this.w.driving, p = player.pos;
    if (this.game || inVillage(p.x, p.z) || p.y > SEA + 5 || b.swim || (boat ? boat.spec.way !== 'nuoc' || Math.abs(boat.body.v) > 1.2 : b.speed > 0)) return [];
    const s = this.spot();
    return s ? [{ x: p.x, z: p.z, reach: 1, weight: 0.001, label: 'Câu cá', act: () => this.start(s) }] : [];
  }
  private habitat(x: number, z: number, boat: boolean): Nuoc { const h = HO[regionAt(x, z)?.id ?? '']; return h ?? (boat && ![[24, 0], [-24, 0], [0, 24], [0, -24]].some(([a, b]) => !isWater(x + a, z + b)) ? 'khoi' : 'bien'); }
  private start(s: { x: number; z: number; ry: number }) {
    const { player, sound, ui } = this.w.d, boat = !!this.w.driving;
    this.game = { at: 'quang', t: 0, ...s, o: this.habitat(s.x, s.z, boat), fish: null, kg: 0, dist: 0, pull: 0, burst: 0, swap: 0, slack: 0, boat, nib: 0 };
    if (!boat) player.busy = true;
    sound.pour();
    if (!Object.keys(this.w.state.rong.ca).length) ui.toast('Chờ phao chìm hẳn rồi bấm E để giật. Lúc kéo thì giữ Space, căng quá phải thả ra.', 6);
  }
  private stop() {
    const { player } = this.w.d;
    if (this.game && !this.game.boat) player.busy = false;
    this.game = null; this.rod.visible = this.float.visible = this.line.visible = false; gauge('');
    this.catch?.removeFromParent(); this.catch = null;
  }
  nghi() { this.stop(); }
  hook() {
    const g = this.game, { sound, ui } = this.w.d;
    if (!g) return false;
    if (g.at === 'can') {
      const e = this.w.troi, night = this.w.dark;
      g.fish = caCan(g.o, night, e.level.mua > 0.3, Math.random);
      const k = Math.random() ** 1.6; g.kg = Math.round((g.fish.kg[0] + (g.fish.kg[1] - g.fish.kg[0]) * k) * 10) / 10;
      g.at = 'keo'; g.t = 0; g.dist = 60; g.pull = 30; g.swap = 1; g.slack = 0; sound.pour();
    } else if (g.at === 'cho' || g.at === 'quang') { if (g.at === 'cho' && g.t < 0.6) return true; this.stop(); ui.toast('Thu cần.', 1); } else if (g.at === 'khoe' && g.t > 0.5) this.stop();
    return true;
  }
  hud(): string | null {
    const g = this.game;
    if (!g) return null;
    if (g.at === 'can') return 'CẮN CÂU! Bấm E!';
    if (g.at === 'keo') return g.pull > 80 ? 'Căng quá, thả Space ra!' : g.pull < 18 ? 'Chùng dây rồi, giữ Space!' : 'Giữ Space để kéo, căng quá thì thả';
    if (g.at === 'khoe') return `${g.fish!.name} · ${g.kg.toLocaleString('vi-VN')} ký`;
    return 'Đang câu · chờ phao chìm hẳn · E để thu cần';
  }
  private lose(why: string) { this.w.d.sound.bad(); this.w.d.ui.toast(why, 2.5); const g = this.game!; g.at = 'cho'; g.t = 0; g.swap = 3 + Math.random() * 4; g.nib = 0; gauge(''); }
  private land() {
    const g = this.game!, c = g.fish!, { sound, ui } = this.w.d, book = this.w.state.rong.ca, fresh = !(c.id in book), best = book[c.id] ?? 0, before = this.w.state.coins;
    this.w.send({ type: 'cau-ca', id: c.id, kg: g.kg });
    g.at = 'khoe'; g.t = 0; gauge('');
    this.catch = soloMesh(c.model, c.color); this.catch.scale.setScalar(Math.max(0.32, c.dai * (0.55 + 0.45 * ((g.kg - c.kg[0]) / (c.kg[1] - c.kg[0]))))); this.group.add(this.catch);
    if (fresh) sound.win(); else sound.good();
    const n = Object.keys(book).length;
    ui.toast(`${fresh ? 'Loài mới! ' : ''}${c.name} ${g.kg.toLocaleString('vi-VN')} ký. ${c.note}. +${this.w.state.coins - before} xu${fresh ? ` · Sổ cá ${n}/${CA.length}` : g.kg > best ? ' · Con lớn nhất từ trước tới giờ!' : ''}`, 5);
  }
  update(dt: number, time: number) {
    const g = this.game, { player, input, sound } = this.w.d;
    if (!g) return;
    const p = player.pos, boat = this.w.driving;
    if (g.boat ? !boat || Math.abs(boat.body.v) > 2.5 : !!boat) { this.stop(); return; }
    g.t += dt;
    if (g.at === 'quang' && g.t > 0.75) { g.at = 'cho'; g.t = 0; g.swap = 2.5 + Math.random() * 5; sound.pour(); }
    if (g.at === 'cho') {
      // Thỉnh thoảng cá rỉa mồi: phao nhúc nhích mà chưa chìm.
      g.nib = Math.max(0, g.nib - dt * 3);
      if (g.t > 1 && g.t < g.swap - 0.8 && Math.random() < dt * 0.35) { g.nib = 1; sound.tickTock(); }
      if (g.t > g.swap) { g.at = 'can'; g.t = 0; sound.pour(); }
    }
    if (g.at === 'can' && g.t > 1.15) { g.at = 'cho'; g.t = 0; g.swap = 2 + Math.random() * 5; this.w.d.ui.toast('Nó ăn mồi rồi chạy mất...', 1.6); }
    if (g.at === 'keo') {
      const f = g.fish!, on = input.down('Space');
      if ((g.swap -= dt) <= 0) { g.burst = g.burst ? 0 : 1; g.swap = g.burst ? 0.5 + Math.random() * 0.9 : 0.7 + Math.random() * 1.4; if (g.burst) sound.pour(); }
      g.pull = Math.max(0, Math.min(100, g.pull + ((on ? 42 : -52) + g.burst * 46 * f.khoe) * dt));
      g.dist += (on ? -(17 - g.burst * 9 * f.khoe) / (0.7 + f.khoe * 0.5) : g.burst * 7 * f.khoe) * dt; g.dist = Math.min(100, g.dist);
      if (on && Math.floor(time * 11) !== Math.floor((time - dt) * 11)) sound.tickTock();
      g.slack = g.pull <= 0 ? g.slack + dt : 0;
      gauge('', 'Căng dây', g.pull, 'Kéo cá vào', 100 - g.dist);
      if (g.pull >= 100) this.lose('Đứt dây rồi! Căng quá thì phải thả ra.');
      else if (g.slack > 1.6) this.lose('Dây chùng, cá sổng mất...');
      else if (g.dist <= 0) this.land();
    }
    if (g.at === 'khoe' && g.t > 5.5) { this.stop(); return; }
    // Vẽ cần, dây, phao theo nhân vật.
    const back = g.at === 'quang' ? Math.sin(Math.min(1, g.t / 0.5) * Math.PI) : g.at === 'keo' ? 0.35 + g.pull * 0.004 + Math.sin(time * 14) * 0.02 : 0, base = V.set(p.x, p.y, p.z);
    const hold = (q: Person) => q.fish(back, g.at === 'khoe');
    if (!g.boat) player.hold(p.x, player.body.y, p.z, g.ry, false, hold);
    else base.y += 0.5;
    const ry = g.ry, sin = Math.sin(ry), cos = Math.cos(ry);
    this.rod.visible = g.at !== 'khoe'; this.rod.position.set(base.x + HAND.x * cos + HAND.z * sin, base.y + HAND.y, base.z - HAND.x * sin + HAND.z * cos); this.rod.rotation.set(-back * 0.9, ry, 0, 'YXZ');
    const near = g.at === 'keo' ? 0.25 + g.dist / 100 * 1.2 : 1, sway = g.at === 'keo' ? Math.sin(time * 2.3) * 1.6 : 0, fx = p.x + (g.x - p.x) * near + cos * sway, fz = p.z + (g.z - p.z) * near - sin * sway;
    const fly = g.at === 'quang' ? Math.max(0, (g.t - 0.3) / 0.45) : 1, dip = g.at === 'can' ? 0.28 : g.at === 'keo' ? 0.12 : g.nib * 0.09 * Math.abs(Math.sin(time * 18));
    this.rod.updateMatrixWorld(); TIP.set(0, 1.75, 2.9).applyMatrix4(this.rod.matrixWorld);
    this.float.visible = this.line.visible = this.rod.visible;
    if (this.float.visible) {
      this.float.position.set(TIP.x + (fx - TIP.x) * fly, fly < 1 ? TIP.y + (SEA - TIP.y) * fly + Math.sin(fly * Math.PI) * 2 : SEA + 0.05 + Math.sin(time * 2) * 0.03 - dip, TIP.z + (fz - TIP.z) * fly);
      const a = this.line.geometry.getAttribute('position') as T.BufferAttribute, sag = g.at === 'keo' ? 0.1 : 0.9;
      for (let i = 0; i < 10; i++) { const k = i / 9; a.setXYZ(i, TIP.x + (this.float.position.x - TIP.x) * k, TIP.y + (this.float.position.y + 0.1 - TIP.y) * k - Math.sin(k * Math.PI) * sag, TIP.z + (this.float.position.z - TIP.z) * k); }
      a.needsUpdate = true;
    }
    if (this.catch) { this.catch.position.set(base.x + sin * 0.62, base.y + 1.15 + Math.sin(time * 3) * 0.03, base.z + cos * 0.62); this.catch.rotation.set(0, ry + Math.PI / 2, Math.sin(time * 9) * 0.07 * Math.max(0, 1 - g.t / 3)); }
  }
}
