import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BIKE_SPEED, GOODS, KEEPERS, RESIDENTS, STAMPS, type KeeperId } from '../data/lang.ts';
import { CHATS, CLOSE, VIEC, type Outcome, type ResidentId, type Scene, type Viec, type Who } from '../data/viec.ts';
import { apply, newPlayer, restore, spendable, type PlayerState } from './game.ts';
import { priceOf, tickVillage } from './lang.ts';
import { TUNING } from './movement.ts';
import { available, choicesOf, friend, likesOf, reputation, sceneOf, viecOf } from './viec.ts';

const people = new Set<string>([...RESIDENTS, ...KEEPERS].map((p) => p.id));
const scenesOf = (s: Scene | Scene[]) => (Array.isArray(s) ? s : [s]);
/** Người chơi có đủ điều kiện nhận mọi việc. */
const ready = () => {
  const s = newPlayer('a');
  s.coins = 30;
  s.village.items = ['can-cau', 'xe-dap'];
  for (const r of RESIDENTS) s.village.friends[r.id] = 1;
  return s;
};
const wallet = (s: PlayerState) => ({ coins: s.coins, spendable: spendable(s) });

test('dữ liệu nhiệm vụ: người, bước và lời thoại đều có thật', () => {
  assert.equal(new Set(VIEC.map((q) => q.id)).size, VIEC.length);
  assert.deepEqual(RESIDENTS.map((r) => r.id).sort(), Object.keys(CHATS).sort());
  for (const q of VIEC) {
    if (q.giver) assert.ok(q.steps.moi.scenes?.[q.giver], `${q.id}: người giao không có lời mời`);
    for (const [name, step] of Object.entries(q.steps)) {
      const where = `${q.id}.${name}`, go = (to?: string) => assert.ok(!to || to === 'xong' || q.steps[to], `${where} dẫn tới bước lạ ${to}`);
      go(step.then); go(step.race?.fail); go(step.net?.win); go(step.net?.lose);
      assert.ok(step.scenes || (step.points && step.then) || step.net, `${where} không có gì để làm`);
      for (const w of step.find ?? []) assert.ok(people.has(w), `${where}: không có người ${w}`);
      if (step.auto) assert.ok(step.scenes?.[step.auto], where);
      for (const [who, list] of Object.entries(step.scenes ?? {})) for (const scene of scenesOf(list)) {
        assert.ok(people.has(who) || who === step.auto, `${where}: ${who}`);
        assert.ok(scene.lines.length && scene.choices.length && scene.choices.length <= 5, where);
        // Luôn còn ít nhất một lối đi không cần điều kiện hoặc biết trả lời khi thiếu.
        for (const c of scene.choices) for (const o of [c, c.fail] as (Outcome | undefined)[]) if (o) { go(o.go); assert.ok(o.say.length, where); for (const w of Object.keys(o.fx?.friend ?? {})) assert.ok(people.has(w), `${where}: ${w}`); }
      }
    }
  }
});

