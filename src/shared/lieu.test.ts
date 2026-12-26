import test from 'node:test';
import assert from 'node:assert/strict';
import { buocLieu, diemThi, moiLieu, nhanLieu, type PhaLieu, type XeLieu } from './lieu.ts';

const D = 1 / 60, em: XeLieu = { slip: 0, v: 20, datDuoc: true, dung: false, sat: false };
const chay = (g: ReturnType<typeof moiLieu>, q: Partial<XeLieu>, giay: number) => { const o: PhaLieu[] = []; for (let t = 0; t < giay; t += D) { const k = buocLieu(g, { ...em, ...q }, D); if (k) o.push(k); } return o; };
test('điểm liều: nối pha thì hệ số tăng, thả lỏng thì chốt điểm', () => {
  const g = moiLieu(); chay(g, { slip: 8 }, 2.6); buocLieu(g, { ...em, sat: true }, D); chay(g, { datDuoc: false }, 1); const k = chay(g, {}, 0.05)[0]; assert.ok(k?.k === 'bay' && k.giay > 0.9);
  assert.equal(nhanLieu(g), 3); const c = chay(g, {}, 4); assert.equal(c.length, 1); assert.ok(c[0]?.k === 'chot' && c[0].nhan === 3 && c[0].diem > 1200 && c[0].diem < 2200, JSON.stringify(c)); assert.equal(g.diem, 0);
});
test('điểm liều: đụng xe thì mất, quay vòng một chỗ thì điểm nguội, chạy thường không có điểm', () => {
  const g = moiLieu(); chay(g, { slip: 10 }, 2); const m = buocLieu(g, { ...em, dung: true }, D); assert.ok(m?.k === 'mat' && m.diem > 100); assert.equal(g.diem, 0); assert.equal(buocLieu(g, { ...em, dung: true }, D), null);
  assert.equal(chay(g, {}, 5).length, 0); chay(g, { slip: 10 }, 6); const a = g.diem; chay(g, { slip: 10 }, 30); assert.ok(g.diem < a + 5); assert.equal(diemThi(5000), 100); assert.equal(diemThi(0), 0);
});
