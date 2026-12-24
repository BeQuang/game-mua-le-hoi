import assert from 'node:assert/strict';
import test from 'node:test';
import { BAN_THAN, TIM_DAY, TIM_NHO } from '../data/ban-than.ts';
import { VAI } from '../data/cot-truyen.ts';
import { TRO_CHOI } from '../data/rong.ts';
import { Collision } from './Collision.ts';
import { bigHeight, isWater } from './dia-hinh.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

test('mười người bạn đều có vai, đứng chỗ trống, mỗi người thích hai chỗ', () => {
  const c = new Collision(); addWorldCollision(c);
  for (const b of BAN_THAN) { assert.ok(VAI[b.ten], b.ten); const [x, z] = b.at, [a, d] = c.resolve(x, z, 0.6, bigHeight(x, z)); assert.ok(!isWater(x, z) && Math.hypot(a - x, d - z) < 0.6, `${b.ten} vướng ở ${x}, ${z}: ${a}, ${d}`); assert.equal(b.di.length, 5); assert.equal(b.di.filter((q) => q[1]).length, 2); for (const [g] of b.di) assert.ok(TRO_CHOI[g], `${b.ten}: ${g}`); for (const h of b.hoi) assert.equal(h.chon.filter((q) => q[2]).length, 1); }
});
test('làm quen, hỏi thăm mỗi ngày một lần, đủ thân mới nhờ được và phải chờ', () => {
  const r = newRong(), m = { coins: 0, spendable: 0 }, lam = (c: Parameters<typeof applyRong>[1]) => applyRong(r, c, m);
  assert.equal(lam({ type: 'tham-ban', id: 'di-tu', hop: true }), null); assert.equal(lam({ type: 'ket-ban', id: 'ai-do' }), null); assert.equal(lam({ type: 'ket-ban', id: 'di-tu' }), 0); assert.equal(lam({ type: 'ket-ban', id: 'di-tu' }), null);
  assert.equal(lam({ type: 'tham-ban', id: 'di-tu', hop: true }), 0); assert.equal(lam({ type: 'tham-ban', id: 'di-tu', hop: true }), null); assert.equal(r.than['di-tu'], 1); assert.equal(lam({ type: 'nho-ban', id: 'di-tu' }), null);
  while (r.than['di-tu'] < TIM_NHO) assert.ok(lam({ type: 'di-choi', id: 'di-tu', hop: true })! > 0); r.time = 5000; assert.equal(lam({ type: 'nho-ban', id: 'di-tu' }), 16); assert.equal(lam({ type: 'nho-ban', id: 'di-tu' }), null); r.time += 700; assert.equal(lam({ type: 'nho-ban', id: 'di-tu' }), 16);
  let to = 0; while (r.than['di-tu'] < TIM_DAY) to = lam({ type: 'di-choi', id: 'di-tu', hop: false })!; assert.ok(to > 50); assert.ok(lam({ type: 'di-choi', id: 'di-tu', hop: true })! < 30);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).than, r.than); assert.deepEqual(restoreRong({ than: { x: 3, teo: 99 } }).than, { teo: TIM_DAY }); assert.ok(!heroOpen(r, 'quen-pho'));
});
