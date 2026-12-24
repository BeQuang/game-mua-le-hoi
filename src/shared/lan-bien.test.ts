import assert from 'node:assert/strict';
import test from 'node:test';
import { BEN_LAN, BOT, LONG_CUNG, NGOC, NGOC_DU, NGOC_XU, RUONG, RUONG_XU, VONG, VUC } from '../data/lan-bien.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { SEA } from '../data/the-gioi.ts';
import { bigHeight } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { stepBody, TUNING, type Body } from './movement.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';

test('vịnh sâu: ngọc, bọt khí và vòng đều nằm trong nước, chỗ thuyền đón ở trên bờ', () => {
  for (const [x, z] of [...NGOC, ...BOT]) assert.ok(Math.hypot(x - VUC.x, z - VUC.z) < VUC.r && bigHeight(x, z) < -6.9, `${x},${z}`);
  for (const [x, z, down] of VONG) assert.ok(SEA - down > bigHeight(x, z) + 2, `vòng ${x},${z} chạm đáy`);
  assert.ok(bigHeight(LONG_CUNG.x, LONG_CUNG.z) < -18);
  assert.ok(bigHeight(BEN_LAN.x, BEN_LAN.z) > 0.6);
});
test('lặn: giữ phím thì chìm tới đáy, thả ra thì lơ lửng, ngoi lên thì về mặt nước', () => {
  const c = buildCollision(MAP), b: Body = { x: VUC.x, y: SEA + TUNING.float, z: VUC.z + 20, vy: 0, heading: 0, speed: 0, grounded: true };
  const go = (dive: number, s: number) => { for (let i = 0; i < s * 60; i++) stepBody(b, { dx: 0, dz: 0, run: false, jump: false, dive }, 1 / 60, MAP, c); };
  go(0, 1); assert.ok(b.swim && !b.under);
  go(-1, 2); const y = b.y; assert.ok(b.under && y < -5);
  go(0, 3); assert.ok(b.under && Math.abs(b.y - y) < 1.5);
  go(-1, 12); assert.ok(Math.abs(b.y - bigHeight(b.x, b.z) - 0.35) < 0.01);
  go(1, 12); assert.ok(b.swim && !b.under && Math.abs(b.y - SEA - TUNING.float) < 0.1);
});
test('ngọc trai: mỗi viên lấy một lần, đủ bộ thì có thưởng và mở Công chúa Thuỷ Cung', () => {
  const r = newRong(), money = { coins: 0, spendable: 0 }, take = (i: number) => applyRong(r, { type: 'mo-ngoc', i }, money);
  assert.equal(take(0), NGOC_XU); assert.equal(take(0), null); assert.equal(take(99), null); assert.equal(take(RUONG), RUONG_XU);
  for (let i = 1; i < RUONG - 1; i++) take(i);
  assert.ok(!heroOpen(r, 'thuy-cung'));
  assert.equal(take(RUONG - 1), NGOC_XU + NGOC_DU);
  assert.ok(heroOpen(r, 'thuy-cung'));
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).ngoc, r.ngoc);
});
