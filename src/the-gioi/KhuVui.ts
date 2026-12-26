import * as T from 'three';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import { CapTreo } from './CapTreo';
import { CauCa } from './CauCa';
import { CauHang } from './CauHang';
import { ChoiChung } from './ChoiChung';
import { CongChieng } from './CongChieng';
import { DapNieu, KeoCo, NemCon } from './DanGian';
import { PhimTruong } from './PhimTruong';
import { TiemAo } from './TiemAo';
import { CoTuong } from './CoTuong';
import { CuuLut } from './CuuLut';
import { DuongSat } from './DuongSat';
import { Karaoke } from './Karaoke';
import { BongXe } from './BongXe';
import { NongTrai } from './NongTrai';
import { BaoTang } from './BaoTang';
import { DuongMay } from './DuongMay';
import { DiaBay } from './DiaBay';
import { HangSonRong } from './HangSonRong';
import { HoiCho } from './HoiCho';
import { BaiDat } from './BaiDat';
import { QuanBida } from './QuanBida';
import { TienLen } from './TienLen';
import { CuopCo } from './CuopCo';
import { TauLuon } from './TauLuon';
import { GheNgo } from './GheNgo';
import { HoiXuan } from './HoiXuan';
import { PhoBien } from './PhoBien';
import { QuaLang } from './QuaLang';
import { LaiLieu } from './LaiLieu';
import { TruotMay } from './TruotMay';
import { NhayDu } from './NhayDu';
import { TheThao } from './TheThao';
import { KhungLong } from './KhungLong';
import { DanhBa } from './DanhBa';
import { NhaMaOngKe } from './NhaMaOngKe';
import { RuocLoa } from './RuocLoa';
import { GonCanhCo } from './GonCanhCo';
import { TranhQua } from './TranhQua';
import { VitVang } from './VitVang';
import { KyXa } from './KyXa';
import { ThiTrang } from './ThiTrang';
import { TronTim } from './TronTim';
import { PhiVu } from './PhiVu';
import { NauPho } from './NauPho';
import { MatTrang } from './MatTrang';
import { PhoBanBe } from './PhoBanBe';
import { NhaRieng } from './NhaRieng';
import { NhayDam } from './NhayDam';
import { SungNuoc } from './SungNuoc';
import { SuKien } from './SuKien';
import { SanBong } from './SanBong';
import { LanBien } from './LanBien';
import { LuonMay } from './LuonMay';
import { ThuCung } from './ThuCung';
import { TrangRam } from './TrangRam';
import type { TheGioi } from './TheGioi';

/** Khung chung cho mọi trò chơi nhỏ ngoài đảo làng. */
export interface TroNho { places: Place[]; busy: boolean; things(): Thing[]; /** Phím E khi đang chơi. */ hook(): boolean; /** Nghỉ giữa chừng bằng phím X, điểm đang có vẫn tính. Trò nào tự lo phím X thì khỏi khai. */ nghi?(): void; hud(): string | null; update(dt: number, time: number, night: number): void; group?: T.Group }
export interface Place { name: string; note: string; x: number; z: number; game?: string }
const WHEEL = { x: -319, z: 310, up: 15, r: 13 }, CAROUSEL = { x: -303, z: 315 }, STALL = { x: -306, z: 298 }, V = new T.Vector3();

/** Khu vui chơi và trò chơi nhỏ ngoài đảo: vòng quay, đu quay, bắn ná. */
export class KhuVui {
  readonly group = new T.Group();
  /** Các trò ở nơi khác, tự ẩn hiện theo khoảng cách. */
  readonly outer = new T.Group();
  readonly places: Place[] = [
    { name: 'Vòng quay Sóng Xanh', note: 'Ngắm cả thế giới từ độ cao 28 mét', x: WHEEL.x + 6, z: WHEEL.z },
    { name: 'Đu quay ngựa phượng', note: 'Quay vòng vòng, nhạc rộn ràng', x: CAROUSEL.x + 6.5, z: CAROUSEL.z },
    { name: 'Bắn ná trúng thưởng', note: '40 giây, bắn trúng tâm được nhiều điểm', x: STALL.x, z: STALL.z + 4, game: 'ban-na' },
  ];
  private wheel = new T.Group();
  private cabins: T.Mesh[] = [];
  private horses = soloMesh('du-quay-san');
  private spin = 0;
  /** Đang ngồi trò gì: số buồng của vòng quay, hoặc góc trên đu quay. */
  ride: { kind: 'vong' | 'du'; k: number; time: number } | null = null;
  // Bắn ná.
  private targets: { mesh: T.Object3D; x: number; v: number; y: number; z: number; alive: number }[] = [];
  private shots: { mesh: T.Mesh; v: T.Vector3; left: number }[] = [];
  play: { left: number; score: number; streak: number; cool: number } | null = null;
  private stall = new T.Group();
  private keeper = new Person({ outfit: 'ba-ba', top: '#d92b3a', bottom: '#1e1b22', hat: 'non', hair: 'bui' });

