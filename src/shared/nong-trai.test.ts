import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOM, BOM_GIA, CAN, CAY, CHO, cayOf, GIENG, giaNong, heGia, LUONG } from '../data/nong-trai.ts';
import { Collision } from './Collision.ts';
import { bigHeight } from './dia-hinh.ts';
import { conOf, khatOf, lonOf, restoreVuon } from './nong-trai.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

const giau = { coins: 9999, spendable: 9999 };
test('Nông trại: gieo, khát nước thì ngừng lớn, tưới thì lớn tiếp, chín thì gặt và bán', () => {
  const r = newRong(), v = r.vuon, c = cayOf('ca-chua')!;
  assert.equal(applyRong(r, { type: 'gieo', o: 0, c: 'ca-chua' }, giau), -c.giong); assert.equal(applyRong(r, { type: 'gieo', o: 0, c: 'rau' }, giau), null); assert.equal(applyRong(r, { type: 'gieo', o: 7, c: 'rau' }, giau), null);
  assert.equal(applyRong(r, { type: 'gieo', o: 1, c: 'rau' }, { coins: 0, spendable: 0 }), null);
  r.time += c.lon; assert.ok(khatOf(v, v.o[0]!, r.time)); assert.equal(lonOf(v, v.o[0]!, r.time), 0.5); assert.equal(applyRong(r, { type: 'gat', o: 0, vang: false }, giau), null);
  assert.equal(applyRong(r, { type: 'tuoi', o: 0 }, giau), 0); assert.equal(conOf(v, v.o[0]!, r.time), c.lon / 2); r.time += c.lon / 2; assert.equal(lonOf(v, v.o[0]!, r.time), 1);
  assert.equal(applyRong(r, { type: 'tuoi', o: 0 }, giau), null); assert.equal(applyRong(r, { type: 'gat', o: 0, vang: true }, giau), 0); assert.equal(v.kho['ca-chua'], 3);
  assert.equal(applyRong(r, { type: 'ban-nong', c: 'ca-chua', cho: true }, giau), 3 * giaNong(r.ngay.d, 'ca-chua', true)); assert.equal(applyRong(r, { type: 'ban-nong', c: 'ca-chua', cho: true }, giau), null);
});
test('Nông trại: mở luống, máy bơm khỏi tưới, lưu rồi mở lại vẫn đúng', () => {
  const r = newRong(); while (r.vuon.mo < LUONG.length) assert.ok(applyRong(r, { type: 'mo-luong' }, giau)! < 0); assert.equal(applyRong(r, { type: 'mo-luong' }, giau), null);
  applyRong(r, { type: 'gieo', o: 11, c: 'rau' }, giau); assert.equal(applyRong(r, { type: 'mua-bom' }, giau), -BOM_GIA); r.time += cayOf('rau')!.lon; assert.equal(lonOf(r.vuon, r.vuon.o[11]!, r.time), 1);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).vuon, r.vuon); assert.equal(restoreVuon({ mo: 99, o: [{ c: 'x' }], kho: { rau: -4, la: 3 } } as never).mo, 12); assert.deepEqual(restoreVuon({ kho: { rau: 1.5 } } as never).kho, {});
  assert.ok(!heroOpen(r, 'lao-nong')); r.vuon.gat = 25; assert.ok(heroOpen(r, 'lao-nong'));
});
test('Nông trại: trồng cây nào cũng có lời, giá chợ trong khoảng, chỗ đứng không vướng', () => {
  for (const c of CAY) { let s = 0; for (let d = 0; d < 60; d++) { const k = heGia(d, c.id); assert.ok(k >= 0.7 && k <= 1.5); s += giaNong(d, c.id, false); } assert.ok(s / 60 > c.giong * 1.4, c.id); }
  const q = new Collision(); addWorldCollision(q);
  for (const [x, z] of [...LUONG, [CAN.x, CAN.z - 1.8], [CHO.x, CHO.z], [GIENG.x, GIENG.z + 2], [BOM.x, BOM.z + 1.6]] as [number, number][]) { const y = bigHeight(x, z), [a, b] = q.resolve(x, z, 0.45, y + 0.4); assert.ok(y > 0.5, `${x} ${z} thấp`); assert.ok(Math.hypot(a - x, b - z) < 0.05, `${x} ${z} vướng`); }
});
