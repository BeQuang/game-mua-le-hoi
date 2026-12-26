import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DOC, DOC_THUONG, DOC_XU } from '../data/rong.ts';
import { addPlatform, platformAt } from './san.ts';
import { BEN, BIRDS, HEROES, RACES } from '../data/rong.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { XE } from '../data/xe.ts';
import { apply, newPlayer, restore } from './game.ts';
import { isWater } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { CA_MOI, NUOC, caCan, type Nuoc } from '../data/ca.ts';
import { CHUYEN_PHU, VAI_PHU } from '../data/chuyen-phu.ts';
import { VAI } from '../data/cot-truyen.ts';
import { KET_DAY, NHA_DAT } from '../data/nha.ts';
import { NGAY_XU, viecNgay } from '../data/viec-ngay.ts';
import { applyRong, loiOf, heroOpen, medalOf, newRong, phanTram, restoreRong, tienDo } from './rong.ts';
import { floorHeight } from './terrain.ts';
import { onPavement } from './xe.ts';
import { addWorldCollision } from './xay-dung.ts';

const rich = () => { const s = newPlayer('a'); s.coins = 500; return s; };
test('chở khách được trả tiền theo quãng đường, chuỗi chuyến được thêm, chạy ẩu bị bớt', () => {
  const pay = (metres: number, care: number, streak = 0) => { const s = newPlayer('a'); s.rong.streak = streak; apply(s, { type: 'xong-chuyen', viec: 'cho-khach', metres, care }); return s.coins; };
  assert.ok(pay(800, 1) > pay(200, 1) && pay(800, 1) > pay(800, 0) && pay(800, 1, 5) > pay(800, 1));
  assert.ok(!apply(newPlayer('a'), { type: 'xong-chuyen', viec: 'cho-khach', metres: NaN, care: 1 }));
});
test('mua xe, độ máy, gắn ni-tơ: đủ tiền mới được, không mua hai lần', () => {
  const s = newPlayer('a');
  assert.ok(!apply(s, { type: 'mua-xe', xe: 'xe-con' }));
  s.coins = 500;
  assert.ok(!apply(s, { type: 'do-may', xe: 'xe-con' }));
  assert.ok(apply(s, { type: 'mua-xe', xe: 'xe-con' }) && !apply(s, { type: 'mua-xe', xe: 'xe-con' }));
  for (let i = 0; i < 3; i++) assert.ok(apply(s, { type: 'do-may', xe: 'xe-con' }));
  assert.ok(!apply(s, { type: 'do-may', xe: 'xe-con' }) && apply(s, { type: 'gan-ni-to', xe: 'xe-con' }) && !apply(s, { type: 'mua-xe', xe: 'may-bay' }));
});
test('nộp phạt không bao giờ làm âm tiền', () => { const s = newPlayer('a'); s.coins = 3; assert.ok(apply(s, { type: 'nop-phat', stars: 5 })); assert.equal(s.coins, 0); });
test('chim Lạc nhặt một lần, đủ bộ thì mở được Mây và chú Tễu', () => {
  const s = rich();
  BIRDS.forEach((_, i) => { assert.ok(apply(s, { type: 'nhat-chim', i })); assert.ok(!apply(s, { type: 'nhat-chim', i })); });
  assert.ok(apply(s, { type: 'chon-nguoi', id: 'teu' }) && heroOpen(s.rong, 'may') && !apply(s, { type: 'chon-nguoi', id: 'teo' }));
  assert.equal(HEROES.find((h) => h.id === 'teu')!.need.match(/\d+/)![0], String(BIRDS.length));
});
test('đua: lưu kỷ lục, thắng lại thì thưởng ít hơn', () => {
  const s = newPlayer('a');
  apply(s, { type: 'xong-dua', race: 'pho', seconds: 90, place: 1 });
  const first = s.coins;
  apply(s, { type: 'xong-dua', race: 'pho', seconds: 70, place: 1 });
  assert.ok(first > s.coins - first && s.rong.best.pho === 70 && medalOf('pho', 70) === 3);
});
test('lưu rồi tải lại vẫn còn, bản lưu cũ chưa có thế giới mở vẫn chạy', () => {
  const s = rich();
  apply(s, { type: 'mua-xe', xe: 'xe-jeep' }); apply(s, { type: 'nhat-chim', i: 3 }); apply(s, { type: 'nho-cho', x: 300, z: -20 });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)), 'a').rong, s.rong);
  const old = JSON.parse(JSON.stringify(s)); delete old.rong;
  assert.equal(restore(old, 'a').coins, s.coins);
  assert.deepEqual(restore({ ...old, rong: { cars: ['bay-gio'], birds: [-1, 'x'], hero: 'teu', at: ['a'], tune: 5 } }, 'a').rong.birds, []);
});
test('cổng đua, bến thuyền, chim Lạc đặt đúng chỗ tới được', () => {
  const col = buildCollision(MAP);
  addWorldCollision(col);
  const bad: string[] = [];
  for (const r of RACES) for (const g of [r.at, ...r.gates] as [number, number, number?][]) {
    if (r.way === 'nuoc' && !isWater(g[0], g[1]) && Math.hypot(g[0], g[1] - 14) > 74) bad.push(`${r.id} ${g} trên cạn`);
    if (r.way === 'bo' && g !== r.at && !onPavement(g[0], g[1])) bad.push(`${r.id} ${g} ngoài đường`);
    const y = floorHeight(MAP, g[0], g[1]), [x, z] = col.resolve(g[0], g[1], XE[r.xe].half + 0.6, (r.way === 'bay' || r.way === 'luon') && g !== r.at ? y + g[2]! : r.way === 'nuoc' ? -0.2 : y + 0.4);
    if (Math.hypot(x - g[0], z - g[1]) > 0.2) bad.push(`${r.id} ${g} vướng`);
  }
  for (const b of BEN) if (!isWater(b.x, b.z) && Math.hypot(b.x, b.z - 14) > 74) bad.push(`bến ${b.name} trên cạn`);
  BIRDS.forEach(([x, z], i) => { const y = floorHeight(MAP, x, z), [px, pz] = col.resolve(x, z, 0.4, y + BIRDS[i][2] - 1); if (Math.hypot(px - x, pz - z) > 1.3) bad.push(`chim ${i} ${x},${z} vướng`); });
  assert.deepEqual(bad, []);
});

