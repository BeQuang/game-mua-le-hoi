import { BOIL, FIRST_OUTFIT, LIXI, MEAT_PRICE, NEEDS, PRICES, RIDDLES, WRAP_ORDER, type Item, type Layer } from '../data/tet.ts';
import { applyHoi, newHoi, restoreHoi, type HoiCommand, type HoiState } from './hoi.ts';
import { applyRong, newRong, restoreRong, RONG_TYPES, type RongCommand, type RongState } from './rong.ts';
import { addStamp, applyVillage, newVillage, restoreVillage, type VillageCommand, type VillageState } from './lang.ts';

/**
 * Luật chơi mùa Tết. Không dùng Three.js, không đụng tới màn hình, để máy chủ dùng lại được.
 * Mọi thay đổi trạng thái đi qua `apply` (lệnh của người chơi) hoặc `tick` (thời gian trôi).
 */
export type Step = 'gap-ong' | 'nguyen-lieu' | 'goi-banh' | 'canh-lua' | 'giao-thua' | 'xong';
export type Carry = { kind: 'cui' | 'nuoc'; count: number } | null;
export interface Boil { fire: number; water: number; cooked: number; time: number; good: number; carry: Carry }

export interface PlayerState {
  version: 1;
  id: string;
  step: Step;
  coins: number;
  /** Mã các lá dong đã hái trong lượt này. */
  picked: string[];
  bag: Partial<Record<Item, number>>;
  chicken: 'chua' | 'dang-bat' | 'da-bat';
  layers: Layer[];
  mistakes: number;
  boil: Boil;
  stars: number;
  bestStars: number;
  rounds: number;
  outfit: string;
  owned: string[];
  /** Phố làng: đồ đạc, việc làm, giờ giấc. */
  village: VillageState;
  /** Hội làng: thả cá chép, múa lân. */
  hoi: HoiState;
  /** Thế giới mở: việc theo xe, đua, sưu tầm, gara, nhân vật. */
  rong: RongState;
}

export type Command =
  | VillageCommand
  | HoiCommand
  | RongCommand
  | { type: 'bat-dau' }
  | { type: 'hai-la'; id: string }
  | { type: 'tra-loi'; option: number }
  | { type: 'nhan-bat-ga' } | { type: 'bat-ga' } | { type: 'nhan-dau' }
  | { type: 'mua-thit' }
  | { type: 'goi'; layer: Layer }
  | { type: 'lay-cui' } | { type: 'lay-nuoc' } | { type: 'cham-noi' }
  | { type: 'don-giao-thua' }
  | { type: 'choi-lai' }
  | { type: 'mua-ao'; outfit: string } | { type: 'mac-ao'; outfit: string };

const freshBoil = (): Boil => ({ fire: BOIL.fireStart, water: BOIL.waterStart, cooked: 0, time: 0, good: 0, carry: null });
const freshRound = () => ({ step: 'gap-ong' as Step, picked: [], bag: {}, chicken: 'chua' as const, layers: [], mistakes: 0, boil: freshBoil(), stars: 0 });

export const newPlayer = (id: string): PlayerState =>
  ({ version: 1, id, coins: 0, bestStars: 0, rounds: 0, outfit: FIRST_OUTFIT, owned: [FIRST_OUTFIT], village: newVillage(), hoi: newHoi(), rong: newRong(), ...freshRound() });

export const riddleOf = (s: PlayerState) => RIDDLES[s.rounds % RIDDLES.length];
export const has = (s: PlayerState, item: Item) => (s.bag[item] ?? 0) >= NEEDS.find((n) => n.item === item)!.count;
const hasAll = (s: PlayerState) => NEEDS.every((n) => has(s, n.item));

/** Số xu được mua áo: luôn chừa tiền mua thịt, để không ai kẹt giữa nhiệm vụ. */
export const spendable = (s: PlayerState) => s.coins - (has(s, 'thit') ? 0 : MEAT_PRICE);

