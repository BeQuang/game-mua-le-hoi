import * as T from 'three';
import { BAY, CANH, DAO_DIEN, DEM, MAI, NO, PHIM, type Canh, type CanhId } from '../data/phim';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import { column, follow, trail, type Trail } from './chung';
import type { Place, TroNho } from './KhuVui';
import { Lua } from './Lua';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), W = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3();
interface Khung { t: number; p: [number, number, number]; ry: number; v: number; air: boolean; du: boolean; xe?: [T.Vector3, T.Quaternion]; ban?: [T.Vector3, T.Quaternion] }
interface No { x: number; z: number; t: number; done: boolean }
interface Quay { canh: Canh; t: number; wait: number; clip: Khung[]; booms: { t: number; x: number; z: number }[]; xe: Xe | null; ban: Xe | null; trail: Trail | null; at: number; dung: number; hits: number; falls: number; spot: number; far: number; air: number; ring: boolean; over: boolean; end: number; mines: No[]; next: number; quit: number }
/** Góc đặt máy cho mỗi đoạn chiếu lại, tính theo hướng đi của diễn viên: bên phải, độ cao, phía trước. */
const GOC: [number, number, number][] = [[7, 1.2, 7], [-9, 3.4, 2], [3.5, 0.7, 11], [10, 6, -5], [-5, 1.6, 9]];

