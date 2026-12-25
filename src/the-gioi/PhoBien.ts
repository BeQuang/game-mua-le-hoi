import * as T from 'three';
import { BOWLING, CAU_TAU, KHACH_SAN, QUAN_GAME, TU_GAME, tuNha } from '../data/pho-bien';
import { TRO_CHOI } from '../data/rong';
import { bigHeight } from '../shared/dia-hinh';
import { buocLan, LAN, nem, soDiem, tongDiem, xepKy, xongLan, type Ky, type Lan } from '../shared/bowling';
import { bong as bongRoi, choiGame, KHOI, moiGame, type Game } from '../shared/may-game';
import type { Thing } from '../village/Village';
import { cupDien, soloMesh, soMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const TAY = -Math.PI / 2, LX = [-4, 0, 4], VACH = 6, MAT = 0.22, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), MOT = new T.Vector3(1.25, 1.25, 1.25);
/** Bảng chữ đèn ống. */
export function bangDen(chu: string, mau: string, w: number, h: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.height = 128; c.width = Math.round((128 * w) / h); x.font = '900 84px "Be Vietnam Pro", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1, (c.width - 40) / x.measureText(chu).width);
  x.translate(c.width / 2, 70); x.scale(k, k); x.lineJoin = 'round'; x.shadowColor = mau; x.shadowBlur = 26; x.strokeStyle = mau; x.lineWidth = 12; x.strokeText(chu, 0, 0); x.shadowBlur = 8; x.fillStyle = '#fff8f0'; x.fillText(chu, 0, 0);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })), sau = new T.Mesh(m.geometry, m.material); sau.rotation.y = Math.PI; m.add(sau); return m;
}
type Pha = 'dung' | 'luc' | 'xoay' | 'lan' | 'xem' | 'xong';
const TEN_MAY = Object.fromEntries(TU_GAME.map((t) => [t.id, t.ten]));
const HUONG: Record<Game['loai'], string> = { 'xep-gach': 'A D dời · W xoay · S rơi nhanh · Space thả', 'ran-san-moi': 'W A S D để rẽ, đi xuyên tường được', 'pha-gach': 'A D đưa vợt · Space phát bóng' };

