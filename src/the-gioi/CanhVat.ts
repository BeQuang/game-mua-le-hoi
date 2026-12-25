import * as T from 'three';
import { SEA } from '../data/the-gioi';
import { isWater } from '../shared/dia-hinh';
import { soloMesh } from '../world/DaiLuc';
import { Lua } from './Lua';
import type { TheGioi } from './TheGioi';

const PODS: [number, number][] = [[70, 170], [-80, 210], [190, 380], [-190, 420], [70, 540], [-60, 120], [330, 420]], M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
/** Cảnh sống động quanh thế giới: cá heo trong vịnh, khinh khí cầu ở đồi chè Mộc Châu, hoa đăng trên sông Hội An. */
export class CanhVat {
  readonly group = new T.Group();
  private fish: T.Mesh[] = [];
  private balloons: T.Mesh[] = [];
  private lanterns: T.InstancedMesh;
  /** Lửa khói trong miệng núi Thới Lới. */
  private crater = new Lua();
  /** Đàn voi thong thả quanh Hồ Lắk: bố, mẹ và hai voi con. */
  private herd = ['voi', 'voi', 'voi-con', 'voi-con'].map((m) => soloMesh(m));
  private pod = 0;
  private wait = 0;
  constructor(private w: TheGioi) {
    for (let i = 0; i < 5; i++) { const m = soloMesh('ca-heo'); m.rotation.order = 'YXZ'; m.visible = false; this.fish.push(m); }
    for (const c of ['#e6478f', '#2f8fd6', '#ffb02e', '#3f9f5a']) { const m = soloMesh('khinh-khi-cau', c); m.visible = false; this.balloons.push(m); }
    const one = soloMesh('hoa-dang', '#ffb3cf');
    this.lanterns = new T.InstancedMesh(one.geometry, one.material, 70); this.lanterns.frustumCulled = false; this.lanterns.visible = false;
    this.group.add(...this.fish, ...this.balloons, this.lanterns, this.crater.group, ...this.herd);
    this.crater.place(540, w.d.world.height(540, -1010) + 4, -1010); this.crater.group.scale.setScalar(8); this.crater.power = 0.7;
  }
  update(dt: number, time: number, night: number) {
    const p = this.w.d.player.pos, { sound } = this.w.d;
    if ((this.wait -= dt) <= 0) { this.wait = 3; const near = PODS.map(([x, z], i) => ({ i, d: Math.hypot(x - p.x, z - p.z) })).sort((a, b) => a.d - b.d)[0]; this.pod = near.d < 260 ? near.i : -1; }
    const pod = this.pod >= 0 ? PODS[this.pod] : null;
    this.fish.forEach((m, i) => {
      m.visible = !!pod;
      if (!pod) return;
      // Mỗi con bơi vòng tròn, cứ vài giây lại phóng lên khỏi mặt nước.
      const a = time * 0.22 + i * 0.16, r = 24 + (i % 3) * 2.2, x = pod[0] + Math.cos(a) * r, z = pod[1] + Math.sin(a) * r, t = ((time * 0.62 + i * 0.37) % 2.4) / 1, up = t < 1 ? Math.sin(t * Math.PI) : -0.35, tilt = t < 1 ? -Math.cos(t * Math.PI) * 0.95 : 0;
      m.position.set(x, SEA - 0.55 + up * 1.9, z); m.rotation.set(tilt, -a, 0);
      m.visible = isWater(x, z);
    });
    const hot = Math.hypot(p.x - 560, p.z + 640);
    this.crater.group.visible = hot < 700;
    this.crater.update(time * 0.35);
    // Lỡ rơi vào dung nham thì bị thổi bật ra ngoài.
    const b = this.w.d.player.body;
    if (hot < 13 && !this.w.driving && !this.w.d.player.chute && b.y < this.crater.group.position.y + 1.6) { b.vy = 17; b.grounded = false; b.x += 9; sound.boom(); this.w.d.ui.toast('Nóng quá nóng quá!', 2); }
    this.balloons.forEach((m, i) => { const a = time * 0.012 + i * 1.7, x = 215 + Math.cos(a) * (60 + i * 26), z = -310 + Math.sin(a) * (50 + i * 22); m.visible = night < 0.75 && Math.hypot(x - p.x, z - p.z) < 620; m.position.set(x, 58 + i * 11 + Math.sin(time * 0.25 + i * 2) * 5, z); m.rotation.y = a * 2; });
    const wild = Math.hypot(p.x + 655, p.z + 300) < 260;
    this.herd.forEach((m, i) => {
      m.visible = wild;
      if (!wild) return;
      // Đi một lúc lại dừng ăn cỏ; bước đi lắc lư.
      const t = time * 0.016 + Math.sin(time * 0.05) * 0.25, a = t - i * 0.13 - (i > 1 ? 0.02 : 0), r = 47 + (i % 2) * 3.4, x = -655 + Math.cos(a) * r, z = -300 + Math.sin(a) * r, go = 0.016 + Math.cos(time * 0.05) * 0.0125, sway = Math.sin(time * 2.6 + i) * Math.min(1, go * 60);
      m.position.set(x, this.w.d.world.height(x, z) + Math.abs(sway) * 0.05, z); m.rotation.set(sway * 0.02, -a, sway * 0.045);
    });
    const lit = night > 0.35 && Math.hypot(p.x - 211, p.z - 290) < 170;
    this.lanterns.visible = lit;
    if (lit) {
      for (let i = 0; i < 70; i++) { const t = (i / 70 + time * 0.0035) % 1, z = 254 + t * 76, x = 210.5 - Math.max(0, z - 292) * 0.14 + Math.sin(i * 12.9898) * 3 + Math.sin(time * 0.4 + i) * 0.25; this.lanterns.setMatrixAt(i, M.compose(P.set(x, SEA + 0.05 + Math.sin(time * 1.6 + i) * 0.03, z), Q.setFromAxisAngle(UP, i), S.setScalar(0.62 * Math.min(1, t * 12, (1 - t) * 12)))); }
      this.lanterns.instanceMatrix.needsUpdate = true;
    }
  }
}
