import assert from 'node:assert/strict';
import test from 'node:test';
import { Collision } from './Collision.ts';
import { bigHeight, isWater, roadGap } from './dia-hinh.ts';
import { applyRong, heroOpen, newRong } from './rong.ts';
import { BAI, CHUONG, DIA_BAY_DIEM, THU_LAC, diemThu, haXuong, rongTia, trongChuong } from './tia-hut.ts';
import { TRUYEN } from '../data/cot-truyen.ts';
import { addWorldCollision } from './xay-dung.ts';

test('thú đi lạc đứng chỗ trống trên cạn, ngoài chuồng, chuồng và bãi đáp bằng phẳng', () => {
  const c = new Collision(); addWorldCollision(c);
  for (const t of THU_LAC) {
    assert.ok(!isWater(t.x, t.z) && !trongChuong(t.x, t.z) && roadGap(t.x, t.z) > 2, `${t.loai} ${t.x}`);
    const [x, z] = c.resolve(t.x, t.z, 1, bigHeight(t.x, t.z)); assert.ok(Math.hypot(x - t.x, z - t.z) < 0.1, `${t.loai} vướng ở ${t.x}, ${t.z}`);
  }
  for (const o of [BAI, CHUONG]) for (let a = 0; a < 6; a++) assert.ok(Math.abs(bigHeight(o.x + Math.sin(a) * 7, o.z + Math.cos(a) * 7) - bigHeight(o.x, o.z)) < 0.6);
  assert.ok(Math.hypot(BAI.x - CHUONG.x, BAI.z - CHUONG.z) > CHUONG.r + 5);
});
test('đưa đủ đàn thì được đĩa bay, tia rộng dần xuống đất', () => {
  const all = THU_LAC.map((_, i) => i), r = newRong(), tien = { coins: 0, spendable: 0 };
  assert.ok(diemThu(all, 0) >= DIA_BAY_DIEM && diemThu(all, 60) > diemThu(all, 0) && diemThu([0, 1], 60) === diemThu([0, 1], 0));
  assert.ok(rongTia(0) < rongTia(5) && rongTia(5) < rongTia(9) && rongTia(9) === rongTia(30));
  let y = 20; for (let i = 0; i < 400; i++) y = haXuong(y, 2, 1 / 60); assert.equal(y, 2);
  applyRong(r, { type: 'tro-choi', id: 'tia-hut', score: 40 }, tien); assert.ok(!r.cars.includes('dia-bay'));
  applyRong(r, { type: 'tro-choi', id: 'tia-hut', score: diemThu(all, 10) }, tien); assert.ok(r.cars.includes('dia-bay') && !heroOpen(r, 'ti-sao'));
  r.story = [TRUYEN.length, 0]; assert.ok(heroOpen(r, 'ti-sao'));
});