  private more: TroNho[];
  readonly nha: NhaRieng;
  readonly su: SuKien;
  readonly chung: ChoiChung;
  readonly sung: SungNuoc;
  readonly luon: LuonMay;
  readonly lan: LanBien;
  readonly thu: ThuCung;
  readonly trang: MatTrang;
  readonly banBe: PhoBanBe;
  readonly ao: TiemAo;
  readonly phim: PhimTruong;
  readonly tau: DuongSat;
  readonly lut: CuuLut;
  readonly tron: TronTim;
  readonly ngua: KyXa;
  readonly bong: BongXe;
  readonly vit: VitVang;
  readonly qua: TranhQua;
  readonly may: DuongMay;
  readonly bida: QuanBida;
  readonly cho: HoiCho;
  readonly loa: RuocLoa;
  readonly dat: BaiDat;
  readonly bai: TienLen;
  readonly co: CuopCo;
  readonly luotTau: TauLuon;
  readonly ngo: GheNgo;
  readonly ma: NhaMaOngKe;
  readonly than: DanhBa;
  readonly den: PhoBien;
  readonly long: KhungLong; readonly the: TheThao; readonly dud: NhayDu; readonly tuyet: TruotMay; readonly lieu: LaiLieu; readonly quaLang: QuaLang;
  readonly xuan: HoiXuan;
  readonly tia: DiaBay;
  readonly hang: HangSonRong;
  readonly gon: GonCanhCo;
  readonly bao: BaoTang;
  readonly nong: NongTrai;
  readonly thi: ThiTrang;
  /** Đang chơi một trò nào đó, không kể đi nhờ xe. */
  get playing() { return !!this.play || !!this.ride || this.more.some((m) => m.busy); }
  constructor(private w: TheGioi) {
    this.nha = new NhaRieng(w); this.lut = new CuuLut(w); this.ngua = new KyXa(w); this.bong = new BongXe(w); this.vit = new VitVang(w); this.qua = new TranhQua(w); this.may = new DuongMay(w); this.bida = new QuanBida(w); this.cho = new HoiCho(w); this.loa = new RuocLoa(w); this.dat = new BaiDat(w); this.bai = new TienLen(w); this.co = new CuopCo(w); this.luotTau = new TauLuon(w); this.ngo = new GheNgo(w); this.ma = new NhaMaOngKe(w); this.than = new DanhBa(w); this.den = new PhoBien(w); this.long = new KhungLong(w); this.the = new TheThao(w); this.dud = new NhayDu(w); this.tuyet = new TruotMay(w); this.lieu = new LaiLieu(w); this.quaLang = new QuaLang(w); this.xuan = new HoiXuan(w); this.tia = new DiaBay(w); this.hang = new HangSonRong(w); this.gon = new GonCanhCo(w); this.bao = new BaoTang(w); this.nong = new NongTrai(w); this.thi = new ThiTrang(w); this.tron = new TronTim(w); this.su = new SuKien(w); this.chung = new ChoiChung(w); this.sung = new SungNuoc(w); this.luon = new LuonMay(w); this.lan = new LanBien(w); this.thu = new ThuCung(w); this.trang = new MatTrang(w); this.ao = new TiemAo(w); this.banBe = new PhoBanBe(w); this.phim = new PhimTruong(w); this.tau = new DuongSat(w);
    this.dat.banBe = () => this.chung.dats(); this.bai.mang = () => this.chung.bai(); this.co.banBe = () => this.chung.coBan(); this.ngo.banBe = () => this.chung.gheBan(); this.ma.banBe = () => this.chung.maBan(); this.lieu.banBe = (n) => this.chung.hoiBan('ll', n); this.tuyet.banBe = (n) => this.chung.hoiBan('tt', n); this.dud.banBe = (n) => this.chung.hoiBan('nd', n); this.the.banBe = (n) => this.chung.hoiBan(this.the.pk ? 'pk' : 'br', n); this.the.guiBong = (n, t) => this.chung.guiBong(n, t); this.long.banBe = (n) => this.chung.hoiBan('sf', n); this.den.banBe = (n) => this.chung.hoiBan('bw', n); this.xuan.banBe = (n) => this.chung.hoiBan('ck', n);
    this.more = [new SanBong(w), new NhayDam(w), new CapTreo(w), new CongChieng(w), new CauHang(w), new CauCa(w), new NemCon(w), new DapNieu(w), new KeoCo(w), new TrangRam(w), new CoTuong(w), new Karaoke(w), new NauPho(w), new PhiVu(w), this.nha, this.ngua, this.bong, this.vit, this.qua, this.may, this.gon, this.bida, this.cho, this.loa, this.dat, this.bai, this.co, this.luotTau, this.ngo, this.ma, this.tia, this.hang, this.bao, this.nong, this.thi, this.lut, this.tron, this.den, this.long, this.the, this.dud, this.tuyet, this.lieu, this.quaLang, this.xuan, this.su, this.than, this.chung, this.luon, this.lan, this.trang, this.banBe, this.ao, this.phim, this.tau, this.thu, this.sung];
    for (const m of this.more) { this.places.push(...m.places); if (m.group) this.outer.add(m.group); }
    const y = w.d.world.height(WHEEL.x, WHEEL.z), rim = soloMesh('vong-quay-banh');
    this.wheel.add(rim);
    this.wheel.position.set(WHEEL.x, y + WHEEL.up, WHEEL.z);
    this.wheel.rotation.y = Math.PI / 2;
    const colors = ['#e23b3b', '#ffb52e', '#4fae4a', '#2f7fd6', '#8a5fd0', '#ef7fa6'];
    for (let i = 0; i < 12; i++) { const c = soloMesh('vong-quay-buong', colors[i % 6]); this.cabins.push(c); this.group.add(c); }
    this.horses.position.set(CAROUSEL.x, w.d.world.height(CAROUSEL.x, CAROUSEL.z), CAROUSEL.z);
    w.d.world.collision.addCircle(CAROUSEL.x, CAROUSEL.z, 5.3);
    // Sạp bắn ná: mái che, quầy gỗ, ba hàng bia chạy qua lại.
    const gy = w.d.world.height(STALL.x, STALL.z), wood = new T.MeshLambertMaterial({ color: '#8a4a26' }), box = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, m: T.Material = wood) => { const q = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); q.position.set(px, py, pz); q.castShadow = q.receiveShadow = true; this.stall.add(q); return q; };
    this.stall.position.set(STALL.x, gy, STALL.z);
    box(8, 1, 0.5, 0, 0.5, 1.6); box(8.4, 0.12, 0.8, 0, 1.03, 1.6, new T.MeshLambertMaterial({ color: '#c98f4e' }));
    box(8.6, 4, 0.2, 0, 2, -5.6, new T.MeshLambertMaterial({ color: '#2f6f8f' }));
    for (const s of [-1, 1]) { box(0.2, 4, 7.4, s * 4.2, 2, -2, new T.MeshLambertMaterial({ color: '#3f86a6' })); }
    for (let i = 0; i < 9; i++) box(0.96, 0.1, 8.4, -3.84 + i * 0.96, 4.1, -1.9, new T.MeshLambertMaterial({ color: i % 2 ? '#fff4de' : '#e23b3b' }));
    for (let r = 0; r < 3; r++) { box(8.2, 0.5 + r * 0.55, 0.12, 0, (0.5 + r * 0.55) / 2, -2.2 - r * 1.3); for (let i = 0; i < 3; i++) { const mesh = soloMesh('bia-ban'); mesh.scale.setScalar(0.72); this.stall.add(mesh); this.targets.push({ mesh, x: -2.6 + i * 2.6 + r * 0.8, v: (r % 2 ? -1 : 1) * (0.7 + r * 0.45), y: 0.05 + r * 0.55, z: -2.35 - r * 1.3, alive: 0 }); } }
    w.d.world.collision.addBox(STALL.x, STALL.z - 2, 8.6, 7.6, 0, gy + 4.2);
    this.keeper.position.set(3.4, 0, 2.6); this.stall.add(this.keeper);
    this.group.add(this.wheel, this.horses, this.stall);
  }

  things(): Thing[] {
    const p = this.w.d.player.pos, out: Thing[] = this.more.flatMap((m) => m.things());
    if (this.ride || this.play || this.w.driving || Math.hypot(p.x + 310, p.z - 306) > 40) return out;
    out.push({ x: WHEEL.x + 5, z: WHEEL.z, reach: 6.5, label: 'Lên vòng quay Sóng Xanh', act: () => this.board('vong') });
    out.push({ x: CAROUSEL.x, z: CAROUSEL.z, reach: 7.6, label: 'Cưỡi đu quay', act: () => this.board('du') });
    out.push({ x: STALL.x, z: STALL.z + 3, reach: 4.2, weight: 2, label: 'Chơi bắn ná', act: () => this.startShoot() });
    return out;
  }
  private board(kind: 'vong' | 'du') {
    // Chọn buồng đang ở thấp nhất.
    let k = 0, low = 1e9;
    if (kind === 'vong') this.cabins.forEach((c, i) => { if (c.position.y < low) { low = c.position.y; k = i; } });
    this.ride = { kind, k, time: 0 };
    this.w.d.player.busy = true;
    this.w.d.sound.door();
    this.w.d.ui.toast(kind === 'vong' ? 'Kéo chuột để ngắm cảnh, bấm E để xuống.' : 'Bám chắc nha! Bấm E để xuống.', 4);
  }
  /** Phím E khi đang chơi. Trả về true nếu đã xử lý. */
  hook(): boolean {
    if (this.play) { this.fire(); return true; }
    if (!this.ride) return this.more.some((m) => m.hook());
    const { player, world } = this.w.d, at = this.ride.kind === 'vong' ? [WHEEL.x + 9, WHEEL.z] : [CAROUSEL.x + 7, CAROUSEL.z], [x, z] = world.collision.resolve(at[0], at[1], 0.45, world.floor(at[0], at[1]));
    this.ride = null; player.busy = false;
    Object.assign(player.body, { x, z, y: world.floor(x, z), vy: 0, speed: 0 });
    this.w.d.sound.door();
    return true;
  }
  private startShoot() {
    const { player, view, input } = this.w.d;
    this.play = { left: 40, score: 0, streak: 0, cool: 0 };
    for (const t of this.targets) t.alive = 0;
    player.busy = true;
    Object.assign(player.body, { x: STALL.x, z: STALL.z + 3.6, heading: Math.PI, speed: 0 });
    view.yaw = 0; view.pitch = 0.04; view.first = 46; input.free = true;
    document.body.classList.add('aim'); player.root.visible = false;
    this.w.d.sound.win();
    this.w.d.ui.toast('Rê chuột để ngắm, bấm chuột, Space hoặc E để bắn!', 4);
  }
  private fire() {
    const g = this.play!, { view, sound, player } = this.w.d;
    if (g.cool > 0) return;
    g.cool = 0.38;
    const m = new T.Mesh(SHOT, SHOT_SKIN);
    view.camera.getWorldDirection(V);
    m.position.copy(view.camera.position).addScaledVector(V, 1.2);
    void player;
    this.shots.push({ mesh: m, v: V.clone().multiplyScalar(34), left: 1.2 });
    this.group.add(m);
    sound.kick();
  }
  private endShoot() {
    const g = this.play!, { player, view, input } = this.w.d, before = this.w.state.coins;
    this.play = null; player.busy = false; view.first = 0; input.free = false; view.pitch = 0.36;
    document.body.classList.remove('aim'); player.root.visible = true;
    const old = this.w.state.rong.games['ban-na'] ?? 0;
    this.w.send({ type: 'tro-choi', id: 'ban-na', score: g.score });
    this.w.reward(`Bắn ná được ${g.score} điểm`, this.w.state.coins - before, g.score > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
  }
  private get nghi() { if (this.play) return () => this.endShoot(); const m = this.more.find((q) => q.busy && q.nghi); return m ? () => m.nghi!() : null; }
  get busy() { return !!this.ride || !!this.play || this.more.some((m) => m.busy); }
  hud(): string | null { const g = this.play; for (const m of this.more) { const s = m.hud(); if (s) return m.busy && m.nghi ? `${s} · X nghỉ` : s; } return g ? `Bắn ná · ${g.score} điểm${g.streak > 1 ? ` · chuỗi ${g.streak}` : ''} · còn ${Math.ceil(g.left)}s · X nghỉ` : null; }

  update(dt: number, time: number, night: number) {
    const { player, input, world, sound } = this.w.d, p = player.pos, far = Math.hypot(p.x - WHEEL.x, p.z - WHEEL.z);
    const dang = this.nghi; if (dang && input.hit('KeyX')) { input.nuot('KeyX'); dang(); }
    for (const m of this.more) m.update(dt, time, night);
    this.spin += dt * 0.085;
    this.group.visible = far < 620;
    if (!this.group.visible) return;
    this.wheel.children[0].rotation.z = this.spin;
    this.cabins.forEach((c, i) => { const a = this.spin + (i / 12) * Math.PI * 2; c.position.set(WHEEL.x, this.wheel.position.y + Math.sin(a) * WHEEL.r, WHEEL.z - Math.cos(a) * WHEEL.r); c.rotation.x = Math.sin(time * 1.1 + i) * 0.03; });
    this.horses.rotation.y = time * 0.5;
    if (far < 60) { this.keeper.pose(0, 0); this.keeper.wave(time); }
    if (this.ride) {
      const r = this.ride;
      r.time += dt;
      if (r.kind === 'vong') { const c = this.cabins[r.k]; player.hold(c.position.x, c.position.y - 2.32, c.position.z, Math.PI / 2); if (r.time > 75) this.hook(); } else {
        const a = -time * 0.5 + 0.2, x = CAROUSEL.x + Math.cos(a) * 3.9, z = CAROUSEL.z + Math.sin(a) * 3.9;
        player.hold(x, this.horses.position.y + 1.02, z, Math.atan2(Math.cos(a + 1.57), Math.sin(a + 1.57)) + Math.PI, true);
        if (Math.floor(time * 3) !== Math.floor((time - dt) * 3)) sound.box(Math.floor(time * 3));
      }
      this.w.d.view.sweep = r.kind === 'vong' ? 0 : 0.5;
    } else this.w.d.view.sweep = 0;
    for (const t of this.targets) {
      t.x += t.v * dt; if (Math.abs(t.x) > 3.7) { t.v = -t.v; t.x = Math.sign(t.x) * 3.7; }
      t.alive = Math.min(1, t.alive + dt * (t.alive < 0 ? 1 : 4));
      t.mesh.position.set(t.x, t.y, t.z); t.mesh.rotation.x = t.alive < 1 ? -(1 - Math.max(0, t.alive)) * 1.5 : 0;
    }
    const g = this.play;
    if (g) { g.left -= dt; g.cool -= dt; if (input.hit('Space') || input.clicked) this.fire(); if (g.left <= 0) this.endShoot(); }
    for (const s of this.shots) {
      const steps = 3;
      for (let i = 0; i < steps && s.left > 0; i++) {
        s.v.y -= (5 * dt) / steps; s.mesh.position.addScaledVector(s.v, dt / steps); s.left -= dt / steps;
        const l = V.copy(s.mesh.position).sub(this.stall.position);
        for (const t of this.targets) {
          const dz = Math.abs(l.z - t.z), d = Math.hypot(l.x - t.x, l.y - t.y - 1.55 * 0.72);
          if (t.alive < 1 || dz > 0.28 || d > 0.44) continue;
          t.alive = -1.2; s.left = 0;
          if (g) { const base = d < 0.09 ? 50 : d < 0.2 ? 30 : 15; g.streak++; g.score += base + Math.min(20, (g.streak - 1) * 3); if (base === 50) this.w.d.ui.toast('Trúng hồng tâm!', 1); }
          sound.wood(); sound.coin();
          break;
        }
        if (l.z < -5.5 || s.mesh.position.y < this.stall.position.y) { s.left = 0; if (g) g.streak = 0; }
      }
      if (s.left <= 0) s.mesh.removeFromParent();
    }
    this.shots = this.shots.filter((s) => s.left > 0);
    void world;
  }
}
const SHOT = new T.SphereGeometry(0.07, 8, 6), SHOT_SKIN = new T.MeshLambertMaterial({ color: '#3a3a44' });
