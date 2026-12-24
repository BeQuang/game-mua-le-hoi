import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heroOpen, newRong, restoreRong, applyRong } from './rong.ts';
import { BAC, DINH, DM, DUONG, SAN, choBac, diemLeo, gocQuet, trungQuet } from './duong-may.ts';
import { TUNING, stepBody, type Body } from './movement.ts';
import { MAP_THU_NGHIEM as LANG } from '../data/map-thu-nghiem.ts';
import { Collision } from './Collision.ts';

const DT = 1 / 60, trong = new Collision();
const doi = (t: number) => DUONG.forEach((b, i) => Object.assign(SAN[i], choBac(b, t)));
/** Người máy đứng giữa bậc `i`, đợi `cho` giây rồi chạy thẳng tới bậc kế và nhảy ở mép. Trả về có đứng được lên bậc kế không. */
function thu(i: number, cho: number, nhay: number): boolean {
  const a = DUONG[i], n = DUONG[i + 1]; let t = cho; doi(t);
  const p = SAN[i], b: Body = { x: p.x, y: p.y, z: p.z, vy: a.kieu === 'trong' ? DM.nhun : 0, heading: 0, speed: 0, grounded: true }; let roi = a.kieu === 'trong';
  for (let k = 0; k < 200; k++) {
    const x0 = SAN[i].x, z0 = SAN[i].z; t += DT; doi(t); const q = SAN[i + 1], dich = choBac(n, t);
    if (!roi) { b.x += SAN[i].x - x0; b.z += SAN[i].z - z0; }
    const dx = dich.x - b.x, dz = dich.z - b.z, l = Math.hypot(dx, dz), xa = Math.hypot(b.x - SAN[i].x, b.z - SAN[i].z), jump = !roi && xa > (a.kieu === 'dinh' ? 0 : BAC[a.kieu].d / 2) - nhay;
    stepBody(b, { dx: l > 0.2 ? dx / l : 0, dz: l > 0.2 ? dz / l : 0, run: true, jump, spring: 1 }, DT, LANG, trong); if (jump) roi = true;
    if (b.grounded && Math.abs(b.y - q.y) < 0.35 && Math.hypot(b.x - q.x, b.z - q.z) < BAC[n.kieu].d / 2 + 0.05) return true;
    if (b.y < Math.min(a.y, q.y) - 5) return false;
  }
  return false;
}

test('đường lên mây: bước nào người thường cũng nhảy tới được', () => {
  for (let i = 0; i < DUONG.length - 1; i++) {
    let duoc = 0, tong = 0;
    for (let c = 0; c < 12; c++) for (const nhay of [0.25, 0.5]) { tong++; if (thu(i, c * 0.5, nhay)) duoc++; }
    const kho = DUONG[i].dong || DUONG[i + 1].dong; assert.ok(duoc >= tong * (kho ? 0.25 : 0.99), `bậc ${i} ${DUONG[i].kieu} sang ${DUONG[i + 1].kieu}: ${duoc}/${tong}`);
  }
  doi(0); assert.ok(DINH.y > 40, `đỉnh cao ${DINH.y}`); assert.equal(TUNING.jump, 6.6);
});

test('đường lên mây: vòng trên không vướng đầu vòng dưới, thanh quét nhảy qua được', () => {
  for (const a of DUONG) for (const b of DUONG) if (b.i > a.i + 2 && b.kieu !== 'dinh' && Math.hypot(a.x - b.x, a.z - b.z) < (BAC[a.kieu].d + BAC[b.kieu].d) / 2) assert.ok(b.y - a.y > 6, `${a.i} và ${b.i} sát nhau`);
  const m = DUONG.find((b) => b.kieu === 'mam')!, g = gocQuet(m, 3), x = m.x + Math.sin(g) * 2, z = m.z + Math.cos(g) * 2;
  assert.ok(trungQuet(m, 3, x, z, 0)); assert.ok(!trungQuet(m, 3, x, z, 0.8)); assert.ok(!trungQuet(m, 3 + 0.5, x, z, 0));
});

test('lên tới đỉnh thì được Cân Đẩu Vân và mở Tề Thiên', () => {
  const r = newRong(), tien = { coins: 0, spendable: 0 };
  applyRong(r, { type: 'tro-choi', id: 'duong-may', score: diemLeo(3, 200) }, tien); assert.ok(!r.cars.includes('can-dau-van') && !heroOpen(r, 'te-thien'));
  applyRong(r, { type: 'tro-choi', id: 'duong-may', score: diemLeo(5, 900) }, tien); assert.ok(r.cars.includes('can-dau-van') && heroOpen(r, 'te-thien'));
  assert.ok(restoreRong(JSON.parse(JSON.stringify(r))).cars.includes('can-dau-van'));
});
