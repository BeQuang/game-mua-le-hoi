import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAO_CAT, DOT, GOC_VIT } from '../data/vit-vang.ts';
import { Collision } from './Collision.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

const tien = { coins: 0, spendable: 0 };
test('Băng Vịt Vàng: giành lại từng góc, đủ tám góc thì có Xe Vịt và nhân vật mới', () => {
  const r = newRong(); assert.equal(applyRong(r, { type: 'giai-phong', id: 'x' }, tien), null); let xu = 0;
  for (const g of GOC_VIT) { assert.ok(!r.cars.includes('xe-vit')); xu += applyRong(r, { type: 'giai-phong', id: g.id }, tien)!; assert.equal(applyRong(r, { type: 'giai-phong', id: g.id }, tien), null); }
  assert.ok(xu >= GOC_VIT.reduce((s, g) => s + g.xu, 0)); assert.ok(r.cars.includes('xe-vit') && heroOpen(r, 'dai-ca-vit'));
  const q = restoreRong(JSON.parse(JSON.stringify(r))); assert.deepEqual(q.pho, r.pho); assert.ok(q.cars.includes('xe-vit')); assert.deepEqual(restoreRong({ pho: ['cang', 'cang', 'la'] }).pho, ['cang']);
});
test('Băng Vịt Vàng: chỗ đấu bằng phẳng, thoáng, không nằm trên đường', () => {
  const c = new Collision(); addWorldCollision(c); assert.equal(new Set(GOC_VIT.map((g) => g.id)).size, GOC_VIT.length);
  for (const g of GOC_VIT) {
    const y = bigHeight(g.x, g.z); let vuong = 0; assert.ok(y > 0.8 && roadGap(g.x, g.z) > 10, g.id);
    for (let i = 0; i < 24; i++) { const a = i * 0.262, r = 11, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; assert.ok(Math.abs(bigHeight(x, z) - y) < 2.6, `${g.id} dốc`); const [p, q] = c.resolve(x, z, 0.5, bigHeight(x, z) + 0.4); vuong += +(Math.hypot(p - x, q - z) > 0.05); }
    assert.ok(vuong <= 5, `${g.id} vướng ${vuong}`); assert.equal(DOT(g.kho).length, 3);
  }
  assert.ok(BAO_CAT.every(([x, z]) => Math.hypot(x, z) > 5));
});
