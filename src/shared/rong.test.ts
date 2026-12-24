import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BEN, BIRDS, HEROES, RACES } from '../data/rong.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { XE } from '../data/xe.ts';
import { apply, newPlayer, restore } from './game.ts';
import { isWater } from './dia-hinh.ts';
import { buildCollision } from './layout.ts';
import { heroOpen, medalOf } from './rong.ts';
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
