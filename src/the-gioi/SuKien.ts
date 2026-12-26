import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { regionAt } from '../data/the-gioi';
import { HIEP_SI, SU_KIEN, type SuKienId } from '../data/su-kien';
import { Person } from '../entities/Person';
import { field, inVillage, isWater } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import type { Xe } from '../world/XeCo';
import { moChuyen, type Chuyen, type ChuyenId } from './ChuyenDuong';
import { clockText, column, follow, pick, trail, type Trail } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

interface Actor { p: Person; x: number; z: number; y: number; phase: number }
interface Event {
  id: SuKienId; x: number; z: number; age: number;
  /** 0 là chưa để ý tới, 1 là đang làm. */
  step: number; left: number;
  a?: Actor; b?: Actor; goal?: { x: number; z: number }; road?: Trail; at: number; v: number; xe?: Xe; prop?: T.Object3D; n: number; /** Chuyện có luật riêng. */ moi?: Chuyen;
}
const V = new T.Vector3();
const RIENG = new Set<SuKienId>(['vit', 'cuoi', 'chay', 'bong', 'den', 'ufo']);

/** Cứ một lúc lại có chuyện xảy ra gần người chơi: giật túi, bé lạc, xe hỏng, ví rơi, thách đua, hát rong. */
export class SuKien implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [];
  readonly busy = false;
  now: Event | null = null;
  private wait = 40;
  private last: SuKienId | '' = '';
  private mark = column('#ffd23f', 1.2, 4);
  private flag = column('#7fe07a', 3.4, 7);
  constructor(private w: TheGioi) { this.group.add(this.mark, this.flag); }
  hook() { return false; }
  get aim() { const e = this.now; if (e?.moi) return e.moi.nhan ? e.moi.dich : null; if (!e?.step) return null; return e.id === 'cuop' ? e.a! : e.goal ?? null; }
  hud(): string | null {
    const e = this.now;
    if (e?.moi) return e.moi.nhan ? `${SU_KIEN[e.id].name} · ${e.moi.hud()}` : null;
    if (!e?.step) return null;
    const s = SU_KIEN[e.id];
    if (e.id === 'cuop') return `${s.name} · đuổi theo mau, còn ${clockText(e.left)}`;
    if (e.id === 'lac') return `${s.name} · dắt bé về chỗ mẹ đang chờ`;
    if (e.id === 'hong') return `${s.name} · bấm E liên tục để đẩy ${Math.min(100, Math.round(e.n * 10))}%`;
    if (e.id === 'vi') return `${s.name} · tìm người đánh rơi`;
    if (e.id === 'thach') return `${s.name} · ${e.at > this.gone(e) ? 'đang bị dẫn trước' : 'đang dẫn đầu'} · còn ${Math.round(Math.hypot(e.goal!.x - this.pos.x, e.goal!.z - this.pos.z))} m`;
    return s.name;
  }
  marks() { const e = this.now; const o = e?.moi?.noi ?? e?.a ?? e; return e && o ? [{ x: o.x, z: o.z, kind: 'viec' as const, name: SU_KIEN[e.id].name }] : []; }
  private get pos() { return this.w.d.player.pos; }
  /** Người chơi đã đi được bao nhiêu mét của đoạn đua. */
  private gone(e: Event) { return e.road!.far.at(-1)! - Math.hypot(e.goal!.x - this.pos.x, e.goal!.z - this.pos.z) * (e.road!.far.at(-1)! / Math.max(1, Math.hypot(e.goal!.x - e.x, e.goal!.z - e.z))); }

  private actor(x: number, z: number, small = false): Actor {
    [x, z] = this.w.d.world.collision.resolve(x, z, 0.5, this.w.d.world.floor(x, z));
    const p = new Person(pick(looksFor(regionAt(x, z)?.id))), y = this.w.d.world.floor(x, z);
    if (small) p.scale.setScalar(0.62);
    p.position.set(x, y, z); this.group.add(p);
    return { p, x, z, y, phase: 0 };
  }
  /** Một điểm trên lề đường cách người chơi trong khoảng [gần, xa] mét. */
  private curb(near: number, far: number, from = this.pos): { x: number; z: number; ry: number } | null {
    const list: { x: number; z: number; ry: number }[] = [];
    for (const r of field().roads) { if (r.a.startsWith('lang')) continue; for (const s of r.line) { if (s.bridge) continue; const d = Math.hypot(s.x - from.x, s.z - from.z); if (d < near || d > far) continue; const o = r.w / 2 + 1.4, k = Math.random() < 0.5 ? 1 : -1, x = s.x - s.tz * o * k, z = s.z + s.tx * o * k; if (!isWater(x, z) && !inVillage(x, z)) list.push({ x, z, ry: Math.atan2(s.tx, s.tz) }); } }
    return list.length ? pick(list) : null;
  }

  begin(id: SuKienId): boolean {
    const car = this.w.driving, fast = car && Math.abs(car.body.v) > 6, s = this.curb(fast ? 60 : 22, fast ? 120 : 55), { sound, ui } = this.w.d;
    if (!s) return false;
    const e: Event = { id, x: s.x, z: s.z, age: 0, step: 0, left: 45, at: 0, v: 0, n: 0 };
    if (RIENG.has(id)) { const m = moChuyen(id as ChuyenId, this.w, s, (a, b, x, z) => this.curb(a, b, new T.Vector3(x, 0, z))); if (!m) return false; e.moi = m; this.group.add(m.group); }
    if (id === 'cuop' || id === 'thach') {
      const to = this.curb(id === 'cuop' ? 170 : 380, id === 'cuop' ? 330 : 700, new T.Vector3(s.x, 0, s.z));
      // Kẻ trộm phải chạy ra xa chứ không chạy ngược về phía người chơi.
      if (!to || (id === 'cuop' && Math.hypot(to.x - this.pos.x, to.z - this.pos.z) < Math.hypot(s.x - this.pos.x, s.z - this.pos.z) + 90)) return false;
      e.road = trail([[s.x, s.z], [to.x, to.z]], 'bo'); e.goal = { x: to.x, z: to.z };
      if (e.road.path.length < 3) return false;
    }
    if (id === 'lac') { const m = this.curb(90, 190, new T.Vector3(s.x, 0, s.z)); if (!m) return false; e.goal = m; e.a = this.actor(s.x, s.z, true); e.b = this.actor(m.x, m.z); }
    if (id === 'cuop') { e.a = this.actor(s.x, s.z); e.b = this.actor(s.x + 1.5, s.z + 1); e.step = 1; e.left = 60; sound.whistle(); }
    if (id === 'hong') { const r = this.w.xe.roadside(s.x, s.z); e.xe = this.w.xe.add(pick(['xe-con', 'xe-lam', 'xe-tay-ga', 'xe-jeep'] as const), r.x, r.z, r.heading); e.xe.guard = true; e.a = this.actor(r.x - Math.sin(r.heading) * 3, r.z - Math.cos(r.heading) * 3); }
    if (id === 'vi') { const box = new T.Mesh(new T.BoxGeometry(0.42, 0.12, 0.3), new T.MeshLambertMaterial({ color: '#8a4a26' })); box.castShadow = true; box.position.set(s.x, this.w.d.world.floor(s.x, s.z) + 0.12, s.z); this.group.add(box); e.prop = box; const o = this.curb(60, 150, new T.Vector3(s.x, 0, s.z)); if (!o) { box.removeFromParent(); return false; } e.goal = o; e.b = this.actor(o.x, o.z); }
    if (id === 'thach') { const r = this.w.xe.roadside(s.x, s.z); e.xe = this.w.xe.add(pick(['xe-the-thao', 'xe-con', 'xe-jeep'] as const), r.x, r.z, r.heading); e.xe.guard = true; }
    if (id === 'hat') e.a = this.actor(s.x, s.z);
    this.now = e; this.last = id;
    ui.toast(id === 'cuop' ? 'Có kẻ giật túi! Đuổi theo dấu vàng trên bản đồ!' : `Gần đây có chuyện: ${SU_KIEN[id].name.toLowerCase()}. Nhìn dấu ! trên bản đồ.`, 4);
    return true;
  }
  private clear() {
    const e = this.now;
    if (!e) return;
    for (const a of [e.a, e.b]) if (a) { a.p.removeFromParent(); a.p.dispose(); }
    e.moi?.bo(); if (e.xe) this.w.xe.remove(e.xe);
    e.prop?.removeFromParent();
    this.now = null; this.mark.visible = this.flag.visible = false; this.wait = 70 + Math.random() * 80;
  }
  private win() {
    const e = this.now!, s = SU_KIEN[e.id], before = this.w.state.coins;
    this.w.send({ type: 'giup-nguoi', id: e.id });
    const n = this.w.state.rong.helped;
    if (s.pay) this.w.reward(s.name, this.w.state.coins - before, n === HIEP_SI ? 'Bà con gọi bạn là Hiệp sĩ đường phố!' : s.xong);
    this.clear();
  }
  private lose(text: string) { this.w.d.sound.bad(); this.w.d.ui.toast(text, 3); this.clear(); }

  things(): Thing[] {
    const e = this.now, { ui, sound } = this.w.d, out: Thing[] = [];
    if (e?.moi) return e.moi.viec();
    if (!e || e.step === 1 && e.id !== 'hong') return out;
    const s = SU_KIEN[e.id], add = (x: number, z: number, reach: number, label: string, act: () => void) => out.push({ x, z, reach, weight: 3, label, act });
    if (e.id === 'thach') { if (this.w.driving?.spec.way === 'bo') add(e.xe!.body.x, e.xe!.body.z, 9, 'Nhận lời đua', () => { e.step = 1; e.x = this.pos.x; e.z = this.pos.z; e.at = 0; ui.toast('Tới chỗ cột sáng xanh trước nó!', 3); sound.horn(); }); return out; }
    if (this.w.driving) return out;
    if (e.id === 'lac') add(e.a!.x, e.a!.z, 2.6, 'Dỗ bé', () => ui.say('Bé', ['Con đi coi bóng bay rồi quay lại không thấy mẹ đâu hết...', 'Cô chú dắt con đi tìm mẹ nha!'], () => { e.step = 1; }));
    if (e.id === 'hong') add(e.xe!.body.x, e.xe!.body.z, 4.2, e.step ? 'Đẩy!' : 'Đẩy xe giúp', () => { e.step = 1; e.n++; e.v = 2.6; sound.wood(); if (e.n >= 10) { sound.horn(); this.win(); } });
    if (e.id === 'vi') add(e.x, e.z, 2.4, 'Nhặt ví', () => { sound.coin(); e.prop!.visible = false; ui.say('Bạn', ['Có giấy tờ ghi tên với địa chỉ gần đây. Mang trả người ta thôi!'], () => { e.step = 1; }); });
    if (e.id === 'hat') add(e.a!.x, e.a!.z, 3.4, 'Nghe hát', () => { e.step = 1; e.left = 9; });
    void s;
    return out;
  }

  update(dt: number, time: number, night: number) {
    const { player, world, sound, ui } = this.w.d, p = this.pos, w = this.w, e = this.now;
    if (!e) {
      const quiet = w.dua.active || !!w.viec.job || w.duoi.stars > 0 || w.vui.play || w.vui.lut.on || w.vui.tron.on || w.truyen.hot || !player.body.grounded && !w.driving || inVillage(p.x, p.z) || p.y > 40 && !!w.driving && w.driving.spec.way !== 'bo';
      if (quiet || (this.wait -= dt) > 0) return;
      this.wait = 12;
      const all: SuKienId[] = ['cuop', 'lac', 'hong', 'vi', 'hat', 'vit', 'chay', 'bong', ...(w.driving?.spec.way === 'bo' ? ['thach', 'thach', 'cuoi', 'cuoi'] as const : []), ...(night > 0.6 ? ['den', 'den', 'ufo'] as const : [])];
      this.begin(pick(all.filter((x) => x !== this.last)));
      return;
    }
    e.age += dt;
    const s = SU_KIEN[e.id], far = e.moi ? Math.hypot(e.moi.noi.x - p.x, e.moi.noi.z - p.z) : Math.hypot((e.a?.x ?? e.x) - p.x, (e.a?.z ?? e.z) - p.z);
    if (!e.step && (far > 190 || e.age > 110)) return this.clear();
    if (w.dua.active || w.viec.job) return this.clear();
    if (e.moi) {
      const m = e.moi, o = m.noi; if (m.nhan) e.step = 1;
      this.mark.visible = !m.nhan; this.mark.position.set(o.x, world.floor(o.x, o.z) + (e.id === 'bong' ? 5 : 2.6), o.z);
      this.flag.visible = m.nhan && !!m.dich && e.id !== 'cuoi'; if (m.dich) this.flag.position.set(m.dich.x, world.floor(m.dich.x, m.dich.z), m.dich.z);
      const kq = m.chay(dt, time); if (kq === true) { sound.win(); this.win(); } else if (kq) this.lose(kq); return;
    }
    const at = e.id === 'cuop' ? e.a! : e.step ? e.goal : e.xe?.body ?? e.a ?? e;
    this.mark.visible = !e.step || e.id === 'cuop'; if (at) this.mark.position.set(at.x, world.floor(at.x, at.z) + (this.mark.visible ? 2.1 : 0), at.z);
    this.flag.visible = !!e.step && !!e.goal && e.id !== 'cuop'; if (e.goal) this.flag.position.set(e.goal.x, world.floor(e.goal.x, e.goal.z), e.goal.z);
    const stand = (a: Actor, wave: boolean) => { a.p.position.set(a.x, a.y, a.z); a.p.pose(0, 0); if (wave) a.p.wave(time); const t = Math.atan2(p.x - a.x, p.z - a.z) - a.p.rotation.y; a.p.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 5 * dt); };
    const run = (a: Actor, x: number, z: number, v: number) => {
      const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), go = Math.min(d, v * dt);
      if (d > 0.05) { const [nx, nz] = world.collision.resolve(a.x + (dx / d) * go, a.z + (dz / d) * go, 0.35, a.y + 0.3); a.x = nx; a.z = nz; const t = Math.atan2(dx, dz) - a.p.rotation.y; a.p.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 9 * dt); }
      a.y = world.floor(a.x, a.z, a.y + 1.2); a.phase += v * 2 * dt; a.p.position.set(a.x, a.y, a.z); a.p.pose(a.phase, Math.min(1, v / 5));
    };
    if (e.id === 'cuop') {
      stand(e.b!, true);
      // Kẻ trộm chạy dọc lề đường; càng bị đuổi lâu càng đuối.
      e.v = 5.9 - Math.min(1.5, e.age * 0.03); e.at += e.v * dt; e.left -= dt;
      const r = e.road!; let i = 1; while (i < r.far.length - 1 && r.far[i] < e.at) i++;
      const a = r.path[i - 1], b = r.path[i], l = Math.max(0.1, Math.hypot(b.x - a.x, b.z - a.z)), side = 5.4;
      run(e.a!, b.x - ((b.z - a.z) / l) * side, b.z + ((b.x - a.x) / l) * side, e.v);
      if (Math.hypot(e.a!.x - p.x, e.a!.z - p.z) < (w.driving ? 4.5 : 2)) { sound.win(); ui.toast('Tóm được rồi! Trả lại túi cho chủ.', 2); return this.win(); }
      if (e.left <= 0 || e.at >= r.far.at(-1)! || far > 260) return this.lose('Nó lủi mất rồi. Lần sau nhanh chân hơn nhé!');
      return;
    }
    if (e.id === 'lac') {
      stand(e.b!, Math.hypot(e.b!.x - p.x, e.b!.z - p.z) < 60);
      if (!e.step) { stand(e.a!, far < 40); return; }
      if (w.driving) { e.a!.x = p.x; e.a!.z = p.z; e.a!.y = p.y; e.a!.p.visible = false; } else { e.a!.p.visible = true; const d = Math.hypot(e.a!.x - p.x, e.a!.z - p.z); if (d > 1.7) run(e.a!, p.x, p.z, Math.min(8, d * 2.4)); else stand(e.a!, false); if (d > 60) return this.lose('Bé lại đi lạc mất rồi...'); }
      if (Math.hypot(e.goal!.x - p.x, e.goal!.z - p.z) < 5) { sound.win(); this.win(); }
      return;
    }
    if (e.id === 'hong') {
      const b = e.xe!.body; e.v = Math.max(0, e.v - 2.4 * dt);
      const go = e.v * dt; b.x += Math.sin(b.heading) * go; b.z += Math.cos(b.heading) * go; b.y = world.floor(b.x, b.z, b.y + 1); b.v = e.v;
      e.xe!.solid(true); e.xe!.draw(dt, time);
      e.a!.x = b.x + Math.cos(b.heading) * 1.7; e.a!.z = b.z - Math.sin(b.heading) * 1.7; e.a!.y = world.floor(e.a!.x, e.a!.z); if (e.v > 0.3) { e.a!.phase += dt * 8; e.a!.p.position.set(e.a!.x, e.a!.y, e.a!.z); e.a!.p.rotation.y = b.heading; e.a!.p.pose(e.a!.phase, 0.5); } else stand(e.a!, !e.step);
      if (e.step && far > 60) this.clear();
      return;
    }
    if (e.id === 'vi') {
      if (!e.step) { e.prop!.rotation.y = time; return; }
      stand(e.b!, true);
      if (Math.hypot(e.b!.x - p.x, e.b!.z - p.z) < 3.6) { sound.win(); this.win(); }
      return;
    }
    if (e.id === 'hat') {
      stand(e.a!, false); e.a!.p.dance(time * 1.3, 1);
      const beat = Math.floor(time * 2.4);
      if (far < 30 && beat !== e.n) { e.n = beat; sound.box(beat + Math.floor(beat / 8) * 3); }
      if (e.step && (e.left -= dt) <= 0) { ui.toast(s.xong); w.send({ type: 'giup-nguoi', id: 'hat' }); this.clear(); }
      return;
    }
    // Thách đua: xe kia chạy theo đường tới đích, nhanh chậm tuỳ người chơi.
    const x = e.xe!, r = e.road!, total = r.far.at(-1)!;
    if (!e.step) { x.draw(dt, time); return; }
    const want = 17 + Math.max(-4, Math.min(5, (this.gone(e) - e.at) / 18));
    e.v += (want - e.v) * Math.min(1, dt); e.at += e.v * dt;
    follow(w, x, r, e.at, e.v, 1.8, dt, time);
    if (!w.driving && (e.left -= dt) < 20) return this.lose('Xuống xe rồi thì thôi, hẹn bữa khác!');
    if (Math.hypot(e.goal!.x - p.x, e.goal!.z - p.z) < 11) { sound.win(); return this.win(); }
    if (e.at >= total - 2) return this.lose('Nó tới trước mất rồi! Xe bạn cũng khá đó.');
    void V;
  }
}
