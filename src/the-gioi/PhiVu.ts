import * as T from 'three';
import { BAN_VU, HAM, PHI_VU, TONG_VU, banVu, saoVu, type BanId, type CachLam, type PhiVu as Vu } from '../data/phi-vu';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { clockText } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const SAO = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** Hầm phi vụ: chọn vụ, chọn cách làm, rủ bạn đồng hành rồi giao cho máy chạy cốt truyện. */
export class PhiVu implements TroNho {
  readonly places: Place[] = [{ name: 'Hầm Phi Vụ', note: 'Ba phi vụ, mỗi vụ hai cách làm, rủ được bạn đồng hành', x: HAM.x, z: HAM.z + 6 }];
  readonly group = new T.Group();
  readonly busy = false;
  private team: Person[] = [];
  constructor(private w: TheGioi) {
    for (const b of BAN_VU) if (b.look && b.dung) { const p = new Person(b.look), x = HAM.x + b.dung[0], z = HAM.z + b.dung[1]; p.position.set(x, w.d.world.floor(x, z), z); this.team.push(p); this.group.add(p); }
  }
  hook() { return false; }
  hud() { return null; }
  things(): Thing[] {
    const p = this.w.d.player.pos;
    return this.w.driving || Math.hypot(p.x - HAM.x, p.z - HAM.z - 2.5) > 7 ? [] : [{ x: HAM.x, z: HAM.z + 2.6, reach: 4.6, weight: 4, label: 'Xem bảng phi vụ', act: () => this.menu() }];
  }
  menu() {
    const w = this.w, co = w.state.rong.vu, aside = w.truyen.aside;
    if (aside) return w.picker('Bảng phi vụ', `Đang dở: ${aside.ten}`, [{ text: 'Bỏ dở để chọn vụ khác', note: 'Làm lại từ đầu lúc nào cũng được', tag: 'Bỏ', act: () => { w.truyen.dropSide(''); this.menu(); } }]);
    w.picker('Bảng phi vụ', `Đã làm ${Object.keys(co).length}/${TONG_VU} cách. Làm hết cả sáu cách thì thành Bậc Thầy Phi Vụ.`, PHI_VU.map((v) => ({ text: v.ten, note: `${v.note} · ${v.cach.map((c) => `${c.ten} ${SAO(co[`${v.id}.${c.id}`] ?? 0)}`).join(' · ')}`, tag: `${v.xu} xu`, act: () => { w.closePicker(); w.d.ui.say('Bông thợ máy', v.ke, () => this.how(v)); } })));
  }
  private how(v: Vu) {
    const w = this.w, co = w.state.rong.vu;
    w.picker(v.ten, 'Làm theo cách nào?', [...v.cach.map((c) => ({ text: c.ten, note: `${c.note}. Ba sao: dưới ${clockText(c.giay)}, không hỏng lần nào`, tag: SAO(co[`${v.id}.${c.id}`] ?? 0), act: () => this.who(v, c) })), { text: 'Quay lại', tag: 'Lui', act: () => this.menu() }]);
  }
  private who(v: Vu, c: CachLam) {
    this.w.picker(`${v.ten}: ${c.ten}`, 'Rủ ai đi cùng?', BAN_VU.map((b) => ({ text: b.name, note: b.note, tag: 'Chọn', act: () => { this.w.closePicker(); this.start(v, c, b.id); } })));
  }
  start(v: Vu, c: CachLam, ban: BanId) {
    const w = this.w, b = banVu(ban), t = w.truyen;
    if (w.viec.job || w.dua.active) return w.d.ui.toast('Làm xong việc đang dở đã nhé.');
    t.play({ id: `vu-${v.id}-${c.id}`, ten: `${v.ten}: ${c.ten}`, buoc: c.buoc, nhan: 'Phi vụ' }, b, (giay, hong) => {
      const sao = saoVu(c, giay, hong), before = w.state.coins;
      w.send({ type: 'phi-vu', id: v.id, cach: c.id, sao, ban });
      const n = Object.keys(w.state.rong.vu).length;
      w.reward(`${v.ten} ${SAO(sao)}`, w.state.coins - before, `${clockText(giay)}${hong ? `, hỏng ${hong} lần` : ', không hỏng lần nào'} · ${n === TONG_VU ? 'đã làm đủ sáu cách!' : `${n}/${TONG_VU} cách`}`);
      if (sao === 3) w.celebrate();
    });
  }
  update(_dt: number, time: number) {
    const p = this.w.d.player.pos, far = Math.hypot(p.x - HAM.x, p.z - HAM.z); this.group.visible = far < 90; if (far > 90) return;
    this.team.forEach((q, i) => { q.pose(0, 0); if (far < 26) { q.rotation.y = Math.atan2(p.x - q.position.x, p.z - q.position.z); if (far > 6 && i === Math.floor(time / 3) % 3) q.wave(time); } });
  }
}
