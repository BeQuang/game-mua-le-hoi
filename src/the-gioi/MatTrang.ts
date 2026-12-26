import * as T from 'three';
import { Person } from '../entities/Person';
import { TRUYEN, VAI } from '../data/cot-truyen';
import { CAO_HANG } from '../shared/hang';
import { BAI_DAP, CAO_VU_TRU, PHA_LE, TRAM, TRANG, VE_TAU, caoTrang, luoiTrang } from '../shared/mat-trang';
import { bigHeight } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const BE = { x: 652, z: 782 }, COC = { x: 645, z: 756 }, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3();
const dice = (k: number) => { const q = Math.sin(k * 91.7 + 47.3) * 43758.5453; return q - Math.floor(q); };
const LOI = [
  'Bíp bíp! Ở đây nhẹ tênh, nhảy một cái là lên tới nóc nhà luôn.', 'Bốp? Bạn đem bánh chưng lên hả? Bọn mình thèm lắm!', 'Pha lê mọc giữa mấy cái miệng hố đó. Cứ thấy ánh xanh là tới.', 'Trái đất nhìn từ đây tròn ghê. Cái chấm nhỏ xíu kia là làng của bạn đó.',
  'Hồi trước có ông tên Cuội ở đây, ngồi gốc cây nói dóc cả ngày. Giờ vắng ổng cũng buồn.', 'Tối nay có mưa sao băng nè. Hứng được thì ước, bíp!',
];
/** Gốc đa của Chú Cuội, và chương truyện trồng xong cây. */
const CAY_DA = { x: TRANG.x - 32, z: TRANG.z + 64, chuong: 28 };
const CUOI = ['Hôm qua tui câu được con cá to bằng cái tên lửa. Thiệt mà!', 'Ngồi đây coi trái đất quay, thấy cái làng của bạn nhỏ như hạt đậu.', 'Lá đa này rụng xuống là thành sao băng đó. Lần này tui không nói dóc đâu.', 'Người sao thích nghe chuyện lắm, mà kể chuyện cười thì tụi nó bốp bốp cả buổi.', 'Tới rằm nhớ ngó lên, tui chớp trăng chào cho coi.'];
type Chang = 'dem' | 'len' | 'cho' | 'dap';
interface Sao { m: T.Mesh; ring: T.Mesh; x: number; z: number; y: number; floor: number; v: number }

/** Tên lửa Sao Vàng và Mặt Trăng: đếm ngược, bay lên, đi lại nhẹ tênh, nhặt pha lê, lái xe trăng, hứng sao băng. */
export class MatTrang implements TroNho {
  readonly places: Place[] = [
    { name: 'Tên lửa lên Mặt Trăng', note: `Ở Bãi phóng Hoà Lạc, vé ${VE_TAU} xu, khứ hồi`, x: COC.x, z: COC.z },
    { name: 'Hứng sao băng', note: 'Trên Mặt Trăng: một phút, nhảy thật cao mà hứng', x: COC.x, z: COC.z, game: 'sao-bang' },
  ];
  space = false;
  private rocket = soloMesh('ten-lua');
  private moon = new T.Group();
  private earth: T.Mesh;
  private fire = new T.InstancedMesh(new T.ConeGeometry(0.6, 3, 8, 1, true).rotateX(Math.PI).translate(0, -1.5, 0), new T.MeshBasicMaterial({ color: '#ffa42e', transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, fog: false }), 14);
  private smoke = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#f1efe9', transparent: true, opacity: 0.75, depthWrite: false }), 90);
  private puffs: { x: number; y: number; z: number; vx: number; vz: number; vy: number; t: number }[] = [];
  private coc = new Person({ outfit: 'ngu-than', top: '#f4f2ec', bottom: '#3a4660', accent: '#d9303a', hair: 'bui', beard: true });
  private helmet = new T.Group();
  private stars: { m: T.Mesh; x: number; y: number; z: number }[] = [];
  private folk: { m: T.Mesh; x: number; z: number; a: number; t: number }[] = [];
  private fly: { to: 'trang' | 'dat'; at: Chang; t: number; far: number; base: T.Vector3; y: number } | null = null;
  private game: { left: number; got: number; wait: number; list: Sao[] } | null = null;
  private said = 0;
  private tree: T.Mesh = soloMesh('cay-da-trang');
  private cuoi = new Person(VAI['Chú Cuội']);
  private pad: number;
  private seen = false;

