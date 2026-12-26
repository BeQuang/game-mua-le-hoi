import * as T from 'three';
import { looksFor } from '../data/nguoi-di';
import { Person } from '../entities/Person';
import { bigHeight } from '../shared/dia-hinh';
import { buocDu, buocKheo, buocVat, DO_VAT, DON, DUONG_KHEO, diemDu, diemKheo, diemVat, GIAI_GOC, HX, moiDu, moiKheo, moiVat, nhunDu, type Don, type Du, type Kheo, type Vat } from '../shared/hoi-xuan';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const LAN_X = [0, -2.3, 2.3], DO_AO = ['#2f8fd6', '#5a6270', '#8a2f2f'], CAO_KHEO = 1.1, V = new T.Vector3(), KEP = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Bãi Hội Xuân: đánh đu tiên giật giải, đấu vật với ba đô, đua cà kheo. */
export class HoiXuan implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Hội Xuân: đánh đu tiên', note: 'Nhún đúng lúc cho đu bay cao, giật ba túi giải', x: HX.du.x - 3.4, z: HX.du.z - 2, game: 'du-tien' },
    { name: 'Hội Xuân: đấu vật', note: 'Nhìn đòn mà đỡ, hạ ba đô vật giữ giải', x: HX.vat.x - 5.4, z: HX.vat.z, game: 'dau-vat' },
    { name: 'Hội Xuân: đua cà kheo', note: 'Bước trái phải cho đều, đừng để té', x: HX.kheo.x, z: HX.kheo.z0 + 2.6, game: 'ca-kheo' },
  ];
  du: Du | null = null; vat: Vat | null = null; kheo: Kheo | null = null;
  /** Đua cà kheo với bạn bè: số cuộc, làn của mình. */
  chung: { n: number; lan: number } | null = null; daChoi = 0; banBe: (n: number) => { ten: string; lan: number; a: number; b: number; c: number }[] = () => []; private lx = 0;
  private het = 0; private dem = 0; private nhun = 0; private rung = 0; private ngo = 0; private chop = 0;
  private ban = soloMesh('du-ban'); private tui: T.Mesh[] = []; private dos: Person[] = []; private xem: Person[] = []; private gay: T.Mesh[] = []; private doi: { p: Person; g: T.Mesh[]; s: number; v: number }[] = []; private y: number; private yv: number; private nut = document.createElement('div'); private thanh = document.createElement('div'); private may = new T.Vector3(); private nhin = new T.Vector3();
  constructor(private w: TheGioi) {
    this.y = bigHeight(HX.du.x, HX.du.z); this.yv = bigHeight(HX.vat.x, HX.vat.z) + 0.12; this.ban.position.set(HX.du.x, this.y + HX.du.truc, HX.du.z); this.group.add(this.ban);
    for (let i = 0; i < 3; i++) { const t = soloMesh('tui-giai'); this.tui.push(t); this.group.add(t); this.dos.push(new Person({ outfit: 'ba-ba', top: DO_AO[i], bottom: '#1e1b22', accent: '#ffc93a', hat: 'khan', hatColor: '#d8322c', beard: i > 0, face: i ? 'rau' : undefined })); this.group.add(this.dos[i]); }
    const l = [...looksFor('mien-tay'), ...looksFor('pho-co')]; for (let i = 0; i < 9; i++) { const a = [2.2, 2.6, 3.0, 3.4, 3.9, 4.3, 0.9, 0.5, 5.3][i], p = new Person(l[(i * 3) % l.length]), x = HX.vat.x + Math.sin(a) * 6.3, z = HX.vat.z + Math.cos(a) * 6.3; p.position.set(x, bigHeight(x, z), z); p.rotation.y = a + Math.PI; this.xem.push(p); this.group.add(p); }
    const doiKheo = () => { const g = [soloMesh('ca-kheo'), soloMesh('ca-kheo')]; this.group.add(...g); return g; }; this.gay = doiKheo(); for (let i = 0; i < 2; i++) { const p = new Person(l[4 + i * 3]); this.group.add(p); this.doi.push({ p, g: doiKheo(), s: 0, v: [2.35, 1.95][i] }); }
    this.nut.className = 'nutdon'; this.thanh.className = 'lucgon thevat'; this.thanh.innerHTML = '<i></i><b></b>'; this.nut.hidden = this.thanh.hidden = true; document.body.append(this.nut, this.thanh); this.xepTui(0);
  }
  get busy() { return !!(this.du || this.vat || this.kheo); }
  things(): Thing[] {
    const w = this.w, p = w.d.player.pos, o: Thing[] = []; if (this.busy || w.driving || Math.hypot(p.x - 350, p.z - 170) > 40) return o; const them = (x: number, z: number, r: number, label: string, act: () => void) => { if (Math.hypot(p.x - x, p.z - z) < r) o.push({ x, z, reach: r, weight: 1, label, act }); };
    them(HX.du.x, HX.du.z, 4.6, 'Đánh đu tiên', () => this.vaoDu()); them(HX.vat.x, HX.vat.z, 6.6, 'Vào sới vật', () => this.menu()); them(HX.kheo.x, HX.kheo.z0, 4.4, 'Đua cà kheo', () => this.vaoKheo()); them(HX.trong.x, HX.trong.z, 2.2, 'Đánh trống hội', () => { w.d.sound.kick(); w.d.sound.boom(); this.rung = 1.6; }); return o;
  }
  hud() {
    if (this.du) return this.het ? 'Đu đang chậm lại...' : this.dem > 0 ? 'Bám chắc dây nghen!' : `Space nhún lúc ngang đáy · ${Math.ceil(this.du.giay - this.du.t)} giây · ${Math.round((Math.abs(this.du.cao) * 180) / Math.PI)}° · giải ${this.du.giai}/3`;
    if (this.vat) return this.het ? null : `${DO_VAT[this.vat.do].ten} · bấm đúng phím đỡ đòn, X xin thua`;
    if (this.kheo) return this.dem > 0 ? this.chung ? `Chờ bạn bè lên cà kheo · ${Math.ceil(this.dem)}` : 'A bước trái, D bước phải, thay phiên nhau' : `Nghiêng bên nào bước bên đó (A D) · còn ${Math.ceil(DUONG_KHEO - this.kheo.s)} m`; return null;
  }
  hook() { if (!this.busy) return false; if (this.du && !this.het && this.dem <= 0) this.bamNhun(); return true; }
  private mo(film: (c: T.PerspectiveCamera) => void) { const { player, view, input, sound } = this.w.d; if (this.w.busyNow) { this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); return false; } this.w.vui.sung.toggle(false); player.busy = true; input.free = false; this.het = 0; this.dem = 2; this.may.copy(view.camera.position); this.nhin.copy(player.pos).y += 1.2; view.film = film; sound.whistle(); return true; }
  private dong(x: number, z: number, ry: number) { const { player, view } = this.w.d; this.du = this.vat = this.kheo = null; view.film = null; player.busy = false; player.body3d.rotation.set(0, 0, 0); this.nut.hidden = this.thanh.hidden = true; this.w.warp(x, z, ry); }
  private thuong(id: string, score: number, ten: string, dep: boolean) { const w = this.w, cu = w.state.rong.games[id] ?? 0, xu = w.state.coins; if (score) w.send({ type: 'tro-choi', id, score }); if (dep) { w.celebrate(); w.d.sound.win(); } else w.d.sound.bad(); w.reward(ten, w.state.coins - xu, score > cu ? `${score} điểm, kỷ lục mới!` : `${score} điểm, kỷ lục ${cu}`); }
  private quay(c: T.PerspectiveCamera, x: number, y: number, z: number, a: number, b: number, d: number, k = 0.09) { this.may.lerp(V.set(x, y, z), k); this.nhin.lerp(V.set(a, b, d), k * 1.3); c.position.copy(this.may); c.lookAt(this.nhin); if (c.fov !== 52) { c.fov = 52; c.updateProjectionMatrix(); } }

  // ===== ĐU TIÊN =====
  private xepTui(n: number) { this.tui.forEach((t, i) => { const g = GIAI_GOC[i], R = HX.du.dai - 1.9; t.visible = i >= n; t.position.set(HX.du.x + 0.35, this.y + HX.du.truc - Math.cos(g) * R + 0.55, HX.du.z + Math.sin(g) * R + 0.75); }); }
  vaoDu() { if (!this.mo((c) => this.quay(c, HX.du.x - 11.5, this.y + 4.6, HX.du.z - 1.5, HX.du.x, this.y + 3.7, HX.du.z + 0.6))) return; this.du = moiDu(); this.xepTui(0); }
  private bamNhun() { const k = nhunDu(this.du!), { sound } = this.w.d; if (k < 0) return sound.wood(); this.nhun = 1; if (k > 0.75) { sound.good(); this.w.shout('Nhún đẹp!', V.set(HX.du.x, this.y + 3, HX.du.z)); } else sound.kick(); }
  private chayDu(dt: number, time: number) {
    const d = this.du!, { player, input, sound } = this.w.d; if (input.hit('KeyX')) { this.dong(HX.du.x - 4, HX.du.z, Math.PI / 2); return; } if (this.dem > 0) this.dem -= dt; else if (!this.het) { if (input.hit('Space') || input.clicked) this.bamNhun(); const n = buocDu(d, dt); if (n) { this.xepTui(d.giai); sound.coin(); sound.win(); this.w.shout(['Giật được giải ba!', 'Giải nhì luôn!', 'GIẢI NHẤT!'][d.giai - 1], V.set(HX.du.x, this.y + 6, HX.du.z + 5)); } if (d.t >= d.giay) this.het = 0.01; }
    else { this.het += dt; buocDu(d, dt); d.v *= 1 - dt * 1.3; if (this.het > 2.6) { const s = diemDu(d), g = d.giai, cao = Math.round((d.cao * 180) / Math.PI); this.dong(HX.du.x - 4, HX.du.z, Math.PI / 2); this.thuong('du-tien', s, `Đu bay ${cao} độ, giật ${g} giải`, g >= 2); return; } }
    this.nhun = Math.max(0, this.nhun - dt * 2.6); this.ban.rotation.x = -d.a; const R = HX.du.dai - 0.05; player.hold(HX.du.x, this.y + HX.du.truc - Math.cos(d.a) * R, HX.du.z + Math.sin(d.a) * R, 0, false, (q) => { q.rotation.x = -d.a; q.du(Math.sin(this.nhun * Math.PI)); }); void time;
  }

  // ===== ĐẤU VẬT =====
  private menu() { const w = this.w, hon = w.state.rong.games['dau-vat'] ?? 0; w.picker('Sới vật Hội Xuân', 'Đô vật ra đòn thì hiện một phím. Bấm đúng phím đó trước khi vòng sáng tắt là đẩy được họ ra khỏi vòng.', DO_VAT.map((d, i) => ({ text: d.ten, note: `${d.loi}${i && hon < [0, 60, 80][i] ? ` · cần ${[0, 60, 80][i]} điểm đấu vật` : ''}`, tag: 'Vật', off: hon < [0, 60, 80][i], act: () => { w.closePicker(); this.vaoVat(i); } }))); }
  vaoVat(i: number) { if (!this.mo((c) => this.quay(c, HX.vat.x - 6.6, this.yv + 2.5, HX.vat.z + 1.6, HX.vat.x, this.yv + 0.95, HX.vat.z))) return; this.vat = moiVat(i); this.thanh.classList.remove('thang'); this.ngo = 0; this.thanh.hidden = false; }
  private chayVat(dt: number, time: number) {
    const v = this.vat!, { player, input, sound } = this.w.d, d = this.dos[v.do]; if (input.hit('KeyX')) { this.dong(HX.vat.x - 5.6, HX.vat.z, Math.PI / 2); return; }
    if (this.dem > 0) this.dem -= dt; else if (!v.xong) {
      const p = (['KeyW', 'KeyS', 'KeyA', 'KeyD'] as const).map((k, i) => { const a = input.hit(k), b = input.hit(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i]); return a || b; }).indexOf(true), k = buocVat(v, p < 0 ? null : (p as Don), dt, Math.random);
      if (k === 'don') sound.tickTock(); else if (k === 'dung') { this.chop = 1; sound.kick(); if (v.chuoi % 4 === 0) { sound.good(); this.w.shout(`Đỡ ${v.chuoi} đòn liền!`, V.set(HX.vat.x, this.yv + 2.4, HX.vat.z)); } } else if (k === 'sai') { this.chop = -1; sound.bad(); }
      if (v.xong) { this.het = 0.01; sound.boom(); this.w.shout(v.xong > 0 ? 'Lấm lưng trắng bụng!' : `${DO_VAT[v.do].ten} thắng!`, V.set(HX.vat.x, this.yv + 2.4, HX.vat.z)); }
    } else if ((this.het += dt) > 2.4) { const s = diemVat(v), thang = v.xong > 0, ten = DO_VAT[v.do].ten; this.dong(HX.vat.x - 5.6, HX.vat.z, Math.PI / 2); this.thuong('dau-vat', s, thang ? `Hạ được ${ten}!` : `Thua ${ten} một keo`, thang); return; }
    this.chop *= Math.exp(-5 * dt); const don = v.don !== null && !v.xong; this.nut.hidden = !don; if (don) { this.nut.innerHTML = `<b style="--c:${Math.round((v.con / DO_VAT[v.do].cua) * 100)}%">${DON[v.don!].phim}</b><span>${DON[v.don!].ten}</span>`; }
    this.thanh.hidden = !!v.xong; (this.thanh.children[0] as HTMLElement).style.width = '50%'; (this.thanh.children[1] as HTMLElement).style.left = `${50 + KEP(v.the, -1, 1) * 49}%`;
    // Hai người ôm nhau giằng co dọc trục z, ai yếu thế thì lùi dần ra mép vòng.
    const lech = KEP(v.the, -1, 1) * 2.3 + this.chop * 0.25, xoay = Math.sin(time * 0.7) * 0.35, z = HX.vat.z + lech, nga = v.xong ? Math.min(1, this.het / 0.4) : 0, ax = Math.sin(xoay) * 0.52, az = Math.cos(xoay) * 0.52; this.ngo += dt;
    player.hold(HX.vat.x - ax, this.yv, z - az, xoay, false, (q) => { if (v.xong < 0) { q.vat(time, -1); q.rotation.x = -nga * 1.45; q.position.set(0, nga * 0.14, -nga * 0.7); } else if (v.xong > 0) q.wave(time); else q.vat(time, this.chop); });
    d.position.set(HX.vat.x + ax, this.yv, z + az); d.rotation.set(0, xoay + Math.PI, 0, 'YXZ'); if (v.xong > 0) { d.vat(time, -1); d.rotation.x = -nga * 1.45; d.position.y += nga * 0.14; d.position.z += nga * 0.7; } else if (v.xong < 0) d.wave(time); else d.vat(time, -this.chop);
  }

  // ===== CÀ KHEO =====
  vaoChung(n: number, lan: number, qua: number) { this.lx = LAN_X[lan]; this.vaoKheo(); if (!this.kheo) { this.lx = 0; return; } this.chung = { n, lan }; this.daChoi = Math.max(this.daChoi, n); this.dem = Math.max(0.5, 10 - qua); }
  /** Chỉnh đồng hồ theo bạn: ai đi trước thì máy kia đi theo. */
  khop(n: number, t: number) { if (this.chung?.n === n && this.dem > 0 && t > -this.dem + 0.3) this.dem = Math.max(0.01, -t); }
  goi(): unknown[] | null { const c = this.chung, k = this.kheo, r = (x: number) => Math.round(x * 100) / 100; return c && k ? ['ck', c.n, c.lan, r(this.dem > 0 ? -this.dem : k.t), r(k.s), k.xong ? r(k.t) : 0, []] : null; }
  vaoKheo() { if (!this.mo((c) => { const s = this.kheo?.s ?? 0, z = HX.kheo.z0 - s; this.quay(c, HX.kheo.x + this.lx - 1.2, this.yk(z) + 4.1, z + 7.6, HX.kheo.x + this.lx, this.yk(z) + 1.9, z - 5); })) return; this.w.warp(HX.kheo.x + this.lx, HX.kheo.z0 + 0.5, Math.PI); this.w.d.player.busy = true; this.kheo = moiKheo(); this.thanh.classList.add('thang'); for (const d of this.doi) d.s = 0; this.thanh.hidden = false; }
  private yk(z: number) { return bigHeight(HX.kheo.x, z); }
  /** Đặt người đứng trên đôi cà kheo tại chỗ (x, z), nhịp bước, độ nghiêng. */
  private dungKheo(g: T.Mesh[], x: number, z: number, nhip: number, bien: number, nghieng: number) { const y = this.yk(z), s = Math.sin(nhip); g.forEach((m, i) => { const n = i ? 1 : -1, l = Math.max(0, n * Math.cos(nhip)) * bien; m.visible = true; m.position.set(x + n * 0.17, y + l * 0.16, z - n * s * bien * 0.3); m.rotation.set(n * s * bien * 0.16, 0, -nghieng, 'YXZ'); }); }
  private chayKheo(dt: number, time: number) {
    const k = this.kheo!, { player, input, sound } = this.w.d; if (input.hit('KeyX')) { this.dong(HX.kheo.x, HX.kheo.z0 + 2.6, Math.PI); this.lx = 0; this.chung = null; return; }
    const ban = this.chung ? this.banBe(this.chung.n) : []; if (this.dem > 0) { this.dem -= dt; if (this.dem <= 0) sound.gong(2); } else if (!k.xong) {
      const a = [input.hit('KeyA'), input.hit('ArrowLeft')].includes(true), d = [input.hit('KeyD'), input.hit('ArrowRight')].includes(true), q = buocKheo(k, a ? -1 : d ? 1 : null, dt, Math.sin(time * 0.9) + Math.sin(time * 2.3) * 0.5); if (q === 'buoc') sound.tickTock(); else if (q === 'te') { sound.bad(); this.w.shout('Ui da!', V.set(HX.kheo.x, this.yk(HX.kheo.z0 - k.s) + 2.2, HX.kheo.z0 - k.s)); } else if (q === 'dich') { sound.win(); this.het = 0.01; } for (const [i, o] of this.doi.entries()) if (o.s < DUONG_KHEO && !ban.some((b) => b.lan === this.lanMay(i, this.chung?.lan ?? 0))) o.s = Math.min(DUONG_KHEO, o.s + o.v * dt * (0.85 + Math.sin(time * 1.3 + o.v * 9) * 0.25));
    } else if ((this.het += dt) > 1.8) { const lan = this.chung?.lan ?? 0, may = this.doi.filter((o, i) => { const l = this.lanMay(i, lan); return !ban.some((b) => b.lan === l) && o.v * 0.9 * k.t > DUONG_KHEO; }).length, hang = 1 + may + ban.filter((b) => b.c > 0 && b.c < k.t).length, s = diemKheo(k, hang), t = k.t.toFixed(1); this.dong(HX.kheo.x + this.lx, HX.kheo.z1 - 2.4, Math.PI); this.lx = 0; this.chung = null; this.thuong('ca-kheo', s, `Về thứ ${hang}, ${t} giây`, hang === 1); return; }
    this.thanh.hidden = k.xong; (this.thanh.children[0] as HTMLElement).style.width = '50%'; (this.thanh.children[1] as HTMLElement).style.left = `${50 + KEP(k.nghieng / 0.55, -1, 1) * 48}%`;
    const z = HX.kheo.z0 - k.s, te = k.te > 0 ? Math.min(1, (1.7 - k.te) / 0.35) * Math.min(1, k.te / 0.3) : 0, ng = k.nghieng * (te ? 1 : 0.8), nhip = k.s * 2.4, bien = Math.min(1, k.v / 2.2);
    player.hold(HX.kheo.x + this.lx, this.yk(z) + CAO_KHEO * (1 - te), z, Math.PI, false, (q) => { q.rotation.z = te ? Math.sign(k.nghieng) * te * 1.3 : ng; q.pose(nhip, bien * 0.7); }); this.dungKheo(this.gay, HX.kheo.x + this.lx, z, nhip, bien, te ? k.nghieng * 2.6 : ng);
  }
  /** Làn của đối thủ thứ i khi mình đứng làn `lan`. */
  private lanMay(i: number, lan: number) { return [0, 1, 2].filter((l) => l !== lan)[i]; }
  private doiThu(time: number) { const chay = !!this.kheo, ban = this.chung ? this.banBe(this.chung.n) : []; this.doi.forEach((o, i) => { const l = this.lanMay(i, this.chung?.lan ?? 0), f = ban.find((b) => b.lan === l), x = HX.kheo.x + LAN_X[l]; o.p.visible = !f; if (f) { o.s += (f.b - o.s) * 0.2; const z = HX.kheo.z0 - o.s; return this.dungKheo(o.g, x, z, o.s * 2.4, 0.7, 0); } const z = HX.kheo.z0 - o.s - (chay ? 0 : 1.5 + i * 0.8), n = o.s * 2.5 + i, b = chay && o.s > 0 && o.s < DUONG_KHEO ? 0.8 : 0.05; this.dungKheo(o.g, x, z, n, b, Math.sin(time * 1.7 + i) * 0.05); o.p.position.set(x, this.yk(z) + CAO_KHEO, z); o.p.rotation.set(0, Math.PI, Math.sin(time * 1.7 + i) * 0.05); if (chay && o.s >= DUONG_KHEO) o.p.wave(time); else o.p.pose(n, b * 0.7); }); }

  update(dt: number, time: number) {
    const { player } = this.w.d, p = player.pos, xa = Math.hypot(p.x - 350, p.z - 170); this.group.visible = xa < 120; if (!this.group.visible) return;
    if (this.du) this.chayDu(dt, time); else this.ban.rotation.x = Math.sin(time * 1.1) * 0.07; if (this.vat) this.chayVat(dt, time); if (this.kheo) this.chayKheo(dt, time); else for (const g of this.gay) { g.visible = true; g.position.set(HX.kheo.x + 4.3 + (g === this.gay[1] ? 0.3 : 0), this.yk(HX.kheo.z0) - 0.02, HX.kheo.z0 + 1); g.rotation.set(0, 0, -0.16); }
    this.doiThu(time); this.rung = Math.max(0, this.rung - dt); const vui = !!this.vat || this.rung > 0;
    this.xem.forEach((q, i) => { q.pose(vui ? time * 7 + i : 0, vui ? 0.16 : 0); if ((vui && (i + Math.floor(time)) % 3) || (this.du && i > 5)) q.wave(time + i); });
    this.dos.forEach((d, i) => { if (this.vat?.do === i) return; const x = HX.vat.x + (i - 1) * 1.5, z = HX.vat.z + 5.7; d.position.set(x, bigHeight(x, z), z); d.rotation.set(0, xa < 25 ? Math.atan2(p.x - x, p.z - z) : Math.PI, 0); d.pose(0, 0); if (vui) d.wave(time + i); });
  }
}
