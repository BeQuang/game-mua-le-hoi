import assert from 'node:assert/strict';
import test from 'node:test';
import { PHAN, TRUYEN, VAI } from '../data/cot-truyen.ts';
import { ANH, TRO_CHOI, raceOf } from '../data/rong.ts';
import { XE } from '../data/xe.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { Collision } from './Collision.ts';
import { bigHeight, inVillage, isWater } from './dia-hinh.ts';
import { CAO_VU_TRU, TRANG, caoTrang } from './mat-trang.ts';
import { SEA } from '../data/the-gioi.ts';
import { gocVitOf } from '../data/vit-vang.ts';
import { canhOf } from '../data/phim.ts';
import { clearWater } from './duong-nuoc.ts';
import { applyRong, newRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

const c = new Collision();
addWorldCollision(c);
void MAP;
const free = (x: number, z: number, what: string, r = 0.6, moon = false) => { if (moon) { const y = caoTrang(x, z)!, [a, b] = c.resolve(x, z, r, y); assert.ok(y > CAO_VU_TRU && Math.hypot(x - TRANG.x, z - TRANG.z) < 120 && Math.hypot(a - x, b - z) < 2.5, what); return; } if (inVillage(x, z)) return; assert.ok(!isWater(x, z), `${what} dưới nước`); const [a, b] = c.resolve(x, z, r, bigHeight(x, z)); assert.ok(Math.hypot(a - x, b - z) < 2.5, `${what} kẹt trong vật cản, bị đẩy tới ${a.toFixed(1)},${b.toFixed(1)}`); };

test('mọi bước cốt truyện đặt ở chỗ đi tới được', () => {
  TRUYEN.forEach((q, i) => {
    assert.equal(q.buoc[0].k, 'gap', `chương ${i + 1} phải mở đầu bằng gặp người`);
    q.buoc.forEach((b, j) => {
      const at = `chương ${i + 1} bước ${j + 1}`;
      if (b.k === 'gap' || b.k === 'do' || b.k === 'chon' || b.k === 'cho') { assert.ok(VAI[b.who], `${at}: chưa có vai ${b.who}`); free(...b.at, at, 0.6, b.trang); }
      if (b.k === 'do') assert.ok(b.chon[b.dung]);
      if (b.k === 'len') { for (const p of [...b.gac.flat(), ...b.lay, b.den]) free(...p, at); free(b.vao[0], b.vao[1], at); }
      if (b.k === 'doi') { assert.ok(VAI[b.who]); free(b.at[0], b.at[1], at); }
      if (b.k === 'cho') free(...b.den, at, 1.2);
      if (b.k === 'toi') free(...b.at, at);
      if (b.k === 'lam' || b.k === 'thu-tu') for (const p of b.at) free(p[0], p[1], at, 0.6, b.trang);
      if (b.k === 'nhat') for (const p of b.at) if (b.day) assert.ok(bigHeight(p[0], p[1]) < SEA - 6, at); else if (b.muon && XE[b.muon.xe].way === 'nuoc') assert.ok(clearWater(p[0], p[1], 2), at); else free(p[0], p[1], at, 0.6, b.trang);
      if (b.k === 'phim') assert.ok(canhOf(b.canh));
      if (b.k === 'tro') { assert.ok(TRO_CHOI[b.id], at); free(...b.at, at, 0.6, b.trang); }
      if (b.k === 'vit') assert.ok(gocVitOf(b.goc), at);
      if (b.k === 'dua') assert.ok(raceOf(b.race));
      if (b.k === 'chup') assert.ok(ANH.some((a) => a.id === b.anh));
      if (b.k === 'duoi') for (const p of [b.tu, ...b.qua]) if (XE[b.xe].way === 'nuoc') assert.ok(clearWater(...p, 2.6), `${at}: ${p} vướng đá hoặc bờ`); else free(...p, at, 1.2);
      if (b.muon) { const [x, z] = b.muon.at; if (XE[b.muon.xe].way === 'nuoc') assert.ok(clearWater(x, z, 2), `${at}: xe mượn`); else free(x, z, `${at}: xe mượn`, 1.2); }
    });
  });
});
test('cốt truyện đi đúng thứ tự, xong chương mới có thưởng', () => {
  const r = newRong(), money = { coins: 0, spendable: 0 };
  assert.equal(applyRong(r, { type: 'truyen', ch: 1, step: 0 }, money), null);
  assert.equal(applyRong(r, { type: 'truyen', ch: 0, step: 1 }, money), null);
  let got = 0;
  TRUYEN.forEach((q, ch) => q.buoc.forEach((_, step) => { const pay = applyRong(r, { type: 'truyen', ch, step }, money); assert.notEqual(pay, null); got += pay!; }));
  assert.deepEqual(r.story, [TRUYEN.length, 0]);
  assert.equal(got, TRUYEN.reduce((s, q) => s + q.xu, 0));
  for (const q of TRUYEN) if (q.xe) assert.ok(r.cars.includes(q.xe));
  assert.equal(applyRong(r, { type: 'truyen', ch: TRUYEN.length, step: 0 }, money), null);
});
test('nhảy cóc cốt truyện chỉ đi tới đầu phần sau và không có thưởng', () => {
  const r = newRong(), money = { coins: 0, spendable: 0 }; assert.deepEqual(PHAN.map((p) => p.tu).sort((a, b) => a - b), PHAN.map((p) => p.tu)); assert.ok(PHAN.every((p) => TRUYEN[p.tu]));
  assert.equal(applyRong(r, { type: 'nhay-chuong', ch: 7 }, money), null); assert.equal(applyRong(r, { type: 'nhay-chuong', ch: 45 }, money), 0); assert.deepEqual(r.story, [45, 0]); assert.equal(applyRong(r, { type: 'nhay-chuong', ch: 10 }, money), null);
});
