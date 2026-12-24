import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Sound } from '../core/Sound';
import { BIKE_SPEED, DELIVERIES, KEEPERS, NET, RESIDENTS, type KeeperId, type ShopId } from '../data/lang';
import type { Spot } from '../data/map-thu-nghiem';
import { Animal, Birds, Boats, Football, Motorbike } from '../entities/dong-vat';
import { Person } from '../entities/Person';
import type { Player } from '../entities/Player';
import { Resident } from '../entities/Resident';
import type { Command, PlayerState } from '../shared/game';
import { newDay } from '../shared/game';
import { fishFor, fishValue, isNight, netPrize, powers, tickVillage, wakeHour } from '../shared/lang';
import { toWorld } from '../shared/layout';
import type { UI } from '../ui';
import { VillageUI } from '../ui-lang';
import { points } from '../world/Effects';
import { bike } from '../world/nha';
import { PhoLang } from '../world/PhoLang';
import type { World } from '../world/World';

export interface Thing extends Spot { label: string; reach: number; act: () => void; /** Chỉ là tán chuyện, nhường cho việc khác ở gần. */ chat?: boolean }
interface Deps { world: World; state: PlayerState; send: (c: Command) => boolean; refresh: () => void; player: Player; ui: UI; sound: Sound; camera: T.Camera }

/** Đời sống phố làng: dân cư, con vật, xe cộ, mua bán và các việc vặt. */
export class Village {
  readonly group = new T.Group();
  readonly ui: VillageUI;
  readonly residents: Resident[];
  readonly football: Football;
  private town: PhoLang;
  private keepers: { id: KeeperId; name: string; person: Person; x: number; z: number; ry: number }[];
  private animals: Animal[];
  private bikes: Motorbike[];
  private birds = new Birds();
  private boats: Boats;
  private steam = points(24, 0.7, T.NormalBlending);
  private kettles: T.Vector3[];
  private held = { bike: new T.Group(), rod: new T.Group(), lantern: new T.Group(), bowl: new T.Group() };
  private glow = new T.PointLight('#ff9a4a', 0, 11, 1.4);
  private lanternSkin = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ff5a1f', emissiveIntensity: 0.1 });
  private bobber: T.Mesh;
  /** Đang câu: còn bao lâu cá cắn, và bao lâu nữa thì sổng. */
  private fishing: { wait: number; bite: number } | null = null;
  private talks: { who: Resident; text: string; left: number }[] = [];
  private nextTalk = 2;
  private honkWait = 0;
  private chirp = 4;

