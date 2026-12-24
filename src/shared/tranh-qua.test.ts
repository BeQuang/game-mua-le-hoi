import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIEM_QUA, SAN_QUA, SO_QUA, TQ, caoQua, goi, moGoi, rai } from './tranh-qua.ts';
import { bigHeight } from './dia-hinh.ts';
import { layout } from './xay-dung.ts';

test('quà rơi giống nhau ở mọi máy và nằm trong sân', () => {
  for (const n of [1, 2, 50]) {
    const a = rai(n); assert.deepEqual(a, rai(n)); assert.equal(a.length, SO_QUA);
    for (const q of a) { assert.ok(Math.hypot(q.x - SAN_QUA.x, q.z - SAN_QUA.z) < SAN_QUA.r); assert.ok(bigHeight(q.x, q.z) > 2); assert.equal(caoQua(q, q.t + TQ.roi + 1), 0); assert.equal(caoQua(q, q.t - 0.1), null); }
    assert.ok(a.at(-1)!.t + TQ.roi < TQ.giay); assert.ok(a.filter((q) => q.loai === 'vang').length >= 3); assert.ok(a.reduce((s, q) => s + Math.max(0, DIEM_QUA[q.loai]), 0) > 60);
  }
  assert.notDeepEqual(rai(1), rai(2));
});
test('gói quà đã nhặt gửi đi rồi mở ra vẫn y nguyên', () => { const s = new Set([0, 4, 5, 17, SO_QUA - 1]); assert.deepEqual([...moGoi(goi(s))].sort((a, b) => a - b), [...s]); assert.equal(moGoi('!!~zz'.repeat(99)).size <= SO_QUA + 5, true); });
test('sân nhặt quà trống trải', () => { assert.deepEqual(layout().items.filter((q) => (q.box || q.round) && Math.hypot(q.x - SAN_QUA.x, q.z - SAN_QUA.z) < SAN_QUA.r).map((q) => q.m), []); });
