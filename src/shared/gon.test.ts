import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Collision } from './Collision.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { GAY, GON_THU, LO, PAR, danh, datBong, diemGon, lan, matCo, nenDung, raNgoai, type Bong } from './gon.ts';
import { applyRong, heroOpen, newRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

const c = new Collision(); addWorldCollision(c); const vuong = (x: number, z: number, y: number) => c.resolve(x, z, 0.05, y);
const chay = (b: Bong, n: number) => { let t = 0; while (!b.dung && t < 40) { lan(b, n, 1 / 60, vuong); t += 1 / 60; } return t; };

test('gôn: sáu lỗ nằm trên cỏ, thoáng, không vướng đường băng', () => {
  for (const [n, l] of LO.entries()) for (const [x, z] of [l.phat, l.lo]) { assert.ok(bigHeight(x, z) > 1 && roadGap(x, z) > 3 && !raNgoai(x, z), `lỗ ${n + 1}`); const [a, b] = c.resolve(x, z, 1.2, bigHeight(x, z)); assert.ok(Math.hypot(a - x, b - z) < 0.01, `lỗ ${n + 1} vướng`); }
  for (const [n, l] of LO.entries()) assert.equal(matCo(n, ...l.lo), 'min');
});
test('gôn: gậy nào đánh xa chừng đó, bóng luôn dừng lại', () => {
  for (const [i, g] of GAY.entries()) { const b = datBong(364, -301); danh(b, 0, i, 1.57, 1); const t = chay(b, 0), d = Math.hypot(b.x - 364, b.z + 301); assert.ok(t < 25 && b.dung); assert.ok(Math.abs(d - (i === 3 ? 12 : g.xa)) < g.xa * 0.3 || b.vao, `${g.ten} đi ${d.toFixed(0)} m`); }
});
test('gôn: người máy ngắm thử từng sức đi hết sáu lỗ gần gậy chuẩn', () => {
  let tong = 0;
  for (const [n, l] of LO.entries()) {
    const b = datBong(...l.phat); let k = 0;
    while (!b.vao && k < 9) {
      k++; const d = Math.hypot(l.lo[0] - b.x, l.lo[1] - b.z), g = nenDung(d, matCo(n, b.x, b.z)), h = Math.atan2(l.lo[0] - b.x, l.lo[1] - b.z); let hay = [9e9, 0, 0];
      for (let s = 0.1; s <= 1; s += 0.03) for (const e of [-0.06, -0.02, 0, 0.02, 0.06]) { const q = { ...b }; danh(q, n, g, h + e, s); chay(q, n); const x = q.vao ? 0 : raNgoai(q.x, q.z) ? 1e3 : Math.hypot(l.lo[0] - q.x, l.lo[1] - q.z); if (x < hay[0]) hay = [x, h + e, s]; }
      // Tay người không chuẩn như máy: lệch chút sức.
      danh(b, n, g, hay[1], Math.min(1, hay[2] * (k === 1 ? 1.03 : 1))); chay(b, n);
    }
    assert.ok(b.vao && k <= l.par + 1, `lỗ ${n + 1}: ${k} gậy`); tong += k;
  }
  assert.ok(tong <= PAR, `cả vòng ${tong}`); const r = newRong(); applyRong(r, { type: 'tro-choi', id: 'gon', score: diemGon(PAR) }, { coins: 0, spendable: 0 }); assert.ok(diemGon(PAR) >= GON_THU && heroOpen(r, 'gon-thu'));
});