  constructor(private d: Deps) {
    const { world, state, player } = d, map = world.map, y = map.groundY;
    this.ui = new VillageUI(map, { book: () => { if (!d.ui.busy) this.ui.toggleBook(state); } });
    this.town = new PhoLang(map);
    this.residents = RESIDENTS.map((r) => new Resident(r, world, state.village.clock));
    this.keepers = KEEPERS.map((k) => {
      const place = map.places.find((p) => p.id === k.place), at = place ? toWorld(place, k.x, k.z) : k, ry = (place?.ry ?? 0) + k.turn, person = new Person(k.look);
      person.position.set(at.x, world.floor(at.x, at.z), at.z);
      person.rotation.y = ry;
      return { id: k.id, name: k.name, person, x: at.x, z: at.z, ry };
    });
    const pond = { x: map.pond.x, z: map.pond.z, r: 4.5 };
    this.animals = [
      new Animal('trau', '#5b524d', { x: 39, z: -9, r: 2.2 }, world), new Animal('trau', '#6b5f58', { x: 33.5, z: 7.5, r: 2 }, world),
      new Animal('cho', '#c98f4e', { x: -4, z: 33, r: 5 }, world), new Animal('cho', '#f4efe2', { x: -30, z: 27, r: 4 }, world),
      new Animal('meo', '#e59a4a', { x: 19, z: 38.2, r: 2.5 }, world), new Animal('meo', '#6d6a70', { x: -30.5, z: 9, r: 2 }, world),
      ...['#b5653a', '#e9dfc9', '#8a5a3a', '#d9a05a'].map((c, i) => new Animal('ga', c, { x: -32 + i * 0.6, z: 1.5 + i * 0.5, r: 2.6 }, world)),
      ...['#f7f4ea', '#c9b48a', '#f7f4ea', '#e8dcc0', '#b59a6a'].map((c) => new Animal('vit', c, pond, world)),
    ];
    this.bikes = [new Motorbike('#d92b3a', '#f1f1ec', -20, [-31, 29], 40, y + 0.07), new Motorbike('#2f7f79', '#ffb02e', 14, [-31, 29], 40, y + 0.07)];
    this.football = new Football(map.pitch, y + 0.03);
    this.football.onKick = () => d.sound.kick();
    this.football.onGoal = (mine) => {
      const near = Math.hypot(player.pos.x - 38.5, player.pos.z - 21.5) < 20;
      if (near) { d.sound.good(); d.ui.toast(mine ? 'VÀO! Bạn vừa ghi bàn!' : 'Vào! Lũ trẻ ghi bàn.'); }
      if (mine) this.run({ type: 'ghi-ban' });
    };
    this.boats = new Boats(map.seaY);
    const pho = map.places.find((p) => p.id === 'pho')!, pot = toWorld(pho, -3.4, -1.7);
    this.kettles = [new T.Vector3(pot.x, y + 1.75, pot.z), new T.Vector3(map.cart.x, y + 1.6, map.cart.z)];
    this.steam.material.opacity = 0.35;

    // Đồ người chơi mang theo.
    const h = this.held, b = new Builder(), lb = new Builder(), rb = new Builder(), wb = new Builder();
    bike(b, '#2f9ad6');
    h.bike.add(b.build());
    rb.box('#9aa552', 0.3, 1.5, 0.95, 0.03, 0.03, 2.3, { rx: -0.5 });
    h.rod.add(rb.build());
    lb.box('#8b5e38', 0, 0.25, -0.2, 0.03, 0.03, 0.8, { rx: -0.3 }).tube('#e0a526', 0, -0.02, 0.1, 0.09, 0.09, 0.04, 8).tube('#e8302a', 0, -0.14, 0.1, 0.1, 0.2, 0.14, 8).tube('#e8302a', 0, -0.29, 0.1, 0.2, 0.1, 0.16, 8);
    const lantern = lb.build();
    lantern.material = this.lanternSkin;
    h.lantern.add(lantern);
    h.lantern.position.set(0.5, 0.95, 0.5);
    this.glow.position.set(0.5, 1.6, 0.9);
    wb.tube('#f7f7f2', 0, 0, 0, 0.2, 0.11, 0.15, 10).tube('#d9a05a', 0, 0.075, 0, 0.17, 0.17, 0.02, 10).box('#a8713d', 0, -0.1, 0, 0.6, 0.04, 0.4);
    h.bowl.add(wb.build());
    h.bowl.position.set(0, 1.05, 0.48);
    player.root.add(h.bike, h.rod, h.lantern, h.bowl, this.glow);
    this.bobber = new Builder().ball('#e8302a', 0, 0, 0, 0.13).ball('#ffffff', 0, -0.08, 0, 0.11).build();
    this.bobber.visible = false;
    this.group.add(this.town.group, this.birds, this.boats, this.steam, this.bobber, this.football.group, ...this.residents, ...this.keepers.map((k) => k.person), ...this.animals, ...this.bikes);
  }

  private get v() { return this.d.state.village; }
  get busy() { return this.ui.busy; }
  /** Đang cần đứng giờ và không được ngủ: canh nồi bánh, đón giao thừa. */
  private get cooking() { return ['canh-lua', 'giao-thua'].includes(this.d.state.step); }

  /** Chạy lệnh, báo khi vừa được thêm dấu trong sổ tay. */
  private run(c: Command) {
    const had = this.v.stamps.length, ok = this.d.send(c);
    if (ok && this.v.stamps.length > had) setTimeout(() => { this.d.sound.win(); this.d.ui.toast(this.v.stamps.length === 9 ? 'Đủ 9 dấu trong sổ tay! Thưởng 30 xu.' : 'Có thêm một dấu trong sổ tay làng (bấm B)'); }, 1500);
    return ok;
  }

  private openShop(id: ShopId) {
    const { state, sound, ui } = this.d;
    this.ui.openMenu(id, state, (good) => {
      if (!this.run({ type: 'mua-mon', id: good })) return sound.bad();
      sound.good();
      if (good === 'xe-dap') ui.toast('Xe của bạn đây! Bấm F để lên xe.');
      if (good === 'can-cau') ui.toast('Có cần rồi, ra cuối bến gỗ phía nam nhé.');
      this.openShop(id);
    });
  }

