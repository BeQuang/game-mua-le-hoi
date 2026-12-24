import test from 'node:test';
import assert from 'node:assert/strict';
import { buocLan, LAN, nem, soDiem, tongDiem, xepKy, xongLan } from './bowling.ts';
import { choiGame, KHONG, moiGame, vua, type Game, type Nut } from './may-game.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { BOWLING, CAU_TAU, KHACH_SAN, NHA_PB, QUAN_GAME } from '../data/pho-bien.ts';

const ngauNhien = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const cu = (x: number, goc: number, luc: number, xoay: number) => { const l = nem(xepKy(), x, goc, luc, xoay); while (!xongLan(l)) buocLan(l, 1 / 60); return l.ky.filter((k) => k.nga).length; };
test('bowling: ném khéo có strike, ném lệch thì rơi máng, ky nào cũng có lúc đổ', () => {
  assert.equal(cu(0, 0.2, 0.7, 0), 0); let strike = 0, tong = 0, n = 0; for (let x = -0.3; x <= 0.3; x += 0.02) for (const xoay of [-0.6, 0, 0.6]) { const k = cu(x, 0, 0.7, xoay); n++; tong += k; if (k === 10) strike++; }
  assert.ok(strike >= 3 && strike < n * 0.45, `${strike}/${n} strike`); assert.ok(tong / n > 4 && tong / n < 9, `trung bình ${tong / n}`); assert.equal(xepKy().length, 10); assert.ok(LAN.dai < LAN.het);
});
test('bowling: sổ điểm tính đúng strike, spare và cú thêm ở lượt cuối', () => {
  assert.equal(tongDiem(Array(7).fill(10)), 150); assert.ok(soDiem(Array(7).fill(10)).xong); assert.equal(tongDiem([3, 4, 3, 4, 3, 4, 3, 4, 3, 4]), 35); assert.equal(tongDiem([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]), 75); assert.equal(tongDiem([10, 3, 4, 0, 0, 0, 0, 0, 0]), 24);
  const s = soDiem([10, 3]); assert.deepEqual([s.luot, s.cu, s.con, s.xong], [1, 1, 7, false]); assert.equal(s.o[0].tong, null); const c = soDiem([0, 0, 0, 0, 0, 0, 0, 0, 10]); assert.deepEqual([c.luot, c.cu, c.con, c.xong], [4, 1, 10, false]); assert.ok(soDiem([0, 0, 0, 0, 0, 0, 0, 0, 3, 4]).xong); assert.ok(!soDiem([0, 0, 0, 0, 0, 0, 0, 0, 3, 7]).xong);
});
const choi = (id: Game['loai'], giay: number, nut: (g: Game, i: number) => Partial<Nut>) => { const r = ngauNhien(42), g = moiGame(id, r); for (let i = 0; i < giay * 60 && !g.thua; i++) choiGame(g, { ...KHONG, ...nut(g, i) }, 1 / 60, r); return g; };
test('game thùng: rắn ăn mồi dài ra, đâm vào mình thì thua', () => {
  const g = choi('ran-san-moi', 60, (q, i) => { if (q.loai !== 'ran-san-moi' || i % 4) return {}; const [x, y] = q.than[0], [a, b] = q.moi; return a !== x ? (a > x ? { phai: true } : { trai: true }) : b > y ? { xuong: true } : { len: true }; }); assert.ok(g.diem >= 5, `${g.diem}`); assert.ok(g.loai === 'ran-san-moi' && g.than.length >= 3 + g.an - 1);
});
test('game thùng: xếp gạch ăn hàng được, xếp bừa thì đầy', () => {
  assert.ok(choi('xep-gach', 120, (_, i) => ({ tha: i % 20 === 0 })).thua);
  // Người máy tham lam: thử mọi chỗ, chọn chỗ thấp ít lỗ.
  const r = ngauNhien(7), g = moiGame('xep-gach', r); if (g.loai !== 'xep-gach') return; for (let n = 0; n < 120 && !g.thua; n++) { let tot = 1e9, chon: [[number, number][], number] = [g.o4, g.x], o = g.o4; for (let q = 0; q < 4; q++) { for (let x = 0; x < 10; x++) { if (!vua(g, o, x, g.y)) continue; let y = g.y; while (vua(g, o, x, y + 1)) y++; const dat = new Set(o.map(([a, b]) => (y + b) * 10 + x + a)); let lo = 0, cao = 0; for (let c = 0; c < 10; c++) { let gap = false; for (let h = 0; h < 18; h++) { const day = !!g.o[h * 10 + c] || dat.has(h * 10 + c); if (day && !gap) { gap = true; cao += 18 - h; } if (!day && gap) lo++; } } const d = lo * 7 + cao - y * 0.2; if (d < tot) { tot = d; chon = [o, x]; } } o = o.map(([a, b]) => [-b, a]); } [g.o4, g.x] = chon; choiGame(g, { ...KHONG, tha: true }, 1 / 60, r); }
  assert.ok(g.hang >= 20 && g.diem > 800, `${g.hang} hàng, ${g.diem} điểm`);
});
test('game thùng: phá gạch đỡ bóng thì ăn điểm, bỏ mặc thì hết mạng', () => {
  const g = choi('pha-gach', 90, (q, i) => { if (q.loai !== 'pha-gach') return {}; const b = [...q.bong].sort((a, c) => c.y - a.y)[0], d = b ? b.x + Math.sin(i / 50) * 12 - q.vot : 0; return { xoay: q.cho, trai: d < -3, phai: d > 3 }; }); assert.ok(g.diem >= 200, `${g.diem}`); assert.ok(choi('pha-gach', 60, (q) => ({ xoay: q.loai === 'pha-gach' && q.cho, trai: true })).thua);
});
test('Phố Biển: nhà nằm trên đất phẳng, không lấn ra đường, cầu tàu vươn ra biển', () => {
  for (const [x, z, r] of [...KHACH_SAN.map((k) => [-839.6, k[1], 6]), ...NHA_PB.map(([a, b]) => [a, b, 4.5]), [BOWLING.x, BOWLING.z, 6.7], [QUAN_GAME.x, QUAN_GAME.z, 5.2]]) { assert.ok(Math.abs(bigHeight(x, z) - 2.2) < 0.35, `${x} ${z} cao ${bigHeight(x, z)}`); assert.ok(roadGap(x, z) > r - 0.5, `${x} ${z} cách đường ${roadGap(x, z)}`); }
  assert.ok(bigHeight(CAU_TAU.x, CAU_TAU.z) > CAU_TAU.y - 0.6 && bigHeight(CAU_TAU.x - CAU_TAU.doan * 10, CAU_TAU.z) < -0.6);
});
