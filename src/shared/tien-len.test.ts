import assert from 'node:assert/strict';
import test from 'node:test';
import { HANG, chanDuoc, chiaBai, danh, danhDuoc, diemBai, goiY, hetVan, mayBai, nhanBo, toiTrang, vanMoi } from './tien-len.ts';

const la = (s: string) => s.split(' ').map((q) => HANG.indexOf(q.slice(0, -1)) * 4 + 'bctr'.indexOf(q.at(-1)!)); // b bích, c chuồn, t rô, r cơ
const bo = (s: string) => nhanBo(la(s))!;
test('nhận đúng các bộ và luật chặn, chặt heo', () => {
  assert.equal(bo('3b').loai, 'le'); assert.equal(bo('3b 3c').loai, 'doi'); assert.equal(bo('9b 9c 9t').loai, 'sam'); assert.equal(bo('9b 9c 9t 9r').loai, 'tu'); assert.equal(bo('10b Jc Qt').loai, 'sanh'); assert.equal(bo('3b 3c 4b 4c 5b 5c').loai, 'thong');
  assert.equal(nhanBo(la('Kb Ac 2t')), null); assert.equal(nhanBo(la('3b 4c')), null); assert.equal(nhanBo(la('3b 3c 5b 5c 6b 6c')), null);
  assert.ok(chanDuoc(bo('3b'), bo('3c'))); assert.ok(!chanDuoc(bo('3b 3c'), bo('4b'))); assert.ok(chanDuoc(bo('3b 4c 5t'), bo('3c 4b 5r'))); assert.ok(!chanDuoc(bo('3b 4c 5t'), bo('4b 5c 6t 7r')));
  const thong3 = bo('3b 3c 4b 4c 5b 5c'), thong4 = bo('3b 3c 4b 4c 5b 5c 6b 6c'), tu = bo('7b 7c 7t 7r'); assert.ok(chanDuoc(bo('2r'), thong3)); assert.ok(chanDuoc(bo('2r'), tu)); assert.ok(!chanDuoc(bo('2b 2r'), thong3)); assert.ok(chanDuoc(bo('2b 2r'), tu)); assert.ok(chanDuoc(tu, thong4)); assert.ok(chanDuoc(thong3, tu)); assert.ok(!chanDuoc(bo('Ar'), tu));
  assert.equal(toiTrang(la('3b 4b 5b 6b 7b 8b 9b 10b Jb Qb Kb Ab Ac')), 'sảnh rồng'); assert.equal(toiTrang(la('2b 2c 2t 2r 3b 4b 5b 7c 8b 9b Jb Qb Kb')), 'tứ quý heo');
});
test('máy đánh trọn 400 ván đúng luật, không kẹt, ai cũng có lúc nhất', () => {
  const nhat = [0, 0, 0, 0]; let tong = 0, chat = 0; for (let h = 1; h <= 400; h++) {
    assert.equal(new Set(chiaBai(h).flat()).size, 52); const b = vanMoi(h * 91), c = vanMoi(h * 91); let n = 0; if (!b.trang) assert.ok(b.tay[b.luot].includes(0));
    while (!hetVan(b)) { const i = b.luot, l = mayBai(b, i); if (!b.ban) assert.ok(l.length, 'được đánh đầu mà bỏ'); if (l.length) assert.ok(goiY(b, i).length); assert.deepEqual(l, mayBai(c, i)); assert.ok(danh(b, i, l), `ván ${h}`); danh(c, i, l); assert.ok(++n < 220, `ván ${h} quá dài`); }
    assert.equal(new Set(b.xong).size, 4); nhat[b.xong[0]]++; tong += n; chat += b.chat.reduce((s, q) => s + q, 0); assert.ok(diemBai(b, b.xong[0]) >= 60);
  }
  assert.ok(nhat.every((q) => q > 60), nhat.join()); assert.ok(tong / 400 < 90, `${tong / 400}`); assert.ok(chat > 5, `chặt ${chat}`);
});
test('đánh sai lượt, sai bài, bỏ khi được đánh đầu đều bị từ chối', () => { const b = vanMoi(5), i = b.luot; assert.equal(danh(b, (i + 1) % 4, [b.tay[(i + 1) % 4][0]]), null); assert.equal(danh(b, i, []), null); assert.equal(danhDuoc(b, i, [b.tay[i][5]]), null); assert.ok(danh(b, i, [0])); assert.equal(b.tay[i].length, 12); });
