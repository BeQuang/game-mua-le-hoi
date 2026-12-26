import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAO_TANG, BE, HIEN_VAT, MOC, MOC_NGUOI } from '../data/bao-tang.ts';
import { layout } from './xay-dung.ts';
import { applyRong, heroOpen, newRong, phanTram, restoreRong, tienDo } from './rong.ts';

test('mỗi mục khám phá có một bệ và một hiện vật', () => {
  const n = tienDo(newRong()).length; assert.equal(HIEN_VAT.length, n); assert.equal(BE.length, n);
  for (const [i, a] of BE.entries()) { assert.ok(Math.abs(a[0]) < BAO_TANG.w / 2 - 0.9 && Math.abs(a[1]) < BAO_TANG.d / 2 - 0.9); for (const b of BE.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.6); }
  const gan = layout().items.filter((q) => q.box && !['thung-rac', 'be-trung-bay'].includes(q.m) && Math.abs(q.x - BAO_TANG.x) < 16.5 + q.box[1] / 2 && Math.abs(q.z - BAO_TANG.z) < 11.5 + q.box[1] / 2);
  assert.deepEqual(gan.map((q) => q.m), []);
});

test('lãnh thưởng theo mốc khám phá, mỗi mốc một lần', () => {
  const r = newRong(), tien = { coins: 0, spendable: 0 }; assert.equal(applyRong(r, { type: 'moc', i: 0 }, tien), null); assert.equal(applyRong(r, { type: 'moc', i: 99 }, tien), null);
  r.moc.push(0); assert.equal(phanTram(r) < MOC[0].p, true); assert.equal(applyRong(r, { type: 'moc', i: 0 }, tien), null);
  assert.ok(!heroOpen(r, 'su-gia')); r.moc.push(MOC_NGUOI); assert.ok(heroOpen(r, 'su-gia')); assert.deepEqual(restoreRong({ moc: [0, 3, 3, 88, 'x'] }).moc, [0, 3]);
});