/** Đi hết mọi nhánh của một việc, trả về số xu lãi ở mỗi kết cục. */
function walk(q: Viec, days: number): number[] {
  const ends: number[] = [], start = ready(), seen = new Set<string>();
  start.village.days = days;
  start.village.pack = { 'hoa-cuc': 1, 'keo-dua': 1 };
  start.village.fish = { 'ca-ro': 3 };
  const from = start.coins, queue: [PlayerState, number][] = [[start, 0]];
  while (queue.length) {
    const [s, depth] = queue.pop()!, v = s.village, quest = v.quests[q.id], step = q.steps[quest?.step ?? 'moi'];
    if (v.done[q.id] !== undefined) { ends.push(s.coins - from); continue; }
    assert.ok(depth < 40, `${q.id} đi vòng mãi`);
    const key = JSON.stringify([quest, s.coins, v.friends, v.pack, v.fish]);
    if (seen.has(key)) continue;
    seen.add(key);
    const next = (act: (c: PlayerState) => void) => { const c = structuredClone(s); act(c); assert.ok(c.coins >= 0, `${q.id} làm âm tiền`); queue.push([c, depth + 1]); };
    if (step.points) next((c) => step.points!.forEach((_, point) => assert.ok(apply(c, { type: 'toi-diem', viec: q.id, point }), `${q.id} điểm ${point}`)));
    if (step.race) next((c) => {
      assert.equal(tickVillage(c.village, 99, false).failed, null);
      apply(c, { type: 'toi-diem', viec: q.id, point: 0 });
      assert.equal(tickVillage(c.village, step.race!.limit + 1, false).failed, q.id);
    });
    if (step.net) for (const score of [0, step.net.min]) next((c) => assert.ok(apply(c, { type: 'vao-may' }) && apply(c, { type: 'roi-may', score })));
    let ways = 0;
    for (const who of Object.keys(step.scenes ?? {}) as Who[]) for (const { option } of choicesOf(v, wallet(s), q, sceneOf(v, q, who)!)) { ways++; next((c) => assert.ok(apply(c, { type: 'chon', viec: q.id, who, option }), `${q.id} chọn ${option}`)); }
    if (step.scenes) assert.ok(ways, `${q.id}.${quest?.step}: hết đường chọn`);
  }
  return ends;
}
test('đi hết mọi nhánh của mọi việc: không kẹt, không âm tiền', () => {
  for (const q of VIEC) {
    const ends = [1, 2, 3, 4, 5, 6].flatMap((d) => walk(q, d));
    assert.ok(ends.length, `${q.id} không có kết thúc`);
    assert.ok(Math.max(...ends) > 0, `${q.id} không nhánh nào có tiền`);
  }
});

