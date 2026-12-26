import assert from 'node:assert/strict';
import test from 'node:test';
import { CUA_NM, NM, buocToi, chayMa, dungMa, dungNha, diemNM, goiMa, moMa, oNM, tamNM, thayNha, thongNM, trongNha, type Khach } from './nha-ma.ts';

test('mọi căn nhà ma đều đi tới được hết đèn và tủ, cùng số thì cùng căn', () => {
  for (let n = 1; n < 40; n++) {
    const m = dungNha(n); assert.equal(m.den.length, NM.den); assert.ok(m.tu.length >= 5, `nhà ${n} chỉ có ${m.tu.length} tủ`); assert.deepEqual(m, dungNha(n));
    for (const [x, z] of [...m.den, ...m.tu]) { let o: [number, number] = [CUA_NM.i, CUA_NM.j]; const c = oNM(x, z); for (let k = 0; k < 81 && (o[0] !== c[0] || o[1] !== c[1]); k++) { const t = buocToi(m, o, c); assert.ok(thongNM(m, o[0], o[1], t[0], t[1])); o = t; } assert.deepEqual(o, c); }
  }
});
test('không đi xuyên vách được', () => {
  const m = dungNha(3); let x = tamNM(4, 8)[0], z = tamNM(4, 8)[1], h = 0;
  for (let k = 0; k < 20000; k++) { if (k % 40 === 0) h = (k * 2.399) % 6.283; const a = oNM(x, z); [x, z] = trongNha(m, x + Math.sin(h) * 0.13, z + Math.cos(h) * 0.13); const b = oNM(x, z); if (a[0] !== b[0] || a[1] !== b[1]) assert.ok((a[0] === b[0] || a[1] === b[1]) && thongNM(m, a[0], a[1], b[0], b[1])); }
});
test('ma đuổi người đứng yên, sợ ánh đèn, không thấy người trốn', () => {
  const m = dungNha(5), r = () => 0.5, khach = (x: number, z: number, q: Partial<Khach> = {}): Khach[] => [{ id: 'a', x, z, h: 0, den: false, nap: false, on: 0, ...q }], u = tamNM(1, 1), dau = () => { const ma = dungMa(5); return [ma[0]]; };
  let ma = dau(), hu = 0; const cho: [number, number] = [u[0] + 6, u[1]]; assert.ok(thayNha(m, ...u, ...cho)); for (let k = 0; k < 120 && !hu; k++) hu = chayMa(m, ma, khach(...cho), 0, 1 / 30, r).length; assert.equal(hu, 1); assert.equal(ma[0].tt, 'cuoi');
  ma = dau(); hu = 0; for (let k = 0; k < 90; k++) { const p = khach(...cho, { den: true }); p[0].h = Math.atan2(ma[0].x - cho[0], ma[0].z - cho[1]); hu += chayMa(m, ma, p, 0, 1 / 30, r).length; } assert.equal(hu, 0); assert.ok(Math.hypot(ma[0].x - cho[0], ma[0].z - cho[1]) > 6);
  ma = dau(); hu = 0; for (let k = 0; k < 90; k++) hu += chayMa(m, ma, khach(...cho, { nap: true }), 0, 1 / 30, r).length; assert.equal(hu, 0);
  const xa = dungMa(5); assert.ok(moMa(xa, goiMa(dungMa(9)))); assert.ok(!moMa(xa, [1, 2])); assert.equal(diemNM(6, 3, true), 100);
});
