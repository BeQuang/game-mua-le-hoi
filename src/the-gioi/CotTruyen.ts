import * as T from 'three';
import { ANH } from '../data/rong';
import { TRUYEN, VAI, type Buoc, type Diem } from '../data/cot-truyen';
import { SEA } from '../data/the-gioi';
import { XE } from '../data/xe';
import { Person } from '../entities/Person';
import { isWater } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import { column, follow, hoop, trail, type Trail } from './chung';
import type { TheGioi } from './TheGioi';

const $ = (id: string) => document.getElementById(id)!;

/** Chạy cốt truyện: đọc từng bước trong `data/cot-truyen.ts`, dựng người, vật, xe cần thiết rồi chờ người chơi làm xong. */
export class CotTruyen {
  readonly group = new T.Group();
  /** Người chơi có đang theo cốt truyện không (bật tắt trong điện thoại). */
  follow = true;
  private key = '';
  private npc: { person: Person; x: number; z: number; ry: number } | null = null;
  private props: { mesh: T.Object3D; x: number; z: number; done: boolean; ring?: T.Group }[] = [];
  private car: Xe | null = null;
  private loan: Xe | null = null;
  private road: Trail | null = null;
  private at = 0;
  private v = 0;
  private hold = 0;
  private lost = 0;
  private left = 0;
  private age = 0;
  private going = false;
  private order = 0;
  private ring = hoop();
  private spot = column('#7fe07a', 3, 6);
  private begin = { x: 0, z: 0, ry: 0, car: '' };
  private fines = 0;
  private wait = 0;

  constructor(private w: TheGioi) { this.group.add(this.ring, this.spot); }
  get done() { return this.w.state.rong.story[0] >= TRUYEN.length; }
  private get now(): Buoc | null { const [c, s] = this.w.state.rong.story; return TRUYEN[c]?.buoc[s] ?? null; }
  /** Bước đầu của chương chỉ là người đang chờ, chưa bắt đầu hẳn. */
  get fresh() { return this.w.state.rong.story[1] === 0; }
  /** Đang đuổi bắt giúp công an thì không bị tính lỗi. */
  get chasing() { return this.follow && this.going && this.now?.k === 'duoi'; }
  /** Đang giữa một đoạn đuổi bắt hoặc chạy đua với giờ. */
  get hot() { return this.follow && this.going; }
  get title() { const c = TRUYEN[this.w.state.rong.story[0]]; return c ? `Chương ${this.w.state.rong.story[0] + 1}: ${c.ten}` : 'Cốt truyện đã hoàn thành'; }
  get task() { return this.now?.task ?? 'Cảm ơn bạn đã đi hết câu chuyện'; }
  get weather() { return this.follow && !this.fresh ? this.now?.troi ?? null : null; }

