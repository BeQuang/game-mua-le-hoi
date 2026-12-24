import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { BAI_ROM as B, DO_VAT, LOI_TIM, TIM, bayDo } from '../data/tron-tim';
import { Person } from '../entities/Person';
import type { Circle } from '../shared/Collision';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { clockText, pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

/** Một món đồ đứng yên hoặc một người đang giả làm đồ. */
interface Do { i: number; x: number; z: number; ry: number; y: number; mesh: T.Object3D; uot: number; nguoi: boolean; lo: number; rung: number; di: { x: number; z: number; t: number } | null; doi: number; can: Circle; p?: Person }
/** Lượt chơi với bạn bè: số lượt lớn nhất là lượt đang chơi. */
export interface TronBan { n: number; vai: number; do: number }
const HOP = new T.Box3();

export function dungDo(i: number): T.Group {
  const g = new T.Group(), q = DO_VAT[i], m = soloMesh(q.m); HOP.setFromObject(m); const s = q.cao / (HOP.max.y - HOP.min.y);
  m.scale.setScalar(s); m.position.y = -HOP.min.y * s; g.add(m); return g;
}

/** Trốn tìm biến hình: một mình thì đi tìm bảy người giả làm đồ vật; có bạn thì người trốn biến hình, người tìm cầm súng nước. */
export class TronTim implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [{ name: 'Trốn Tìm Biến Hình', note: 'Bảy người giả làm đồ vật, dùng súng nước mà tìm', x: B.x, z: B.z, game: 'tron-tim' }];
  private do_: Do[] = [];
  private g: { t: number; thay: number; trat: number; tim: Do[]; noi: number } | null = null;
  /** Lượt chơi chung; `t` là số giây từ lúc bắt đầu, vai: 1 trốn, 2 tìm, 3 bị tìm thấy rồi đi tìm phụ. */
  ban: { n: number; it: string; t: number; vai: number; do: number; thay: number; keu: number } | null = null;
  private last = 0;
  private lop: T.Group | null = null;
  constructor(private w: TheGioi) { this.group.visible = false; }
  /** Bày đồ lúc lại gần lần đầu cho nhẹ lúc mở game. */
  private bay() {
    if (this.do_.length) return;
    for (const q of bayDo()) this.do_.push(this.them(q.i, q.x, q.z, q.ry, false));
  }
  private them(i: number, x: number, z: number, ry: number, nguoi: boolean): Do {
    const w = this.w.d.world, y = w.height(x, z), mesh = dungDo(i), can = w.collision.addMover(x, z, DO_VAT[i].to); can.top = y + DO_VAT[i].cao;
    mesh.position.set(x, y, z); mesh.rotation.y = ry; this.group.add(mesh);
    return { i, x, z, ry, y, mesh, uot: 0, nguoi, lo: 0, rung: 0, di: null, doi: 3 + Math.random() * 6, can };
  }
  private bo(d: Do) { d.mesh.removeFromParent(); this.w.d.world.collision.removeMover(d.can); if (d.p) { d.p.removeFromParent(); d.p.dispose(); } }
  get busy() { return false; }
  get on() { return !!this.g || !!this.ban; }
  hook() { return false; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.on || this.w.driving || Math.hypot(p.x - B.x, p.z - B.z) > 5 ? [] : [{ x: B.x, z: B.z, reach: 4, weight: 3, label: 'Chơi trốn tìm biến hình', act: () => this.start() }];
  }
  hud(): string | null {
    const g = this.g, b = this.ban;
    if (g) return `Tìm người giả làm đồ · ${g.thay}/${TIM.nguoi} · còn ${clockText(Math.max(0, TIM.giay - g.t))}${g.trat ? ` · phun nhầm ${g.trat} món` : ''}`;
    if (!b) return null;
    if (b.t < TIM.tron) return b.vai === 1 ? `${DO_VAT[b.do].name} · 1, 2 để đổi · trốn mau, còn ${Math.ceil(TIM.tron - b.t)}s` : `Bạn là người tìm! Nhắm mắt đếm tới ${Math.ceil(TIM.tron - b.t)}...`;
    return `${b.vai === 1 ? 'Đứng im! Lâu lâu bạn sẽ lỡ kêu một tiếng' : `Tìm bạn bè đi! Đã thấy ${b.thay}`} · còn ${clockText(Math.max(0, TIM.tron + TIM.san - b.t))}`;
  }

  // ----- Chơi một mình -----
  start() {
    const w = this.w; this.bay();
    this.g = { t: 0, thay: 0, trat: 0, tim: [], noi: 0 };
    for (const d of this.do_) d.uot = 0;
    for (let k = 0; k < 600 && this.g.tim.length < TIM.nguoi; k++) {
      const [x, z] = this.cho(Math.random); if (this.g.tim.some((o) => Math.hypot(o.x - x, o.z - z) < 5)) continue;
      this.g.tim.push(this.them(Math.floor(Math.random() * DO_VAT.length), x, z, Math.random() * 6.28, true));
    }
    w.warp(B.x, B.z, 0); if (!w.vui.sung.on) w.vui.sung.toggle(true); w.d.sound.whistle();
    w.d.ui.toast('Có bảy món đồ là người giả dạng! Ai run run, hoặc lén đổi chỗ lúc bạn quay lưng, thì phun nước vào.', 6);
  }
  private cho(rnd: () => number): [number, number] {
    for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (B.r - 1.5), x = B.x + Math.sin(a) * r, z = B.z + Math.cos(a) * r; if (r > 4 && [...this.do_, ...(this.g?.tim ?? [])].every((o) => Math.hypot(o.x - x, o.z - z) > 1.9)) return [x, z]; }
    return [B.x + 6, B.z + 6];
  }
  private end() {
    const g = this.g!, w = this.w, het = g.thay === TIM.nguoi, score = Math.max(0, g.thay * 10 + (het ? Math.round((TIM.giay - g.t) / 2) : 0) - g.trat), before = w.state.coins, old = w.state.rong.games['tron-tim'] ?? 0;
    for (const d of g.tim) this.bo(d); this.g = null; if (w.vui.sung.on) w.vui.sung.toggle(false);
    if (score) w.send({ type: 'tro-choi', id: 'tron-tim', score });
    w.reward(het ? `Tìm ra cả bảy người! ${score} điểm` : `Tìm được ${g.thay} người, ${score} điểm`, w.state.coins - before, score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); w.d.sound.win();
  }
  /** Giọt nước trúng món đồ nào không. */
  hit(p: T.Vector3): boolean {
    if (!this.group.visible) return false;
    const { sound, ui } = this.w.d, g = this.g;
    for (const d of g ? [...g.tim, ...this.do_] : this.do_) {
      if (d.lo || Math.hypot(p.x - d.x, p.z - d.z) > DO_VAT[d.i].to + 0.12 || p.y < d.y - 0.1 || p.y > d.y + DO_VAT[d.i].cao) continue;
      if (!g) return true;
      d.uot++; d.rung = Math.max(d.rung, 0.12);
      if (d.nguoi && d.uot >= TIM.trung) this.lo(d);
      else if (!d.nguoi && d.uot === TIM.trung * 2) { g.trat++; g.t += 3; sound.bad(); if (g.noi <= 0) { g.noi = 2; ui.toast(`${pick(LOI_TIM.that)} Mất 3 giây.`, 1.6); } }
      return true;
    }
    return false;
  }
  private lo(d: Do) {
    const g = this.g!; g.thay++; d.lo = 0.01; d.mesh.visible = false; d.can.x = 1e6;
    d.p = new Person(pick(looksFor('mien-tay'))); d.p.position.set(d.x, d.y, d.z); this.group.add(d.p);
    this.w.d.sound.good(); this.w.shout(pick(LOI_TIM.lo));
  }

  // ----- Chơi với bạn, `ChoiChung` lo gửi nhận -----
  vao(n: number, it: string, me: boolean) {
    const w = this.w; if (this.g) this.end(); this.bay(); if (w.driving) w.leave(); if (w.vui.sung.on) w.vui.sung.toggle(false);
    this.ban = { n, it, t: 0, vai: me ? 2 : 1, do: Math.floor(Math.random() * DO_VAT.length), thay: 0, keu: 20 };
    const a = Math.random() * 6.28; w.warp(B.x + (me ? 0 : Math.sin(a) * 3), B.z + (me ? 0 : Math.cos(a) * 3), a);
    if (!me) this.mac(); w.d.sound.whistle();
    w.d.ui.toast(me ? 'Bạn là người tìm. Đếm xong thì cầm súng nước đi tìm.' : 'Bạn đã biến hình! Bấm 1 hoặc 2 đổi món đồ, tìm chỗ đứng cho khéo rồi im re.', 5);
  }
  private mac() { this.coi(); this.w.d.player.an = true; this.lop = dungDo(this.ban!.do); this.w.d.player.root.add(this.lop); }
  private coi() { this.w.d.player.an = false; this.lop?.removeFromParent(); this.lop = null; }
  /** Bị phun trúng khi đang trốn. */
  biThay() { const b = this.ban; if (!b || b.vai !== 1 || b.t < TIM.tron) return; b.vai = 3; this.coi(); this.w.d.ui.toast('Bị tìm thấy rồi! Giờ bạn đi tìm phụ.', 3); this.w.d.sound.bad(); }
  /** Người tìm không vào chơi thì một người trốn đứng ra tìm thay. */
  thanhTim() { const b = this.ban; if (!b || b.vai !== 1) return; b.vai = 2; this.coi(); this.w.d.ui.toast('Người tìm không vào, bạn đi tìm thay nhé!', 3); }
  /** Hết lượt: người trốn còn lại thắng. */
  het(text: string) {
    const b = this.ban; if (!b) return; const w = this.w, song = b.vai === 1, score = song ? 60 : Math.min(70, b.thay * 20), before = w.state.coins;
    this.coi(); this.last = b.n; this.ban = null;  if (w.vui.sung.on) w.vui.sung.toggle(false);
    if (score) w.send({ type: 'tro-choi', id: 'tron-tim', score });
    w.reward(text, w.state.coins - before, song ? 'Bạn trốn tới phút chót!' : `Bạn tìm được ${b.thay} người`); w.d.sound.win();
  }
  thoat() { if (!this.ban) return; this.coi(); this.last = this.ban.n; this.ban = null; }
  get daChoi() { return Math.max(this.last, this.ban?.n ?? 0); }

  update(dt: number, time: number) {
    const w = this.w, { player, input, view, sound } = w.d, p = player.pos, far = Math.hypot(p.x - B.x, p.z - B.z), g = this.g, b = this.ban;
    this.group.visible = far < 110; if (far < 110) this.bay();
    if (!this.group.visible && !this.on) return;
    if (b) {
      b.t += dt;
      const l = Math.hypot(player.body.x - B.x, player.body.z - B.z), R = B.r + 4; if (l > R) { player.body.x = B.x + ((player.body.x - B.x) / l) * R; player.body.z = B.z + ((player.body.z - B.z) / l) * R; }
      if (b.vai === 1) {
        if (w.vui.sung.on) w.vui.sung.toggle(false); player.an = true;
        for (const [k, d] of [['Digit1', -1], ['Digit2', 1]] as const) if (input.hit(k)) { b.do = (b.do + d + DO_VAT.length) % DO_VAT.length; this.mac(); sound.tickTock(); }
        if (b.t > TIM.tron && (b.keu -= dt) <= 0) { b.keu = 20; sound.cluck(); }
      } else if (b.t < TIM.tron && b.vai === 2) { player.body.x = B.x; player.body.z = B.z; view.pitch = 1.35; view.distance = 2; if (Math.floor(b.t) !== Math.floor(b.t - dt)) sound.tickTock(); } else if (!w.vui.sung.on && !w.busy) { if (b.vai === 2 && b.t < TIM.tron + 1) { view.pitch = 0.15; view.distance = 7; sound.horn(); } w.vui.sung.toggle(true); }
    }
    if (!g) return;
    g.t += dt; g.noi -= dt;
    if (far > B.r + 26) { for (const d of g.tim) this.bo(d); this.g = null; if (w.vui.sung.on) w.vui.sung.toggle(false); w.d.ui.toast('Bạn đi xa quá, coi như nghỉ chơi.', 2.5); return; }
    if (!w.vui.sung.on && !w.busy) w.vui.sung.toggle(true);
    const nx = -Math.sin(view.yaw), nz = -Math.cos(view.yaw);
    for (const d of this.do_) { d.rung = Math.max(0, d.rung - dt); d.mesh.rotation.z = d.rung > 0 ? Math.sin(time * 60) * 0.03 : 0; }
    for (const d of g.tim) {
      if (d.lo) { d.lo += dt; if (d.p) { d.p.dance(time * 2.4, 1); if (d.lo > 5) { d.p.visible = false; } } continue; }
      const gan = Math.hypot(d.x - p.x, d.z - p.z), thay = ((d.x - p.x) * nx + (d.z - p.z) * nz) / Math.max(0.1, gan) > 0.45;
      d.doi -= dt; d.rung = Math.max(0, d.rung - dt);
      if (d.di) {
        // Lén chạy sang chỗ khác, hai bàn chân ló ra dưới đáy.
        const m = d.di, l = Math.hypot(m.x - d.x, m.z - d.z), v = Math.min(l, 3.4 * dt); d.x += ((m.x - d.x) / (l || 1)) * v; d.z += ((m.z - d.z) / (l || 1)) * v; d.y = w.d.world.height(d.x, d.z);
        d.mesh.position.set(d.x, d.y + 0.16 + Math.abs(Math.sin(time * 14)) * 0.1, d.z); d.mesh.rotation.z = Math.sin(time * 14) * 0.09; d.can.x = d.x; d.can.z = d.z; d.can.top = d.y + DO_VAT[d.i].cao;
        if (l < 0.1) { d.di = null; d.mesh.position.set(d.x, d.y, d.z); d.mesh.rotation.z = 0; d.doi = 5 + Math.random() * 8; }
        continue;
      }
      if (d.doi <= 0) { if (!thay && gan > 5) { const [x, z] = this.cho(Math.random); if (Math.hypot(x - d.x, z - d.z) < 11) d.di = { x, z, t: 0 }; else d.doi = 0.6; } else { d.rung = 0.45; d.doi = 3.5 + Math.random() * 5; if (gan < 9) sound.cluck(); } }
      d.mesh.rotation.z = d.rung > 0 ? Math.sin(time * 45) * 0.05 : gan < 3.4 ? Math.sin(time * 30) * 0.012 : 0;
    }
    if (g.t >= TIM.giay || (g.thay === TIM.nguoi && g.tim.every((d) => d.lo > 1.6))) this.end();
  }
}
