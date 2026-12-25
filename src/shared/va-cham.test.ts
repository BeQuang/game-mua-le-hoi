import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAP_THU_NGHIEM as MAP } from '../data/map-thu-nghiem.ts';
import { Collision } from './Collision.ts';
import { TUNING, spawnBody, stepBody, type Body, type MoveInput } from './movement.ts';

const DT = 1 / 60, dung: MoveInput = { dx: 0, dz: 0, run: false, jump: false };
const di = (b: Body, c: Collision, i: Partial<MoveInput>, giay: number, moi?: (b: Body) => void) => { for (let t = 0; t < giay; t += DT) { stepBody(b, { ...dung, ...i }, DT, MAP, c); moi?.(b); } };
const moi = () => ({ ...spawnBody(MAP), x: 0, z: 10 });

test('đi có đà: tăng tốc dần, thả phím thì lướt thêm một chút rồi dừng hẳn', () => {
  const b = moi(), c = new Collision();
  di(b, c, { dx: 1, run: true }, DT); assert.ok(b.speed > 0.5 && b.speed < TUNING.run * 0.5, `khung đầu ${b.speed}`);
  di(b, c, { dx: 1, run: true }, 0.4); assert.ok(b.speed > TUNING.run * 0.95, `${b.speed}`);
  const x = b.x; di(b, c, {}, 0.6); assert.equal(b.speed, 0); assert.ok(b.x - x > 0.2 && b.x - x < 1, `lướt ${b.x - x}`);
});
test('lao thẳng vào tường: đứng lại trước tường, tốc độ về 0, báo đúng một cú va mạnh', () => {
  const b = moi(), c = new Collision(); c.addBox(5, 10, 1, 8, 0, 99); let manh = 0;
  di(b, c, { dx: 1, run: true }, 2, () => { if (b.va && b.va.luc > 4.8) { manh++; assert.ok(b.va.nx < -0.99 && b.va.vat === null); } });
  assert.ok(Math.abs(b.x - (4.5 - TUNING.radius)) < 0.02, `${b.x}`); assert.ok(b.speed < 0.2, `${b.speed}`); assert.equal(manh, 1);
});
test('đi xéo vào tường thì trượt dọc tường, chạm góc thì lượn qua chứ không kẹt', () => {
  const b = moi(), c = new Collision(); c.addBox(5, 10, 1, 8, 0, 99);
  di(b, c, { dx: 1, dz: 0.6 }, 2.6); assert.ok(b.z > 14, `${b.z}`); assert.ok(b.x > 4.5, `lượn qua góc: ${b.x}`);
});
test('góc lõm giữa hai bức tường: đứng yên, không rung, không lọt', () => {
  const b = moi(), c = new Collision(); c.addBox(5, 10, 1, 12, 0, 99); c.addBox(0, 15, 12, 1, 0, 99);
  di(b, c, { dx: 1, dz: 1, run: true }, 2); const { x, z } = b; di(b, c, { dx: 1, dz: 1, run: true }, 1);
  assert.ok(Math.hypot(b.x - x, b.z - z) < 0.01); assert.ok(b.x <= 4.11 && b.z <= 14.11, `${b.x} ${b.z}`);
});
test('xe dài chắn hết thân, không đi xuyên qua đầu xe', () => {
  const b = moi(), c = new Collision(), xe = c.addMover(4, 10, 1); xe.dai = { l: 1.2, sin: 0, cos: 1 };
  b.z = 11.6; di(b, c, { dx: 1 }, 0.9); assert.ok(b.x < 3, `đầu xe phải chắn: ${b.x}`);
});
test('đứng yên mà xe chạy tới thì bị đẩy ra, lực tính theo tốc độ xe', () => {
  const b = moi(), c = new Collision(), xe = c.addMover(-4, 10, 1); xe.vx = 8; let luc = 0;
  for (let t = 0; t < 0.8; t += DT) { xe.x += 8 * DT; stepBody(b, dung, DT, MAP, c); luc = Math.max(luc, b.va?.luc ?? 0); }
  assert.ok(b.x > xe.x + 1.2, `${b.x} ${xe.x}`); assert.ok(luc > 6, `${luc}`);
});
test('người đi đường chỉ cản người chơi, không cản xe và trò khác', () => {
  const c = new Collision(), w = c.addMover(0, 10, 0.3); w.nhe = true;
  assert.deepEqual(c.resolve(0.1, 10, 0.4), [0.1, 10]); assert.ok(c.resolve(0.1, 10, 0.4, 0, true)[0] > 0.69);
});
test('rơi xuống thì báo tốc độ chạm đất một lần', () => {
  const b = moi(), c = new Collision(); b.y += 5; b.grounded = false; let n = 0, luc = 0;
  di(b, c, {}, 2, () => { if (b.roi) { n++; luc = b.roi; } }); assert.equal(n, 1); assert.ok(luc > 11 && luc < 15, `${luc}`);
});
