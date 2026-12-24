import test from 'node:test';
import assert from 'node:assert/strict';
import { CAN_TUYET, CONG_TUYET, MO_NHAY, TT } from '../data/truot-tuyet.ts';
import { bigHeight } from './dia-hinh.ts';
import { buocLao, choTuyet, DAI_TUYET, diemLao, moiLao, type Lao, type PhimTuyet } from './truot-tuyet.ts';

const im: PhimTuyet = { trai: false, phai: false, khom: false, ham: false, nhay: false, nam: false };
const lai = (g: Lao): PhimTuyet => {
  if (g.bay) return { ...im, nam: g.bay > 0.1 && g.bay < 0.6 }; const n = CONG_TUYET.find(([s]) => s > g.s + 1) ?? [DAI_TUYET, 0]; let l = n[1]; const x = g.l + ((n[1] - g.l) * 12) / Math.max(12, n[0] - g.s), v = CAN_TUYET.find(([s, q]) => s > g.s && s < g.s + 24 && Math.abs(q - x) < 1.7); if (v) l = v[1] + (g.l > v[1] ? 2.6 : -2.6);
  const muon = Math.atan2(g.l - l, Math.max(5, (v ? v[0] : n[0]) - g.s)), cong = choTuyet(g.s + 6).ry - choTuyet(g.s).ry, e = muon + Math.atan2(Math.sin(cong), Math.cos(cong)) - g.h; return { ...im, trai: e > 0.04, phai: e < -0.04, khom: Math.abs(e) < 0.12 && g.v < 19, ham: Math.abs(e) > 0.45 };
};
test('đường trượt mây: treo cao hơn núi, dốc đều, cổng và người tuyết không chồng nhau', () => {
  assert.ok(DAI_TUYET > 520 && DAI_TUYET < 680, `${DAI_TUYET}`); let truoc = 1e9;
  for (let s = 14; s < DAI_TUYET - 24; s += 4) for (const l of [-9, 0, 9]) { const p = choTuyet(s, l); assert.ok(p.y > bigHeight(p.x, p.z) + 1, `quãng ${s} lệch ${l}: ${p.y.toFixed(1)} và núi ${bigHeight(p.x, p.z).toFixed(1)}`); }
  for (let s = 0; s < DAI_TUYET; s += 5) { const y = choTuyet(s).y; if (!MO_NHAY.some((m) => Math.abs(s - m) < 12)) { assert.ok(y < truoc + 0.05, `quãng ${s}`); truoc = y; } }
  for (const [s, l] of CONG_TUYET) { assert.ok(Math.abs(l) + TT.rong <= TT.nua, `${s}`); for (const [a, b] of CAN_TUYET) assert.ok(Math.abs(a - s) > 6 || Math.abs(b - l) > 5, `${s} ${a}`); }
});
test('trượt mây: lái theo cờ thì cao điểm, buông tay thì văng ra nhưng vẫn tới đích', () => {
  const chay = (f: (g: Lao) => PhimTuyet) => { const g = moiLao(); for (let i = 0; i < 60 * 240 && !g.xong; i++) buocLao(g, f(g), 1 / 60); return g; }, a = chay(lai), b = chay(() => im), tom = (g: Lao) => `${diemLao(g)} điểm, ${g.cong.filter((q) => q === 1).length} cổng, té ${g.nga}, ${g.t.toFixed(1)} giây, trò ${g.tro}, ${g.cuoi}`;
  assert.ok(a.xong && b.xong, `${tom(a)} | ${tom(b)}`); assert.ok(a.cong.filter((q) => q === 1).length >= 8 && diemLao(a) >= 70 && a.nga <= 1, tom(a)); assert.ok(a.t > 25 && a.t < 60, tom(a)); assert.ok(diemLao(b) < 40 && b.nga > 1, tom(b));
});
