import * as T from 'three';
import { ANH } from '../data/rong';
import { TRUYEN, VAI, type Buoc, type Chuong, type Diem } from '../data/cot-truyen';
import { CAO_HANG } from '../shared/hang';
import { BAI_DAP, CAO_VU_TRU, TRANG } from '../shared/mat-trang';
import { DAO_DIEN } from '../data/phim';
import type { Command } from '../shared/game';
import { duongMe, oCua, trongMe } from '../shared/me-cung';
import { gocVitOf } from '../data/vit-vang';
import { CHUYEN_PHU, VAI_PHU, type ChuyenPhu } from '../data/chuyen-phu';
import { SEA } from '../data/the-gioi';
import { XE } from '../data/xe';
import { Animal } from '../entities/dong-vat';
import { Person } from '../entities/Person';
import { isWater } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import type { BAN_VU } from '../data/phi-vu';
import { column, follow, hoop, trail, type Trail } from './chung';
import type { TheGioi } from './TheGioi';

/** Đèn pin của người gác: soi xa bao nhiêu mét, xoè nửa góc bao nhiêu. */
const NHIN = { xa: 7.5, goc: 0.46 };
const $ = (id: string) => document.getElementById(id)!;

/** Chạy cốt truyện: đọc từng bước trong `data/cot-truyen.ts`, dựng người, vật, xe cần thiết rồi chờ người chơi làm xong. */
export class CotTruyen {
  readonly group = new T.Group();
  /** Người chơi có đang theo cốt truyện không (bật tắt trong điện thoại). */
  follow = true;
  private key = '';
  private npc: { person: Person; x: number; z: number; ry: number } | null = null;
  private props: { mesh: T.Object3D; x: number; z: number; done: boolean; ring?: T.Group; run?: { v: number; left: number; ry: number } }[] = [];
  /** Chuyện phụ đang chơi, và người mở chuyện đứng chờ ở khắp các vùng. */
  private side: { q: Pick<ChuyenPhu, 'id' | 'ten' | 'buoc'> & { nhan?: string; who?: string }; step: number; follow: boolean; ban?: (typeof BAN_VU)[number]; xong?: (giay: number, hong: number) => void; giay: number; hong: number } | null = null;
  private hosts: { q: ChuyenPhu; person: Person | null; x: number; z: number }[] = [];
  /** Xe đang chở khách của bước 'cho'. */
  private cab: Xe | null = null;
  /** Chiếc xe cốt truyện đang cần tới. */
  giuXe(x: Xe) { return x === this.cab || x === this.loan; }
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