/** Phố Biển Đèn Màu: bảng đèn khách sạn, nhà bowling ba làn và quán game thùng. */
export class PhoBien implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Bowling Ba Làn', note: 'Năm lượt ném, chỉnh hướng, lực và độ xoáy, đổ hết mười ky là strike', x: -849.5, z: BOWLING.z, game: 'bowling' },
    ...TU_GAME.map((t) => { const [x, z] = tuNha(QUAN_GAME, t.x, t.z + 1.5); return { name: `Game thùng ${t.ten}`, note: 'Quán Game Thùng ở Phố Biển Đèn Màu', x, z, game: t.id }; }),
  ];
  // Bowling.
  pha: Pha | null = null; cu: number[] = []; ky: Ky[] = xepKy(); lan: Lan | null = null; x = 0; goc = 0; luc = 0; xoay = 0;
  private t = 0; private nha = new T.Group(); private bong = soloMesh('bong-bowling', '#38c6d8'); private kys = soMesh('ky-bowling', 30, () => '#ffffff'); private ngam: T.Mesh; private bang = document.createElement('div'); private thanh = document.createElement('div'); private may = new T.Vector3(); private nhin = new T.Vector3(); private keu = 0;
  /** Ném chung với bạn bè: số cuộc và làn của mình. */
  chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; nem: number[] }[] = () => []; private lanSo = 1; private banKey = '';
  private sao = new T.Group(); private quang!: T.Sprite; private bangs: T.Object3D[] = [];
  /** Cả phố đang tắt đèn (chương 59 và 60, hoặc đúng tám giờ tối mỗi ngày). */
  tatDen = false;
  // Game thùng.
  game: Game | null = null; private hop = document.createElement('div'); private ve2: CanvasRenderingContext2D; private het = 0; private gui = false; private dau = 0;
  constructor(private w: TheGioi) {
    const y = bigHeight(BOWLING.x, BOWLING.z); this.nha.position.set(BOWLING.x, y, BOWLING.z); this.nha.rotation.y = TAY; this.group.add(this.nha);
    this.bong.visible = false; this.bong.scale.setScalar(1); this.kys.frustumCulled = false; this.ngam = new T.Mesh(new T.PlaneGeometry(0.07, 4.4).rotateX(-Math.PI / 2).translate(0, 0, -2.6), new T.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.75, depthWrite: false })); this.ngam.visible = false; this.nha.add(this.bong, this.kys, this.ngam); this.veKy();
    const treo = (m: T.Mesh, n: { x: number; z: number }, x: number, yy: number, z: number) => { const [a, b] = tuNha(n, x, z); m.position.set(a, bigHeight(n.x, n.z) + yy, b); m.rotation.y = TAY; this.bangs.push(m); this.group.add(m); };
    treo(bangDen('BOWLING BA LÀN', '#ff5fa8', 10.6, 1.4), BOWLING, 0, 5.92, 13.4); treo(bangDen('GAME THÙNG', '#8f6bff', 9.6, 1.5), QUAN_GAME, 0, 5.82, 5.4);
    for (const [m, z, h, , ten, mau] of KHACH_SAN) treo(bangDen(ten, mau, 7.2, 1.5), { x: -839.6, z }, m === 'ks-bien-a' ? 4.8 : m === 'ks-bien-b' ? 5.2 : 0, h + 1.05 + (m === 'ks-bien-c' ? 3.1 : 0), 6.1);
    // Bảng tên phố trên đầu cầu tàu, đọc được từ cả hai phía.
    const g = new T.Group(), cot = new T.MeshLambertMaterial({ color: '#fbf4e8' }); g.position.set(CAU_TAU.x + 2, CAU_TAU.y, CAU_TAU.z); g.rotation.y = -TAY; for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 6.4, 8), cot); c.position.set(s * 6.2, 3.1, 0); c.castShadow = true; g.add(c); } for (const [yy, d] of [[4.6, 0.12], [6.2, 0.12]]) { const c = new T.Mesh(new T.BoxGeometry(12.6, d, 0.14), cot); c.position.y = yy; g.add(c); }
    for (const s of [0, 1]) { const b = bangDen('PHỐ BIỂN ĐÈN MÀU', s ? '#38d6e8' : '#ff5fa8', 11.6, 1.5); (b.material as T.MeshBasicMaterial).side = T.FrontSide; b.position.set(0, 5.4, s ? -0.05 : 0.05); b.rotation.y = s * Math.PI; this.bangs.push(b); g.add(b); } this.group.add(g);
    // Ngôi sao cuối cầu tàu của Cụ Ánh: năm cánh năm màu, hiện ra khi cốt truyện phần mười đã bật lên.
    this.sao.position.set(CAU_TAU.x - CAU_TAU.doan * 10 + 1.2, CAU_TAU.y, CAU_TAU.z); this.sao.rotation.y = Math.PI / 2; { const c = new T.Mesh(new T.CylinderGeometry(0.13, 0.2, 5.4, 8), cot); c.position.y = 2.7; c.castShadow = true; this.sao.add(c); }
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5, o = (r: number, g: number) => new T.Vector3(Math.sin(g) * r, 7.4 + Math.cos(g) * r, 0), d = Math.PI / 5, q = new T.CatmullRomCurve3([o(0.95, a - d), o(2.4, a), o(0.95, a + d)], false, 'catmullrom', 0.02), m = new T.MeshBasicMaterial({ color: ['#ff7fae', '#ffd23f', '#38d6e8', '#b48bff', '#ff9a5a'][i] }); this.sao.add(new T.Mesh(new T.TubeGeometry(q, 24, 0.09, 7), m)); }
    { const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 128; const l = x.createRadialGradient(64, 64, 4, 64, 64, 64); l.addColorStop(0, '#fff2c8cc'); l.addColorStop(0.35, '#ffc98a55'); l.addColorStop(1, '#ffc98a00'); x.fillStyle = l; x.fillRect(0, 0, 128, 128); this.quang = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); this.quang.scale.setScalar(13); this.quang.position.y = 7.4; this.sao.add(this.quang); } this.group.add(this.sao);
    this.bang.className = 'bangqua'; this.thanh.className = 'lucgon'; this.thanh.innerHTML = '<i></i><b></b>'; this.hop.className = 'maygame'; this.hop.innerHTML = '<h3></h3><canvas width="360" height="480"></canvas><p></p>'; this.bang.hidden = this.thanh.hidden = this.hop.hidden = true; document.body.append(this.bang, this.thanh, this.hop); this.ve2 = this.hop.querySelector('canvas')!.getContext('2d')!;
  }
  get busy() { return !!this.pha || !!this.game; }
  things(): Thing[] {
    const w = this.w, p = w.d.player.pos, o: Thing[] = []; if (this.busy || w.driving || Math.hypot(p.x + 815, p.z - 50) > 110) return o;
    const [x, z] = tuNha(BOWLING, 0, 9); if (Math.hypot(p.x - x, p.z - z) < 7) o.push({ x, z, reach: 6.5, weight: 2, label: 'Chơi bowling', act: () => this.vao() });
    for (const t of TU_GAME) { const [a, b] = tuNha(QUAN_GAME, t.x, t.z + 1.2); if (Math.hypot(p.x - a, p.z - b) < 2.4) o.push({ x: a, z: b, reach: 2.3, weight: 2, label: `Chơi ${t.ten} (kỷ lục ${w.state.rong.games[t.id] ?? 0})`, act: () => this.bat(t.id) }); }
    return o;
  }
  hud() {
    if (this.game) return null; const s = soDiem(this.cu); switch (this.pha) {
      case 'dung': return `Lượt ${s.luot + 1}/${LAN.luot} · A D dời, chuột ngắm, E lấy đà, X nghỉ`; case 'luc': return 'E để chốt lực'; case 'xoay': return 'E để ném! Kim giữa là đi thẳng, lệch bên nào bóng xoáy bên đó'; case 'xong': return 'Bấm E để rời làn'; case null: return null; default: return 'Bóng đang lăn...';
    }
  }
  hook() { if (this.game) { if (this.game.thua && this.het > 0.6) this.bat(this.game.loai); return true; } if (!this.pha) return false; if (this.t < 0.15) return true; if (this.pha === 'dung') this.sang('luc'); else if (this.pha === 'luc') this.sang('xoay'); else if (this.pha === 'xoay') this.nemBong(); else if (this.pha === 'xong') this.ketThuc(); return true; }

  // ===== BOWLING =====
  private sang(p: Pha) { this.pha = p; this.t = 0; this.w.d.sound.tickTock(); }
  vaoChung(n: number, lan: number, qua: number) { void qua; this.lanSo = lan; this.vao(); if (this.pha) { this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); } else this.lanSo = 1; }
  /** Gói gửi cho bạn bè: ky đang đứng ở làn mình (mười bit) và các cú đã ném. */
  goi(): unknown[] | null { const c = this.chung; if (!c || !this.pha) return null; const chuan = xepKy(); let a = 0; for (const k of this.ky) if (!k.nga) { let i = 0, d = 9; chuan.forEach((q, j) => { const e = Math.hypot(q.x - k.x, q.z - k.z); if (e < d) { d = e; i = j; } }); a |= 1 << i; } return ['bw', c.n, c.lan, a, 0, 0, this.cu]; }
  private get ban() { return this.chung ? this.banBe(this.chung.n) : []; }
  vao() {
    const { player, view, input, sound } = this.w.d; if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.w.vui.sung.toggle(false); const [x, z] = tuNha(BOWLING, LX[this.lanSo], 7.4); this.w.warp(x, z, Math.PI / 2); player.busy = true; input.free = false;
    this.cu = []; this.ky = xepKy(); this.lan = null; this.x = this.goc = 0; this.may.copy(this.nha.localToWorld(V.set(LX[this.lanSo], 2.2, 9.6))); this.nhin.copy(this.nha.localToWorld(V.set(LX[this.lanSo], 0.6, -4))); view.film = (c) => this.quay(c); this.bang.hidden = false; this.sang('dung'); this.ghi(); this.veKy(); sound.good();
  }
  private nemBong() { this.lan = nem(this.ky, this.x, this.goc, this.luc, this.xoay); this.pha = 'lan'; this.t = 0; this.w.d.sound.kick(); }
  private ghi() {
    const s = soDiem(this.cu), o = (n: number[], i: number) => (n[i] === undefined ? '' : n[i] === 10 && (i === 0 || n[i - 1] === 10 || (i === 2 && n[0] + n[1] === 10)) ? 'X' : i > 0 && n[i - 1] !== 10 && n[i - 1] + n[i] === 10 ? '/' : n[i] === 0 ? '–' : String(n[i]));
    this.bang.textContent = ['Bowling Ba Làn', ...Array.from({ length: LAN.luot }, (_, f) => { const q = s.o[f]; return `${f === s.luot && !s.xong ? '› ' : ''}Lượt ${f + 1}: ${q ? `${q.cu.map((_, i) => o(q.cu, i)).join(' ')}${q.tong !== null ? `  =  ${q.tong}` : ''}` : f === s.luot && this.cu.length ? '' : ''}`; }), `Tổng: ${tongDiem(this.cu)}`, ...this.ban.map((b) => { const q = soDiem(b.nem); return `${b.ten.slice(0, 14)}: ${tongDiem(b.nem)}${q.xong ? ' (xong)' : ` (lượt ${q.luot + 1})`}`; })].join('\n');
  }
  private tinhCu() {
    const nga = this.ky.filter((k) => k.nga).length, truoc = soDiem(this.cu), { ui, sound } = this.w.d; this.cu.push(nga); const doi = this.cu.at(-1)!, s = soDiem(this.cu); this.ghi();
    if (truoc.con === 10 && doi === 10) { ui.toast('STRIKE! Đổ sạch mười ky!', 2.4); sound.win(); this.w.celebrate(); } else if (doi === truoc.con) { ui.toast('SPARE! Vét sạch ky còn lại!', 2.4); sound.good(); } else if (!doi) { ui.toast(this.lan!.bong.mang ? 'Rơi máng mất rồi. Chỉnh hướng lại nhé.' : 'Trượt hết ky. Lần sau nhắm vào mũi tên.', 2.2); sound.bad(); } else ui.toast(`Đổ ${doi} ky`, 1.6);
    if (s.xong) { this.pha = 'xong'; this.t = 0; return; } this.ky = s.con === 10 ? xepKy() : this.ky.filter((k) => !k.nga); this.lan = null; this.goc = 0; this.sang('dung'); this.veKy();
  }
  private ketThuc() { const w = this.w, score = tongDiem(this.cu), cu = w.state.rong.games.bowling ?? 0, xu = w.state.coins, ban = this.ban; this.ra(); if (score) w.send({ type: 'tro-choi', id: 'bowling', score }); const hon = ban.filter((b) => tongDiem(b.nem) > score).length; if (ban.length ? !hon : score >= 60) { w.celebrate(); w.d.sound.win(); } w.reward(ban.length ? `Bowling: ${score} điểm, đang hạng ${hon + 1}/${ban.length + 1}` : `Bowling: ${score} điểm`, w.state.coins - xu, score > cu ? 'Kỷ lục mới!' : `Kỷ lục ${cu}`); }
  ra() { if (!this.pha) return; const { player, view } = this.w.d; this.pha = null; this.lan = null; this.chung = null; this.lanSo = 1; view.film = null; player.busy = false; player.root.visible = true; this.bang.hidden = this.thanh.hidden = true; this.bong.visible = this.ngam.visible = false; this.ky = xepKy(); this.veKy(); const [x, z] = tuNha(BOWLING, 0, 10.4); this.w.warp(x, z, TAY); }
  private veKy() {
    const dat = (n: number, x: number, z: number, k?: Ky) => { let y = MAT; if (k?.nga) { const u = Math.min(1, k.t / 0.32), g = u * u * 1.5; Q.setFromEuler(E.set(Math.cos(k.huong) * -g, 0, Math.sin(k.huong) * -g)); y += Math.sin(g) * 0.06 + Math.sin(Math.min(1, k.t / 0.5) * Math.PI) * 0.16; } else Q.identity(); this.kys.setMatrixAt(n, M.compose(V.set(x, y, z), Q, k?.nga && k.t > 1.2 ? E0 : MOT)); };
    const chuan = xepKy(), ban = this.ban; for (let l = 0; l < 3; l++) for (let i = 0; i < 10; i++) { const b = ban.find((q) => q.lan === l); if (l === this.lanSo) { const k = this.ky[i]; if (k) dat(l * 10 + i, LX[l] + k.x, VACH - k.z, k); else this.kys.setMatrixAt(l * 10 + i, M.makeScale(0, 0, 0)); } else if (b && !(b.a & (1 << i))) this.kys.setMatrixAt(l * 10 + i, M.makeScale(0, 0, 0)); else dat(l * 10 + i, LX[l] + chuan[i].x, VACH - chuan[i].z); } this.kys.instanceMatrix.needsUpdate = true;
  }
  private quay(c: T.PerspectiveCamera) {
    const b = this.lan?.bong, xa = b ? Math.min(b.z, 12.6) : 0, lan = this.pha === 'lan' || this.pha === 'xem' || this.pha === 'xong'; this.nha.localToWorld(V.set(LX[this.lanSo] + (lan ? 0.5 : this.x * 0.5 + 0.75), lan ? 1.35 : 1.95, lan ? VACH + 2.2 - xa : 9.7)); this.may.lerp(V, 0.12); this.nha.localToWorld(V.set(LX[this.lanSo], 0.35, lan ? VACH - Math.max(xa + 3, 8) : -3)); this.nhin.lerp(V, 0.14); c.position.copy(this.may); c.lookAt(this.nhin); if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); }
  }
  private chayBowling(dt: number, time: number) {
    const { player, input, sound, ui } = this.w.d; this.t += dt; if (input.hit('KeyX')) { ui.toast('Trả giày bowling. Hẹn ván sau!'); return this.ra(); } if (input.hit('Space') || (input.clicked && (this.pha === 'luc' || this.pha === 'xoay'))) this.hook(); if (!this.pha) return;
    if (this.chung) { const k = JSON.stringify(this.ban); if (k !== this.banKey) { this.banKey = k; this.ghi(); this.veKy(); } }
    const lech = +input.down('KeyD', 'ArrowRight') - +input.down('KeyA', 'ArrowLeft'), i = this.thanh.children[0] as HTMLElement, k = this.thanh.children[1] as HTMLElement;
    if (this.pha === 'dung') { this.x = Math.max(-0.42, Math.min(0.42, this.x + lech * dt * 0.42)); this.goc = Math.max(-0.075, Math.min(0.075, this.goc + input.dragX * 0.00018)); }
    if (this.pha === 'luc') { const u = (this.t / 0.95) % 2; this.luc = u < 1 ? u : 2 - u; } if (this.pha === 'xoay') this.xoay = Math.sin(this.t * 3.4);
    this.thanh.hidden = this.pha !== 'luc' && this.pha !== 'xoay'; i.style.width = this.pha === 'luc' ? `${this.luc * 100}%` : '0'; k.style.left = `${this.pha === 'xoay' ? 50 + this.xoay * 48 : this.luc * 100}%`;
    if (this.pha === 'lan') { const l = this.lan!, v = buocLan(l, Math.min(dt, 0.05)); if (v > 1.2 && time > this.keu) { sound.tickTock(); if (v > 4) sound.kick(); this.keu = time + 0.07; } this.veKy(); if (xongLan(l)) { this.pha = 'xem'; this.t = 0; } }
    else if (this.pha === 'xem' && this.t > 0.7) this.tinhCu();
    const b = this.lan?.bong, dung = this.pha === 'dung' || this.pha === 'luc' || this.pha === 'xoay'; this.bong.visible = dung || (!!b && b.z < LAN.het - 0.1); if (b) { this.bong.position.set(LX[this.lanSo] + b.x, b.mang ? MAT - 0.02 : MAT + LAN.r, VACH - b.z); this.bong.rotation.set(-b.lan, 0, 0); } else this.bong.position.set(LX[this.lanSo] + this.x, MAT + LAN.r + (this.pha === 'dung' ? 0 : Math.abs(Math.sin(this.t * 2)) * 0.1), VACH);
    this.ngam.visible = dung; this.ngam.position.set(LX[this.lanSo] + this.x, MAT + 0.012, VACH); this.ngam.rotation.y = -this.goc;
    const [px, pz] = tuNha(BOWLING, LX[this.lanSo] + this.x - 0.42, VACH + 0.75), da = this.pha === 'lan' && this.t < 0.6; player.hold(px, this.nha.position.y + 0.21, pz, Math.PI / 2, false, (q) => { if (da) q.wave(time * 2); else q.pose(0, 0); });
  }

  // ===== GAME THÙNG =====
  bat(id: Game['loai']) {
    const w = this.w, { player, input, sound } = w.d; if (!this.game && w.busyNow) return w.d.ui.toast('Làm xong việc đang dở đã nhé.'); w.vui.sung.toggle(false); const t = TU_GAME.find((q) => q.id === id)!, [x, z] = tuNha(QUAN_GAME, t.x, t.z + 0.95); if (!this.game) w.warp(x, z, Math.PI / 2); player.busy = true; input.free = false; this.game = moiGame(id, Math.random); this.het = 0; this.gui = false; this.dau = 0.5; this.hop.hidden = false; document.body.classList.add('choigame'); this.hop.querySelector('h3')!.textContent = TEN_MAY[id]; sound.coin(); this.chu();
  }
  private chu() { const g = this.game!, cu = this.w.state.rong.games[g.loai] ?? 0; this.hop.querySelector('p')!.textContent = g.thua ? `Hết lượt: ${g.diem} điểm${this.gui && g.diem >= cu && g.diem ? ' · kỷ lục!' : ` · kỷ lục ${cu}`} · E chơi lại, X nghỉ` : `${g.diem} điểm · ${HUONG[g.loai]} · X nghỉ`; }
  tat() { if (!this.game) return; this.nop(); this.game = null; this.hop.hidden = true; document.body.classList.remove('choigame'); this.w.d.player.busy = false; }
  private nop() { const g = this.game!, w = this.w; if (this.gui || !g.diem) return; this.gui = true; const xu = w.state.coins, cu = w.state.rong.games[g.loai] ?? 0; w.send({ type: 'tro-choi', id: g.loai, score: g.diem }); w.d.ui.toast(`${TRO_CHOI[g.loai].name}: ${g.diem} điểm, +${w.state.coins - xu} xu${g.diem > cu ? ' · Kỷ lục mới!' : ''}`, 3.4); if (g.diem > cu) w.d.sound.win(); }
  private chayGame(dt: number) {
    const g = this.game!, { input, sound } = this.w.d, bam = (...k: string[]) => k.filter((q) => input.hit(q)).length > 0; if (bam('KeyX', 'Escape')) return this.tat(); if (this.dau > 0) { this.dau -= dt; this.veGame(); return; } const ran = g.loai === 'ran-san-moi', b = (...k: string[]) => (ran ? bam(...k) : input.down(...k));
    const truoc = g.thua, keu = choiGame(g, { trai: b('KeyA', 'ArrowLeft'), phai: b('KeyD', 'ArrowRight'), len: b('KeyW', 'ArrowUp'), xuong: b('KeyS', 'ArrowDown'), xoay: g.loai === 'pha-gach' ? bam('KeyW', 'ArrowUp') : !ran && bam('KeyW', 'ArrowUp'), tha: !ran && input.hit('Space') }, Math.min(dt, 0.05), Math.random);
    if (keu === 'an') sound.coin(); else if (keu === 'no') sound.good(); else if (keu === 'cham') sound.tickTock(); else if (keu === 'thua') sound.bad(); if (g.thua) { this.het += dt; if (!truoc) this.nop(); } this.chu(); this.veGame();
  }
  private veGame() {
    const x = this.ve2, g = this.game!, W = 360, H = 480, MAU = ['#ff5f7a', '#ffb347', '#ffe45c', '#5fe08a', '#4fd0ff', '#a98bff', '#ff8fe0']; x.fillStyle = '#0d0a1c'; x.fillRect(0, 0, W, H); const o = (a: number, b: number, s: number, c: string) => { x.fillStyle = c; x.fillRect(a + 1, b + 1, s - 2, s - 2); x.fillStyle = '#ffffff44'; x.fillRect(a + 1, b + 1, s - 2, 3); };
    if (g.loai === 'ran-san-moi') { const s = 20; x.fillStyle = '#17132e'; for (let i = 0; i < g.w; i++) for (let j = 0; j < g.h; j++) if ((i + j) % 2) x.fillRect(i * s, 40 + j * s, s, s); g.than.forEach(([a, b], i) => o(a * s, 40 + b * s, s, i ? (i % 2 ? '#3fcf6a' : '#5fe08a') : '#c8ff6a')); const [hx, hy] = g.than[0]; x.fillStyle = '#10201a'; for (const e of [5, 12]) x.fillRect(hx * s + (g.di[1] ? e : 11 * (g.di[0] > 0 ? 1 : 0.3)), 40 + hy * s + (g.di[1] ? 11 * (g.di[1] > 0 ? 1 : 0.3) : e), 4, 4); x.fillStyle = '#ff5f7a'; x.beginPath(); x.arc(g.moi[0] * s + 10, 50 + g.moi[1] * s, 8, 0, 7); x.fill(); if (g.vang && (g.vang.t > 2 || Math.floor(g.vang.t * 6) % 2)) { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(g.vang.x * s + 10, 50 + g.vang.y * s, 10, 0, 7); x.fill(); } }
    else if (g.loai === 'xep-gach') { const s = 24, X = 14, Y = 38; x.fillStyle = '#17132e'; x.fillRect(X, Y, s * 10, s * 18); x.strokeStyle = '#241d45'; x.lineWidth = 1; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(X + i * s + 0.5, Y); x.lineTo(X + i * s + 0.5, Y + s * 18); x.stroke(); } g.o.forEach((v, i) => { if (v) o(X + (i % 10) * s, Y + Math.floor(i / 10) * s, s, MAU[v - 1]); }); if (!g.thua) { const y = bongRoi(g); x.strokeStyle = MAU[g.k]; x.lineWidth = 2; for (const [a, b] of g.o4) if (y + b >= 0) x.strokeRect(X + (g.x + a) * s + 3, Y + (y + b) * s + 3, s - 6, s - 6); for (const [a, b] of g.o4) if (g.y + b >= 0) o(X + (g.x + a) * s, Y + (g.y + b) * s, s, MAU[g.k]); } if (g.chop > 0) { x.fillStyle = `rgba(255,255,255,${g.chop * 3})`; for (const y of g.no) x.fillRect(X, Y + y * s, s * 10, s); } x.fillStyle = '#cfc4ff'; x.font = '700 15px system-ui'; x.fillText('Kế tiếp', 274, 62); for (const [a, b] of KHOI[g.sau]) o(292 + a * 18, 96 + b * 18, 18, MAU[g.sau]); x.fillText(`Hàng ${g.hang}`, 274, 170); x.fillText(`Cấp ${Math.floor(g.hang / 6) + 1}`, 274, 194); }
    else { const k = 2; for (const q of g.gach) { x.fillStyle = MAU[q.mau]; x.fillRect((q.x - 9.4) * k, (q.y - 5) * k, 18.8 * k, 10 * k); x.fillStyle = q.mang > 1 ? '#ffffffaa' : '#ffffff44'; x.fillRect((q.x - 9.4) * k, (q.y - 5) * k, 18.8 * k, q.mang > 1 ? 7 : 3); } x.fillStyle = '#4fd0ff'; x.fillRect((g.vot - g.rong / 2) * k, 228 * k, g.rong * k, 10); x.fillStyle = '#ffffff'; for (const b of g.bong) { x.beginPath(); x.arc(b.x * k, b.y * k, 6, 0, 7); x.fill(); } x.font = '800 14px system-ui'; x.textAlign = 'center'; for (const q of g.qua) { x.fillStyle = q.k === 'dai' ? '#5fe08a' : '#ffd23f'; x.fillRect(q.x * k - 16, q.y * k - 9, 32, 18); x.fillStyle = '#1b1530'; x.fillText(q.k === 'dai' ? 'DÀI' : 'x3', q.x * k, q.y * k + 5); } x.textAlign = 'left'; for (let i = 0; i < g.mang; i++) { x.fillStyle = '#ff5f7a'; x.beginPath(); x.arc(W - 18 - i * 20, 18, 7, 0, 7); x.fill(); } }
    x.fillStyle = '#ffe45c'; x.font = '800 20px system-ui'; x.fillText(String(g.diem).padStart(5, '0'), 14, 26); if (this.dau > 0 || g.thua) { x.fillStyle = '#0d0a1ccc'; x.fillRect(0, 200, W, 76); x.fillStyle = g.thua ? '#ff5f7a' : '#5fe08a'; x.textAlign = 'center'; x.font = '900 32px system-ui'; x.fillText(g.thua ? 'HẾT LƯỢT' : 'SẴN SÀNG!', W / 2, 250); x.textAlign = 'left'; }
    x.fillStyle = '#00000030'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 1);
  }
  /** Bật tắt đèn theo cốt truyện; xong phần mười thì tám giờ tối cả phố tắt một phút cho ngôi sao sáng một mình. */
  private dem(time: number) {
    const [ch, b] = this.w.state.rong.story, m = ch * 10 + b, gio = this.w.state.village.clock; this.sao.visible = m >= 594; this.tatDen = m === 581 || (m >= 593 && m < 596) || (ch >= 60 && gio >= 20 && gio < 20.25); for (const q of this.bangs) q.visible = !this.tatDen; (this.quang.material as T.SpriteMaterial).opacity = (this.tatDen ? 1 : 0.55) * (0.9 + Math.sin(time * 1.7) * 0.1);
  }
  update(dt: number, time: number) { const p = this.w.d.player.pos; this.group.visible = Math.hypot(p.x + 810, p.z - 60) < 420; this.nha.visible = Math.hypot(p.x - BOWLING.x, p.z - BOWLING.z) < 90; if (this.group.visible) this.dem(time); else this.tatDen = false; cupDien.on = this.tatDen; if (this.game) this.chayGame(dt); else if (this.pha) this.chayBowling(dt, time); }
}
const E0 = new T.Vector3(0, 0, 0);
