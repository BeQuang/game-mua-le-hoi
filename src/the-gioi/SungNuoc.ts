import * as T from 'three';
import { SEA } from '../data/the-gioi';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { bigHeight, isWater } from '../shared/dia-hinh';
import { soloMesh } from '../world/DaiLuc';
import { pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const MAX = 260, AT = { x: -245, z: 261 }, R = 12, V = new T.Vector3(), W = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), UP = new T.Vector3(0, 0, 1);
const WET = ['Ối! Mát quá trời!', 'Á! Ướt hết áo mới rồi!', 'Ha ha, đang nóng nực, cảm ơn nha!', 'Nè nè, ai chơi kỳ vậy!', 'Trời đâu có mưa ta?', 'Tới Tết té nước rồi hả?', 'Coi chừng cái điện thoại của tôi!'];
/** Ai bắn giọt nước này: mình, bạn chơi chung (chỉ để nhìn), hay đám trẻ trong trận súng nước. */
type Owner = 'me' | 'ban' | 'tre' | 'luon' | 'vit' | 'co';
interface Drop { p: T.Vector3; v: T.Vector3; t: number; who: Owner; big: number }
interface Kid { p: Person; gun: T.Object3D; x: number; z: number; wet: number; out: number; side: number; far: number; shot: number; phase: number; turn: number }