test('hết tiền, hết quà, hết cá vẫn làm xong được mọi việc', () => {
  for (const q of VIEC) {
    if (q.id === 'thach-dau') continue; // Kèo cược thì phải có vốn.
    const s = ready();
    s.coins = 0;
    const seen = new Set<string>(), queue = [s];
    let done = false;
    while (queue.length && !done) {
      const cur = queue.pop()!, v = cur.village, step = q.steps[v.quests[q.id]?.step ?? 'moi'];
      if (v.done[q.id] !== undefined) { done = true; break; }
      const key = JSON.stringify([v.quests[q.id], cur.coins, v.pack]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (step.points) { const c = structuredClone(cur); step.points.forEach((_, point) => apply(c, { type: 'toi-diem', viec: q.id, point })); queue.push(c); }
      for (const who of Object.keys(step.scenes ?? {}) as Who[]) for (const { option } of choicesOf(v, wallet(cur), q, sceneOf(v, q, who)!)) { const c = structuredClone(cur); apply(c, { type: 'chon', viec: q.id, who, option }); queue.push(c); }
    }
    assert.ok(done, `${q.id} kẹt khi trắng tay`);
  }
});

test('nhận việc: mỗi ngày một lần, việc một lần thì thôi, việc lớn cần uy tín, đua cần xe', () => {
  const s = newPlayer('a'), v = s.village, lua = viecOf('gat-lua')!;
  const take = (id: string, who: Who, option: number) => apply(s, { type: 'chon', viec: id, who, option });
  assert.ok(!available(v, viecOf('doi-lan')!) && !available(v, viecOf('dua-xe')!));
  assert.ok(!take('dua-xe', 'hung', 0) && !take('gat-lua', 'hung', 0) && !take('gat-lua', 'bac-nam', 9));
  assert.ok(take('gat-lua', 'bac-nam', 0) && !available(v, lua));
  assert.equal(v.track, 'gat-lua');
  assert.ok(apply(s, { type: 'toi-diem', viec: 'gat-lua', point: 3 }) && !apply(s, { type: 'toi-diem', viec: 'gat-lua', point: 3 }) && !apply(s, { type: 'toi-diem', viec: 'gat-lua', point: 99 }));
  for (let point = 0; point < 8; point++) apply(s, { type: 'toi-diem', viec: 'gat-lua', point });
  assert.ok(take('gat-lua', 'bac-nam', 0));
  assert.deepEqual([s.coins, friend(v, 'bac-nam'), v.finished, v.track], [6, 1, 1, '']);
  assert.ok(!available(v, lua));
  v.days++;
  assert.ok(available(v, lua));
  // Bỏ việc được, trừ việc đã dính vào.
  take('gat-lua', 'bac-nam', 0);
  assert.ok(apply(s, { type: 'bo-viec', viec: 'gat-lua' }) && !v.quests['gat-lua']);
  apply(s, { type: 'toi-diem', viec: 'vi-roi', point: 0 });
  assert.ok(!apply(s, { type: 'bo-viec', viec: 'vi-roi' }) && take('vi-roi', 'toi', 1));
  assert.ok(friend(v, 'chu-dung') < 0 && s.coins === 18);
  v.items.push('xe-may');
  assert.ok(available(v, viecOf('dua-xe')!));
  for (const r of RESIDENTS) v.friends[r.id] = 1;
  assert.ok(reputation(v) >= 12 && available(v, viecOf('doi-lan')!));
});

test('hỏi thăm và tặng quà mỗi ngày một lần; thân với chủ quán thì được giảm giá', () => {
  const s = ready(), v = s.village;
  v.friends = {};
  for (const who of Object.keys(CHATS) as ResidentId[]) assert.ok(CHATS[who].picks.length === 3 && CHATS[who].picks.some((p) => p[2] > 0), who);
  assert.ok(apply(s, { type: 'hoi-tham', who: 'tuan', pick: 0 }) && !apply(s, { type: 'hoi-tham', who: 'tuan', pick: 1 }) && !apply(s, { type: 'hoi-tham', who: 'constructor' as ResidentId, pick: 0 }));
  const gift = likesOf('pho')!, good = GOODS.find((g) => g.gift === gift)!;
  assert.ok(!apply(s, { type: 'tang-qua', who: 'pho', gift }));
  for (let i = 0; i < 2; i++) assert.ok(apply(s, { type: 'mua-mon', id: good.id }));
  assert.ok(apply(s, { type: 'tang-qua', who: 'pho', gift }) && !apply(s, { type: 'tang-qua', who: 'pho', gift }));
  assert.equal(friend(v, 'pho'), 2);
  for (const g of GOODS) {
    if (g.shop === 'noi-that') { assert.equal(priceOf(v, g), g.price); continue; }
    v.friends[g.shop as KeeperId] = CLOSE;
    const cheap = priceOf(v, g);
    v.friends[g.shop as KeeperId] = -1;
    assert.ok(cheap >= 1 && cheap <= g.price && priceOf(v, g) === g.price + 1);
  }
});

test('đua xe đạp kịp giờ và phải qua cổng đúng thứ tự', () => {
  const step = viecOf('dua-xe')!.steps.dua, pts = step.points!;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  // Đạp đều không giữ Shift, chừa phần ba thời gian để rẽ.
  assert.ok(len / (TUNING.walk * BIKE_SPEED) < step.race!.limit * 0.75, `đường đua dài ${len}`);
  const s = ready();
  assert.ok(apply(s, { type: 'chon', viec: 'dua-xe', who: 'hung', option: 0 }) && !apply(s, { type: 'toi-diem', viec: 'dua-xe', point: 1 }));
});

test('lưu và tải việc đang làm; dữ liệu việc hỏng thì bỏ', () => {
  const s = ready();
  apply(s, { type: 'chon', viec: 'gat-lua', who: 'bac-nam', option: 0 });
  apply(s, { type: 'toi-diem', viec: 'gat-lua', point: 2 });
  apply(s, { type: 'mua-mon', id: 'hoa-cuc' });
  apply(s, { type: 'hoi-tham', who: 'tuan', pick: 0 });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)), 'a'), s);
  const bad = JSON.parse(JSON.stringify(s));
  Object.assign(bad.village, { quests: { 'gat-lua': { step: 'gat', got: [0, 1, 2, 3, 4, 5, 6, 7] }, 'do-chu': { step: 'constructor' }, la: 5, 'canh-chua': { step: 'cau', score: 'x' } }, friends: { tuan: 'x', la: 3 }, pack: { 'hoa-cuc': -2, la: 1 }, track: 'la', done: 5 });
  const v = restore(bad, 'a').village;
  assert.deepEqual(Object.keys(v.quests), ['canh-chua']);
  assert.deepEqual([v.friends, v.pack], [{}, {}]);
  assert.ok(!v.track || v.quests[v.track]);
});
