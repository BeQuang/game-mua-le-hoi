import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { BE_CUU_HO, chonNguoiKet } from '../data/cuu-lut.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { SEA } from '../data/the-gioi.ts';
import { bigHeight, isWater } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { LUT, LUT_CAO, dang, matNuoc } from './lut.ts';
import { spawnBody, stepBody } from './movement.ts';
import { addWorldCollision } from './xay-dung.ts';
import { newXe, stepXe } from './xe.ts';

const c = buildCollision(MAP); addWorldCollision(c);
afterEach(() => { LUT.up = 0; });
/** Bãi trống gần bè: đất cao chừng hai mét. */
const DAT = { x: -288, z: 24 };

test('nước nổi: chỉ dâng trong Miền Tây, thoải dần ra rìa, tắt thì hết', () => {
  assert.equal(matNuoc(-355, 20), SEA); LUT.up = LUT_CAO;
  assert.ok(matNuoc(-355, 20) > 3.2); assert.equal(dang(0, 0), 0); assert.equal(dang(380, -50), 0);
  for (let d = 100; d < 200; d += 5) assert.ok(dang(LUT.x + d, LUT.z) >= dang(LUT.x + d + 5, LUT.z));
});
test('nước lên thì bơi được trên đất, thuyền chạy qua đất; nước rút thì đứng được', () => {
  assert.ok(!isWater(DAT.x, DAT.z) && bigHeight(DAT.x, DAT.z) > 1);
  const b = { ...spawnBody(MAP), x: DAT.x, z: DAT.z, y: bigHeight(DAT.x, DAT.z) }, go = { dx: 0, dz: 0, run: false, jump: false };
  for (let i = 0; i < 30; i++) stepBody(b, go, 1 / 30, MAP, c); assert.ok(!b.swim);
  LUT.up = LUT_CAO; for (let i = 0; i < 90; i++) stepBody(b, go, 1 / 30, MAP, c); assert.ok(b.swim, 'phải nổi lên mà bơi');
  const x = newXe('xuong-cuu-ho', BE_CUU_HO.x + 10, BE_CUU_HO.z, 0, MAP); for (let i = 0; i < 120; i++) stepXe(x, { gas: 1, steer: 0, up: false, down: false }, 1 / 30, MAP, c);
  assert.ok(x.z > BE_CUU_HO.z + 25 && !isWater(x.x, x.z), `xuồng phải chạy được lên ruộng ngập, tới ${x.x | 0},${x.z | 0}`); assert.ok(Math.abs(x.y - matNuoc(x.x, x.z)) < 0.01);
  LUT.up = 0; for (let i = 0; i < 90; i++) stepBody(b, go, 1 / 30, MAP, c); assert.ok(!b.swim);
});
test('người mắc kẹt: đủ 16 nhà, không trùng, đủ ba loại', () => {
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 30; k++) { const q = chonNguoiKet(r); assert.equal(q.length, 16); assert.equal(new Set(q.map((o) => `${o.x},${o.z}`)).size, 16); assert.deepEqual([...new Set(q.map((o) => o.loai))], ['len', 'mi', 'thu']); }
});
