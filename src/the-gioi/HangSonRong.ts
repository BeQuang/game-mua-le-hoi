import * as T from 'three';
import { VONG, NGHIENG, buocGoong, dai, diemGoong, moiGoong, ray, trenRay, type VanGoong } from '../shared/goong';
import { CAO_HANG, CUA, DAN, HANG, LONG_SONG, MAT_SONG, NHU, PHONG, cachVach, dayNot, diemDan, luoiHang, nenHang, phongAt, phongOf, tranHang, trongHang } from '../shared/hang';
import { CAO_MA } from '../shared/nha-ma';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), AN = new T.Matrix4().makeScale(0, 0, 0);
const xuc = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const cho = (x: number, y: number, z: number, ry: number, s: number, sy = s) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.set(s, sy, s));
const RA = { x: phongOf('cua').x + 5, z: phongOf('cua').z + 13 }, GA = trenRay(4), MAU_DAN = ['#ff5d73', '#ffb52e', '#7de06a', '#48b6ff', '#c98bff'];
/** Đèn nướng sẵn vào vách đá: [x, z, cao hơn nền, màu, tầm, mạnh]. */
type Den = [number, number, number, string, number, number];

/** Hang Sơn Đoòng: một thế giới ngầm sáu phòng, nhũ vàng để gõ, xe goòng lao hang và đàn đá năm tiếng. */
export class HangSonRong implements TroNho {
  readonly places: Place[] = [
    { name: 'Hang Sơn Đoòng', note: `Sáu phòng dưới lòng đất, ${NHU.length} nhũ vàng giấu quanh vách`, x: CUA.x, z: CUA.z + 9 },
    { name: 'Xe goòng lao hang', note: 'Trong Hang Sơn Đoòng: hai vòng, nhảy qua đá, cúi né nhũ', x: CUA.x, z: CUA.z + 9, game: 'xe-goong' },
    { name: 'Đàn đá', note: 'Trong Hang Sơn Đoòng: nghe tiếng vọng rồi gõ lại cho đúng', x: CUA.x, z: CUA.z + 9, game: 'dan-da' },
  ];
  /** Đang ở trong hang. */
  trong = false;
  van: VanGoong | null = null;
  dan: { day: number[]; lan: number; o: number; pha: 'nghe' | 'go'; t: number; dung: number } | null = null;
  private hang = new T.Group();
  private da: T.Mesh | null = null;
  private nhu: T.Mesh[] = [];
  private thanh: T.Mesh[] = [];
  private rung = [0, 0, 0, 0, 0];
  private xe = soloMesh('xe-goong', '#c0392b');
  private ngoc!: T.InstancedMesh; private chan!: T.InstancedMesh; private khung!: T.InstancedMesh; private song!: T.Mesh;
  private doi: { m: T.Group; c: T.Mesh[]; a: number; r: number; y: number; v: number; p: number }[] = [];
  private lac = 0; private khoi = 0; private may = new T.Vector3(); private nhin = new T.Vector3(); private moi = false; private phong = '';
  constructor(private w: TheGioi) { this.hang.visible = false; w.group.add(this.hang); this.xe.visible = false; this.hang.add(this.xe); }
  get busy() { return !!this.van || !!this.dan; }

