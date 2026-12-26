import assert from 'node:assert/strict';
import test from 'node:test';
import { PHAO, SI, TOT, TUONG, XE, banMoi, biChieu, di, luiLai, mayDanh, nuocDi, toi, type Ban } from './co-tuong.ts';

const dem = (b: Ban, ben: 1 | -1, d: number): number => { const l = nuocDi(b, ben); if (d === 1) return l.length; let n = 0; for (const m of l) { const an = di(b, m); n += dem(b, -ben as 1 | -1, d - 1); luiLai(b, m, an); } return n; };
test('cờ tướng: số nước đi từ thế đầu khớp với con số đã được kiểm chứng', () => {
  const b = banMoi(); assert.equal(dem(b, 1, 1), 44); assert.equal(dem(b, 1, 2), 1920); assert.equal(dem(b, 1, 3), 79666); assert.deepEqual(b, banMoi());
});
test('hai tướng nhìn mặt nhau, pháo cách ngòi, chiếu bí', () => {
  const b = new Int8Array(90); b[4] = -TUONG; b[85] = TUONG; assert.ok(biChieu(b, 1));
  b[49] = TOT; assert.ok(!biChieu(b, 1)); assert.ok(nuocDi(b, 1).every((m) => Math.floor(m / 100) !== 49 || toi(m) === 40)); // tốt che mặt tướng chỉ được đi thẳng
  const c = new Int8Array(90); c[4] = -TUONG; c[84] = TUONG; c[40] = PHAO; assert.ok(!biChieu(c, -1)); c[22] = -SI; assert.ok(biChieu(c, -1));
  const d = new Int8Array(90); d[4] = -TUONG; d[84] = TUONG; d[0 + 9 * 5] = XE; d[8 + 9] = XE; const m = mayDanh(d, 1, 3)!; di(d, m); assert.equal(nuocDi(d, -1).length, 0, 'máy phải thấy nước chiếu bí');
});
test('máy khá thắng máy dễ, không bao giờ đi sai luật', () => {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, b = banMoi(); let ben: 1 | -1 = 1, n = 0;
  for (; n < 160; n++) { const l = nuocDi(b, ben); if (!l.length) break; const m = ben > 0 ? mayDanh(b, 1, 2, 400, 0, rnd)! : mayDanh(b, -1, 1, 100, 160, rnd)!; assert.ok(l.includes(m)); di(b, m); ben = -ben as 1 | -1; }
  assert.ok(!nuocDi(b, ben).length && ben === -1, `sau ${n} nước chưa thắng`);
});
