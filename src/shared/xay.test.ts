import assert from 'node:assert/strict';
import test from 'node:test';
import { bigHeight } from './dia-hinh.ts';
import { newRong, applyRong, restoreRong } from './rong.ts';
import { DAT, MAU_NHA, MON_XAY, XAY_MAX, giaXay, goi, hopLe, mo, toaDo, vienMau, type Vien } from './xay.ts';

const giau = { coins: 9999, spendable: 9999 };
test('gói và mở viên xây giữ nguyên mọi thông tin, mã hỏng thì bỏ qua', () => {
  const ds: Vien[] = MON_XAY.map((_, m) => ({ m, x: 40 + m, z: 90 - m, y: m % 41, r: m % 8, c: (m * 3) % 8 })); assert.ok(ds.every(hopLe)); assert.deepEqual(mo(goi(ds)), ds); assert.equal(goi(ds).length, ds.length * 6);
  assert.deepEqual(mo('!!!!!!'), []); assert.deepEqual(mo(7), []); assert.ok(mo('_'.repeat(6000)).length === 0); assert.equal(new Set(MON_XAY.map((q) => q.id)).size, MON_XAY.length); assert.ok(MON_XAY.length <= 128);
});
test('xây tốn xu, dỡ lấy lại đủ, không quá số viên, lưu rồi mở lại vẫn còn', () => {
  const r = newRong(), v: Vien = { m: 0, x: 63, z: 63, y: 0, r: 0, c: 1 }; assert.equal(applyRong(r, { type: 'xay', ds: [v] }, giau), -MON_XAY[0].gia); assert.equal(applyRong(r, { type: 'xay', ds: [v] }, giau), null); assert.equal(applyRong(r, { type: 'xay', ds: [{ ...v, y: 6 }] }, { coins: 0, spendable: 0 }), null);
  for (const q of MAU_NHA) { const ds = vienMau(q.id, 63, 63)!; assert.ok(ds, q.id); assert.equal(applyRong(r, { type: 'xay', ds }, giau), -giaXay(ds)); } assert.equal(vienMau('choi', 3, 63), null);
  const cu = mo(r.dat).length; assert.equal(applyRong(r, { type: 'pha', i: 0 }, giau), MON_XAY[0].gia); assert.equal(mo(r.dat).length, cu - 1); assert.equal(restoreRong(JSON.parse(JSON.stringify(r))).dat, r.dat);
  const tong = giaXay(mo(r.dat)); assert.equal(applyRong(r, { type: 'don-dat' }, giau), tong); assert.equal(r.dat, ''); for (let i = 0; i < XAY_MAX + 5; i++) applyRong(r, { type: 'xay', ds: [{ ...v, x: 30 + (i % 60), z: 50 + Math.floor(i / 60) }] }, giau); assert.equal(mo(r.dat).length, XAY_MAX);
});
test('bãi đất bằng phẳng', () => { for (let a = 0; a < 40; a++) for (const d of [0, 10, 20, 30]) assert.ok(Math.abs(bigHeight(DAT.x + Math.sin(a) * d, DAT.z + Math.cos(a) * d) - DAT.y) < 0.12); assert.deepEqual(toaDo({ m: 0, x: 63, z: 63, y: 2, r: 2, c: 0 }), [DAT.x, DAT.y + 1, DAT.z, Math.PI / 2]); });