test('dốc bay: mỗi dốc trả một lần, đủ bộ được thưởng, nhớ cú xa nhất', () => {
  const r = newRong(), m = { coins: 0, spendable: 0 };
  r.ngay.d = [...Array(99).keys()].find((d) => !viecNgay(d).some((v) => v.k === 'bay'))!;
  assert.equal(applyRong(r, { type: 'bay-doc', i: 0, metres: 20 }, m), DOC_XU);
  assert.equal(applyRong(r, { type: 'bay-doc', i: 0, metres: 31.4 }, m), 0);
  assert.equal(applyRong(r, { type: 'bay-doc', i: -1, metres: NaN }, m), null);
  for (let i = 1; i < DOC.length; i++) assert.equal(applyRong(r, { type: 'bay-doc', i, metres: 20 }, m), DOC_XU + (i === DOC.length - 1 ? DOC_THUONG : 0));
  assert.equal(r.leap, 31);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).jumps, r.jumps);
});
test('mặt dốc cao dần theo hướng phóng', () => {
  addPlatform({ x: 9000, z: 9000, w: 4, d: 8, ry: Math.PI / 2, y: 1, rise: 2 });
  assert.ok(platformAt(8997, 9000)! < platformAt(9000, 9000)! && platformAt(9000, 9000)! < platformAt(9003, 9000)!);
  assert.equal(platformAt(9003, 9000, 1.2), null);
});
test('nhà đất: mua một lần, tiệm sinh lời theo giờ chơi, két đầy thì thôi, lưu lại được', () => {
  const r = newRong(), rich2 = { coins: 999, spendable: 999 }, shop = NHA_DAT.find((n) => n.loi)!, home = NHA_DAT.find((n) => !n.loi)!;
  assert.equal(applyRong(r, { type: 'mua-nha', id: shop.id }, { coins: 5, spendable: 5 }), null);
  assert.equal(applyRong(r, { type: 'mua-nha', id: shop.id }, rich2), -shop.price);
  assert.equal(applyRong(r, { type: 'mua-nha', id: shop.id }, rich2), null);
  assert.equal(applyRong(r, { type: 'mua-nha', id: 'cung-trang' }, rich2), null);
  assert.equal(applyRong(r, { type: 'mua-nha', id: home.id }, rich2), -home.price);
  assert.equal(applyRong(r, { type: 'lay-loi', id: shop.id }, rich2), null);
  r.time += 600; assert.equal(loiOf(r, shop.id), shop.loi); assert.equal(loiOf(r, home.id), 0);
  r.time += 99999; assert.equal(applyRong(r, { type: 'lay-loi', id: shop.id }, rich2), (shop.loi! * KET_DAY) / 600);
  assert.equal(loiOf(r, shop.id), 0);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).nha, r.nha);
});