  private playNet() {
    const { sound, ui } = this.d;
    if (!this.run({ type: 'vao-may' })) { sound.bad(); return ui.toast(`Cần ${NET.price} xu để ngồi máy (nhớ chừa tiền mua thịt).`); }
    this.ui.openArcade((score) => {
      this.run({ type: 'roi-may', score });
      const prize = netPrize(score);
      if (prize) sound.coin();
      ui.toast(prize ? `Được ${score} điểm, thưởng ${prize} xu` : `Được ${score} điểm. Thử lại nhé!`);
    });
  }

  private talkKeeper(id: KeeperId, name: string) {
    const { state, ui, sound } = this.d, v = this.v, bye = { text: 'Để lúc khác', act: () => {} };
    if (id === 'pho') {
      const job = v.job;
      return ui.say(name, [job ? `Tô này giao tới ${DELIVERIES.find((x) => x.id === job.to)!.name} nhé, kẻo nguội!` : 'Vào ăn tô phở cho ấm bụng! Rảnh thì giao giúp bác vài tô, có trả công đàng hoàng.'], undefined, [
        { text: 'Xem món', act: () => this.openShop('pho') },
        ...(job ? [] : [{ text: 'Nhận giao phở', act: () => {
          const to = DELIVERIES[(v.delivered + v.days * 2) % DELIVERIES.length];
          if (this.run({ type: 'nhan-giao', to: to.id })) { sound.good(); ui.toast(`Giao tới ${to.name} trong ${to.limit} giây. Giữ Shift để chạy!`); }
        } }]),
        bye,
      ]);
    }
    if (id === 'net') return ui.say(name, ['Máy mới, mạng căng! Trò Rắn săn mồi đang có thưởng, cứ 2 điểm đổi một xu.'], undefined, [{ text: `Chơi một lượt, ${NET.price} xu`, act: () => this.playNet() }, bye]);
    if (id === 'cho-ca') {
      const value = fishValue(v);
      if (!value) return ui.say(name, [v.items.includes('can-cau') ? 'Câu được con nào thì mang ra đây chị mua cho.' : 'Chị thu mua cá tươi. Em mua cần ở tạp hoá cô Sáu rồi ra bến mà câu.']);
      return ui.say(name, [`Giỏ cá này chị trả ${value} xu, chịu không?`], undefined, [{ text: `Bán hết, ${value} xu`, act: () => { if (this.run({ type: 'ban-ca' })) { sound.coin(); ui.toast(`+${value} xu`); } } }, bye]);
    }
    if (id === 'cho-hoa') return ui.say(name, [state.step === 'xong' ? 'Năm mới hoa nở đầy nhà em nhé!' : 'Hoa cúc, hoa hồng, chậu quất, gì cũng có. Tết nhà nào cũng phải có cành đào hay cành mai.']);
    this.openShop(id);
  }

  private sleep() {
    const { ui, sound } = this.d;
    if (this.cooking) return ui.toast('Nồi bánh đang trên bếp, chưa ngủ được đâu!');
    const wake = wakeHour(this.v.clock);
    this.ui.fade(wake === 6 ? 'Ngủ ngon...' : 'Chợp mắt một lát...', () => {
      this.run({ type: 'ngu' });
      for (const r of this.residents) r.settle(this.v.clock);
      sound.good();
      ui.toast(wake === 6 ? `Chào buổi sáng! Hôm nay là ngày ${this.v.days}.` : 'Dậy thôi, phố làng lên đèn rồi.');
    });
  }

