import test from 'node:test';
import assert from 'node:assert/strict';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { buocChay, choSafari, daiSafari, diemChay, diemHo, HO, HOA_THACH, ke, mach, moiChay, moiHo, NHAT, quet, type Chay } from './khung-long.ts';
import { KL } from '../data/khung-long.ts';

const ngau = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
test('khai quật: bốn bộ xương nằm gọn trong hố, không chạm nhau, quét đủ thì trọn điểm', () => {
  for (let i = 1; i < 60; i++) { const h = moiHo(ngau(i * 71)); HOA_THACH.forEach((t, k) => assert.equal(h.an.filter((a) => a === k).length, t.dai)); h.an.forEach((a, o) => { if (a >= 0) for (const e of ke(o)) assert.ok(h.an[e] < 0 || h.an[e] === a); }); }
  const h = moiHo(ngau(5)); h.an.forEach((a, o) => { if (a >= 0) assert.notEqual(quet(h, o), 'dat'); }); assert.ok(h.xong && h.du.every(Boolean)); assert.equal(diemHo(h), 100); assert.equal(quet(h, 0), 'cu');
  const q = moiHo(ngau(9)); for (let o = 0, n = 0; n < NHAT; o++) if (quet(q, o) !== 'cu') n++; assert.ok(q.xong && diemHo(q) < 100);
});
test('khai quật: biết nghe lời mách thì hơn hẳn quét bừa', () => {
  const choi = (khon: boolean, s: number) => { const r = ngau(s), h = moiHo(r); while (!h.xong) { const diem = h.dao.map((d, o) => { if (d) return -1; if (!khon) return r(); let v = 0; for (const e of ke(o)) if (h.dao[e]) v += h.an[e] >= 0 ? (h.du[h.an[e]] ? -9 : 5) : mach(h, e) ? 0.6 * mach(h, e) : -4; return v + r() * 0.5; }), cao = Math.max(...diem.filter((_, o) => !h.dao[o])); quet(h, diem.indexOf(cao)); } return diemHo(h); };
  const tb = (k: boolean) => Array.from({ length: 80 }, (_, i) => choi(k, i * 37 + 3)).reduce((a, b) => a + b, 0) / 80, a = tb(true), b = tb(false); assert.ok(a > b + 18 && a > 60, `khôn ${a}, bừa ${b}`); assert.ok(HO * HO > NHAT);
});
const lai = (c: Chay, khon: boolean) => { for (let i = 0; i < 60 * 120 && !c.xong; i++) { let m = c.lech; if (khon) { const g = c.vat.filter((o) => !o.an && o.s > c.s - 1 && o.s < c.s + 15); let tot = -1e9; for (const l of [-2.6, -1, 0, 1, 2.6]) { let d = -Math.abs(l - c.lech) * 0.2; for (const o of g) { const gan = Math.abs(o.lech - l) < 1.5; if (gan) d += o.k === 'thit' || o.k === 'gio' ? 2 : -9; } if (d > tot) { tot = d; m = l; } } } buocChay(c, Math.max(-1, Math.min(1, (m - c.lech) * 3)), khon && c.gap < 7, 1 / 60); } return c; };
test('safari: lái khéo thì thoát, đứng yên một làn thì bị ngoạm', () => {
  let thoat = 0, bi = 0; for (let i = 1; i < 25; i++) { const a = lai(moiChay(ngau(i * 91)), true), b = lai(moiChay(ngau(i * 91)), false); if (a.xong === 1 && diemChay(a) >= 80) thoat++; if (b.xong !== 1 || b.mang < 3) bi++; } assert.ok(thoat >= 16, `thoát ${thoat}/24`); assert.ok(bi >= 14, `bị ngoạm ${bi}/24`);
});
test('thung lũng: đường safari khép kín, êm; nhà, chuồng, hố nằm trên đất phẳng ngoài mặt đường', () => {
  assert.ok(daiSafari() > 400 && daiSafari() < 620, `${daiSafari()}`); let truoc = choSafari(0); for (let s = 2; s <= daiSafari(); s += 2) { const q = choSafari(s), g = Math.abs(Math.atan2(Math.sin(q.ry - truoc.ry), Math.cos(q.ry - truoc.ry))); assert.ok(Math.hypot(q.x - truoc.x, q.z - truoc.z) < 2.6 && g < 0.5, `s=${s} rẽ ${g}`); assert.ok(roadGap(q.x, q.z) <= 0.5); truoc = q; }
  for (const [p, r] of [[KL.nha, 8], [KL.xuong, 2.8], [KL.chuong, KL.chuong.r], [KL.ho, 4.5], [KL.coDai, KL.coDai.r + 5], [KL.dan, KL.dan.r + 3]] as const) { assert.ok(roadGap(p.x, p.z) > r, `${p.x} ${p.z}: ${roadGap(p.x, p.z)}`); assert.ok(Math.abs(bigHeight(p.x, p.z) - 3) < 0.6, `${bigHeight(p.x, p.z)}`); }
});
