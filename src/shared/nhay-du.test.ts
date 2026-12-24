import test from 'node:test';
import assert from 'node:assert/strict';
import { BAI_DAP, CHOI_DU } from '../data/nhay-du.ts';
import { Collision } from './Collision.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { buocNhay, diemNhay, moiNhay, type Nhay, type PhimDu } from './nhay-du.ts';
import { addWorldCollision } from './xay-dung.ts';

const im: PhimDu = { trai: false, phai: false, toi: false, ham: false, bung: false };
/** Người nhảy biết lái: đi qua tâm vòng kế tiếp, bung dù ở 110 mét, bay vòng trên bãi rồi đáp ngược gió. */
function lai(g: Nhay): PhimDu {
  const b = BAI_DAP[g.bai], q = g.vong.find((o) => !o.qua), cao = g.y - 2.6, nga = (x: number, z: number) => { const e = Math.atan2(x - g.x, z - g.z) - g.h; return Math.atan2(Math.sin(e), Math.cos(e)); };
  if (g.pha === 'roi') { const e = q ? nga(q.x, q.z) : nga(b.x, b.z), t = q ? (g.y - q.y) / -g.vy : 9, can = q ? Math.hypot(q.x - g.x, q.z - g.z) / Math.max(0.2, t) : 0; return { trai: e > 0.05, phai: e < -0.05, toi: can > 17, ham: can < 9 && !!q, bung: cao < 112 }; }
  const con = cao / 5.6, x = b.x - b.gio[0] * con, z = b.z - b.gio[1] * con, d = Math.hypot(x - g.x, z - g.z), e = nga(x, z); return { trai: e > 0.08, phai: e < -0.08, toi: d > con * 9, ham: cao < 6 || (d < 6 && cao < 14), bung: false };
}
test('nhảy dù: lái khéo thì cao điểm, buông tay thì dù tự bung và vẫn xuống tới đất', () => {
  BAI_DAP.forEach((b, i) => { const d = bigHeight(b.x, b.z), g = moiNhay(i, () => 0.3); for (let k = 0; k < 60 * 150 && g.pha !== 'dat'; k++) buocNhay(g, lai(g), Math.max(0, bigHeight(g.x, g.z)), 1 / 60); assert.equal(g.pha, 'dat'); assert.ok(g.n >= 4, `${b.id}: ${g.n} vòng`); assert.ok(diemNhay(g) >= 65, `${b.id}: ${diemNhay(g)} điểm, cách ${g.xa.toFixed(1)} m`); assert.ok(g.t > 20 && g.t < 90, `${g.t} giây`); assert.ok(d > 1); });
  const g = moiNhay(0, () => 0.3); for (let k = 0; k < 60 * 150 && g.pha !== 'dat'; k++) buocNhay(g, im, Math.max(0, bigHeight(g.x, g.z)), 1 / 60); assert.ok(g.tu && !g.em && diemNhay(g) < 60, `${diemNhay(g)}`);
});
test('nhảy dù: chòi và bãi đáp trống trải, bằng phẳng, không nằm trên đường', () => {
  const c = new Collision(); addWorldCollision(c);
  for (const b of BAI_DAP) { const y = bigHeight(b.x, b.z), [x, z] = c.resolve(b.x, b.z, 9, y); assert.ok(Math.hypot(x - b.x, z - b.z) < 0.1, `${b.id} vướng đồ`); assert.ok(roadGap(b.x, b.z) > 9.5, `${b.id}: ${roadGap(b.x, b.z)}`); for (let a = 0; a < 6; a++) assert.ok(Math.abs(bigHeight(b.x + 8 * Math.sin(a), b.z + 8 * Math.cos(a)) - y) < 0.4, b.id); }
  assert.ok(roadGap(CHOI_DU.x, CHOI_DU.z) > 4);
});
