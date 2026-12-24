import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buocTran, diemTran, docTran, goiTran, SAN_XE as S, tranMoi, xeMoi } from './bong-xe.ts';

const dau = () => tranMoi([xeMoi('a', 0, true), xeMoi('may1', 0, true), xeMoi('may2', 1, true), xeMoi('may3', 1, true)]);
test('Bóng đá xe: máy đá với máy, bóng không lọt ra ngoài và có bàn thắng cho cả hai bên', () => {
  let tong = [0, 0];
  for (let k = 0; k < 6; k++) {
    const t = dau(); t.bong.z = (k - 2.5) * 1.3; let n = 0;
    while (t.pha !== 'het' && n++ < 20000) {
      buocTran(t, 1 / 30);
      for (const q of [t.bong, ...t.xe]) { assert.ok([q.x, q.y, q.z].every(Number.isFinite)); assert.ok(Math.abs(q.x) <= S.dai + S.sau + 0.1 && Math.abs(q.z) <= S.rong + 0.1 && q.y >= -0.01 && q.y < 25, `${q.x} ${q.y} ${q.z}`); }
    }
    assert.equal(t.pha, 'het'); tong = [tong[0] + t.tiSo[0], tong[1] + t.tiSo[1]];
  }
  console.log('bàn thắng sáu trận', tong); assert.ok(tong[0] > 0 && tong[1] > 0);
});
test('Bóng đá xe: xe tông thẳng thì bóng bay về phía trước, đá vào khung thì tính bàn', () => {
  const t = tranMoi([xeMoi('a', 0, false)]), q = t.xe[0]; t.pha = 'da'; let ghi = false;
  Object.assign(q, { x: -8, z: 0, h: Math.PI / 2 });
  for (let i = 0; i < 1500 && !ghi; i++) { q.lenh = { ga: 1, lai: 0, nhay: false, bom: false }; ghi = buocTran(t, 1 / 60).ghi; }
  assert.ok(ghi); assert.deepEqual(t.tiSo, [1, 0]); assert.equal(t.lanGhi.ai, 'a'); assert.equal(diemTran(t, 0, 1), 36);
});
test('Bóng đá xe: gói tin đi rồi về giữ đúng tỉ số, gói hỏng thì bỏ', () => {
  const t = dau(); for (let i = 0; i < 200; i++) buocTran(t, 1 / 30); t.tiSo = [2, 1];
  const u = tranMoi([xeMoi('b', 1, false)]); assert.ok(docTran(u, JSON.parse(JSON.stringify(goiTran(t))))); assert.deepEqual(u.tiSo, [2, 1]); assert.equal(u.xe.length, 4); assert.equal(u.pha, t.pha);
  for (const x of [null, 5, [], ['a'], [1, NaN, 2], Array(15).fill('x')]) assert.ok(!docTran(u, x));
});
