import test from 'node:test';
import assert from 'node:assert/strict';
import { nhanPk, moiPkMang, type TinPk, buocPk, buocRo, buocTruot, danhPk, diemPk, diemRo, diemTruot, donBong, lucChuan, moiPk, moiRo, moiTruot, type TranPk } from './the-thao.ts';
import { bigHeight, roadGap } from './dia-hinh.ts';
import { DT } from '../data/the-thao.ts';

const ngau = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const tran = (doi: number, s: number, gioi: number): TranPk => {
  const r = ngau(s * 71 + 3), g = moiPk(doi);
  for (let i = 0; i < 60 * 600 && !g.xong; i++) { let mx = 0, mz = 0; if (g.pha === 'giao' && !g.giao) { if (g.t > 0.5) danhPk(g, false, r() - 0.5, r); } else if (g.pha === 'choi') { const [x, z] = g.ai ? donBong(g.bong) : [0, 6]; mx = x - g.me.x; mz = Math.max(z, 0.5) + 0.2 - g.me.z; if (Math.hypot(mx, mz) < 0.12) mx = mz = 0; if (g.ai && g.nay === 1 && g.bong.vy < 1 && r() < gioi) danhPk(g, r() < 0.15, g.doi.x > 0 ? -0.75 : 0.75, r); } buocPk(g, mx, mz, 1 / 60, r); }
  return g;
};
test('pickleball: trận nào cũng tới bảy điểm, đối thủ sau khó hơn đối thủ trước', () => {
  const thang = [0, 1, 2].map((d) => { let n = 0, day = 0; for (let i = 1; i <= 24; i++) { const g = tran(d, i, 0.16); assert.ok(g.xong, 'trận không kết thúc'); assert.equal(Math.max(...g.diem), 7); if (g.diem[0] === 7) { n++; assert.ok(diemPk(g) >= 58); } else assert.ok(diemPk(g) <= 50); day = Math.max(day, g.day); } assert.ok(day >= 5, `đánh qua lại dài nhất ${day}`); return n; });
  assert.ok(thang[0] >= 15 && thang[0] > thang[2] && thang[2] >= 2, thang.join(' '));
  const im = moiPk(0), r = ngau(5); im.giao = 1; for (let i = 0; i < 60 * 300 && !im.xong; i++) { if (im.pha === 'giao' && !im.giao) danhPk(im, false, 0, r); buocPk(im, 0, 0, 1 / 60, r); } assert.equal(im.diem[1], 7);
});
test('pickleball hai người qua mạng: tin tới trễ vẫn cùng tỉ số, cùng người thắng', () => {
  for (let s = 1; s <= 12; s++) {
    const r = ngau(s * 97 + 11), g = [moiPkMang(0), moiPkMang(1)], hop: { t: number; ai: number; tin: TinPk }[] = []; let i = 0;
    for (; i < 60 * 900 && !(g[0].xong && g[1].xong); i++) {
      for (const h of hop.filter((q) => q.t <= i)) nhanPk(g[h.ai], h.tin); hop.splice(0, hop.length, ...hop.filter((q) => q.t > i));
      g.forEach((q, k) => { let mx = 0, mz = 0; if (q.pha === 'giao' && !q.giao && q.t > 0.5) danhPk(q, false, r() - 0.5, r); else if (q.pha === 'choi') { const [x, z] = q.ai ? donBong(q.bong) : [0, 6]; mx = x - q.me.x; mz = Math.max(z, 0.5) + 0.2 - q.me.z; if (Math.hypot(mx, mz) < 0.12) mx = mz = 0; if (q.ai && q.nay === 1 && q.bong.vy < 1 && r() < 0.15) danhPk(q, r() < 0.2, r() * 2 - 1, r); } buocPk(q, mx, mz, 1 / 60, r); if (q.tin) { hop.push({ t: i + 6 + Math.floor(r() * 12), ai: 1 - k, tin: q.tin }); q.tin = null; } });
    }
    assert.ok(g[0].xong && g[1].xong, `trận ${s} không xong`); assert.deepEqual(g[0].diem, [g[1].diem[1], g[1].diem[0]]);
  }
});
test('bóng rổ: thả đúng vạch xanh thì vào hết, thả bừa thì trượt nhiều, không quá sáu mươi giây', () => {
  const nem = (sai: () => number, s: number) => { const r = ngau(s), g = moiRo(); let muc = lucChuan(0) + sai(); for (let i = 0; i < 60 * 80 && !g.xong; i++) { const giu = g.luc < muc; const k = buocRo(g, giu, 1 / 60, r); if (k === 'nem') muc = lucChuan(Math.min(4, g.cho)) + sai(); } return g; };
  const a = nem(() => 0, 3); assert.ok(a.xong && diemRo(a) === 100, `${diemRo(a)} điểm, ${a.t} giây`); assert.ok(a.t < 60); const r = ngau(9); let tb = 0; for (let i = 1; i < 20; i++) tb += diemRo(nem(() => (r() - 0.5) * 0.4, i)) / 19; assert.ok(tb > 10 && tb < 60, `${tb}`);
});
test('máng trượt: nhún đúng đáy thì bay cao, làm quá sức thì té', () => {
  const choi = (day: boolean, tro: (t: number, T: number, n: number) => string) => { const g = moiTruot(); let te = 0, n = 0, cu = ''; for (let i = 0; i < 60 * 70 && !g.xong; i++) { const b = g.bay, q = b ? tro(b.t, b.T, n) : ''; const k = buocTruot(g, { day: day && !b && Math.abs(g.u) < 0.25 && g.bay2 <= 0, trai: q === 'x' && cu !== 'x', phai: false, lat: q === 'l' && cu !== 'l', nam: q === 'n' }, 1 / 60); cu = q; if (k === 'te') te++; if (k === 'bay') n++; } return { g, te }; };
  const im = choi(false, () => ''); assert.ok(im.g.cao < 0.6 && diemTruot(im.g) === 0); const a = choi(true, (t, T, n) => (T < 0.75 ? '' : t < 0.08 ? (n % 2 ? 'x' : 'l') : t > 0.12 && t < T - 0.1 && T > 1 ? 'n' : '')); assert.ok(a.g.cao > 1.6, `cao ${a.g.cao}`); assert.ok(diemTruot(a.g) >= 70, `${diemTruot(a.g)} điểm`); assert.equal(a.te, 0);
  const lieu = choi(true, (t) => (Math.floor(t * 20) % 2 ? 'l' : '')); assert.ok(lieu.te >= 3, `${lieu.te}`); assert.ok(diemTruot(lieu.g) < diemTruot(a.g));
});
test('Đảo Thể Thao: sân bãi nằm trên đất phẳng, không lấn đường', () => {
  for (const [p, r] of [[DT.nha, 8], [DT.pk, 9], [DT.pk2, 9], [DT.br, 10], [DT.vt, 7.5]] as const) { assert.ok(roadGap(p.x, p.z) > r - 1, `${p.x} ${p.z}: ${roadGap(p.x, p.z)}`); assert.ok(Math.abs(bigHeight(p.x, p.z) - 2.6) < 0.3, `${bigHeight(p.x, p.z)}`); }
});
