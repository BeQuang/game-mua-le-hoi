import assert from 'node:assert/strict';
import test from 'node:test';
import { wayTo } from './chi-duong.ts';
import { isWater } from './dia-hinh.ts';
import { CONG_HC, GIAY_RUOC, MOI_NHOM, NHOM, Vet, XE_LOA_DIEM, cumKhach, diemRuoc } from './ruoc-loa.ts';
import { layout } from './xay-dung.ts';

test('rước loa: mười cụm khách đứng trên cạn, tới được bằng đường bộ, không lọt vào nhà', () => {
  const c = cumKhach(); assert.equal(c.length, NHOM); let dai = 0;
  for (const p of c) { assert.ok(!isWater(p.x, p.z)); const w = wayTo(CONG_HC.x, CONG_HC.z, p.x, p.z).line; assert.ok(w.length >= 2); let d = 0; for (let i = 1; i < w.length; i++) d += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); dai += d; assert.ok(d < 600, `${p.x | 0},${p.z | 0}: ${d | 0} m`);
    for (const q of layout().items) if (q.box && q.box[2] > 1.5 && q.s > 0.5) { const dx = p.x - q.x, dz = p.z - q.z, u = dx * Math.cos(q.ry) - dz * Math.sin(q.ry), v = dx * Math.sin(q.ry) + dz * Math.cos(q.ry); assert.ok(Math.abs(u) > q.box[0] / 2 || Math.abs(v) > q.box[1] / 2, `${q.m} đè cụm ${p.x | 0},${p.z | 0}`); } }
  assert.ok(diemRuoc(NHOM * MOI_NHOM, 10) > XE_LOA_DIEM && diemRuoc(12, GIAY_RUOC) < XE_LOA_DIEM);
});
test('vệt bánh xe cho biết đúng chỗ đã đi qua', () => { const v = new Vet(); for (let i = 0; i < 50; i++) v.them(i, 0); assert.equal(v.s, 49); const p = v.tai(20.5)!; assert.ok(Math.abs(p[0] - 20.5) < 1e-9 && Math.abs(p[2] - Math.PI / 2) < 1e-9); });
