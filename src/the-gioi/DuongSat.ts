import * as T from 'three';
import { CAU_GA, TAU } from '../data/duong-sat';
import { SEA } from '../data/the-gioi';
import { choTau, conBao, diemDung, duongSat, lich, tauLuc, trenRay, trongGa, type Ga } from '../shared/duong-sat';
import { bigHeight } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { Quads } from '../world/DuongLon';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const TINT = ['#d9402f', '#2f8f8a', '#ffb02e'], turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Một đoàn tàu: đầu tàu chạy trước, các toa nối đuôi theo đường ray. */
class DoanTau {
  readonly group = new T.Group();
  s = 0;
  v = 0;
  constructor(tint: string) { for (let i = 0; i < TAU.toa; i++) this.group.add(soloMesh(i ? 'tau-toa' : 'tau-dau', tint)); }
  /** Số mét trên ray của tâm toa thứ i; `s` là tâm cả đoàn. */
  car(i: number) { return this.s + ((TAU.toa - 1) / 2 - i) * TAU.dai; }
  put() {
    this.group.children.forEach((m, i) => {
      const s = this.car(i), p = trenRay(s), a = trenRay(s + 3.7), b = trenRay(s - 3.7), l = Math.hypot(a.x - b.x, a.z - b.z);
      m.position.set((a.x + b.x + p.x) / 3, p.y, (a.z + b.z + p.z) / 3); m.rotation.set(-Math.atan2(a.y - b.y, l), Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ');
    });
  }
}
interface Lai { next: number; from: number; left: number; score: number; t: number; hard: boolean; lift: number; /** Lúc bấm E lần đầu để thôi lái. */ quit: number }

/** Đường sắt trên cao: hai đoàn tàu chạy vòng quanh làng theo giờ, lên ga bằng thang máy, ngồi tàu ngắm cảnh hoặc tự lái. */
export class DuongSat implements TroNho {
  readonly places: Place[];
  readonly group = new T.Group();
  private trains = Array.from({ length: TAU.doan }, (_, i) => new DoanTau(TINT[i]));
  private mine = new DoanTau(TINT[2]);
  private clock = Date.now() / 1000;
  private lift: { ga: Ga; up: boolean; k: number } | null = null;
  private ride: { tau: number; wait: Ga | null; said: number } | null = null;
  private job: Lai | null = null;
  private clack = 0;
  private yaw = 0;
  /** Khoảng cách máy quay trước khi bước lên sân ga có mái che. */
  private far = 0;

  constructor(private w: TheGioi) {
    const g = duongSat().ga[2], [x, z] = trongGa(g, 11.2, 0);
    this.places = [{ name: 'Tàu trên cao Vòng Quanh Làng', note: 'Tám ga, đi miễn phí, ngắm cảnh cả vùng', x, z }, { name: 'Lái tàu trên cao', note: 'Dừng đúng vạch ở tám ga, đừng thắng gấp', x, z, game: 'lai-tau' }];
    this.build();
    for (const t of [...this.trains, this.mine]) this.group.add(t.group);
    this.mine.group.visible = false;
  }
  /** Dựng cầu cạn: dầm, ray, tà vẹt, trụ. Chia nhiều đoạn để khuất thì khỏi vẽ. */
  private build() {
    const { line, tru } = duongSat(), n = line.length, m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), cut = 44;
    const at = (i: number, o: number, up: number): [number, number, number] => { const p = line[i % n]; return [p.x - p.tz * o, p.y + up, p.z + p.tx * o]; };
    for (let c = 0; c < n; c += cut) {
      const q = new Quads();
      for (let i = c; i < Math.min(n, c + cut); i++) {
        const j = i + 1, side = (hex: string, o0: number, y0: number, o1: number, y1: number) => q.add(hex, at(i, o0, y0), at(j, o0, y0), at(j, o1, y1), at(i, o1, y1));
        side('#b9b2a3', -1.7, -0.1, 1.7, -0.1); side('#8f887a', -0.9, -1.1, 0.9, -1.1);
        for (const e of [-1, 1]) { side('#cfc6b3', e * 1.7, -0.1, e * 1.7, -0.5); side('#a59d8c', e * 1.7, -0.5, e * 0.9, -1.1); side('#e0d8c6', e * 1.7, 0.22, e * 1.5, 0.22); side('#d6ceba', e * 1.7, -0.1, e * 1.7, 0.22); side('#c5bda9', e * 1.5, -0.1, e * 1.5, 0.22); side('#7d828a', e * 0.76, 0.06, e * 0.88, 0.06); side('#5c6068', e * 0.76, -0.1, e * 0.76, 0.06); }
        const p = line[i]; q.box('#7a6a58', p.x, p.y - 0.1, p.y - 0.02, p.z, 0.3, 2.3, p.tx, p.tz);
      }
      for (const t of tru) { const i = line.findIndex((p) => p.x === t.x && p.z === t.z); if (i < c || i >= c + cut) continue; const p = line[i], low = Math.min(t.low, SEA) - 1.2; q.box('#c2baa8', t.x, Math.max(low, t.low - 1.2), t.y - 1.9, t.z, 1.1, 1.1, p.tx, p.tz); q.box('#cfc6b3', t.x, t.y - 1.9, t.y - 1.1, t.z, 1.3, 3, p.tx, p.tz); }
      const mesh = q.mesh(m); mesh.castShadow = true; mesh.geometry.computeBoundingSphere(); this.group.add(mesh);
    }
    // Bến gỗ từ bến câu của làng ra Ga Bến Làng.
    const q = new Quads(), [x, z0, z1, w] = CAU_GA;
    for (let z = z0 + 0.4; z < z1; z += 0.8) q.box(Math.round(z / 0.8) % 2 ? '#a9794a' : '#9a6c40', x, 0.52, 0.72, z, w, 0.72);
    for (let z = z0 + 2; z < z1; z += 5) for (const s of [-1, 1]) q.box('#6f4d30', x + s * (w / 2 - 0.1), bigHeight(x, z) - 0.5, 1.5, z, 0.22, 0.22);
    this.group.add(q.mesh(m));
  }

