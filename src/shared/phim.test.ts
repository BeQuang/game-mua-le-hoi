import assert from 'node:assert/strict';
import test from 'node:test';
import { BAY, CANH, CANH_XU, DEM, MAI, NO } from '../data/phim.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { bigHeight } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { stepBody, type Body } from './movement.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { floorHeight } from './terrain.ts';
import { addWorldCollision } from './xay-dung.ts';

test('phim trường: đệm, dốc, mái nhà đứng được, dãy mái nhảy qua hết được', () => {
  const c = buildCollision(MAP), M = MAP; addWorldCollision(c);
  assert.ok(floorHeight(M, DEM.x, DEM.z) - bigHeight(DEM.x, DEM.z) > 1.5);
  assert.ok(floorHeight(M, BAY.x + 4, BAY.z) - bigHeight(BAY.x, BAY.z) > 1.8);
  for (const x of [NO.x0, NO.x1]) assert.ok(Math.abs(bigHeight(x, NO.z) - 3) < 0.4);
  // Người máy chạy thẳng tới mái kế, sát mép thì nhảy.
  const b: Body = { x: MAI[0][0] - 6, z: MAI[0][1], y: bigHeight(MAI[0][0] - 6, MAI[0][1]), vy: 0, heading: 0, speed: 0, grounded: true };
  let on = -1, falls = 0;
  for (let i = 0; i < 60 * 40 && on < MAI.length - 1; i++) {
    const n = MAI[on + 1], cur = MAI[on], dx = n[0] - b.x, dz = n[1] - b.z, l = Math.hypot(dx, dz), edge = cur ? cur[0] + cur[2] / 2 - b.x : n[0] - n[2] / 2 - b.x;
    stepBody(b, { dx: dx / l, dz: dz / l, run: true, jump: b.grounded && edge < 0.9 && edge > -0.6 }, 1 / 60, M, c);
    if (!b.grounded) continue;
    const k = MAI.findIndex(([x, z, w, d, h]) => Math.abs(b.x - x) < w / 2 + 0.3 && Math.abs(b.z - z) < d / 2 + 0.3 && b.y > bigHeight(x, z) + h - 0.3);
    if (k >= 0) on = k; else if (on >= 0) { falls++; Object.assign(b, { x: cur[0], z: cur[1], y: bigHeight(cur[0], cur[1]) + cur[4] }); }
  }
  assert.equal(on, MAI.length - 1); assert.ok(falls < 3, `rớt ${falls}`);
});
test('sao đóng phim: chỉ trả thêm khi hơn kỷ lục, đủ 2 sao cả năm cảnh thì mở Cascadeur', () => {
  const r = newRong(), m = { coins: 0, spendable: 0 };
  assert.equal(applyRong(r, { type: 'xong-canh', id: 'no', sao: 1 }, m), CANH_XU + 3);
  assert.equal(applyRong(r, { type: 'xong-canh', id: 'no', sao: 3 }, m), CANH_XU * 2 + 3);
  assert.equal(applyRong(r, { type: 'xong-canh', id: 'no', sao: 2 }, m), 3); assert.equal(r.phim.no, 3);
  assert.equal(applyRong(r, { type: 'xong-canh', id: 'xx' as never, sao: 2 }, m), null);
  for (const c of CANH) { assert.ok(!heroOpen(r, 'dong-the') || c.id === 'no'); applyRong(r, { type: 'xong-canh', id: c.id, sao: 2 }, m); }
  assert.ok(heroOpen(r, 'dong-the'));
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).phim, r.phim);
});
