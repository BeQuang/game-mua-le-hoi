import { oBanBe } from '../shared/ban-be';
import { CAO_HANG } from '../shared/hang';
import { CAO_VU_TRU } from '../shared/mat-trang';
import { GARA, HEROES, heroOf } from '../data/rong';
import { XE, type XeId } from '../data/xe';
import type { Person } from '../entities/Person';
import { giaSua } from '../shared/hu-xe';
import { heroOpen } from '../shared/rong';
import type { Xe } from '../world/XeCo';
import type { Item, TheGioi } from './TheGioi';

const COLORS: [string, string][] = [['Đỏ gấc', '#d9302b'], ['Xanh biển', '#2f7fd6'], ['Vàng mai', '#ffc02e'], ['Xanh lá chuối', '#4fae4a'], ['Tím hoa cà', '#8a5fd0'], ['Hồng sen', '#ef7fa6'], ['Trắng sữa', '#f6f2e8'], ['Đen bóng', '#23242c']];

/** Gara Tám Tốc Độ: mua xe riêng, độ máy, gắn ni-tơ, sơn xe; và bảng chọn nhân vật. */
export class Gara {
  /** Xe riêng đang ở ngoài đường. */
  private out = new Map<XeId, Xe>();
  constructor(private w: TheGioi) {}
  private do(ok: boolean, text: string) { const { ui, sound } = this.w.d; if (ok) { sound.good(); ui.toast(text); } else { sound.bad(); ui.toast('Chưa đủ xu rồi. Nhớ chừa tiền mua thịt gói bánh.'); } }