  /** Người gác đi tuần của bước 'len'. */
  private gac: { p: Person; cone: T.Mesh; way: [number, number][]; i: number; x: number; z: number; wait: number; blind: number; see: number }[] = [];
  /** Đồ đã lấy được, bị lộ thì khỏi lấy lại. */
  private bag = { key: '', got: new Set<number>() };
  private worn: string | null = null;
  /** Đang chơi vai ai trong chương này. */
  get role(): string | null {
    if (this.side) return null;
    const [ch, step] = this.w.state.rong.story, q = TRUYEN[ch]?.buoc.slice(0, step).filter((b) => b.k === 'doi').at(-1);
    return q?.k === 'doi' ? q.who : null;
  }
  /** Đang đột nhập thì mấy trò chơi quanh đó tạm nghỉ. */
  get sneaking() { return this.follow && this.now?.k === 'len'; }
  get dark() { return this.follow && !this.fresh && !!this.now?.dem; }
  /** Giọt nước trúng người gác: phải đứng lau kính. */
  soak(p: T.Vector3) { for (const g of this.gac) if (Math.hypot(p.x - g.x, p.z - g.z) < 0.6 && p.y < g.p.position.y + 1.9) { if (g.blind <= 0) this.w.d.sound.good(); g.blind = 5; return true; } return false; }
  constructor(private w: TheGioi) { this.group.add(this.ring, this.spot); }
  private get book(): Pick<Chuong, 'ten' | 'buoc'> | undefined { return this.side?.q ?? TRUYEN[this.w.state.rong.story[0]]; }
  get stepAt() { return this.side?.step ?? this.w.state.rong.story[1]; }
  get aside() { return this.side?.q ?? null; }
  /** Bỏ dở chuyện phụ, người mở chuyện quay về chỗ cũ. */
  dropSide(text = 'Gác chuyện này lại, lúc nào rảnh thì quay lại nhé.') { if (!this.side) return; this.follow = this.side.follow; this.side = null; this.clear(); this.key = ''; if (text) this.w.d.ui.toast(text, 3); }
  private openSide(q: ChuyenPhu) {
    const { ui, sound } = this.w.d;
    ui.say(q.who, q.noi, () => { this.clear(); this.side = { q, step: 0, follow: this.follow, giay: 0, hong: 0 }; this.follow = true; this.key = ''; this.wait = 0.2; this.card(); sound.good(); });
  }
  /** Chơi một chuỗi bước ngoài cốt truyện, như phi vụ; `ban` là bạn đồng hành, xong thì báo số giây và số lần hỏng. */
  play(q: { id: string; ten: string; buoc: Buoc[]; nhan: string }, ban: (typeof BAN_VU)[number], xong: (giay: number, hong: number) => void) {
    this.clear(); this.side = { q, step: 0, follow: this.side?.follow ?? this.follow, ban, xong, giay: 0, hong: 0 }; this.follow = true; this.key = ''; this.wait = 0.2; this.card(); this.w.d.sound.good();
  }
  private get xa() { return NHIN.xa * (this.side?.ban?.xa ?? 1); }
  get done() { return !this.side && this.w.state.rong.story[0] >= TRUYEN.length; }
  /** Độ cao mặt đất của bước đang chơi, kể cả khi bước đó ở trên Mặt Trăng. */
  private ground(x: number, z: number) { return this.w.d.world.floor(x, z, this.now?.trang ? TRANG.y + 60 : undefined); }
  private get up() { const y = this.w.d.player.pos.y; return y > CAO_VU_TRU && y < CAO_HANG; }
  /** Bước hiện tại cần lên Mặt Trăng: giáo sư Cốc cho đi nhờ. */
  get needsMoon() { const b = this.now; return this.follow && !this.up && !!b && (!!b.trang || (b.k === 'trang' && b.len)); }
  private get now(): Buoc | null { return this.book?.buoc[this.stepAt] ?? null; }
  /** Bước đầu của chương chỉ là người đang chờ, chưa bắt đầu hẳn. */
  get fresh() { return !this.side && this.w.state.rong.story[1] === 0; }
  /** Đang đuổi bắt giúp công an thì không bị tính lỗi. */
  get chasing() { return this.follow && this.going && this.now?.k === 'duoi'; }
  /** Đang giữa một đoạn đuổi bắt hoặc chạy đua với giờ. */
  get hot() { return this.follow && this.going; }
  /** Tên người mà bước này đang dựng sẵn, để danh bạ khỏi dựng trùng. */
  get vaiDang() { return this.npc && this.now && 'who' in this.now ? this.now.who : null; }
  get title() { if (this.side) return this.side.q.ten; const c = TRUYEN[this.w.state.rong.story[0]]; return c ? `Chương ${this.w.state.rong.story[0] + 1}: ${c.ten}` : 'Cốt truyện đã hoàn thành'; }
  get task() { return this.now?.task ?? 'Cảm ơn bạn đã đi hết câu chuyện'; }
  get weather() { return this.follow && !this.fresh ? this.now?.troi ?? null : null; }

