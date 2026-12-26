import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Sound } from '../core/Sound';
import type { Spot } from '../data/map-thu-nghiem';
import { CHATS, VIEC, type GiftId, type ResidentId, type Scene, type Viec, type Who } from '../data/viec';
import { GOODS, KEEPERS, RESIDENTS } from '../data/lang';
import { body } from '../entities/dong-vat';
import type { Player } from '../entities/Player';
import { spendable, type Command, type PlayerState } from '../shared/game';
import { available, choicesOf, friend, likesOf, outcomeOf, reputation, sceneOf, stepOf, viecOf } from '../shared/viec';
import type { Choice as Button, UI } from '../ui';
import type { VillageUI } from '../ui-lang';
import { questProp } from '../world/nha';
import type { World } from '../world/World';
import type { Thing } from './Village';

interface Deps { world: World; state: PlayerState; run: (c: Command) => boolean; player: Player; ui: UI; panel: VillageUI; sound: Sound; where: (who: Who) => Spot | null }

export const NAMES: Partial<Record<Who, string>> = { ...Object.fromEntries([...RESIDENTS, ...KEEPERS].map((p) => [p.id, p.name])), meo: 'Con Mướp', toi: 'Bạn tự hỏi' };
export const GIFT_NAMES = Object.fromEntries(GOODS.filter((g) => g.gift).map((g) => [g.gift, g.name])) as Record<GiftId, string>;

export const bang = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffd23f';
  g.strokeStyle = '#4a0c0e';
  g.lineWidth = 9;
  g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#4a0c0e';
  g.beginPath(); g.roundRect(55, 26, 18, 50, 8); g.roundRect(55, 84, 18, 18, 9); g.fill();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({ map: t, fog: false });
})();

/** Phần nhìn và nói của nhiệm vụ: hội thoại có lựa chọn, vật phải tìm, dấu ! trên đầu, bảng báo xong việc. */
export class Quests {
  readonly group = new T.Group();
  private props = new Map<string, { mesh: T.Object3D; kind: string }>();
  private signs = VIEC.map(() => { const s = new T.Sprite(bang); s.scale.setScalar(0.62); this.group.add(s); return s; });
  private nag = 0;

  constructor(private d: Deps) {}
  private get v() { return this.d.state.village; }
  private get wallet() { return { coins: this.d.state.coins, spendable: spendable(this.d.state) }; }

  /** Việc người này đang có để nói: vừa nhận được, vừa đang dở. */
  about(who: Who): Viec[] { return VIEC.filter((q) => sceneOf(this.v, q, who)); }

  /** Các nút chung khi nói chuyện với một người: việc, hỏi thăm, tặng quà. */
  topics(who: Who): Button[] {
    const v = this.v, list: Button[] = this.about(who).map((q) => ({ text: v.quests[q.id] ? q.title : `Nhận việc: ${q.title}`, act: () => this.open(q, who) }));
    if (Object.hasOwn(CHATS, who) && v.chatted[who] !== v.days) list.push({ text: 'Hỏi thăm', act: () => this.chat(who as ResidentId) });
    if (Object.keys(v.pack).length && v.gifted[who] !== v.days) list.push({ text: 'Tặng quà', act: () => this.gift(who) });
    return list;
  }

  greet(who: ResidentId, extra: string) {
    const f = friend(this.v, who), hi = CHATS[who].hi[f < 0 ? 0 : f >= 3 ? 2 : 1], list = this.topics(who);
    this.d.ui.say(NAMES[who]!, list.length ? [hi] : [hi, extra], undefined, list.length ? [...list, { text: 'Chào nhé', act: () => {} }] : undefined);
  }

  private chat(who: ResidentId) {
    const c = CHATS[who];
    this.d.ui.say(NAMES[who]!, [c.ask], undefined, c.picks.map(([text, reply], pick) => ({ text, act: () => this.felt(() => { if (this.d.run({ type: 'hoi-tham', who, pick })) this.d.ui.say(NAMES[who]!, [reply]); }) })));
  }
  private gift(who: Who) {
    const v = this.v, name = NAMES[who]!;
    this.d.ui.say(name, ['Ơ, có quà cho tôi à?'], undefined, [...(Object.keys(v.pack) as GiftId[]).map((gift) => ({ text: `${GIFT_NAMES[gift]} (còn ${v.pack[gift]})`, act: () => this.felt(() => {
      const loved = likesOf(who) === gift;
      if (this.d.run({ type: 'tang-qua', who, gift })) this.d.ui.say(name, [loved ? 'Đúng thứ tôi thích nhất! Sao biết hay vậy?' : 'Quý hoá quá, cảm ơn nhé.']);
    }) })), { text: 'Thôi, để dịp khác', act: () => {} }]);
  }

  /** Chạy một việc rồi báo ai quý hay giận bạn hơn. */
  private felt(act: () => void) {
    const before = { ...this.v.friends };
    act();
    const moved = (Object.keys(this.v.friends) as Who[]).map((w) => [w, friend(this.v, w) - (before[w] ?? 0)] as const).filter(([, n]) => n);
    if (!moved.length) return;
    if (moved.some(([, n]) => n < 0)) this.d.sound.bad(); else this.d.sound.good();
    this.d.ui.toast(moved.map(([w, n]) => `${NAMES[w]} ${n > 0 ? '♥ +' : '💔 '}${n}`).join(' · '), 3.4);
  }

  private open(q: Viec, who: Who) {
    const scene = sceneOf(this.v, q, who);
    if (scene) this.d.ui.say(NAMES[who]!, scene.lines, undefined, choicesOf(this.v, this.wallet, q, scene).map(({ c, option }) => ({ text: c.text, act: () => this.pick(q, who, scene, option) })));
  }

