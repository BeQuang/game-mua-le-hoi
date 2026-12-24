import { likesOf, applyViec, cleanQuests, friend, settleNet, tickViec, viecOf, type QuestState, type ViecCommand } from './viec.ts';
import { CLOSE, type GiftId, type Who } from '../data/viec.ts';
import { BUFFS, DELIVERIES, FISH, GOODS, NET, STAMP_PRIZE, STAMPS, type BuffId, type Good } from '../data/lang.ts';

/** Luật chơi của phố làng: mua bán, giao phở, câu cá, tiệm net, ngày đêm. Không dùng Three.js. */
export interface VillageState {
  /** Giờ trong làng, 0 đến 24. */
  clock: number;
  days: number;
  items: string[];
  buffs: Partial<Record<BuffId, number>>;
  fish: Record<string, number>;
  caught: number;
  delivered: number;
  /** Đơn phở đang giao và số giây còn lại. */
  job: { to: string; left: number } | null;
  /** Đã trả tiền và đang ngồi máy. */
  gaming: boolean;
  netBest: number;
  stamps: string[];
  /** Việc đang làm, ngày xong gần nhất, tổng số việc đã xong, việc đang theo dõi. */
  quests: Record<string, QuestState>;
  done: Record<string, number>;
  finished: number;
  track: string;
  /** Tình cảm từ -10 đến 10, ngày hỏi thăm và tặng quà gần nhất, quà trong túi. */
  friends: Partial<Record<Who, number>>;
  chatted: Partial<Record<Who, number>>;
  gifted: Partial<Record<Who, number>>;
  pack: Partial<Record<GiftId, number>>;
}
export type VillageCommand =
  | ViecCommand
  | { type: 'mua-mon'; id: string }
  | { type: 'nhan-giao'; to: string } | { type: 'giao-xong' }
  | { type: 'cau-duoc'; roll: number } | { type: 'ban-ca' }
  | { type: 'vao-may' } | { type: 'roi-may'; score: number }
  | { type: 'ghi-ban' }
  | { type: 'ngu' };

export const newVillage = (): VillageState =>
  ({ clock: 8, days: 1, items: [], buffs: {}, fish: {}, caught: 0, delivered: 0, job: null, gaming: false, netBest: 0, stamps: [], quests: {}, done: {}, finished: 0, track: '', friends: {}, chatted: {}, gifted: {}, pack: {} });

/** Số giây thật cho một giờ trong làng; đêm trôi nhanh hơn. */
const HOUR = 25;
export const isNight = (clock: number) => clock >= 19 || clock < 5;
/** 0 là ban ngày, 0,5 là hoàng hôn hoặc bình minh, 1 là đêm. */
export function darkness(clock: number) {
  if (clock < 4.5 || clock >= 19.5) return 1;
  if (clock < 6.5) return 1 - (clock - 4.5) / 2;
  if (clock < 16.5) return 0;
  return (clock - 16.5) / 3;
}
/** Ngủ ban đêm thì dậy lúc 6 giờ sáng; ngủ trưa thì dậy lúc 18 giờ. */
export const wakeHour = (clock: number) => (clock >= 17 || clock < 5 ? 6 : 18);

export const fishFor = (roll: number) => { let r = roll; for (const f of FISH) if ((r -= f.chance) < 0) return f; return FISH[0]; };
export const fishValue = (v: VillageState) => FISH.reduce((n, f) => n + f.price * (v.fish[f.id] ?? 0), 0);
export const netPrize = (score: number) => Math.min(NET.maxPrize, Math.floor(score / NET.pointsPerCoin));

/** `wallet.spendable` đã chừa sẵn tiền cho nhiệm vụ Tết. */
export interface Wallet { coins: number; spendable: number }

/** Giá sau khi giảm cho người quen; bị ghét thì phải trả thêm. */
export function priceOf(v: VillageState, g: Good) {
  if (g.shop === 'noi-that') return g.price;
  const f = friend(v, g.shop);
  return f >= CLOSE ? Math.max(1, g.price - 1) : f < 0 ? g.price + 1 : g.price;
}
export const homeGoods = (v: VillageState) => GOODS.filter((g) => g.shop === 'noi-that' && v.items.includes(g.id)).length;

/** Đóng dấu từ nơi khác trong làng; đủ sổ thì trả về tiền thưởng. */
export function addStamp(v: VillageState, id: string): number {
  if (v.stamps.includes(id)) return 0;
  v.stamps.push(id);
  return v.stamps.length === STAMPS.length ? STAMP_PRIZE : 0;
}

