import assert from 'node:assert/strict';
import test from 'node:test';
import { bigHeight, isWater } from './dia-hinh.ts';
import { CHAI, COT, HC, LECH, NHIP, SO_TO, buocLoTo, daKeu, diemLoTo, diemThung, hoKinh, khoang, lucDung, moiLoTo, moiThung, nhayThung, roiVong, thangBang, tronSo, trungChai, veMoi } from './hoi-cho.ts';

const xx = (h: number) => () => ((h = (h * 16807) % 2147483647) / 2147483647);
test('vé lô tô không trùng số, đủ hàng thì hô kinh, hô ẩu bị phạt', () => {
  for (let k = 1; k < 30; k++) { const v = veMoi(xx(k)), f = v.flat(); assert.equal(new Set(f).size, 15); assert.ok(f.every((n) => n >= 1 && n <= SO_TO)); }
  assert.equal(new Set(tronSo(xx(3))).size, SO_TO);
  let thang = 0, nhip = 0; const N = 200;
  for (let k = 1; k <= N; k++) { const v = moiLoTo(3, xx(k * 77)); if (k === 1) { assert.equal(hoKinh(v), false); assert.ok(v.phat > 0); } while (v.thang === null) { buocLoTo(v, NHIP); for (const n of v.ve.flat()) if (daKeu(v, n)) v.dau.add(n); if (v.ve.some((h) => h.every((n) => v.dau.has(n)))) hoKinh(v); } if (v.thang === 0) { thang++; assert.ok(diemLoTo(v) >= 60); } else assert.ok(diemLoTo(v) <= 30); nhip += v.keu; }
  assert.ok(thang > N * 0.22 && thang < N * 0.65, `thắng ${thang}`); assert.ok((nhip / N) * NHIP < 110, `ván dài ${((nhip / N) * NHIP).toFixed(0)} giây`);
});
test('Mai Hoa Thung: cột nào cũng nhảy tới được, giữ thăng bằng được, buông tay thì té', () => {
  for (let i = 0; i < COT.length - 1; i++) { assert.ok(khoang(i) > 1.6 && khoang(i) < 3.8); const l = lucDung(i); assert.ok(l > LECH.duoc && l < 0.95, `cột ${i}: ${l}`); }
  const v = moiThung(); for (let i = 0; i < COT.length - 1; i++) { v.luc = lucDung(i) + 0.02; assert.equal(nhayThung(v), 'dep'); v.i++; } v.xong = true; assert.ok(diemThung(v) > 100); v.luc = 0; v.i = 3; assert.equal(nhayThung(v), 'hut');
  const a = moiThung(), b = moiThung(); let te = false; a.lac = b.lac = 0.1; for (let t = 0; t < 600; t++) { assert.ok(!thangBang(a, Math.sign(a.lac + a.vl * 0.4), Math.sin(t / 40), 1 / 60)); te ||= thangBang(b, 0, Math.sin(t / 40), 1 / 60); } assert.ok(te);
});
test('ném vòng: chai nào cũng với tới, mỗi chai chỉ ăn một lần; hội chợ đứng trên cạn', () => {
  CHAI.forEach((c, i) => { const g = Math.atan2(c.z, c.x), d = Math.hypot(c.x, c.z), l = (d - 1.6) / 5; assert.ok(l > 0 && l <= 1); const [x, z] = roiVong(g, l); assert.equal(trungChai(x, z, new Set()), i); assert.equal(trungChai(x, z, new Set([i])), -1); });
  for (let a = 0; a < 12; a++) assert.ok(!isWater(HC.x + Math.sin(a) * HC.r, HC.z + Math.cos(a) * HC.r) && Math.abs(bigHeight(HC.x + Math.sin(a) * 20, HC.z + Math.cos(a) * 20) - bigHeight(HC.x, HC.z)) < 1.6);
});
