import assert from 'node:assert/strict';
import test from 'node:test';
import { BEN, RACES } from '../data/rong.ts';
import { clearWater, waterWay } from './duong-nuoc.ts';

test('mọi chặng đua thuyền và mọi bến đều có đường nước đi được', () => {
  for (const r of RACES.filter((q) => q.way === 'nuoc')) {
    let [x, z] = r.at as number[];
    for (const [gx, gz] of r.gates) { assert.ok(clearWater(gx, gz, 2.6), `${r.id} cổng ${gx},${gz} bị vướng`); const w = waterWay(x, z, gx, gz), d = Math.hypot(gx - x, gz - z); assert.ok(w.length < d * 1.6 + 20, `${r.id} ${gx},${gz} vòng quá xa`); if (w.line.length > 2) for (const [a, b] of w.line.slice(1, -1)) assert.ok(clearWater(a, b)); x = gx; z = gz; }
  }
  for (const a of BEN) for (const b of BEN) if (a !== b) { const w = waterWay(a.x, a.z, b.x, b.z), d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(w.line.length > 2 || d < 90 || w.length < d * 3, `${a.name} tới ${b.name}`); }
});
