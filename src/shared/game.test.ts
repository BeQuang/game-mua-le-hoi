import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOIL, MEAT_PRICE, NEEDS, PRICES, VILLAGERS, WRAP_ORDER } from '../data/tet.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { apply, boiling, newPlayer, restore, riddleOf, tick, type PlayerState } from './game.ts';
import { groundHeight } from './terrain.ts';

function gathered(): PlayerState {
  const s = newPlayer('a');
  apply(s, { type: 'bat-dau' });
  for (let i = 0; i < 5; i++) apply(s, { type: 'nhat-xu', id: `xu-${i}` });
  for (let i = 0; i < NEEDS[0].count; i++) assert.ok(apply(s, { type: 'hai-la', id: `la-${i}` }));
  assert.ok(apply(s, { type: 'tra-loi', option: riddleOf(s).answer }));
  assert.ok(!apply(s, { type: 'nhan-dau' }), 'chưa bắt gà thì chưa có đậu');
  assert.ok(apply(s, { type: 'nhan-bat-ga' }) && apply(s, { type: 'bat-ga' }) && apply(s, { type: 'nhan-dau' }));
  assert.ok(apply(s, { type: 'mua-thit' }));
  return s;
}

/** Người chơi canh nồi: thấy thiếu gì thì đi lấy, mỗi chuyến mất `trip` giây. */
function cook(s: PlayerState, trip: number) {
  for (let t = 0; t < 600; t++) {
    const b = s.boil;
    if (b.fire < 50) apply(s, { type: 'lay-cui' }); else if (b.water < 45) apply(s, { type: 'lay-nuoc' });
    for (let i = 0; i < (b.carry ? trip : 1) * 10; i++) if (tick(s, 0.1)) return b.time;
    while (b.carry) apply(s, { type: 'cham-noi' });
  }
  throw new Error('bánh không bao giờ chín');
}

test('chơi trọn một lượt, đạt ba sao và nhận lì xì', () => {
  const s = gathered();
  assert.equal(s.step, 'goi-banh');
  for (const layer of WRAP_ORDER) assert.ok(apply(s, { type: 'goi', layer }));
  assert.equal(s.step, 'canh-lua');
  const time = cook(s, 6);
  assert.ok(time < 75, `nấu mất ${time} giây`);
  assert.equal(s.stars, 3);
  const before = s.coins;
  assert.ok(apply(s, { type: 'don-giao-thua' }) && s.coins > before);
  assert.ok(!apply(s, { type: 'don-giao-thua' }), 'không nhận lì xì hai lần');
  assert.ok(apply(s, { type: 'choi-lai' }));
  assert.equal(s.step, 'gap-ong');
  assert.equal(s.bestStars, 3);
});

test('gói sai lớp thì mất sao nhưng vẫn chơi tiếp được', () => {
  const s = gathered();
  assert.ok(!apply(s, { type: 'goi', layer: 'thit' }));
  for (const layer of WRAP_ORDER) apply(s, { type: 'goi', layer });
  cook(s, 6);
  assert.equal(s.stars, 2);
});

test('bỏ mặc nồi thì bếp nguội, quay lại vẫn nấu tiếp được', () => {
  const s = gathered();
  for (const layer of WRAP_ORDER) apply(s, { type: 'goi', layer });
  for (let i = 0; i < 1200; i++) tick(s, 0.1);
  assert.ok(!boiling(s.boil) && s.boil.cooked < BOIL.cook);
  cook(s, 6);
  assert.equal(s.step, 'giao-thua');
});

test('không nhặt trùng, không mua khi thiếu xu', () => {
  const s = newPlayer('a');
  assert.ok(apply(s, { type: 'nhat-xu', id: 'xu-1' }) && !apply(s, { type: 'nhat-xu', id: 'xu-1' }));
  assert.equal(s.coins, 1);
  assert.ok(!apply(s, { type: 'mua-ao', outfit: 'thai' }) && !apply(s, { type: 'mac-ao', outfit: 'thai' }));
  assert.ok(!apply(s, { type: 'mua-ao', outfit: 'constructor' }));
  s.coins = PRICES.thai;
  assert.ok(!apply(s, { type: 'mua-ao', outfit: 'thai' }), 'phải chừa tiền mua thịt');
  s.coins += MEAT_PRICE;
  assert.ok(apply(s, { type: 'mua-ao', outfit: 'thai' }));
  assert.deepEqual([s.coins, s.outfit], [MEAT_PRICE, 'thai']);
});

test('lưu rồi tải lại giữ nguyên tiến độ, dữ liệu hỏng thì bắt đầu mới', () => {
  const s = gathered();
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)), 'a'), s);
  for (const bad of [null, 3, 'x', {}, { version: 9 }, { version: 1, coins: 'nhiều', owned: {}, outfit: 'khong-co' }]) assert.deepEqual(restore(bad, 'a'), newPlayer('a'));
});

test('mọi đồ vật và dân làng nằm ở chỗ đi tới được', () => {
  const t = MAP.tet;
  const spots: [string, number, number][] = [
    ...MAP.coins.map(([x, z], i): [string, number, number] => [`xu ${i}`, x, z]),
    ...t.leaves.map(([x, z], i): [string, number, number] => [`lá ${i}`, x, z]),
    ...VILLAGERS.map((v): [string, number, number] => [v.name, v.x, v.z]),
  ];
  for (const [name, x, z] of spots) {
    assert.ok(groundHeight(MAP, x, z) > -1.3, `${name} nằm quá sâu dưới nước`);
    for (const h of [...MAP.houses.map((h) => ({ ...h, w: 8.6, d: 6.8 })), { ...MAP.dinh, w: 16, d: 9.4 }]) {
      const side = Math.abs(Math.sin(h.ry)) > 0.5, w = side ? h.d : h.w, d = side ? h.w : h.d;
      assert.ok(Math.abs(x - h.x) > w / 2 + 0.3 || Math.abs(z - h.z) > d / 2 + 0.3, `${name} nằm trong nhà`);
    }
  }
});
