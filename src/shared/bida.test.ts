import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAN, buocBida, danhBi, dangLan, diemBida, duocDanh, mayDanh, ngam, xepBan, xetCu, type KetCu, type VanBida } from './bida.ts';

const xucXac = (a: number) => () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
function cu(v: VanBida, goc: number, suc: number) { const k: KetCu = { cham: null, roi: [], bang: false }, truoc = duocDanh(v, v.luot); danhBi(v, goc, suc); let n = 0; while (dangLan(v) && n++ < 9000) buocBida(v.bi, k); assert.ok(n < 9000, 'bi lăn mãi'); xetCu(v, k, truoc); return k; }

test('bida: bi đứng yên trong bàn, phá bàn thì bi tản ra', () => {
  const v = xepBan(); cu(v, Math.PI / 2, 1); assert.ok(v.bi.filter((b) => !b.roi && Math.abs(b.x - 0.7) > 0.25).length > 4);
  for (const b of v.bi) if (!b.roi) assert.ok(Math.abs(b.x) <= BAN.dai && Math.abs(b.z) <= BAN.rong);
});
test('bida: hai máy cùng cú đánh ra cùng kết quả', () => { const a = xepBan(), b = xepBan(); cu(a, 1.5, 0.9); cu(b, 1.5, 0.9); assert.deepEqual(a, b); });
test('bida: đường ngắm khớp với cú đánh thật', () => { const v = xepBan(); const n = ngam(v, Math.PI / 2 + 0.01), k = cu(v, Math.PI / 2 + 0.01, 0.5); assert.equal(n.bi, k.cham); });
test('bida: người máy đánh với nhau ván nào cũng xong', () => {
  let tong = 0, thang = [0, 0];
  for (let s = 1; s <= 12; s++) { const v = xepBan((s % 2) as 0 | 1), xx = xucXac(s * 77); let n = 0; while (v.thang === null && n++ < 200) { const c = mayDanh(v, v.luot ? 0.03 : 0.006, xx); cu(v, c.goc, c.suc); } assert.ok(v.thang !== null, `ván ${s} không xong`); tong += n; thang[v.thang!]++; assert.ok(diemBida(v, v.thang!) >= 50); }
  assert.ok(tong / 12 < 90, `trung bình ${tong / 12} cú`); assert.ok(thang[0] > thang[1], `tay chắc thắng ${thang}`);
});
