import { CHATS, KEEPER_LIKES, VIEC, type Choice, type Fx, type GiftId, type Need, type Outcome, type ResidentId, type Scene, type Step, type Viec, type Who } from '../data/viec.ts';
import { FISH } from '../data/lang.ts';
import type { VillageState, Wallet } from './lang.ts';

/** Luật nhiệm vụ và tình cảm với dân làng. Không dùng Three.js. */
export interface QuestState { step: string; /** Chỉ số các điểm đã tới. */ got: number[]; score: number; left: number; marks: string[] }
export type ViecCommand =
  | { type: 'chon'; viec: string; who: Who; option: number }
  | { type: 'toi-diem'; viec: string; point: number }
  | { type: 'bo-viec'; viec: string } | { type: 'theo-doi'; viec: string }
  | { type: 'hoi-tham'; who: ResidentId; pick: number }
  | { type: 'tang-qua'; who: Who; gift: GiftId };

const byId = new Map(VIEC.map((q) => [q.id, q]));
export const viecOf = (id: string): Viec | undefined => byId.get(id);
export const friend = (v: VillageState, who: Who) => v.friends[who] ?? 0;
/** Uy tín trong làng: tổng tình cảm của mọi người. */
export const reputation = (v: VillageState) => Object.values(v.friends).reduce((a, b) => a + b, 0);

/** Đang nhận, hoặc đang có thể nhận. */
export function stepOf(v: VillageState, q: Viec): Step | null {
  const s = v.quests[q.id];
  if (s) return q.steps[s.step];
  return available(v, q) ? q.steps.moi : null;
}
export function available(v: VillageState, q: Viec): boolean {
  if (v.quests[q.id]) return false;
  const last = v.done[q.id];
  if (last !== undefined && (!q.daily || last >= v.days)) return false;
  if (q.vehicle && !v.items.includes('xe-dap') && !v.items.includes('xe-may')) return false;
  return reputation(v) >= (q.rep ?? -Infinity);
}
/** Cảnh nói chuyện với người này; bước có nhiều cảnh thì đổi theo ngày. */
export function sceneOf(v: VillageState, q: Viec, who: Who): Scene | null {
  const s = stepOf(v, q)?.scenes?.[who];
  return !s ? null : Array.isArray(s) ? s[v.days % s.length] : s;
}
const fishCount = (v: VillageState) => FISH.reduce((n, f) => n + (v.fish[f.id] ?? 0), 0);

export function meets(v: VillageState, w: Wallet, q: Viec, need: Need | undefined): boolean {
  if (!need) return true;
  const s = v.quests[q.id];
  return (need.coins === undefined || w.spendable >= need.coins) && (!need.friend || friend(v, need.friend[0]) >= need.friend[1])
    && (need.fish === undefined || fishCount(v) >= need.fish) && (need.score === undefined || (s?.score ?? 0) >= need.score)
    && (need.under === undefined || (s?.score ?? 0) <= need.under) && (!need.gift || (v.pack[need.gift] ?? 0) > 0) && (!need.mark || !!s?.marks.includes(need.mark));
}
/** Lựa chọn nào hiện ra, kèm chỉ số gốc. */
export const choicesOf = (v: VillageState, w: Wallet, q: Viec, scene: Scene) =>
  scene.choices.map((c, option) => ({ c, option })).filter(({ c }) => c.fail || meets(v, w, q, c.need));
/** Kết quả thật của một lựa chọn lúc này. */
export const outcomeOf = (v: VillageState, w: Wallet, q: Viec, c: Choice): Outcome => (meets(v, w, q, c.need) ? c : c.fail!);

function goTo(v: VillageState, q: Viec, step: string) {
  if (step === 'xong') { delete v.quests[q.id]; v.done[q.id] = v.days; v.finished++; if (v.track === q.id) v.track = Object.keys(v.quests)[0] ?? ''; return; }
  const old = v.quests[q.id];
  v.quests[q.id] = { step, got: [], score: old?.score ?? 0, left: q.steps[step].race?.limit ?? 0, marks: old?.marks ?? [] };
  v.track = q.id;
}
export function addFriend(v: VillageState, who: Who, n: number) { v.friends[who] = Math.max(-10, Math.min(10, friend(v, who) + n)); }

function applyFx(v: VillageState, q: Viec, fx: Fx | undefined): number {
  if (!fx) return 0;
  const s = v.quests[q.id];
  if (s) { s.score += fx.score ?? 0; if (fx.mark) s.marks.push(fx.mark); }
  for (const [who, n] of Object.entries(fx.friend ?? {})) addFriend(v, who as Who, n);
  // Đưa con rẻ tiền trước.
  for (let n = -(fx.fish ?? 0); n > 0; n--) { const f = FISH.find((x) => v.fish[x.id])!; if (!--v.fish[f.id]) delete v.fish[f.id]; }
  if (fx.gift) v.pack[fx.gift] = (v.pack[fx.gift] ?? 0) + 1;
  if (fx.giveGift && !--v.pack[fx.giveGift]!) delete v.pack[fx.giveGift];
  return (fx.coins ?? 0) + (fx.payScore ?? 0) * (s?.score ?? 0);
}

