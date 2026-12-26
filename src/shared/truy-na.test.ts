import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buocTruyNa, canTron, dungNguoi, moiTruyNa, TAM, trongTam, vungCua, type NhanDang } from './truy-na.ts';

const xeDo: NhanDang = { xe: 'xe-con #d00', ao: 'ba-ba' }, xeXanh = { ...xeDo, xe: 'xe-con #00d' };
/** Trốn ở (x, z) với dáng vẻ `nay`, trả về số giây tới lúc hết bị truy nã. */
const tron = (sao: number, x: number, nay: NhanDang, tai = 1) => { const t = moiTruyNa(0, 0, xeDo, sao); let s = 0; while (!buocTruyNa(t, false, x, 0, nay, sao, 0.1, tai)) { s += 0.1; assert.ok(s < 200); } return s; };

test('khuất mắt thì hết tội dần: ngồi yên cũng thoát, ra khỏi vòng nhanh hơn, đổi xe nhanh hơn nữa', () => {
  for (const sao of [1, 3, 5]) {
    const yen = tron(sao, 10, xeDo), ngoai = tron(sao, vungCua(sao) + 5, xeDo), doi = tron(sao, 10, xeXanh), ca = tron(sao, vungCua(sao) + 5, xeXanh);
    assert.ok(Math.abs(yen - canTron(sao) - TAM.cho) < 0.4, `${yen}`); assert.ok(yen > ngoai && ngoai > doi && doi > ca, `${sao}: ${yen} ${ngoai} ${doi} ${ca}`);
  }
});
test('đang bị nhìn thấy thì không bao giờ hết tội, và đổi xe trước mắt công an là vô ích', () => {
  const t = moiTruyNa(0, 0, xeDo, 2);
  for (let i = 0; i < 1000; i++) assert.equal(buocTruyNa(t, true, i, 0, xeXanh, 2, 0.1), false);
  assert.ok(t.thay && t.x === 999); assert.ok(dungNguoi(t.ho, xeXanh)); assert.ok(!dungNguoi(t.ho, xeDo));
});
test('bị thấy lại thì trốn từ đầu; khuất sau cột điện một chớp mắt chưa tính là mất dấu', () => {
  const t = moiTruyNa(0, 0, xeDo, 1); buocTruyNa(t, false, 0, 0, xeDo, 1, 0.5); assert.ok(t.thay);
  for (let i = 0; i < 80; i++) buocTruyNa(t, false, 0, 0, xeDo, 1, 0.1); assert.ok(!t.thay && t.an > 5);
  buocTruyNa(t, true, 5, 0, xeDo, 1, 0.1); assert.ok(t.thay && t.an === 0);
});
test('đi bộ thì công an nhìn áo: thay áo là khác người, xuống xe mà mặc áo cũ thì vẫn bị nhận ra', () => {
  assert.ok(dungNguoi(xeDo, { xe: '', ao: 'ba-ba' })); assert.ok(!dungNguoi(xeDo, { xe: '', ao: 'vest' }));
});
test('tầm mắt: thấy xa phía trước, sát bên thì hướng nào cũng thấy, sau lưng ở xa thì không', () => {
  assert.ok(trongTam(0, 50, 0)); assert.ok(!trongTam(0, -50, 0)); assert.ok(trongTam(0, -10, 0)); assert.ok(!trongTam(0, 80, 0)); assert.ok(!trongTam(0, 60, 0, 0.75));
});
