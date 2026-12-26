import * as T from 'three';
import { BAN_THAN, TIM_DAY, TIM_NHO, timOf, type BanThan } from '../data/ban-than';
import { VAI } from '../data/cot-truyen';
import { TRO_CHOI } from '../data/rong';
import { POIS, SEA } from '../data/the-gioi';
import { XE } from '../data/xe';
import { Person } from '../entities/Person';
import type { Command } from '../shared/game';
import { choNho } from '../shared/rong';
import type { Thing } from '../village/Village';
import type { Xe } from '../world/XeCo';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const TIM = (n: number) => '♥'.repeat(timOf(n)) + '♡'.repeat(TIM_DAY / 2 - timOf(n));
/** Danh bạ bạn thân: mười người đứng chờ khắp các vùng; quen rồi thì gọi điện hỏi thăm, rủ đi chơi chung, nhờ giúp. */
export class DanhBa implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = BAN_THAN.map((b) => ({ name: `Nhà ${b.ten}`, note: b.nghe, x: b.at[0], z: b.at[1] }));
  readonly busy = false;
  /** Đang đi chơi với ai, tới đâu; `xong` là đã chơi rồi, đang chào về. */
  di: { b: BanThan; hop: 0 | 1; game: string; x: number; z: number; ten: string; p: Person; px: number; py: number; pz: number; v: number; buoc: number; xe: Xe | null; noi: number; cho: number; toi: boolean; xong: number } | null = null;
  /** Còn mấy giây ngấm trà sữa của Tèo. */
  duoc = 0;
  private nha: { b: BanThan; p: Person | null }[] = BAN_THAN.map((b) => ({ b, p: null }));
  constructor(private w: TheGioi) {}
  private get r() { return this.w.state.rong; }
  hook() { return false; }
  hud() { const d = this.di; if (!d || d.xong > 0) return null; const p = this.w.d.player.pos, xa = Math.round(Math.hypot(d.x - p.x, d.z - p.z)); return d.toi ? `Chơi một lượt ${d.ten} cho ${d.b.ten} coi` : `Đi chơi với ${d.b.ten}: tới ${d.ten} · còn ${xa} m`; }

  things(): Thing[] {
    const p = this.w.d.player.pos, o: Thing[] = []; if (this.w.driving) return o;
    for (const { b, p: q } of this.nha) if (q?.visible && Math.hypot(b.at[0] - p.x, b.at[1] - p.z) < 3.2) o.push({ x: b.at[0], z: b.at[1], reach: 3, weight: 2, label: b.id in this.r.than ? `Trò chuyện với ${b.ten}` : `Làm quen với ${b.ten}`, act: () => this.gap(b) });
    return o;
  }
  private gap(b: BanThan) {
    if (b.id in this.r.than) return this.mo(b);
    this.w.d.ui.say(b.ten, b.chao, () => { if (!this.w.send({ type: 'ket-ban', id: b.id })) return; this.w.d.sound.good(); this.w.d.ui.toast(`Đã lưu số ${b.ten}. Mở điện thoại, vào Danh bạ để gọi bất cứ lúc nào.`, 5); });
  }
  /** Danh bạ trong điện thoại. */
  xem() {
    const w = this.w, r = this.r; w.picker('Danh bạ', 'Hỏi thăm mỗi ngày, rủ đi đúng chỗ họ thích thì mau thân. Đủ hai tim thì nhờ giúp được, đầy năm tim có quà.', [...(this.di ? [{ text: `Đang đi chơi với ${this.di.b.ten}`, note: 'Chào về sớm, hẹn bữa khác', tag: 'Chào', act: () => { w.closePicker(); this.ve('Bữa khác đi tiếp nghen!'); } }] : []), ...BAN_THAN.map((b) => (b.id in r.than
      ? { text: b.ten, note: `${TIM(r.than[b.id])} · ${b.nghe}`, tag: 'Gọi', act: () => { w.d.sound.box(2); this.mo(b); } } : { text: b.ten, note: `Chưa quen. ${b.nghe}`, tag: 'Dẫn đường', act: () => { w.closePicker(); w.pinTo({ x: b.at[0], z: b.at[1] }); w.d.ui.toast(`Đã ghim chỗ ${b.ten}.`, 2); } }))]);
  }
  private mo(b: BanThan) {
    const w = this.w, r = this.r, n = r.than[b.id], cho = Math.ceil(choNho(r, b.id)), g = b.giup;
    w.picker(b.ten, `${TIM(n)} · ${n >= TIM_DAY ? 'Bạn chí cốt' : b.nghe}`, [
      { text: 'Hỏi thăm', note: r.tham[b.id] === r.ngay.d ? 'Bữa nay hỏi rồi, mai gọi tiếp' : 'Nói chuyện một chút, hợp ý thì thêm thân', tag: 'Hỏi', off: r.tham[b.id] === r.ngay.d, act: () => { w.closePicker(); this.hoi(b); } },
      { text: 'Rủ đi chơi', note: this.di ? `Đang đi với ${this.di.b.ten} rồi` : 'Đi chung xe hoặc đi bộ, chọn chỗ sao cho hợp ý', tag: 'Rủ', off: !!this.di, act: () => this.ru(b) },
      { text: g.ten, note: n < TIM_NHO ? `Cần hai tim. ${g.note}` : cho ? `Chờ ${cho > 90 ? `${Math.ceil(cho / 60)} phút` : `${cho} giây`} nữa. ${g.note}` : g.note, tag: 'Nhờ', off: n < TIM_NHO || cho > 0, act: () => { w.closePicker(); this.nho(b); } },
      { text: 'Quay lại danh bạ', tag: 'Lui', act: () => this.xem() },
    ]);
  }
  private hoi(b: BanThan) {
    const { ui, sound } = this.w.d, q = b.hoi[(this.r.ngay.d + b.id.length) % b.hoi.length], lech = (this.r.ngay.d + b.ten.length) % 2 === 1, chon = lech ? [...q.chon].reverse() : q.chon;
    ui.say(b.ten, [q.hoi], undefined, chon.map(([text, dap, hop]) => ({ text, act: () => { const cu = this.r.than[b.id], xu = this.w.state.coins; this.w.send({ type: 'tham-ban', id: b.id, hop: !!hop }); if (hop) sound.good(); else sound.talk(); ui.say(b.ten, [dap], () => this.len(b, cu, this.w.state.coins - xu)); } })));
  }
  private len(b: BanThan, cu: number, xu: number) {
    const n = this.r.than[b.id], { ui, sound } = this.w.d; if (n >= TIM_DAY && cu < TIM_DAY) { sound.win(); this.w.celebrate(); this.w.reward(`${b.ten} là bạn chí cốt của bạn!`, xu, 'Quà chí cốt, năm tim đỏ chót'); } else if (cu < TIM_NHO && n >= TIM_NHO) { sound.win(); ui.toast(`Thân với ${b.ten} hai tim rồi! Giờ nhờ được: ${b.giup.ten}.`, 5); } else if (n > cu) ui.toast(`${b.ten} ${TIM(n)}`, 2.4);
  }
  private ru(b: BanThan) {
    const w = this.w; w.picker(`Rủ ${b.ten} đi đâu?`, 'Nhớ lại coi người này hay kể thích gì. Đi đúng chỗ thì thân gấp đôi.', b.di.map(([game, hop]) => { const q = w.vui.places.find((k) => k.game === game)!, p = w.d.player.pos; return { game, hop, q, xa: Math.round(Math.hypot(q.x - p.x, q.z - p.z)) }; }).sort((a, c) => a.xa - c.xa).map(({ game, hop, q, xa }) => ({ text: q.name, note: `Cách ${xa} m`, tag: 'Đi', act: () => { w.closePicker(); this.batDau(b, game, hop, q); } })));
  }
  private batDau(b: BanThan, game: string, hop: 0 | 1, q: Place) {
    const w = this.w, { player, world, ui, sound } = w.d; if (w.busyNow) return ui.toast('Làm xong việc đang dở đã nhé.'); const a = player.body.heading + 2.4, [x, z] = world.collision.resolve(player.pos.x + Math.sin(a) * 2.2, player.pos.z + Math.cos(a) * 2.2, 0.4, player.pos.y), p = new Person(VAI[b.ten]); this.group.add(p);
    this.di = { b, hop, game, x: q.x, z: q.z, ten: TRO_CHOI[game].name, p, px: x, py: world.floor(x, z, player.pos.y + 1), pz: z, v: 0, buoc: 0, xe: null, noi: 0, cho: 9, toi: false, xong: 0 }; w.pinTo({ x: q.x, z: q.z }); sound.horn(); ui.toast(`${b.ten} tới liền! Đi bộ hay lên xe gì cũng được, ${b.ten} đi theo bạn.`, 4);
  }
  /** Chào về: người bạn vẫy tay rồi đi. */
  private ve(loi: string) { const d = this.di; if (!d) return; d.xong = 5; if (d.xe) { d.xe = null; const p = this.w.d.player.pos; d.px = p.x + 1.6; d.pz = p.z; d.py = p.y; this.group.add(d.p); } d.p.visible = true; this.w.shout(loi, d.p.position); this.w.pinTo(null); }
  onCommand(c: Command) {
    const d = this.di; if (!d || d.xong > 0 || c.type !== 'tro-choi' || c.id !== d.game) return; const cu = this.r.than[d.b.id], xu = this.w.state.coins; this.w.send({ type: 'di-choi', id: d.b.id, hop: !!d.hop }); const them = this.w.state.coins - xu, b = d.b;
    setTimeout(() => { this.w.d.ui.toast(`${b.ten}: ${d.hop ? b.vui : b.chan} +${them} xu`, 6); this.len(b, cu, them); this.ve(d.hop ? 'Vui quá, hẹn bữa sau nha!' : 'Bữa sau đi chỗ khác nghen!'); }, 2600);
  }
  private nho(b: BanThan) {
    const w = this.w, { player, world, ui, sound } = w.d, g = b.giup, xu = w.state.coins, p = player.pos; if (p.y > 400) return ui.toast(`${b.ten} không lên tới chỗ này được.`); if (g.k === 'sao' && !w.duoi.stars) return ui.toast('Có ai đuổi bạn đâu mà nhờ. Để dành đi.');
    if (g.k === 'bay') return w.picker('Đĩa bay của Tí Sao', 'Chọn trạm muốn tới.', POIS.filter((q) => q.bus).map((q) => ({ text: q.name, note: `Cách ${Math.round(Math.hypot(q.x - p.x, q.z - p.z))} m`, tag: 'Bay', act: () => { w.closePicker(); if (w.busyNow || !w.send({ type: 'nho-ban', id: b.id })) return ui.toast('Đang dở việc, xong rồi hãy bay.'); sound.whistle(); w.fade('Bíp bíp bíp...', () => w.warp(q.bus![0], q.bus![1] + 2.2)); } })));
    if (g.k === 'xe' && w.driving) return ui.toast('Xuống xe đã rồi hãy mượn.'); if (!w.send({ type: 'nho-ban', id: b.id })) return; sound.horn(); ui.toast(`${b.ten}: ${g.loi}`, 5);
    if (g.k === 'nhanh') { this.duoc = 120; w.nangLen(); } else if (g.k === 'sao') w.duoi.clear(); else if (g.k === 'xu') w.reward(`${b.ten} cho bạn chút quà`, w.state.coins - xu, g.loi);
    else if (g.k === 'xe') { const bo = XE[g.xe].way === 'bo', s = w.xe.roadside(p.x, p.z), gan = bo && Math.hypot(s.x - p.x, s.z - p.z) < 45, a = player.body.heading, [x, z] = gan ? [s.x, s.z] : world.collision.resolve(p.x + Math.sin(a) * 6, p.z + Math.cos(a) * 6, 2.4, p.y); w.xe.add(g.xe, x, z, gan ? s.heading : a); w.pinTo({ x, z }); }
  }

  /** Mười người bạn ở nhà: tới gần mới dựng, đang trong cốt truyện hoặc đang đi chơi thì vắng nhà. */
  private oNha(time: number) {
    const { player, world } = this.w.d, p = player.pos, truyen = this.w.truyen.vaiDang; for (const h of this.nha) {
      const [x, z] = h.b.at, d = Math.hypot(x - p.x, z - p.z), on = d < 100 && this.di?.b !== h.b && truyen !== h.b.ten; if (on && !h.p) { h.p = new Person(VAI[h.b.ten]); h.p.position.set(x, world.floor(x, z), z); this.group.add(h.p); } if (!h.p) continue; h.p.visible = on; if (!on) continue;
      h.p.pose(0, 0); if (d < 30) { if (d > 3) h.p.wave(time + x); h.p.rotation.y = Math.atan2(p.x - x, p.z - z); }
    }
  }
  private theo(dt: number, time: number) {
    const d = this.di!, { player, world, ui, sound } = this.w.d, p = player.pos, x = this.w.driving, xong = d.xong > 0;
    if (xong) { d.xong -= dt; d.p.pose(0, 0); d.p.wave(time); d.p.position.set(d.px, d.py, d.pz); d.p.rotation.set(0, Math.atan2(p.x - d.px, p.z - d.pz), 0); if (d.xong <= 0) { d.p.removeFromParent(); d.p.dispose(); this.di = null; } return; }
    if (x !== d.xe) {
      if (x) { const s = x.spec.seat; sound.door(); d.p.rotation.set(0, 0, 0); d.p.visible = !!s; if (s) { x.root.add(d.p); d.p.position.set(-s[0], s[1], s[2] + (s[0] ? 0 : -0.6)); d.p.sit(0, 0.4); } }
      else { d.px = p.x + 1.4; d.pz = p.z + 0.6; d.py = p.y; this.group.add(d.p); d.p.visible = true; } d.xe = x;
    }
    if (!x) {
      const a = Math.atan2(p.x - d.px, p.z - d.pz), l = Math.hypot(p.x - d.px, p.z - d.pz); if (l > 40 || Math.abs(p.y - d.py) > 9) { d.px = p.x + 1.4; d.pz = p.z + 0.8; d.py = p.y; }
      const muon = l < 2.2 ? 0 : Math.min(9.5, (l - 1.6) * 2.6); d.v += (muon - d.v) * Math.min(1, 7 * dt); [d.px, d.pz] = world.collision.resolve(d.px + Math.sin(a) * d.v * dt, d.pz + Math.cos(a) * d.v * dt, 0.35, d.py + 0.2);
      const san = world.floor(d.px, d.pz, d.py + 1.2), boi = san < SEA - 1; d.py += ((boi ? SEA - 1.05 : san) - d.py) * Math.min(1, 12 * dt); d.buoc += d.v * dt * 2.1; d.p.visible = player.root.visible && !player.busy || this.w.vui.playing; d.p.position.set(d.px, d.py, d.pz); d.p.rotation.set(0, a, 0);
      if (boi) d.p.swim(time * 5, d.v > 0.5); else if (this.w.vui.playing) { d.p.pose(0, 0); d.p.wave(time * 1.4); } else d.p.pose(d.buoc, Math.min(1.3, d.v / 5));
    }
    const xa = Math.hypot(d.x - p.x, d.z - p.z); if (!d.toi && xa < 16) { d.toi = true; sound.good(); ui.toast(`Tới rồi! Chơi một lượt ${d.ten} đi, ${d.b.ten} đứng coi.`, 5); }
    if (!d.toi && xa > 30 && (d.cho -= dt) <= 0 && d.noi < d.b.noi.length) { ui.toast(`${d.b.ten}: ${d.b.noi[d.noi++]}`, 6); sound.talk(); d.cho = 15; }
  }
  update(dt: number, time: number) {
    if (this.duoc > 0 && (this.duoc -= dt) <= 0) { this.duoc = 0; this.w.nangLen(); this.w.d.ui.toast('Hết ly trà sữa rồi, chân trở lại bình thường.', 2.4); }
    this.oNha(time); if (this.di) this.theo(dt, time);
  }
}
