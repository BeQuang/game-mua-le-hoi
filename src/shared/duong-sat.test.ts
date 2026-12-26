import assert from 'node:assert/strict';
import test from 'node:test';
import { TAU } from '../data/duong-sat.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { roadGap } from './dia-hinh.ts';
import { choTau, diemDung, duongSat, lich, tauLuc, trenRay, trongGa } from './duong-sat.ts';
import { buildCollision } from './layout.ts';
import { heroOpen, newRong } from './rong.ts';
import { floorHeight } from './terrain.ts';
import { addWorldCollision, layout } from './xay-dung.ts';

test('đường ray khép kín, dốc thoải, không đâm vào nhà, trụ không cắm giữa đường xe', () => {
  const { line, dai, tru } = duongSat(), n = line.length;
  for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - dai / n) < 0.3); assert.ok(Math.abs(a.y - b.y) < 0.12, `dốc ở ${a.x | 0},${a.z | 0}`); }
  for (const t of tru) assert.ok(roadGap(t.x, t.z) > 0.7, `trụ giữa đường ${t.x | 0},${t.z | 0}`);
  for (const i of layout().items) {
    if (!i.box || i.m.startsWith('ga-')) continue;
    const r = Math.hypot(i.box[0], i.box[1]) / 2, near = line.filter((p) => Math.hypot(p.x - i.x, p.z - i.z) < r + 1.8);
    for (const p of near) assert.ok(i.y + i.box[2] < p.y - 1.1, `${i.m} ${i.x | 0},${i.z | 0} chạm cầu`);
  }
});
test('ga nào cũng vào được cửa thang máy và đứng được trên sân', () => {
  const c = buildCollision(MAP); addWorldCollision(c);
  for (const g of duongSat().ga) {
    const [x, z] = trongGa(g, 11.6, 0), low = floorHeight(MAP, x, z), [a, b] = c.resolve(x, z, 0.4, low);
    assert.ok(low > 0.6 && Math.hypot(a - x, b - z) < 0.3, `${g.name} cửa kẹt`);
    const [u, v] = trongGa(g, 3.6, 0); assert.ok(Math.abs(floorHeight(MAP, u, v) - g.y - 1) < 0.01, g.name);
    for (const d of [-16, 16]) assert.ok(Math.abs(trenRay(g.s + d).y - g.y) < 0.35, `${g.name} sân không phẳng`);
  }
});
test('tàu chạy liền mạch theo giờ, ga nào cũng ghé, báo đúng giờ tới', () => {
  const { vong } = lich(), { ga, dai } = duongSat(), seen = new Set<number>();
  let last = tauLuc(0);
  for (let t = 0.1; t <= vong + 0.05; t += 0.1) {
    const q = tauLuc(t); let d = q.s - last.s; if (d < -dai / 2) d += dai;
    assert.ok(d >= -0.01 && d < TAU.v * 0.1 + 0.05, `nhảy ${d} lúc ${t}`); if (q.do >= 0) { seen.add(q.do); assert.ok(Math.abs(q.s - ga[q.do].s) < 0.01); } last = q;
  }
  assert.equal(seen.size, ga.length);
  ga.forEach((_, i) => { const w = choTau(12, i); assert.ok(w <= vong / TAU.doan + 0.01); assert.ok(Array.from({ length: TAU.doan }, (_, k) => tauLuc(12 + w + 0.05 + (k * vong) / TAU.doan)).some((q) => q.do === i)); });
});
test('điểm lái tàu và nhân vật Trưởng tàu', () => {
  assert.deepEqual([0.3, -1.5, 4, 6].map(diemDung), [3, 2, 1, 0]);
  const r = newRong(); assert.ok(!heroOpen(r, 'truong-tau')); r.games['lai-tau'] = 26; assert.ok(heroOpen(r, 'truong-tau'));
});