  constructor(private w: TheGioi) {
    const { world } = w.d, { collision } = world;
    this.pad = bigHeight(BE.x, BE.z) + 0.55;
    this.rocket.position.set(BE.x, this.pad, BE.z);
    this.coc.position.set(COC.x, world.floor(COC.x, COC.z), COC.z);
    collision.addCircle(COC.x, COC.z, 0.4, 40);
    this.fire.frustumCulled = this.smoke.frustumCulled = false; this.fire.visible = this.smoke.visible = false;
    w.group.add(this.rocket, this.coc, this.fire, this.smoke, this.moon);

    // ----- Mặt đất trên trăng -----
    const { y, n, o, x0, z0 } = luoiTrang(), at = new Float32Array(n * n * 3), tint = new Float32Array(n * n * 3), index: number[] = [], c = new T.Color(), low = new T.Color('#3c404e'), high = new T.Color('#a9acb8');
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = x0 + i * o, z = z0 + j * o; at.set([x - TRANG.x, y[k] - TRANG.y, z - TRANG.z], k * 3);
      c.copy(low).lerp(high, T.MathUtils.clamp(0.3 + (y[k] - TRANG.y) * 0.05 - Math.max(0, y[k] - TRANG.y - 10) * 0.045 + (dice(k) - 0.5) * 0.14, 0, 1)); at[k * 3 + 1] = y[k] - TRANG.y; tint.set([c.r, c.g, c.b], k * 3);
      if (i < n - 1 && j < n - 1 && Math.hypot(x - TRANG.x, z - TRANG.z) < TRANG.r + 14) index.push(k, k + n, k + 1, k + n + 1, k + 1, k + n);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('color', new T.BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals();
    const ground = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); ground.position.set(TRANG.x, TRANG.y, TRANG.z); ground.receiveShadow = true; this.moon.add(ground);

    const item = (name: string, x: number, z: number, ry = 0, s = 1, tintOf?: string) => { const m = soloMesh(name, tintOf); m.position.set(x, caoTrang(x, z)!, z); m.rotation.y = ry; m.scale.setScalar(s); this.moon.add(m); return m; }, base = CAO_VU_TRU;
    item('tram-trang', TRAM.x, TRAM.z); for (const [dx, dz, r] of [[0, 0, 5.4], [-9, 3, 3.8], [9, 3, 3.8], [-5.3, 1.8, 1.4], [5.3, 1.8, 1.4], [-12, -4, 0.6], [12, -4, 0.6]] as const) collision.addCircle(TRAM.x + dx, TRAM.z + dz, r, TRANG.y + 14, base);
    item('co-trang', TRANG.x - 8, TRANG.z + 38, 0.4); collision.addCircle(TRANG.x - 8, TRANG.z + 38, 0.2, undefined, base);
    item('ang-ten', TRANG.x + 26, TRANG.z - 22, 2.4); collision.addCircle(TRANG.x + 26, TRANG.z - 22, 2.4, TRANG.y + 16, base);
    const disc = new T.Mesh(new T.CylinderGeometry(9, 9.6, 0.3, 28), new T.MeshLambertMaterial({ color: '#7d8494' })); disc.position.set(BAI_DAP.x, caoTrang(BAI_DAP.x, BAI_DAP.z)! - 0.09, BAI_DAP.z); disc.receiveShadow = true; this.moon.add(disc);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, m = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), new T.MeshBasicMaterial({ color: i % 2 ? '#ffcf3a' : '#ff5a4a' })); m.position.set(BAI_DAP.x + Math.sin(a) * 9, disc.position.y + 0.25, BAI_DAP.z + Math.cos(a) * 9); this.moon.add(m); }
    // Đá lăn lóc và pha lê nhỏ, chừa bãi đáp với trạm.
    const rocks = soMesh('da-mat-trang', 120), glows = soMesh('pha-le-trang', 40); let a = 0, b = 0;
    for (let k = 0; (a < 120 || b < 40) && k < 1200; k++) {
      const q = dice(k) * 6.283, r = Math.sqrt(dice(k + 0.37)) * 138, x = TRANG.x + Math.sin(q) * r, z = TRANG.z + Math.cos(q) * r, d = dice(k + 0.71);
      if (Math.hypot(x - TRAM.x, z - TRAM.z) < 26 || Math.hypot(x - BAI_DAP.x, z - BAI_DAP.z) < 16 || Math.hypot(x - CAY_DA.x, z - CAY_DA.z) < 9 || PHA_LE.some(([u, v]) => Math.hypot(x - u, z - v) < 5)) continue;
      const crystal = k % 4 === 0; if (crystal ? b >= 40 : a >= 120) continue;
      const s = crystal ? 0.35 + d * 0.5 : 0.35 + d ** 3 * 3.2;
      (crystal ? glows : rocks).setMatrixAt(crystal ? b++ : a++, M.compose(V.set(x, caoTrang(x, z)! - s * 0.2, z), Q.setFromEuler(E.set(0, d * 40, 0)), S.setScalar(s)));
      if (!crystal && s > 0.7) collision.addCircle(x, z, s * 1.05, caoTrang(x, z)! + s * 1.2, base);
    }
    rocks.count = a; glows.count = b; this.moon.add(rocks, glows);
    for (const [x, z] of PHA_LE) { const m = item('pha-le-trang', x, z, x, 1.5); this.stars.push({ m, x, y: m.position.y, z }); }
    for (let i = 0; i < 7; i++) { const x = TRANG.x + [14, -16, 4, -30, 32, -6, 20][i], z = TRANG.z + [18, 14, 28, 6, 6, -34, 44][i]; this.folk.push({ m: item('nguoi-sao', x, z, i, 0.85 + (i % 3) * 0.2), x, z, a: i, t: i * 1.3 }); }

    // ----- Trái Đất treo trên trời -----
    const cv = document.createElement('canvas'), d2 = cv.getContext('2d')!; cv.width = 512; cv.height = 256;
    d2.fillStyle = '#2f7fd0'; d2.fillRect(0, 0, 512, 256);
    const blob = (x: number, by: number, r: number, color: string) => { d2.fillStyle = color; for (const s of [-512, 0, 512]) { d2.beginPath(); d2.ellipse(x + s, by, r * 1.5, r, dice(x) * 3, 0, 7); d2.fill(); } };
    for (let i = 0; i < 15; i++) { const x = dice(i) * 512, by = 50 + dice(i + 0.5) * 156, r = 12 + dice(i + 0.2) * 20; for (let k = 0; k < 6; k++) blob(x + (dice(i * 7 + k) - 0.5) * r * 3, by + (dice(i * 9 + k) - 0.5) * r * 1.6, r * (0.4 + dice(k + i) * 0.6), k % 3 ? '#5cb85a' : '#8fc25a'); }
    blob(256, 2, 16, '#f4fbff'); d2.fillStyle = '#f4fbff'; d2.fillRect(0, 0, 512, 16); d2.fillRect(0, 242, 512, 14);
    d2.globalAlpha = 0.6; for (let i = 0; i < 40; i++) blob(dice(i + 0.9) * 512, 24 + dice(i + 0.15) * 208, 3 + dice(i + 0.33) * 7, '#ffffff');
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
    this.earth = new T.Mesh(new T.SphereGeometry(92, 40, 24), new T.MeshBasicMaterial({ map, fog: false }));
    const halo = new T.Mesh(new T.SphereGeometry(98, 40, 24), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 vN, vP; void main() { vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = normalize(p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vP; void main() { float k = pow(max(dot(vN, vP), 0.0) * 2.6, 1.6); gl_FragColor = vec4(vec3(0.35, 0.7, 1.0) * k, k); }' }));
    this.earth.add(halo); this.moon.add(this.earth);

    this.tree.material = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); // cả cây tự phát sáng
    this.tree.position.set(CAY_DA.x, caoTrang(CAY_DA.x, CAY_DA.z)!, CAY_DA.z); this.cuoi.position.set(CAY_DA.x + 5, caoTrang(CAY_DA.x + 5, CAY_DA.z - 4)!, CAY_DA.z - 4); this.moon.add(this.tree, this.cuoi);
    w.xe.add('xe-trang', TRAM.x + 17, TRAM.z + 14, 0.5);
    // Mũ kính và bình dưỡng khí, ra khỏi Trái Đất là tự đội.
    const glass = new T.Mesh(new T.SphereGeometry(0.26, 20, 14), new T.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.26, depthWrite: false })); glass.position.y = 1.55; glass.scale.y = 1.28; this.helmet.add(soloMesh('mu-phi-hanh'), glass);
    this.moon.visible = false;
  }
  get busy() { return !!this.fly; }
  private get up() { const y = this.w.d.player.pos.y; return y > CAO_VU_TRU && y < CAO_HANG; }

  things(): Thing[] {
    const { player, ui } = this.w.d, p = player.pos, out: Thing[] = [];
    if (this.fly || this.w.driving) return out;
    if (!this.up) {
      if (Math.hypot(p.x - COC.x, p.z - COC.z) < 5) out.push({ x: COC.x, z: COC.z, reach: 4, weight: 2, label: 'Gặp giáo sư Cốc', act: () => this.ticket() });
      return out;
    }
    if (Math.hypot(p.x - BAI_DAP.x, p.z - BAI_DAP.z) < 7) out.push({ x: BAI_DAP.x, z: BAI_DAP.z, reach: 7, label: 'Lên tên lửa về Trái Đất', act: () => this.launch('dat') });
    this.stars.forEach((s, i) => { if (!this.w.state.rong.phaLe.includes(i) && Math.hypot(p.x - s.x, p.z - s.z) < 3.6 && p.y < s.y + 5) out.push({ x: s.x, z: s.z, reach: 3.6, weight: 3, label: 'Nhặt pha lê Mặt Trăng', act: () => this.take(i) }); });
    if (Math.hypot(p.x - TRAM.x, p.z - TRAM.z - 6.5) < 4) out.push({ x: TRAM.x, z: TRAM.z + 6.5, reach: 4, weight: 2, label: this.game ? 'Đang hứng sao băng' : 'Chơi hứng sao băng', act: () => this.start() });
    if (this.cuoi.visible && Math.hypot(p.x - this.cuoi.position.x, p.z - this.cuoi.position.z) < 4) out.push({ x: this.cuoi.position.x, z: this.cuoi.position.z, reach: 3.5, weight: 2, label: 'Nghe Chú Cuội kể chuyện', act: () => ui.say('Chú Cuội', [CUOI[this.said++ % CUOI.length]]) });
    for (const f of this.folk) if (Math.hypot(p.x - f.m.position.x, p.z - f.m.position.z) < 2.6) out.push({ x: f.m.position.x, z: f.m.position.z, reach: 2.6, label: 'Nói chuyện với người sao', act: () => { this.w.d.sound.tickTock(); ui.say('Người sao Bíp Bốp', [LOI[this.said++ % LOI.length]]); } });
    return out;
  }
  hook() { return !!this.fly; }

  private ticket() {
    const w = this.w, n = w.state.rong.phaLe.length;
    w.picker('Giáo sư Cốc', n ? `Tên lửa nạp đầy nhiên liệu rồi. Trên đó còn ${PHA_LE.length - n} cụm pha lê chưa ai nhặt.` : 'Tôi ráp chiếc tên lửa này từ nồi bánh chưng với vỏ xe đạp. Bay thử rồi, có cháy một lần thôi!', [
      { text: 'Bay lên Mặt Trăng', note: 'Khứ hồi, có đồ phi hành gia', tag: w.truyen.needsMoon ? 'Miễn vé' : `${VE_TAU} xu`, off: !w.truyen.needsMoon && w.state.coins < VE_TAU, act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc, xong rồi hãy bay.'); if (w.truyen.needsMoon || w.send({ type: 'mua-ve' })) this.launch('trang'); } },
      { text: 'Để hôm khác', note: 'Tên lửa vẫn đứng đây', tag: 'Thôi', act: () => w.closePicker() },
    ]);
  }
  private launch(to: 'trang' | 'dat') {
    const { player, view, ui } = this.w.d;
    if (this.game) this.finish();
    this.fly = { to, at: 'dem', t: 0, far: view.distance, base: this.rocket.position.clone(), y: 0 };
    player.busy = true; view.distance = 38; view.pitch = 0.12;
    ui.toast(to === 'trang' ? 'Thắt dây an toàn! Kéo chuột để ngắm cảnh.' : 'Tạm biệt Mặt Trăng!', 3);
  }
  private take(i: number) {
    const { sound, ui } = this.w.d, before = this.w.state.coins;
    if (!this.w.send({ type: 'nhat-pha-le', i })) return;
    const n = this.w.state.rong.phaLe.length;
    sound.win(); ui.toast(`Pha lê Mặt Trăng! +${this.w.state.coins - before} xu · ${n}/${PHA_LE.length}${n === PHA_LE.length ? '. Đủ bộ rồi, bấm P để hoá thân Phi hành gia Sao Vàng!' : ''}`, 4.5);
  }

  // ----- Hứng sao băng -----
  private start() {
    if (this.game) return;
    this.game = { left: 60, got: 0, wait: 0, list: [] }; this.w.d.sound.win();
    this.w.d.ui.toast('Chạy tới vòng sáng trên mặt đất rồi hứng sao rơi. Nhảy lên hứng trên cao được 2 điểm!', 5);
  }
  private finish() {
    const g = this.game!, old = this.w.state.rong.games['sao-bang'] ?? 0, before = this.w.state.coins;
    for (const s of g.list) this.moon.remove(s.m, s.ring);
    this.game = null;
    if (g.got) this.w.send({ type: 'tro-choi', id: 'sao-bang', score: g.got });
    this.w.reward(`Hứng được ${g.got} điểm sao băng`, this.w.state.coins - before, g.got > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
  }
  private play(dt: number, time: number) {
    const g = this.game!, p = this.w.d.player.pos;
    g.left -= dt; g.wait -= dt;
    if (g.wait <= 0 && g.left > 4) {
      g.wait = 1.15;
      let x = 0, z = 0; for (let k = 0; k < 8; k++) { const a = Math.random() * 6.283, r = 7 + Math.random() * 15; x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; if (Math.hypot(x - TRANG.x, z - TRANG.z) < 118 && Math.hypot(x - TRAM.x, z - TRAM.z) > 14) break; }
      const m = new T.Mesh(STAR, GLOW), tail = new T.Mesh(TAIL, TRAIL), ring = new T.Mesh(RING, MARK), floor = caoTrang(x, z) ?? TRANG.y; m.add(tail); ring.position.set(x, floor + 0.35, z); this.moon.add(m, ring);
      g.list.push({ m, ring, x, z, y: floor + 42, floor, v: 10.5 + (60 - g.left) * 0.06 });
    }
    g.list = g.list.filter((s) => {
      s.y -= s.v * dt; s.m.position.set(s.x, s.y, s.z); s.m.children[0].rotation.y = time * 5; s.m.scale.setScalar(1 + Math.sin(time * 12) * 0.08);
      const h = (s.y - s.floor) / 42; s.ring.scale.setScalar(1 + h * 2.4);
      const caught = Math.hypot(s.x - p.x, s.z - p.z) < 2.1 && s.y - p.y < 2.4 && s.y - p.y > -0.8;
      if (caught) { const high = p.y - s.floor > 1.4; g.got += high ? 2 : 1; this.w.d.sound.coin(); if (high) this.w.d.ui.toast('Hứng trên không! +2', 1); }
      if (caught || s.y < s.floor) { this.moon.remove(s.m, s.ring); return false; }
      return true;
    });
    if (g.left <= 0) this.finish();
  }
  hud(): string | null { const f = this.fly, g = this.game; return g ? `Hứng sao băng · ${g.got} điểm · còn ${Math.ceil(g.left)}s` : f ? (f.at === 'dem' ? 'Chuẩn bị phóng' : f.at === 'dap' ? `Đang hạ cánh · cao ${Math.max(0, Math.round(f.y))} m` : `Đang bay · cao ${Math.round(f.y * (1 + f.t * 40))} m`) : this.up && !(this.w.truyen.follow && !this.w.truyen.fresh && !this.w.truyen.done) && !this.w.state.rong.phaLe.length && !this.w.driving ? 'Mặt Trăng · tìm pha lê sáng giữa các miệng hố' : null; }

  update(dt: number, time: number) {
    const { player, world, view } = this.w.d, p = player.pos;
    if (this.fly) this.pilot(dt, time);
    const up = this.up, person = player.body3d;
    this.space = up;
    if (up !== this.seen) {
      this.seen = up; world.group.visible = !up; this.moon.visible = up; document.body.classList.toggle('space', up);
      if (!this.fly) this.rocket.position.set(...(up ? [BAI_DAP.x, caoTrang(BAI_DAP.x, BAI_DAP.z)! + 0.06, BAI_DAP.z] as const : [BE.x, this.pad, BE.z] as const));
      if (!up && this.game) this.finish();
    }
    this.helmet.visible = up; if (up && this.helmet.parent !== person) person.add(this.helmet);
    const near = Math.hypot(p.x - COC.x, p.z - COC.z) < 90 && !up; this.coc.visible = near;
    if (near) { this.coc.pose(0, 0); this.coc.rotation.y = Math.atan2(p.x - COC.x, p.z - COC.z); if (Math.hypot(p.x - COC.x, p.z - COC.z) < 24) this.coc.wave(time); }
    this.vapor(dt);
    if (!up) return;
    // Không để ai rơi khỏi rìa Mặt Trăng.
    const b = this.w.driving?.body ?? player.body, dx = b.x - TRANG.x, dz = b.z - TRANG.z, d = Math.hypot(dx, dz);
    if (!this.fly && d > 124) { b.x = TRANG.x + (dx / d) * 124; b.z = TRANG.z + (dz / d) * 124; const y = caoTrang(b.x, b.z)!; if (b.y < y) b.y = y; }
    this.earth.position.set(view.camera.position.x + 260, view.camera.position.y + 215, view.camera.position.z - 560); this.earth.rotation.set(0.35, time * 0.02, 0.2);
    // Cây lớn dần từ cành héo thành cây sáng, sau khi chơi tới chương trồng đa.
    const [ch, step] = this.w.state.rong.story, big = ch > CAY_DA.chuong ? 1 : ch === CAY_DA.chuong && step >= 5 ? 0.35 : 0;
    this.tree.visible = big > 0; this.tree.scale.setScalar(big + Math.sin(time * 0.8) * 0.006);
    this.cuoi.visible = ch >= TRUYEN.length; if (this.cuoi.visible) { this.cuoi.pose(0, 0); this.cuoi.rotation.y = Math.atan2(p.x - this.cuoi.position.x, p.z - this.cuoi.position.z); if (Math.hypot(p.x - this.cuoi.position.x, p.z - this.cuoi.position.z) < 26) this.cuoi.wave(time); }
    const got = this.w.state.rong.phaLe;
    this.stars.forEach((s, i) => { s.m.visible = !got.includes(i); s.m.scale.setScalar(1.5 + Math.sin(time * 2.4 + i) * 0.08); });
    for (const f of this.folk) {
      // Người sao nhún nhảy quanh chỗ mình, thấy khách thì đứng lại ngó.
      const m = f.m, q = Math.hypot(p.x - m.position.x, p.z - m.position.z); f.t += dt;
      if (q < 7) m.rotation.y = Math.atan2(p.x - m.position.x, p.z - m.position.z);
      else { f.a += dt * 0.22; const x = f.x + Math.sin(f.a) * 6, z = f.z + Math.cos(f.a * 1.3) * 6; m.rotation.y = Math.atan2(x - m.position.x, z - m.position.z); m.position.x = x; m.position.z = z; }
      const hop = Math.abs(Math.sin(f.t * 1.7)) * (q < 7 ? 0.35 : 1.1); m.position.y = caoTrang(m.position.x, m.position.z)! + hop; m.rotation.z = Math.sin(f.t * 1.7) * 0.12;
    }
    if (this.game) this.play(dt, time);
  }

  // ----- Bay -----
  private pilot(dt: number, time: number) {
    const f = this.fly!, { player, view, ui, sound } = this.w.d, r = this.rocket.position, before = f.t; f.t += dt;
    let burn = 0;
    if (f.at === 'dem') {
      const n = f.to === 'trang' ? 5 : 3;
      for (let k = 0; k < n; k++) if (before <= k + 0.01 && f.t > k + 0.01) { ui.big(String(n - k)); sound.tickTock(); }
      burn = T.MathUtils.clamp((f.t - n + 1.5) / 1.5, 0, 1) * 0.6;
      if (f.t > n) { ui.big('Phóng!'); sound.win(); f.at = 'len'; f.t = 0; }
    } else if (f.at === 'len' || f.at === 'cho') {
      if (before < 1.2 && f.t >= 1.2) ui.big('');
      burn = 1; f.y = 4.6 * f.t * f.t;
      if (f.at === 'len' && f.t > 6.4) { f.at = 'cho'; this.w.fade(f.to === 'trang' ? 'Bay lên Mặt Trăng' : 'Về Trái Đất', () => { f.at = 'dap'; f.t = 0; f.y = 85; f.base.set(...(f.to === 'trang' ? [BAI_DAP.x, caoTrang(BAI_DAP.x, BAI_DAP.z)! + 0.06, BAI_DAP.z] as const : [BE.x, this.pad, BE.z] as const)); this.puffs.length = 0; }); }
      if (f.at === 'cho') f.y = Math.min(f.y, 262);
    } else {
      const k = Math.min(1, f.t / 6.5); f.y = 85 * (1 - k) ** 2; burn = 0.75 * (1 - k * 0.5);
      if (k >= 1) return this.land();
    }
    r.set(f.base.x, f.base.y + f.y, f.base.z);
    if (burn && f.at !== 'dap') { r.x += Math.sin(time * 61) * 0.05 * burn; r.z += Math.cos(time * 53) * 0.05 * burn; }
    player.hold(r.x, r.y + 11, r.z, Math.PI); player.root.visible = false; view.distance = 38;
    this.fire.visible = burn > 0;
    for (let i = 0; i < 14; i++) { const a = i * 2.4, q = i < 4 ? 0.82 : 0.3 + (i % 3) * 0.3, s = burn * (0.75 + 0.35 * Math.sin(time * 40 + i * 2)); this.fire.setMatrixAt(i, M.compose(V.set(r.x + Math.cos(a) * q, r.y + 1.7, r.z + Math.sin(a) * q), Q.identity(), S.set(0.7 + s * 0.3, Math.max(0.01, s * (i % 3 ? 1.6 : 2.6)), 0.7 + s * 0.3))); }
    this.fire.instanceMatrix.needsUpdate = true;
    if (burn && this.puffs.length < 88 && Math.random() < dt * 50) { const a = Math.random() * 6.283, low = f.y < 14, q = low ? 7 + Math.random() * 6 : 0.6; this.puffs.push({ x: r.x, y: low ? f.base.y + 0.6 : r.y - 2, z: r.z, vx: Math.sin(a) * q, vz: Math.cos(a) * q, vy: low ? 0.8 : -9, t: 0 }); }
  }
  private vapor(dt: number) {
    this.smoke.visible = this.puffs.length > 0; if (!this.smoke.visible) return;
    this.puffs = this.puffs.filter((q) => { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = Math.exp(-1.1 * dt); q.vx *= k; q.vz *= k; q.vy *= k; return q.t < 4.5; });
    this.puffs.forEach((q, i) => this.smoke.setMatrixAt(i, M.compose(V.set(q.x, q.y, q.z), Q.identity(), S.setScalar(Math.max(0.01, (0.8 + q.t * 1.5) * Math.min(1, (4.5 - q.t) * 0.8))))));
    this.smoke.count = this.puffs.length; this.smoke.instanceMatrix.needsUpdate = true;
  }
  private land() {
    const f = this.fly!, { player, view, ui, sound, world } = this.w.d, x = f.base.x, z = f.to === 'trang' ? f.base.z + 6 : f.base.z - 13, y = f.to === 'trang' ? caoTrang(x, z)! : world.floor(x, z);
    this.rocket.position.copy(f.base); this.fire.visible = false; this.fly = null; this.puffs.length = 0;
    Object.assign(player.body, { x, y, z, vy: 0, speed: 0, heading: Math.PI, grounded: true }); player.pos.copy(player.body);
    player.busy = false; player.root.visible = true; view.distance = Math.min(f.far, 14); view.yaw = 0.35; view.pitch = 0.2;
    sound.win(); ui.toast(f.to === 'trang' ? 'Đáp xuống Mặt Trăng! Space nhảy cao gấp ba. Có xe tự hành ngay cạnh trạm.' : 'Về tới nhà rồi! Mùi khói bếp dễ chịu ghê.', 5);
  }
}
const STAR = new T.OctahedronGeometry(0.55, 0), GLOW = new T.MeshBasicMaterial({ color: '#ffe96a' }), TAIL = new T.ConeGeometry(0.42, 5, 8, 1, true).translate(0, 2.8, 0), TRAIL = new T.MeshBasicMaterial({ color: '#ffb84a', transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), RING = new T.RingGeometry(1.5, 1.9, 28).rotateX(-Math.PI / 2), MARK = new T.MeshBasicMaterial({ color: '#ffe96a', transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide });
