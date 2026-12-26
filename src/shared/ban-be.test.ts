import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HANG } from '../data/thuong-hieu.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { BAN_BE, PHO_BAN_BE, SO_NGUOI, choNguoi, tepNguoi } from './ban-be.ts';
import { CUA_HANG, XE_DAY, hangXe, soHang, tenHang } from './pho-hang.ts';
import { floorHeight } from './terrain.ts';
import { layout } from './xay-dung.ts';

test('Phố Bạn Bè: có nền để đứng, đủ chỗ cho mọi người, không ai đứng chồng lên ai', () => {
  assert.equal(floorHeight(MAP, BAN_BE.x, BAN_BE.z, BAN_BE.y + 1), BAN_BE.y);
  assert.ok(floorHeight(MAP, BAN_BE.x, BAN_BE.z, 20) < 10, 'dưới biển vẫn là biển');
  const cho = Array.from({ length: SO_NGUOI }, (_, i) => choNguoi(i)), dung = cho.filter((c) => !c.vong);
  for (const [i, a] of dung.entries()) for (const b of dung.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.2);
  for (const c of cho) assert.ok(Math.hypot(c.x - BAN_BE.x, c.z - BAN_BE.z) + c.vong < 19);
  assert.equal(tepNguoi(0), 'n01.glb'); assert.equal(tepNguoi(28), 'n29.glb');
  for (const [, m] of PHO_BAN_BE) assert.ok(soHang(m) >= 0, m);
});
test('một trăm thương hiệu đều có mặt trong game', () => {
  const m = new Set(layout().items.map((i) => i.m));
  assert.equal(HANG.length, 100);
  for (const h of [...CUA_HANG, ...XE_DAY]) assert.ok(m.has(tenHang(h)), `${h.ten} chưa có chỗ`);
  const xe = new Set((['xe-con', 'taxi', 'xe-the-thao', 'xe-mui-tran', 'xe-jeep', 'xe-tai', 'xe-buyt', 'xe-tay-ga'] as const).flatMap((id) => hangXe(id)!));
  assert.ok(!xe.has(-1)); assert.equal(xe.size, 39); // chiếc thứ bốn mươi là xe đạp, dựng trước cửa hàng
});