  hud(): string | null {
    const b = this.now;
    if (!b || !this.follow) return null;
    if (b.k === 'toi' && b.giay && this.going) return `${b.task} · còn ${Math.ceil(this.left)}s`;
    if (b.k === 'duoi' && this.going) return `${b.task} · bám sát ${Math.min(100, Math.round((this.hold / b.giu) * 100))}%`;
    if (b.k === 'theo' && this.car) { const d = this.gap(this.car); return `${b.task} · ${this.going ? `cách ${Math.round(d)} m${d < 14 ? ' · GẦN QUÁ, SẮP LỘ' : d > 80 ? ' · SẮP MẤT DẤU' : ''}` : 'lại gần xe tải'}`; }
    if (b.k === 'nhat' || b.k === 'lam') return this.props.length > 1 ? `${b.task} (${this.props.filter((p) => p.done).length}/${this.props.length})` : b.task;
    if (b.k === 'bay') return `${b.task} (${this.order}/${b.qua.length})`;
    return b.task;
  }
  /** Nơi cần tới bây giờ. */
  get aim(): { x: number; z: number; y?: number } | null {
    const b = this.now, p = this.w.d.player.pos;
    if (!b || !this.follow) return null;
    if (this.npc) return this.npc;
    if (b.k === 'toi') return { x: b.at[0], z: b.at[1] };
    if (b.k === 'dua') { const r = this.w.dua.spotOf(b.race); return r; }
    if (b.k === 'chup') return ANH.find((a) => a.id === b.anh) ?? null;
    if (b.k === 'bay') { const q = b.qua[this.order]; if (!q) return null; const x = this.w.driving; return (x && (x.spec.way === 'bay' || x.spec.way === 'len-thang')) || !this.loan ? { x: q[0], z: q[1], y: this.ring.position.y } : { x: this.loan.body.x, z: this.loan.body.z }; }
    if (b.k === 'duoi' && this.loan && !this.going && this.w.driving?.spec.way !== XE[b.xe].way) return { x: this.loan.body.x, z: this.loan.body.z };
    if ((b.k === 'duoi' || b.k === 'theo') && this.car) return { x: this.car.body.x, z: this.car.body.z };
    const rest = this.props.filter((q) => !q.done).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z));
    return b.k === 'thu-tu' ? null : rest[0] ?? null;
  }
  private gap(x: Xe) { const p = this.w.d.player.pos; return Math.hypot(x.body.x - p.x, x.body.z - p.z); }

  private clear() {
    if (this.npc) { this.npc.person.removeFromParent(); this.npc.person.dispose(); this.npc = null; }
    for (const p of this.props) { p.mesh.removeFromParent(); p.ring?.removeFromParent(); }
    this.props = [];
    if (this.car) { this.w.xe.remove(this.car); this.car = null; }
    this.road = null; this.at = this.v = this.hold = this.lost = this.order = this.age = 0; this.going = false;
    this.ring.visible = this.spot.visible = false;
  }
  private stand(at: Diem): [number, number] { return this.w.d.world.collision.resolve(at[0], at[1], 0.6, this.w.d.world.floor(at[0], at[1])); }
  private put(x: number, z: number, up: number, model: string) {
    const mesh = model ? soloMesh(model) : column('#7fe07a', 0.8, 1.6), y = Math.max(this.w.d.world.floor(x, z), SEA);
    mesh.position.set(x, y + up, z);
    mesh.visible = true;
    this.group.add(mesh);
    const p = { mesh: mesh as T.Object3D, x, z, done: false } as (typeof this.props)[number];
    this.props.push(p);
    return p;
  }

  /** Dựng cảnh cho bước hiện tại. */
  private setup(b: Buoc) {
    const { world, player } = this.w.d, p = player.pos;
    this.clear();
    this.begin = { x: p.x, z: p.z, ry: player.body.heading, car: this.w.driving?.id ?? '' };
    this.fines = this.w.state.rong.fines;
    if (b.k === 'gap' || b.k === 'do') {
      const [x, z] = this.stand(b.at), person = new Person(VAI[b.who]);
      person.position.set(x, world.floor(x, z), z);
      this.group.add(person);
      this.npc = { person, x, z, ry: 0 };
    }
    if (b.k === 'lam') for (const [x0, z0] of b.at) { const [x, z] = this.stand([x0, z0]); this.put(x, z, 0, b.model ?? ''); }
    if (b.k === 'nhat') for (const [x0, z0, up] of b.at) { const [x, z] = this.stand([x0, z0]); this.put(x, z, up, b.model); }
    if (b.k === 'thu-tu') for (const at of b.at) { const [x, z] = this.stand(at), q = this.put(x, z, -0.1, b.model); q.ring = column('#ffd23f', 1.4, 3); q.ring.position.copy(q.mesh.position).setY(q.mesh.position.y + 0.1); this.group.add(q.ring); }
    if (b.k === 'toi') this.left = b.giay ?? 0;
    if (b.k === 'theo' || b.k === 'duoi') {
      const spec = XE[b.xe];
      this.road = trail([b.tu, ...(b.k === 'theo' ? [b.den] : [...b.qua, b.tu])], spec.way);
      const a = this.road.path[0], c = this.road.path[1];
      this.car = this.w.xe.add(b.xe, a.x, a.z, Math.atan2(c.x - a.x, c.z - a.z), b.k === 'theo' ? '#7a1f6b' : '#3a1f4a');
      this.car.guard = true;
      if (spec.seat) { this.car.driver = new Person({ top: '#7a1f6b', bottom: '#1e1b22', hat: 'bao-hiem', hatColor: '#ffd23f' }); this.car.seat(this.car.driver); this.car.root.add(this.car.driver); }
    }
    this.lend(b);
    if (b.k === 'thoat') { this.w.duoi.heat = b.sao; }
  }
  private lend(b: Buoc) {
    // Đang ngồi đúng loại xe thì khỏi cho mượn thêm.
    if (!b.muon || this.w.driving?.spec.way === XE[b.muon.xe].way) return;
    if (this.loan && this.loan !== this.w.driving) { this.w.xe.remove(this.loan); this.loan = null; }
    const [x, z, ry] = b.muon.at;
    this.loan = this.w.xe.add(b.muon.xe, x, z, ry);
  }

  /** Xong bước này, sang bước kế. */
  private next() {
    const [ch, step] = this.w.state.rong.story, q = TRUYEN[ch], b = q.buoc[step], last = step === q.buoc.length - 1, before = this.w.state.coins;
    const go = () => {
      if (!this.w.send({ type: 'truyen', ch, step })) return;
      this.clear();
      this.key = '';
      if (!last) { this.w.d.sound.good(); return; }
      this.w.reward(`Xong chương ${ch + 1}: ${q.ten}`, this.w.state.coins - before, q.xe ? `Được tặng ${XE[q.xe].name.toLowerCase()}, bấm G để gọi` : 'Bấm T xem chương tiếp theo');
      if (this.done || ch === 9) this.w.celebrate();
    };
    this.wait = 0.4;
    if (b.sau) this.w.d.ui.say(b.sau.who, b.sau.lines, go); else go();
  }
  private retry(why: string) {
    const { ui, sound } = this.w.d, b = this.now!, from = this.begin;
    sound.bad();
    this.wait = 2;
    this.w.fade(why, () => {
      this.clear(); this.key = '';
      this.w.warp(from.x, from.z, from.ry);
      const id = (from.car || b.muon?.xe) as Xe['id'] | '';
      if (id && XE[id].way === 'bo') { const r = this.w.xe.roadside(from.x, from.z), x = this.w.xe.add(id, r.x, r.z, r.heading); this.w.enter(x); }
      ui.toast('Thử lại nào! Bạn làm được mà.');
    });
  }
  /** Thẻ tên chương hiện giữa màn hình. */
  private card() { const [c] = this.w.state.rong.story, q = TRUYEN[c], e = $('chapter'); e.hidden = true; void e.offsetWidth; e.children[0].textContent = `Chương ${c + 1}`; e.children[1].textContent = q.ten; e.children[2].textContent = q.mo; e.hidden = false; }

  things(): Thing[] {
    const b = this.now, out: Thing[] = [], { ui, sound } = this.w.d;
    if (!b || this.w.driving || this.wait > 0) return out;
    if (this.npc && (b.k === 'gap' || b.k === 'do')) out.push({ x: this.npc.x, z: this.npc.z, reach: 3, weight: 4, label: `Nói chuyện với ${b.who}`, act: () => {
      this.follow = true;
      if (this.fresh) this.card();
      if (b.k === 'gap') return ui.say(b.who, b.lines, () => this.next());
      ui.say(b.who, b.hoi, undefined, b.chon.map((text, i) => ({ text, act: () => { if (i === b.dung) { sound.win(); this.next(); } else { sound.bad(); ui.say(b.who, [b.sai]); } } })));
    } });
    if (b.k === 'lam') for (const p of this.props) if (!p.done) out.push({ x: p.x, z: p.z, reach: 2.6, weight: 4, label: b.label, act: () => {
      const i = this.props.filter((q) => q.done).length;
      p.done = true;
      if (b.model !== 'trong-dong') p.mesh.visible = false; else for (let k = 0; k < 5; k++) setTimeout(() => sound.hitDrum(0, true), k * 330);
      sound.coin();
      const end = i === this.props.length - 1;
      ui.say('Bạn', [b.thay[Math.min(i, b.thay.length - 1)]], end ? () => this.next() : undefined);
    } });
    if (b.k === 'thu-tu') this.props.forEach((p, i) => { if (!p.done) out.push({ x: p.x, z: p.z, reach: 2.8, weight: 4, label: `Chạm ${b.ten[i]}`, act: () => {
      if (b.dung[this.order] !== i) { sound.bad(); this.order = 0; for (const q of this.props) q.done = false; ui.toast('Đá tối lại. Sai thứ tự rồi, thử lại từ đầu.'); return; }
      p.done = true; sound.good();
      if (++this.order === b.at.length) this.next(); else ui.toast(`${b.ten[i]} sáng lên!`);
    } }); });
    return out;
  }
  onPhoto(id: string) { const b = this.now; if (b?.k === 'chup' && b.anh === id) { this.follow = true; this.next(); } }
  onRace(id: string, place: number) { const b = this.now; if (b?.k !== 'dua' || b.race !== id) return; if (place <= b.hang) this.next(); else this.w.d.ui.toast(`Cần về hạng ${b.hang} trở lên. Đua lại nhé!`, 4); }

  update(dt: number, time: number) {
    const b = this.now, { player, ui, sound, world } = this.w.d, p = player.pos;
    this.wait -= dt;
    if (!b || !this.follow) { if (this.key) { this.clear(); this.key = ''; } return; }
    const key = this.w.state.rong.story.join('.');
    if (key !== this.key && this.wait <= 0) { this.key = key; this.setup(b); }
    if (key !== this.key) return;
    this.age += dt;
    if (this.npc) {
      const n = this.npc, d = Math.hypot(n.x - p.x, n.z - p.z);
      n.person.visible = d < 120;
      if (n.person.visible) { n.person.pose(0, 0); if (d > 3.5 && d < 40) n.person.wave(time); const t = Math.atan2(p.x - n.x, p.z - n.z) - n.person.rotation.y; if (d < 25) n.person.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 6 * dt); }
      this.spot.visible = d < 90 && d > 4; this.spot.position.copy(n.person.position); this.spot.scale.set(0.5, 1, 0.5);
      return;
    }
    if (this.wait > 0) return;
    const x = this.w.driving;
    if (b.k === 'lam' || b.k === 'nhat') for (const q of this.props) {
      if (q.done) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (b.k === 'nhat') {
        q.mesh.rotation.y = time * 1.5;
        if (d < (x ? 3.6 : 2) && Math.abs(q.mesh.position.y - p.y) < 3) { q.done = true; q.mesh.visible = false; sound.coin(); if (this.props.every((o) => o.done)) { this.next(); return; } ui.toast('Nhặt được rồi!'); }
      }
    }
    if (b.k === 'thu-tu') for (const q of this.props) { q.ring!.visible = q.done; }
    if (b.k === 'toi') {
      const d = Math.hypot(b.at[0] - p.x, b.at[1] - p.z);
      this.spot.visible = d < 200; this.spot.position.set(b.at[0], Math.max(SEA, world.floor(b.at[0], b.at[1])), b.at[1]); this.spot.scale.setScalar(Math.min(3, (b.r ?? 8) / 3));
      if (b.giay) { if (!this.going) this.going = true; if ((this.left -= dt) <= 0) return this.retry('Trễ mất rồi...'); }
      if (d < (b.r ?? 8) && (x ? x.body.grounded || x.spec.way === 'nuoc' : !player.chute) && (!b.di || x?.spec.way === b.di)) this.next();
    }
    if (b.k === 'thoat') {
      if (this.w.state.rong.fines > this.fines) { this.fines = this.w.state.rong.fines; this.next(); } else if (this.age > 1 && !this.w.duoi.stars) this.next();
    }
    if (b.k === 'bay') {
      const q = b.qua[this.order], n = b.qua[this.order + 1] ?? q, y = Math.max(SEA, world.height(q[0], q[1])) + q[2];
      this.ring.visible = true; this.ring.scale.setScalar(2.8); this.ring.position.set(q[0], y, q[1]);
      this.ring.rotation.y = n === q ? Math.atan2(q[0] - p.x, q[1] - p.z) : Math.atan2(n[0] - q[0], n[1] - q[1]);
      if (x && !x.body.grounded && Math.hypot(q[0] - p.x, q[1] - p.z) < 16 && Math.abs(p.y - y) < 16) { sound.coin(); if (++this.order === b.qua.length) this.next(); }
      if (!x && !player.chute && this.age > 4) { this.age = 0; if (!this.loan || !this.w.xe.parked.includes(this.loan)) { this.loan = null; const m = TRUYEN[this.w.state.rong.story[0]].buoc[0].muon!; this.loan = this.w.xe.add(m.xe, ...m.at); } }
    }
    if ((b.k === 'theo' || b.k === 'duoi') && this.car && this.road) this.run(b, dt, time);
  }

  private run(b: Buoc & { k: 'theo' | 'duoi' }, dt: number, time: number) {
    const car = this.car!, road = this.road!, d = this.gap(car), { sound, ui } = this.w.d, end = road.far.at(-1)!;
    if (!this.going) {
      car.draw(dt, time);
      const ready = b.k === 'theo' ? !!this.w.driving && d < 60 : this.w.driving?.spec.way === car.spec.way && d < 55;
      if (ready) { this.going = true; sound.horn(); ui.toast(b.k === 'theo' ? 'Xe tải chạy rồi! Giữ khoảng cách từ 15 tới 80 mét.' : 'Nó bỏ chạy kìa! Áp sát đi!', 3.5); }
      return;
    }
    if (b.k === 'theo') {
      this.v += (Math.min(12, 6 + d * 0.0) - this.v) * Math.min(1, dt);
      this.lost = d > 95 ? this.lost + dt : Math.max(0, this.lost - dt); this.hold = d < 12 ? this.hold + dt : Math.max(0, this.hold - dt);
      if (this.lost > 7) return this.retry('Mất dấu xe tải rồi...');
      if (this.hold > 3) return this.retry('Bị lộ rồi! Tài xế thấy bạn.');
    } else {
      // Bị áp sát thì phóng nhanh hơn, bị bỏ xa thì chậm lại; đuổi lâu thì xe đuối dần.
      const tired = Math.max(0.72, 1 - this.age / 420), want = car.spec.top * (d < 22 ? 0.6 : d > 70 ? 0.34 : 0.48) * tired;
      this.v += (want - this.v) * Math.min(1, 1.2 * dt);
      const near = d < (18);
      this.hold = Math.max(0, this.hold + (near ? dt : -dt * 0.2));
      if (near && Math.floor(this.hold * 2) !== Math.floor((this.hold - dt) * 2)) sound.tickTock();
      this.lost = d > 230 ? this.lost + dt : 0;
      if (this.lost > 6) return this.retry('Nó chạy mất hút rồi...');
      if (this.hold >= b.giu) { sound.win(); this.next(); return; }
    }
    // Có xe dừng chắn phía trước thì phanh lại.
    let v = this.v;
    if (car.spec.way === 'bo') for (const t of this.w.xe.traffic) { const dx = t.xe.body.x - car.body.x, dz = t.xe.body.z - car.body.z, f = dx * Math.sin(car.body.heading) + dz * Math.cos(car.body.heading); if (f > 0 && f < 11 && Math.abs(dx * Math.cos(car.body.heading) - dz * Math.sin(car.body.heading)) < 1.8) { if (b.k === 'duoi') t.stun = 1.2; else v = Math.min(v, 5); } }
    this.at += v * dt;
    if (this.at >= end - 1) { if (b.k === 'theo') { this.next(); return; } this.at = 0; }
    follow(this.w, car, road, this.at, v, car.spec.way === 'bo' ? 1.6 : 0, dt, time);
  }
  /** Dấu trên bản đồ: ngôi sao cốt truyện. */
  marks() { const a = this.aim; return a ? [{ x: a.x, z: a.z, kind: 'sao' as const, name: this.title }] : []; }
  /** Trên mặt nước hay không, để chọn lối chỉ đường. */
  static wet(x: number, z: number) { return isWater(x, z); }
}
