import assert from 'node:assert/strict';
import test from 'node:test';
import { BAN_CUNG, bayBia, DE_THI, duongNgua, VONG_DAI, VONG_THI } from '../data/kinh-thanh.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { heroOf } from '../data/rong.ts';
import { bigHeight, isWater, roadGap } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { heroOpen, newRong } from './rong.ts';
import { addWorldCollision } from './xay-dung.ts';

test('đường ngựa chạy khép kín, liền mạch, luôn nằm trên mặt đường và không vướng vật cản', () => {
  const c = buildCollision(MAP); addWorldCollision(c);
  let p = duongNgua(0); const dau = p;
  for (let s = 1; s <= VONG_DAI; s++) {
    const q = duongNgua(s), l = Math.hypot(q.x - p.x, q.z - p.z); assert.ok(l > 0.9 && l < 1.05, `đứt đoạn ở ${s}`);
    const h = Math.atan2(q.x - p.x, q.z - p.z) - (p.ry + q.ry) / 2; assert.ok(Math.abs(Math.sin(h)) < 0.06, `sai hướng ở ${s}`);
    assert.ok(roadGap(q.x, q.z) < 0, `ra khỏi đường ở ${s}`); const y = bigHeight(q.x, q.z) + 0.2, [x, z] = c.resolve(q.x, q.z, 0.5, y); assert.ok(Math.hypot(x - q.x, z - q.z) < 0.05, `vướng ở ${s}`); p = q;
  }
  assert.ok(Math.hypot(p.x - dau.x, p.z - dau.z) < 1.1);
});
test('bia bắn cung đứng ngoài lòng đường, trên cạn, mỗi vòng một kiểu', () => {
  for (let v = 0; v < BAN_CUNG.vong; v++) for (const b of bayBia(v)) { const p = duongNgua(b.s, b.lech); assert.ok(roadGap(p.x, p.z) > -1.8 && !isWater(p.x, p.z), `bia ${b.s}`); assert.ok(b.s < VONG_DAI); }
  assert.notDeepEqual(bayBia(0), bayBia(1));
});
test('đề thi: đủ câu cho ba vòng, bốn đáp án khác nhau; đỗ cao thì mở Trạng Nguyên', () => {
  assert.ok(DE_THI.length >= VONG_THI.reduce((s, v) => s + v.cau, 0) * 2); assert.equal(new Set(DE_THI.map((q) => q.hoi)).size, DE_THI.length);
  for (const q of DE_THI) assert.equal(new Set([q.dung, ...q.sai]).size, 4, q.hoi);
  const r = newRong(); assert.ok(!heroOpen(r, 'trang-nguyen') && !heroOpen(r, 'than-tien')); r.games = { 'thi-trang': 90, 'ky-xa': 180 }; assert.ok(heroOpen(r, 'trang-nguyen') && heroOpen(r, 'than-tien')); assert.equal(heroOf('trang-nguyen').id, 'trang-nguyen');
});
