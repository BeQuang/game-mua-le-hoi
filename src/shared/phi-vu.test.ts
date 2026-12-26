import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { BAN_VU, HAM, PHI_VU, TONG_VU, saoVu, tienVu } from '../data/phi-vu.ts';
import { XE } from '../data/xe.ts';
import { bigHeight, isWater } from './dia-hinh.ts';
import { clearWater } from './duong-nuoc.ts';
import { buildCollision } from './layout.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

const c = buildCollision(MAP); addWorldCollision(c);
const hole = (x: number, z: number, r: number) => { const y = bigHeight(x, z), [a, b] = c.resolve(x, z, r, y + 0.4); return Math.hypot(a - x, b - z) < 0.05; };
test('phi vụ: điểm đến, xe cho mượn, đường tuần đều đặt chỗ trống', () => {
  for (const v of PHI_VU) for (const w of v.cach) for (const [i, b] of w.buoc.entries()) {
    const ten = `${v.id}.${w.id}[${i}]`;
    if (b.muon) { const [x, z] = b.muon.at, nuoc = XE[b.muon.xe].way === 'nuoc'; assert.ok(nuoc ? clearWater(x, z) : !isWater(x, z) && hole(x, z, XE[b.muon.xe].half), `${ten}: xe mượn ở ${x},${z}`); }
    if (b.k === 'toi') assert.ok(b.di === 'nuoc' ? clearWater(...b.at) : !isWater(...b.at) && hole(...b.at, 1), `${ten}: điểm tới ${b.at}`);
    if (b.k === 'lam') for (const q of b.at) assert.ok(!isWater(...q) && hole(...q, 0.6), `${ten}: ${q}`);
    if (b.k === 'nhat') for (const [x, z] of b.at) assert.ok(bigHeight(x, z) < -2.5, `${ten}: rương ở chỗ cạn ${x},${z}`);
    if (b.k === 'len') { for (const q of [...b.lay, b.den, [b.vao[0], b.vao[1]] as const]) assert.ok(hole(q[0], q[1], 0.6), `${ten}: ${q}`); for (const g of b.gac) g.forEach((p, k) => { const n = g[(k + 1) % g.length], l = Math.hypot(n[0] - p[0], n[1] - p[1]); for (let t = 0; t <= l; t += 0.7) { const x = p[0] + ((n[0] - p[0]) * t) / l, z = p[1] + ((n[1] - p[1]) * t) / l; assert.ok(hole(x, z, 0.4), `${ten}: người gác đi xuyên đồ ở ${x.toFixed(0)},${z.toFixed(0)}`); } }); }
  }
  assert.ok(hole(HAM.x, HAM.z + 3, 0.5));
});
test('phi vụ: sao, tiền, chia phần, mở nhân vật và giữ được khi lưu', () => {
  const w = PHI_VU[0].cach[0]; assert.equal(saoVu(w, w.giay, 0), 3); assert.equal(saoVu(w, w.giay, 1), 2); assert.equal(saoVu(w, 9999, 0), 1); assert.equal(saoVu(w, 10, 5), 1);
  for (const v of PHI_VU) for (const b of BAN_VU) { assert.ok(tienVu(v, 3, true, b.id) > tienVu(v, 2, true, b.id)); assert.ok(tienVu(v, 3, true, b.id) > tienVu(v, 3, false, b.id)); }
  const r = newRong(), m = { coins: 0, spendable: 0 };
  assert.equal(applyRong(r, { type: 'phi-vu', id: 'kho', cach: 'bay', sao: 3, ban: 'teo' }, m), null); assert.equal(applyRong(r, { type: 'phi-vu', id: 'kho', cach: 'len', sao: 4, ban: 'teo' }, m), null);
  for (const v of PHI_VU) for (const q of v.cach) assert.ok(applyRong(r, { type: 'phi-vu', id: v.id, cach: q.id, sao: 2, ban: 'mot-minh' }, m)! > 30);
  assert.equal(Object.keys(r.vu).length, TONG_VU); assert.ok(heroOpen(r, 'dao-vu')); assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).vu, r.vu);
});