  // ----- Dựng hang, chỉ dựng lúc bước vào lần đầu -----
  private dung() {
    if (this.da) return; const { collision } = this.w.d.world, L = luoiHang(), rd = ray(), gan = (x: number, z: number) => rd.reduce((k, q, i) => (i % 4 ? k : Math.min(k, Math.hypot(q.x - x, q.z - z))), 99);
    const o = (id: string) => phongOf(id), den: Den[] = [
      [o('cua').x + 5, o('cua').z + 14, 6, '#ffe9bd', 24, 1.5], [o('cua').x - 6, o('cua').z - 6, 3, '#ff9a3c', 15, 0.9], [o('song').x + 12, o('song').z + 8, 2, '#3fb8d8', 22, 0.8], [o('song').x - 14, o('song').z - 10, 3, '#ff9a3c', 17, 0.8],
      [o('rung').x, o('rung').z, 16, '#e6f7d0', 46, 1.7], [DAN.x, DAN.z, 4, '#b98bff', 23, 1], [o('dan').x - 12, o('dan').z + 8, 3, '#ff9a3c', 13, 0.8],
      [o('phale').x, o('phale').z, 2, '#46d8e8', 26, 1.1], [o('phale').x + 12, o('phale').z - 12, 4, '#e070d8', 20, 0.9], [o('rong').x, o('rong').z, 4, '#35a8e8', 34, 1.1], [o('rong').x + 16, o('rong').z + 14, 3, '#ff9a3c', 18, 0.9], [o('rong').x - 18, o('rong').z - 12, 3, '#ff9a3c', 18, 0.9],
      [HANG.x - 9, HANG.z + 82, 3, '#ff9a3c', 13, 0.7], [HANG.x + 58, HANG.z - 24, 3, '#46d8e8', 14, 0.8], [HANG.x - 47, HANG.z - 47, 3, '#ff9a3c', 14, 0.8], [HANG.x + 20, HANG.z - 72, 3, '#ff9a3c', 14, 0.8], [HANG.x - 20, HANG.z + 24, 3, '#9fe0a0', 14, 0.7],
    ];
    const at: number[] = [], mau: number[] = [], sang: number[] = [], id: number[] = [], c = new T.Color(), a = new T.Color('#6e6458'), b = new T.Color('#a4937c'), xanh = new T.Color('#4f7a3a'), reu = new T.Color('#5d7a52'), e = new T.Color(), g1 = new T.Color();
    const dia = o('rung');
    for (const tran of [false, true]) {
      const goc = at.length / 3;
      for (let j = 0; j < L.nz; j++) for (let i = 0; i < L.nx; i++) {
        const k = j * L.nx + i; let x = L.x0 + i * L.o, z = L.z0 + j * L.o, mep = false; const v = L.vach[k];
        // Đỉnh sát vách thì kéo về đúng mép cho vách liền lạc.
        if (v < 0 && v > -3.4) { [x, z] = trongHang(x, z, 0.04); mep = true; }
        const san = nenHang(x, z) ?? HANG.y, y = !tran ? san : mep ? san - 0.15 : v < 0 ? HANG.y : Math.max(tranHang(x, z), san); at.push(x - HANG.x, y - HANG.y, z - HANG.z);
        const van = Math.sin(y * 1.9 + Math.sin(x * 0.3) * 1.4 + Math.cos(z * 0.27)) * 0.5 + 0.5; c.copy(a).lerp(b, 0.25 + van * 0.45 + (xuc(k) - 0.5) * 0.2); const xa = Math.hypot(x - dia.x, z - dia.z) / dia.r;
        if (!tran) c.lerp(xanh, Math.max(0, 1 - xa) * 1.5 > 1 ? 1 : Math.max(0, 1 - xa) * 1.5).lerp(reu, Math.abs(x - LONG_SONG(z)) < 6 && Math.hypot(x - o('song').x, z - o('song').z) < 27 ? 0.5 : 0); mau.push(c.r, c.g, c.b);
        e.setRGB(0.012, 0.014, 0.02); for (const [lx, lz, lc, m, r, p] of den) { const f = Math.max(0, 1 - Math.hypot(x - lx, z - lz, y - (nenHang(lx, lz)! + lc)) / r); if (f) e.add(g1.set(m).multiplyScalar(f * f * p * 0.62)); } sang.push(e.r, e.g, e.b);
      }
      for (let j = 0; j < L.nz - 1; j++) for (let i = 0; i < L.nx - 1; i++) {
        const k = j * L.nx + i, q = [k, k + 1, k + L.nx, k + L.nx + 1]; if (q.some((n) => L.vach[n] <= -3.4) || q.every((n) => L.vach[n] < 0)) continue;
        if (tran && Math.hypot(L.x0 + i * L.o - dia.x, L.z0 + j * L.o - dia.z) < 11) continue; const [A, B, C, D] = q.map((n) => n + goc); if (tran) id.push(A, B, C, B, D, C); else id.push(A, C, B, B, C, D);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(mau, 3)); g.setAttribute('aSang', new T.Float32BufferAttribute(sang, 3)); g.setIndex(id); g.computeVertexNormals();
    const vat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    vat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSang; varying vec3 vSang;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSang = aSang;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSang;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vSang * (diffuseColor.rgb * 2.2 + 0.06);'); };
    this.da = new T.Mesh(g, vat); this.da.position.set(HANG.x, HANG.y, HANG.z); this.da.receiveShadow = true; this.hang.add(this.da);

    // ----- Nhũ, măng, cột, nấm, pha lê, cây trong hố sụt -----
    const rai = (ten: string, n: number, lay: (k: number) => T.Matrix4 | null, tint?: (i: number) => string, bong = true) => { const m = soMesh(ten, n, tint); let i = 0; for (let k = 0; k < n * 40 && i < n; k++) { const q = lay(k + ten.length * 977); if (q) m.setMatrixAt(i++, q); } m.count = i; m.castShadow = bong; m.frustumCulled = false; this.hang.add(m); return m; };
    const bat = (k: number): [number, number, number] => { const x = L.x0 + xuc(k) * (L.nx - 2) * L.o, z = L.z0 + xuc(k + 0.37) * (L.nz - 2) * L.o; return [x, z, cachVach(x, z)]; };
    rai('nhu-tran', 110, (k) => { const [x, z, v] = bat(k); if (v < 2.5 || Math.hypot(x - dia.x, z - dia.z) < 14) return null; const y = tranHang(x, z), ho = y - nenHang(x, z)! - 3.4, s = Math.min(ho / 3.3, 0.7 + xuc(k + 0.7) * 2.2); return s < 0.5 || gan(x, z) < 3 + s ? null : cho(x, y + 0.2 * s, z, k, s * 0.9, s); }, undefined, false);
    rai('mang-da', 64, (k) => { const [x, z, v] = bat(k); if (v < 0.9 || v > 4.5 || gan(x, z) < 3 || Math.hypot(x - RA.x, z - RA.z) < 5 || NHU.some((n) => Math.hypot(n[0] - x, n[1] - z) < 2.6)) return null; const s = 0.5 + xuc(k + 0.6) * 0.8, y = nenHang(x, z)!; collision.addCircle(x, z, s * 1.05, y + s * 2, y - 2); return cho(x, y - 0.1, z, k, s, s * 1.2); });
    const cot: [number, number, number][] = [[-18, 60, 1.1], [22, 30, 1], [-62, -18, 1.3], [-22, -4, 1.2], [36, -2, 0.8], [30, -58, 0.9], [56, -66, 0.9], [-28, -74, 1.4], [14, -108, 1.3], [-30, -104, 1.2]];
    rai('cot-da', cot.length, (k) => { const q = cot[k - 'cot-da'.length * 977]; if (!q) return null; const [x, z] = trongHang(HANG.x + q[0], HANG.z + q[1], 2), y = nenHang(x, z)! - 0.3; if (gan(x, z) < q[2] + 2) return null; collision.addCircle(x, z, q[2] * 1.05, undefined, y - 2); return cho(x, y, z, k, q[2], (tranHang(x, z) - y + 0.8) / 10); });
    rai('nam-sang', 46, (k) => { const [x, z, v] = bat(k); return v < 0.8 || v > 7 || gan(x, z) < 1.7 ? null : cho(x, nenHang(x, z)! - 0.03, z, k, 0.8 + xuc(k + 0.2) * 1.1); }, undefined, false);
    const pl = o('phale'); rai('pha-le-trang', 40, (k) => { const u = xuc(k) * 6.28, r = Math.sqrt(xuc(k + 0.3)) * (pl.r - 1.5), x = pl.x + Math.sin(u) * r, z = pl.z + Math.cos(u) * r; return cachVach(x, z) < 0.8 || gan(x, z) < 2.4 || r < 5 ? null : cho(x, nenHang(x, z)! - 0.2, z, k, 0.7 + xuc(k + 0.5) * 1.5); }, undefined, false);
    for (const [ten, n, s] of [['cay-nhe-1', 7, 1.1], ['cay-nhe-2', 6, 1.1], ['dua-nhe', 4, 0.9], ['chuoi', 7, 1], ['tre-nhe', 5, 0.9]] as const) rai(ten, n, (k) => { const u = xuc(k) * 6.28, r = Math.sqrt(xuc(k + 0.3)) * 22, x = dia.x + Math.sin(u) * r, z = dia.z + Math.cos(u) * r; if (gan(x, z) < 3.4 || cachVach(x, z) < 3 || NHU.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.2)) return null; const y = nenHang(x, z)!; collision.addCircle(x, z, 0.4, y + 6, y - 2); return cho(x, y - 0.1, z, k, s * (0.8 + xuc(k + 0.9) * 0.5)); }, () => '#ffffff');
    // Trời nhìn qua miệng hố sụt và cột nắng rọi xuống.
    const cao = tranHang(dia.x + 11, dia.z), tr = new T.Mesh(new T.CircleGeometry(17, 32).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#dff3ff', fog: false })); tr.position.set(dia.x, cao + 5, dia.z);
    const nang = new T.Mesh(new T.CylinderGeometry(8.5, 15, cao - dia.y + 4, 28, 1, true), new T.MeshBasicMaterial({ color: '#f4ffd8', transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); nang.position.set(dia.x, (cao + dia.y) / 2 + 1, dia.z); this.hang.add(tr, nang);
    // Sông ngầm: dải nước uốn theo lòng sông.
    const sp: number[] = [], si: number[] = [], s0 = o('song').z - 27; for (let i = 0; i <= 27; i++) { const z = s0 + i * 2, x = LONG_SONG(z); for (const k of [-5, 5]) sp.push(x + k, MAT_SONG, z); if (i) { const n = i * 2; si.push(n - 2, n, n - 1, n - 1, n, n + 1); } }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setIndex(si); this.song = new T.Mesh(sg, new T.MeshBasicMaterial({ color: '#1f8fae', transparent: true, opacity: 0.62, side: T.DoubleSide })); this.hang.add(this.song);

    // ----- Đồ đặt riêng -----
    const dat = (ten: string, x: number, z: number, ry = 0, s = 1, tint?: string) => { const m = soloMesh(ten, tint); m.position.set(x, nenHang(x, z)! - 0.05, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; this.hang.add(m); return m; };
    const R = o('rong'); const rong = dat('rong-da', R.x - 1, R.z, 1.2, 1.05), da = (rong.material = (rong.material as T.MeshLambertMaterial).clone()); da.emissive.set('#1c5568'); collision.addCircle(R.x - 1, R.z, 7.6, undefined, R.y - 6);
    dat('ga-goong', GA.x + Math.cos(GA.h) * 2.7, GA.z - Math.sin(GA.h) * 2.7, GA.h, 1); for (const [x, z] of den.filter((d) => d[3] === '#ff9a3c')) { const [a1, b1] = trongHang(x, z, 1); if (gan(a1, b1) > 1.4) dat('den-bao', a1, b1, x, 1.15); }
    dat('leu-cat', phongOf('cua').x + 10, phongOf('cua').z - 3, -1.2, 1);
    dat('gia-dan', DAN.x, DAN.z, 0); const yd = nenHang(DAN.x, DAN.z)! + 0.8; for (let i = 0; i < DAN.thanh; i++) { const m = soloMesh('thanh-dan', MAU_DAN[i]); const goc = m.material as T.MeshLambertMaterial, rieng = goc.clone(); rieng.onBeforeCompile = goc.onBeforeCompile; m.material = rieng; m.position.set(DAN.x - 2 + i, yd, DAN.z); m.scale.set(0.95, 1, 1.12 - i * 0.11); this.thanh.push(m); this.hang.add(m); } collision.addBox(DAN.x, DAN.z, 5.8, 1.6, 0, yd + 0.3, true, yd - 3);
    NHU.forEach(([x, z], i) => { const m = dat('nhu-vang', x, z, i, 1.5); m.castShadow = false; this.nhu.push(m); });
    this.xeRay(); const veKhuon = (ten: string, n: number) => { const m = soMesh(ten, n); m.frustumCulled = false; m.count = 0; this.hang.add(m); return m; }; this.ngoc = new T.InstancedMesh(new T.OctahedronGeometry(0.3, 0), new T.MeshBasicMaterial({ color: '#4fe3ff' }), 260); this.ngoc.frustumCulled = false; this.ngoc.count = 0; this.hang.add(this.ngoc); this.chan = veKhuon('da-chan', 60); this.khung = veKhuon('khung-thap', 60);
    for (let i = 0; i < 16; i++) { const m = new T.Group(), than = soloMesh('doi-than'), c1 = soloMesh('doi-canh'), c2 = new T.Mesh(c1.geometry, c1.material); const trai = new T.Group(); trai.add(c2); trai.rotation.y = Math.PI; m.add(than, c1, trai); m.scale.setScalar(1.5); this.hang.add(m); this.doi.push({ m, c: [c1, c2], a: i * 0.7, r: 8 + (i % 5) * 3, y: 7 + (i % 4) * 1.6, v: 0.5 + xuc(i) * 0.4, p: i < 9 ? 5 : 1 }); }
  }
  /** Hai thanh ray, tà vẹt và trụ chống chạy dọc cả đường. */
  private xeRay() {
    const r = ray(), n = r.length, at: number[] = [], id: number[] = [];
    r.forEach((q) => { const c = Math.cos(q.h), s = Math.sin(q.h); for (const k of [-0.66, 0.66]) for (const [dx, dy] of [[-0.05, 0], [-0.05, 0.12], [0.05, 0.12], [0.05, 0]]) at.push(q.x + c * (k + dx), q.y + dy, q.z - s * (k + dx)); });
    for (let i = 0; i < n; i++) { const a = i * 8, b = ((i + 1) % n) * 8; for (const k of [0, 4]) for (let e = 0; e < 3; e++) id.push(a + k + e, b + k + e, a + k + e + 1, a + k + e + 1, b + k + e, b + k + e + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(id); g.computeVertexNormals(); this.hang.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: '#a3acb8', side: T.DoubleSide })));
    const go = new T.MeshLambertMaterial({ color: '#7a5030' }), tv = new T.InstancedMesh(new T.BoxGeometry(2, 0.12, 0.26), go, Math.ceil(n / 2)), tru = new T.InstancedMesh(new T.BoxGeometry(0.2, 1, 0.2).translate(0, -0.5, 0), go, Math.ceil(n / 5) * 2); let j = 0;
    for (let i = 0, k = 0; i < n; i += 2, k++) { const q = r[i]; tv.setMatrixAt(k, M.compose(V.set(q.x, q.y - 0.05, q.z), Q.setFromEuler(E.set(-q.doc, q.h, 0, 'YXZ')), S.set(1, 1, 1))); }
    for (let i = 0; i < n; i += 10) { const q = r[i], h = q.y - nenHang(q.x, q.z)!; if (h > 0.8) for (const k of [-0.8, 0.8]) tru.setMatrixAt(j++, M.compose(V.set(q.x + Math.cos(q.h) * k, q.y, q.z - Math.sin(q.h) * k), Q.setFromEuler(E.set(0, q.h, 0)), S.set(1, h + 0.4, 1))); } E.order = 'XYZ'; tru.count = j; tv.frustumCulled = tru.frustumCulled = false; this.hang.add(tv, tru);
  }

  things(): Thing[] {
    const w = this.w, p = w.d.player.pos, o: Thing[] = []; if (this.busy || w.driving) return o;
    if (!this.trong) { const x = CUA.x + Math.sin(CUA.ry) * 3.4, z = CUA.z + Math.cos(CUA.ry) * 3.4; if (Math.hypot(p.x - x, p.z - z) < 6) o.push({ x, z, reach: 5, weight: 3, label: 'Vào Hang Sơn Đoòng', act: () => this.vao() }); return o; }
    if (Math.hypot(p.x - RA.x, p.z - RA.z) < 5) o.push({ ...RA, reach: 4, weight: 3, label: 'Ra khỏi hang', act: () => this.ra() });
    if (Math.hypot(p.x - GA.x, p.z - GA.z) < 6) o.push({ x: GA.x, z: GA.z, reach: 4.6, weight: 2, label: 'Lên xe goòng', act: () => this.len() });
    if (Math.hypot(p.x - DAN.x, p.z - DAN.z) < 6) o.push({ x: DAN.x, z: DAN.z, reach: 4.6, weight: 2, label: 'Gõ đàn đá', act: () => this.go() });
    NHU.forEach(([x, z], i) => { if (!w.state.rong.nhu.includes(i) && Math.hypot(p.x - x, p.z - z) < 2.8) o.push({ x, z, reach: 2.6, weight: 4, label: 'Gõ nhũ vàng', act: () => { if (!w.send({ type: 'go-nhu', i })) return; const n = w.state.rong.nhu.length; w.d.sound.gong(4); if (n === NHU.length) { w.celebrate(); w.reward('Gõ đủ cả 14 nhũ vàng!', 65, 'Mở được nhân vật Thợ Hang'); } else w.d.ui.toast(`Coong! Nhũ vàng thứ ${n} trên ${NHU.length}. Tiếng vang lên tận trần hang.`, 3); } }); });
    return o;
  }
  vao() { const w = this.w; if (w.duoi.stars > 0) return w.d.ui.toast('Công an đang đuổi, chui vô hang giờ này là bí lối đó.'); w.fade('Vào Hang Sơn Đoòng', () => { this.dung(); w.warp(RA.x - 3, RA.z - 3.5, Math.PI, HANG.y + 100); w.d.sound.pour(); if (!this.moi) { this.moi = true; w.d.ui.toast('Chào mừng xuống lòng đất! Đi theo đèn bão và đường ray, coi chừng bị dơi giỡn.', 5); } }); }
  private ra() { this.w.fade('Ra ngoài nắng', () => this.w.warp(CUA.x + Math.sin(CUA.ry) * 7.5, CUA.z + Math.cos(CUA.ry) * 7.5, CUA.ry)); }

  // ----- Xe goòng -----
  private len() {
    const w = this.w; w.fade('Xe goòng lao hang', () => { this.van = moiGoong(); this.lac = 0; this.xe.visible = true; w.d.player.busy = true; this.bay(); w.d.sound.siren(1); this.may.set(0, 0, 0); w.d.view.film = (c) => this.quay(c); w.d.ui.toast('Giữ A D nghiêng người nhặt ngọc xanh. Thấy đá cờ đỏ thì Space nhảy, thấy khung nhũ thấp thì giữ Shift cúi đầu.', 7); });
  }
  private bay() {
    const v = this.van!; let a = 0, b = 0, c = 0;
    for (const d of v.do) { const q = trenRay(d.s), x = Math.cos(q.h), z = -Math.sin(q.h), k = d.lech * NGHIENG, mo = d.xong ? AN : null, xoay = Q.setFromEuler(E.set(0, q.h, 0)); if (d.kieu === 'ngoc') this.ngoc.setMatrixAt(a++, mo ?? M.compose(V.set(q.x - x * k, q.y + (d.cao ? 2.5 : 1.35), q.z - z * k), xoay, S.set(1, 1.35, 1))); else if (d.kieu === 'da') this.chan.setMatrixAt(b++, M.compose(V.set(q.x, q.y + 0.05, q.z), xoay, S.set(1, 1, 1))); else this.khung.setMatrixAt(c++, M.compose(V.set(q.x, q.y - 0.1, q.z), xoay, S.set(1, 1, 1))); }
    this.ngoc.count = a; this.chan.count = b; this.khung.count = c; for (const m of [this.ngoc, this.chan, this.khung]) m.instanceMatrix.needsUpdate = true;
  }
  private quay(c: T.PerspectiveCamera) {
    const v = this.van; if (!v) return; const q = trenRay(v.s - 5.2), t = trenRay(v.s + 7), tr = tranHang(q.x, q.z) - 0.5; V.set(q.x, Math.min(tr, q.y + 3.5 + v.y * 0.4), q.z); if (!this.may.y) { this.may.copy(V); this.nhin.set(t.x, t.y + 1.2, t.z); } this.may.lerp(V, 0.35); this.nhin.lerp(V.set(t.x, t.y + 1.2, t.z), 0.22);
    c.position.copy(this.may); if (this.lac > 0) c.position.add(V.set((Math.random() - 0.5) * this.lac, (Math.random() - 0.5) * this.lac, 0)); c.lookAt(this.nhin); c.rotateZ(trenRay(v.s + 2).cua * 0.9); const f = 58 + v.v * 0.75; if (Math.abs(c.fov - f) > 0.1) { c.fov += (f - c.fov) * 0.1; c.updateProjectionMatrix(); }
  }
  private chayGoong(dt: number) {
    const v = this.van!, { input, player, sound } = this.w.d, q0 = Math.floor(v.s / 6);
    for (const e of buocGoong(v, { nghieng: -input.moveX, nhay: input.hit('Space') || input.hit('KeyW'), cui: input.down('ShiftLeft', 'ShiftRight', 'KeyS') }, dt)) {
      if (e === 'ngoc') sound.box(v.ngoc); else if (e === 'ne') sound.good(); else if (e === 'va') { sound.crash(9); this.lac = 0.5; } else if (e === 'dap') { sound.rail(1.6); this.lac = 0.12; } else if (e === 'het') { this.dich(); return; }
    }
    if (Math.floor(v.s / 6) !== q0) sound.rail(0.8); this.lac = Math.max(0, this.lac - dt * 1.2);
    const q = trenRay(v.s), x = Math.cos(q.h), z = -Math.sin(q.h); this.xe.position.set(q.x, q.y + v.y, q.z); this.xe.rotation.set(-q.doc * 0.9 - (v.y > 0 ? v.vy * 0.02 : 0), q.h, q.cua * 1.6, 'YXZ');
    player.hold(q.x - x * v.x * 0.36, q.y + v.y + 0.42 - v.cui * 0.5, q.z - z * v.x * 0.36, q.h, true); player.body3d.rotation.z = v.x * 0.42; player.body3d.rotation.x = v.cui * 0.7;
    const xong = v.do.findIndex((d) => !d.xong); this.khoi += dt; if (this.khoi > 0.05 || xong < 0) { this.khoi = 0; this.bay(); }
  }
  private dich() {
    const v = this.van!, w = this.w, score = diemGoong(v), cu = w.state.rong.games['xe-goong'] ?? 0, truoc = w.state.coins; v.het = true;
    w.fade('Về ga', () => {
      this.hoiSuc(); w.send({ type: 'tro-choi', id: 'xe-goong', score }); w.d.sound.win(); if (!v.va) w.celebrate(); w.reward(v.va ? `${v.ngoc} viên ngọc, va ${v.va} lần` : `Sạch bong! ${v.ngoc} viên ngọc, không va lần nào`, w.state.coins - truoc, score > cu ? `Kỷ lục mới: ${score} điểm` : `${score} điểm · kỷ lục ${cu}`);
    });
  }
  private hoiSuc() { const w = this.w; this.van = null; w.d.view.film = null; w.d.player.busy = false; this.xe.visible = false; w.d.player.body3d.rotation.set(0, 0, 0); this.ngoc.count = this.chan.count = this.khung.count = 0; w.warp(GA.x + Math.cos(GA.h) * 2.7, GA.z - Math.sin(GA.h) * 2.7, GA.h, HANG.y + 100); }

  // ----- Đàn đá -----
  private go() { this.dan = { day: dayNot(), lan: DAN.dau, o: 0, pha: 'nghe', t: -0.8, dung: 0 }; const w = this.w; w.d.player.busy = true; w.warp(DAN.x, DAN.z + 1.9, Math.PI, HANG.y + 100); w.d.view.pitch = 0.62; w.d.ui.toast('Nghe tiếng vọng, nhớ thanh nào sáng, rồi bấm 1 tới 5 gõ lại đúng thứ tự.', 5); }
  private keu(i: number, manh = 1) { this.rung[i] = manh; this.w.d.sound.gong(i); }
  private het() { const g = this.dan!, w = this.w, score = diemDan(g.dung), cu = w.state.rong.games['dan-da'] ?? 0, truoc = w.state.coins; this.dan = null; w.d.player.busy = false; if (!score) { w.d.ui.toast('Sai mất rồi. Nghe kỹ thêm lần nữa nhé.', 3); return; } w.send({ type: 'tro-choi', id: 'dan-da', score }); if (g.dung >= DAN.toi) w.celebrate(); w.d.sound.win(); w.reward(g.dung >= DAN.toi ? 'Thuộc trọn cả bài đàn đá!' : `Nhớ được chuỗi ${g.dung} tiếng`, w.state.coins - truoc, score > cu ? `Kỷ lục mới: ${score} điểm` : `${score} điểm · kỷ lục ${cu}`); }
  private choiDan(dt: number) {
    const g = this.dan!, { input, sound, ui } = this.w.d; g.t += dt;
    if (g.pha === 'nghe') { const nhip = Math.max(0.36, 0.62 - (g.lan - DAN.dau) * 0.035); if (g.t > g.o * nhip && g.o < g.lan) this.keu(g.day[g.o++]); else if (g.o >= g.lan && g.t > g.lan * nhip + 0.25) { g.pha = 'go'; g.o = 0; g.t = 0; } return; }
    if (g.t > 9) { sound.bad(); this.het(); return; }
    for (let i = 0; i < DAN.thanh; i++) if (input.hit(`Digit${i + 1}`)) {
      this.keu(i); g.t = 0; if (g.day[g.o] !== i) { sound.bad(); this.het(); return; }
      if (++g.o >= g.lan) { g.dung = g.lan; if (g.lan >= DAN.toi) { this.het(); return; } g.lan++; g.o = 0; g.pha = 'nghe'; g.t = -0.9; ui.toast(`Đúng rồi! Thêm một tiếng nữa: ${g.lan}`, 1.4); } return;
    }
  }

  hook() { if (this.van && !this.van.het) { this.w.fade('Về ga', () => this.hoiSuc()); this.van.het = true; return true; } if (this.dan) { this.dan = null; this.w.d.player.busy = false; return true; } return false; }
  hud() {
    const v = this.van, g = this.dan; if (v) return `Xe goòng · vòng ${Math.min(VONG, Math.floor(v.s / dai()) + 1)}/${VONG} · ${v.ngoc} ngọc · ${v.diem} điểm${v.va ? ` · va ${v.va}` : ''} · ${Math.round(v.v * 3.6)} km/h`;
    if (g) return g.pha === 'nghe' ? `Đàn đá · lắng nghe ${g.lan} tiếng` : `Đàn đá · gõ lại bằng phím 1 tới 5 · ${g.o}/${g.lan} · E thôi`;
    if (!this.trong || (this.w.truyen.follow && !this.w.truyen.done && !this.w.truyen.fresh)) return null; const p = this.w.d.player.pos, q = phongAt(p.x, p.z); return `${q ? q.ten : 'Lối đi trong hang'} · nhũ vàng ${this.w.state.rong.nhu.length}/${NHU.length}`;
  }
  update(dt: number, time: number) {
    const { player, world, ui } = this.w.d, p = player.pos, trong = p.y > CAO_HANG && p.y < CAO_MA;
    if (trong !== this.trong) { this.trong = trong; if (trong) this.dung(); world.group.visible = !trong; this.hang.visible = trong; document.body.classList.toggle('space', trong); }
    if (!trong) return;
    if (this.van) { if (!this.van.het) this.chayGoong(dt); } else {
      const b = player.body, [x, z] = trongHang(b.x, b.z, 0.75); if (x !== b.x || z !== b.z) { b.x = x; b.z = z; } const y = nenHang(b.x, b.z)!; if (b.y < y) b.y = y;
      const q = phongAt(b.x, b.z); if (q && q.id !== this.phong) { this.phong = q.id; ui.toast(q.ten, 2.2); }
    }
    if (this.dan) this.choiDan(dt);
    this.thanh.forEach((m, i) => { this.rung[i] = Math.max(0, this.rung[i] - dt * 1.7); const r = this.rung[i], e = (m.material as T.MeshLambertMaterial).emissive; e.set(MAU_DAN[i]).multiplyScalar(r * 0.9); m.position.y = nenHang(DAN.x, DAN.z)! + 0.8 + Math.sin(time * 60) * r * 0.012; });
    const co = this.w.state.rong.nhu; this.nhu.forEach((m, i) => { m.visible = !co.includes(i); m.scale.setScalar(1.5 + Math.sin(time * 2.2 + i) * 0.07); });
    (this.song.material as T.MeshBasicMaterial).opacity = 0.6 + Math.sin(time * 1.4) * 0.05;
    for (const d of this.doi) { const o = PHONG[d.p]; d.a += dt * d.v; const dap = Math.sin(time * 17 + d.a * 9) * 0.9; d.m.position.set(o.x + Math.sin(d.a) * d.r, o.y + d.y + Math.sin(d.a * 2.7) * 1.2, o.z + Math.cos(d.a) * d.r); d.m.rotation.y = d.a + Math.PI / 2; for (const c of d.c) c.rotation.z = dap; }
  }
}
