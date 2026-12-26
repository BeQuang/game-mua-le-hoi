import { HE_SO } from '../data/ky-nang';
import { LuyenTap } from './LuyenTap';
import * as T from 'three';
import { BanDo, type Mark } from '../ban-do';
import type { FollowCamera } from '../core/FollowCamera';
import type { Input } from '../core/Input';
import type { Sound } from '../core/Sound';
import type { Spot } from '../data/map-thu-nghiem';
import { DIA_DANH } from '../data/dia-danh';
import { POIS, REGIONS, regionAt, SEA, type RegionId } from '../data/the-gioi';
import type { Player } from '../entities/Player';
import { NGAY_DU, NGAY_XU, VIEC_NGAY, viecNgay } from '../data/viec-ngay';
import { wayTo, type Line } from '../shared/chi-duong';
import { waterWay } from '../shared/duong-nuoc';
import { inVillage, isWater } from '../shared/dia-hinh';
import type { XeEvent } from '../shared/xe';
import type { Command, PlayerState } from '../shared/game';
import { BIRDS, DOC, RACES, REGION_PAY, heroOf, VIEC_XE, viecOfXe } from '../data/rong';
import { lookOf } from '../data/trang-phuc-mau';
import { boThanhLook } from '../data/tu-do';
import { NHA_DAT } from '../data/nha';
import { MOC, NOI_TIENG } from '../data/mang';
import { thuOf } from '../data/thu-cung';
import { oBanBe } from '../shared/ban-be';
import { CAO_HANG } from '../shared/hang';
import { CAO_MA, NHA_NM } from '../shared/nha-ma';
import { CAO_VU_TRU } from '../shared/mat-trang';
import { heroOpen, tuneOf } from '../shared/rong';
import { HEROES } from '../data/rong';
import { soloMesh } from '../world/DaiLuc';
import { ThoiTiet } from '../world/ThoiTiet';
import { wetRoads } from '../world/DuongLon';
import { BayDoc } from './BayDoc';
import { CanhVat } from './CanhVat';
import { ChupAnh } from './ChupAnh';
import { VAI } from '../data/cot-truyen';
import { CotTruyen } from './CotTruyen';
import { DienThoai } from './DienThoai';
import { DoVo } from './DoVo';
import { DuaXe } from './DuaXe';
import type { MoDau } from './MoDau';
import { KhuVui } from './KhuVui';
import { Gara } from './Gara';
import { LamViec } from './LamViec';
import { pick } from './chung';
import { XO } from '../data/nguoi-di';
import { TruyDuoi } from './TruyDuoi';
import { HuongDan } from './HuongDan';
import { XeHu } from './XeHu';
import type { UI } from '../ui';
import type { Thing } from '../village/Village';
import { NguoiDi, type Walker } from '../world/NguoiDi';
import type { World } from '../world/World';
import { XeCo, type Xe } from '../world/XeCo';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
export interface Deps { state: PlayerState; send: (c: Command) => boolean; world: World; player: Player; ui: UI; sound: Sound; view: FollowCamera; input: Input }
export interface Item { text: string; note?: string; tag?: string; off?: boolean; act: () => void }

const HOW: Record<string, string> = {
  chan: 'W phi · S lùi · A D rẽ · Space ghìm cương · F xuống ngựa',
  bo: 'W ga · S lùi · A D lái · Space phanh tay, trôi bánh · H còi · F xuống xe', nuoc: 'W tiến · S lùi · A D lái · F lên bờ', bay: 'W tăng ga · Space ngóc mũi lên · Shift chúi xuống · A D nghiêng cánh',
  'len-thang': 'Space bay lên · Shift hạ xuống · W S tiến lùi · A D xoay', luon: 'Chạy lấy đà bằng W cho tới mép núi · Shift chúi lấy tốc độ · Space ngóc lên · A D lượn',
};

/** Đời sống ngoài đảo làng: xe cộ, người đi đường, bản đồ, chỉ đường, đi lại nhanh. */
export class TheGioi {
  readonly group = new T.Group();
  readonly xe: XeCo;
  readonly nguoi: NguoiDi;
  readonly ban: BanDo;
  readonly viec: LamViec;
  readonly dua: DuaXe;
  readonly duoi: TruyDuoi;
  readonly gara: Gara;
  readonly hu: XeHu;
  readonly phim = new HuongDan(this);
  readonly truyen: CotTruyen;
  readonly phone: DienThoai;
  readonly anh: ChupAnh;
  readonly vui: KhuVui;
  readonly bayDoc: BayDoc;
  readonly canh: CanhVat;
  readonly vo: DoVo;
  readonly troi = new ThoiTiet();
  readonly state: PlayerState;
  private birds: T.Mesh[];
  private boxes: { mesh: T.Object3D; vy: number; left: number }[] = [];
  nitro = 1;
  private saveAt = 5;
  private opened: Set<string>;
  pin: Spot | null = null;
  /** Lối đi đang vẽ trên bản đồ; `aim` là nơi nhiệm vụ muốn người chơi tới. */
  route: { line: Line; length: number } | null = null;
  aim: Spot | null = null;
  private routeWait = 0;
  private region: RegionId | 'khoi' | '' = '';
  private regionWait = 0;
  private told = new Set<string>();
  private beam: T.Mesh;
  private bubbles: { who: Walker; text: string; left: number }[] = [];
  private horn = 0;