  things(): Thing[] {
    const map = this.d.world.map, v = this.v, list: Thing[] = this.keepers.map((k) => ({ x: k.x, z: k.z, reach: 3.4, label: k.id === 'cho-ca' ? 'Hỏi bán cá' : k.id === 'net' || k.id === 'cho-hoa' ? `Nói chuyện với ${k.name}` : `Mua hàng của ${k.name}`, act: () => this.talkKeeper(k.id, k.name) }));
    for (const r of this.residents) if (!r.hiddenAtHome) list.push({ x: r.position.x, z: r.position.z, reach: 1.7, chat: true, label: `Hỏi chuyện ${r.data.name}`, act: () => this.d.ui.say(r.data.name, [r.line(isNight(v.clock))]) });
    const inside = (id: string, x: number, z: number) => toWorld(map.places.find((p) => p.id === id)!, x, z);
    for (const x of [-0.1, 1.45]) list.push({ ...inside('net', x, -1.9), reach: 1.5, label: `Ngồi máy, ${NET.price} xu`, act: () => this.playNet() });
    list.push({ ...inside('nha-minh', -2.6, -1.5), reach: 2, label: wakeHour(v.clock) === 6 ? 'Ngủ tới sáng' : 'Ngủ trưa tới chiều tối', act: () => this.sleep() });
    if (this.d.player.pos.z > 77 && this.d.player.pos.y > 0) list.push({ x: this.d.player.pos.x, z: this.d.player.pos.z, reach: 9, label: v.items.includes('can-cau') ? 'Thả câu' : 'Câu cá', act: () => this.cast() });
    const to = this.goal();
    if (to) list.push({ ...to, reach: 2.4, label: 'Giao phở', act: () => this.deliver() });
    return list;
  }

  /** Nơi phải giao phở. */
  goal(): Spot | null { const j = this.v.job; if (!j) return null; const { x, z } = DELIVERIES.find((q) => q.id === j.to)!; return { x, z }; }
  private deliver() {
    const to = DELIVERIES.find((q) => q.id === this.v.job!.to)!;
    if (!this.run({ type: 'giao-xong' })) return;
    this.d.sound.coin();
    this.d.ui.toast(`"${to.thanks}" +${to.pay} xu`);
  }

  // ----- Câu cá -----
  private cast() {
    const { ui, sound, player } = this.d;
    if (!this.v.items.includes('can-cau')) return ui.toast('Chưa có cần câu. Tạp hoá cô Sáu có bán đấy.');
    player.riding = false;
    this.fishing = { wait: 2 + Math.random() * 4, bite: 0 };
    // Quăng ra phía nước gần nhất.
    player.body.heading = Math.abs(player.pos.x) > 2.6 && player.pos.z < 80 ? Math.sign(player.pos.x) * (Math.PI / 2) : 0;
    // Lệch sang một bên để không bị nhân vật che mất phao.
    const side = player.body.heading + 0.32;
    this.bobber.position.set(player.pos.x + Math.sin(side) * 5, 0, player.pos.z + Math.cos(side) * 5);
    sound.pour();
  }
  /** Phím E khi đang câu. Trả về true nếu đã xử lý. */
  hook(): boolean {
    const f = this.fishing, { ui, sound } = this.d;
    if (!f) return false;
    this.fishing = null;
    if (f.bite <= 0) { sound.bad(); ui.toast('Giật sớm quá, chưa có cá!'); return true; }
    const roll = Math.random(), fish = fishFor(roll);
    if (this.run({ type: 'cau-duoc', roll })) { sound.pour(); sound.good(); ui.toast(`Được ${fish.name.toLowerCase()}! Bán được ${fish.price} xu ở chợ.`); }
    return true;
  }
  hint(): string | null { return this.fishing ? (this.fishing.bite > 0 ? 'E · Giật cần!' : 'Chờ cá cắn câu...') : null; }

  toggleBike() {
    const { player, ui, world } = this.d;
    if (!this.v.items.includes('xe-dap')) return ui.toast('Chưa có xe. Tiệm xe chú Ba ở phố làng có bán.');
    if (world.room(player.pos)) return ui.toast('Ra ngoài rồi hãy lên xe nhé.');
    player.riding = !player.riding;
  }

