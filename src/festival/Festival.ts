import * as T from 'three';
import { Builder } from '../core/Builder';
import type { FollowCamera } from '../core/FollowCamera';
import type { Input } from '../core/Input';
import type { Sound } from '../core/Sound';
import { CARP, CARP_TALK, COOKING, GREAT, HOSTS, LION_TALK, PASS, RELEASE, SONGS, type Host, type Song } from '../data/hoi';
import type { Spot } from '../data/map-thu-nghiem';
import { OUTFIT_SAMPLES } from '../data/trang-phuc-mau';
import { Person } from '../entities/Person';
import type { Player } from '../entities/Player';
import type { Command, PlayerState } from '../shared/game';
import { LEAD, tickHoi, unlocked, type Drumming } from '../shared/hoi';
import type { UI } from '../ui';
import type { VillageUI } from '../ui-lang';
import { bang } from '../village/Quests';
import type { Thing } from '../village/Village';
import { points, type Effects } from '../world/Effects';
import type { World } from '../world/World';
import { CarpPond, net } from './CarpPond';
import { DrumStage } from './DrumStage';
import { Lion } from './Lion';

interface Deps { world: World; state: PlayerState; send: (c: Command) => boolean; player: Player; ui: UI; panel: VillageUI; sound: Sound; view: FollowCamera; effects: Effects }
const DRUM = { x: -5.9, z: 0.4 }, SEAT = { x: -6.95, z: 0.4 }, FLOOR = { x: -1.5, z: 2.5 }, CONFETTI = 160;

/** Hội làng: bà Mận và ao cá chép, đội lân ở sân đình. */
export class Festival {
  readonly group = new T.Group();
  /** Máy quay nhìn vào đây thay vì người chơi. */
  focus: T.Vector3 | null = null;
  /** Kéo trời tối xuống khi có cảnh rồng bay. */
  dim = 0;
  private hosts = HOSTS.map((h) => ({ ...h, person: new Person(h.look), sign: new T.Sprite(bang) }));
  private pond: CarpPond;
  private stage = new DrumStage();
  private lion = new Lion();
  private crowd: Person[];
  private scroll: T.Mesh;
  private confetti = points(CONFETTI, 0.2, T.NormalBlending);
  private net = net();
  private energy = 0;
  private arms = [0, 0];
  private beat = 0;
  /** Cảnh kết sau bài trống: số giây đã trôi. */
  private finale: { t: number; great: boolean; done: () => void } | null = null;
  private saved = { yaw: 0, pitch: 0, distance: 0 };

  private beating = (p: Person) => p.drum(this.arms[0], this.arms[1]);
  constructor(private d: Deps) {
    const { world, sound } = d;
    for (const h of this.hosts) {
      const y = world.floor(h.x, h.z);
      h.person.position.set(h.x, y, h.z);
      h.person.rotation.y = h.ry;
      h.sign.scale.setScalar(0.62);
      world.collision.addCircle(h.x, h.z, 0.45);
      this.group.add(h.person, h.sign);
    }
    world.collision.addCircle(DRUM.x, DRUM.z, 0.6);
    const b = new Builder(), y = world.floor(DRUM.x, DRUM.z);
    b.at(DRUM.x, y, DRUM.z, 0, () => {
      for (const s of [-1, 1]) b.box('#7b5030', 0.4 * s, 0.35, 0, 0.09, 0.75, 0.6, { rz: 0.25 * s });
      b.tube('#b5232a', 0, 0.78, 0, 0.5, 0.56, 0.3, 14).tube('#b5232a', 0, 1.02, 0, 0.44, 0.5, 0.2, 14).tube('#f4e4c1', 0, 1.13, 0, 0.45, 0.45, 0.03, 14);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.ball('#ffc933', Math.sin(a) * 0.47, 1.07, Math.cos(a) * 0.47, 0.035); }
    });
    // Bàn thờ nhỏ bên ao: lư hương, ba mũ ông Công.
    const bx = HOSTS[0].x - 0.9, bz = HOSTS[0].z - 2.1;
    world.collision.addCircle(bx, bz, 0.75);
    b.at(bx, world.floor(bx, bz), bz, Math.PI / 2, () => {
      b.box('#a8713d', 0, 0.72, 0, 1.5, 0.08, 0.7).box('#d3222a', 0, 0.6, 0.34, 1.5, 0.22, 0.03);
      for (const x of [-0.65, 0.65]) for (const z of [-0.26, 0.26]) b.box('#8b5a2e', x, 0.35, z, 0.08, 0.7, 0.08);
      ['#e0262c', '#ffc933', '#e0262c'].forEach((c, k) => { const x = (k - 1) * 0.42; b.tube(c, x, 0.88, -0.12, 0.1, 0.14, 0.22, 8).box(c, x, 1.02, -0.2, 0.14, 0.24, 0.05).box('#ffd98a', x, 0.93, -0.14, 0.44, 0.06, 0.02); });
      b.tube('#d9a520', 0, 0.83, 0.18, 0.11, 0.08, 0.14, 9);
      for (let k = 0; k < 3; k++) b.box('#c92a2a', (k - 1) * 0.04, 1.02, 0.18, 0.012, 0.3, 0.012, { rz: (k - 1) * 0.1 });
    });
    this.group.add(b.build());

