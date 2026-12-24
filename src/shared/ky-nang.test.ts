import assert from 'node:assert/strict';
import test from 'node:test';
import { BAC, bacCua, canDiem, KY_NANG } from '../data/ky-nang.ts';
import { TRUYEN } from '../data/cot-truyen.ts';
import { applyRong, newRong, restoreRong, tripPay } from './rong.ts';

test('kỹ năng lên bậc dần, không vượt bậc mười, lưu rồi mở lại vẫn còn', () => {
  const r = newRong(), m = { coins: 0, spendable: 0 };
  for (const k of KY_NANG) { for (let b = 1; b < BAC; b++) assert.ok(canDiem(k.id, b + 1) > canDiem(k.id, b)); assert.equal(bacCua(r.nang, k.id), 0); }
  assert.equal(applyRong(r, { type: 'luyen', id: 'lai', n: -5 }, m), null); assert.equal(applyRong(r, { type: 'luyen', id: 'lai', n: 1e9 }, m), null); assert.equal(applyRong(r, { type: 'luyen', id: 'la' as never, n: 5 }, m), null);
  for (let i = 0; i < 400; i++) applyRong(r, { type: 'luyen', id: 'kheo', n: 2000 }, m);
  assert.equal(bacCua(r.nang, 'kheo'), BAC); assert.equal(bacCua(restoreRong(JSON.parse(JSON.stringify(r))).nang, 'kheo'), BAC); assert.deepEqual(restoreRong({ ...newRong(), nang: { xx: 5, bay: 'a' } } as never).nang, {});
  assert.ok(tripPay(r, 'cho-khach', 900, 1) > tripPay(newRong(), 'cho-khach', 900, 1));
});
test('xe được tặng trong cốt truyện không mất khi mở lại game', () => {
  const r = newRong(); for (const q of TRUYEN) if (q.xe) r.cars.push(q.xe); r.cars = [...new Set(r.cars)];
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).cars, r.cars);
});
