import * as T from 'three';
import { Person } from '../entities/Person';
import type { Look } from '../entities/Person';
import { MC, duongMe, oCua, oMe, trongMe } from '../shared/me-cung';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const HO = { x: 138, z: 682 }, DA = { x: 112, z: 726 }, SAN = { x: 172, z: 672, r: 15 }, KID: Look[] = [
  { top: '#ff7fc0', bottom: '#2b2b38', hair: 'dai', shorts: true }, { top: '#ffd23f', bottom: '#3a5fd0', shorts: true }, { top: '#4fc3ff', bottom: '#7a1f3a', hair: 'bui', shorts: true }, { top: '#7de06a', bottom: '#2b2b38', shorts: true }, { top: '#ff8a3d', bottom: '#2f4a6a', hair: 'dai', shorts: true },
];
/** Trẻ con cầm đèn ông sao. */
function kid(i: number): Person { const p = new Person(KID[i % KID.length]), d = soloMesh('den-ong-sao'); p.scale.setScalar(0.7); d.position.set(-0.26, 0.86, 0.3); d.scale.setScalar(1.35); p.add(d); return p; }

/** Đảo Trăng Rằm: chú Cuội, chị Hằng, thỏ ngọc, đoàn rước đèn; trò rước đèn rồng rắn và trò ăn bánh né lân trong mê cung. */
export class TrangRam implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Rước đèn rồng rắn', note: 'Rủ trẻ con nối đuôi, đừng để đụng vào đuôi mình', x: SAN.x, z: SAN.z + SAN.r + 1.5, game: 'ruoc-den' },
    { name: 'Ăn bánh né lân', note: 'Nhặt bánh trung thu trong mê cung, né ba con lân', x: 197.2, z: 696.5, game: 'an-banh' },
  ];
  private spin = soloMesh('den-keo-quan');
  private cuoi = new Person({ outfit: 'ba-ba', top: '#6b4a2f', bottom: '#3a2a20', hat: 'khan', hatColor: '#4a2f1f' });
  private hang = new Person({ outfit: 'ao-dai', top: '#d9c7ff', bottom: '#fbf7ee', accent: '#ffe9a0', hair: 'dai' });
  private folk = [{ p: this.cuoi, x: DA.x + 3.6, z: DA.z + 2.6, name: 'Chú Cuội', n: 0, talk: [['Ta trông cây đa này mấy ngàn năm rồi đó. Đừng có tưới nước rửa chén nha, nó bay mất!'], ['Cái mê cung phía đông là của Bà Nguyệt, chủ dinh thự. Bà ấy khó tính lắm.', 'Mà tối tối có ba con lân vô đó giành bánh, vui đáo để.'], ['Rủ được mười đứa nhỏ nối đuôi rước đèn là giỏi. Ta ngày xưa rủ được có con trâu.']] }, { p: this.hang, x: HO.x + 21, z: HO.z + 9, name: 'Chị Hằng', n: 0, talk: [['Chào em! Trên cung trăng buồn quá nên chị dời xuống đảo này ở luôn.'], ['Đêm xuống, đèn quanh hồ sáng lên, trẻ con rước đèn quanh hồ đẹp lắm. Em nhớ ở lại coi.'], ['Ăn được sáu mươi cái bánh trong mê cung thì chị cho mượn áo tiên, nhảy nhẹ như trên mặt trăng.']] }];
  private hares: { m: T.Mesh; x: number; z: number; ry: number; t: number; go: number }[] = [];
  private kids: Person[] = [];
  private ring: T.Mesh;
  private cake = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.34, 0.2, 14), new T.MeshLambertMaterial({ color: '#e0a044', emissive: '#7a4a10', emissiveIntensity: 0.5 }), 90);
  private snake: { line: { p: Person; bye: number }[]; wild: { p: Person; x: number; z: number }[]; trail: { x: number; z: number }[]; score: number; safe: number; t: number } | null = null;
  private maze: { left: Set<number>; star: number; lives: number; score: number; round: number; power: number; safe: number; lan: { p: Person; h: T.Mesh; x: number; z: number; way: [number, number][]; think: number; home: number }[] } | null = null;

  constructor(private w: TheGioi) {
    const h = (x: number, z: number) => w.d.world.height(x, z);
    this.spin.position.set(170, h(170, 664), 664);
    for (const f of this.folk) { f.p.position.set(f.x, h(f.x, f.z), f.z); this.group.add(f.p); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7, x = DA.x + Math.sin(a) * (7 + (i % 3) * 3), z = DA.z + Math.cos(a) * (7 + (i % 3) * 3), m = soloMesh('tho-ngoc'); m.scale.setScalar(i % 4 ? 0.62 : 0.85); this.hares.push({ m, x, z, ry: a, t: i * 0.3, go: 0 }); this.group.add(m); }
    this.ring = new T.Mesh(new T.RingGeometry(SAN.r - 0.18, SAN.r, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffcf6a', transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }));
    this.ring.position.set(SAN.x, h(SAN.x, SAN.z) + 0.1, SAN.z);
    this.cake.count = 0; this.cake.frustumCulled = false;
    this.group.add(this.spin, this.ring, this.cake);
  }
  get busy() { return !!this.snake || !!this.maze; }
  things(): Thing[] {
    const { player: { pos: p }, ui } = this.w.d;
    if (this.busy || this.w.truyen.sneaking || this.w.driving || Math.hypot(p.x - 165, p.z - 700) > 110) return [];
    return [
      ...this.places.map((q, i) => ({ x: q.x, z: q.z, reach: 4.5, weight: 2, label: q.name, act: () => (i ? this.startMaze() : this.startSnake()) })),
      ...this.folk.map((f) => ({ x: f.x, z: f.z, reach: 3, weight: 2, label: `Nói chuyện với ${f.name}`, act: () => ui.say(f.name, f.talk[f.n++ % f.talk.length]) })),
    ];
  }
  nghi() { this.hook(); }
  hook() { if (this.snake) this.endSnake('Dừng cuộc rước đèn'); else if (this.maze) this.endMaze('Rời mê cung'); else return false; return true; }
  hud(): string | null {
    const s = this.snake, m = this.maze;
    if (s) return `Rước đèn · ${s.line.length} bạn nhỏ nối đuôi · E để dừng`;
    return m ? `Bánh ${m.score} · mạng ${'●'.repeat(m.lives)}${'○'.repeat(3 - m.lives)}${m.power > 0 ? ` · lân đang sợ ${Math.ceil(m.power)}s` : ''} · E để ra` : null;
  }
  private put(x: number, z: number, ry = 0) { const { player, world, view } = this.w.d; Object.assign(player.body, { x, z, y: world.floor(x, z), vy: 0, speed: 0, heading: ry }); view.yaw = ry + Math.PI; }
  private over(id: string, score: number, title: string, note: string) {
    const before = this.w.state.coins, old = this.w.state.rong.games[id] ?? 0;
    this.w.d.view.pitch = 0.36; this.w.d.view.distance = 11;
    this.w.send({ type: 'tro-choi', id, score });
    this.w.reward(title, this.w.state.coins - before, score > old ? `Kỷ lục mới! ${note}` : `${note} Kỷ lục: ${old}`);
  }

  // ===== RƯỚC ĐÈN RỒNG RẮN =====
  private startSnake() {
    const { sound, ui, view } = this.w.d;
    this.put(SAN.x, SAN.z, Math.PI); view.pitch = 0.85; view.distance = 19; sound.whistle();
    this.snake = { line: [], wild: [], trail: [], score: 0, safe: 2, t: 0 };
    for (let i = 0; i < 3; i++) this.lure(i);
    ui.toast('Chạy tới rủ các bạn nhỏ nối đuôi. Đừng đụng vào đuôi, đừng ra khỏi vòng tròn!', 4);
  }
  private lure(i: number) {
    const s = this.snake!, p = this.w.d.player.pos, f = this.w.d.world;
    let x = 0, z = 0, k = 0;
    do { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (SAN.r - 2); x = SAN.x + Math.sin(a) * r; z = SAN.z + Math.cos(a) * r; } while (k++ < 30 && (Math.hypot(x - p.x, z - p.z) < 5 || Math.hypot(x - 170, z - 664) < 3.4 || s.line.some((q) => Math.hypot(q.p.position.x - x, q.p.position.z - z) < 1.6)));
    const q = kid(i); q.position.set(x, f.floor(x, z), z); this.group.add(q); s.wild.push({ p: q, x, z });
  }
  private endSnake(why: string) {
    const s = this.snake!, n = s.score;
    for (const q of [...s.line, ...s.wild]) { q.p.removeFromParent(); q.p.dispose(); }
    this.snake = null; this.w.d.sound.good();
    this.over('ruoc-den', n, `${why}: ${n} bạn nhỏ nối đuôi`, n >= 15 ? 'Cả đảo ra xem!' : 'Đi chậm lại một chút là được nhiều hơn.');
  }
  private march(dt: number, time: number) {
    const s = this.snake!, { player, world, sound, ui } = this.w.d, b = player.body;
    s.t += dt; s.safe -= dt;
    const last = s.trail[0];
    if (!last || Math.hypot(last.x - b.x, last.z - b.z) > 0.12) s.trail.unshift({ x: b.x, z: b.z });
    const gap = 9; s.trail.length = Math.min(s.trail.length, (s.line.length + 2) * gap + 4);
    s.line.forEach((q, i) => {
      const t = s.trail[Math.min(s.trail.length - 1, (i + 1) * gap)] ?? b, o = q.p.position, dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz), v = Math.min(1, dt * 10);
      o.set(o.x + dx * v, world.floor(o.x, o.z), o.z + dz * v);
      if (d > 0.05) q.p.rotation.y = Math.atan2(dx, dz);
      q.p.pose(s.t * 9 + i, d > 0.05 ? 0.7 : 0); q.p.wave(time + i);
    });
    for (const q of [...s.wild]) {
      q.p.dance(time * 1.6 + q.x, 1); q.p.rotation.y = Math.atan2(b.x - q.x, b.z - q.z);
      if (Math.hypot(q.x - b.x, q.z - b.z) < 1.25) { s.wild.splice(s.wild.indexOf(q), 1); s.line.push({ p: q.p, bye: 0 }); s.score++; sound.coin(); if (s.score % 5 === 0) { sound.win(); ui.toast(`${s.score} bạn nhỏ rồi! Rồng rắn lên mây...`, 2); } this.lure(s.score + 3); }
    }
    if (s.safe > 0) return;
    if (Math.hypot(b.x - SAN.x, b.z - SAN.z) > SAN.r) return this.endSnake('Ra khỏi vòng mất rồi');
    if (s.line.some((q, i) => i > 2 && Math.hypot(q.p.position.x - b.x, q.p.position.z - b.z) < 0.55)) { sound.bad(); this.endSnake('Đụng trúng đuôi rồi'); }
  }

  // ===== ĂN BÁNH NÉ LÂN =====
  private startMaze() {
    const { sound, ui, view } = this.w.d;
    this.maze = { left: new Set(), star: -1, lives: 3, score: 0, round: 0, power: 0, safe: 3, lan: [] };
    this.put(...oMe(MC.vao, 0), 0); view.pitch = 1.12; view.distance = 21;
    this.fill(); sound.whistle();
    ui.toast('Nhặt hết bánh trung thu, né mấy con lân. Nhặt đèn ông sao thì lân sợ, đuổi ngược lại được!', 4.5);
  }
  private fill() {
    const g = this.maze!; g.round++; g.left.clear();
    for (let k = 0; k < MC.nx * MC.nz; k++) if (k !== MC.vao) g.left.add(k);
    g.star = 0;
    while (g.lan.length < Math.min(5, g.round + 2)) {
      const i = g.lan.length, home = [79, 70, 9, 75, 0][i], [x, z] = oMe(home % MC.nx, Math.floor(home / MC.nx)), p = new Person({ top: ['#d92b3a', '#ffb02e', '#2f7fd6', '#3f9f5a', '#8e5bd0'][i], bottom: ['#ffd23f', '#d92b3a', '#ffd23f', '#ffd23f', '#ffd23f'][i] }), h = soloMesh('lan-dau');
      h.position.set(0, 1.18, 0.12); h.scale.setScalar(0.95); p.add(h); this.group.add(p);
      g.lan.push({ p, h, x, z, way: [], think: 0, home });
    }
    for (const q of g.lan) { [q.x, q.z] = oMe(q.home % MC.nx, Math.floor(q.home / MC.nx)); q.way = []; }
  }
  /** Bốn góc mê cung có đèn ông sao thay cho bánh. */
  private static big = new Set([0, 9, 70, 79]);
  private endMaze(why: string) {
    const g = this.maze!; this.maze = null; this.cake.count = 0;
    for (const q of g.lan) { q.p.removeFromParent(); q.p.dispose(); }
    this.put(this.places[1].x, this.places[1].z - 1, Math.PI);
    this.over('an-banh', g.score, `${why}, ăn được ${g.score} bánh`, g.score >= 60 ? 'No căng bụng!' : 'Nhớ dùng đèn ông sao ở bốn góc.');
  }
  private hunt(dt: number, time: number) {
    const g = this.maze!, { player, world, sound, ui } = this.w.d, b = player.body, [ci, cj] = oCua(b.x, b.z), here = cj * MC.nx + ci;
    g.safe -= dt; g.power -= dt;
    if (!trongMe(b.x, b.z, 0.2)) { const [x, z] = oMe(ci, cj); b.x = x; b.z = z; }
    const [cx, cz] = oMe(ci, cj);
    if (g.left.has(here) && Math.hypot(b.x - cx, b.z - cz) < 1.5) {
      g.left.delete(here); g.score++;
      if (TrangRam.big.has(here)) { g.power = 8; sound.win(); ui.toast('Đèn ông sao! Lân sợ rồi, đuổi theo đi!', 2); } else sound.coin();
      if (!g.left.size) { ui.toast(`Sạch bánh! Vòng ${g.round + 1}, thêm một con lân.`, 3); sound.win(); g.safe = 3; this.fill(); this.put(...oMe(MC.vao, 0)); return; }
    }
    // Bánh xoay nhè nhẹ; đèn ông sao vẽ to hơn.
    let n = 0; const M = new T.Matrix4(), y = world.height(200, 720);
    for (const k of g.left) { const [x, z] = oMe(k % MC.nx, Math.floor(k / MC.nx)), big = TrangRam.big.has(k), s = big ? 1.9 + Math.sin(time * 6) * 0.3 : 1; this.cake.setMatrixAt(n++, M.makeScale(s, s, s).setPosition(x, y + 0.7 + Math.sin(time * 3 + k) * 0.08, z)); }
    this.cake.count = n; this.cake.instanceMatrix.needsUpdate = true;
    g.lan.forEach((q, i) => {
      const d = Math.hypot(q.x - b.x, q.z - b.z), scared = g.power > 0;
      if ((q.think -= dt) <= 0 || !q.way.length) {
        q.think = 0.7 + i * 0.25;
        // Con đầu đuổi thẳng, con thứ hai đón đầu, mấy con sau đi lang thang rồi mới đuổi.
        const o = oCua(q.x, q.z), wander = () => [Math.floor(Math.random() * MC.nx), Math.floor(Math.random() * MC.nz)] as [number, number];
        const goal: [number, number] = scared ? [ci < MC.nx / 2 ? MC.nx - 1 : 0, cj < MC.nz / 2 ? MC.nz - 1 : 0] : i === 0 || d < 9 ? [ci, cj] : i === 1 ? oCua(b.x + Math.sin(b.heading) * 11, b.z + Math.cos(b.heading) * 11) : wander();
        if (i > 1 && !scared && d >= 9) q.think = 3;
        const way = duongMe(o, goal);
        // Đang ở giữa hai ô thì khỏi quay lại tâm ô cũ.
        if (way.length > 1 && Math.hypot(way[1][0] - q.x, way[1][1] - q.z) < MC.cell * 1.05) way.shift();
        q.way = way;
      }
      const t = q.way[0] ?? [q.x, q.z], dx = t[0] - q.x, dz = t[1] - q.z, l = Math.hypot(dx, dz), v = scared ? 2.4 : 3.7 + g.round * 0.45 + (i === 0 ? 0.4 : 0);
      if (l < 0.2) q.way.shift(); else { const k = Math.min(1, (v * dt) / l); q.x += dx * k; q.z += dz * k; const a = Math.atan2(dx, dz) - q.p.rotation.y; q.p.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 10 * dt); }
      q.p.position.set(q.x, world.floor(q.x, q.z) + Math.abs(Math.sin(time * 6 + i)) * 0.12, q.z); q.p.pose(time * v * 2, 0.7); q.p.drum(-1.2, -1.2); q.h.rotation.set(Math.sin(time * 7 + i) * 0.14, 0, Math.sin(time * 5 + i) * 0.16);
      q.p.scale.setScalar(scared ? 0.72 : 1);
      if (d > 1.15 || g.safe > 0) return;
      if (scared) { g.score += 3; sound.good(); ui.toast('Lân chạy về chuồng! +3 bánh', 1.6); [q.x, q.z] = oMe(q.home % MC.nx, Math.floor(q.home / MC.nx)); q.way = []; return; }
      g.lives--; g.safe = 2.5; sound.bad();
      if (g.lives <= 0) return;
      ui.toast(`Lân giành mất bánh! Còn ${g.lives} mạng.`, 2);
      this.put(...oMe(MC.vao, 0));
      for (const o of g.lan) { [o.x, o.z] = oMe(o.home % MC.nx, Math.floor(o.home / MC.nx)); o.way = []; }
    });
    if (g.lives <= 0) this.endMaze('Bị lân bắt');
  }

  update(dt: number, time: number, night: number) {
    const { player, world } = this.w.d, p = player.pos, d = Math.hypot(p.x - 165, p.z - 695);
    this.group.visible = d < 260;
    if (!this.group.visible) return;
    this.spin.rotation.y = time * 0.35;
    this.ring.visible = d < 100;
    this.folk.forEach((f) => { const e = Math.hypot(f.x - p.x, f.z - p.z); f.p.visible = e < 90; if (!f.p.visible) return; f.p.pose(0, 0); if (e < 25) f.p.rotation.y = Math.atan2(p.x - f.x, p.z - f.z); if (e > 3 && e < 16) f.p.wave(time); });
    for (const h of this.hares) {
      // Thỏ nhảy từng quãng, thấy người thì chạy vòng quanh gốc đa.
      const near = Math.hypot(h.x - p.x, h.z - p.z), scared = near < 5 && !this.w.driving;
      if ((h.t -= dt * (scared ? 3 : 1)) <= 0) { h.t = 0.9 + Math.random() * 2; h.go = 0.42; h.ry = scared ? Math.atan2(h.x - p.x, h.z - p.z) + (Math.random() - 0.5) : h.ry + (Math.random() - 0.5) * 2; const out = Math.hypot(h.x - DA.x, h.z - DA.z); if (out > 17) h.ry = Math.atan2(DA.x - h.x, DA.z - h.z) + 0.5; if (out < 4.5) h.ry = Math.atan2(h.x - DA.x, h.z - DA.z); }
      if (h.go > 0) { h.go -= dt; const v = scared ? 5 : 2.6, [x, z] = world.collision.resolve(h.x + Math.sin(h.ry) * v * dt, h.z + Math.cos(h.ry) * v * dt, 0.3, world.floor(h.x, h.z)); h.x = x; h.z = z; }
      const k = Math.max(0, h.go / 0.42);
      h.m.position.set(h.x, world.floor(h.x, h.z) + Math.sin(k * Math.PI) * 0.45, h.z); h.m.rotation.y = h.ry;
    }
    // Tối đến trẻ con rước đèn quanh hồ.
    const on = night > 0.4 && Math.hypot(p.x - HO.x, p.z - HO.z) < 130;
    if (on && !this.kids.length) for (let i = 0; i < 12; i++) { const q = kid(i); this.kids.push(q); this.group.add(q); }
    this.kids.forEach((q, i) => { q.visible = on; if (!on) return; const a = time * 0.05 - i * 0.062, x = HO.x + Math.sin(a) * 25.4, z = HO.z + Math.cos(a) * 25.4; q.position.set(x, world.floor(x, z), z); q.rotation.y = a + Math.PI / 2; q.pose(time * 5 + i, 0.6); q.wave(time * 0.6 + i); });
    if (this.snake) this.march(dt, time);
    if (this.maze) this.hunt(dt, time);
  }
}