/** Chạy một lệnh. Trả về false nếu lệnh không hợp lệ, khi đó trạng thái giữ nguyên. */
export function apply(s: PlayerState, c: Command): boolean {
  const gathering = s.step === 'nguyen-lieu';
  const give = (item: Item) => {
    s.bag[item] = (s.bag[item] ?? 0) + 1;
    if (hasAll(s)) s.step = 'goi-banh';
    return true;
  };
  switch (c.type) {
    case 'bat-dau':
      if (s.step !== 'gap-ong') return false;
      s.step = 'nguyen-lieu';
      return true;
    case 'hai-la':
      if (!gathering || has(s, 'la-dong') || s.picked.includes(c.id)) return false;
      s.picked.push(c.id);
      return give('la-dong');
    case 'tra-loi':
      return gathering && !has(s, 'gao-nep') && c.option === riddleOf(s).answer && give('gao-nep');
    case 'nhan-bat-ga':
      if (!gathering || s.chicken !== 'chua') return false;
      s.chicken = 'dang-bat';
      return true;
    case 'bat-ga':
      if (s.chicken !== 'dang-bat') return false;
      s.chicken = 'da-bat';
      return true;
    case 'nhan-dau':
      return gathering && s.chicken === 'da-bat' && !has(s, 'dau-xanh') && give('dau-xanh');
    case 'mua-thit':
      if (!gathering || has(s, 'thit') || s.coins < MEAT_PRICE) return false;
      s.coins -= MEAT_PRICE;
      return give('thit');
    case 'goi':
      if (s.step !== 'goi-banh') return false;
      if (WRAP_ORDER[s.layers.length] !== c.layer) { s.mistakes++; return false; }
      s.layers.push(c.layer);
      if (s.layers.length === WRAP_ORDER.length) { s.step = 'canh-lua'; s.boil = freshBoil(); s.village.clock = 20; }
      return true;
    case 'lay-cui': case 'lay-nuoc': {
      if (s.step !== 'canh-lua') return false;
      const kind = c.type === 'lay-cui' ? 'cui' : 'nuoc', count = kind === 'cui' ? BOIL.carryWood : 1;
      if (s.boil.carry?.kind === kind && s.boil.carry.count === count) return false;
      s.boil.carry = { kind, count };
      return true;
    }
    case 'cham-noi': {
      const b = s.boil;
      if (s.step !== 'canh-lua' || !b.carry) return false;
      if (b.carry.kind === 'cui') b.fire = Math.min(100, b.fire + BOIL.perWood);
      else b.water = Math.min(100, b.water + BOIL.perWater);
      if (--b.carry.count <= 0) b.carry = null;
      return true;
    }
    case 'don-giao-thua':
      if (s.step !== 'giao-thua') return false;
      s.step = 'xong';
      s.village.clock = 0;
      s.village.days++;
      s.rounds++;
      s.bestStars = Math.max(s.bestStars, s.stars);
      s.coins += lixi(s.stars);
      return true;
    case 'choi-lai':
      if (s.step !== 'xong') return false;
      Object.assign(s, freshRound());
      return true;
    case 'mua-ao': {
      if (!Object.hasOwn(PRICES, c.outfit) || s.owned.includes(c.outfit) || spendable(s) < PRICES[c.outfit]) return false;
      const price = PRICES[c.outfit];
      s.coins -= price;
      s.rong.tu.mac = null;
      s.owned.push(c.outfit);
      s.outfit = c.outfit;
      return true;
    }
    case 'mac-ao':
      if (!s.owned.includes(c.outfit) || (s.outfit === c.outfit && !s.rong.tu.mac)) return false;
      s.rong.tu.mac = null;
      s.outfit = c.outfit;
      return true;
    case 'nhan-ca': case 'bat-ca': case 'bo-ca': case 'tha-ca': case 'mua-lan': {
      const gain = applyHoi(s.hoi, c, s.village.days);
      if (gain === null) return false;
      s.coins += gain;
      if (c.type === 'tha-ca') s.coins += addStamp(s.village, 'ca-chep');
      if (c.type === 'mua-lan' && gain) s.coins += addStamp(s.village, 'mua-lan');
      return true;
    }
    default: {
      if (RONG_TYPES.has(c.type)) {
        const gain = applyRong(s.rong, c as RongCommand, { coins: s.coins, spendable: Math.max(0, spendable(s)) });
        if (gain === null) return false;
        s.coins += gain;
        return true;
      }
      const gain = applyVillage(s.village, c as VillageCommand, { coins: s.coins, spendable: spendable(s) });
      if (gain === null) return false;
      s.coins += gain;
      return true;
    }
  }
}


export const lixi = (stars: number) => LIXI.base + stars * LIXI.perStar;

/** Nồi đang sôi khi còn đủ lửa và đủ nước. */
export const boiling = (b: Boil) => b.fire >= BOIL.fireLow && b.water >= BOIL.waterLow;

/** Thời gian trôi khi đang canh nồi bánh. Trả về true đúng lúc bánh vừa chín. */
export function tick(s: PlayerState, dt: number): boolean {
  if (s.step !== 'canh-lua') return false;
  const b = s.boil, hot = b.fire > BOIL.fireHigh;
  b.fire = Math.max(0, b.fire - BOIL.fireDrop * dt);
  b.water = Math.max(0, b.water - (hot ? BOIL.waterDropHot : BOIL.waterDrop) * dt);
  b.time += dt;
  if (boiling(b)) { b.cooked += dt; if (!hot) b.good += dt; }
  if (b.cooked < BOIL.cook) return false;
  s.step = 'giao-thua';
  s.stars = 1 + Number(s.mistakes === 0) + Number(b.good / b.time > 0.85);
  return true;
}

/** Đọc lại dữ liệu đã lưu; dữ liệu hỏng hoặc khác phiên bản thì bỏ qua. */
export function restore(raw: unknown, id: string): PlayerState {
  const base = newPlayer(id), r = raw as Partial<PlayerState> | null;
  if (!r || typeof r !== 'object' || r.version !== 1) return base;
  for (const k of Object.keys(base) as (keyof PlayerState)[])
    if (k !== 'id' && k !== 'village' && k !== 'hoi' && k !== 'rong' && r[k] !== undefined && r[k] !== null && typeof r[k] === typeof base[k] && Array.isArray(r[k]) === Array.isArray(base[k])) Object.assign(base, { [k]: r[k] });
  base.village = restoreVillage(r.village);
  base.hoi = restoreHoi(r.hoi);
  base.rong = restoreRong(r.rong);
  if (!Object.hasOwn(PRICES, base.outfit)) base.outfit = FIRST_OUTFIT;
  if (!Number.isFinite(base.coins) || base.coins < 0) base.coins = 0;
  // Thoát giữa lúc canh lửa thì nhóm lại bếp từ đầu.
  if (base.step === 'canh-lua') base.boil = freshBoil();
  return base;
}