/** Trả về số xu thay đổi, hoặc null nếu không hợp lệ. */
export function applyViec(v: VillageState, c: ViecCommand, w: Wallet): number | null {
  if (c.type === 'hoi-tham') {
    const pick = Object.hasOwn(CHATS, c.who) ? CHATS[c.who].picks[c.pick] : undefined;
    if (!pick || v.chatted[c.who] === v.days) return null;
    v.chatted[c.who] = v.days;
    addFriend(v, c.who, pick[2]);
    return 0;
  }
  if (c.type === 'tang-qua') {
    if (!(v.pack[c.gift] ?? 0) || v.gifted[c.who] === v.days || !likesOf(c.who)) return null;
    if (!--v.pack[c.gift]!) delete v.pack[c.gift];
    v.gifted[c.who] = v.days;
    addFriend(v, c.who, likesOf(c.who) === c.gift ? 2 : 1);
    return 0;
  }
  const q = viecOf(c.viec), s = q && v.quests[q.id], step = q && stepOf(v, q);
  if (!q || !step) return null;
  switch (c.type) {
    case 'chon': {
      const pick = sceneOf(v, q, c.who)?.choices[c.option];
      if (!pick || (!pick.fail && !meets(v, w, q, pick.need))) return null;
      const out = outcomeOf(v, w, q, pick), gain = applyFx(v, q, out.fx);
      if (out.go) goTo(v, q, out.go);
      return gain;
    }
    case 'toi-diem': {
      if (!step.points?.[c.point]) return null;
      if (!s) { goTo(v, q, 'moi'); return applyViec(v, c, w); }
      if (s.got.includes(c.point) || (step.race && c.point !== s.got.length)) return null;
      s.got.push(c.point);
      if (s.got.length === step.points.length) goTo(v, q, step.then!);
      return 0;
    }
    case 'bo-viec':
      if (!s || q.bound) return null;
      delete v.quests[q.id];
      if (v.track === q.id) v.track = Object.keys(v.quests)[0] ?? '';
      return 0;
    case 'theo-doi':
      if (!s) return null;
      v.track = q.id;
      return 0;
  }
}
/** Món quà người này thích; undefined là không có người này. */
export const likesOf = (who: string): GiftId | undefined => (Object.hasOwn(CHATS, who) ? CHATS[who as ResidentId].likes : Object.hasOwn(KEEPER_LIKES, who) ? KEEPER_LIKES[who as keyof typeof KEEPER_LIKES] : undefined);

/** Kết thúc một lượt Rắn săn mồi: chốt các kèo đang chờ. */
export function settleNet(v: VillageState, score: number) {
  for (const id of Object.keys(v.quests)) { const q = viecOf(id)!, n = q.steps[v.quests[id].step].net; if (n) goTo(v, q, score >= n.min ? n.win : n.lose); }
}
/** Đồng hồ cuộc đua, chỉ chạy từ lúc qua cổng đầu tiên. Trả về tên việc vừa hết giờ. */
export function tickViec(v: VillageState, dt: number): string | null {
  for (const id of Object.keys(v.quests)) {
    const q = viecOf(id)!, s = v.quests[id], race = q.steps[s.step].race;
    if (race && s.got.length && (s.left -= dt) <= 0) { goTo(v, q, race.fail); return id; }
  }
  return null;
}
/** Bỏ mọi việc không còn đúng với dữ liệu hiện tại. */
export function cleanQuests(raw: unknown): Record<string, QuestState> {
  const out: Record<string, QuestState> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const q of VIEC) {
    const s = (raw as Record<string, Partial<QuestState>>)[q.id], step = s?.step && Object.hasOwn(q.steps, s.step) ? q.steps[s.step] : null;
    if (!s || !step) continue;
    if (step.points && Array.isArray(s.got) && step.points.every((_, i) => s.got!.includes(i))) continue;
    out[q.id] = { step: s.step!, got: Array.isArray(s.got) ? [...new Set(s.got)].filter((n) => !!step.points?.[n]) : [], score: Number.isFinite(s.score) ? s.score! : 0, left: Number.isFinite(s.left) ? s.left! : 0, marks: Array.isArray(s.marks) ? s.marks.filter((m) => typeof m === 'string') : [] };
  }
  return out;
}