  hud(): string | null {
    const b = this.now;
    if (!b || !this.follow) return null;
    if (b.k === 'toi' && b.giay && this.going) return `${b.task} · còn ${Math.ceil(this.left)}s`;
    if (b.k === 'duoi' && this.going) return `${b.task} · bám sát ${Math.min(100, Math.round((this.hold / b.giu) * 100))}%`;
    if (b.k === 'theo' && this.car) { const d = this.gap(this.car); return `${b.task} · ${this.going ? `cách ${Math.round(d)} m${d < 14 ? ' · GẦN QUÁ, SẮP LỘ' : d > 80 ? ' · SẮP MẤT DẤU' : ''}` : 'lại gần xe tải'}`; }
    if (b.k === 'cho') return !this.going ? (this.w.driving ? `Dừng xe đón ${b.who}` : `${b.task} · lấy một chiếc xe rồi lại đón`) : this.w.driving !== this.cab ? `${b.who} đang chờ trên xe` : b.giay ? `${b.task} · còn ${Math.ceil(this.left)}s` : b.task;
    if (b.k === 'nhat' || b.k === 'lam' || b.k === 'bat') return this.props.length > 1 ? `${b.task} (${this.props.filter((p) => p.done).length}/${this.props.length})` : b.task;
    if (b.k === 'doi') return `${b.task}: bấm Y`;
    if (b.k === 'trum') return this.w.vui.luon.hud() ?? b.task;
    if (b.k === 'vit') return this.w.vui.vit.hud() ?? b.task;
    if (b.k === 'len') { const see = Math.max(0, ...this.gac.map((g) => g.see)); return `${this.props.length && this.props.every((p) => p.done) ? 'Ra cửa thôi!' : `${b.task} (${this.props.filter((p) => p.done).length}/${this.props.length})`}${see > 0.08 ? ` · BỊ ĐỂ Ý ${'!'.repeat(Math.ceil(see * 4))}` : ''}`; }
    if (b.k === 'bay') return `${b.task} (${this.order}/${b.qua.length})`;
    return b.task;
  }
  /** Nơi cần tới bây giờ. */
  get aim(): { x: number; z: number; y?: number } | null {
    const b = this.now, p = this.w.d.player.pos;
    if (!b || !this.follow) return null;
    // Khác chỗ đất với trăng thì chỉ tới tên lửa trước.
    if (b.k === 'trang' ? b.len : !!b.trang && !this.up) return this.up ? null : { x: 645, z: 756 };
    if (this.up && !b.trang) return { x: BAI_DAP.x, z: BAI_DAP.z };
    if (b.k === 'phim') return DAO_DIEN;
    if (b.k === 'tro') return { x: b.at[0], z: b.at[1] };
    if (b.k === 'vit') { const g = gocVitOf(b.goc)!; return { x: g.x, z: g.z + 6 }; }
    if (b.k === 'cho') { if (this.going) return this.w.driving === this.cab ? { x: b.den[0], z: b.den[1] } : this.cab && { x: this.cab.body.x, z: this.cab.body.z }; return !this.w.driving && this.loan ? { x: this.loan.body.x, z: this.loan.body.z } : this.npc; }
    if (this.npc) return this.npc;
    if (b.k === 'toi') return { x: b.at[0], z: b.at[1] };
    if (b.k === 'doi') return null;
    if (b.k === 'len' && this.props.every((q) => q.done)) return { x: b.den[0], z: b.den[1] };
    if (b.k === 'dua') { const r = this.w.dua.spotOf(b.race); return r; }
    if (b.k === 'chup') return ANH.find((a) => a.id === b.anh) ?? null;
    if (b.k === 'bay') { const q = b.qua[this.order]; if (!q) return null; const x = this.w.driving; return (x && (x.spec.way === 'bay' || x.spec.way === 'len-thang')) || !this.loan ? { x: q[0], z: q[1], y: this.ring.position.y } : { x: this.loan.body.x, z: this.loan.body.z }; }
    if (b.k === 'duoi' && this.loan && !this.going && this.w.driving?.spec.way !== XE[b.xe].way) return { x: this.loan.body.x, z: this.loan.body.z };
    if ((b.k === 'duoi' || b.k === 'theo') && this.car) return { x: this.car.body.x, z: this.car.body.z };
    const rest = this.props.filter((q) => !q.done).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z));
    if (b.k === 'nhat' && rest[0] && this.w.driving?.spec.way === 'len-thang') return { x: rest[0].x, z: rest[0].z, y: rest[0].mesh.position.y };
    return b.k === 'thu-tu' ? null : rest[0] ?? null;
  }
  private gap(x: Xe) { const p = this.w.d.player.pos; return Math.hypot(x.body.x - p.x, x.body.z - p.z); }

  private clear() {
    if (this.npc) { this.npc.person.removeFromParent(); this.npc.person.dispose(); this.npc = null; }
    for (const p of this.props) { p.mesh.removeFromParent(); p.ring?.removeFromParent(); }
    this.props = []; this.cab = null;
    if (this.car) { this.w.xe.remove(this.car); this.car = null; }
    this.road = null; this.at = this.v = this.hold = this.lost = this.order = this.age = 0; this.going = false;
    this.ring.visible = this.spot.visible = false;
    for (const g of this.gac) { g.p.removeFromParent(); g.p.dispose(); g.cone.removeFromParent(); }
    this.gac = [];
  }
  private stand(at: Diem): [number, number] { return this.w.d.world.collision.resolve(at[0], at[1], 0.6, this.ground(at[0], at[1])); }
  private put(x: number, z: number, up: number, model: string, day = false) {
    const mesh = model ? soloMesh(model) : column('#7fe07a', 0.8, 1.6), y = day ? this.ground(x, z) : Math.max(this.ground(x, z), SEA);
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
    if (b.k === 'gap' || b.k === 'do' || b.k === 'cho' || b.k === 'chon') {
      const [x, z] = this.stand(b.at), person = new Person(VAI[b.who] ?? VAI_PHU[b.who]);
      person.position.set(x, this.ground(x, z), z);
      this.group.add(person);
      this.npc = { person, x, z, ry: 0 };
    }
    if (b.k === 'lam') for (const [x0, z0] of b.at) { const [x, z] = this.stand([x0, z0]); this.put(x, z, 0, b.model ?? ''); }
    if (b.k === 'nhat') for (const [x0, z0, up] of b.at) { const [x, z] = this.stand([x0, z0]); this.put(x, z, up, b.model, b.day); }
    if (b.k === 'thu-tu') for (const at of b.at) { const [x, z] = this.stand(at), q = this.put(x, z, -0.1, b.model); q.ring = column('#ffd23f', 1.4, 3); q.ring.position.copy(q.mesh.position).setY(q.mesh.position.y + 0.1); this.group.add(q.ring); }
    if (b.k === 'bat') for (const at of b.at) {
      const [x, z] = this.stand(at), y = world.floor(x, z), mesh = b.con === 'voi-con' || b.con === 'kl-con' ? soloMesh(b.con, '#7fc6a0') : new Animal(b.con, { trau: '#6b5f58', meo: '#e59a4a', vit: '#f5f1e6' }[b.con], { x, z, r: 0 }, world);
      mesh.position.set(x, y, z); this.group.add(mesh);
      this.props.push({ mesh, x, z, done: false, run: { v: 0, left: 9, ry: Math.random() * 6 } });
    }
    if (b.k === 'len') this.guard(b);
    if (b.k === 'toi' || b.k === 'cho') this.left = (b.giay ?? 0) * (this.side?.ban?.gio ?? 1);
    if (b.k === 'theo' || b.k === 'duoi') {
      const spec = XE[b.xe];
      this.road = trail([b.tu, ...(b.k === 'theo' ? [b.den] : [...b.qua, b.tu])], spec.way);
      const a = this.road.path[0], c = this.road.path[1];
      this.car = this.w.xe.add(b.xe, a.x, a.z, Math.atan2(c.x - a.x, c.z - a.z), b.k === 'theo' ? '#7a1f6b' : '#3a1f4a');
      this.car.guard = true;
      if (spec.seat) { this.car.driver = new Person({ top: '#7a1f6b', bottom: '#1e1b22', hat: 'bao-hiem', hatColor: '#ffd23f' }); this.car.seat(this.car.driver); this.car.root.add(this.car.driver); }
    }
    this.lend(b);
    if (b.k === 'thoat') { this.w.duoi.heat = Math.max(1, b.sao + (this.side?.ban?.sao ?? 0)); }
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
    const side = this.side;
    if (side) return this.nextSide(side);
    const [ch, step] = this.w.state.rong.story, q = TRUYEN[ch], b = q.buoc[step], last = step === q.buoc.length - 1, before = this.w.state.coins;
    const go = () => {
      if (!this.w.send({ type: 'truyen', ch, step })) return;
      this.clear();
      this.key = '';
      if (!last) { this.w.d.sound.good(); return; }
      this.w.reward(`Xong chương ${ch + 1}: ${q.ten}`, this.w.state.coins - before, q.xe ? `Được tặng ${XE[q.xe].name.toLowerCase()}, bấm G để gọi` : 'Bấm T xem chương tiếp theo');
      if (this.done || ch === 9 || ch === 16 || ch === 23) this.w.celebrate();
    };
    this.wait = 0.4;
    if (b.sau) this.w.d.ui.say(b.sau.who, b.sau.lines, go); else go();
  }
  private nextSide(s: NonNullable<CotTruyen['side']>) {
    const b = s.q.buoc[s.step], last = s.step === s.q.buoc.length - 1, { sound, ui } = this.w.d, before = this.w.state.coins;
    const go = () => {
      if (this.side !== s) return;
      if (!last) { s.step++; this.clear(); this.key = ''; sound.good(); return; }
      this.dropSide('');
      if (s.xong) return s.xong(s.giay, s.hong);
      this.w.send({ type: 'chuyen-phu', id: s.q.id });
      const n = this.w.state.rong.phu.length;
      this.w.reward(`Xong chuyện: ${s.q.ten}`, this.w.state.coins - before, n === CHUYEN_PHU.length ? 'Đã nghe hết mọi câu chuyện! Mở nhân vật Người Kể Chuyện' : `Đã nghe ${n}/${CHUYEN_PHU.length} câu chuyện`);
    };
    this.wait = 0.4;
    if (b.sau) ui.say(b.sau.who, b.sau.lines, go); else go();
  }
  /** Dựng người gác, đèn pin và đồ cần lấy trong mê cung. */
  private guard(b: Buoc & { k: 'len' }) {
    if (this.bag.key !== this.key) this.bag = { key: this.key, got: new Set() };
    b.lay.forEach(([x, z], i) => { const p = this.put(x, z, 0.5, b.model === 'so-sach' ? 'thung-hang' : ['long-den', 'trong-dong', 'qua-con'][i % 3]); p.mesh.scale.setScalar(b.model === 'so-sach' ? 0.34 : [0.9, 0.42, 2.4][i % 3]); p.done = this.bag.got.has(i); p.mesh.visible = !p.done; });
    const shape = new T.CircleGeometry(this.xa, 20, Math.PI / 2 - NHIN.goc, NHIN.goc * 2).rotateX(-Math.PI / 2).rotateY(Math.PI);
    for (const loop of b.gac) {
      // Đi qua lại giữa các mốc bằng lối thông trong mê cung.
      const go = loop.flatMap((q, i) => { const n = loop[(i + 1) % loop.length]; return trongMe(...q) && trongMe(...n) ? duongMe(oCua(...q), oCua(...n)).slice(0, -1) : [q]; });
      const p = new Person(VAI['Bác Bảy Bảo Vệ']), cone = new T.Mesh(shape, new T.MeshBasicMaterial({ color: '#ffe79a', transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
      this.group.add(p, cone);
      this.gac.push({ p, cone, way: go, i: 0, x: go[0][0], z: go[0][1], wait: 0, blind: 0, see: 0 });
    }
  }
  private sneak(b: Buoc & { k: 'len' }, dt: number, time: number) {
    const { player, world, sound, ui } = this.w.d, p = player.pos, col = world.collision;
    this.props.forEach((q, i) => { if (q.done) return; q.mesh.rotation.y = time * 1.5; if (Math.hypot(q.x - p.x, q.z - p.z) < 1.8) { q.done = true; q.mesh.visible = false; this.bag.got.add(i); sound.coin(); ui.toast(this.props.every((o) => o.done) ? 'Đủ rồi! Ra cửa thôi.' : 'Lấy được một món!'); } });
    for (const g of this.gac) {
      const d = Math.hypot(p.x - g.x, p.z - g.z), t = g.way[g.i % g.way.length];
      if ((g.blind -= dt) > 0) { g.p.pose(0, 0); g.p.drum(-1.4, -1.4); g.cone.visible = false; g.see = 0; continue; }
      g.cone.visible = true;
      const l = Math.hypot(t[0] - g.x, t[1] - g.z), alert = g.see > 0.25;
      let want = g.p.rotation.y;
      if (alert) want = Math.atan2(p.x - g.x, p.z - g.z);
      else if ((g.wait -= dt) > 0) want += Math.sin(time * 2.2 + g.i) * 0.9 * dt;
      else if (l < 0.25) { g.i++; const n = g.way[g.i % g.way.length], back = Math.atan2(n[0] - g.x, n[1] - g.z) - want; if (Math.abs(Math.atan2(Math.sin(back), Math.cos(back))) > 2) g.wait = 1.4; }
      else { want = Math.atan2(t[0] - g.x, t[1] - g.z); const v = Math.min(1, (1.9 * dt) / l); g.x += (t[0] - g.x) * v; g.z += (t[1] - g.z) * v; }
      const turn = Math.atan2(Math.sin(want - g.p.rotation.y), Math.cos(want - g.p.rotation.y)); g.p.rotation.y += turn * Math.min(1, 4 * dt);
      const y = world.floor(g.x, g.z); g.p.position.set(g.x, y, g.z); g.p.pose(time * 4, g.wait > 0 || alert ? 0 : 0.6);
      // Thấy được khi ở trong vệt đèn và không bị rào che; đứng sát hoặc chạy gần thì nghe tiếng.
      const off = Math.atan2(p.x - g.x, p.z - g.z) - g.p.rotation.y, inCone = d < this.xa && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < NHIN.goc;
      let clear = d < this.xa + 1;
      for (let k = 1; clear && k < 12; k++) { const u = k / 12, x = g.x + (p.x - g.x) * u, z = g.z + (p.z - g.z) * u, [a, c] = col.resolve(x, z, 0.05, y + 0.3); if (a !== x || c !== z) clear = false; }
      const heard = d < (player.body.speed > 5 ? 6 : 1.5);
      g.see = Math.max(0, Math.min(1, g.see + (clear && (inCone || heard) ? dt * (d < 4 ? 2 : 1) : -dt * 0.5)));
      if (clear && (inCone || heard) && g.see > 0.2 && Math.floor(g.see * 8) !== Math.floor((g.see - dt) * 8)) sound.tickTock();
      g.cone.position.set(g.x, y + 0.12, g.z); g.cone.rotation.y = g.p.rotation.y;
      (g.cone.material as T.MeshBasicMaterial).color.set(g.see > 0.25 ? '#ff6a4a' : '#ffe79a');
      if (g.see >= 1) { this.begin = { x: b.vao[0], z: b.vao[1], ry: b.vao[2], car: '' }; if (this.w.vui.sung.on) this.w.vui.sung.toggle(false); return this.retry('Bị phát hiện rồi! Lùi ra ngoài thử lại.'); }
    }
    this.spot.visible = this.props.every((q) => q.done); this.spot.position.set(b.den[0], world.floor(...b.den), b.den[1]); this.spot.scale.setScalar(0.8);
    if (this.spot.visible && Math.hypot(p.x - b.den[0], p.z - b.den[1]) < 2.6) this.next();
  }
  /** Đổi vai: máy quay bay lên trời, hạ xuống chỗ người mới. */
  private swap(b: Buoc & { k: 'doi' }) {
    const { view, sound, ui } = this.w.d;
    sound.whistle(); this.wait = 5;
    view.switchTo(() => {
      if (this.w.driving) this.w.xe.leave();
      this.w.d.player.mount = null;
      this.w.warp(...b.at); this.wait = 0.3; this.next(); this.dressUp();
      setTimeout(() => ui.toast(`Bạn đang là ${b.who}.`, 3), 1600);
    });
  }
  private dressUp() { const r = this.role; if (r !== this.worn) { this.worn = r; this.w.dress(); } }
  private retry(why: string) {
    const { ui, sound } = this.w.d, b = this.now!, from = this.begin;
    if (this.side) this.side.hong++;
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
  private card() { const [c] = this.w.state.rong.story, q = TRUYEN[c], s = this.side?.q, e = $('chapter'); e.hidden = true; void e.offsetWidth; e.children[0].textContent = s ? s.nhan ?? 'Người lạ và chuyện lạ' : `Chương ${c + 1}`; e.children[1].textContent = s?.ten ?? q.ten; e.children[2].textContent = s ? s.who ?? 'Vừa nhanh, vừa êm, đừng để ai thấy' : q.mo; e.hidden = false; }

  things(): Thing[] {
    const b = this.now, out: Thing[] = [], { ui, sound } = this.w.d;
    if (this.w.driving || this.wait > 0 || (b?.trang && !this.up)) return out;
    if (!this.side) for (const h of this.hosts) if (h.person?.visible) out.push({ x: h.x, z: h.z, reach: 3, weight: 3, label: `Nói chuyện với ${h.q.who}`, act: () => { if (this.hot || this.w.viec.job || this.w.dua.active) { ui.toast('Làm xong việc đang dở đã nhé.'); return; } this.openSide(h.q); } });
    if (!b) return out;
    if (this.npc && (b.k === 'gap' || b.k === 'do' || b.k === 'chon')) out.push({ x: this.npc.x, z: this.npc.z, reach: 3, weight: 4, label: `Nói chuyện với ${b.who}`, act: () => {
      this.follow = true;
      if (this.fresh) this.card();
      if (b.k === 'gap') return ui.say(b.who, b.lines, () => this.next());
      if (b.k === 'chon') return ui.say(b.who, b.hoi, undefined, b.chon.map(([text, more]) => ({ text, act: () => { sound.good(); ui.say(b.who, more, () => this.next()); } })));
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
  /** Người chơi vừa làm xong một việc ngoài cốt truyện, coi có đúng bước đang chờ không. */
  onCommand(c: Command) { const b = this.now; if (!b || !this.follow) return; if (b.k === 'phim' && c.type === 'xong-canh' && c.id === b.canh && c.sao >= b.sao) this.next(); if (b.k === 'tro' && c.type === 'tro-choi' && c.id === b.id) { if (c.score >= b.diem) this.next(); else this.w.d.ui.toast(`Cần ${b.diem} điểm trở lên. Thử lại nhé!`, 4); } }
  onPhoto(id: string) { const b = this.now; if (b?.k === 'chup' && b.anh === id) { this.follow = true; this.next(); } }
  /** Đang hẹn đấu súng nước ở góc này. */
  henVit(goc: string) { const b = this.now; return b?.k === 'vit' && b.goc === goc; }
  onVit(goc: string) { if (this.henVit(goc)) this.next(); }
  onRace(id: string, place: number) { const b = this.now; if (b?.k !== 'dua' || b.race !== id) return; if (place <= b.hang) this.next(); else this.w.d.ui.toast(`Cần về hạng ${b.hang} trở lên. Đua lại nhé!`, 4); }

  /** Người mở chuyện chỉ hiện ra khi ở gần và chưa nghe chuyện của họ. */
  private greet(time: number) {
    const { player, world } = this.w.d, p = player.pos, heard = this.w.state.rong.phu;
    if (!this.hosts.length) this.hosts = CHUYEN_PHU.map((q) => ({ q, person: null, x: q.at[0], z: q.at[1] }));
    for (const h of this.hosts) {
      const d = Math.hypot(h.x - p.x, h.z - p.z), on = !this.side && d < 110 && !heard.includes(h.q.id);
      if (on && !h.person) { [h.x, h.z] = this.stand(h.q.at); h.person = new Person(VAI_PHU[h.q.who]); h.person.position.set(h.x, world.floor(h.x, h.z), h.z); this.group.add(h.person); }
      if (!h.person) continue;
      h.person.visible = on;
      if (on) { h.person.pose(0, 0); if (d > 3 && d < 30) h.person.wave(time); if (d < 30) h.person.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); }
    }
  }
  /** Đón khách, nghe khách kể chuyện, trả khách. */
  private carry(b: Buoc & { k: 'cho' }, dt: number, time: number) {
    const n = this.npc!, x = this.w.driving, p = this.w.d.player.pos, { ui, sound, world } = this.w.d;
    if (!this.going) {
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      n.person.pose(0, 0); if (d < 60) n.person.wave(time); n.person.rotation.y = Math.atan2(p.x - n.x, p.z - n.z);
      this.spot.visible = true; this.spot.position.copy(n.person.position); this.spot.scale.setScalar(1);
      if (x && d < 9 && Math.abs(x.body.v) < 2 && x.spec.way !== 'bay' && x.spec.way !== 'luon') {
        this.going = true; this.cab = x; this.age = 0; this.order = 0; sound.door();
        const s = x.spec.seat; n.person.rotation.set(0, 0, 0); n.person.visible = !!s;
        if (s) { x.root.add(n.person); n.person.position.set(-s[0], s[1], s[2] + (s[0] ? 0 : -0.6)); n.person.sit(0, 0.4); }
      }
      return;
    }
    const at = this.cab!.body, far = Math.hypot(at.x - b.den[0], at.z - b.den[1]);
    if (Math.hypot(at.x - p.x, at.z - p.z) > 160) return this.retry(`${b.who} chờ lâu quá...`);
    if (this.age > 5 + this.order * 10 && this.order < b.noi.length) { ui.toast(`${b.who}: ${b.noi[this.order++]}`, 7); sound.talk(); }
    if (b.giay && (this.left -= dt) <= 0) return this.retry('Trễ mất rồi...');
    this.spot.visible = far < 200; this.spot.position.set(b.den[0], Math.max(SEA, world.floor(b.den[0], b.den[1])), b.den[1]); this.spot.scale.setScalar(3);
    if (x === this.cab && far < 11 && Math.abs(at.v) < 3) { sound.door(); this.next(); }
  }
  /** Con vật thấy người lại gần thì chạy, chạy một hồi thì mệt. */
  private herd(b: Buoc & { k: 'bat' }, dt: number, time: number) {
    const { player, world, sound, ui } = this.w.d, p = player.pos, big = b.con === 'trau' || b.con === 'voi-con', top = { trau: 6.8, meo: 6.2, vit: 5, 'voi-con': 6.4, 'kl-con': 5.6 }[b.con];
    this.props.forEach((q, i) => {
      if (q.done) return;
      const r = q.run!, d = Math.hypot(q.x - p.x, q.z - p.z), home = b.at[i], out = Math.hypot(q.x - home[0], q.z - home[1]);
      const scared = d < (this.w.driving ? 16 : 8);
      r.left = Math.min(9, r.left + (scared ? -dt : dt * 0.4));
      const want = scared ? top * (r.left > 0 ? 1 : 0.45) : Math.sin(time * 0.5 + i * 2) > 0.3 ? 0.9 : 0;
      r.v += (want - r.v) * Math.min(1, 5 * dt);
      // Chạy xa quá thì vòng về phía nhà.
      let a = scared ? Math.atan2(q.x - p.x, q.z - p.z) : r.ry + Math.sin(time * 0.7 + i) * dt * 2;
      if (out > 24) { const back = Math.atan2(home[0] - q.x, home[1] - q.z), turn = Math.atan2(Math.sin(back - a), Math.cos(back - a)); a += scared ? Math.sign(turn) * Math.min(1.35, Math.abs(turn)) : turn; }
      r.ry += Math.atan2(Math.sin(a - r.ry), Math.cos(a - r.ry)) * Math.min(1, 7 * dt);
      const [x, z] = world.collision.resolve(q.x + Math.sin(r.ry) * r.v * dt, q.z + Math.cos(r.ry) * r.v * dt, big ? 0.7 : 0.3, q.mesh.position.y);
      if (isWater(x, z)) r.ry += 2.4; else { if (Math.hypot(x - q.x, z - q.z) < r.v * dt * 0.4) r.ry += 0.9; q.x = x; q.z = z; }
      q.mesh.position.set(q.x, world.floor(q.x, q.z) + Math.abs(Math.sin(time * 9 + i)) * r.v * 0.02, q.z); q.mesh.rotation.y = r.ry; q.mesh.rotation.z = Math.sin(time * 9 + i) * r.v * 0.012;
      if (!this.w.driving && d < (big ? 2.1 : 1.5)) {
        q.done = true; q.mesh.visible = false; if (b.con === 'meo') sound.good(); else sound.cluck();
        const left = this.props.filter((o) => !o.done).length;
        if (left) ui.toast(`Bắt được rồi! Còn ${left} con.`); else this.next();
      }
    });
  }

  update(dt: number, time: number) {
    this.greet(time); this.dressUp();
    const b = this.now, { player, ui, sound, world } = this.w.d, p = player.pos;
    this.wait -= dt; if (this.side) this.side.giay += dt;
    if (!b || !this.follow) { if (this.key) { this.clear(); this.key = ''; } return; }
    const key = this.side ? `${this.side.q.id}.${this.side.step}` : this.w.state.rong.story.join('.');
    if (key !== this.key && this.wait <= 0) { this.key = key; this.setup(b); }
    if (key !== this.key) return;
    this.age += dt;
    if (b.k === 'cho' && this.npc) return this.carry(b, dt, time);
    if (b.k === 'bat' && this.wait <= 0) return this.herd(b, dt, time);
    if (b.k === 'trang') { if (!this.w.vui.trang.busy && this.up === b.len) this.next(); return; }
    if (b.trang && !this.up) { this.spot.visible = false; if (this.npc) this.npc.person.visible = false; return; }
    if (this.npc) {
      const n = this.npc, d = Math.hypot(n.x - p.x, n.z - p.z);
      n.person.visible = d < 120;
      if (n.person.visible) { n.person.pose(0, 0); if (d > 3.5 && d < 40) n.person.wave(time); const t = Math.atan2(p.x - n.x, p.z - n.z) - n.person.rotation.y; if (d < 25) n.person.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, 6 * dt); }
      this.spot.visible = d < 90 && d > 4; this.spot.position.copy(n.person.position); this.spot.scale.set(0.5, 1, 0.5);
      return;
    }
    if (this.wait > 0) return;
    const x = this.w.driving;
    if (b.k === 'doi') { if (this.w.d.input.hit('KeyY') && !this.w.busy && !this.w.vui.playing && !player.chute) this.swap(b); return; }
    if (b.k === 'len') return this.sneak(b, dt, time);
    if (b.k === 'vit') return;
    if (b.k === 'trum') { const l = this.w.vui.luon; if (!l.on && !x) l.start(() => this.next(), () => this.retry('Ướt như chuột lột! Thử lại nào.')); return; }
    if (b.k === 'lam' || b.k === 'nhat') for (const q of this.props) {
      if (q.done) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (b.k === 'nhat') {
        q.mesh.rotation.y = time * 1.5;
        if (d < (x ? (x.spec.way === 'len-thang' ? 7 : 3.6) : 2) && Math.abs(q.mesh.position.y - p.y) < (b.trang ? 1.9 : x?.spec.way === 'len-thang' ? 5 : 3)) { q.done = true; q.mesh.visible = false; sound.coin(); if (this.props.every((o) => o.done)) { this.next(); return; } ui.toast('Nhặt được rồi!'); }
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
      if (!x && !player.chute && this.age > 4) { this.age = 0; if (!this.loan || !this.w.xe.parked.includes(this.loan)) { this.loan = null; const m = this.book!.buoc[0].muon!; this.loan = this.w.xe.add(m.xe, ...m.at); } }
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
  /** Người có chuyện muốn kể, chưa nghe thì hiện dấu hỏi trên bản đồ. */
  hostMarks(all: boolean) { const p = this.w.d.player.pos, heard = this.w.state.rong.phu; return this.side ? [] : CHUYEN_PHU.filter((q) => !heard.includes(q.id) && (all || Math.hypot(q.at[0] - p.x, q.at[1] - p.z) < 200)).map((q) => ({ x: q.at[0], z: q.at[1], kind: 'chuyen' as const, name: q.who })); }
  /** Trên mặt nước hay không, để chọn lối chỉ đường. */
  static wet(x: number, z: number) { return isWater(x, z); }
}
