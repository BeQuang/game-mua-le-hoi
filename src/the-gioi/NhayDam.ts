import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { clockText, pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const AT = { x: -323, z: 281 }, BPM = 116, BEAT = 60 / BPM, BEATS = 88, FALL = 1.7, KEYS = [['KeyA', 'ArrowLeft'], ['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp'], ['KeyD', 'ArrowRight']], COLOR = ['#ff5d73', '#48b6ff', '#ffd23f', '#5fd66f'], TURN = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
interface Note { at: number; lane: number; hit: number }

/** Sân khấu Sóng Nhạc: mũi tên rơi tới vạch thì bấm đúng phím, nhân vật nhảy theo. */
export class NhayDam implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Sân khấu Sóng Nhạc', note: 'Nhảy theo nhạc, bấm mũi tên đúng nhịp', x: AT.x, z: AT.z + 6, game: 'nhay-dam' }];
  private crew: Person[] = [];
  private crowd: Person[] = [];
  private beams: T.Mesh[] = [];
  private game: { t: number; notes: Note[]; score: number; streak: number; best: number; beat: number; flash: number[]; move: number; text: string; textAt: number } | null = null;
  private ctx: CanvasRenderingContext2D;
  private y: number;
  constructor(private w: TheGioi) { this.y = w.d.world.height(AT.x, AT.z) + 0.62; this.beams = ['#ff5d9e', '#4fc3ff', '#ffd23f', '#7dff8a'].map((color, i) => { const m = new T.Mesh(new T.ConeGeometry(1.5, 6.4, 18, 1, true).translate(0, -3.2, 0), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.set(AT.x - 3.6 + i * 2.4, this.y + 5.6, AT.z + 1.8); this.group.add(m); return m; }); this.ctx = (document.getElementById('dance') as HTMLCanvasElement).getContext('2d')!; }
  things(): Thing[] { const p = this.w.d.player.pos; return this.game || this.w.driving || Math.hypot(p.x - AT.x, p.z - AT.z) > 10 ? [] : [{ x: AT.x, z: AT.z + 2, reach: 7, weight: 2, label: 'Lên sân khấu nhảy', act: () => this.start() }]; }
  private start() {
    const notes: Note[] = [], { player, view, sound, ui } = this.w.d;
    let lane = 0;
    for (let b = 6; b < BEATS; b += 0.5) {
      // Càng về sau càng dày: phách lẻ và nốt đôi chỉ có ở nửa cuối.
      const half = b % 1 !== 0, hard = b / BEATS;
      if (Math.random() > (half ? hard * 0.55 - 0.05 : 0.78)) continue;
      lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
      notes.push({ at: b * BEAT, lane, hit: 0 });
      if (!half && hard > 0.45 && Math.random() < 0.16) notes.push({ at: b * BEAT, lane: (lane + 2) % 4, hit: 0 });
    }
    this.game = { t: 0, notes, score: 0, streak: 0, best: 0, beat: -1, flash: [0, 0, 0, 0], move: 0, text: '', textAt: 0 };
    player.busy = true; view.yaw = 0; view.pitch = 0.2; view.distance = 9;
    if (sound.station) sound.tune(-sound.station);
    this.ctx.canvas.hidden = false; sound.good();
    ui.toast('Bấm A S W D hoặc phím mũi tên khi mũi tên chạm vạch!', 4);
  }
  private end() {
    const g = this.game!, { player } = this.w.d, before = this.w.state.coins, old = this.w.state.rong.games['nhay-dam'] ?? 0, all = g.notes.length, hit = g.notes.filter((n) => n.hit > 0).length;
    this.game = null; player.busy = false; this.ctx.canvas.hidden = true;
    Object.assign(player.body, { x: AT.x, z: AT.z + 5.2, y: this.w.d.world.floor(AT.x, AT.z + 5.2) });
    this.w.send({ type: 'tro-choi', id: 'nhay-dam', score: g.score });
    this.w.reward(`Nhảy được ${g.score} điểm`, this.w.state.coins - before, `Đúng ${hit}/${all} nhịp, chuỗi dài nhất ${g.best}${g.score > old ? '. Kỷ lục mới!' : ''}`);
  }
  get busy() { return !!this.game; }
  nghi() { if (this.game) this.end(); }
  hook() { return !!this.game; }
  hud() { const g = this.game; return g ? `Sóng Nhạc · ${g.score} điểm${g.streak > 3 ? ` · chuỗi ${g.streak}` : ''} · còn ${clockText(Math.max(0, BEATS * BEAT + 1.5 - g.t))}` : null; }
  private say(text: string) { const g = this.game!; g.text = text; g.textAt = 0.45; }

  update(dt: number, time: number, night: number) {
    const { player, input, sound } = this.w.d, d = Math.hypot(player.pos.x - AT.x, player.pos.z - AT.z);
    this.group.visible = d < 100;
    if (!this.group.visible) return;
    if (!this.crew.length) {
      for (let i = 0; i < 4; i++) { const p = new Person({ top: ['#e6478f', '#2fb8d6'][i % 2], bottom: '#23232b', hair: i % 2 ? 'dai' : 'bui' }); p.position.set(AT.x + [-3, -1.6, 1.6, 3][i], this.y, AT.z - (i % 3 ? 1.4 : 0.6)); this.crew.push(p); this.group.add(p); }
      for (let i = 0; i < 9; i++) { const p = new Person(pick(looksFor('bien'))), x = AT.x - 5 + i * 1.25, z = AT.z + 6.4 + (i % 3) * 1.1; p.position.set(x, this.w.d.world.floor(x, z), z); p.rotation.y = Math.PI + (Math.random() - 0.5) * 0.3; this.crowd.push(p); this.group.add(p); }
    }
    const g = this.game, beat = (g ? g.t : time) / BEAT, move = Math.floor(beat / 8);
    this.beams.forEach((m, i) => { m.visible = night > 0.3; m.rotation.set(0.35 + Math.sin(beat * 0.8 + i) * 0.25, 0, Math.sin(beat * 0.55 + i * 1.9) * 0.5); });
    if (d < 60) { this.crew.forEach((p) => p.dance(beat, move)); this.crowd.forEach((p, i) => { if (g ? g.streak > 6 : i % 3 === 0) p.dance(beat, 1 + (i % 2) * 2); else p.pose(0, 0); }); }
    if (!g) return;
    g.t += dt; g.textAt -= dt;
    player.hold(AT.x, this.y, AT.z + 0.9, 0, false, (p) => { if (g.streak || g.t < 4) p.dance(beat, g.move); else p.pose(0, 0); });
    const n = Math.floor((g.t / BEAT) * 2);
    if (n !== g.beat) { g.beat = n; if (n % 2 === 0) { sound.hitDrum(0, n % 4 === 0); } else sound.hitDrum(2, false); if (n % 4 === 2) sound.hitDrum(1, false); if (n % 4 === 0) sound.bass(Math.floor(n / 8)); }
    for (let k = 0; k < 4; k++) {
      g.flash[k] = Math.max(0, g.flash[k] - dt * 4);
      if (!KEYS[k].some((c) => input.hit(c))) continue;
      const q = g.notes.filter((x) => !x.hit && x.lane === k && Math.abs(x.at - g.t) < 0.2).sort((a, b) => Math.abs(a.at - g.t) - Math.abs(b.at - g.t))[0];
      if (!q) { if (g.streak > 0) { g.streak = 0; this.say('Hụt!'); } continue; }
      const off = Math.abs(q.at - g.t), good = off < 0.075;
      q.hit = 1; g.streak++; g.best = Math.max(g.best, g.streak); g.move = k; g.flash[k] = 1;
      g.score += (good ? 10 : 6) + Math.min(5, Math.floor(g.streak / 8));
      this.say(good ? 'Tuyệt!' : 'Được!'); sound.box(k * 2 + Math.floor(g.t / BEAT / 4));
    }
    for (const q of g.notes) if (!q.hit && q.at < g.t - 0.2) { q.hit = -1; if (g.streak) this.say('Lỡ nhịp'); g.streak = 0; }
    this.paint();
    if (g.t > BEATS * BEAT + 1.5) this.end();
  }
  private paint() {
    const g = this.game!, c = this.ctx, W = 300, H = 440, line = 380;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#140d26d8'; c.beginPath(); c.roundRect(0, 0, W, H, 18); c.fill();
    const arrow = (x: number, y: number, k: number, fill: string, s = 1) => { c.save(); c.translate(x, y); c.rotate(TURN[k]); c.scale(s, s); c.fillStyle = fill; c.beginPath(); c.moveTo(24, 0); c.lineTo(0, -23); c.lineTo(0, -9); c.lineTo(-22, -9); c.lineTo(-22, 9); c.lineTo(0, 9); c.lineTo(0, 23); c.fill(); c.restore(); };
    for (let k = 0; k < 4; k++) { const x = 45 + k * 70; c.fillStyle = `rgba(255,255,255,${0.05 + g.flash[k] * 0.25})`; c.fillRect(x - 32, 0, 64, H); arrow(x, line, k, '#ffffff55', 1.12 + g.flash[k] * 0.2); }
    for (const n of g.notes) { const t = (n.at - g.t) / FALL; if (n.hit > 0 || t > 1 || t < -0.14) continue; c.globalAlpha = n.hit < 0 ? 0.3 : 1; arrow(45 + n.lane * 70, line - t * (line + 30), n.lane, COLOR[n.lane]); }
    c.globalAlpha = 1;
    if (g.textAt > 0) { c.font = '700 30px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(g.text, W / 2, 300); }
    c.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffffffb0';
    ['A', 'S', 'W', 'D'].forEach((k, i) => c.fillText(k, 45 + i * 70, 428));
  }
}
