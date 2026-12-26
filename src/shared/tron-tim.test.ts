import assert from 'node:assert/strict';
import test from 'node:test';
import { BAI_ROM, DO_VAT, TIM, bayDo } from '../data/tron-tim.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { isWater, roadGap } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { addWorldCollision } from './xay-dung.ts';

test('bãi trốn tìm: đủ đồ, không chồng nhau, không đè lên nhà hay đường, máy nào cũng bày giống nhau', () => {
  const a = bayDo(), c = buildCollision(MAP); addWorldCollision(c);
  assert.deepEqual(a, bayDo()); assert.ok(a.length >= 30, `chỉ bày được ${a.length}`); assert.equal(new Set(a.map((q) => q.i)).size, DO_VAT.length);
  for (const q of a) { assert.ok(Math.hypot(q.x - BAI_ROM.x, q.z - BAI_ROM.z) < BAI_ROM.r); assert.ok(!isWater(q.x, q.z) && roadGap(q.x, q.z) > 0.5, `${q.x},${q.z}`); for (const o of a) assert.ok(o === q || Math.hypot(o.x - q.x, o.z - q.z) >= 2.5); }
  const chan = a.filter((q) => { const [x, z] = c.resolve(q.x, q.z, DO_VAT[q.i].to, 3); return Math.hypot(x - q.x, z - q.z) > 0.6; }); assert.ok(chan.length < 4, `${chan.length} món đè lên vật khác`);
  assert.ok(TIM.nguoi < a.length / 3);
});
