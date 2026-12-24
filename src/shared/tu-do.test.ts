import assert from 'node:assert/strict';
import test from 'node:test';
import { DO_MOI, KHO, NGAN, TIEM_AO, TONG_DO, docBo } from '../data/tu-do.ts';
import { roadGap } from './dia-hinh.ts';
import { applyRong, coDo, newRong, restoreRong } from './rong.ts';

const co = (n: number) => ({ coins: n, spendable: n });
test('tủ đồ: phải mua mới mặc được, mua một lần là của mình', () => {
  const r = newRong(), bo = { ...DO_MOI, kinh: 'ram' };
  assert.equal(applyRong(r, { type: 'mac-do', bo }, co(0)), null);
  assert.equal(applyRong(r, { type: 'mua-do', ngan: 'kinh', id: 'ram' }, co(14)), null);
  assert.equal(applyRong(r, { type: 'mua-do', ngan: 'kinh', id: 'ram' }, co(15)), -15);
  assert.equal(applyRong(r, { type: 'mua-do', ngan: 'kinh', id: 'ram' }, co(99)), null);
  assert.ok(coDo(r, 'kinh', 'ram') && !coDo(r, 'kinh', 'sao') && coDo(r, 'kinh', ''));
  r.hero = 'teo'; assert.equal(applyRong(r, { type: 'mac-do', bo }, co(0)), 0); assert.equal(r.hero, 'minh'); assert.equal(r.tu.mac!.kinh, 'ram');
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).tu, r.tu);
  assert.equal(restoreRong({ ...r, tu: { co: ['kinh:xx', 'zz:1', 5, 'mu:non'], mac: { ...bo } } } as never).tu.mac, null);
});
test('tủ đồ: dữ liệu lạ từ máy khác không làm hỏng, mọi món đều có trong kho', () => {
  assert.equal(docBo('x'), null);
  assert.deepEqual(docBo({ ao: '__proto__', mu: 5, c: [99, -1, 'x', 3] }), { ...DO_MOI, c: [5, 11, 9, 3, 0, 0, 1] });
  for (const n of NGAN) assert.equal(new Set(KHO[n].mon.map((q) => q.id)).size, KHO[n].mon.length);
  assert.ok(TONG_DO > 25);
  for (const [x, z] of TIEM_AO) assert.ok(roadGap(x, z) > 4, `${x},${z}`);
});
