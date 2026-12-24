import * as T from 'three';
import { BEN_LAN, BOT, HOI, LONG_CUNG, NGOC, RUONG, VONG, VUC, XAC_TAU } from '../data/lan-bien';
import { SEA } from '../data/the-gioi';
import { Person } from '../entities/Person';
import { bigHeight, noise } from '../shared/dia-hinh';
import type { Thing } from '../village/Village';
import { soMesh, soloMesh } from '../world/DaiLuc';
import { hoop } from './chung';
import type { Place, TroNho } from './KhuVui';
import type { TheGioi } from './TheGioi';

const V = new T.Vector3(), W = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), CORAL = ['#ff6f61', '#ffb02e', '#e6478f', '#8a5fd0', '#2fb8a6', '#ff8a5a', '#f2e6c9'];
const put = (m: T.InstancedMesh, i: number, x: number, y: number, z: number, ry: number, s: number, rx = 0) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), S.setScalar(s)));
interface School { mesh: T.InstancedMesh; n: number; r: number; x: number; z: number; up: number; v: number; size: number; tall: number }

/** Vịnh Thuỷ Cung: lặn ngắm san hô, mò ngọc trai, bám cá voi, gặp Vua Thuỷ Tề và lướt qua vòng cùng rùa biển. */
export class LanBien implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [
    { name: 'Thuyền lặn Bãi Biển Nắng', note: 'Chở ra Vịnh Thuỷ Cung ngắm san hô, tìm ngọc trai', x: BEN_LAN.x, z: BEN_LAN.z },
    { name: 'Lướt cùng rùa biển', note: 'Dưới Vịnh Thuỷ Cung: 14 vòng bọt trong 75 giây', x: LONG_CUNG.x + 12, z: LONG_CUNG.z + 20, game: 'vong-bien' },
  ];
  /** Máy quay ở dưới mặt nước bao nhiêu mét. */
  deep = 0;
  air = 1;
  private sea = new T.Group();
  private boat = new Person({ outfit: 'ba-ba', top: '#ff8a3d', bottom: '#2b2b38', hat: 'non', scarf: 'ran' });
  private king = new Person({ outfit: 'ngu-than', top: '#1f9f8f', bottom: '#f5f1e6', accent: '#ffd23f', hat: 'khan', hatColor: '#ffd23f', beard: true });
  private guards = [0, 1].map(() => new Person({ outfit: 'ba-ba', top: '#2f6fd0', bottom: '#1f3f7a', hat: 'khan', hatColor: '#e6478f' }));
  private pearls: { m: T.Object3D; glow: T.Mesh; x: number; y: number; z: number }[] = [];
  private schools: School[] = [];
  private turtles: { m: T.Mesh; r: number; a: number; up: number; v: number }[] = [];
  private jellies: { m: T.Mesh; x: number; z: number; y: number; k: number }[] = [];
  private whale = soloMesh('ca-voi');
  private weeds: T.InstancedMesh;
  private bubbles = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#dff8ff', emissive: '#7fd0e8', emissiveIntensity: 0.4, transparent: true, opacity: 0.55, depthWrite: false }), 260);
  private breath: { x: number; y: number; z: number; s: number; t: number }[] = [];
  private roof: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private rays: T.Mesh[] = [];
  private riding = false;
  private warned = false;
  private bar = document.getElementById('hoi')!;
  private ring = hoop();
  private next = hoop();
  private guide = soloMesh('rua-bien');
  private game: { i: number; left: number; t: number } | null = null;
  private told = 0;

  constructor(private w: TheGioi) {
    const { world } = w.d, floor = (x: number, z: number) => bigHeight(x, z), item = (name: string, x: number, z: number, ry: number, s = 1, y = 0, tint?: string) => { const m = soloMesh(name, tint); m.position.set(x, floor(x, z) + y, z); m.rotation.y = ry; m.scale.setScalar(s); this.sea.add(m); return m; };
    this.boat.position.set(BEN_LAN.x, world.floor(BEN_LAN.x, BEN_LAN.z), BEN_LAN.z);
    this.group.add(this.boat, this.sea);
    item('long-cung', LONG_CUNG.x, LONG_CUNG.z - 4, 0); item('tau-dam', XAC_TAU.x, XAC_TAU.z, XAC_TAU.ry);
    world.collision.addBox(LONG_CUNG.x, LONG_CUNG.z - 4.5, 21, 12, 0, VUC.day + 13);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = LONG_CUNG.x + s * 5.5, z = LONG_CUNG.z + 9 + i * 5.5; item('cot-rong', x, z, i, 0.85); world.collision.addCircle(x, z, 0.7, VUC.day + 6); }
    this.king.scale.setScalar(1.3); this.king.position.set(LONG_CUNG.x, floor(LONG_CUNG.x, LONG_CUNG.z + 8), LONG_CUNG.z + 8);
    this.guards.forEach((g, i) => { const x = LONG_CUNG.x + (i ? 3.4 : -3.4); g.position.set(x, floor(x, LONG_CUNG.z + 9), LONG_CUNG.z + 9); });
    this.sea.add(this.king, ...this.guards);
    NGOC.forEach(([x, z], i) => {
      const y = floor(x, z), m = item(i === RUONG ? 'ruong-bau' : 'trai-ngoc', x, z, i * 1.7, i === RUONG ? 1.3 : 1.5, i === RUONG ? 0.7 : 0), glow = new T.Mesh(PEARL, i === RUONG ? GOLD : SHINE);
      glow.position.set(x, m.position.y + (i === RUONG ? 1.7 : 0.62), z); this.sea.add(glow);
      this.pearls.push({ m, glow, x, y, z });
    });
    // San hô mọc dày trên gò, rong theo đám, chừa sân trước Long Cung.
    const spots: [number, number, number, number][] = [], dice = (k: number) => { const q = Math.sin(k * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
    for (let k = 0; spots.length < 330 && k < 3000; k++) {
      const a = dice(k) * 6.283, r = Math.sqrt(dice(k + 0.31)) * (VUC.r - 10), x = VUC.x + Math.sin(a) * r, z = VUC.z + Math.cos(a) * r;
      if (Math.hypot(x - LONG_CUNG.x, z - LONG_CUNG.z) < LONG_CUNG.r - 3 || Math.hypot(x - XAC_TAU.x, z - XAC_TAU.z) < 11 || NGOC.some(([p, q]) => Math.hypot(x - p, z - q) < 2.2) || noise(x * 0.09, z * 0.09) < 0.36) continue;
      spots.push([x, floor(x, z), z, dice(k + 0.7)]);
    }
    const kinds: [string, number][] = [['san-ho-1', 80], ['san-ho-2', 60], ['san-ho-3', 60], ['da-bien', 36], ['sao-bien', 34]];
    let at = 0;
    for (const [name, n] of kinds) { const m = soMesh(name, n, (i) => (name === 'da-bien' ? '#ffffff' : CORAL[(i * 5 + (i >> 2)) % 7])); for (let i = 0; i < n; i++) { const [x, y, z, d] = spots[at++]; put(m, i, x, y - 0.08, z, d * 6.3, name === 'da-bien' ? 0.8 + d * 1.5 : name === 'sao-bien' ? 0.9 + d : 1 + d * 1.5); } this.sea.add(m); }
    this.weeds = soMesh('rong-bien', spots.length - at); this.weed = spots.slice(at); this.sea.add(this.weeds);
    const colors = [['#ffb02e', '#ffffff'], ['#4fc3ff', '#8fe0ff'], ['#ff6f61', '#ffd23f'], ['#c9d6e2', '#aebfd0'], ['#8a5fd0', '#ffd23f'], ['#6fe07a', '#d9fff4']];
    colors.forEach((c, i) => { const n = i === 3 ? 46 : 18, a = i * 1.05, m = soMesh('ca-thon', n, (k) => c[k % 2]); this.schools.push({ mesh: m, n, x: VUC.x + Math.sin(a) * 34, z: VUC.z + Math.cos(a) * 34, r: i === 3 ? 13 : 5 + i, up: 3 + (i % 3) * 2.4, v: (i % 2 ? -1 : 1) * (0.34 + i * 0.03), size: i === 3 ? 0.9 : 0.5 + (i % 3) * 0.28, tall: i === 3 ? 4 : 1.4 }); this.sea.add(m); });
    for (let i = 0; i < 4; i++) { const m = soloMesh('rua-bien'); this.turtles.push({ m, r: 24 + i * 12, a: i * 1.7, up: 6 + (i % 3) * 3, v: 0.05 + i * 0.006 }); this.sea.add(m); }
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 20 + (i % 5) * 12, m = soloMesh('sua', ['#ff9fd0', '#9fd0ff', '#d9b3ff'][i % 3]); this.jellies.push({ m, x: VUC.x + Math.sin(a) * r, z: VUC.z + Math.cos(a) * r, y: -5 - (i % 4) * 2.4, k: i }); this.sea.add(m); }
    this.sea.add(this.whale, this.guide, this.ring, this.next, this.bubbles);
    this.bubbles.frustumCulled = false;
    // Mặt nước nhìn từ dưới lên: sáng loá ở trên đầu, tối dần ra xa.
    this.roof = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uLight: { value: 1 }, uSea: { value: new T.Color() } }, vertexShader: 'varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uLight; uniform vec3 uSea; varying vec3 vAt; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main() { vec2 p = vAt.xz; float a = n(p * 0.55 + uTime * 0.4) + n(p * 1.3 - uTime * 0.5) * 0.5, web = 1.0 - smoothstep(0.0, 0.16, abs(a - 0.75)), far = smoothstep(6.0, 60.0, distance(cameraPosition, vAt)); vec3 c = mix(uSea * 1.5 + 0.12 * uLight, vec3(0.85, 1.0, 1.0) * uLight, web * 0.6); gl_FragColor = vec4(mix(c, uSea, far), 1.0);
        #include <colorspace_fragment>
        }` }));
    this.roof.position.y = SEA - 0.05; this.sea.add(this.roof);
    const c = document.createElement('canvas'), x = c.getContext('2d')!;
    c.width = 32; c.height = 64;
    for (let i = 0; i < 32; i++) { const q = x.createLinearGradient(0, 0, 0, 64), k = Math.sin((i / 31) * Math.PI) ** 2; q.addColorStop(0, `rgba(255,255,255,${k})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(i, 0, 1, 64); }
    const beam = new T.MeshBasicMaterial({ color: '#bff4ff', map: new T.CanvasTexture(c), transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(3 + (i % 4) * 1.6, 22).translate(0, -11, 0), beam); this.rays.push(m); this.sea.add(m); }
    this.sea.visible = this.ring.visible = this.next.visible = false;
    // Đồ dưới đáy nằm trong nước đục, không cần đổ bóng.
    this.sea.traverse((o) => { o.castShadow = false; });
  }
  private weed: [number, number, number, number][];
  get busy() { return this.riding; }
  private get inside() { const p = this.w.d.player.pos; return Math.hypot(p.x - VUC.x, p.z - VUC.z) < VUC.r + 6; }

  things(): Thing[] {
    const { player, ui } = this.w.d, p = player.pos, out: Thing[] = [], near = (x: number, y: number, z: number, r: number) => Math.hypot(p.x - x, p.y - y, p.z - z) < r;
    if (this.w.driving) return out;
    if (Math.hypot(p.x - BEN_LAN.x, p.z - BEN_LAN.z) < 4) out.push({ x: BEN_LAN.x, z: BEN_LAN.z, reach: 4, weight: 2, label: 'Đi thuyền ra điểm lặn', act: () => ui.say('Anh Sáu Lặn', ['Dưới Vịnh Thuỷ Cung có mười hai con trai ngậm ngọc với một rương báu trong xác tàu. Xuống đó nhớ canh hơi thở nha!', 'Bấm X để lặn xuống, Space để ngoi lên, giữ Shift bơi nhanh. Thấy cột bọt khí thì chui vô mà thở.'], () => this.w.fade('Ra Vịnh Thuỷ Cung', () => this.w.warp(VUC.x + 4, VUC.z + 16, Math.PI))) });
    if (!player.body.swim || !this.inside) return out;
    if (!player.body.under) { out.push({ x: p.x, z: p.z, reach: 2, label: 'Gọi thuyền về bờ', act: () => this.w.fade('Về Bãi Biển Nắng', () => this.w.warp(BEN_LAN.x + 2, BEN_LAN.z, 0)) }); return out; }
    this.pearls.forEach((q, i) => { if (!this.w.state.rong.ngoc.includes(i) && near(q.x, q.y + 0.6, q.z, 3)) out.push({ x: q.x, z: q.z, reach: 3, weight: 3, label: i === RUONG ? 'Mở rương báu' : 'Lấy ngọc trai', act: () => this.open(i) }); });
    if (near(this.king.position.x, this.king.position.y, this.king.position.z, 5)) out.push({ x: this.king.position.x, z: this.king.position.z, reach: 5, weight: 2, label: 'Yết kiến Vua Thuỷ Tề', act: () => this.audience() });
    const g = this.guide.position;
    if (!this.game && near(g.x, g.y, g.z, 5)) out.push({ x: g.x, z: g.z, reach: 5, weight: 2, label: 'Lướt cùng rùa biển', act: () => this.start() });
    if (!this.game && near(this.whale.position.x, this.whale.position.y, this.whale.position.z, 9)) out.push({ x: p.x, z: p.z, reach: 2, label: 'Bám lưng cá voi', act: () => { this.riding = player.busy = true; this.w.d.sound.pour(); ui.toast('Ôm chặt nha! Cá voi thở giùm bạn luôn. Bấm E để buông ra.', 4); } });
    return out;
  }
  hook() {
    if (!this.riding) return false;
    const { player } = this.w.d;
    this.riding = player.busy = false;
    Object.assign(player.body, { swim: true, under: true, vy: 0 });
    return true;
  }
  private open(i: number) {
    const { sound, ui } = this.w.d, before = this.w.state.coins;
    if (!this.w.send({ type: 'mo-ngoc', i })) return;
    const n = this.w.state.rong.ngoc.length;
    sound.win();
    ui.toast(`${i === RUONG ? 'Rương báu trong xác tàu!' : 'Một viên ngọc trai!'} +${this.w.state.coins - before} xu · Kho báu đáy biển ${n}/${NGOC.length}${n === NGOC.length ? '. Tìm đủ hết rồi, về gặp Vua Thuỷ Tề đi!' : ''}`, 4.5);
  }
  private audience() {
    const { ui, player } = this.w.d, got = this.w.state.rong.ngoc, left = NGOC.map(([x, z], i) => ({ x, z, i, d: Math.hypot(x - player.pos.x, z - player.pos.z) })).filter((q) => !got.includes(q.i)).sort((a, b) => a.d - b.d);
    if (!left.length) return ui.say('Vua Thuỷ Tề', ['Mười ba báu vật đã đủ. Trẫm nể khách trên bờ lắm!', 'Con gái út của trẫm xin theo khách đi xem hội. Nó lặn cả ngày không cần thở đâu.']);
    const q = left[0], dx = q.x - player.pos.x, dz = q.z - player.pos.z, way = `${Math.abs(dz) > Math.abs(dx) * 0.4 ? (dz < 0 ? 'bắc' : 'nam') : ''}${Math.abs(dx) > Math.abs(dz) * 0.4 ? (dx < 0 ? ' tây' : ' đông') : ''}`.trim();
    const hello = this.told++ ? [] : ['Khách trên bờ xuống chơi đó hả? Trẫm là Vua Thuỷ Tề, coi sóc cái vịnh này đã ngàn năm.', 'Bọn trai trong vịnh ngậm mười hai viên ngọc, thêm cái rương của ông thuyền trưởng xui xẻo. Lấy được thì cứ giữ.'];
    ui.say('Vua Thuỷ Tề', [...hello, `Còn ${left.length} món chưa ai lấy. Món gần đây nhất ở phía ${way}, chừng ${Math.round(q.d)} mét.`]);
  }
  private start() { this.game = { i: 0, left: 75, t: 0 }; this.w.d.sound.win(); this.w.d.ui.toast('Bơi xuyên qua từng vòng bọt vàng. Mỗi vòng cho thêm hơi!', 4); }
  private finish() {
    const g = this.game!, old = this.w.state.rong.games['vong-bien'] ?? 0, before = this.w.state.coins;
    this.game = null; this.ring.visible = this.next.visible = false;
    if (g.i) this.w.send({ type: 'tro-choi', id: 'vong-bien', score: g.i });
    this.w.reward(`Lướt qua ${g.i}/${VONG.length} vòng`, this.w.state.coins - before, g.i > old ? 'Kỷ lục mới!' : `Kỷ lục: ${old}`);
  }
  hud(): string | null { const g = this.game; return g ? `Lướt cùng rùa · vòng ${g.i}/${VONG.length} · còn ${Math.ceil(g.left)}s` : this.riding ? 'Đang bám cá voi · E để buông' : null; }

  update(dt: number, time: number, night: number) {
    const { player, world, view, ui, sound } = this.w.d, b = player.body, p = player.pos, under = this.riding || !!b.under;
    const land = Math.hypot(p.x - BEN_LAN.x, p.z - BEN_LAN.z);
    this.boat.visible = land < 90;
    if (this.boat.visible) { this.boat.pose(0, 0); this.boat.rotation.y = Math.atan2(p.x - BEN_LAN.x, p.z - BEN_LAN.z); if (land > 3 && land < 22) this.boat.wave(time); }
    world.diving = under; world.land.reach = under ? 0.12 : this.reach;
    if (!under) this.reach = world.land.reach;
    this.deep = under ? Math.max(0.1, SEA - view.camera.position.y) : 0;
    // Hơi thở: xuống nước thì vơi dần, vào cột bọt khí hoặc ngoi lên thì đầy lại.
    const fishy = player.gift.swim >= 2.5, column = under && BOT.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.8);
    this.air = Math.max(0, Math.min(1, this.air + (!under || this.riding || column || fishy ? dt * 0.55 : -dt / (HOI * Math.min(1.8, player.gift.swim)))));
    if (this.air < 0.25 && !this.warned) { this.warned = true; sound.bad(); ui.toast('Sắp hết hơi! Giữ Space để ngoi lên, hoặc tìm cột bọt khí.', 3); }
    if (this.air > 0.5) this.warned = false;
    if (this.air <= 0) player.gasp = true;
    if (player.gasp && (!under || column)) { player.gasp = false; if (!under) ui.toast('Phù! Suýt nữa thì uống nước biển.', 2); }
    this.bar.hidden = !under && this.air > 0.99;
    this.bar.style.setProperty('--n', String(this.air)); this.bar.classList.toggle('low', this.air < 0.25);
    if (this.breath.length < 30 && under && Math.random() < dt * (b.speed > 0 ? 7 : 3)) this.breath.push({ x: p.x + Math.random() * 0.3 - 0.15, y: p.y + 1.1, z: p.z + Math.random() * 0.3 - 0.15, s: 0.04 + Math.random() * 0.07, t: 0 });
    this.sea.visible = (under || !!b.swim) && Math.hypot(p.x - VUC.x, p.z - VUC.z) < VUC.r + 60;
    if (!this.sea.visible) { this.breath.length = 0; if (this.game) this.finish(); return; }
    this.live(dt, time, under, night);
    if (this.riding) { const w = this.whale; player.hold(w.position.x - Math.sin(w.rotation.y) * 0.5, w.position.y + 1.5, w.position.z - Math.cos(w.rotation.y) * 0.5, w.rotation.y, true); b.swim = true; }
    const g = this.game;
    this.ring.visible = !!g; this.next.visible = !!g && g.i + 1 < VONG.length;
    if (g) {
      g.left -= dt; g.t += dt;
      const at = (i: number) => W.set(VONG[i][0], SEA - VONG[i][2], VONG[i][1]);
      for (const [m, i] of [[this.ring, g.i], [this.next, g.i + 1]] as const) if (i < VONG.length) { const a = VONG[Math.max(0, i - 1)], c = VONG[Math.min(VONG.length - 1, i + 1)]; m.position.copy(at(i)); m.rotation.y = Math.atan2(c[0] - a[0], c[1] - a[1]); m.scale.setScalar(i === g.i ? 0.72 + Math.sin(time * 4) * 0.03 : 0.5); }
      if (at(g.i).distanceTo(V.set(p.x, p.y + 0.9, p.z)) < 3.4) { g.i++; g.left += 1; this.air = Math.min(1, this.air + 0.3); sound.coin(); }
      if (g.i >= VONG.length || g.left <= 0) this.finish();
    }
  }
  private reach = 1;
  /** Cá, rùa, sứa, rong, bọt khí. */
  private live(dt: number, time: number, under: boolean, night: number) {
    const p = this.w.d.player.pos, cam = this.w.d.view.camera.position;
    this.roof.visible = under; this.roof.position.x = cam.x; this.roof.position.z = cam.z;
    this.roof.material.uniforms.uTime.value = time; this.roof.material.uniforms.uLight.value = 1 - night * 0.75;
    this.roof.material.uniforms.uSea.value.set('#2aa3bd').lerp(DARK, Math.min(1, this.deep / 22)).multiplyScalar(1 - night * 0.62);
    this.rays.forEach((m, i) => { m.visible = under && night < 0.7; const a = i * 2.4, r = 6 + (i % 4) * 7; m.position.set(Math.round(cam.x / 40) * 40 + Math.sin(a) * r * 1.4, SEA, Math.round(cam.z / 40) * 40 + Math.cos(a) * r * 1.4); m.rotation.set(0, Math.atan2(cam.x - m.position.x, cam.z - m.position.z), 0.22 + Math.sin(time * 0.3 + i) * 0.05, 'YXZ'); });
    for (const s of this.schools) {
      // Cả đàn lượn vòng quanh một điểm trôi chậm, thấy người thì dạt ra.
      const cx = s.x + Math.sin(time * 0.05 + s.r) * 12, cz = s.z + Math.cos(time * 0.043 + s.r) * 12, base = Math.max(bigHeight(cx, cz), -19) + s.up;
      for (let i = 0; i < s.n; i++) {
        const a = time * s.v + (i / s.n) * (s.n > 30 ? 6.283 : 2.2) + Math.sin(i * 7.1) * 0.12, r = s.r + Math.sin(i * 12.9 + time * 0.4) * s.r * 0.22, f = Math.sign(s.v);
        let x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; const y = Math.min(SEA - 1, base + Math.sin(i * 4.7 + time * 0.6) * s.tall), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz, y - p.y - 0.8) || 1;
        if (d < 3.5) { x += (dx / d) * (3.5 - d); z += (dz / d) * (3.5 - d); }
        put(s.mesh, i, x, y, z, a + (f * Math.PI) / 2 + Math.sin(time * 9 + i * 2) * 0.16, s.size * (0.8 + (i % 4) * 0.12));
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    }
    this.weed.forEach(([x, y, z, d], i) => put(this.weeds, i, x, y - 0.05, z, d * 6.3, 0.8 + d * 0.9, Math.sin(time * 0.9 + x * 0.3 + z * 0.2) * 0.13)); this.weeds.instanceMatrix.needsUpdate = true;
    for (const t of this.turtles) { const a = t.a + time * t.v, x = VUC.x + Math.sin(a) * t.r, z = VUC.z + Math.cos(a) * t.r; t.m.position.set(x, Math.max(bigHeight(x, z) + 1.5, SEA - t.up + Math.sin(time * 0.4 + t.a) * 1.6), z); t.m.rotation.set(Math.cos(time * 0.4 + t.a) * -0.12, a + Math.PI / 2, Math.sin(time * 1.6 + t.a) * 0.12); }
    for (const j of this.jellies) { const pulse = Math.sin(time * 2 + j.k); j.m.position.set(j.x + Math.sin(time * 0.1 + j.k) * 4, Math.max(bigHeight(j.x, j.z) + 2.5, j.y) + pulse * 0.25, j.z + Math.cos(time * 0.12 + j.k) * 4); j.m.scale.set(0.8 + pulse * 0.07, 0.8 - pulse * 0.09, 0.8 + pulse * 0.07); }
    { const a = time * 0.085, r = 58, w = this.whale; w.position.set(VUC.x + Math.sin(a) * r, -7.4 + Math.sin(time * 0.2) * 1.6, VUC.z + Math.cos(a) * r); w.rotation.set(-Math.cos(time * 0.2) * 0.09, a + Math.PI / 2, Math.sin(time * 0.3) * 0.08, 'YXZ'); }
    { const g = this.game, m = this.guide.position, q = VONG[Math.min(VONG.length - 1, g?.i ?? 0)]; if (g) { W.set(q[0], SEA - q[2], q[1]).sub(m); const l = W.length(); if (l > 0.5) { m.addScaledVector(W, Math.min(1, (dt * 6) / l)); this.guide.rotation.y = Math.atan2(W.x, W.z); } } else { m.set(LONG_CUNG.x + 12, bigHeight(LONG_CUNG.x + 12, LONG_CUNG.z + 20) + 2.2 + Math.sin(time) * 0.2, LONG_CUNG.z + 20); this.guide.rotation.y = -2.2 + Math.sin(time * 0.5) * 0.3; } }
    const got = this.w.state.rong.ngoc;
    this.pearls.forEach((q, i) => { const mine = got.includes(i); q.glow.visible = !mine; if (i === RUONG) q.m.visible = !mine; if (!mine) q.glow.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.18); });
    for (const f of [this.king, ...this.guards]) { f.pose(0, 0); if (f === this.king) f.rotation.y = Math.atan2(p.x - f.position.x, p.z - f.position.z); }
    let n = 0;
    BOT.forEach(([x, z], k) => { const y0 = bigHeight(x, z), h = SEA - y0; for (let i = 0; i < 44; i++) { const t = (time * 0.13 + i / 44 + k * 0.2) % 1, a = i * 2.4 + t * 5; put(this.bubbles, n++, x + Math.sin(a) * (0.35 + t * 0.9), y0 + t * h, z + Math.cos(a) * (0.35 + t * 0.9), 0, 0.09 + (i % 5) * 0.035 + t * 0.1); } });
    this.breath = this.breath.filter((q) => (q.y += dt * 2.2, q.t += dt, q.y < SEA && q.t < 6));
    for (const q of this.breath) put(this.bubbles, n++, q.x + Math.sin(q.t * 5 + q.s * 90) * 0.1, q.y, q.z, 0, q.s * (1 + q.t * 0.3));
    this.bubbles.count = n; this.bubbles.instanceMatrix.needsUpdate = true;
  }
}
const DARK = new T.Color('#0b4a78'), PEARL = new T.SphereGeometry(0.2, 14, 10), SHINE = new T.MeshBasicMaterial({ color: '#fff6fb' }), GOLD = new T.MeshBasicMaterial({ color: '#ffd23f' });
