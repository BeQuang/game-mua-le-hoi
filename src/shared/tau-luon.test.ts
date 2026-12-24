import assert from 'node:assert/strict';
import test from 'node:test';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { BUOC, DUNG_GA, SAO_TL, cotTL, diemTay, rayTL, tauO, vongGio } from './tau-luon.ts';

test('đường ray tàu lượn khép kín, trơn, không đụng đất và không tự đụng nhau', () => {
  const { d, L, chuyen } = rayTL(), n = d.length; if (process.env.IN) console.log({ L, chuyen, max: Math.max(...d.map((q) => q.v)), n });
  assert.ok(L > 380 && L < 700, `dài ${L}`); assert.ok(chuyen > 25 && chuyen < 75, `chuyến ${chuyen}`);
  const loi: string[] = []; d.forEach((q, i) => { const r = d[(i + 1) % n], a = Math.hypot(q.p[0] - r.p[0], q.p[1] - r.p[1], q.p[2] - r.p[2]); if (Math.abs(a - BUOC) > 0.12) loi.push(`bước ${i} ${a.toFixed(2)}`); if (q.t[0] * r.t[0] + q.t[1] * r.t[1] + q.t[2] * r.t[2] < 0.985) loi.push(`gãy ${i} ${q.p.map((v) => v.toFixed(0))}`); if (q.u[0] * r.u[0] + q.u[1] * r.u[1] + q.u[2] * r.u[2] < 0.97) loi.push(`xoắn ${i} ${q.p.map((v) => v.toFixed(0))}`); if (q.p[1] - Math.max(0, bigHeight(q.p[0], q.p[2])) < 1.8) loi.push(`thấp ${i} ${q.p.map((v) => v.toFixed(0))}`); if (roadGap(q.p[0], q.p[2]) < 2 && q.p[1] < 8) loi.push(`đường ${i}`); });
  for (let i = 0; i < n; i += 2) for (let j = i + 30; j < n - (i < 30 ? 30 : 0); j += 2) { const a = d[i].p, b = d[j].p; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 3.4) loi.push(`đụng ${a.map((v) => v.toFixed(0))} / ${b.map((v) => v.toFixed(0))}`); }
  assert.deepEqual(loi.slice(0, 12), []); assert.ok(Math.min(...d.map((q) => q.u[1])) < -0.95, 'có lộn ngược');
});
test('hai đoàn tàu thay nhau vào ga, giơ tay đúng lúc thì nhiều điểm', () => {
  const T = vongGio(); let ca = 0; for (let t = 0; t < T; t += 0.25) { const a = tauO(t, 0), b = tauO(t, 1); if (a.dau && b.dau) ca++; assert.ok(a.s >= 0 && a.s <= rayTL().L); } assert.equal(ca, 0); assert.ok(T / 2 > DUNG_GA + 4);
  assert.equal(diemTay(0.05), 10); assert.equal(diemTay(-0.2), 6); assert.equal(diemTay(0.9), 0); assert.ok(SAO_TL.at(-1)! < rayTL().L - 20); assert.ok(cotTL(bigHeight).length > 20);
});
