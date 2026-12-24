import assert from 'node:assert/strict';
import test from 'node:test';
import { Collision } from './Collision.ts';
import { bigHeight, isWater } from './dia-hinh.ts';
import { CAO_HANG, CUA, DAN, HANG, NHU, NHU_DU, NHU_XU, PHONG, cachVach, dayNot, diemDan, nenHang, trongHang, tranHang } from './hang.ts';
import { VONG, buocGoong, dai, diemGoong, mayGoong, moiGoong, ray } from './goong.ts';
import { applyRong, heroOpen, newRong, restoreRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

test('các phòng trong hang thông nhau, trần đủ cao, đi bộ được từ cửa tới mọi nhũ vàng', () => {
  const O = 2, seen = new Set<string>(), q: [number, number][] = [[Math.round(PHONG[0].x / O) * O, Math.round(PHONG[0].z / O) * O]]; seen.add(q[0].join());
  while (q.length) { const [x, z] = q.pop()!, y = nenHang(x, z)!; for (const [a, b] of [[O, 0], [-O, 0], [0, O], [0, -O]]) { const X = x + a, Z = z + b, k = `${X},${Z}`; if (seen.has(k) || cachVach(X, Z) < 1 || Math.abs(nenHang(X, Z)! - y) / O > 1.2) continue; seen.add(k); q.push([X, Z]); } }
  const toi = (x: number, z: number) => [...seen].some((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - z) < 2.5; });
  for (const p of PHONG) { assert.ok(toi(p.x, p.z), p.ten); assert.ok(nenHang(p.x, p.z)! > CAO_HANG && tranHang(p.x, p.z) - nenHang(p.x, p.z)! > 6, p.ten); }
  for (const [x, z] of NHU) assert.ok(toi(x, z) && cachVach(x, z) > 1.5, `nhũ ${x}, ${z}`);
  for (let a = 0; a < 12; a++) { const p = PHONG[a % 6], [x, z] = trongHang(p.x + Math.sin(a) * (p.r + 3), p.z + Math.cos(a) * (p.r + 3), 1); assert.ok(cachVach(x, z) > 0.9, `đẩy ra khỏi vách ${a}`); }
  assert.ok(cachVach(DAN.x, DAN.z) > 6);
});
test('cửa hang ngoài đời đứng trên cạn, trước cửa trống', () => {
  const c = new Collision(); addWorldCollision(c); const x = CUA.x + Math.sin(CUA.ry) * 7, z = CUA.z + Math.cos(CUA.ry) * 7, [a, b] = c.resolve(x, z, 0.5, bigHeight(x, z));
  assert.ok(!isWater(x, z) && Math.hypot(a - x, b - z) < 0.2);
});
test('đường ray nằm lọt trong hang, xe goòng chạy hết hai vòng', () => {
  for (const q of ray()) { assert.ok(cachVach(q.x, q.z) > 1.3, `ray sát vách ở ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`); assert.ok(tranHang(q.x, q.z) - q.y > 2.6, `ray sát trần ở ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`); assert.ok(Math.abs(q.doc) < 0.75 && Math.abs(q.cua) < 0.24, `ray gắt ở ${q.x.toFixed(0)}, ${q.z.toFixed(0)}: ${q.doc} ${q.cua}`); }
  let h = 1; const rnd = () => ((h = (h * 16807) % 2147483647) / 2147483647), v = moiGoong(rnd), lo = moiGoong(rnd); let t = 0;
  while (!v.het && t < 200) { buocGoong(v, mayGoong(v), 1 / 60); t += 1 / 60; }
  for (let i = 0; i < 60 * 200 && !lo.het; i++) buocGoong(lo, { nghieng: 0, nhay: false, cui: false }, 1 / 60);
  assert.ok(v.het && v.va === 0 && t > 45 && t < 110, `mất ${t.toFixed(0)} giây, va ${v.va} lần`); assert.ok(diemGoong(v) > 150 && diemGoong(lo) < diemGoong(v) / 3, `${diemGoong(v)} ${diemGoong(lo)}`);
  assert.ok(dai() * VONG > 700);
});
test('gõ đủ nhũ vàng thì có thưởng và mở nhân vật Thợ Hang', () => {
  const r = newRong(), tien = { coins: 0, spendable: 0 }; let xu = 0; for (let i = 0; i < NHU.length; i++) { assert.ok(!heroOpen(r, 'tham-hiem')); xu += applyRong(r, { type: 'go-nhu', i }, tien)!; }
  assert.equal(xu, NHU.length * NHU_XU + NHU_DU); assert.ok(heroOpen(r, 'tham-hiem')); assert.equal(applyRong(r, { type: 'go-nhu', i: 0 }, tien), null); assert.equal(applyRong(r, { type: 'go-nhu', i: 99 }, tien), null);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).nhu, r.nhu); assert.ok(isWater(HANG.x, HANG.z), 'dưới chỗ đặt hang phải là biển, để lưu game không giữ toạ độ trong hang');
});
test('đàn đá: dãy nốt không lặp liền nhau, thuộc càng dài càng nhiều điểm', () => {
  const d = dayNot(); assert.equal(d.length, DAN.toi); for (let i = 1; i < d.length; i++) assert.notEqual(d[i], d[i - 1]);
  assert.equal(diemDan(2), 0); assert.ok(diemDan(3) > 0 && diemDan(9) > diemDan(8) + 12);
});
