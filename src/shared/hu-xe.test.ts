import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { SEA } from '../data/the-gioi.ts';
import { XE, type XeId } from '../data/xe.ts';
import { bigHeight } from './dia-hinh.ts';
import { apply, newPlayer, restore } from './game.ts';
import { bietHu, buocChim, conSuc, giaSua, giayNoi, satThuong, satThuongRoi, VOT } from './hu-xe.ts';
import { buildCollision } from './layout.ts';
import { choNgoi, TIEM_SUA } from './tiem-sua.ts';
import { addWorldCollision } from './xay-dung.ts';
import { newXe, onPavement } from './xe.ts';

test('quẹt nhẹ không sao, tông mạnh thì hư nhiều; xe tải lì hơn, xe máy dễ hư hơn', () => {
  assert.equal(satThuong('xe-con', 4), 0); assert.ok(satThuong('xe-con', 25) > 20 && satThuong('xe-con', 25) < 40);
  assert.ok(satThuong('xe-tai', 20) < satThuong('xe-con', 20) && satThuong('xe-con', 20) < satThuong('xe-tay-ga', 20));
  assert.equal(satThuongRoi('xe-con', 10), 0); assert.ok(satThuongRoi('xe-con', 20) > 10);
  for (const id of ['voi', 'ngua', 'van-truot', 'xich-lo', 'ca-no', 'may-bay'] as XeId[]) { assert.ok(!bietHu(id)); assert.equal(satThuong(id, 40), 0); }
});
test('xe hư thì chạy chậm dần, chết máy thì không chạy', () => { assert.equal(conSuc(100), 1); assert.equal(conSuc(50), 1); assert.ok(conSuc(20) < 0.8 && conSuc(1) > 0.5); assert.equal(conSuc(0), 0); });
test('tiền sửa theo mức hư và giá xe; xe chìm thì thêm tiền vớt', () => {
  assert.equal(giaSua('xe-con', 0), 0); assert.ok(giaSua('xe-con', 5) >= 1); assert.ok(giaSua('xe-the-thao', 60) > giaSua('xe-tay-ga', 60)); assert.ok(giaSua('xe-con', 100) >= giaSua('xe-con', 99) + VOT);
});
test('sửa xe: đủ tiền mới sửa, độ hư của xe riêng được lưu lại, dữ liệu lạ bị bỏ', () => {
  const s = newPlayer('a'); s.rong.cars = ['xe-con']; s.coins = 2;
  assert.ok(apply(s, { type: 'xe-hong', xe: 'xe-con', hu: 60 })); assert.ok(!apply(s, { type: 'xe-hong', xe: 'xe-tai', hu: 60 })); assert.ok(!apply(s, { type: 'xe-hong', xe: 'xe-con', hu: NaN }));
  assert.equal(restore(JSON.parse(JSON.stringify(s)), 'a').rong.hong['xe-con'], 60);
  assert.ok(!apply(s, { type: 'sua-xe', xe: 'xe-con', hu: 60 })); assert.equal(s.coins, 2);
  s.coins = 100; assert.ok(apply(s, { type: 'sua-xe', xe: 'xe-con', hu: 60 })); assert.equal(s.coins, 100 - giaSua('xe-con', 60)); assert.equal(s.rong.hong['xe-con'], undefined);
  assert.ok(!apply(s, { type: 'sua-xe', xe: 'xe-con', hu: -5 }));
  assert.deepEqual(restore({ ...JSON.parse(JSON.stringify(s)), rong: { ...s.rong, hong: { 'xe-con': 900, 'xe-ma': 5 } } }, 'a').rong.hong, { 'xe-con': 100 });
});
test('xe rớt xuống nước: nổi một lúc, chìm xuống tận đáy rồi nằm yên đó', () => {
  for (const id of ['xe-con', 'xe-tay-ga', 'xe-buyt'] as XeId[]) {
    const b = newXe(id, 0, 0, 0.6, MAP); Object.assign(b, { x: 500, z: 500, y: SEA - 0.3, v: 14 }); const pha: string[] = []; let thap = 1e9;
    for (let t = 0; t < 40; t += 1 / 60) { const p = buocChim(b, t, 1 / 60, SEA, () => -7); if (pha.at(-1) !== p) pha.push(p); if (t < giayNoi(id) - 0.1) thap = Math.min(thap, b.y); }
    assert.deepEqual(pha, ['noi', 'chim', 'day'], id); assert.ok(thap > SEA - 1.1, `${id} nổi ${thap}`); assert.equal(b.y, -7); assert.equal(b.v, 0); assert.ok(Math.hypot(b.x - 500, b.z - 500) > 3);
    const y = { ...b }; buocChim(b, 41, 1 / 60, SEA, () => -7); assert.ok(b.x === y.x && b.z === y.z);
  }
});
test('thợ sửa xe vùng nào cũng có chỗ ngồi: gần nơi đã định, trên cạn, không nằm giữa đường, xe đậu được bên lề', () => {
  const c = buildCollision(MAP); addWorldCollision(c);
  for (const t of TIEM_SUA) { const q = choNgoi(t, c); assert.ok(q, `${t.ten} không có chỗ`); assert.ok(Math.hypot(q.x - t.x, q.z - t.z) < 70, `${t.ten} lệch ${Math.hypot(q.x - t.x, q.z - t.z)}`); assert.ok(bigHeight(q.x, q.z) > 0.6 && !onPavement(q.x, q.z), t.ten); assert.ok(onPavement(q.dx, q.dz), `${t.ten} chỗ đậu`); }
  assert.ok(XE['xe-con']);
});