  get busy() { return !!this.lift || !!this.ride || !!this.job; }
  private near() { const p = this.w.d.player.pos; return duongSat().ga.find((g) => Math.hypot(g.x - p.x, g.z - p.z) < 26); }
  things(): Thing[] {
    const { player } = this.w.d, p = player.pos, g = this.w.driving || this.busy ? undefined : this.near();
    if (!g) return [];
    const i = duongSat().ga.indexOf(g), up = p.y > g.y, out: Thing[] = [], spot = (ra: number, doc: number, reach: number, label: string, act: () => void, weight = 2) => { const [x, z] = trongGa(g, ra, doc); out.push({ x, z, reach, weight, label, act }); };
    if (!up) { spot(11.4, 0, 3, `Đi thang máy lên ${g.name}`, () => this.elevator(g, true)); return out; }
    spot(6, 0, 1.8, 'Đi thang máy xuống đất', () => this.elevator(g, false), 3);
    if (Math.hypot(...((q) => [q[0] - p.x, q[1] - p.z] as const)(trongGa(g, 4, 14))) < 3) spot(4, 14, 3, 'Xin lái tàu một vòng', () => this.offer(i), 3);
    const here = this.trains.findIndex((_, k) => this.where(k).do === i), wait = choTau(this.clock, i);
    out.push({ x: p.x, z: p.z, reach: 2, weight: 1, label: here >= 0 ? 'Lên tàu' : `Chờ tàu, còn ${Math.ceil(wait)} giây`, act: () => { this.ride = { tau: here, wait: here >= 0 ? null : g, said: -1 }; player.busy = true; if (here >= 0) this.board(); } });
    return out;
  }
  private where(k: number) { return tauLuc(this.clock + (k * lich().vong) / TAU.doan); }
  private elevator(ga: Ga, up: boolean) { this.lift = { ga, up, k: 0 }; this.w.d.player.busy = true; this.w.d.sound.door(); }
  private board() { this.w.d.sound.door(); this.w.d.ui.toast('Kéo chuột để ngắm cảnh. Tàu dừng ở ga nào thích thì bấm E để xuống.', 5); this.ride!.wait = null; this.yaw = NaN; }
  /** Đứng lại trên sân ga. */
  private stand(ga: Ga, doc = 0) { const { player } = this.w.d, [x, z] = trongGa(ga, 3.6, doc); player.busy = false; Object.assign(player.body, { x, z, y: ga.y + 1, vy: 0, speed: 0, heading: ga.ry + (ga.ben * Math.PI) / 2, grounded: true }); player.pos.copy(player.body); }

  hook(): boolean {
    const { ui, sound } = this.w.d;
    if (this.lift) return true;
    if (this.job) { if (this.job.t - this.job.quit < 2) this.over('Bàn giao tay lái cho trưởng tàu.'); else { this.job.quit = this.job.t; ui.toast('Bấm E lần nữa để thôi lái.', 2); } return true; }
    const r = this.ride; if (!r) return false;
    if (r.wait) { this.ride = null; this.w.d.player.busy = false; return true; }
    const q = this.where(r.tau);
    if (q.do < 0) { ui.toast(`Tàu đang chạy. Ga kế tiếp: ${duongSat().ga[q.toi].name}.`, 2.5); return true; }
    this.ride = null; this.stand(duongSat().ga[q.do]); sound.door(); return true;
  }

