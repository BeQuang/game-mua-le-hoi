import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHATTER, DELIVERIES, GOODS, KEEPERS, LINKS, NET, NODES, RESIDENTS, STAMPS, STAMP_PRIZE, STOPS } from '../data/lang.ts';
import { HOSTS } from '../data/hoi.ts';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { VILLAGERS } from '../data/tet.ts';
import { VIEC } from '../data/viec.ts';
import { apply, newPlayer, restore, spendable } from './game.ts';
import { route } from './graph.ts';
import { darkness, netPrize, powers, tickVillage, wakeHour } from './lang.ts';
import { buildCollision, toWorld } from './layout.ts';
import { TUNING, spawnBody, stepBody } from './movement.ts';
import { floorHeight, groundHeight } from './terrain.ts';

const collision = buildCollision(MAP), t = MAP.tet;
// Đồ mùa Tết có bán kính như trong `world/tet.ts`.
for (const [s, r] of [[t.pot, 1.15], [t.table, 1.3], [t.wood, 1], [t.jar, 0.75], [t.stall, 1.2], [t.pole, 0.3]] as const) collision.addCircle(s.x, s.z, r);
for (const s of t.blossoms) collision.addCircle(s.x, s.z, 0.4 * s.s);
for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10) * Math.PI * 2; collision.addCircle(Math.sin(a) * 9.4, Math.cos(a) * 9.4, 0.12); }
// Hội làng: hai người chủ trì, trống và bàn thờ, như trong `festival/Festival.ts`.
for (const h of HOSTS) collision.addCircle(h.x, h.z, 0.45);
collision.addCircle(-5.9, 0.4, 0.6);
collision.addCircle(HOSTS[0].x - 0.9, HOSTS[0].z - 2.1, 0.75);

const rich = () => { const s = newPlayer('a'); s.coins = 200; return s; };
const placeOf = (id?: string) => MAP.places.find((p) => p.id === id);
const at = (s: { x: number; z: number; place?: string }) => { const p = placeOf(s.place); return p ? toWorld(p, s.x, s.z) : s; };
const blockedAt = (x: number, z: number, r: number) => { const [a, b] = collision.resolve(x, z, r); return Math.hypot(a - x, b - z) > 1e-6; };