  constructor(readonly d: Deps) {
    this.state = d.state;
    this.xe = new XeCo(d.world);
    this.nguoi = new NguoiDi(d.world);
    this.ban = new BanDo(d.world.map);
    this.ban.onPin = (p) => { this.pin = p; this.routeWait = 0; d.sound.coin(); };
    this.xe.onHonk = (at) => { if (this.horn <= 0 && at.distanceTo(d.player.pos) < 60) { d.sound.horn(); this.horn = 0.8; } };
    this.xe.onBump = (at, force, kia) => { this.vaXe(at.x, at.y, at.z, force); if (this.xe.driving && force > 5) this.hu.tong(this.xe.driving, force * 0.7, at.x, at.z); void kia; d.sound.crash(force); this.duoi.add(force > 12 ? 0.45 : 0.2, 'Quệt xe người ta rồi!'); this.viec.onEvent({ kind: 'va', force }); this.vui.lieu.va(force); };
    this.xe.onRam = (() => { let last = 0; return () => { if (this.now - last > 2.5 || this.now < last) { last = this.now; this.duoi.add(0.6, 'Húc cả xe công an!'); } }; })();
    this.nguoi.onScare = (w, hit) => { this.speak(w, this.nguoi.scared()); this.duoi.add(hit ? 0.5 : 0.12, 'Chạy ẩu làm bà con hoảng!'); };
    this.nguoi.onBump = (w, luc) => { if (w.say <= 0) { w.say = 2; this.speak(w, luc > 6 ? this.nguoi.scared() : pick(XO)); } };
    this.beam = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 90, 20, 1, true).translate(0, 45, 0), new T.MeshBasicMaterial({ color: '#d75cff', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, fog: false }));
    this.beam.visible = false;
    this.viec = new LamViec(this); this.dua = new DuaXe(this); this.duoi = new TruyDuoi(this); this.gara = new Gara(this); this.hu = new XeHu(this); this.truyen = new CotTruyen(this); this.vui = new KhuVui(this); this.bayDoc = new BayDoc(this); this.canh = new CanhVat(this); this.vo = new DoVo(this); this.anh = new ChupAnh(this); this.phone = new DienThoai(this);
    this.troi.onThunder = (far) => d.sound.thunder(far);
    this.birds = BIRDS.map(([x, z, up]) => { const m = soloMesh('chim-lac'); m.position.set(x, Math.max(d.world.floor(x, z), SEA) + up, z); m.visible = false; return m; });
    this.opened = new Set(HEROES.filter((h) => heroOpen(this.state.rong, h.id)).map((h) => h.id));
    this.dress();
    this.group.add(this.xe.group, this.nguoi.group, this.beam, this.viec.group, this.dua.group, this.duoi.group, this.hu.group, this.truyen.group, this.vui.group, this.vui.outer, this.canh.group, this.vo.group, this.troi.group, ...this.birds);
    $('picker').querySelector('button')!.onclick = () => this.closePicker();
  }
  /** Xe va quẹt ở điểm này; `main.ts` gắn tia lửa và rung máy quay. */
  vaXe = (_x: number, _y: number, _z: number, _luc: number) => {};
  private vaCho = 0;
  /** Màn hình mở đầu và phim giới thiệu, do `main.ts` gắn vào. */
  moDau: MoDau | null = null;
  get busy() { return !!this.moDau?.on || this.phim.open || this.ban.open || !$('picker').hidden || this.phone.open || this.anh.on || (this.vui?.chung.typing ?? false) || !!this.d.view.sky; }
  get driving(): Xe | null { return this.xe.driving; }
  /** Đang đua, đang làm việc hay đang chơi dở thì không được dịch chuyển. */
  get busyNow() { return this.dua.active || !!this.viec.job || this.vui.busy || !!this.vui.lieu.thi || this.vui.vit.on || this.vui.co.on || this.duoi.stars > 0; }
  escape() { this.phim.toggle(false); if (this.ban.open) this.ban.toggle(false); this.closePicker(); this.vui.ao.close(); this.phone.close(); if (this.anh.on) this.anh.toggle(false); }

  /** Bảng chọn dùng chung: trạm xe buýt, gara, chọn nhân vật... */
  picker(title: string, note: string, items: Item[]) {
    const e = $('picker');
    e.hidden = false; e.classList.remove('mang');
    e.querySelector('h2')!.textContent = title;
    e.querySelector('p')!.textContent = note;
    e.querySelector('ul')!.replaceChildren(...items.map((i) => {
      const li = document.createElement('li'), div = document.createElement('div'), b = document.createElement('button');
      div.textContent = i.text;
      if (i.note) { const s = document.createElement('small'); s.textContent = i.note; div.append(s); }
      b.textContent = i.tag ?? 'Chọn'; b.disabled = !!i.off;
      b.onclick = () => { i.act(); };
      li.append(div, b);
      return li;
    }));
    e.scrollTop = 0;
  }
  closePicker() { if (!$('picker').hidden) { $('picker').hidden = true; $('c').focus(); } }

  // ----- Lên xuống xe -----
  /** Phím F. Trả về true nếu đã xử lý. */
  toggle(): boolean {
    const { player, ui } = this.d;
    if (this.vui.busy || player.chute || player.body.under) return true;
    if (this.xe.driving) {
      const b = this.xe.driving.body, way = this.xe.driving.spec.way;
      if (this.xe.driving.chim >= 0) { this.hu.thoat(); return true; }
      if (this.dua.active) { ui.toast('Đang đua mà! Bấm J nếu muốn bỏ cuộc.'); return true; }
      if (!b.grounded && way !== 'bo' && way !== 'nuoc') { this.bail(); return true; }
      if (Math.abs(b.v) > 12) { ui.toast('Chạy chậm lại rồi hãy xuống nhé.'); return true; }
      this.leave();
      return true;
    }
    const x = this.xe.nearest(player.pos);
    if (!x) return false;
    this.enter(x);
    return true;
  }
  enter(x: Xe) {
    const { player, sound, ui } = this.d;
    player.riding = false;
    const owned = this.xe.take(x);
    player.mount = x;
    // Đang bị tìm mà không ai thấy thì lấy xe khác là cách trốn, không tính thêm tội.
    if (owned && (!this.duoi.stars || this.duoi.thay)) this.duoi.add(0.75, 'Mượn xe mà chưa hỏi chủ!');
    sound.door();
    const way = x.spec.way, job = viecOfXe(x.id);
    const how = x.spec.chan ? 'chan' : way; if (!this.told.has(how)) { this.told.add(how); ui.toast(`${x.spec.name}: ${HOW[x.spec.chan ? 'chan' : way]}${job ? ` · J ${VIEC_XE[job].name.toLowerCase()}` : ''}`, 7); } else ui.toast(job ? `${x.spec.name} · bấm J để ${VIEC_XE[job].name.toLowerCase()}` : x.spec.name, 2.5);
    this.duoi.doiDang('xe');
  }
  leave(at?: Spot) {
    const x = this.xe.driving, { player, world, sound } = this.d;
    if (!x) return;
    const b = x.body, s = x.spec;
    if (x.chim < 0) this.hu.ghi(x);
    this.xe.leave();
    player.mount = null;
    let best = at ?? { x: b.x, z: b.z };
    if (!at) {
      // Tìm chỗ trống quanh xe để bước xuống; đi thuyền thì ưu tiên trên bờ.
      let score = 1e9;
      for (const r of [s.half + 0.9, s.half + 2.2, s.half + 4, 7]) for (let k = 0; k < 12; k++) {
        const a = b.heading + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.52, x0 = b.x + Math.sin(a) * r, z0 = b.z + Math.cos(a) * r, [px, pz] = world.collision.resolve(x0, z0, 0.42, b.y + 0.3), y = world.floor(px, pz, b.y + 1.6);
        const cost = r + k * 0.05 + Math.hypot(px - x0, pz - z0) * 4 + (y < SEA ? 30 : 0) + Math.max(0, Math.abs(y - b.y) - 1) * 6;
        if (cost < score) { score = cost; best = { x: px, z: pz }; }
      }
    }
    Object.assign(player.body, { x: best.x, z: best.z, y: Math.max(world.floor(best.x, best.z, b.y + 1.6), SEA - 1), vy: 0, speed: 0 });
    sound.door();
  }
  /** Nhảy khỏi máy bay, bung dù. Máy bay tự về chỗ đậu. */
  private bail() {
    const x = this.xe.driving!, { player } = this.d, b = x.body, y = b.y, up = y - Math.max(SEA, this.d.world.height(b.x, b.z));
    if (up < 9) return this.d.ui.toast('Thấp quá, hạ cánh luôn đi!');
    this.xe.leave(); player.mount = null;
    Object.assign(player.body, { x: b.x, z: b.z, y: y - 1.5, vy: -2, speed: 0, grounded: false });
    player.chute = true;
    this.viec.quit();
    this.xe.recall(x);
    this.d.sound.pour();
    this.d.ui.toast('Bung dù! WASD để lái, giữ Shift để xuống nhanh.', 4);
  }
  /** Mặc đồ và nhận tài riêng của nhân vật đang chọn. */
  /** Bộ đồ của chính người chơi: đồ tự phối, không có thì bộ mua ở sạp chị Ban. */
  readonly lookFrom = boThanhLook;
  get look() { const b = this.state.rong.tu.mac; return b ? boThanhLook(b) : lookOf(this.state.outfit); }
  dress() { const h = heroOf(this.state.rong.hero); this.d.player.wear(this.truyen?.role ? VAI[this.truyen.role] : h.look ?? this.look); this.nangLen(); if (this.duoi) { const ao = JSON.stringify([this.truyen?.role ?? h.look ?? this.look, this.state.rong.tu.mac, this.state.outfit]); if (ao !== this.duoi.ao) { this.duoi.ao = ao; this.duoi.doiDang('ao'); } } }
  /** Tính lại sức chạy, nhảy, bơi từ nhân vật, thú cưng và bậc kỹ năng. */
  nangLen() { const h = heroOf(this.state.rong.hero), { player } = this.d; const pet = thuOf(this.state.rong.theo); player.gift = { run: (h.run ?? 1) * (pet?.run ?? 1) * this.luyen.he('chay', HE_SO.chay) * (this.vui?.than.duoc ? 1.45 : 1), jump: (h.jump ?? 1) * this.luyen.he('chay', HE_SO.chay), swim: (h.swim ?? 1) * (pet?.swim ?? 1) * this.luyen.he('nuoc', HE_SO.boi) }; }
  send = (c: Command) => {
    const was = this.state.rong.ngay.xong.length, ok = this.d.send(c), q = this.state.rong.ngay;
    if (q.xong.length > was) this.good = { left: 4.5, text: q.xong.length === 3 ? `Xong cả ba việc hôm nay! +${NGAY_XU + NGAY_DU} xu` : `Xong việc hôm nay: ${VIEC_NGAY[q.xong.at(-1)!].name(viecNgay(q.d).find((v) => v.k === q.xong.at(-1))?.n ?? 1).toLowerCase()}. +${NGAY_XU} xu (${q.xong.length}/3)` };
    if (ok) { this.truyen.onCommand(c); this.vui?.than.onCommand(c); }
    if (ok) this.luyen.lam(c);
    return ok;
  };
  /** Lời báo xong việc trong ngày, hiện sau bảng thưởng một chút. */
  private good: { left: number; text: string } | null = null;
  /** Bảng báo xong việc giữa màn hình. */
  reward = (title: string, coins: number, note: string) => { this.d.ui.toast(`${title} +${coins} xu. ${note}`, 4); };
  /** Hiện bóng nói trên đầu người chơi, hoặc trên đầu `at` nếu là người khác. */
  shout(text: string, at?: T.Vector3) { this.said = { text, left: 3.2, at }; }
  private said: { text: string; left: number; at?: T.Vector3 } | null = null;
  drop(x: number, y: number, z: number) { const mesh = soloMesh('thung-hang'); mesh.position.set(x, y, z); this.group.add(mesh); this.boxes.push({ mesh, vy: 0, left: 12 }); }
  pinTo(p: Spot | null) { this.pin = p; this.routeWait = 0; }
  /** Phím J: nhận hoặc bỏ việc theo xe, bỏ cuộc đua. */
  jobKey() {
    if (this.dua.active) return this.dua.quit('Bỏ cuộc đua rồi. Lần sau phục thù!');
    if (this.viec.job) return this.viec.quit('Bỏ chuyến này. Bấm J để nhận chuyến khác.');
    if (this.d.player.pos.y > CAO_HANG) return this.d.ui.toast('Trong hang chỉ có dơi, mà dơi thì tự bay được.');
    if (oBanBe(this.d.player.pos.y)) return this.d.ui.toast('Ở Phố Bạn Bè chỉ có đi dạo thôi, khỏi làm việc.');
    if (this.d.player.pos.y > CAO_VU_TRU) return this.d.ui.toast('Trên Mặt Trăng chưa ai thuê chở gì đâu.');
    if (!this.xe.driving) return this.d.ui.toast('Lên một chiếc xe, thuyền hay máy bay rồi bấm J để nhận việc.');
    if (!this.viec.start(this.xe.driving) && !viecOfXe(this.xe.driving.id)) this.d.ui.toast('Chiếc này chưa có việc gì để làm.');
  }

  /** Đưa người chơi tới một chỗ khác (xe buýt, về bệnh viện...). */
  warp(x: number, z: number, heading = 0, from?: number) {
    const { player, world, view } = this.d;
    if (this.xe.driving) { this.xe.leave(); player.mount = null; }
    [x, z] = world.collision.resolve(x, z, 0.45, world.floor(x, z, from));
    Object.assign(player.body, { x, z, y: world.floor(x, z, from), vy: 0, speed: 0, heading });
    if (player.body.y < SEA - 1.05) Object.assign(player.body, { y: SEA - 1.05, under: false });
    player.pos.copy(player.body);
    view.yaw = heading + Math.PI;
  }

  private bus() {
    const { player } = this.d, here = POIS.filter((p) => p.bus).sort((a, b) => Math.hypot(a.bus![0] - player.pos.x, a.bus![1] - player.pos.z) - Math.hypot(b.bus![0] - player.pos.x, b.bus![1] - player.pos.z))[0];
    this.picker('Trạm xe buýt', `Bạn đang ở ${here.name}. Xe buýt chở miễn phí, chọn nơi muốn tới.`, POIS.filter((p) => p.bus && p !== here).map((p) => ({
      text: p.name, note: `${regionAt(p.x, p.z)?.name ?? ''} · cách ${Math.round(Math.hypot(p.x - player.pos.x, p.z - player.pos.z))} m`, tag: 'Đi', act: () => { this.closePicker(); this.fade(`Tới ${p.name}`, () => this.warp(p.bus![0], p.bus![1] + 2.2)); },
    })));
  }
  fade = (_text: string, half: () => unknown) => { half(); };

  speak(who: Walker, text: string) { this.bubbles = this.bubbles.filter((b) => b.who !== who).slice(-2); this.bubbles.push({ who, text, left: 2.6 }); }

  things(): Thing[] {
    if (this.vui.busy || this.vui.tia.bay) return [];
    const races = [...this.dua.things(), ...this.truyen.things(), ...this.vui.things(), ...this.hu.things()], p0 = this.d.player.pos;
    if (Math.hypot(p0.x - 380, p0.z - 27) < 8) races.push({ x: 380, z: 27, reach: 8, weight: 3, label: 'Vào Gara Tám Tốc Độ', act: () => this.gara.open() });
    if (this.xe.driving) return Math.abs(this.xe.driving.body.v) < 6 ? races : [];
    const p = this.d.player.pos, list: Thing[] = races;
    for (const q of POIS) if (q.bus && Math.hypot(q.bus[0] - p.x, q.bus[1] - p.z) < 5) list.push({ x: q.bus[0], z: q.bus[1], reach: 3.6, label: 'Đón xe buýt', act: () => { if (this.duoi.thay) this.d.ui.toast('Bác tài không dám chở người đang bị công an đuổi.'); else this.bus(); } });
    for (const w of this.nguoi.list) if (Math.hypot(w.x - p.x, w.z - p.z) < 2.4) list.push({ x: w.x, z: w.z, reach: 2.4, chat: true, label: 'Bắt chuyện', act: () => { this.speak(w, this.state.rong.mang.fan >= 500 && Math.random() < 0.35 ? pick(NOI_TIENG) : this.nguoi.line(w)); this.d.sound.talk(); } });
    return list;
  }
  hint(): string | null {
    if (this.xe.driving || this.vui.busy) return null;
    const x = this.xe.nearest(this.d.player.pos);
    return x ? `F · Lên ${x.spec.name.toLowerCase()}` : null;
  }

  private onEvent(e: XeEvent, x: Xe) {
    const { sound, ui, player } = this.d;
    if (!e) return;
    this.viec.onEvent(e);
    if (e.kind !== 'roi') this.vui.lieu.va(e.kind === 'va' ? e.force : 99);
    if (e.kind === 'va') {
      this.luyen.tong();
      // Cạ dọc tường thì va liên tục từng khung hình: gom lại, chỉ kêu và toé lửa cách quãng.
      if (this.now < this.vaCho) return;
      this.vaCho = this.now + 0.16; sound.crash(e.force); x.lac = Math.max(x.lac, Math.min(1, e.force / 16));
      const b = x.body, d = Math.sign(b.v || 1) * -x.spec.long, c = x.cho, px = c?.x ?? b.x + Math.sin(b.heading) * -d, pz = c?.z ?? b.z + Math.cos(b.heading) * -d; this.vaXe(px, b.y + 0.6, pz, e.force); this.hu.tong(x, e.force, px, pz); return;
    }
    if (e.kind === 'roi' && x.spec.way !== 'bay' && x.spec.way !== 'luon') { sound.crash(e.force * 0.7); this.hu.roi(x, e.force); return; }
    if (e.kind === 'chim' && x.spec.way === 'bo') {
      this.bayDoc.cancel();
      if (x.spec.chan || x.id === 'voi') { this.leave({ x: x.body.x, z: x.body.z }); player.body.y = Math.max(player.body.y, SEA - 1.05); this.xe.recall(x); sound.pour(); ui.toast('Rớt xuống nước! Bạn mình bơi giỏi lắm, tự lội về chuồng rồi. Bơi vào bờ thôi!', 4); return; }
      if (this.hu.rot(x)) return;
      const r = this.xe.roadside(x.body.x, x.body.z);
      sound.pour();
      ui.toast('Xe xuống nước rồi! Bà con kéo giúp lên bờ cho kịp việc.');
      Object.assign(x.body, { x: r.x, z: r.z, y: this.d.world.floor(r.x, r.z), heading: r.heading, v: 0, slip: 0, vy: 0, pitch: 0, roll: 0, grounded: true });
      return;
    }
    // Máy bay, diều rơi: người chơi bước ra, máy bay về chỗ cũ.
    const at = { x: x.body.x, z: x.body.z };
    if (e.kind === 'roi' && e.force < 13 && x.spec.way === 'luon') return;
    sound.crash(18);
    this.viec.quit();
    this.dua.quit('Rơi mất rồi! Thử lại cuộc đua nhé.');
    this.leave(at);
    player.body.y = Math.max(player.body.y, this.d.world.floor(at.x, at.z));
    this.xe.recall(x);
    ui.toast(e.kind === 'chim' ? 'Rơi xuống biển rồi! Bơi vào bờ thôi, máy bay được kéo về chỗ cũ.' : 'Hạ cánh hơi mạnh! May là không sao. Máy bay được kéo về chỗ cũ.', 4);
  }

  marks(): Mark[] {
    const p = this.d.player.pos;
    return [...RACES.map((r) => ({ x: r.at[0], z: r.at[1], kind: 'dua' as const, name: r.name })).filter((r) => this.ban.open || Math.hypot(r.x - p.x, r.z - p.z) < 170), ...(this.ban.open ? DOC.map(([x, z], i) => ({ x, z, kind: 'doc' as const, name: this.state.rong.jumps.includes(i) ? 'Dốc bay (xong)' : 'Dốc bay' })) : []), ...NHA_DAT.filter((n) => this.ban.open || Math.hypot(n.x - p.x, n.z - p.z) < 130).map((n) => ({ x: n.x, z: n.z, kind: this.state.rong.nha.includes(n.id) ? 'nha' as const : 'ban' as const, name: n.name })), ...this.duoi.marks(), ...this.hu.marks(this.ban.open), ...this.vui.su.marks(), ...this.vui.vit.marks(this.ban.open), ...this.vui.lut.marks(), ...this.vui.chung.marks(), ...this.truyen.marks(), ...this.truyen.hostMarks(this.ban.open), ...this.xe.parked.filter((x) => x !== this.xe.driving && !x.guard && !x.driver && x.chim < 0 && Math.hypot(x.body.x - p.x, x.body.z - p.z) < 130).map((x) => ({ x: x.body.x, z: x.body.z, kind: 'xe' as const }))];
  }

  /** Thời tiết: gọi riêng vì cần biết trời sáng hay tối. */
  weather(dt: number, night: number) {
    const { player, view, world, sound } = this.d, inside = !!world.room(player.pos) || player.pos.y > CAO_VU_TRU, t = this.troi, story = this.truyen.weather;
    if (story && t.now !== story) t.set(story, 5);
    t.update(dt, view.camera.position, player.pos, inside, night);
    const wet = t.level.mua;
    if (Math.abs(wet - this.wet) > 0.01) { this.wet = wet; wetRoads(Math.min(1, wet * 1.3)); }
    this.nguoi.rain = wet; this.night = night;
    this.canh.update(dt, this.now, night);
    sound.rainfall(wet * (inside ? 0.35 : 1));
  }
  private wet = 0;
  /** Đang mưa to cỡ nào, 0 là tạnh. */
  get mua() { return this.wet; }
  /** Xong cốt truyện: bắn pháo hoa ăn mừng. */
  celebrate = () => {};

  now = 0;
  private night = 0;
  get dark() { return this.night > 0.5; }
  update(dt: number, time: number, locked: boolean, camera: T.Camera) {
    this.now = time;
    const { player, input, view, sound, world, ui } = this.d, pos = player.pos;
    this.horn -= dt;
    if (this.said && (this.said.left -= dt) <= 0) this.said = null;
    this.viec.update(dt, time); this.phone.chupBai();
    this.dua.update(dt, time);
    if (!this.phim.open) this.duoi.update(dt, time);
    this.hu.update(dt, time);
    this.truyen.update(dt, time);
    if (this.state.village.days !== this.state.rong.ngay.d) this.send({ type: 'sang-ngay', d: this.state.village.days });
    const m = this.state.rong.mang, moc = MOC[m.moc];
    if (!this.good && moc && m.fan >= moc[0] && this.send({ type: 'tai-tro' })) this.good = { left: 5, text: `${moc[0].toLocaleString('vi-VN')} người theo dõi trên Buôn Làng! ${moc[2]} tài trợ ${moc[1]} xu` };
    if (this.good && (this.good.left -= dt) <= 0) { this.d.ui.toast(this.good.text, 4); this.d.sound.win(); this.good = null; }
    this.vui.update(dt, time, this.night);
    this.bayDoc.update(dt);
    this.luyen.update(dt);
    this.vo.update(dt);
    this.anh.update(dt);
    this.collect(dt, time);
    this.aim = this.dua.aim ?? this.viec.aim ?? this.vui.lut.aim ?? this.vui.su.aim ?? this.vui.tia.aim() ?? this.vui.loa.aim() ?? (this.truyen.follow && !this.truyen.fresh ? this.truyen.aim : null);
    if (!locked && this.xe.driving && input.hit('KeyQ')) ui.toast(`Đài: ${sound.tune()}`, 2);
    if (!this.xe.driving && sound.station) sound.tune(-sound.station);
    const x = this.xe.driving;
    this.xe.crowd = this.dua.active ? 6 : this.busyRoad;
    if (x && x.chim < 0) {
      const gas = locked ? 0 : -input.moveZ, up = !locked && input.down('Space'), down = !locked && input.down('ShiftLeft', 'ShiftRight');
      const e = x.step({ gas, steer: locked ? 0 : input.moveX, up, down, boost: this.boost(x, down) }, dt);
      x.draw(dt, time, 1);
      x.solid(false);
      if (!locked && input.hit('KeyH') && x.spec.chan) { if (x.id === 'ba-sung') sound.gam(); else sound.neigh(); this.horn = 0.6; }
      if (!locked && input.hit('KeyH') && x.spec.hum) { if (x.id === 'xe-vit') sound.cluck(); else sound.horn(); this.horn = 0.6; }
      this.onEvent(e, x);
    }
    const q = this.xe.driving ?? this.vui.bong.xe, b = q?.body;
    view.drive = q && b ? { heading: b.heading, speed: b.v, back: q.spec.view, up: Math.max(1.5, q.spec.view * 0.2), tilt: q.spec.way === 'bay' || q.spec.way === 'luon' ? b.pitch : 0 } : null;
    sound.engine(q && q.ben > 0 && q.chim < 0 ? q.spec.hum : 0, b ? Math.abs(b.v) / q!.spec.top : 0);
    this.xe.update(dt, time, pos, camera.position, !this.xe.driving);
    this.nguoi.update(dt, time, pos, q, this.xe.traffic.map((d) => d.xe));
    const lit = [...this.xe.traffic.map((d) => d.xe), ...(q && q.spec.way === 'bo' ? [q] : [])];
    world.land.lights = lit.map((k) => ({ x: k.body.x, y: k.body.y, z: k.body.z, ry: k.body.heading }));
    this.steer(dt, time);
    this.titles(dt);
    this.duoi.hud();
    const hud = this.bayDoc.text ?? this.vui.hud() ?? this.dua.hud() ?? this.viec.hud() ?? (this.truyen.fresh ? null : this.truyen.hud());
    $('trip').hidden = !hud;
    if (hud && $('trip').textContent !== hud) $('trip').textContent = hud;
    $('nitro').hidden = !q || q.spec.way !== 'bo' || !(this.state.rong.nitro.includes(q.id) || this.dua.active);
    $('nitro').style.setProperty('--n', String(this.nitro)); $('nitro').textContent = q?.spec.chan ? 'Sức ngựa' : 'Ni-tơ';
    $('speed').classList.toggle('fast', this.fast);
    $('speed').hidden = !q;
    if (b) { const kmh = String(Math.round(Math.abs(b.v) * 3.6)), up = Math.round(b.y - Math.max(SEA, world.height(b.x, b.z))); if ($('speed').firstElementChild!.textContent !== kmh) $('speed').firstElementChild!.textContent = kmh; $('speed').lastElementChild!.textContent = `km/h${up > 3 ? ` · cao ${up} m` : ''}`; }
    this.bubbles = this.bubbles.filter((k) => (k.left -= dt) > 0 && this.nguoi.list.includes(k.who));
  }
  /** Hệ số tăng tốc, đợt sau thêm ni-tơ và nâng cấp xe. */
  private boost(x: Xe, down: boolean) {
    const h = heroOf(this.state.rong.hero), way = x.spec.way, r = this.state.rong, can = way === 'bo' && (r.nitro.includes(x.id) || this.dua.active), go = can && down && this.nitro > 0.02;
    this.nitro = Math.max(0, Math.min(1, this.nitro + (go ? -0.4 : 0.09) / 60));
    this.fast = go;
    return ((way === 'bo' ? h.bo : way === 'nuoc' ? h.nuoc : h.troi) ?? 1) * tuneOf(r, x.id) * (go ? 1.4 : 1) * this.luyen.xe(x) * Math.max(0.05, x.suc);
  }
  private fast = false;
  readonly luyen = new LuyenTap(this);
  /** Số xe ngoài đường lúc bình thường. */
  busyRoad = 20;

  /** Chim Lạc, thùng quà đang rơi, nhớ chỗ đứng, báo nhân vật mới mở. */
  private collect(dt: number, time: number) {
    const p = this.d.player.pos, got = this.state.rong.birds, reach = this.xe.driving ? 3.6 : 1.9;
    this.birds.forEach((m, i) => {
      const q = m.position, d = Math.hypot(q.x - p.x, q.z - p.z);
      m.visible = d < 170 && !got.includes(i);
      if (!m.visible) return;
      m.rotation.y = time * 1.6 + i; m.scale.setScalar(0.62 + Math.sin(time * 3 + i) * 0.04);
      if (d < reach && Math.abs(q.y - p.y - 1) < 3 && this.send({ type: 'nhat-chim', i })) { m.visible = false; this.d.sound.win(); this.d.ui.toast(`Chim Lạc vàng! Đã tìm được ${got.length}/${BIRDS.length}.`, 3); }
    });
    for (const b of this.boxes) { b.vy = Math.max(-7, b.vy - 9 * dt); const f = Math.max(SEA, this.d.world.floor(b.mesh.position.x, b.mesh.position.z)); b.mesh.position.y = Math.max(f, b.mesh.position.y + b.vy * dt); b.left -= dt; if (b.left <= 0) b.mesh.removeFromParent(); }
    this.boxes = this.boxes.filter((b) => b.left > 0);
    if ((this.saveAt -= dt) > 0) return;
    this.saveAt = 6;
    if (!this.dua.active && !oBanBe(p.y) && this.d.player.body.grounded && !this.d.player.body.swim) this.state.rong.at = inVillage(p.x, p.z) || isWater(p.x, p.z) ? null : [Math.round(p.x), Math.round(p.z)];
    for (const h of HEROES) if (!this.opened.has(h.id) && heroOpen(this.state.rong, h.id)) { this.opened.add(h.id); this.d.sound.win(); this.d.ui.toast(`Mở được nhân vật mới: ${h.name}! Bấm P để đổi.`, 5); }
  }
  /** Bóng nói của người đi đường, vẽ chung ô với dân làng. */
  bubble(): { text: string; at: T.Vector3 } | null { if (this.said) return { text: this.said.text, at: V.copy(this.said.at ?? this.d.player.pos).add(LEN) }; const b = this.bubbles.at(-1); return b ? { text: b.text, at: V.set(b.who.x, b.who.y + 2.15, b.who.z) } : null; }

  private steer(dt: number, time: number) {
    const p = this.d.player.pos, to = this.pin ?? this.aim;
    if (this.pin && Math.hypot(this.pin.x - p.x, this.pin.z - p.z) < 9) { this.pin = null; this.route = null; this.d.sound.good(); this.d.ui.toast('Tới nơi rồi!'); }
    const way = this.xe.driving?.spec.way;
    if ((this.routeWait -= dt) <= 0) { this.routeWait = 0.8; this.route = to && Math.hypot(to.x - p.x, to.z - p.z) > 25 && !(inVillage(p.x, p.z) && inVillage(to.x, to.z)) ? way === 'nuoc' && isWater(to.x, to.z) ? waterWay(p.x, p.z, to.x, to.z) : way && way !== 'bo' && way !== 'nuoc' ? { line: [[p.x, p.z], [to.x, to.z]], length: Math.hypot(to.x - p.x, to.z - p.z) } : wayTo(p.x, p.z, to.x, to.z) : null; }
    this.beam.visible = !!to && Math.hypot(to.x - p.x, to.z - p.z) > 6;
    if (to) { const y = this.d.world.floor(to.x, to.z); this.beam.position.set(to.x, isWater(to.x, to.z) && y < SEA ? SEA : y, to.z); this.beam.scale.x = this.beam.scale.z = 1 + Math.sin(time * 3) * 0.12; }
  }
  private titles(dt: number) {
    if ((this.regionWait -= dt) > 0) return;
    this.regionWait = 0.5;
    const p = this.d.player.pos, r = p.y > CAO_MA ? regionAt(NHA_NM.x, NHA_NM.z) : p.y > CAO_HANG ? REGIONS.find((q) => q.id === 'hang') : p.y > CAO_VU_TRU ? REGIONS.find((q) => q.id === 'mat-trang') : oBanBe(p.y) ? undefined : regionAt(p.x, p.z), id = r?.id ?? 'khoi';
    if (id === this.region) return;
    const first = this.region === '';
    this.region = id;
    if (first || !r) return;
    const e = $('region');
    e.hidden = true;
    void e.offsetWidth;
    e.firstElementChild!.textContent = r.name; const that = DIA_DANH[r.id]; e.lastElementChild!.textContent = that ? `${that.tinh} · ${r.note}` : r.note;
    e.hidden = false;
    if (this.send({ type: 'toi-vung', id })) { this.d.sound.win(); this.d.ui.toast(`Khám phá vùng mới: ${r.name}! +${REGION_PAY} xu (${this.state.rong.seen.length}/${REGIONS.length})${that ? `. Làng nghề: ${that.nghe}. Trò và hội: ${that.tro}.` : ''}`, 6); }
    this.onRegion(id as RegionId);
  }
  onRegion = (_: RegionId) => {};
}
const V = new T.Vector3(), LEN = new T.Vector3(0, 2.6, 0);