  // ----- Tự lái -----
  private offer(i: number) {
    const w = this.w, best = w.state.rong.games['lai-tau'] ?? 0;
    w.picker('Trưởng tàu', `Bác trưởng tàu muốn đi uống ly trà, nhờ bạn chạy giùm một vòng tám ga.${best ? ` Kỷ lục của bạn: ${best} điểm.` : ''}`, [
      { text: 'Nhận lái', note: 'W tăng tốc, S thắng, Space thắng gấp (khách giật mình, mất điểm). Dừng sát vạch được 3 điểm, nhanh thêm 1', tag: 'Lái', act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy lái tàu.'); this.start(i); } },
      { text: 'Để lần khác', note: 'Đi tàu làm khách cũng vui', tag: 'Thôi', act: () => w.closePicker() },
    ]);
  }
  start(i: number) {
    const { ga } = duongSat(), k = lich().chang.findIndex((c) => c.ga === i);
    this.job = { next: lich().chang[k].toi, from: i, left: ga.length, score: 0, t: 0, hard: false, lift: 1.5, quit: -9 };
    this.mine.s = ga[i].s; this.mine.v = 0; this.yaw = NaN;
    this.w.d.player.busy = true; this.w.d.sound.whistle(); this.w.d.ui.toast('Đóng cửa! Giữ W cho tàu chạy.', 3);
  }
  private over(why: string) {
    const g = this.job!, old = this.w.state.rong.games['lai-tau'] ?? 0, before = this.w.state.coins;
    this.job = null; this.mine.group.visible = false;
    if (g.score) this.w.send({ type: 'tro-choi', id: 'lai-tau', score: g.score });
    this.w.reward(`${why} ${g.score} điểm lái tàu`, this.w.state.coins - before, g.score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
    this.stand(duongSat().ga[g.from]);
  }
  private drive(dt: number) {
    const g = this.job!, { input, sound, ui } = this.w.d, m = this.mine, { ga } = duongSat(), to = ga[g.next];
    g.t += dt;
    if (g.lift > 0) { g.lift -= dt; m.v = 0; return; }
    const gas = input.down('KeyW', 'ArrowUp'), brake = input.down('KeyS', 'ArrowDown'), hard = input.down('Space');
    if (hard && m.v > 6 && !g.hard) { g.hard = true; g.score = Math.max(0, g.score - 1); sound.bad(); ui.toast('Thắng gấp! Khách ngả nghiêng, mất 1 điểm.', 2); }
    if (input.hit('KeyH')) sound.horn();
    m.v = T.MathUtils.clamp(m.v + (hard ? -6.5 : brake ? -2.9 : gas ? 1.9 * (1 - (m.v / TAU.max) ** 3) : -0.12) * dt, 0, TAU.max); m.s += m.v * dt;
    const { dai } = duongSat(); let lech = conBao(m.s, to.s); if (lech > dai / 2) lech -= dai;
    if (lech < -6) { ui.toast(`Lố ${to.name} mất rồi! Khách phải đi bộ lại.`, 3); sound.bad(); return this.arrive(0, false); }
    if (m.v < 0.05 && !gas && Math.abs(lech) < 5) {
      const c = lich().chang.find((q) => q.toi === g.next)!, pt = diemDung(lech), fast = g.t < c.chay * 1.18 && pt > 0;
      ui.toast(`${to.name}: lệch ${Math.abs(lech).toFixed(1).replace('.', ',')} m, +${pt}${fast ? ' và +1 vì đúng giờ' : ''}`, 3); sound.door(); if (pt === 3) sound.win(); else sound.good();
      this.arrive(pt + (fast ? 1 : 0), true);
    }
  }
  private arrive(points: number, stop: boolean) {
    const g = this.job!; g.score += points; g.from = g.next; g.left--; g.t = 0; g.hard = false; g.lift = stop ? 2.2 : 0;
    g.next = lich().chang.find((c) => c.ga === g.from)!.toi;
    if (g.left <= 0) this.over(g.score >= 26 ? 'Một vòng hoàn hảo!' : 'Xong một vòng!');
  }

  hud(): string | null {
    const { ga, dai } = duongSat(), g = this.job, r = this.ride;
    if (g) { let d = conBao(this.mine.s, ga[g.next].s); if (d > dai / 2) d -= dai; return g.lift > 0 && g.t < 3 ? 'Khách đang lên xuống tàu...' : `${ga[g.next].name} còn ${d.toFixed(d < 20 ? 1 : 0).replace('.', ',')} m · ${Math.round(this.mine.v * 3.6)} km/h · ${g.score} điểm · còn ${g.left} ga`; }
    if (!r) return null;
    if (r.wait) return `Tàu tới sau ${Math.ceil(choTau(this.clock, ga.indexOf(r.wait)))} giây · E để thôi chờ`;
    const q = this.where(r.tau); return q.do >= 0 ? `${ga[q.do].name} · E để xuống tàu` : `Tàu trên cao · ga kế tiếp: ${ga[q.toi].name}`;
  }

  update(dt: number) {
    this.clock += dt;
    const { player, view, sound, ui } = this.w.d, p = player.pos, { ga } = duongSat(), up = this.w.vui.trang.space;
    this.group.visible = !up; if (up) return;
    // Chơi chung thì lấy lại giờ thật, để mọi người thấy tàu ở cùng một chỗ.
    if (this.w.vui.chung.on && !this.busy) { const real = Date.now() / 1000; if (Math.abs(real - this.clock) > 0.4) this.clock = real; }
    this.trains.forEach((t, k) => { const q = this.where(k); t.s = q.s; t.v = q.v; t.group.visible = !this.job; if (t.group.visible) { t.put(); const c = t.group.children[2].position, p = this.w.d.player.pos; t.group.visible = this.ride?.tau === k || Math.hypot(c.x - p.x, c.z - p.z) < 620; } });
    // Dưới mái sân ga thì máy quay hạ thấp, lại gần, kẻo chỉ thấy nóc.
    const roof = !this.busy && !this.w.driving && p.y > 8 && this.near(), under = !!roof && Math.abs(p.y - roof.y - 1) < 1.6;
    if (under) { this.far ||= view.distance; view.distance = Math.min(view.distance, 6.5); view.pitch = Math.min(view.pitch, 0.14); } else if (this.far) { view.distance = this.far; this.far = 0; }
    const l = this.lift;
    if (l) {
      l.k = Math.min(1, l.k + dt / 2.4); const e = l.k * l.k * (3 - 2 * l.k), [x, z] = trongGa(l.ga, 8.3, 0), top = l.ga.y + 1, low = l.ga.nen + 0.2;
      player.hold(x, l.up ? low + (top - low) * e : top + (low - top) * e, z, l.ga.ry + (l.ga.ben * Math.PI) / 2 + (l.up ? Math.PI : 0));
      if (l.k >= 1) { this.lift = null; sound.door(); if (l.up) { this.stand(l.ga); ui.toast(`${l.ga.name}: gần ${l.ga.noi}.`, 4); } else { const [a, b] = trongGa(l.ga, 11.6, 0); player.busy = false; Object.assign(player.body, { x: a, z: b, y: low, vy: 0, speed: 0, grounded: true }); } }
      return;
    }
    if (this.job) {
      this.drive(dt); if (!this.job) return;
      this.mine.group.visible = true; this.mine.put(); this.sit(this.mine, 0, 2.2, 0, dt); view.distance = Math.max(view.distance, 13); return;
    }
    const r = this.ride;
    if (r) {
      if (r.wait) { const i = ga.indexOf(r.wait), k = this.trains.findIndex((_, j) => this.where(j).do === i); if (k < 0) return; r.tau = k; this.board(); }
      const q = this.where(r.tau);
      if (q.do >= 0 && q.do !== r.said) { if (r.said >= 0) { sound.good(); ui.toast(`${ga[q.do].name}: gần ${ga[q.do].noi}.`, 4); } r.said = q.do; }
      this.sit(this.trains[r.tau], 1, 0.9, 0.92, dt); return;
    }
    // Đứng trên đường ray lúc tàu tới thì bị đẩy về sân ga.
    const g = p.y > 8 && this.near();
    if (g && Math.abs(p.y - g.y) < 0.9 && !this.w.driving) for (const t of this.trains) if (t.v > 0.5 && t.group.children.some((c) => Math.hypot(c.position.x - p.x, c.position.z - p.z) < 6.4)) { this.stand(g); sound.horn(); ui.toast('Tàu tới! Đứng sau vạch vàng nha.', 3); break; }
  }
  /** Giữ người chơi ngồi trong toa, máy quay xoay theo khúc cua. */
  private sit(t: DoanTau, car: number, along: number, side: number, dt: number) {
    const { player, view, sound } = this.w.d, m = t.group.children[car], ry = m.rotation.y, c = Math.cos(ry), s = Math.sin(ry), drive = !!this.job;
    player.hold(m.position.x + side * c + along * s, m.position.y + (drive ? 1.04 : 1), m.position.z - side * s + along * c, drive ? ry : ry - Math.PI / 2, !drive);
    if (!Number.isNaN(this.yaw)) view.yaw += turn(ry - this.yaw); else if (drive) { view.yaw = ry + Math.PI; view.pitch = 0.3; }
    this.yaw = ry;
    this.clack += t.v * dt; if (this.clack > TAU.dai) { this.clack = 0; sound.rail(Math.min(1, t.v / 14)); }
  }
}