    this.pond = new CarpPond(world.map.pond);
    this.pond.onSplash = () => { if (this.hunting) sound.pour(); };
    this.net.visible = false;
    d.player.root.add(this.net);

    this.crowd = [[-3.9, -1.5], [-2.5, -1.7], [1.7, -0.9], [2.4, 0.6], [2.2, 5.2]].map(([x, z], i) => {
      const p = new Person(OUTFIT_SAMPLES[i % OUTFIT_SAMPLES.length].look);
      p.position.set(x, world.floor(x, z), z);
      p.rotation.y = Math.atan2(FLOOR.x - x, FLOOR.z - z);
      p.visible = false;
      return p;
    });
    this.scroll = this.banner();
    const c = this.confetti.geometry.getAttribute('color');
    for (let i = 0; i < CONFETTI; i++) c.setXYZ(i, 0.95, i % 4 ? 0.12 : 0.75, i % 4 ? 0.14 : 0.2);
    this.group.add(this.pond.group, this.lion, ...this.crowd, this.scroll, this.confetti);
    this.stage.onHit = (lane, grade) => {
      sound.hitDrum(lane, grade !== null);
      this.arms[lane === 0 ? 0 : 1] = 1;
    };
    this.stage.onEnd = (play, quit) => this.songOver(play, quit);
    this.rest();
  }

  private banner() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#c91f28';
    g.fillRect(0, 0, 128, 512);
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 112, 496);
    g.fillStyle = '#ffd23f';
    g.textAlign = 'center';
    g.font = '800 44px "Segoe UI", sans-serif';
    ['CHÚC', 'MỪNG', 'NĂM', 'MỚI'].forEach((w, i) => g.fillText(w, 64, 110 + i * 105, 104));
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(0.7, 2.6).translate(0, -1.3, 0), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }));
    m.visible = false;
    return m;
  }

  private get h() { return this.d.state.hoi; }
  private get cooking() { return ['canh-lua', 'giao-thua'].includes(this.d.state.step); }
  private get hunting() { return !!this.h.carp && this.h.carp.caught < CARP.need; }
  /** Đang đánh trống hoặc xem cảnh: người chơi đứng yên. */
  get busy() { return !!this.stage.play || !!this.finale || this.pond.scene !== null; }
  get drumming() { return !!this.stage.play; }
  private paidToday(id: string) { return this.h.paid[id] === this.d.state.village.days; }

  /** Lân nằm nghỉ cạnh trống. */
  private rest() {
    this.lion.position.set(-7.6, this.d.world.floor(-7.6, -3.6), -3.6);
    this.lion.rotation.set(0, 1.1, 0);
    for (const p of this.crowd) p.visible = false;
    this.scroll.visible = false;
  }

  private look(yaw: number, pitch: number, distance: number) {
    const v = this.d.view;
    if (!this.focus) this.saved = { yaw: v.yaw, pitch: v.pitch, distance: v.distance };
    this.focus = this.d.player.pos.clone();
    Object.assign(v, { yaw, pitch, distance });
  }
  private unlook() { this.focus = null; Object.assign(this.d.view, this.saved); }

  // ----- Thả cá chép -----
  private talkCarp(h: Host) {
    const { ui, sound } = this.d, s = this.h;
    if (this.cooking) return ui.say(h.name, [COOKING]);
    if (!s.carp) return ui.say(h.name, s.released ? CARP_TALK.again : CARP_TALK.ask, undefined, [
      { text: 'Để cháu bắt cho', act: () => { this.d.send({ type: 'nhan-ca' }); sound.good(); ui.toast('Lội xuống ao, đi nhẹ lại gần cá rồi bấm E.', 4); } },
      { text: 'Lát nữa cháu quay lại', act: () => {} },
    ]);
    if (this.hunting) return ui.say(h.name, CARP_TALK.hunting, undefined, [{ text: 'Cháu bắt tiếp đây', act: () => {} }, { text: 'Thôi, để hôm khác', act: () => { this.d.send({ type: 'bo-ca' }); } }]);
    ui.say(h.name, CARP_TALK.offer, undefined, RELEASE.map(({ text, clean }) => ({ text, act: () => {
      const { state } = this.d, before = state.coins, quick = s.carp!.time <= CARP.fast;
      if (!this.d.send({ type: 'tha-ca', clean })) return;
      const got = state.coins - before;
      if (!clean) sound.bad();
      ui.say(h.name, [clean ? CARP_TALK.good[0] : CARP_TALK.bad[0]], () => {
        const pond = this.d.world.map.pond;
        this.look(-Math.PI / 2 + 0.12, 0.34, 13);
        this.focus!.set(pond.x, 0.4, pond.z);
        this.pond.play();
        this.after = () => { sound.win(); this.d.panel.pass('Tiễn ông Táo về trời', got, false); if (!quick) ui.toast(`Bắt đủ cá trong ${CARP.fast} giây sẽ được thêm ${CARP.payFast} xu.`, 4); };
        sound.pour();
      });
    } })));
  }
  private after: (() => void) | null = null;

  // ----- Múa lân -----
  private talkLion(h: Host) {
    const { ui } = this.d, s = this.h;
    if (this.cooking) return ui.say(h.name, [COOKING]);
    ui.say(h.name, Object.keys(s.best).length ? LION_TALK.short : LION_TALK.ask, undefined, [
      ...SONGS.filter((x) => unlocked(s, x)).map((x) => ({ text: `${x.name}${s.best[x.id] ? ` (${Math.round(s.best[x.id] * 100)}%)` : ''}: ${x.note.toLowerCase()}`, act: () => this.begin(x) })),
      { text: 'Để lúc khác', act: () => {} },
    ]);
  }

  private begin(song: Song) {
    const { player, world } = this.d;
    player.riding = false;
    Object.assign(player.body, { x: SEAT.x, z: SEAT.z, y: world.floor(SEAT.x, SEAT.z), heading: Math.PI / 2 });
    this.look(0.12, 0.3, 10.5);
    this.focus!.set(-2.3, world.map.groundY, 1.6);
    this.beat = 0;
    this.energy = 0.25;
    for (const p of this.crowd) p.visible = true;
    this.stage.start(song);
  }

  private songOver(play: Drumming, quit: boolean) {
    const { ui, sound, state, panel, effects } = this.d;
    if (quit) { this.rest(); this.unlook(); return; }
    const before = state.coins, opened = SONGS.filter((s) => unlocked(this.h, s)).length;
    this.d.send({ type: 'mua-lan', song: play.song.id, perfect: play.perfect, good: play.good });
    const got = state.coins - before, great = play.score >= GREAT, ok = play.score >= PASS, more = SONGS.filter((s) => unlocked(this.h, s)).length > opened;
    if (ok) { sound.win(); if (great) effects.fireworks(7); }
    this.finale = { t: 0, great, done: () => {
      this.rest();
      this.unlook();
      const line = `${Math.round(play.score * 100)}% đúng nhịp, dài nhất ${play.bestCombo} nhịp liền. ${ok ? (great ? LION_TALK.great : LION_TALK.pass) : LION_TALK.fail}`;
      ui.say(HOSTS[1].name, more ? [line, 'Có bài mới cho em rồi đó, khó hơn chút. Dám thử không?'] : [line], () => { if (ok) panel.pass(play.song.name, got, false); });
    } };
  }

  // ----- Nối với phần còn lại của game -----
  things(): Thing[] {
    const list: Thing[] = this.hosts.map((h) => ({ x: h.x, z: h.z, reach: 2.6, label: `Nói chuyện với ${h.name}`, act: () => (h.id === 'ba-man' ? this.talkCarp(h) : this.talkLion(h)) }));
    if (this.hunting && !this.cooking) for (const p of this.pond.left(this.h.carp!.caught)) list.push({ x: p.x, z: p.z, reach: CARP.reach, weight: 3, label: 'Vớt cá', act: () => {
      const n = this.h.carp!.caught;
      if (!this.d.send({ type: 'bat-ca' })) return;
      this.pond.take(p, n);
      this.d.sound.pour();
      this.d.sound.good();
      this.d.ui.toast(n + 1 === CARP.need ? 'Đủ ba con! Mang lên cho bà Mận.' : `Được ${n + 1}/${CARP.need} con. Con còn lại nhát hơn đấy!`);
    } });
    return list;
  }
  targets(): (Spot & { y: number })[] {
    const c = this.h.carp;
    if (!c || this.cooking) return [];
    if (c.caught >= CARP.need) return [{ x: HOSTS[0].x, z: HOSTS[0].z, y: 2.75 }];
    return this.pond.left(c.caught).map((p) => ({ x: p.x, z: p.z, y: 1.9 }));
  }
  hud(): string | null {
    const c = this.h.carp;
    if (!c || this.cooking) return null;
    return c.caught >= CARP.need ? 'Mang cá lên cho bà Mận' : `Bắt cá chép đỏ dưới ao (${c.caught}/${CARP.need}) · ${Math.floor(c.time)} giây`;
  }
  callers(): Spot[] { return this.cooking ? [] : this.hosts.filter((h) => (h.id === 'ba-man' ? !this.h.carp && !this.paidToday('ca') : SONGS.some((s) => unlocked(this.h, s) && !this.paidToday(s.id)))); }
  escape() { this.stage.stop(true); }

  update(dt: number, time: number, input: Input, locked: boolean) {
    const { player, world, sound } = this.d, pos = player.pos, c = this.h.carp;
    if (!locked) tickHoi(this.h, dt);
    this.net.visible = this.hunting && !player.riding && Math.hypot(pos.x - world.map.pond.x, pos.z - world.map.pond.z) < world.map.pond.r + 6;
    const showing = this.pond.scene !== null;
    this.pond.update(dt, time, pos, player.body.speed, this.hunting && !locked, showing ? 0 : (c?.caught ?? 0));
    if (showing) {
      if (this.pond.scene === null) { this.unlook(); this.after?.(); this.after = null; } else {
        this.focus!.copy(this.pond.focus);
        const t = this.pond.scene;
        if (t > 3 && t - dt <= 3) { sound.boom(); sound.win(); }
      }
    }
    this.dim = (showing && this.pond.scene! < 10) || (this.finale?.great && this.finale.t < 5.5) ? 0.85 : 0;

    const calls = this.callers();
    for (const h of this.hosts) {
      const d = Math.hypot(h.x - pos.x, h.z - pos.z), face = showing && h.id === 'ba-man' ? Math.PI / 2 : d < 7 ? Math.atan2(pos.x - h.x, pos.z - h.z) : h.ry, turn = face - h.person.rotation.y;
      h.person.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-6 * dt));
      h.person.pose(0, 0);
      h.sign.visible = calls.includes(h) && !this.busy;
      if (h.sign.visible && d > 3 && d < 14) h.person.wave(time);
      h.sign.position.set(h.x, h.person.position.y + 2.6 + Math.sin(time * 3) * 0.08, h.z);
    }
    this.updateDance(dt, time, input);
  }

  private updateDance(dt: number, time: number, input: Input) {
    const { player, world, sound } = this.d, play = this.stage.play, floor = world.floor(FLOOR.x, FLOOR.z);
    this.arms = this.arms.map((a) => Math.max(0, a - dt * 7));
    // Chỉ gỡ tư thế do hội đặt, đừng đụng tới tư thế của trò khác.
    if (play) player.gesture = this.beating; else if (player.gesture === this.beating) player.gesture = null;
    if (play) {
      const beat = (play.time - LEAD) / (60 / play.song.bpm), half = Math.floor(beat * 2);
      // Nhạc đệm: phách nhẹ và tiếng đàn, để vẫn nghe được nhịp khi lỡ nốt.
      if (half !== Math.floor(this.beat * 2) && beat < play.song.form.length * 4) sound.backing(half);
      this.beat = beat;
      this.stage.update(dt, (k) => input.hit(k));
      const want = Math.min(1, 0.3 + play.combo / 14);
      this.energy += (want - this.energy) * (1 - Math.exp(-2.5 * dt));
      const a = Math.max(0, beat) * 0.32, r = 1.5;
      this.lion.position.set(FLOOR.x + Math.sin(a) * r, floor + Math.abs(Math.sin(beat * Math.PI * 0.5)) * Math.max(0, this.energy - 0.6) * 1.3, FLOOR.z + Math.cos(a) * r);
      this.lion.rotation.set(0, a + Math.PI / 2, 0);
      this.lion.update(dt, beat, this.energy, 1);
    } else if (this.finale) this.updateFinale(dt, time);
    else this.lion.update(dt, time * 0.2, 0, 0);
    const lively = play ? this.energy : this.finale ? 1 : 0;
    this.crowd.forEach((p, i) => {
      if (!p.visible) return;
      p.position.y = floor + Math.abs(Math.sin(time * 5 + i * 1.3)) * 0.25 * Math.max(0, lively - 0.5);
      p.pose(0, 0);
      if (lively > 0.55) p.wave(time * 1.4 + i); else p.stoop(time);
    });
    const c = this.confetti.geometry.getAttribute('position'), t = this.finale?.great ? this.finale.t : -1;
    this.confetti.visible = t > 0;
    if (t > 0) {
      for (let i = 0; i < CONFETTI; i++) { const a = i * 2.4, v = 1 + (i % 9) * 0.32, k = Math.max(0, t - (i % 5) * 0.25); c.setXYZ(i, FLOOR.x + Math.cos(a) * v * Math.min(k, 1.4) + Math.sin(time * 2 + i) * 0.1, Math.max(floor + 0.04, floor + 0.3 + (4 + (i % 4)) * k - 4.4 * k * k), FLOOR.z + Math.sin(a) * v * Math.min(k, 1.4)); }
      c.needsUpdate = true;
    }
  }

  /** Kết bài: lân cúi chào; đánh giỏi thì lân vươn cao, thả câu chúc xuống. */
  private updateFinale(dt: number, time: number) {
    const f = this.finale!, t = (f.t += dt), floor = this.d.world.floor(FLOOR.x, FLOOR.z), up = f.great ? T.MathUtils.smoothstep(t, 0.4, 1.5) : 0;
    this.lion.position.set(FLOOR.x, floor + up * 1.5, FLOOR.z);
    this.lion.rotation.set(-up * 0.85, 0.12, 0);
    this.lion.update(dt, time * 2, f.great ? 0.7 : 0.35, 0);
    this.scroll.visible = f.great && t > 1.4;
    if (this.scroll.visible) {
      this.scroll.position.set(FLOOR.x - 0.1, floor + 3.05, FLOOR.z + 0.75);
      this.scroll.scale.y = Math.max(0.02, T.MathUtils.smoothstep(t, 1.4, 2.1));
    }
    if (t > (f.great ? 6.5 : 2.2)) { this.finale = null; f.done(); }
  }
}
