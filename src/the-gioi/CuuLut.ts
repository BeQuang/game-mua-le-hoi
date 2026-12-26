import * as T from 'three';
import { SEA } from '../data/the-gioi';
import { looksFor } from '../data/nguoi-di';
import { BE_CUU_HO, CUU_GIAY, CUU_TAU, LOI_LUT, chonNguoiKet, type NguoiKet } from '../data/cuu-lut';
import { Person } from '../entities/Person';
import type { Circle } from '../shared/Collision';
import { bigHeight } from '../shared/dia-hinh';
import { LUT, LUT_CAO, dang, matNuoc, phanLut } from '../shared/lut';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import { clockText, column, pick } from './chung';
import type { Mark } from '../ban-do';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), TIA = new T.Raycaster(), XUONG = new T.Vector3(0, -1, 0), B = BE_CUU_HO, BO = { x: B.x, z: B.z + 11.5 };
/** Chỗ ngồi trên xuồng [x, z]. */
const GHE: [number, number][] = [[0.36, -0.1], [-0.36, -0.1], [0.36, 0.95], [-0.36, 0.95], [0, -0.62], [0, 1.6]];
interface Cho extends NguoiKet { p: T.Object3D; person?: Person; y: number; mark: T.Object3D; xong: boolean; say: number }