  private pick(q: Viec, who: Who, scene: Scene, option: number) {
    const out = outcomeOf(this.v, this.wallet, q, scene.choices[option]), coins = this.d.state.coins, done = this.v.finished, liked = reputation(this.v);
    this.felt(() => { if (!this.d.run({ type: 'chon', viec: q.id, who, option })) return; });
    const got = this.d.state.coins - coins, over = this.v.finished > done;
    if (got > 0) this.d.sound.coin();
    this.d.ui.say(NAMES[who]!, out.say, () => {
      if (over) { this.d.sound.win(); this.d.panel.pass(q.title, got, reputation(this.v) > liked); }
      else if (stepOf(this.v, q)?.auto === who) this.open(q, who);
    });
  }

  /** Vị trí những người đang có việc muốn nhờ. */
  callers(): (Spot & { who: Who })[] {
    const out: (Spot & { who: Who })[] = [];
    for (const q of VIEC) if (q.giver && available(this.v, q)) { const at = this.d.where(q.giver); if (at) out.push({ ...at, who: q.giver }); }
    return out;
  }

  /** Nơi cần tới của việc đang theo dõi. */
  targets(): (Spot & { y: number })[] {
    const q = viecOf(this.v.track), s = this.v.quests[this.v.track], step = q && s && q.steps[s.step];
    if (!q || !s || !step) return [];
    if (step.points) { const left = step.points.map(([x, z], i) => ({ x, z, y: step.race ? 3.7 : 1.7, i })).filter((p) => !s.got.includes(p.i)); return step.race ? left.slice(0, 1) : left; }
    return (step.find ?? []).flatMap((who) => { const at = this.d.where(who); return at ? [{ ...at, y: 2.75 }] : []; });
  }

  hud(): string | null {
    const q = viecOf(this.v.track), s = this.v.quests[this.v.track], step = q && s && q.steps[s.step];
    if (!q || !s || !step) return null;
    const count = step.points && step.points.length > 1 ? ` (${s.got.length}/${step.points.length})` : '', time = step.race ? ` · ${Math.ceil(s.left)} giây` : '';
    const asleep = step.find?.length && step.find.every((w) => !this.d.where(w)) ? ' · đã về nhà ngủ, sáng mai quay lại' : '';
    return `${step.hint}${count}${time}${asleep}`;
  }

  things(): Thing[] {
    const list: Thing[] = [];
    for (const q of VIEC) {
      const step = stepOf(this.v, q), got = this.v.quests[q.id]?.got ?? [];
      if (!step?.points || step.race) continue;
      step.points.forEach(([x, z], point) => { if (!got.includes(point)) list.push({ x, z, reach: 1.9, label: step.label!, act: () => { if (this.d.run({ type: 'toi-diem', viec: q.id, point })) this.d.sound.wood(); } }); });
    }
    return list;
  }

  update(dt: number, time: number, locked: boolean) {
    const { player, ui, sound, world } = this.d, v = this.v, pos = player.pos;
    // Cảnh tự nghĩ và cảnh dỗ mèo thì mở ngay, kể cả sau khi tải lại trang.
    if (!locked) for (const id of Object.keys(v.quests)) {
      const q = viecOf(id)!, step = q.steps[v.quests[id].step];
      if (step.auto === 'toi' || step.auto === 'meo') { this.open(q, step.auto); break; }
      const next = step.race && step.points![v.quests[id].got.length];
      if (next && Math.hypot(pos.x - next[0], pos.z - next[1]) < 3.2) {
        if (player.riding) { if (this.d.run({ type: 'toi-diem', viec: id, point: v.quests[id].got.length })) sound.coin(); }
        else if ((this.nag -= dt) <= 0) { ui.toast('Phải ngồi trên xe mới tính! Bấm F.'); this.nag = 3; }
      }
    }
    const seen = new Set<string>();
    for (const q of VIEC) {
      const step = stepOf(v, q), got = v.quests[q.id]?.got ?? [];
      if (!step?.points || !step.prop) continue;
      step.points.forEach(([x, z], i) => {
        if (got.includes(i) || (step.race && i > got.length + 1)) return;
        const next = i === got.length, key = `${q.id}.${v.quests[q.id]?.step ?? 'moi'}.${i}${step.race ? next : ''}`;
        seen.add(key);
        let p = this.props.get(key);
        if (!p) {
          const b = new Builder();
          if (step.prop === 'meo') body(b, 'meo', '#d9a05a'); else questProp(b, step.prop!, next);
          p = { mesh: b.build(), kind: step.prop! };
          const from = step.points![i - 1] ?? [x, z - 1];
          p.mesh.position.set(x, world.floor(x, z), z);
          if (step.race) p.mesh.rotation.y = Math.atan2(x - from[0], z - from[1]);
          this.props.set(key, p);
          this.group.add(p.mesh);
        }
        if (p.kind === 'vi') { p.mesh.rotation.y = time; p.mesh.position.y = world.floor(x, z) + 0.15 + Math.abs(Math.sin(time * 2)) * 0.2; }
        if (p.kind === 'meo') p.mesh.rotation.y = Math.atan2(pos.x - x, pos.z - z);
      });
    }
    for (const [key, p] of this.props) if (!seen.has(key)) { (p.mesh as T.Mesh).geometry.dispose(); p.mesh.removeFromParent(); this.props.delete(key); }
    const calls = this.callers();
    this.signs.forEach((s, i) => { const c = calls[i]; s.visible = !!c; if (c) s.position.set(c.x, world.floor(c.x, c.z) + 2.6 + Math.sin(time * 3 + i) * 0.08, c.z); });
  }
}
