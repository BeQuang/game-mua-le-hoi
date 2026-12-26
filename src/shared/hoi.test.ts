import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARP, PASS, SONGS } from '../data/hoi.ts';
import { apply, newPlayer, restore } from './game.ts';
import { Drumming, notesOf, unlocked } from './hoi.ts';

/** Đánh cả bài, mỗi nốt lệch `off` giây; `skip` là cứ mấy nốt thì bỏ một. */
function drum(id: string, off: number, skip = 0) {
  const d = new Drumming(SONGS.find((s) => s.id === id)!), queue = notesOf(d.song).filter((_, i) => !skip || i % skip);
  while (!d.over) { while (queue.length && queue[0].at + off <= d.time) d.hit(queue.shift()!.lane); d.tick(1 / 120); }
  return d;
}

test('đánh trống đúng nhịp được điểm tối đa, lệch thì ít hơn, bỏ thì không có', () => {
  for (const s of SONGS) {
    assert.ok([...s.form].every((b) => s.bars[b]?.length === 16), `${s.name}: ô nhịp phải đủ 16 ký tự`);
    assert.ok(drum(s.id, 0).score > 0.99, s.name);
    const late = drum(s.id, 0.09).score;
    assert.ok(late > PASS && late < 0.9, `${s.name}: ${late}`);
    assert.ok(drum(s.id, 0.3).score < PASS, `${s.name}: gõ trễ cả nhịp mà vẫn qua`);
    const idle = new Drumming(s);
    while (!idle.over) idle.tick(0.05);
    assert.equal(idle.score, 0);
  }
});

test('gõ loạn thì đứt chuỗi, không được điểm', () => {
  const d = new Drumming(SONGS[0]);
  d.tick(0.5);
  assert.equal(d.hit(0), null);
  assert.equal(d.perfect + d.good, 0);
});

test('múa lân: mở bài theo thứ tự, thưởng đủ mỗi ngày một lần, điểm khai khống bị từ chối', () => {
  const s = newPlayer('a'), n = notesOf(SONGS[0]).length;
  assert.ok(!unlocked(s.hoi, SONGS[1]) && !apply(s, { type: 'mua-lan', song: SONGS[1].id, perfect: 1, good: 0 }));
  assert.ok(!apply(s, { type: 'mua-lan', song: SONGS[0].id, perfect: n + 1, good: 0 }));
  assert.ok(!apply(s, { type: 'mua-lan', song: SONGS[0].id, perfect: -1, good: 0 }));
  assert.ok(apply(s, { type: 'mua-lan', song: SONGS[0].id, perfect: n, good: 0 }));
  assert.equal(s.coins, SONGS[0].pay);
  assert.ok(s.village.stamps.includes('mua-lan') && unlocked(s.hoi, SONGS[1]));
  apply(s, { type: 'mua-lan', song: SONGS[0].id, perfect: n, good: 0 });
  assert.equal(s.coins, SONGS[0].pay + 1);
  s.village.days++;
  apply(s, { type: 'mua-lan', song: SONGS[0].id, perfect: n, good: 0 });
  assert.equal(s.coins, SONGS[0].pay * 2 + 1);
});

test('thả cá chép: đủ cá mới thả được, thả sạch được thêm, lưu giữa chừng không mất cá', () => {
  let s = newPlayer('a');
  assert.ok(!apply(s, { type: 'bat-ca' }) && apply(s, { type: 'nhan-ca' }) && !apply(s, { type: 'nhan-ca' }));
  assert.ok(apply(s, { type: 'bat-ca' }) && !apply(s, { type: 'tha-ca', clean: true }));
  s = restore(JSON.parse(JSON.stringify(s)), 'a');
  assert.equal(s.hoi.carp?.caught, 1);
  for (let i = 1; i < CARP.need; i++) assert.ok(apply(s, { type: 'bat-ca' }));
  assert.ok(!apply(s, { type: 'bat-ca' }) && apply(s, { type: 'tha-ca', clean: true }));
  assert.equal(s.coins, CARP.pay + CARP.payFast + CARP.payClean);
  assert.ok(s.village.stamps.includes('ca-chep'));
});

test('bản lưu cũ chưa có hội làng vẫn mở được', () => {
  const old = JSON.parse(JSON.stringify(newPlayer('a')));
  delete old.hoi;
  old.coins = 7;
  assert.deepEqual(restore(old, 'a'), { ...newPlayer('a'), coins: 7 });
  assert.deepEqual(restore({ ...old, hoi: { carp: 5, best: 'x', paid: [1], released: -2 } }, 'a').hoi, newPlayer('a').hoi);
});
