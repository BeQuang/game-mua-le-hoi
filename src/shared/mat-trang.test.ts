import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { buildCollision } from './layout.ts';
import { BAI_DAP, PHA_LE, PHA_LE_DU, PHA_LE_XU, TRANG, VE_TAU, caoTrang } from './mat-trang.ts';
import { stepBody, type Body } from './movement.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { floorHeight } from './terrain.ts';

test('mặt trăng: chỉ người ở trên cao mới đứng được, người đi thuyền bên dưới không bị ảnh hưởng', () => {
  assert.equal(floorHeight(MAP, BAI_DAP.x, BAI_DAP.z, TRANG.y + 5), caoTrang(BAI_DAP.x, BAI_DAP.z));
  assert.ok(floorHeight(MAP, BAI_DAP.x, BAI_DAP.z, 0) < 0 && floorHeight(MAP, BAI_DAP.x, BAI_DAP.z) < 0);
  for (const [x, z] of PHA_LE) assert.ok(Math.hypot(x - TRANG.x, z - TRANG.z) < 122 && caoTrang(x, z)! > TRANG.y - 14, `${x},${z}`);
});
test('trên mặt trăng nhảy cao gấp ba lần dưới đất', () => {
  const c = buildCollision(MAP), hop = (x: number, z: number, y: number) => {
    const b: Body = { x, y, z, vy: 0, heading: 0, speed: 0, grounded: true }; let top = 0;
    for (let i = 0; i < 300; i++) { stepBody(b, { dx: 0, dz: 0, run: false, jump: i === 5 }, 1 / 60, MAP, c); top = Math.max(top, b.y - y); }
    assert.ok(Math.abs(b.y - y) < 0.05); return top;
  };
  const low = hop(652, 760, floorHeight(MAP, 652, 760)), high = hop(BAI_DAP.x, BAI_DAP.z, caoTrang(BAI_DAP.x, BAI_DAP.z)!);
  assert.ok(high > low * 2.8 && high < 6, `${low} ${high}`);
});
test('vé tàu, pha lê và phi hành gia', () => {
  const r = newRong(), co = (n: number) => ({ coins: n, spendable: n });
  assert.equal(applyRong(r, { type: 'mua-ve' }, co(VE_TAU - 1)), null);
  assert.equal(applyRong(r, { type: 'mua-ve' }, co(VE_TAU)), -VE_TAU);
  let sum = 0; for (let i = 0; i < PHA_LE.length; i++) { assert.ok(!heroOpen(r, 'phi-hanh')); sum += applyRong(r, { type: 'nhat-pha-le', i }, co(0))!; }
  assert.ok(sum >= PHA_LE.length * PHA_LE_XU + PHA_LE_DU);
  assert.equal(applyRong(r, { type: 'nhat-pha-le', i: 0 }, co(0)), null);
  assert.ok(heroOpen(r, 'phi-hanh'));
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify({ ...r, phaLe: [1, 1, 99, 'x', 3] }))).phaLe.slice().sort(), [1, 3]);
});