  update(dt: number, time: number, night: number, locked: boolean) {
    const { world, player, state, sound, ui } = this.d, v = this.v, pos = player.pos, room = world.room(pos)?.id, h = this.held;
    if (!locked) {
      const t = tickVillage(v, dt, this.cooking);
      if (t.late) { sound.bad(); ui.toast('Phở nguội mất rồi! Quay lại bác Tư nhận tô khác nhé.'); }
      if (t.newDay) { newDay(state); this.d.refresh(); }
    }
    if (room || pos.y < 0) player.riding = false;
    const p = powers(v);
    player.speed = p.speed * (player.riding ? BIKE_SPEED : 1);
    player.spring = p.spring;
    h.bike.visible = player.riding;
    h.rod.visible = !!this.fishing;
    h.bowl.visible = !!v.job;
    h.lantern.visible = v.items.includes('den-long') && night > 0.4 && !this.fishing && !v.job;
    this.lanternSkin.emissiveIntensity = night * 0.9;
    this.glow.intensity = h.lantern.visible ? night * 9 : 0;

    this.town.update(time, night, pos, room);
    for (const r of this.residents) r.update(dt, time, v.clock, pos);
    for (const k of this.keepers) {
      const d = Math.hypot(k.x - pos.x, k.z - pos.z), face = d < 6 ? Math.atan2(pos.x - k.x, pos.z - k.z) : k.ry, turn = face - k.person.rotation.y;
      k.person.visible = d < 80;
      k.person.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-6 * dt));
      if (d > 4 && d < 9) { k.person.pose(0, 0); k.person.wave(time); } else k.person.stoop(time * 0.6);
    }
    for (const a of this.animals) a.update(dt, time, pos);
    const people: Spot[] = [pos, ...this.residents.filter((r) => !r.hiddenAtHome).map((r) => r.position)];
    this.honkWait -= dt;
    for (const b of this.bikes) {
      b.update(dt, time, people);
      b.visible = Math.abs(b.position.x - pos.x) + Math.abs(b.position.z - pos.z) < 100;
      if (b.honk && this.honkWait <= 0 && b.position.distanceTo(pos) < 14) { sound.horn(); this.honkWait = 4; }
    }
    this.football.update(dt, time, { x: pos.x, y: pos.y, z: pos.z, heading: player.body.heading, speed: player.body.speed }, isNight(v.clock));
    this.birds.update(time, night);
    this.boats.update(time, world.map.seaY);
    this.puff(time);
    this.updateFishing(dt, time);
    this.updateBubbles(dt, pos, locked);
    this.chirp -= dt;
    if (night > 0.8 && this.chirp <= 0) { sound.cricket(); this.chirp = 1.6 + Math.random() * 3; }
  }

  private puff(time: number) {
    const s = this.steam.geometry.getAttribute('position');
    for (let i = 0; i < s.count; i++) { const k = this.kettles[i % this.kettles.length], t = (time * 0.4 + i / s.count) % 1; s.setXYZ(i, k.x + Math.sin(i * 2 + time) * 0.2 * (0.5 + t), k.y + t * 1.3, k.z + Math.cos(i * 3 + time) * 0.2 * (0.5 + t)); }
    s.needsUpdate = true;
  }

  private updateFishing(dt: number, time: number) {
    const f = this.fishing, { player, ui, sound, world } = this.d;
    this.bobber.visible = !!f;
    if (!f) return;
    if (player.body.speed > 0 || !player.body.grounded) { this.fishing = null; return; }
    if (f.wait > 0) { if ((f.wait -= dt) <= 0) { f.bite = 1.1; sound.pour(); } }
    else if ((f.bite -= dt) <= 0) { this.fishing = null; sound.bad(); ui.toast('Cá sổng mất rồi, thả câu lại nào!'); return; }
    this.bobber.position.y = world.map.seaY + 0.12 + Math.sin(time * 2) * 0.05 - (f.bite > 0 ? 0.22 + Math.sin(time * 30) * 0.08 : 0);
  }

  /** Thỉnh thoảng dân làng gần đó buông một câu. */
  private updateBubbles(dt: number, pos: T.Vector3, locked: boolean) {
    this.nextTalk -= dt;
    if (this.nextTalk <= 0) {
      this.nextTalk = 2.5 + Math.random() * 2.5;
      const near = this.residents.filter((r) => r.visible && r.position.distanceTo(pos) < 13 && !this.talks.some((t) => t.who === r));
      const who = near[Math.floor(Math.random() * near.length)];
      if (who && this.talks.length < 2) this.talks.push({ who, text: who.line(isNight(this.v.clock)), left: 3.6 });
    }
    this.talks = this.talks.filter((t) => (t.left -= dt) > 0 && t.who.visible);
    for (let i = 0; i < 2; i++) {
      const t = this.talks[i];
      if (!t || locked) { this.ui.bubble(i, null); continue; }
      const q = t.who.position.clone();
      q.y += 2.2 * t.who.scale.y;
      q.project(this.d.camera);
      if (q.z > 1 || Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.9) this.ui.bubble(i, null); else this.ui.bubble(i, t.text, T.MathUtils.clamp(((q.x + 1) / 2) * innerWidth, 130, innerWidth - 130), ((1 - q.y) / 2) * innerHeight);
    }
  }
}
