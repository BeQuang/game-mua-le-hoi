import assert from 'node:assert/strict';
import test from 'node:test';
import { ANH_CHO, BAI, MOC } from '../data/mang.ts';
import { THA_GIAY, THA_XU, THU } from '../data/thu-cung.ts';
import { bigHeight } from './dia-hinh.ts';
import { baiBaCon, dangBai, loiBai, newMang, taiTro } from './mang.ts';
import { applyRong, newRong, restoreRong, type RongCommand } from './rong.ts';

const rich = { coins: 999, spendable: 999 };
test('mạng xã hội: làm chuyện hay thì có bài, đủ mốc thì được tài trợ đúng một lần', () => {
  const m = newMang(); let got = 0;
  for (let i = 0; i < 4000 && m.moc < MOC.length; i++) { dangBai(m, 'dua', 'Vòng phố đêm', i); got += taiTro(m) ?? 0; }
  assert.equal(m.moc, MOC.length); assert.equal(got, MOC.reduce((s, q) => s + q[1], 0));
  assert.equal(taiTro(m), null); assert.ok(m.bai.length <= 24);
  for (const k of Object.keys(BAI) as (keyof typeof BAI)[]) for (let t = 0; t < 6; t++) { const q = loiBai({ k, v: 'Tên', t, like: 1 }); assert.ok(q.loi && q.binh && !q.loi.includes('{')); }
  for (let d = 0; d < 30; d++) assert.equal(new Set(baiBaCon(d, 12)).size, 12);
});
test('đăng ảnh có giãn cách, lưu rồi mở lại còn nguyên, dữ liệu hỏng thì bỏ qua', () => {
  const r = newRong(), up: RongCommand = { type: 'dang-anh', id: 'vinh' };
  assert.equal(applyRong(r, up, rich), 0); assert.equal(applyRong(r, up, rich), null);
  r.time += ANH_CHO; assert.notEqual(applyRong(r, up, rich), null); assert.equal(r.mang.bai.length, 2);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).mang, r.mang);
  assert.deepEqual(restoreRong({ mang: { fan: 'x', bai: [{ k: 'zz' }, null], moc: 99 } }).mang, newMang());
});
test('thú cưng: nhận nuôi mất tiền, dẫn từng con, mèo tha xu theo giờ, chỗ đứng trên đất khô', () => {
  const r = newRong();
  for (const t of THU) { assert.ok(bigHeight(t.x, t.z) > 0.6, t.id); assert.equal(applyRong(r, { type: 'nhan-nuoi', id: t.id }, { coins: 1, spendable: 1 }), null); }
  assert.equal(applyRong(r, { type: 'nhan-nuoi', id: 'meo' }, rich), -THU.find((t) => t.id === 'meo')!.price); assert.equal(r.theo, 'meo');
  assert.equal(applyRong(r, { type: 'dan-thu', id: 'cho' }, rich), null); assert.equal(applyRong(r, { type: 'thu-tha' }, rich), null);
  r.time += THA_GIAY; assert.equal(applyRong(r, { type: 'thu-tha' }, rich), THA_XU); assert.equal(applyRong(r, { type: 'thu-tha' }, rich), null);
  assert.equal(applyRong(r, { type: 'dan-thu', id: '' }, rich), 0);
  const back = restoreRong(JSON.parse(JSON.stringify(r))); assert.deepEqual(back.thu, ['meo']); assert.equal(back.theo, '');
});