/** Súng nước: bấm X để rút, rê chuột ngắm, giữ chuột để bắn. Có trận đấu với đám trẻ ở Bãi Biển Nắng và bắn được bạn bè khi chơi chung. */
export class SungNuoc implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Trận súng nước Nắng', note: 'Năm đợt trẻ con mang súng nước, đừng để ướt quá năm lần', x: AT.x, z: AT.z + R + 2, game: 'sung-nuoc' }];
  on = false;
  /** Đang phun nước, để báo cho bạn bè thấy. */
  firing = false;
  private gun = soloMesh('sung-nuoc', '#2fb8d6');
  private drops: Drop[] = [];
  private mesh = new T.InstancedMesh(new T.IcosahedronGeometry(0.06, 0), new T.MeshLambertMaterial({ color: '#8fe0ff', emissive: '#1f6f9f', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }), MAX);
  private tank = 100;
  private spray = 0;
  private naughty = 0;
  private flag = new T.Mesh(new T.RingGeometry(R - 0.16, R, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#2fb8d6', transparent: true, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }));
  private game: { wave: number; kids: Kid[]; dry: number; safe: number; score: number; wait: number; t: number } | null = null;
  constructor(private w: TheGioi) {
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.gun.visible = false;
    this.flag.position.set(AT.x, w.d.world.height(AT.x, AT.z) + 0.12, AT.z);
    this.group.add(this.mesh, this.gun, this.flag);
  }
  get busy() { return false; }
  get fighting() { return !!this.game; }
  toggle(on = !this.on) {
    const { player, view, input, sound, ui } = this.w.d;
    if (on && (this.w.driving || player.busy || player.body.swim || player.chute)) return;
    if (!on && this.game) this.end(false);
    if (!on && this.w.vui.luon.on && input.hit('KeyX')) return;
    this.on = on; view.aim = on; input.free = on; this.gun.visible = on; this.firing = false;
    document.body.classList.toggle('aim', on);
    if (on) { player.gesture = (p) => { const s = player.body.speed; p.pose(performance.now() * 0.001 * s * 2, s ? (s > 6 ? 1 : 0.68) : 0); p.aim(view.pitch); }; view.yaw = player.body.heading + Math.PI; view.pitch = 0.05; sound.door(); if (!this.game) ui.toast('Rê chuột để ngắm, giữ chuột để phun nước. Bấm X để cất súng.', 4); } else { player.gesture = null; view.pitch = 0.36; }
  }
  things(): Thing[] {
    const p = this.w.d.player.pos, q = this.places[0];
    return this.game || this.w.driving || Math.hypot(p.x - q.x, p.z - q.z) > 7 ? [] : [{ x: q.x, z: q.z, reach: 6, weight: 2, label: 'Vào trận súng nước', act: () => this.start() }];
  }
  hook() { return false; }
  hud(): string | null {
    const g = this.game;
    if (g) return g.wait > 0 && !g.kids.length ? `Đợt ${g.wave + 1} sắp tới...` : `Đợt ${g.wave}/5 · ${g.score} điểm · còn khô ${'●'.repeat(g.dry)}${'○'.repeat(5 - g.dry)}`;
    if (!this.on) return null;
    const c = this.w.vui.chung;
    return `Súng nước${this.tank < 25 ? ' · sắp hết nước, lại gần sông biển để đổ đầy' : ''}${c.count ? ` · trúng bạn ${c.hits} lần, bị ướt ${c.wet} lần` : ''}`;
  }

  /** Phun một giọt từ `from` theo hướng ngắm. */
  shoot(from: T.Vector3, dir: T.Vector3, speed: number, who: Owner, big = 1, loose = 0.03) {
    if (this.drops.length >= MAX) this.drops.shift();
    this.drops.push({ p: from.clone(), v: dir.clone().normalize().add(W.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(loose)).multiplyScalar(speed), t: 0, who, big });
  }
  private start() {
    this.w.d.sound.whistle();
    if (!this.on) this.toggle(true);
    if (!this.on) return;
    Object.assign(this.w.d.player.body, { x: AT.x, z: AT.z, y: this.w.d.world.floor(AT.x, AT.z) });
    this.tank = 100;
    this.game = { wave: 0, kids: [], dry: 5, safe: 0, score: 0, wait: 2.4, t: 0 };
    this.w.d.ui.toast('Bắn ướt đám trẻ trước khi tụi nó bắn ướt bạn! Né những quả nước to.', 4);
  }
  private end(show = true) {
    const g = this.game!, before = this.w.state.coins, old = this.w.state.rong.games['sung-nuoc'] ?? 0;
    this.game = null;
    for (const k of g.kids) { k.p.removeFromParent(); k.p.dispose(); }
    this.w.send({ type: 'tro-choi', id: 'sung-nuoc', score: g.score });
    if (show) { this.toggle(false); this.w.reward(g.dry > 0 ? `Thắng cả năm đợt, ${g.score} điểm!` : `Ướt nhẹp ở đợt ${g.wave}, ${g.score} điểm`, this.w.state.coins - before, g.score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); }
  }
  private wave() {
    const g = this.game!, { world, sound } = this.w.d;
    g.wave++; g.wait = 0;
    const n = [3, 4, 5, 6, 8][g.wave - 1];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + Math.random(), x = AT.x + Math.sin(a) * (R - 1), z = AT.z + Math.cos(a) * (R - 1), gun = soloMesh('sung-nuoc', pick(['#ff7fc0', '#ffd23f', '#7de06a', '#ff8a3d', '#b79bff']));
      const p = new Person({ top: pick(['#ff7fc0', '#ffd23f', '#4fc3ff', '#7de06a']), bottom: '#2b2b38', hair: pick(['dai', 'ngan', 'bui'] as const), shorts: true });
      p.scale.setScalar(0.72); p.position.set(x, world.floor(x, z), z); gun.position.set(0.02, 0.82, 0.42); p.add(gun); this.group.add(p);
      g.kids.push({ p, gun, x, z, wet: 0, out: 0, side: Math.random() < 0.5 ? 1 : -1, far: 5 + Math.random() * 5, shot: 1 + Math.random() * 2, phase: 0, turn: 0 });
    }
    sound.horn(); this.w.d.ui.toast(`Đợt ${g.wave}! ${n} đứa trẻ xông vào!`, 1.8);
  }
  private fight(dt: number) {
    const g = this.game!, { player, world, sound, ui } = this.w.d, b = player.body, p = player.pos;
    g.t += dt; g.safe -= dt;
    // Giữ trong vòng tròn.
    const l = Math.hypot(b.x - AT.x, b.z - AT.z); if (l > R - 0.6) { b.x = AT.x + ((b.x - AT.x) / l) * (R - 0.6); b.z = AT.z + ((b.z - AT.z) / l) * (R - 0.6); }
    if (!g.kids.length) { if (g.wave >= 5) { this.w.d.sound.win(); g.score += g.dry * 2; this.end(); return; } if ((g.wait -= dt) <= 0) this.wave(); return; }
    for (const k of g.kids) {
      if (k.out > 0) { k.out -= dt; k.p.dance(g.t * 3, 1); k.p.position.y = world.floor(k.x, k.z) + Math.abs(Math.sin(k.out * 9)) * 0.15; if (k.out <= 0) { k.p.removeFromParent(); k.p.dispose(); } continue; }
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz);
      if ((k.turn -= dt) <= 0) { k.turn = 1 + Math.random() * 1.6; if (Math.random() < 0.6) k.side *= -1; }
      const go = 2.1 + g.wave * 0.22, push = Math.max(-1, Math.min(1, d - k.far));
      let vx = (dx / d) * push + (dz / d) * k.side * 0.8, vz = (dz / d) * push - (dx / d) * k.side * 0.8;
      for (const o of g.kids) if (o !== k && !(o.out > 0)) { const ex = k.x - o.x, ez = k.z - o.z, e = Math.hypot(ex, ez) || 1; if (e < 1.6) { vx += (ex / e) * (1.6 - e); vz += (ez / e) * (1.6 - e); } }
      k.x += vx * go * dt; k.z += vz * go * dt;
      const m = Math.hypot(k.x - AT.x, k.z - AT.z); if (m > R - 0.4) { k.x = AT.x + ((k.x - AT.x) / m) * (R - 0.4); k.z = AT.z + ((k.z - AT.z) / m) * (R - 0.4); k.side *= -1; }
      k.phase += go * 2.4 * dt; k.p.position.set(k.x, world.floor(k.x, k.z), k.z); k.p.rotation.y = a; k.p.pose(k.phase, 0.7); k.p.aim(0);
      if ((k.shot -= dt) <= 0) {
        k.shot = 1.5 + Math.random() * 1.6 - g.wave * 0.1;
        const v = 10 + g.wave * 0.6, T0 = d / v; V.set(dx, 0.35 + 4.5 * T0 * T0, dz);
        this.shoot(W.set(k.x + (dx / d) * 0.6, k.p.position.y + 0.85, k.z + (dz / d) * 0.6).clone(), V, V.length() / T0, 'tre', 2.6, 0.05); sound.pour();
      }
    }
    g.kids = g.kids.filter((k) => !(k.out < 0));
    if (g.dry <= 0) { sound.bad(); ui.toast('Ướt như chuột lột rồi!', 2); this.end(); }
  }
  /** Giọt nước chạm trúng ai. */
  private touch(d: Drop): boolean {
    const { player, sound, world } = this.w.d, p = d.p, hit = (x: number, y: number, z: number, h = 1.7, r = 0.45) => Math.hypot(p.x - x, p.z - z) < r && p.y > y - 0.1 && p.y < y + h, g = this.game;
    if (d.who === 'me') {
      if (g) for (const k of g.kids) if (!(k.out > 0) && hit(k.x, k.p.position.y, k.z, 1.4, 0.5)) { k.wet += 1; if (k.wet > 7) { k.out = 0.9; g.score += 2; sound.good(); if (g.kids.every((q) => q.out > 0)) g.wait = 1.8; } return true; }
      if (this.w.vui.chung.splash(p) || this.w.vui.luon.hit(p) || this.w.truyen.soak(p) || this.w.vui.tron.hit(p) || this.w.vui.vit.hit(p) || this.w.vui.co.hit(p)) return true;
      for (const q of this.w.nguoi.list) if (Math.hypot(p.x - q.x, p.z - q.z) < 0.5 && hit(q.x, q.y, q.z)) {
        if (q.jump <= 0 && q.say <= 0) { q.jump = 0.9; q.say = 3; const l = Math.hypot(q.x - player.pos.x, q.z - player.pos.z) || 1; q.jx = ((q.x - player.pos.x) / l) * 1.6; q.jz = ((q.z - player.pos.z) / l) * 1.6; this.w.speak(q, pick(WET)); sound.talk(); this.naughty += 1; if (this.naughty > 6) { this.naughty = 3; this.w.duoi.add(0.5, 'Bà con than phiền có người phun nước lung tung!'); } }
        return true;
      }
    }
    if (d.who === 'vit' && this.w.vui.vit.trung(p)) return true;
    if (d.who === 'co' && this.w.vui.co.trung(p)) return true;
    if (d.who === 'luon' && this.w.vui.luon.splash(p)) return true;
    if (d.who === 'tre' && g && g.safe <= 0 && hit(player.pos.x, player.pos.y, player.pos.z, 1.7, 0.55)) { g.dry--; g.safe = 1; sound.pour(); sound.bad(); const e = document.getElementById('flash')!; e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.35 }, { opacity: 0 }], 500); return true; }
    return p.y < Math.max(SEA, bigHeight(p.x, p.z)) || (d.t > 0.12 && world.collision.resolve(p.x, p.z, 0.02, p.y - 0.2)[0] !== p.x);
  }
  update(dt: number) {
    const { player, input, view, sound } = this.w.d, p = player.pos;
    this.flag.visible = Math.hypot(p.x - AT.x, p.z - AT.z) < 90;
    if (input.hit('KeyX') && !this.w.busy && !this.w.vui.playing) this.toggle();
    if (this.on && (this.w.driving || player.busy || player.body.swim || player.chute || this.w.anh.on)) this.toggle(false);
    if (this.game) this.fight(dt);
    this.naughty = Math.max(0, this.naughty - dt * 0.12);
    if (this.on) {
      if (this.w.busy) input.free = false; else input.free = true;
      const cp = Math.cos(view.pitch), dir = V.set(-Math.sin(view.yaw) * cp, -Math.sin(view.pitch), -Math.cos(view.yaw) * cp), a = view.yaw + Math.PI;
      player.face = a;
      const mx = p.x + Math.sin(a) * 0.42 + Math.cos(a) * -0.14, mz = p.z + Math.cos(a) * 0.42 + Math.sin(a) * 0.14, my = player.body.y + 1.06;
      this.gun.position.set(mx, my, mz); this.gun.rotation.set(view.pitch, a, 0, 'YXZ');
      const near = isWater(p.x, p.z) || [0, 1.57, 3.14, 4.71].some((k) => isWater(p.x + Math.sin(k) * 3, p.z + Math.cos(k) * 3));
      this.firing = input.mouse && !this.w.busy && this.tank > (this.firing ? 1 : 12);
      this.tank = Math.max(0, Math.min(100, this.tank + (near ? 60 : this.firing ? -9 : this.game || this.w.vui.vit.on || this.w.vui.co.on ? 16 : this.w.vui.luon.on ? 26 : 9) * dt));
      if (this.firing) {
        // Nhắm tới điểm giữa màn hình cách 16 mét, bù thêm độ rơi của tia nước.
        const c = view.camera.position, aim = W.copy(dir).multiplyScalar(view.shoulder + 16).add(c), from = new T.Vector3(mx + dir.x * 0.5, my + 0.1 + dir.y * 0.5, mz + dir.z * 0.5), to = aim.clone().sub(from).normalize(); to.y += 0.13;
        for (this.spray += dt * 48; this.spray > 1; this.spray--) this.shoot(from, to, 21, 'me');
        if (Math.floor(performance.now() / 130) % 2) sound.squirt();
      }
      document.getElementById('cross')!.style.setProperty('--p', String(this.tank / 100)); document.body.classList.toggle('charge', this.tank < 99);
    }
    // Giọt nước bay.
    const list = this.drops;
    for (let i = list.length - 1; i >= 0; i--) { const d = list[i]; d.t += dt; d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); if (d.t > 2.4 || this.touch(d)) { list[i] = list[list.length - 1]; list.pop(); } }
    this.mesh.count = list.length;
    list.forEach((d, i) => { const s = d.big * Math.min(1, 0.5 + d.t * 3); this.mesh.setMatrixAt(i, M.compose(d.p, Q.setFromUnitVectors(UP, W.copy(d.v).normalize()), S.set(s, s, d.big > 2 ? s : s * 2.6))); });
    if (list.length) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
