import * as T from 'three';
import { KET_DAY, NHA_DAT, type NhaDat } from '../data/nha';
import { wakeHour } from '../shared/lang';
import { loiOf } from '../shared/rong';
import type { Thing } from '../village/Village';
import type { Place, TroNho } from './KhuVui';
import type { Item, TheGioi } from './TheGioi';

interface Sign { data: NhaDat; mesh: T.Group; board: T.CanvasTexture; ctx: CanvasRenderingContext2D; text: string }

/** Nhà riêng và tiệm hùn vốn: bảng tên trước cửa, mua, ngủ, lấy tiền lời, về nhà nhanh. */
export class NhaRieng implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [];
  readonly busy = false;
  private signs: Sign[];
  private wait = 0;
  constructor(private w: TheGioi) {
    const wood = new T.MeshLambertMaterial({ color: '#6b3f22' }), pole = new T.BoxGeometry(0.12, 1.9, 0.12).translate(0, 0.95, 0), plate = new T.BoxGeometry(2.1, 1, 0.08), face = new T.PlaneGeometry(1.98, 0.88);
    this.signs = NHA_DAT.map((data) => {
      const c = document.createElement('canvas'), mesh = new T.Group();
      c.width = 396; c.height = 176;
      const board = new T.CanvasTexture(c), paint = new T.MeshLambertMaterial({ map: board }), y = w.d.world.floor(data.x, data.z);
      board.colorSpace = T.SRGBColorSpace; board.anisotropy = 4;
      for (const s of [-0.85, 0.85]) { const m = new T.Mesh(pole, wood); m.position.x = s; m.castShadow = true; mesh.add(m); }
      const p = new T.Mesh(plate, wood); p.position.y = 1.55; p.castShadow = true; mesh.add(p);
      for (const s of [1, -1]) { const f = new T.Mesh(face, paint); f.position.set(0, 1.55, 0.045 * s); f.rotation.y = s > 0 ? 0 : Math.PI; mesh.add(f); }
      mesh.position.set(data.x, y, data.z); mesh.visible = false;
      this.group.add(mesh);
      return { data, mesh, board, ctx: c.getContext('2d')!, text: '' };
    });
  }
  private get r() { return this.w.state.rong; }
  has(id: string) { return this.r.nha.includes(id); }
  /** Nhà ở đã mua. */
  get homes() { return NHA_DAT.filter((n) => !n.loi && this.has(n.id)); }
  hook() { return false; }
  hud() { return null; }

  things(): Thing[] {
    if (this.w.driving) return [];
    const p = this.w.d.player.pos;
    return NHA_DAT.filter((n) => Math.hypot(n.x - p.x, n.z - p.z) < 3.4).map((n) => ({ x: n.x, z: n.z, reach: 3.4, weight: 2, label: !this.has(n.id) ? `Xem ${n.name}` : n.loi ? `Ghé ${n.name}` : `Vào ${n.name}`, act: () => this.open(n) }));
  }
  open(n: NhaDat) {
    const w = this.w, { sound, ui } = w.d, r = this.r, items: Item[] = [], own = this.has(n.id);
    if (!own) items.push({ text: n.loi ? `Hùn vốn vào ${n.name}` : `Mua ${n.name}`, note: n.loi ? `Lời ${n.loi} xu mỗi 10 phút chơi, nhớ ghé lấy trước khi két đầy (${KET_DAY / 60} phút)` : 'Có chỗ ngủ, về nhà nhanh từ điện thoại', tag: `${n.price} xu`, act: () => {
      if (!w.send({ type: 'mua-nha', id: n.id })) { sound.bad(); ui.toast('Chưa đủ xu. Nhớ chừa tiền mua thịt gói bánh.'); return; }
      sound.win(); w.closePicker(); ui.toast(n.loi ? `${n.name} có phần của bạn rồi!` : `${n.name} là nhà của bạn! Mở điện thoại, chọn Nhà đất để về nhanh.`, 5);
    } });
    if (own && n.loi) { const money = loiOf(r, n.id); items.push({ text: 'Lấy tiền lời', note: `Két đang có ${money} xu, đầy là ${Math.floor((n.loi * KET_DAY) / 600)} xu`, tag: money ? `+${money} xu` : 'Chưa có', off: !money, act: () => { if (w.send({ type: 'lay-loi', id: n.id })) { sound.coin(); ui.toast(`Buôn may bán đắt! +${money} xu`); } w.closePicker(); } }); }
    if (own && !n.loi) items.push(
      { text: wakeHour(w.state.village.clock) === 6 ? 'Ngủ tới sáng' : 'Ngủ trưa tới chiều tối', note: w.duoi.stars ? 'Ngủ một giấc, công an cũng thôi tìm' : 'Ngày đêm trôi nhanh', tag: 'Ngủ', act: () => this.sleep() },
      { text: 'Gọi xe riêng tới cửa', tag: 'Gọi', act: () => { w.closePicker(); w.gara.call(); } },
      { text: 'Thay đồ, đổi nhân vật', tag: 'Mở tủ', act: () => { w.closePicker(); w.gara.heroes(); } },
    );
    w.picker(n.name, `${n.note}. Bạn có ${w.state.coins} xu.`, items);
  }
  private sleep() {
    const w = this.w, { ui, sound } = w.d;
    w.closePicker();
    if (['canh-lua', 'giao-thua'].includes(w.state.step)) return ui.toast('Nồi bánh trong làng đang chờ, chưa ngủ được đâu!');
    w.fade('Ngủ ngon...', () => { w.send({ type: 'ngu' }); w.duoi.clear(); sound.good(); ui.toast(`Dậy thôi! Hôm nay là ngày ${w.state.village.days}.`); });
  }
  /** Danh sách trong điện thoại. */
  list() {
    const w = this.w, rest = (n: NhaDat) => (this.has(n.id) ? n.loi ? `Của bạn. Két có ${loiOf(this.r, n.id)} xu` : 'Nhà của bạn' : `${n.note}. Giá ${n.price} xu${n.loi ? `, lời ${n.loi} xu mỗi 10 phút` : ''}`);
    w.picker('Nhà đất', `Bạn có ${this.r.nha.length}/${NHA_DAT.length} nơi. Đủ bộ thì thành đại gia của làng.`, [...NHA_DAT].sort((a, b) => +this.has(b.id) - +this.has(a.id)).map((n) => (this.has(n.id) && !n.loi
      ? { text: n.name, note: rest(n), tag: 'Về nhà', act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc, xong rồi hãy về.'); w.fade(`Về ${n.name}`, () => w.warp(n.x, n.z + 1.6)); } }
      : { text: n.name, note: rest(n), tag: 'Dẫn đường', act: () => { w.closePicker(); w.pinTo({ x: n.x, z: n.z }); } })));
  }
  private paint(s: Sign) {
    const n = s.data, own = this.has(n.id), money = own && n.loi ? loiOf(this.r, n.id) : 0, small = own ? (n.loi ? (money ? `Két: ${money} xu` : 'Đang mở cửa') : 'Nhà của bạn') : `${n.loi ? 'Hùn vốn' : 'Bán'} ${n.price} xu`, text = n.name + small;
    if (text === s.text) return;
    s.text = text;
    const g = s.ctx, fit = (t: string, y: number, size: number) => { do g.font = `800 ${size}px "Be Vietnam Pro", system-ui, sans-serif`; while (g.measureText(t).width > 364 && --size > 12); g.fillText(t, 198, y); };
    g.fillStyle = own ? '#1f6f4a' : n.loi ? '#8a1f2a' : '#24507f'; g.fillRect(0, 0, 396, 176);
    g.strokeStyle = '#ffd98a'; g.lineWidth = 8; g.strokeRect(8, 8, 380, 160);
    g.textAlign = 'center'; g.fillStyle = '#fff6df'; fit(n.name, 78, 44); g.fillStyle = '#ffd23f'; fit(small, 134, 38);
    s.board.needsUpdate = true;
  }
  update(dt: number) {
    this.r.time += dt;
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    const p = this.w.d.player.pos;
    for (const s of this.signs) {
      const dx = p.x - s.data.x, dz = p.z - s.data.z, d = Math.hypot(dx, dz);
      s.mesh.visible = d < 130;
      if (d < 60) this.paint(s);
      if (d > 5 && d < 130) s.mesh.rotation.y = Math.atan2(dx, dz);
    }
  }
}
