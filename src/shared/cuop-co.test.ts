import assert from 'node:assert/strict';
import test from 'node:test';
import { bigHeight } from './dia-hinh.ts';
import { CC, SAN_CO, VAT_CAN, buoc, capNhatNguoi, chan, chayTran, deCo, giuTrong, goiTran, moTran, tranCo, lamUot, type ViecCo } from './cuop-co.ts';

const gieo = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
test('sân cướp cờ bằng phẳng, đế cờ trống, đi được từ đế này sang đế kia', () => {
  for (let x = -SAN_CO.rong; x <= SAN_CO.rong; x += 4) for (let z = -SAN_CO.dai; z <= SAN_CO.dai; z += 4) assert.ok(Math.abs(bigHeight(SAN_CO.x + x, SAN_CO.z + z) - 1.85) < 0.15, `${x},${z} cao ${bigHeight(SAN_CO.x + x, SAN_CO.z + z)}`);
  for (const d of [0, 1] as const) { const c = deCo(d); assert.ok(!VAT_CAN.some((v) => Math.hypot(v.x - c.x, v.z - c.z) < 3)); }
  let [x, z] = [0, -SAN_CO.de]; for (let i = 0; i < 400 && Math.hypot(x, z - SAN_CO.de) > 1; i++) { const [a, b] = buoc(x, z, 0, SAN_CO.de), l = Math.hypot(a - x, b - z) || 1; [x, z] = giuTrong(x + ((a - x) / l) * 0.3, z + ((b - z) / l) * 0.3); } assert.ok(Math.hypot(x, z - SAN_CO.de) <= 1, `kẹt ở ${x},${z}`);
  assert.ok(chan(0, -20, 0, 20) && !chan(-15, -10, -15, 10));
});
test('máy đấu với máy: có người cướp được cờ, trận luôn kết thúc', () => {
  let diem = 0, thang = [0, 0], lay = 0, ra = 0;
  for (let s = 1; s <= 12; s++) { const t = tranCo(), rnd = gieo(s * 77), viec: ViecCo[] = []; capNhatNguoi(t, []); assert.equal(t.ng.length, 8); let i = 0; while (!t.het && i++ < CC.giay * 31) viec.push(...chayTran(t, 1 / 30, rnd)); assert.ok(t.het); diem += t.tiSo[0] + t.tiSo[1]; thang[0] += t.tiSo[0]; thang[1] += t.tiSo[1]; lay += viec.filter((v) => v.v === 'lay').length; ra += viec.filter((v) => v.v === 'ra').length; assert.equal(viec.filter((v) => v.v === 'diem').length, t.tiSo[0] + t.tiSo[1]); }
  if (process.env.IN) console.log({ diem, thang, lay, ra }); assert.ok(diem >= 12 && lay > diem && ra > 60, JSON.stringify({ diem, thang, lay, ra })); assert.ok(Math.min(...thang) > Math.max(...thang) * 0.35, thang.join());
});
test('người thật thay chỗ máy, ướt nhẹp thì rớt cờ, gói tin mở ra đúng', () => {
  const t = tranCo(), viec: ViecCo[] = []; capNhatNguoi(t, [{ id: 'a', doi: 0 }, { id: 'b', doi: 0 }]); assert.equal(t.ng.filter((q) => q.doi === 0 && q.may).length, 2); assert.equal(t.ng.filter((q) => q.doi === 1).length, 4);
  const a = t.ng.find((q) => q.id === 'a')!; a.x = 0; a.z = SAN_CO.de; viec.push(...chayTran(t, 1 / 30, gieo(3))); assert.equal(t.co[1].giu, 'a'); a.che = 0; lamUot(t, a, 60, viec); lamUot(t, a, 60, viec); assert.equal(t.co[1].giu, ''); assert.ok(a.ra > 0 && t.co[1].dat === 0);
  const u = tranCo(); assert.ok(moTran(u, JSON.parse(JSON.stringify(goiTran(t))))); assert.equal(u.ng.length, 6); assert.equal(u.co[1].dat, 0); assert.ok(!moTran(u, [1, 2]));
  a.ra = 0; a.x = 0; a.z = SAN_CO.de; chayTran(t, 1 / 30, gieo(4)); assert.equal(t.co[1].giu, 'a'); a.z = -SAN_CO.de; assert.ok(chayTran(t, 1 / 30, gieo(5)).some((v) => v.v === 'diem' && v.ai === 'a')); assert.deepEqual(t.tiSo, [1, 0]);
  t.co[1].giu = 'a'; capNhatNguoi(t, [{ id: 'b', doi: 0 }]); assert.equal(t.co[1].giu, ''); assert.equal(t.ng.filter((q) => q.may && q.doi === 0).length, 3);
});