test('chuyện phụ: mỗi chuyện chỉ trả công một lần, nghe hết thì mở nhân vật', () => {
  const r = newRong(), money = { coins: 0, spendable: 0 };
  for (const q of CHUYEN_PHU) {
    assert.equal(applyRong(r, { type: 'chuyen-phu', id: q.id }, money), q.xu);
    assert.equal(applyRong(r, { type: 'chuyen-phu', id: q.id }, money), null);
    assert.ok(VAI_PHU[q.who], `thiếu dáng của ${q.who}`);
    for (const b of q.buoc) if ('who' in b) assert.ok(VAI_PHU[b.who] ?? VAI[b.who], `thiếu dáng của ${b.who}`);
  }
  assert.ok(heroOpen(r, 'ke-chuyen'));
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).phu, r.phu);
  assert.deepEqual(restoreRong({ phu: ['bịa', 'trau-xong', 'trau-xong'] }).phu, ['trau-xong']);
});
test('sổ cá: cân nặng phải hợp lý, loài mới được thưởng, nơi nào cũng có cá', () => {
  const r = newRong(), money = { coins: 0, spendable: 0 };
  assert.equal(applyRong(r, { type: 'cau-ca', id: 'ca-loc', kg: 900 }, money), null);
  assert.equal(applyRong(r, { type: 'cau-ca', id: 'toString', kg: 1 }, money), null);
  const first = applyRong(r, { type: 'cau-ca', id: 'ca-loc', kg: 2 }, money)!, again = applyRong(r, { type: 'cau-ca', id: 'ca-loc', kg: 2 }, money)!;
  assert.equal(first - again, CA_MOI);
  applyRong(r, { type: 'cau-ca', id: 'ca-loc', kg: 1 }, money);
  assert.equal(r.ca['ca-loc'], 2);
  for (const o of Object.keys(NUOC) as Nuoc[]) for (const night of [true, false]) for (const k of [0, 0.5, 0.999]) assert.ok(caCan(o, night, false, () => k).o.includes(o));
  assert.equal(restoreRong({ ca: { 'ca-loc': 99999, x: 1 } }).ca['ca-loc'], 3);
});

test('việc mỗi ngày: đủ ba việc khác nhau, đủ số lần mới thưởng, sang ngày thì làm lại', () => {
  for (let d = 0; d < 200; d++) assert.equal(new Set(viecNgay(d).map((v) => v.k)).size, 3);
  const d = [...Array(200).keys()].find((i) => viecNgay(i).some((v) => v.k === 'ca'))!, n = viecNgay(d).find((v) => v.k === 'ca')!.n, r = newRong(), money = { coins: 0, spendable: 0 };
  applyRong(r, { type: 'sang-ngay', d }, money);
  const pay = () => applyRong(r, { type: 'cau-ca', id: 'ca-nuc', kg: 0.5 }, money)!;
  pay();
  const plain = n > 2 ? pay() : 0;
  for (let i = 2; i < n - 1; i++) assert.equal(pay(), plain);
  assert.equal(pay(), plain + NGAY_XU);
  assert.equal(pay(), plain);
  assert.deepEqual(restoreRong(JSON.parse(JSON.stringify(r))).ngay, r.ngay);
  assert.equal(applyRong(r, { type: 'sang-ngay', d }, money), null);
  applyRong(r, { type: 'sang-ngay', d: d + 1 }, money);
  assert.deepEqual(r.ngay.xong, []);
});
test('phần trăm khám phá đi từ gần 0 tới 100', () => {
  const r = newRong();
  assert.ok(phanTram(r) < 5);
  for (const q of tienDo(r)) assert.ok(q.all > 0 && q.have <= q.all, q.name);
});