  open() {
    const w = this.w, r = w.state.rong, x = w.driving, own = x && r.cars.includes(x.id) && this.out.get(x.id) === x, items: Item[] = [];
    if (x?.bietHu) items.push(w.hu.muc(x, () => this.open()));
    if (x) items.push(this.mucSon(x));
    if (x && own) {
      const k = r.tune[x.id] ?? 0;
      items.push({ text: `Độ máy ${x.spec.name.toLowerCase()} (cấp ${k}/${GARA.tune.length})`, note: 'Mỗi cấp nhanh và bốc thêm 7%', tag: k < GARA.tune.length ? `${GARA.tune[k]} xu` : 'Tối đa', off: k >= GARA.tune.length, act: () => { this.do(w.send({ type: 'do-may', xe: x.id }), 'Máy nổ giòn hơn hẳn!'); this.open(); } });
      items.push({ text: 'Gắn bình ni-tơ', note: 'Giữ Shift khi lái để vọt lên', tag: r.nitro.includes(x.id) ? 'Đã gắn' : `${GARA.nitro} xu`, off: r.nitro.includes(x.id), act: () => { this.do(w.send({ type: 'gan-ni-to', xe: x.id }), 'Gắn xong ni-tơ! Giữ Shift để thử.'); this.open(); } });
    } else if (x) items.push({ text: 'Độ máy, gắn ni-tơ', note: 'Chỉ nhận xe riêng của bạn. Mua xe ở đây rồi bấm G để gọi xe tới.', tag: 'Xe lạ', off: true, act: () => {} });
    for (const [id, price] of Object.entries(GARA.price) as [XeId, number][]) { const have = r.cars.includes(id); items.push({ text: `Mua ${XE[id].name.toLowerCase()}`, note: `${Math.round(XE[id].top * 3.6)} km/h${XE[id].rough > 0.8 ? ', chạy tốt đường đồi' : ''}. Gọi tới tận nơi bằng phím G`, tag: have ? 'Đã có' : `${price} xu`, off: have, act: () => { this.do(w.send({ type: 'mua-xe', xe: id }), `${XE[id].name} là của bạn! Bấm G để gọi xe.`); this.open(); } }); }
    w.picker('Gara Tám Tốc Độ', `Bạn có ${w.state.coins} xu. ${x ? '' : 'Lái xe vào đây để sơn và độ xe.'}`, items);
  }
  /** Xe riêng của người chơi, không phải xe mượn ngoài đường. */
  cuaMinh(x: Xe) { return this.out.get(x.id) === x; }
  mucSon(x: Xe): Item { const t = this.w.duoi; return { text: `Sơn lại ${x.spec.name.toLowerCase()}`, note: t.thay ? 'Công an đang nhìn, sơn cũng bị nhận ra. Cắt đuôi trước đã' : t.stars ? 'Đổi màu xong công an hết nhận ra' : 'Chọn một trong tám màu', tag: `${GARA.paint} xu`, act: () => this.paint(x) }; }
  private paint(x: Xe) {
    const w = this.w;
    w.picker('Chọn màu sơn', `Giá ${GARA.paint} xu một lần sơn.`, COLORS.map(([text, color]) => ({ text, tag: 'Sơn', act: () => {
      const ok = w.send({ type: 'son-xe', xe: x.id, color });
      if (ok) { x.repaint(color); w.duoi.doiDang('xe'); }
      if (!ok || !w.duoi.stars) this.do(ok, 'Màu mới đẹp quá!');
      w.closePicker();
    } })));
  }
  /** Phím G: gọi xe riêng tới chỗ đang đứng. */
  call() {
    const w = this.w, cars = w.state.rong.cars, { ui, player, world, sound } = w.d;
    if (!cars.length) return ui.toast('Chưa có xe riêng. Gara Tám Tốc Độ ở Sài Gòn có bán.');
    if (w.driving) return ui.toast('Đang ngồi trên xe rồi mà.');
    if (player.pos.y > CAO_HANG) return ui.toast('Xe không chui lọt miệng hang đâu.');
    if (oBanBe(player.pos.y)) return ui.toast('Phố Bạn Bè là phố đi bộ, không có xe.');
    if (player.pos.y > CAO_VU_TRU) return ui.toast('Thợ gara chưa có tên lửa để giao xe lên đây.');
    w.picker('Gọi xe', 'Thợ của gara sẽ mang xe tới lề đường gần bạn.', cars.map((id) => { const hu = w.state.rong.hong[id] ?? 0, chim = hu >= 100, gia = giaSua(id, hu); return { text: XE[id].name, note: chim ? 'Hư nặng hoặc đang nằm dưới nước. Trả tiền thợ vớt lên và sửa' : hu >= 1 ? `Đang hư ${hu}%, sửa ở gara hoặc tiệm ven đường` : undefined, tag: chim ? `Vớt · ${gia} xu` : 'Gọi', act: () => {
      if (chim && !w.send({ type: 'sua-xe', xe: id, hu: 100 })) { sound.bad(); return ui.toast(`Cần ${gia} xu để vớt và sửa chiếc này.`); }
      w.closePicker();
      const s = w.xe.roadside(player.pos.x, player.pos.z), near = XE[id].way === 'bo' && Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 45, [x, z] = near ? [s.x, s.z] : world.collision.resolve(player.pos.x + 3, player.pos.z, 1.2, player.pos.y);
      const old = this.out.get(id);
      if (old) w.xe.remove(old);
      const xe = w.xe.add(id, x, z, near ? s.heading : player.body.heading, w.state.rong.paint[id]);
      this.out.set(id, xe); xe.ben = 100 - (w.state.rong.hong[id] ?? 0);
      w.pinTo({ x, z });
      sound.horn();
      ui.toast(`${XE[id].name} tới rồi! Xem điểm ghim trên bản đồ.`);
    } }; }));
  }

  /** Phím P: đổi nhân vật. */
  heroes() {
    const w = this.w, r = w.state.rong;
    w.picker('Chọn nhân vật', `Đã mở ${HEROES.filter((h) => heroOpen(r, h.id)).length}/${HEROES.length}. Mỗi người một tài riêng.`, HEROES.map((h) => { const open = heroOpen(r, h.id); return { text: h.name, note: `${h.note}. ${h.gift}.${open ? '' : ` Để mở: ${h.need[0].toLowerCase() + h.need.slice(1)}.`}`, tag: r.hero === h.id ? 'Đang chơi' : open ? 'Chọn' : 'Khoá', off: !open || r.hero === h.id, act: () => { if (w.duoi.stars) return w.d.ui.toast('Đang bị truy nã thì chưa đổi nhân vật được. Trốn cho xong đã!'); if (w.send({ type: 'chon-nguoi', id: h.id })) { w.dress(); w.d.sound.win(); w.d.ui.toast(`${h.name}: ${h.gift[0].toLowerCase() + h.gift.slice(1)}.`, 4); } w.closePicker(); } }; }));
  }
  get hero() { return heroOf(this.w.state.rong.hero); }
}
export type { Person };