/** Phim Trường Sao Khuya: năm cảnh đóng thế, quay xong được xem lại như phim. */
export class PhimTruong implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Phim Trường Sao Khuya', note: 'Đóng thế năm cảnh, xem lại như phim', x: DAO_DIEN.x, z: DAO_DIEN.z }];
  private boss = new Person({ outfit: 'vest', top: '#6b4a8c', bottom: '#22242c', accent: '#ffcf3f', hat: 'phot', hatColor: '#22242c', glasses: 'tron', face: 'rau', hairColor: '#7d8494' });
  private crew: { p: Person; x: number; z: number; ry: number }[] = [];
  private q: Quay | null = null;
  private play: { clip: Khung[]; booms: Quay['booms']; t: number; end: number; cut: number; eye: T.Vector3; xe: Xe | null; ban: Xe | null; canh: Canh; sao: number; slow: [number, number]; done: number } | null = null;
  private mark = column('#ff4a3a', 3.4, 9);
  private rings: T.Mesh[] = [];
  private fire = new Lua();
  private flames = new T.InstancedMesh(new T.ConeGeometry(0.34, 1.3, 6).translate(0, 0.5, 0), new T.MeshBasicMaterial({ color: '#ff8420', transparent: true, opacity: 0.85, depthWrite: false }), 34);
  private dirt = new T.InstancedMesh(new T.DodecahedronGeometry(0.22, 0), new T.MeshLambertMaterial({ color: '#7a5a3a' }), 120);
  private bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }[] = [];
  private flag = soloMesh('co-trang');
  private bar = document.getElementById('canphim')!;
  constructor(private w: TheGioi) {
    const { world } = w.d;
    this.boss.position.set(DAO_DIEN.x, world.height(DAO_DIEN.x, DAO_DIEN.z), DAO_DIEN.z); this.group.add(this.boss, this.mark, this.fire.group, this.flames, this.dirt, this.flag);
    world.collision.addCircle(DAO_DIEN.x, DAO_DIEN.z, 0.4, 12);
    const [fx, fz, , , fh] = MAI[MAI.length - 1]; this.flag.position.set(fx + 1.5, world.height(fx, fz) + fh, fz);
    this.flames.frustumCulled = this.dirt.frustumCulled = false; this.dirt.count = 0;
    for (let i = 0; i < 14; i++) { const m = new T.Mesh(new T.CircleGeometry(1.9, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0.5, depthWrite: false })); m.visible = false; this.rings.push(m); this.group.add(m); }
    ([[-473.6, -712, 3.7], [-489.6, -735, 5.7], [-469.4, -736, 0.7], [-500.4, -788, 3.4], [-484, -708, 1.2], [-476, -700, 2.6]] as const).forEach(([x, z, ry], i) => {
      const p = new Person(i < 4 ? { top: '#22242c', bottom: '#33405c', hat: 'luoi-trai', hatColor: ['#d92b3a', '#2f6fd0', '#22242c', '#3f9f5a'][i] } : looksFor('pho-thi')[i]); p.position.set(x, world.height(x, z), z); p.rotation.y = ry; this.crew.push({ p, x, z, ry }); this.group.add(p);
    });
  }
  get busy() { return !!this.q || !!this.play; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.busy || this.w.driving || Math.hypot(p.x - DAO_DIEN.x, p.z - DAO_DIEN.z) > 5 ? [] : [{ x: DAO_DIEN.x, z: DAO_DIEN.z, reach: 4, weight: 2, label: 'Gặp đạo diễn Khuya', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w, r = w.state.rong.phim, all = CANH.reduce((s, c) => s + (r[c.id] ?? 0), 0);
    w.picker('Đạo diễn Khuya', all ? `Bạn đang có ${all}/15 sao. Hôm nay quay cảnh nào?` : 'Diễn viên chính sợ độ cao, sợ lửa, sợ cả mèo. Tôi cần một người đóng thế gan dạ!', CANH.map((c) => ({
      text: `${c.name} ${'★'.repeat(r[c.id] ?? 0)}${'☆'.repeat(3 - (r[c.id] ?? 0))}`, note: `${c.note}. 3 sao: ${c.sao[2].toLowerCase()}`, tag: 'Quay', act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc khác, xong rồi hãy quay phim.'); w.fade(`Cảnh quay: ${c.name}`, () => this.start(c)); },
    })));
  }
  hook() {
    if (this.play) { this.play.t = this.play.end; return true; }
    if (!this.q) return false;
    if (this.q.t - this.q.quit < 2) this.cut('Thôi, nghỉ uống nước mía đã.'); else { this.q.quit = this.q.t; this.w.d.ui.toast('Bấm E lần nữa để bỏ cảnh này.', 2); }
    return true;
  }
  hud() {
    const q = this.q; if (!q) return null;
    if (q.wait > 0) return 'Máy chuẩn bị...';
    const n = q.canh.id;
    return n === 'no' ? `Chạy tới cột đỏ · dính ${q.hits} quả` : n === 'mai' ? `Mái ${Math.max(1, q.spot + 1)}/${MAI.length} · ${q.t.toFixed(1)}s · rớt ${q.falls}` : n === 'bay' ? (q.air ? `Đang bay ${Math.round(q.far)} m` : 'Giữ W lấy hết đà!') : n === 'nhay-du' ? `Cách tâm đệm ${Math.round(Math.hypot(this.w.d.player.pos.x - DEM.x, this.w.d.player.pos.z - DEM.z))} m · Shift để xuống nhanh` : `Trong khung hình ${Math.round((q.dung / Math.max(0.1, q.t)) * 100)}% · còn ${Math.ceil(45 - q.t)}s`;
  }

  // ----- Vào cảnh -----
  start(canh: Canh) {
    const w = this.w, { player, view, ui, world } = w.d, put = (x: number, z: number, ry: number) => { w.warp(x, z, ry); };
    w.viec.quit(); player.riding = false;
    const q: Quay = (this.q = { canh, t: 0, wait: 3, clip: [], booms: [], xe: null, ban: null, trail: null, at: 0, dung: 0, hits: 0, falls: 0, spot: -1, far: 0, air: 0, ring: false, over: false, end: 0, mines: [], next: 0.2, quit: -9 });
    const drive = (id: 'xe-the-thao' | 'xe-jeep', x: number, z: number, ry: number) => { put(x, z + 3, ry); const car = w.xe.add(id, x, z, ry, '#d92b3a'); w.enter(car); q.xe = car; };
    if (canh.id === 'no') put(NO.x0, NO.z, Math.PI / 2);
    else if (canh.id === 'mai') put(MAI[0][0] - 7, MAI[0][1], Math.PI / 2);
    else if (canh.id === 'bay') drive('xe-the-thao', BAY.start, BAY.z, Math.PI / 2);
    else if (canh.id === 'nhay-du') { Object.assign(player.body, { x: DEM.x - 62, z: DEM.z - 48, y: world.height(DEM.x, DEM.z) + 135, vy: 0, speed: 0, grounded: false, heading: 0.9 }); player.pos.copy(player.body); player.chute = true; view.yaw = 0.9 + Math.PI; view.pitch = 0.75; q.wait = 0; }
    else {
      const loop: [number, number][] = [[-480, -650], [-386, -745], [-480, -840], [-574, -745]], t = (q.trail = trail([...loop, ...loop, ...loop, loop[0]], 'bo'));
      q.at = 26; drive('xe-the-thao', -470, -652, 1.4);
      const a = t.path[Math.min(2, t.path.length - 1)], b = t.path[0], lead = (q.ban = w.xe.add('xe-the-thao', a.x, a.z, 1.4, '#ffcf3f')); lead.guard = true; follow(w, lead, t, q.at, 0, 0, 0, 0);
      const h = Math.atan2(a.x - b.x, a.z - b.z); Object.assign(q.xe!.body, { x: b.x + Math.sin(h) * 12, z: b.z + Math.cos(h) * 12, heading: h, v: 0 });
    }
    if (canh.id !== 'nhay-du' && canh.id !== 'duoi') { view.yaw = -Math.PI / 2; view.pitch = 0.22; }
    if (q.wait) player.busy = !w.driving;
    ui.toast(canh.note + '.', 4);
  }
  private clean() {
    const w = this.w, q = this.q, { player } = w.d;
    if (!q) return;
    if (w.driving && (w.driving === q.xe || w.driving === q.ban)) { w.xe.leave(); player.mount = null; }
    if (q.xe) w.xe.remove(q.xe); if (q.ban) w.xe.remove(q.ban);
    player.busy = false; player.chute = false; this.mark.visible = false; for (const m of this.rings) m.visible = false;
    this.q = null;
  }
  /** Hỏng cảnh: về chỗ đạo diễn. */
  private cut(why: string) { this.clean(); this.w.warp(DAO_DIEN.x, DAO_DIEN.z + 3, Math.PI); this.w.d.sound.bad(); this.w.d.ui.toast(`Cắt! ${why}`, 3.5); }
  private wrap(sao: number) {
    const w = this.w, q = this.q!, clip = q.clip, end = clip.at(-1)?.t ?? 0, from = Math.max(0, end - 11), first = clip.findIndex((k) => k.t >= from), air = clip.filter((k) => k.air && k.xe);
    const cast = (id: 'xe-the-thao', color: string) => { const x = w.xe.add(id, 0, 900, 0, color); x.guard = true; x.solid(false); return x; };
    const hasCar = !!q.xe, hasLead = !!q.ban;
    this.clean();
    if (clip.length < 20) return this.pay(q.canh, sao);
    this.play = { clip: clip.slice(first), booms: q.booms, t: from, end, cut: -1, eye: new T.Vector3(), xe: hasCar ? cast('xe-the-thao', '#d92b3a') : null, ban: hasLead ? cast('xe-the-thao', '#ffcf3f') : null, canh: q.canh, sao, slow: air.length > 12 ? [air[0].t, air.at(-1)!.t] : [0, 0], done: 0 };
    w.d.player.busy = true; this.bar.hidden = false; this.bar.querySelector('b')!.textContent = q.canh.name;
    w.d.view.film = (c) => this.film(c);
  }
  private pay(canh: Canh, sao: number) {
    const w = this.w, before = w.state.coins, old = w.state.rong.phim[canh.id] ?? 0;
    w.warp(DAO_DIEN.x, DAO_DIEN.z + 3, Math.PI);
    w.send({ type: 'xong-canh', id: canh.id, sao }); w.d.sound.win();
    w.reward(`Cắt! Đạt ${'★'.repeat(sao)}${'☆'.repeat(3 - sao)}`, w.state.coins - before, sao > old ? (sao === 3 ? 'Đạo diễn vỗ tay rần rần!' : `Muốn thêm sao: ${canh.sao[sao].toLowerCase()}`) : 'Cảnh này đẹp rồi, thử cảnh khác nhé!');
  }

  // ----- Hiệu ứng -----
  private boom(x: number, z: number) {
    const y = this.w.d.world.height(x, z);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, v = 2 + (i % 4) * 1.5; this.bits.push({ x, y: y + 0.2, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 7 + (i % 5) * 2, t: 0 }); }
    this.fire.place(x, y, z); this.fire.power = 1.3; this.w.d.sound.boom();
  }
  private effects(dt: number, time: number) {
    this.fire.power -= dt * 1.4; if (this.fire.power <= 0) this.fire.hide(); this.fire.update(time);
    this.bits = this.bits.filter((b) => { b.t += dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; return b.t < 1.3; }).slice(-120);
    this.bits.forEach((b, i) => this.dirt.setMatrixAt(i, M.compose(V.set(b.x, b.y, b.z), Q.identity(), S.setScalar(1.3 - b.t * 0.8)))); this.dirt.count = this.bits.length; this.dirt.instanceMatrix.needsUpdate = true;
    // Vòng lửa cháy quanh vành thép.
    const on = this.q?.canh.id === 'bay' || this.play?.canh.id === 'bay', y = this.w.d.world.height(BAY.ring, BAY.z) + 4.1; this.flames.visible = on;
    if (on) { for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283, s = 0.7 + 0.45 * Math.sin(time * 13 + i * 2.1); this.flames.setMatrixAt(i, M.compose(V.set(BAY.ring, y + Math.sin(a) * 3, BAY.z + Math.cos(a) * 3), Q.identity(), S.set(s, s * 1.2, s))); } this.flames.instanceMatrix.needsUpdate = true; }
  }

  update(dt: number, time: number) {
    const { player } = this.w.d, p = player.pos, d = Math.hypot(p.x - PHIM.x, p.z - PHIM.z);
    this.group.visible = d < 260;
    if (!this.group.visible) { if (this.q) this.cut('Diễn viên đi lạc ra khỏi phim trường rồi.'); return; }
    this.effects(dt, time);
    this.flag.rotation.y = Math.sin(time * 0.7) * 0.2;
    if (!this.busy) for (const c of this.crew) { c.p.pose(0, 0); c.p.rotation.y = c.ry + Math.sin(time * 0.4 + c.x) * 0.1; }
    this.boss.pose(0, 0); const near = Math.hypot(p.x - DAO_DIEN.x, p.z - DAO_DIEN.z); this.boss.rotation.y = near < 14 ? Math.atan2(p.x - DAO_DIEN.x, p.z - DAO_DIEN.z) : 0; if (this.q || (near > 4 && near < 24)) this.boss.wave(time);
    if (this.play) this.show(dt, time); else if (this.q) this.take(dt, time);
  }

  // ----- Diễn -----
  private take(dt: number, time: number) {
    const q = this.q!, w = this.w, { player, ui, sound, world } = w.d, car = q.xe?.body, b = player.body;
    if (q.wait > 0) {
      const n = Math.ceil(q.wait); q.wait -= dt;
      if (Math.ceil(q.wait) !== n) { if (q.wait > 0) sound.tickTock(); else sound.wood(); }
      ui.big(q.wait > 0 ? String(Math.ceil(q.wait)) : 'Diễn!');
      if (car) Object.assign(car, { v: 0 });
      if (q.wait <= 0) player.busy = false;
      return;
    }
    if (q.t < 0.9 && q.t + dt >= 0.9) ui.big('');
    q.t += dt;
    const me = car ?? b;
    if (q.clip.length < 60 * 70) q.clip.push({ t: q.t, p: [me.x, me.y, me.z], ry: me.heading, v: car ? car.v : b.speed, air: !me.grounded, du: player.chute, xe: q.xe ? [q.xe.root.position.clone(), q.xe.root.quaternion.clone()] : undefined, ban: q.ban ? [q.ban.root.position.clone(), q.ban.root.quaternion.clone()] : undefined });
    if (q.xe && w.driving !== q.xe) return this.cut('Đang quay mà bỏ xe đi đâu vậy?');
    if (b.swim) return this.cut('Diễn viên rơi xuống biển.');
    if (q.end) { if (q.t > q.end) this.wrap(q.hits); return; }
    const done = (sao: number, wait = 0.8) => { q.hits = sao; q.end = q.t + wait; sound.good(); };
    if (q.canh.id === 'no') this.blast(q, dt, time, done);
    else if (q.canh.id === 'mai') {
      const [ex, ez, , , eh] = MAI[MAI.length - 1], low = world.height(b.x, b.z);
      this.mark.visible = true; this.mark.position.set(ex, world.height(ex, ez) + eh, ez);
      if (b.grounded) {
        const on = MAI.findIndex(([x, z, mw, md, h]) => Math.abs(b.x - x) < mw / 2 + 0.3 && Math.abs(b.z - z) < md / 2 + 0.3 && b.y > world.height(x, z) + h - 0.3);
        if (on >= 0) q.spot = on;
        else if (q.spot >= 0 && b.y < low + 0.4) { const [x, z, , , h] = MAI[q.spot]; q.falls++; Object.assign(b, { x, z, y: world.height(x, z) + h, vy: 0 }); sound.bad(); ui.toast('Rớt rồi! Leo lại mái vừa rồi.', 1.6); }
      }
      if (q.spot === MAI.length - 1 && b.grounded) done(q.t < 22 && !q.falls ? 3 : q.t < 32 ? 2 : 1, 1.2);
      else if (q.t > 90) this.cut('Hết phim rồi mà chưa tới cờ!');
    } else if (q.canh.id === 'bay' && car) {
      const y = car.y - world.height(car.x, car.z);
      if (!car.grounded && car.x > BAY.x + 3.5) { if (!q.air) { q.air = car.x; /* Dốc phim có lò xo ở mép, hất xe lên theo tốc độ. */ car.vy = Math.max(car.vy, car.v * 0.29); } q.far = car.x - q.air; q.over ||= car.x > BAY.cars[3]; }
      if (Math.abs(car.x - BAY.ring) < 1.6 && !car.grounded && Math.hypot(y + 0.7 - 4.1, car.z - BAY.z) < 2.9) { if (!q.ring) sound.win(); q.ring = true; }
      if (q.air && car.grounded) { if (!q.over || car.x < BAY.land) this.cut('Chưa qua hết dãy xe. Lấy đà thẳng hơn nha!'); else done(q.ring ? (q.far >= 32 ? 3 : 2) : 1, 1.3); }
      else if (!q.air && (car.x > BAY.x + 9 || q.t > 14)) this.cut('Phải lao lên dốc chứ! Diễn lại nào.');
    } else if (q.canh.id === 'nhay-du') {
      if (!player.chute) { const off = Math.hypot(b.x - DEM.x, b.z - DEM.z); if (off > DEM.r) this.cut(`Đáp cách đệm ${Math.round(off - DEM.r)} m. Ê ẩm lắm đó!`); else { b.vy = 5; b.grounded = false; done(off < 1.5 ? 3 : off < 4 ? 2 : 1, 1.4); } }
    } else if (q.ban && q.trail && car) {
      const v = Math.min(17, 5 + q.t * 2.4) + Math.sin(q.t * 0.55) * 3.4; q.at += v * dt; follow(w, q.ban, q.trail, q.at, v, Math.sin(q.t * 0.4) * 1.6, dt, time);
      const l = q.ban.body, gap = Math.hypot(l.x - car.x, l.z - car.z), face = Math.cos(Math.atan2(l.x - car.x, l.z - car.z) - car.heading);
      if (gap > 7 && gap < 20 && face > 0.6) q.dung += dt;
      if (Math.floor(q.t * 2) !== Math.floor((q.t - dt) * 2) && (gap > 20 || gap < 7)) ui.toast(gap > 20 ? 'Xa quá, bám sát hơn!' : 'Gần quá, coi chừng tông!', 0.8);
      if (q.t >= 45) { const k = q.dung / q.t; if (k < 0.5) this.cut(`Chỉ giữ khung hình được ${Math.round(k * 100)}%. Quay lại nào!`); else done(k >= 0.88 ? 3 : k >= 0.7 ? 2 : 1, 0.3); }
    }
  }
  private blast(q: Quay, dt: number, time: number, done: (sao: number, wait?: number) => void) {
    const { player, ui, world } = this.w.d, b = player.body;
    this.mark.visible = true; this.mark.position.set(NO.x1, world.height(NO.x1, NO.z), NO.z);
    b.z = Math.max(NO.z - NO.w / 2, Math.min(NO.z + NO.w / 2, b.z)); b.x = Math.max(NO.x0 - 6, b.x);
    if ((q.next -= dt) <= 0) {
      q.next = 0.6; const ahead = Math.max(2, b.speed * 1.05);
      // Một quả nhắm ngay trước mặt, quả kia rơi ngẫu nhiên cho đẹp khung hình.
      q.mines.push({ x: b.x + ahead + (Math.random() - 0.5) * 4, z: b.z + (Math.random() - 0.5) * 4, t: 1.05, done: false }, { x: b.x + 4 + Math.random() * 16, z: NO.z + (Math.random() - 0.5) * NO.w, t: 1.05, done: false });
    }
    for (const m of q.mines) {
      m.t -= dt; if (m.t > 0 || m.done) continue;
      m.done = true; this.boom(m.x, m.z); q.booms.push({ t: q.t, x: m.x, z: m.z });
      if (Math.hypot(b.x - m.x, b.z - m.z) < 1.9 && b.y < world.height(b.x, b.z) + 1.6) { q.hits++; b.vy = 7; b.grounded = false; b.x -= 1.5; ui.toast('Trúng rồi! Chạy tiếp, máy vẫn quay!', 1.2); }
    }
    q.mines = q.mines.filter((m) => !m.done);
    this.rings.forEach((r, i) => { const m = q.mines[i]; r.visible = !!m; if (m) { r.position.set(m.x, world.height(m.x, m.z) + 0.12, m.z); r.scale.setScalar(1.12 - m.t * 0.6); (r.material as T.MeshBasicMaterial).opacity = 0.35 + 0.25 * Math.sin(time * 22); } });
    if (b.x > NO.x1 - 2.5) done(q.hits === 0 ? 3 : q.hits <= 2 ? 2 : 1, 0.9);
    else if (q.t > 60) this.cut('Đạn khói hết sạch mà vẫn chưa tới nơi!');
  }

  // ----- Chiếu lại -----
  private at(t: number) { const c = this.play!.clip; let i = c.findIndex((k) => k.t >= t); if (i < 0) i = c.length - 1; const a = c[Math.max(0, i - 1)], b = c[i], f = b.t > a.t ? T.MathUtils.clamp((t - a.t) / (b.t - a.t), 0, 1) : 0; return { a, b, f }; }
  private show(dt: number, time: number) {
    const s = this.play!, { player, world } = this.w.d, before = s.t, slow = s.t > s.slow[0] - 0.15 && s.t < s.slow[1] ? 0.32 : s.canh.id === 'no' ? 0.6 : 0.85;
    s.t += dt * slow;
    if (before >= s.end || s.t >= s.end + 0.6) { this.stop(); return; }
    for (const b of s.booms) if (b.t > before && b.t <= s.t) this.boom(b.x, b.z);
    const { a, b, f } = this.at(s.t), x = a.p[0] + (b.p[0] - a.p[0]) * f, y = a.p[1] + (b.p[1] - a.p[1]) * f, z = a.p[2] + (b.p[2] - a.p[2]) * f;
    const phase = s.t * Math.max(3, b.v) * 1.7;
    player.hold(x, y, z, b.ry, false, (o) => o.pose(phase, b.v > 0.5 ? (b.v > 6 ? 1 : 0.68) : 0, b.air)); player.root.visible = !s.xe; player.showChute(b.du);
    for (const [xe, k, l] of [[s.xe, a.xe, b.xe], [s.ban, a.ban, b.ban]] as const) if (xe && k && l) {
      xe.root.position.lerpVectors(k[0], l[0], f); xe.root.quaternion.slerpQuaternions(k[1], l[1], f); Object.assign(xe.body, { x: xe.root.position.x, y: xe.root.position.y, z: xe.root.position.z, v: b.v }); xe.solid(false); xe.root.visible = true;
      for (const o of xe.root.children) if (o.children.length === 1 && o.position.y < 0.7) o.children[0].rotation.x += b.v * dt * slow * 2.4;
    }
    // Mỗi cú máy dài khoảng 2,2 giây chiếu.
    const cut = Math.floor(((s.done += dt)) / 2.3);
    if (cut !== s.cut) {
      s.cut = cut; const later = this.at(Math.min(s.end, s.t + slow * 1.5)).b, g = GOC[(cut + CANH.findIndex((q) => q.id === s.canh.id)) % GOC.length], far = s.xe ? 1.25 : s.canh.id === 'nhay-du' ? 1.5 : 0.85, c = Math.cos(later.ry), n = Math.sin(later.ry);
      s.eye.set(later.p[0] - c * g[0] * far + n * g[2] * far, later.p[1] + g[1], later.p[2] + n * g[0] * far + c * g[2] * far);
      s.eye.y = Math.max(s.eye.y, world.floor(s.eye.x, s.eye.z, later.p[1] + 8) + 0.7); this.w.d.sound.shutter();
    }
    void time;
  }
  private film(c: T.PerspectiveCamera) {
    const s = this.play; if (!s) return;
    const p = this.w.d.player.pos, d = s.eye.distanceTo(p), fov = T.MathUtils.clamp(560 / Math.max(8, d + 4), 24, 58);
    c.position.copy(s.eye); W.set(p.x, p.y + 1.1, p.z); c.lookAt(W); if (Math.abs(c.fov - fov) > 0.2) { c.fov += (fov - c.fov) * 0.12; c.updateProjectionMatrix(); }
  }
  private stop() {
    const s = this.play!, { player, view } = this.w.d;
    if (s.xe) this.w.xe.remove(s.xe); if (s.ban) this.w.xe.remove(s.ban);
    this.play = null; this.bar.hidden = true; view.film = null; player.busy = false; player.root.visible = true; player.showChute(false);
    this.pay(s.canh, s.sao); view.yaw = 0; view.pitch = 0.25;
  }
}
export type { CanhId };
