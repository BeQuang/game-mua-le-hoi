import assert from 'node:assert/strict';
import test from 'node:test';
import { bigHeight } from './dia-hinh.ts';
import { layout } from './xay-dung.ts';
import { GN, baiTrong, chayGhe, diemGhe, gheMay, lanZ, mayVeDich, vanGhe, type Ben } from './ghe-ngo.ts';

const dua = (n: number, lech: number, bo = 0) => { const q = vanGhe(n); while (!q.xong && q.t < 120) { const go: Ben[] = []; const m = q.bai[q.i]; if (m && q.t + 1 / 60 >= m.t + lech && q.t > 0) { if (!bo || q.i % bo) go.push(m.ben); } chayGhe(q, 1 / 30, go, q.da >= 1); } return q; };
test('đường đua ghe ngo thoáng nước, bài trống gõ được', () => {
  for (let x = GN.x0 - 14; x <= GN.x0 + GN.dai + 24; x += 6) for (let k = 0; k < 4; k++) assert.ok(bigHeight(x, lanZ(k)) < -1.2, `${x} làn ${k}`);
  assert.ok(!layout().items.some((i) => (i.box || (i.round ?? 0) > 0.2) && Math.abs(i.z - GN.z) < 14 && i.x > GN.x0 - 14 && i.x < GN.x0 + GN.dai + 20));
  for (let n = 1; n < 40; n++) { const b = baiTrong(n); for (let i = 1; i < b.length; i++) assert.ok(b[i].t - b[i - 1].t >= 0.2, `${n}/${i}`); assert.deepEqual(b, baiTrong(n)); }
});
test('gõ chuẩn thì thắng, gõ bậy thì về sau; ghe máy về đích trong tầm 38 tới 50 giây', () => {
  let nhat = 0; for (let n = 1; n <= 20; n++) { const m = [0, 1, 2].map((k) => mayVeDich(n, k)); for (const v of m) assert.ok(v > 37 && v < 52, `${v}`); const q = dua(n, 0); if (q.xong < Math.min(...m)) nhat++; assert.ok(q.xong > 30 && q.xong < 42, `${q.xong}`); let s = 0; for (let t = 0; t < 50; t += 0.1) { const a = gheMay(n, 1, t); assert.ok(a >= s - 1e-6); s = a; } }
  assert.ok(nhat >= 18, `${nhat}`); const te = dua(5, 0, 3), gioi = dua(5, 0); if (process.env.IN) console.log(gioi.xong, te.xong, diemGhe(gioi, 1), diemGhe(te, 3), gioi.dai); assert.ok(te.xong > gioi.xong + 5); assert.ok(diemGhe(gioi, 1) > diemGhe(te, 3) + 20);
});