/** Mùa nước nổi ở Miền Tây: nước dâng tới nửa vách nhà, lái xuồng cứu hộ đi đón bà con trên mái và tiếp tế mì. */
export class CuuLut implements TroNho {
  readonly places: Place[] = [{ name: 'Trạm Cứu Hộ Nước Nổi', note: 'Lái xuồng đón bà con mắc kẹt trên mái nhà', x: BO.x, z: BO.z, game: 'cuu-lut' }];
  readonly group = new T.Group();
  /** Bật từ điện thoại: nước nổi suốt để đi thuyền chơi khắp Miền Tây. */
  noi = false;
  /** Phòng chơi chung đang có nước nổi. */
  chung: boolean | null = null;
  private be = soloMesh('be-cuu-ho');
  private chu = new Person({ outfit: 'ba-ba', top: '#f2701d', bottom: '#22252b', hat: 'luoi-trai', hatColor: '#f2701d', hair: 'ngan' });
  private song = song();
  private go = Array.from({ length: 9 }, (_, i) => { const m = soloMesh('go-troi'); m.userData.a = i * 0.7; this.group.add(m); return m; });
  private g: { t: number; cho: Cho[]; tren: Cho[]; xe: Xe; score: number; cuu: number; ket: boolean; cham: number; quit: number; hold: TheGioi['troi']['hold'] } | null = null;
  private nem: { m: T.Object3D; from: T.Vector3; to: T.Vector3; t: number }[] = [];
  private circles = [-2.6, 2.6].map((dx) => [B.x + dx, B.z, 3.7] as const);
  private can: Circle[] = [];
  private nha = new Map<string, T.Mesh>();
  constructor(private w: TheGioi) {
    this.be.position.set(B.x, SEA, B.z);
    this.can = this.circles.map((c) => w.d.world.collision.addMover(...c));
    const y = w.d.world.height(BO.x, BO.z); this.chu.position.set(BO.x, y, BO.z);
    this.group.add(this.be, this.chu, this.song);
  }
  get busy() { return false; }
  get on() { return !!this.g; }
  hook() { const g = this.g, c = g && this.gan(g); if (!g || !c || c.loai !== 'mi') return false; this.quang(g, c); return true; }
  /** Người cần tiếp tế gần nhất trong tầm ném. */
  private gan(g: NonNullable<CuuLut['g']>) { const p = this.w.d.player.pos; let best: Cho | null = null, k = 15; for (const c of g.cho) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (!c.xong && c.loai === 'mi' && d < k) { k = d; best = c; } } return best; }
  things(): Thing[] {
    const p = this.w.d.player.pos, g = this.g;
    if (g) { const c = this.gan(g); return c ? [{ x: p.x, z: p.z, reach: 9, weight: 6, label: 'Ném thùng mì lên mái', act: () => this.quang(g, c) }] : []; }
    return this.w.driving || Math.hypot(p.x - BO.x, p.z - BO.z) > 6 ? [] : [{ x: BO.x, z: BO.z, reach: 3.2, weight: 3, label: 'Nói chuyện với chú Tư Phao', act: () => this.menu() }];
  }
  private menu() {
    const w = this.w, best = w.state.rong.games['cuu-lut'] ?? 0;
    w.picker('Chú Tư Phao', `Năm nào nước cũng về, mà năm nay về nhanh quá. Bà con leo hết lên mái rồi, con lái xuồng phụ chú nha?${best ? ` Chuyến giỏi nhất con được ${best} điểm.` : ''}`, [
      { text: 'Lên xuồng đi cứu người!', note: `Chạy chậm sát mái nhà để đón, mỗi chuyến chở được ${CUU_TAU} người, đưa về bè cam. Nhà nào cờ vàng thì ném mì`, tag: 'Đi', act: () => { w.closePicker(); w.fade('Nước đang lên...', () => this.start()); } },
      { text: this.noi ? 'Cho nước rút xuống' : 'Con muốn đi thuyền chơi mùa nước nổi', note: this.noi ? 'Miền Tây trở lại như thường' : 'Nước dâng khắp Miền Tây, đi thuyền được cả trên ruộng', tag: this.noi ? 'Rút' : 'Dâng', act: () => { w.closePicker(); this.bat(!this.noi); } },
    ]);
  }
  bat(on: boolean) { this.noi = on; this.w.d.ui.toast(on ? 'Nước đang dâng ở Miền Tây. Kiếm chiếc xuồng đi chơi nào!' : 'Nước đang rút.', 3); }
  hud() {
    const g = this.g; if (!g) return null;
    const con = g.cho.filter((c) => !c.xong).length;
    return `Cứu hộ · còn ${clockText(Math.max(0, CUU_GIAY - g.t))} · trên xuồng ${g.tren.length}/${CUU_TAU} · còn ${con} nhà · ${g.score} điểm${g.tren.length === CUU_TAU || (!con && g.tren.length) ? ' · về bè cam!' : ''}`;
  }
  marks(): Mark[] {
    const g = this.g; if (!g) return [];
    return [{ x: B.x, z: B.z, kind: 'dich', name: 'Bè cứu hộ' }, ...g.cho.filter((c) => !c.xong).map((c) => ({ x: c.x, z: c.z, kind: 'viec' as const, name: c.loai === 'mi' ? 'Cần thùng mì' : 'Cần đón' }))];
  }
  /** Hướng kim chỉ đường: đầy xuồng thì về bè, còn chỗ thì tới người gần nhất. */
  get aim(): { x: number; z: number } | null {
    const g = this.g; if (!g) return null; const con = g.cho.filter((c) => !c.xong && (c.loai === 'mi' || g.tren.length < CUU_TAU)), p = this.w.d.player.pos;
    return g.tren.length === CUU_TAU || !con.length ? B : con.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
  }

  /** Nóc nhà cao bao nhiêu ở điểm lệch `dx` so với giữa nhà. */
  private noc(model: string, dx: number) {
    let m = this.nha.get(model); if (!m) { m = soloMesh(model); m.updateMatrixWorld(); this.nha.set(model, m); }
    TIA.set(V.set(dx, 40, 0), XUONG); return 40 - (TIA.intersectObject(m, false)[0]?.distance ?? 35);
  }
  private start() {
    const w = this.w, { sound, ui } = w.d;
    LUT.up = Math.max(LUT.up, 2.2);
    const cho = chonNguoiKet(Math.random).map((q): Cho => {
      const y = q.y + this.noc(q.nha, 0) * q.s - 0.05, mark = column(q.loai === 'mi' ? '#ffd23f' : q.loai === 'thu' ? '#6ad6ff' : '#7fe07a', 0.7, 9);
      let p: T.Object3D, person: Person | undefined;
      if (q.loai === 'thu') { p = new T.Group(); const v = pick(['cho', 'meo', 'vit']); p.add(soloMesh(`thu-${v}-than`), soloMesh(`thu-${v}-duoi`)); p.scale.setScalar(1.5); } else p = person = new Person(pick(looksFor('mien-tay')));
      p.position.set(q.x, y, q.z); mark.position.set(q.x, y + 2.2, q.z); this.group.add(p, mark);
      return { ...q, p, person, y, mark, xong: false, say: Math.random() * 6 };
    });
    const xe = w.xe.add('xuong-cuu-ho', B.x + 9, B.z, Math.PI / 2, '#f2701d'); xe.body.y = matNuoc(xe.body.x, xe.body.z);
    this.g = { t: 0, cho, tren: [], xe, score: 0, cuu: 0, ket: false, cham: 0, quit: -9, hold: w.troi.hold };
    w.troi.hold = 'giong'; w.enter(xe); w.d.view.yaw = xe.body.heading + Math.PI; sound.horn();
    ui.toast('Cột xanh là người cần đón, cột vàng là nhà cần mì: lại gần rồi bấm E để ném. Coi chừng gỗ trôi!', 6);
  }
  private quang(g: NonNullable<CuuLut['g']>, c: Cho) {
    c.xong = true; c.mark.removeFromParent(); g.score += 6; g.cuu++;
    const m = soloMesh('thung-mi'), from = g.xe.root.position.clone(); from.y += 1.2; this.group.add(m); this.nem.push({ m, from, to: new T.Vector3(c.x + 0.8, c.y, c.z), t: 0 });
    this.w.d.sound.coin(); this.w.shout(pick(LOI_LUT.mi));
  }
  private don(g: NonNullable<CuuLut['g']>, c: Cho) {
    const k = GHE.findIndex((_, i) => !g.tren.some((t) => t.p.userData.ghe === i)), [x, z] = GHE[k];
    c.xong = true; c.mark.removeFromParent(); c.p.userData.ghe = k; g.tren.push(c);
    g.xe.root.add(c.p); c.p.position.set(x, c.person ? -0.33 : 0.62, z); c.p.rotation.set(0, 0, 0); c.p.scale.setScalar(c.person ? 0.92 : 1.1);
    this.w.d.sound.good(); this.w.shout(pick(c.loai === 'thu' ? LOI_LUT.thu : LOI_LUT.len));
  }
  private tra(g: NonNullable<CuuLut['g']>) {
    let diem = 0; for (const c of g.tren) { diem += c.loai === 'thu' ? 12 : 10; c.p.removeFromParent(); c.person?.dispose(); }
    const n = g.tren.length, them = n >= 4 ? 8 : 0; g.score += diem + them; g.cuu += n; g.tren = [];
    this.w.d.sound.win(); this.w.d.ui.toast(`Đưa ${n} người và vật lên bè an toàn! +${diem + them} điểm${them ? ' (chở đầy, thưởng 8)' : ''}`, 2.4);
  }
  /** Xong chuyến; `bo` là bỏ giữa chừng. */
  private end(bo = false) {
    const g = this.g!, w = this.w, het = g.cho.every((c) => c.xong) && !g.tren.length, con = het ? Math.round(Math.max(0, CUU_GIAY - g.t) / 3) : 0, score = g.score + con; this.g = null;
    for (const c of g.cho) { c.p.removeFromParent(); c.mark.removeFromParent(); c.person?.dispose(); }
    for (const n of this.nem) n.m.removeFromParent(); this.nem = [];
    w.troi.hold = g.hold; if (!g.hold) w.troi.set('nang', 4);
    if (w.driving === g.xe) w.leave({ x: BO.x + 2, z: BO.z });
    w.xe.remove(g.xe); if (!this.noi && !this.chung) LUT.up = 0;
    w.warp(BO.x + 2, BO.z + 1.4, Math.PI);
    if (bo) return w.d.ui.toast('Nghỉ một chuyến. Chú Tư còn chờ bạn đó.', 3);
    const old = w.state.rong.games['cuu-lut'] ?? 0, before = w.state.coins;
    if (score) w.send({ type: 'tro-choi', id: 'cuu-lut', score });
    w.reward(het ? `Cứu đủ cả xóm! ${score} điểm` : `Giúp được ${g.cuu} nhà, ${score} điểm`, w.state.coins - before, score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`); w.d.sound.win();
  }

  update(dt: number, time: number) {
    const w = this.w, g = this.g, { player, ui, sound } = w.d, p = player.pos, want = g || this.noi || this.chung ? LUT_CAO : 0;
    if (LUT.up !== want) LUT.up = want > LUT.up ? Math.min(want, LUT.up + dt * 0.28) : Math.max(want, LUT.up - dt * 0.6);
    const far = Math.hypot(p.x - LUT.x, p.z - LUT.z); this.group.visible = far < 420; if (!this.group.visible && !g) return;
    const muc = matNuoc(B.x, B.z), y = muc + Math.sin(time * 0.9) * 0.05;
    this.be.position.y = y; this.be.rotation.set(Math.sin(time * 0.7) * 0.008, 0, Math.sin(time * 0.6 + 1) * 0.008); for (const c of this.can) c.top = y + 1.4;
    this.song.visible = LUT.up > 0.02; this.song.scale.y = Math.max(0.001, LUT.up / LUT_CAO); const m = this.song.material as T.MeshPhongMaterial; m.map!.offset.set(time * 0.012, time * 0.02); m.bumpMap!.offset.copy(m.map!.offset);
    // Nước lên thì chú Tư đứng trên bè, thuyền đậu cũng nổi theo.
    const cao = LUT.up > 1.2; this.chu.position.set(cao ? B.x + 3.6 : BO.x, cao ? y + 0.56 : w.d.world.height(BO.x, BO.z), cao ? B.z + 3 : BO.z); this.chu.rotation.y = Math.atan2(p.x - this.chu.position.x, p.z - this.chu.position.z); this.chu.pose(0, 0); if (far < 160 && (g || Math.hypot(p.x - BO.x, p.z - BO.z) < 16)) this.chu.wave(time);
    if (LUT.up > 0) for (const x of w.xe.parked) if (x.spec.way === 'nuoc' && x !== w.driving && dang(x.body.x, x.body.z)) { x.body.y = matNuoc(x.body.x, x.body.z); x.root.position.y = x.body.y; }
    if (!LUT.up && w.driving?.spec.way === 'nuoc' && bigHeight(w.driving.body.x, w.driving.body.z) > SEA) { const x = w.driving; w.leave(); w.xe.recall(x); ui.toast('Nước rút, xuồng mắc cạn. Người ta kéo xuồng về bến rồi.', 3); }
    // Gỗ trôi theo dòng.
    this.go.forEach((q, i) => {
      q.visible = LUT.up > 2.5; if (!q.visible) return;
      const a = q.userData.a as number, r = 30 + (i % 5) * 19, s = a + time * (0.9 + (i % 3) * 0.35) / r * 2, x = LUT.x + Math.sin(s) * r, z = LUT.z + Math.cos(s) * r;
      q.position.set(x, matNuoc(x, z) - 0.05 + Math.sin(time * 1.3 + i) * 0.06, z); q.rotation.set(0, s + Math.sin(time * 0.2 + i), Math.sin(time + i) * 0.05);
    });
    for (const n of this.nem) { n.t = Math.min(1, n.t + dt * 1.6); n.m.position.lerpVectors(n.from, n.to, n.t); n.m.position.y += Math.sin(n.t * Math.PI) * 3; n.m.rotation.y = n.t * 6; }
    if (!g || g.ket) return;
    g.t += dt; g.cham -= dt;
    if (w.driving !== g.xe) { if (g.quit < 0) { g.quit = g.t; ui.toast('Quay lại xuồng mau! Xa xuồng 15 giây là coi như nghỉ.', 3); } else if (g.t - g.quit > 15) return this.end(true); } else g.quit = -9;
    if (g.t >= CUU_GIAY || (g.cho.every((c) => c.xong) && !g.tren.length)) { g.ket = true; w.fade('Nước rút rồi...', () => this.end()); return; }
    const b = g.xe.body, v = Math.abs(b.v);
    for (const c of g.cho) {
      if (c.xong) { if (c.p.parent === g.xe.root) c.person?.sit(time, 0.55); else if (c.loai === 'mi') c.person?.dance(time * 3, 0.6); continue; }
      const d = Math.hypot(c.x - b.x, c.z - b.z); c.mark.visible = d > 7;
      if (c.person) { c.p.rotation.y = Math.atan2(b.x - c.x, b.z - c.z); c.person.pose(0, 0); c.person.wave(time * 1.4 + c.x); } else { c.p.rotation.y = time + c.x; c.p.position.y = c.y + Math.abs(Math.sin(time * 5 + c.x)) * 0.12; }
      if (d < 34 && (c.say -= dt) < 0) { c.say = 7 + Math.random() * 8; w.shout(pick(c.loai === 'mi' ? LOI_LUT.xin : c.loai === 'thu' ? LOI_LUT.keu : LOI_LUT.goi)); }
      if (c.loai !== 'mi' && d < 6.2) { if (g.tren.length >= CUU_TAU) { if (g.cham <= 0) { g.cham = 3; ui.toast('Xuồng đầy rồi, đưa về bè đã!', 2); } } else if (v < 5) this.don(g, c); else if (g.cham <= 0) { g.cham = 2.5; ui.toast('Chậm lại để bà con bước xuống xuồng!', 1.8); } }
    }
    if (g.tren.length && Math.hypot(b.x - B.x, b.z - B.z) < 11 && v < 5) this.tra(g);
    for (const q of this.go) if (Math.hypot(q.position.x - b.x, q.position.z - b.z) < 2.6 && g.cham <= 0 && v > 3) { g.cham = 1.6; b.v *= -0.25; g.score = Math.max(0, g.score - 2); sound.crash(8); w.shout(g.tren.length ? 'Á! Coi chừng khúc gỗ!' : 'Rầm! Trúng khúc gỗ rồi.'); }
  }
}

/** Mặt nước lũ màu phù sa: lưới 6 mét, dâng bằng cách kéo giãn chiều cao. */
function song() {
  const n = 64, r = LUT.ngoai, g = new T.PlaneGeometry(r * 2, r * 2, n, n).rotateX(-Math.PI / 2), p = g.getAttribute('position') as T.BufferAttribute, c = new Float32Array(p.count * 4), dam = new T.Color('#8a7448'), nong = new T.Color('#b59a63'), t = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + LUT.x, z = p.getZ(i) + LUT.z, k = phanLut(x, z), sau = SEA + LUT_CAO * k - bigHeight(x, z); p.setY(i, LUT_CAO * k);
    t.copy(nong).lerp(dam, Math.min(1, Math.max(0, sau / 4))); c.set([t.r, t.g, t.b, k < 0.02 ? 0 : Math.min(0.93, 0.35 + Math.max(0, sau) * 0.6) * Math.min(1, k * 6)], i * 4);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 4)); g.computeVertexNormals();
  const e = document.createElement('canvas'); e.width = e.height = 256; const q = e.getContext('2d')!; q.fillStyle = '#c8c8c8'; q.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 170; i++) { const x = Math.random() * 256, y = Math.random() * 256, l = 14 + Math.random() * 40; q.strokeStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(120,120,120,.3)'; q.lineWidth = 1 + Math.random() * 2.5; for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { q.beginPath(); q.moveTo(x + ox, y + oy); q.quadraticCurveTo(x + ox + l / 2, y + oy + 7, x + ox + l, y + oy); q.stroke(); } }
  const map = new T.CanvasTexture(e); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(34, 34); const bump = map.clone();
  const m = new T.Mesh(g, new T.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, map, bumpMap: bump, bumpScale: 1.4, shininess: 70, specular: '#8a8f96' }));
  m.position.set(LUT.x, SEA, LUT.z); m.renderOrder = 2; m.receiveShadow = true; m.visible = false; return m;
}
