import assert from 'node:assert/strict';
import test from 'node:test';
import { BAI, BAN_CO, KARAOKE, NGUYEN_LIEU, XE_PHO, giongMon, goiMon } from '../data/pho-vui.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { roadGap } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { addWorldCollision } from './xay-dung.ts';

test('bài hát: cao độ nằm trong khuông, mỗi bài đủ dài để hát, đúng phách', () => {
  for (const b of BAI) { const s = b.not.reduce((t, n) => t + n[2], 0) * (60 / b.nhip); assert.ok(s > 14 && s < 60, `${b.name} ${s}`); for (const [chu, cao, dai] of b.not) assert.ok((cao === 0 || (cao > 60 && cao < 78)) && dai > 0, `${b.name}: ${chu}`); }
});
test('khách gọi phở: luôn có bánh và thịt, không trùng món, tô đúng mới được nhận', () => {
  let s = 3; const d = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) { const m = goiMon(i / 400, d); assert.equal(m[0], 0); assert.ok(m.some((v) => v > 0 && v < 4)); assert.equal(new Set(m).size, m.length); assert.ok(m.length <= 7 && m.every((v) => v < NGUYEN_LIEU.length)); assert.ok(giongMon([...m].reverse(), m)); assert.ok(!giongMon(m.slice(1), m)); }
});
test('bàn cờ, quán karaoke, xe phở không nằm trên đường, lối vào không bị chặn', () => {
  const c = buildCollision(MAP); addWorldCollision(c);
  for (const [x, z, r] of [[BAN_CO.x, BAN_CO.z, 1.2], [KARAOKE.x, KARAOKE.z, 4], [XE_PHO.x, XE_PHO.z, 2]] as const) assert.ok(roadGap(x, z) > r, `${x},${z}`);
  for (const [x, z] of [[BAN_CO.x + 1.9, BAN_CO.z + 1.4], [KARAOKE.x - 5.2, KARAOKE.z], [XE_PHO.x + 2.6, XE_PHO.z + 1.8], [XE_PHO.x + 0.5, XE_PHO.z - 1.1]] as const) { const [a, b] = c.resolve(x, z, 0.4, 2); assert.ok(Math.hypot(a - x, b - z) < 0.4, `${x},${z} bị chặn`); }
});
