import * as T from 'three';
import { DO_MOI, KHO, NGAN, O_MAU, TIEM_AO, bangMau, monOf, type BoDo, type Ngan } from '../data/tu-do';
import { Person } from '../entities/Person';
import { coDo } from '../shared/rong';
import type { Thing } from '../village/Village';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };

/** Tiệm Áo Cô Mai: bốn sạp trên bản đồ, thử đồ ngay trên người, mua từng món, đổi màu thoải mái. */
export class TiemAo implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = TIEM_AO.map(([x, z], i) => ({ name: `Tiệm Áo Cô Mai ${['Phố Thị', 'Phố Cổ', 'Đảo Ngọc', 'Bãi Biển'][i]}`, note: 'Phối áo, mũ, tóc, kính, cánh bướm...', x, z }));
  private mai = new Person({ outfit: 'ao-dai', top: '#ff7fa8', bottom: '#fbf7ee', accent: '#ffffff', hair: 'duoi-ngua', glasses: 'tron', face: 'nu' });
  private panel = document.getElementById('tu')!;
  private shop = true;
  private bo: BoDo = DO_MOI;
  private old = { yaw: 0, pitch: 0, distance: 0 };
  constructor(private w: TheGioi) { this.group.add(this.mai); }
  get busy() { return !this.panel.hidden; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    if (this.w.driving) return [];
    return TIEM_AO.filter(([x, z]) => Math.hypot(p.x - x, p.z - z) < 6).map(([x, z, ry]) => ({ x: x + Math.sin(ry) * 2.8, z: z + Math.cos(ry) * 2.8, reach: 3.6, weight: 2, label: 'Ghé Tiệm Áo Cô Mai', act: () => this.open(true) }));
  }
  hook() { return this.busy; }
  hud() { return null; }

  /** Mở tủ: ở sạp thì mua được, mở từ điện thoại thì chỉ thay món đã có. */
  open(shop: boolean) {
    const { player, view, ui } = this.w.d;
    if (this.w.truyen?.role) return ui.toast('Đang đóng vai trong cốt truyện, xong chương này rồi hãy thay đồ.');
    if (this.w.driving) return ui.toast('Xuống xe rồi hãy thay đồ nha.');
    if (player.body.swim) return ui.toast('Lên bờ rồi hãy thay đồ nha.');
    this.shop = shop; const b = this.w.state.rong.tu.mac ?? DO_MOI; this.bo = { ...b, c: [...b.c] };
    this.old = { yaw: view.yaw, pitch: view.pitch, distance: view.distance };
    player.busy = true; view.yaw = player.body.heading; view.pitch = 0.1; view.distance = 4.2;
    this.panel.hidden = false; this.draw(); this.panel.scrollTop = 0;
  }
  close() {
    if (this.panel.hidden) return;
    this.panel.hidden = true; this.w.d.player.busy = false; Object.assign(this.w.d.view, this.old); this.w.dress(); document.getElementById('c')!.focus();
  }
  private step(n: Ngan, d: number) {
    const list = KHO[n].mon.filter((q) => this.shop || coDo(this.w.state.rong, n, q.id)), i = list.findIndex((q) => q.id === this.bo[n]);
    this.bo[n] = list[(i + d + list.length) % list.length].id; this.w.d.sound.tickTock(); this.draw();
  }
  private get lack() { const r = this.w.state.rong; return NGAN.filter((n) => !coDo(r, n, this.bo[n])).map((n) => ({ n, q: monOf(n, this.bo[n])! })); }
  private wear() {
    const { ui, sound } = this.w.d, lack = this.lack, sum = lack.reduce((s, l) => s + l.q.gia, 0);
    if (sum > this.w.state.coins) return ui.toast(`Còn thiếu ${sum - this.w.state.coins} xu.`);
    for (const l of lack) if (!this.w.send({ type: 'mua-do', ngan: l.n, id: l.q.id })) return ui.toast('Chưa đủ xu để mua hết. Nhớ chừa tiền mua thịt cho nồi bánh nha.');
    if (this.w.send({ type: 'mac-do', bo: this.bo })) { sound.win(); ui.toast(lack.length ? 'Đồ mới hợp với bạn ghê!' : 'Thay đồ xong rồi!'); }
    this.close();
  }
  private draw() {
    const { player } = this.w.d, box = this.panel, top = box.scrollTop, lack = this.lack, sum = lack.reduce((s, l) => s + l.q.gia, 0);
    player.wear(this.w.lookFrom(this.bo));
    const rows = NGAN.map((n) => {
      const q = monOf(n, this.bo[n])!, own = coDo(this.w.state.rong, n, q.id), row = el('div', '', 'ngan'), mid = el('p'), prev = el('button', '◀'), next = el('button', '▶');
      prev.ariaLabel = `${KHO[n].name}: món trước`; next.ariaLabel = `${KHO[n].name}: món sau`; prev.onclick = () => this.step(n, -1); next.onclick = () => this.step(n, 1);
      mid.append(el('small', KHO[n].name), el('b', q.name), el('small', own ? '' : `${q.gia} xu`, 'gia')); row.append(prev, mid, next);
      const wrap = el('div', '', 'hang'); wrap.append(row);
      for (const o of O_MAU) {
        if (o.ngan !== n || (n !== 'ao' && !this.bo[n] && n !== 'quan') || (n === 'mu' && ['non', 'hoa', 'vuong-mien'].includes(this.bo.mu)) || (o.i === 2 && this.bo.ao === 'thuong')) continue;
        const line = el('div', '', 'mau'); line.ariaLabel = o.name;
        bangMau(o.i).forEach((color, i) => { const b = el('button'); b.style.background = color; b.ariaLabel = `${o.name} ${i + 1}`; b.setAttribute('aria-pressed', String(this.bo.c[o.i] === i)); b.onclick = () => { this.bo.c[o.i] = i; this.draw(); }; line.append(b); });
        wrap.append(line);
      }
      return wrap;
    });
    const go = el('button', sum ? `Mua và mặc · ${sum} xu` : 'Mặc bộ này', 'chinh'), no = el('button', 'Thôi (Esc)'), dice = el('button', 'Phối ngẫu nhiên'), foot = el('div', '', 'row');
    go.onclick = () => this.wear(); no.onclick = () => this.close();
    dice.onclick = () => { for (const n of NGAN) { const l = KHO[n].mon.filter((q) => this.shop || coDo(this.w.state.rong, n, q.id)); this.bo[n] = l[Math.floor(Math.random() * l.length)].id; } this.bo.c = this.bo.c.map((_, i) => Math.floor(Math.random() * bangMau(i).length)); this.draw(); };
    foot.append(go, dice, no);
    box.replaceChildren(el('h2', this.shop ? 'Tiệm Áo Cô Mai' : 'Tủ đồ của bạn'), el('p', this.shop ? `Bạn có ${this.w.state.coins} xu. Thử thoải mái, ưng mới mua.` : 'Món mới bán ở các Tiệm Áo Cô Mai.'), ...rows, foot);
    box.scrollTop = top;
  }
  update(_dt: number, time: number) {
    const p = this.w.d.player.pos, near = TIEM_AO.map(([x, z, ry]) => ({ x, z, ry, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d)[0];
    this.mai.visible = near.d < 70;
    if (!this.mai.visible) return;
    const x = near.x + Math.sin(near.ry) * 0.6, z = near.z + Math.cos(near.ry) * 0.6;
    this.mai.position.set(x, this.w.d.world.height(near.x, near.z) + 0.2, z); this.mai.pose(0, 0); this.mai.rotation.y = near.d < 14 ? Math.atan2(p.x - x, p.z - z) : near.ry; if (near.d < 14 && near.d > 4) this.mai.wave(time);
  }
}