/** Loang từ điểm xuất phát bằng đúng luật di chuyển của người chơi, chỉ đi bộ trong đảo làng (không bơi, không qua cầu). */
const reached = (() => {
  const seen = new Set<string>(), key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`, start = spawnBody(MAP), queue = [start];
  seen.add(key(start.x, start.z));
  while (queue.length) {
    const b = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { ...b };
      for (let i = 0; i < 10; i++) stepBody(n, { dx, dz, run: false, jump: false }, 0.5 / TUNING.walk / 6, MAP, collision);
      if (n.swim || Math.hypot(n.x, n.z - 14) > 71) continue;
      const k = key(n.x, n.z);
      if (!seen.has(k)) { seen.add(k); queue.push(n); }
    }
  }
  return [...seen].map((k) => k.split(',').map((v) => +v / 2));
})();
const nearest = (p: { x: number; z: number }) => Math.min(...reached.map(([x, z]) => Math.hypot(x - p.x, z - p.z)));

test('đi bộ tới được mọi hàng quán, chỗ giao phở, điểm làm việc và bến câu', () => {
  for (const k of KEEPERS) assert.ok(nearest(at(k)) < 2.7, `không tới gần được ${k.name}: ${nearest(at(k))}`);
  for (const d of DELIVERIES) assert.ok(nearest(d) < 1.5, `không tới được ${d.name}`);
  for (const q of VIEC) for (const step of Object.values(q.steps)) for (const [x, z] of step.points ?? []) assert.ok(nearest({ x, z }) < 1, `${q.title}: không tới được ${x}, ${z}`);
  assert.ok(nearest(at({ place: 'nha-minh', x: 2.4, z: 0.6 })) < 1.5, 'không tới được bàn sắm đồ');
  for (const [x, z] of t.leaves) assert.ok(nearest({ x, z }) < 1.5, `không hái được lá ở ${x}, ${z}`);
  for (const h of HOSTS) assert.ok(nearest(h) < 1.5, `không gặp được ${h.name}`);
  assert.ok(nearest(MAP.pond) < 1, 'không lội được ra giữa ao');
  for (const v of VILLAGERS) assert.ok(nearest(v) < 1, `không gặp được ${v.name}`);
  for (const p of MAP.places) assert.ok(nearest(toWorld(p, 0, 1)) < 1, `không vào được ${p.name}`);
  assert.ok(nearest({ x: 0, z: 80 }) < 1, 'không ra được cuối bến');
  assert.ok(nearest(at({ place: 'nha-minh', x: -2.6, z: -1.5 })) < 1.7, 'không tới được giường');
});

test('đường của dân làng thông thoáng và nối liền nhau', () => {
  for (const [a, b] of LINKS) {
    const [ax, az] = NODES[a], [bx, bz] = NODES[b], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      assert.ok(!blockedAt(x, z, 0.3), `đường ${a} đến ${b} vướng ở ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(floorHeight(MAP, x, z) > 0.3, `đường ${a} đến ${b} xuống nước ở ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  for (const id of Object.keys(NODES)) assert.ok(route(NODES, LINKS, 's', id).length, `${id} bị tách khỏi mạng đường`);
});

test('giờ giấc dân làng hợp lệ, không ai giành chỗ của ai', () => {
  for (const [id, s] of Object.entries(STOPS)) {
    assert.ok(NODES[s.node], `${id} thiếu điểm nối`);
    const p = at(s);
    assert.ok(!blockedAt(p.x, p.z, 0.15), `${id} nằm trong vật cản`);
  }
  for (const r of RESIDENTS) for (const [h, id] of r.day) assert.ok(STOPS[id] && h >= 0 && h < 24, `${r.name}: ${id}`);
  for (let c = 0; c < 24; c += 0.5) {
    const used = RESIDENTS.map((r) => (r.day.filter(([h]) => h <= c).at(-1) ?? r.day.at(-1)!)[1]).filter((id) => !STOPS[id].home);
    assert.equal(new Set(used).size, used.length, `trùng chỗ lúc ${c} giờ: ${used}`);
  }
  assert.ok(Object.values(CHATTER).every((l) => l.length));
});

test('nhà cửa không chồng lên nhau và không xuống nước', () => {
  const big = collision.boxes.filter((b) => !b.thin), rooms = MAP.places.map((p) => { const s = Math.abs(Math.sin(p.ry)) > 0.5, w = s ? 7 : 9, d = s ? 9 : 7; return { x0: p.x - w / 2, x1: p.x + w / 2, z0: p.z - d / 2, z1: p.z + d / 2 }; });
  const all = [...big, ...rooms];
  all.forEach((a, i) => {
    for (const b of all.slice(i + 1)) assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `chồng nhà: ${JSON.stringify([a, b])}`);
    for (const x of [a.x0, a.x1]) for (const z of [a.z0, a.z1]) assert.ok(groundHeight(MAP, x, z) > 0.45, `góc nhà ${x}, ${z} thấp quá`);
    for (const c of collision.circles) assert.ok(c.x < a.x0 || c.x > a.x1 || c.z < a.z0 || c.z > a.z1, `vật ở ${c.x}, ${c.z} nằm trong nhà`);
  });
});

test('mua bán: trừ đúng tiền, không mua khi thiếu, chừa tiền mua thịt', () => {
  const s = rich();
  for (const g of GOODS) { const c = s.coins; assert.ok(apply(s, { type: 'mua-mon', id: g.id })); assert.equal(c - s.coins, g.price); }
  assert.ok(!apply(s, { type: 'mua-mon', id: 'xe-dap' }), 'không mua xe hai lần');
  assert.ok(!apply(s, { type: 'mua-mon', id: 'khong-co' }));
  assert.ok(powers(s.village).speed > 1 && powers(s.village).spring > 1);
  for (let i = 0; i < 1300; i++) tickVillage(s.village, 0.1, false);
  assert.deepEqual(powers(s.village), { speed: 1, spring: 1 });
  const poor = newPlayer('b');
  poor.coins = 3;
  assert.equal(spendable(poor), 0);
  assert.ok(!apply(poor, { type: 'mua-mon', id: 'banh-mi' }));
});

test('giao phở: chạy bộ kịp giờ, trễ thì mất đơn', () => {
  const s = rich(), v = s.village, pho = NODES['d-pho'];
  assert.ok(!apply(s, { type: 'giao-xong' }));
  for (const d of DELIVERIES) {
    // Đường ngắn nhất theo mạng đường làng, từ quán tới điểm gần chỗ giao nhất.
    const end = Object.entries(NODES).sort(([, a], [, b]) => Math.hypot(a[0] - d.x, a[1] - d.z) - Math.hypot(b[0] - d.x, b[1] - d.z))[0];
    const way = [...route(NODES, LINKS, 'd-pho', end[0]).map((p) => [p.x, p.z]), [d.x, d.z]];
    const length = way.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 6), 0);
    assert.ok(length / TUNING.run < d.limit * 0.8, `${d.name}: cần ${(length / TUNING.run).toFixed(1)} giây, chỉ cho ${d.limit}`);
    assert.ok(length / TUNING.walk > d.limit * 0.55, `${d.name}: quá dễ`);
  }
  assert.ok(pho);
  for (let i = 0; i < 3; i++) { assert.ok(apply(s, { type: 'nhan-giao', to: 'san' })); assert.ok(!apply(s, { type: 'nhan-giao', to: 'ut' })); assert.ok(apply(s, { type: 'giao-xong' })); }
  assert.equal(s.coins, 212);
  assert.ok(v.stamps.includes('giao-pho'));
  apply(s, { type: 'nhan-giao', to: 'san' });
  let late = false;
  for (let i = 0; i < 300; i++) late ||= tickVillage(v, 0.1, false).late;
  assert.ok(late && !v.job);
});

test('câu cá, bán cá, tiệm net và đủ dấu trong sổ tay', () => {
  const s = rich(), v = s.village;
  assert.ok(!apply(s, { type: 'cau-duoc', roll: 0 }), 'chưa có cần');
  for (const id of ['can-cau', 'xe-dap', 'pho-bo', 'ca-phe-sua']) assert.ok(apply(s, { type: 'mua-mon', id }));
  for (const roll of [0, 0.5, 0.8, 0.96, 0.999]) assert.ok(apply(s, { type: 'cau-duoc', roll }));
  let c = s.coins;
  assert.ok(apply(s, { type: 'ban-ca' }) && !apply(s, { type: 'ban-ca' }));
  assert.equal(s.coins - c, 1 + 2 + 4 + 8 + 8);
  assert.ok(!apply(s, { type: 'roi-may', score: 99 }), 'chưa trả tiền thì không có thưởng');
  c = s.coins;
  assert.ok(apply(s, { type: 'vao-may' }) && !apply(s, { type: 'vao-may' }) && apply(s, { type: 'roi-may', score: 12 }));
  assert.equal(s.coins - c, netPrize(12) - NET.price);
  for (let i = 0; i < 3; i++) { apply(s, { type: 'nhan-giao', to: 'ut' }); apply(s, { type: 'giao-xong' }); }
  for (const id of ['nt-tranh', 'nt-sach', 'nt-den']) assert.ok(apply(s, { type: 'mua-mon', id }));
  v.stamps.push('ca-chep', 'mua-lan');
  v.finished = 5;
  v.friends.minh = 6;
  apply(s, { type: 'ngu' });
  assert.equal(v.stamps.length, STAMPS.length - 1);
  c = s.coins;
  assert.ok(apply(s, { type: 'ghi-ban' }) && !apply(s, { type: 'ghi-ban' }));
  assert.equal(s.coins - c, STAMP_PRIZE);
});

test('ngày đêm: ngủ dậy sang ngày mới, lá dong hái rồi thì thôi', () => {
  const s = rich(), v = s.village;
  s.picked = ['la-2'];
  v.clock = 21;
  assert.ok(apply(s, { type: 'ngu' }));
  assert.deepEqual([v.clock, v.days, s.picked], [6, 2, ['la-2']]);
  assert.equal(wakeHour(12), 18);
  let last = darkness(0);
  for (let c = 0; c <= 24; c += 0.01) { const n = darkness(c % 24); assert.ok(n >= 0 && n <= 1 && Math.abs(n - last) < 0.02); last = n; }
  v.clock = 23.99;
  tickVillage(v, 1, false);
  assert.equal(v.days, 3);
  const held = v.clock;
  tickVillage(v, 5, true);
  assert.equal(v.clock, held);
});

test('lưu và tải phần làng; bản lưu cũ hoặc hỏng vẫn mở được', () => {
  const s = rich();
  for (const id of ['can-cau', 'xe-dap']) apply(s, { type: 'mua-mon', id });
  apply(s, { type: 'cau-duoc', roll: 0 });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)), 'a'), s);
  const { village: _, ...old } = JSON.parse(JSON.stringify(s));
  assert.deepEqual(restore(old, 'a').village, newPlayer('a').village);
  for (const village of [null, 5, [], { clock: 'x', items: ['constructor'], stamps: 3, fish: { 'ca-ro': -4 }, job: { to: 'la' } }]) assert.deepEqual(restore({ ...old, village }, 'a').village, newPlayer('a').village);
});
