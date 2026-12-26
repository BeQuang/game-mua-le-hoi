import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { CROSS, POIS, SEA } from '../data/the-gioi.ts';
import { PARKED, XE } from '../data/xe.ts';
import { wayTo } from './chi-duong.ts';
import { bigHeight, field, inVillage, isWater } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { floorHeight } from './terrain.ts';
import { addWorldCollision } from './xay-dung.ts';
import { newXe, stepXe, type XeInput } from './xe.ts';

const col = buildCollision(MAP);
addWorldCollision(col);
const go = (id: Parameters<typeof newXe>[0], x: number, z: number, ry: number, seconds: number, input: Partial<XeInput>, y?: number) => {
  const b = newXe(id, x, z, ry, MAP), events: string[] = [];
  if (y !== undefined) { b.y = y; b.grounded = false; b.v = 25; }
  for (let t = 0; t < seconds; t += 1 / 60) { const e = stepXe(b, { gas: 0, steer: 0, up: false, down: false, ...input }, 1 / 60, MAP, col); if (e) events.push(e.kind); }
  return { b, events };
};

test('xe con chạy thẳng trên phố, không vượt tốc độ tối đa', () => {
  const { b } = go('xe-con', 260, 2, Math.PI / 2, 4, { gas: 1 });
  assert.ok(b.x > 285 && Math.abs(b.z - 2) < 1.5, `${b.x} ${b.z}`);
  assert.ok(b.v > 12 && b.v <= XE['xe-con'].top);
});
test('xe đâm vào nhà thì dừng, không xuyên qua', () => {
  const { b, events } = go('xe-the-thao', 380, -48, Math.PI, 5, { gas: 1 });
  assert.ok(b.z > -64, String(b.z));
  assert.ok(events.includes('va'));
});
test('xe chạy qua được cả hai cây cầu, xe xuống biển thì chìm', () => {
  const out = go('xe-con', 40, 42, Math.PI / 2, 6, { gas: 1 }).b;
  assert.ok(out.x > 100 && out.y > 2, `${out.x} ${out.y}`);
  assert.ok(go('xe-con', 180, 150, -Math.PI / 2, 14, { gas: 1 }).events.includes('chim'));
});
test('ca nô chạy dưới nước, không leo lên bờ', () => {
  const { b } = go('ca-no', 6.4, 82, 0, 20, { gas: 1 });
  assert.ok(b.z > 200 && isWater(b.x, b.z) && b.y === SEA, `${b.x} ${b.z}`);
});
test('máy bay lấy đà rồi cất cánh, trực thăng bay lên và đứng yên trên nóc', () => {
  const { b } = go('may-bay', 372, -268, Math.PI / 2, 9, { gas: 1, up: true });
  assert.ok(b.y > 40, String(b.y));
  const h = go('truc-thang', 380, -63.5, 0, 3, { up: true }).b;
  assert.ok(h.y > floorHeight(MAP, 380, -63.5) + 12);
  assert.ok(floorHeight(MAP, 380, -63.5) > 65);
});
test('diều lượn rời núi thì bay xa và xuống từ từ', () => {
  const { b } = go('dieu-luon', -44, -470, 0, 12, {}, bigHeight(-44, -470) + 25);
  assert.ok(b.z > -400 && b.y > 15, `${b.z} ${b.y}`);
});
test('chỗ đậu xe hợp lệ: xe trên cạn, thuyền dưới nước, không kẹt trong nhà', () => {
  for (const [id, x, z] of PARKED) {
    if (XE[id].way === 'nuoc') { assert.ok(inVillage(x, z) || isWater(x, z), `${id} ${x},${z} phải ở dưới nước`); continue; }
    assert.ok(floorHeight(MAP, x, z) > 0.3, `${id} ${x},${z} đang ở dưới nước`);
    const [px, pz] = col.resolve(x, z, XE[id].half, floorHeight(MAP, x, z) + 0.4);
    assert.ok(Math.hypot(px - x, pz - z) < 0.05, `${id} ${x},${z} vướng vật cản`);
  }
});
test('mọi ngã rẽ và trạm xe buýt đều có đường tới, đường dẫn liền mạch', () => {
  for (const [x, z] of [...Object.values(CROSS), ...POIS.filter((p) => p.bus).map((p) => p.bus!)]) {
    const w = wayTo(0, 40, x, z);
    for (let i = 1; i < w.line.length; i++) assert.ok(Math.hypot(w.line[i][0] - w.line[i - 1][0], w.line[i][1] - w.line[i - 1][1]) < 80, `đứt đoạn khi tới ${x},${z}`);
    if (!inVillage(x, z)) assert.ok(w.length < 2600 && w.length > 90, `${x},${z}: ${w.length}`);
  }
  for (const p of POIS) if (p.bus && !inVillage(...p.bus)) { const [px, pz] = col.resolve(p.bus[0], p.bus[1] + 2.2, 0.4, floorHeight(MAP, p.bus[0], p.bus[1] + 2.2)); assert.ok(Math.hypot(px - p.bus[0], pz - p.bus[1] - 2.2) < 1.2, `trạm ${p.id} bị kẹt`); }
});
test('đường không quá dốc và không bị nhà che', () => {
  for (const r of field().roads) for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1], b = r.line[i];
    assert.ok(Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z) < 0.36, `${r.a}-${r.b} quá dốc`);
    if (inVillage(b.x, b.z)) continue;
    const [px, pz] = col.resolve(b.x, b.z, 1.2, b.y);
    assert.ok(Math.hypot(px - b.x, pz - b.z) < 0.1, `${r.a}-${r.b} có vật chắn ở ${b.x.toFixed()},${b.z.toFixed()}`);
  }
});
