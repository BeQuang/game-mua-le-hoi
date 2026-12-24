import test from 'node:test';
import assert from 'node:assert/strict';
import { buocDu, buocKheo, buocVat, diemDu, diemKheo, diemVat, HX, moiDu, moiKheo, moiVat, nhunDu, type Don } from './hoi-xuan.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { layout } from './xay-dung.ts';

const ngau = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
test('đu tiên: nhún trúng đáy thì bay cao giật đủ giải, nhún bậy hay ngồi im thì không', () => {
  const choi = (khi: (a: number, i: number) => boolean) => { const d = moiDu(); for (let i = 0; d.t < d.giay; i++) { if (khi(d.a, i)) nhunDu(d); buocDu(d, 1 / 60); } return d; };
  const gioi = choi((a) => Math.abs(a) < 0.06), vua = choi((a) => Math.abs(a) < 0.34), im = choi(() => false), bay = choi((a) => Math.abs(a) > 0.5);
  assert.equal(gioi.giai, 3); assert.ok(diemDu(gioi) >= 90 && diemDu(gioi) <= 100, `${diemDu(gioi)}`); assert.ok(diemDu(vua) < diemDu(gioi) && diemDu(vua) > diemDu(im), `${diemDu(vua)}`); assert.equal(im.giai, 0); assert.equal(bay.giai, 0);
});
test('vật: đỡ đúng thì thắng cả ba đô, đỡ chậm hay đỡ bừa thì thua', () => {
  for (let k = 0; k < 3; k++) { const v = moiVat(k), r = ngau(5 + k); while (!v.xong && v.t < 90) buocVat(v, v.don !== null && v.con < 0.42 ? v.don : null, 1 / 60, r); assert.equal(v.xong, 1, `đô ${k}`); assert.ok(diemVat(v) >= 70); }
  const im = moiVat(0), r = ngau(9); while (!im.xong && im.t < 90) buocVat(im, null, 1 / 60, r); assert.equal(im.xong, -1); const bua = moiVat(2); while (!bua.xong && bua.t < 90) buocVat(bua, bua.don !== null ? (Math.floor(r() * 4) as Don) : null, 1 / 60, r); assert.equal(bua.xong, -1); assert.ok(diemVat(bua) < 20);
});
test('cà kheo: bước đều thì tới đích, đứng im hay bấm một chân thì té', () => {
  const di = (nut: (i: number, n: number) => -1 | 1 | null) => { const k = moiKheo(); for (let i = 0; !k.xong && k.t < 70; i++) buocKheo(k, nut(i, k.nghieng), 1 / 60, Math.sin(i / 70)); return k; };
  let c: -1 | 1 = 1; const deu = di((i, n) => (i % 22 ? null : (c = Math.abs(n) > 0.16 ? (n > 0 ? 1 : -1) : (-c as -1 | 1)))); assert.ok(deu.xong && deu.t < 22, `${deu.t} giây, té ${deu.lanTe}`); assert.ok(diemKheo(deu, 1) > 60);
  assert.ok(di(() => null).lanTe > 3); const mot = di((i) => (i % 25 ? null : 1)); assert.ok(!mot.xong || mot.lanTe > 3);
});
test('bãi Hội Xuân nằm trên đất phẳng, không vướng đường và nhà', () => {
  for (const [x, z, r] of [[HX.du.x, HX.du.z, 6], [HX.vat.x, HX.vat.z, 5], [HX.kheo.x, HX.kheo.z0, 3.6], [HX.kheo.x, HX.kheo.z1, 3.6], [HX.trong.x, HX.trong.z, 1]]) { for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) assert.ok(Math.abs(bigHeight(x + a, z + b) - bigHeight(x, z)) < 0.45, `${x} ${z}`); assert.ok(roadGap(x, z) > r); }
  const vuong = layout().items.filter((i) => (i.box || (i.round ?? 0) > 0.2) && !/^(du-tien|soi-vat|cot-giai|cong-dua|trong-hoi|thung-rac)$/.test(i.m) && Math.abs(i.x - HX.kheo.x) < 3.4 && i.z > HX.kheo.z1 - 2 && i.z < HX.kheo.z0 + 2); assert.deepEqual(vuong.map((i) => `${i.m} ${i.x} ${i.z}`), []);
});