/** Trả về số xu thay đổi, hoặc null nếu lệnh không hợp lệ. */
export function applyVillage(v: VillageState, c: VillageCommand, w: Wallet): number | null {
  const before = v.stamps.length;
  const stamp = (id: string) => { if (!v.stamps.includes(id)) v.stamps.push(id); };
  let gain = 0;
  switch (c.type) {
    case 'mua-mon': {
      const g = GOODS.find((x) => x.id === c.id);
      if (!g || w.spendable < priceOf(v, g) || (g.keep && v.items.includes(g.id))) return null;
      const price = priceOf(v, g);
      if (g.keep) v.items.push(g.id);
      if (g.gift) v.pack[g.gift] = (v.pack[g.gift] ?? 0) + 1;
      if (g.buff) v.buffs[g.buff] = Math.max(v.buffs[g.buff] ?? 0, g.seconds!);
      if (g.shop === 'pho') stamp('an-pho');
      if (g.id === 'ca-phe-sua') stamp('ca-phe');
      if (g.id === 'xe-dap') stamp('xe-dap');
      gain = -price;
      break;
    }
    case 'nhan-giao': {
      const d = DELIVERIES.find((x) => x.id === c.to);
      if (v.job || !d) return null;
      v.job = { to: d.id, left: d.limit };
      break;
    }
    case 'giao-xong': {
      if (!v.job) return null;
      gain = DELIVERIES.find((x) => x.id === v.job!.to)!.pay;
      v.job = null;
      if (++v.delivered >= 3) stamp('giao-pho');
      break;
    }
    case 'cau-duoc': {
      if (!v.items.includes('can-cau')) return null;
      const f = fishFor(c.roll);
      v.fish[f.id] = (v.fish[f.id] ?? 0) + 1;
      if (++v.caught >= 5) stamp('cau-ca');
      break;
    }
    case 'ban-ca':
      gain = fishValue(v);
      if (!gain) return null;
      v.fish = {};
      stamp('ban-ca');
      break;
    case 'vao-may':
      if (v.gaming || w.spendable < NET.price) return null;
      v.gaming = true;
      gain = -NET.price;
      break;
    case 'roi-may':
      if (!v.gaming) return null;
      v.gaming = false;
      v.netBest = Math.max(v.netBest, c.score);
      if (c.score >= 10) stamp('net');
      gain = netPrize(c.score);
      settleNet(v, c.score);
      break;
    case 'ghi-ban':
      if (v.stamps.includes('ghi-ban')) return null;
      stamp('ghi-ban');
      break;
    case 'ngu': {
      const wake = wakeHour(v.clock);
      if (wake === 6 && v.clock >= 17) v.days++;
      v.clock = wake;
      stamp('ngu');
      break;
    }
    default: {
      const got = applyViec(v, c, w);
      if (got === null) return null;
      gain = got;
    }
  }
  if (v.finished >= 5) stamp('nam-viec');
  if (Object.values(v.friends).some((n) => n >= 6)) stamp('ban-than');
  if (homeGoods(v) >= 3) stamp('sam-nha');
  if (before < STAMPS.length && v.stamps.length === STAMPS.length) gain += STAMP_PRIZE;
  return gain;
}

/** Thời gian trôi. `holdClock` để đứng giờ khi đang canh nồi bánh. */
export function tickVillage(v: VillageState, dt: number, holdClock: boolean): { late: boolean; failed: string | null } {
  const out = { late: false, failed: tickViec(v, dt) };
  if (!holdClock) {
    v.clock += (dt / HOUR) * (isNight(v.clock) ? 2 : 1);
    if (v.clock >= 24) { v.clock -= 24; v.days++; }
  }
  for (const id of Object.keys(v.buffs) as BuffId[]) if ((v.buffs[id]! -= dt) <= 0) delete v.buffs[id];
  if (v.job && (v.job.left -= dt) <= 0) { v.job = null; out.late = true; }
  return out;
}

export function powers(v: VillageState) {
  let speed = 1, spring = 1;
  for (const id of Object.keys(v.buffs) as BuffId[]) { speed *= BUFFS[id].speed; spring *= BUFFS[id].spring; }
  return { speed, spring };
}

const num = (x: unknown, or: number, max = 1e6) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : or);
/** Đọc lại phần làng đã lưu; mục nào hỏng thì lấy giá trị ban đầu. Việc dở dang và hiệu lực món ăn không giữ lại. */
export function restoreVillage(raw: unknown): VillageState {
  const v = newVillage(), r = (raw && typeof raw === 'object' ? raw : {}) as Partial<VillageState>;
  v.clock = num(r.clock, v.clock, 23.999);
  v.days = num(r.days, 1);
  v.caught = num(r.caught, 0);
  v.delivered = num(r.delivered, 0);
  v.netBest = num(r.netBest, 0);
  if (Array.isArray(r.items)) v.items = GOODS.filter((g) => g.keep && r.items!.includes(g.id)).map((g) => g.id);
  if (Array.isArray(r.stamps)) v.stamps = STAMPS.filter((s) => r.stamps!.includes(s.id)).map((s) => s.id);
  if (r.fish && typeof r.fish === 'object') for (const f of FISH) { const n = num(r.fish[f.id], 0); if (n) v.fish[f.id] = n; }
  v.finished = num(r.finished, 0);
  v.quests = cleanQuests(r.quests);
  if (typeof r.track === 'string' && v.quests[r.track]) v.track = r.track;
  const copy = (from: unknown, ok: (k: string, n: number) => boolean) => Object.fromEntries(Object.entries(from && typeof from === 'object' && !Array.isArray(from) ? from : {}).filter(([k, n]) => typeof n === 'number' && Number.isFinite(n) && ok(k, n)));
  v.done = copy(r.done, (k) => !!viecOf(k));
  v.friends = copy(r.friends, (k, n) => !!likesOf(k) && Math.abs(n) <= 10);
  v.chatted = copy(r.chatted, (k) => !!likesOf(k));
  v.gifted = copy(r.gifted, (k) => !!likesOf(k));
  v.pack = copy(r.pack, (k, n) => n > 0 && GOODS.some((g) => g.gift === k));
  return v;
}
