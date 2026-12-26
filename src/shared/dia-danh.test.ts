import test from 'node:test';
import assert from 'node:assert/strict';
import { DIA_DANH } from '../data/dia-danh.ts';
import { REGIONS } from '../data/the-gioi.ts';

test('mỗi vùng đều có địa danh thật nằm trong Việt Nam, không vùng nào trùng tên', () => {
  for (const r of REGIONS) { if (r.id === 'mat-trang') continue; const d = DIA_DANH[r.id]; assert.ok(d, r.id); const [vi, kinh] = d.ghim; assert.ok(vi > 8.3 && vi < 23.5 && kinh > 102 && kinh < 110, r.name); assert.ok(d.tinh && d.nghe && d.tro, r.name); }
  assert.equal(new Set(REGIONS.map((r) => r.name)).size, REGIONS.length);
  assert.equal(new Set(Object.values(DIA_DANH).map((d) => d.ghim.join())).size, REGIONS.length - 1);
});
