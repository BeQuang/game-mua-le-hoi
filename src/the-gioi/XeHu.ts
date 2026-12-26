import * as T from 'three';
import { Builder } from '../core/Builder';
import { Person } from '../entities/Person';
import { giaSua, satThuongRoi } from '../shared/hu-xe';
import { matNuoc } from '../shared/lut';
import { choNgoi, TIEM_SUA, type ChoSua } from '../shared/tiem-sua';
import type { Mark } from '../ban-do';
import type { Thing } from '../village/Village';
import type { DauChan } from '../world/DauChan';
import type { Xe } from '../world/XeCo';
import type { TheGioi } from './TheGioi';

const $ = (id: string) => document.getElementById(id)!;
/** Sửa tạm bên đường lên tới mức này, đủ để lái tới tiệm. */
const TAM_BO = 45, GIAY_VA = 4;

/** Xe móp, bốc khói, chết máy, chìm xuống nước; thợ sửa xe vỉa hè ở từng vùng. */
export class XeHu {
  readonly group = new T.Group();
  readonly tiem: (ChoSua & { tho: Person; do: T.Object3D })[] = [];
  /** Bể hạt khói, nước; `main.ts` gắn vào. */
  hat: DauChan | null = null;
  private khoi = 0;
  private donCho = 5;
  private va: { xe: Xe; con: number; x: number; z: number } | null = null;
  private bao = new WeakMap<Xe, number>();
  constructor(private w: TheGioi) {
    const { world } = w.d;
    for (const t of TIEM_SUA) {
      const c = choNgoi(t, world.collision); if (!c) continue;
      const tho = new Person({ top: '#3a5f8a', bottom: '#2b2f3a', hat: 'luoi-trai', hatColor: '#c8442e' }), do_ = quay(), y = world.height(c.x, c.z);
      do_.position.set(c.x, y, c.z); do_.rotation.y = c.ry; tho.position.set(c.x + Math.sin(c.ry) * 0.7, y, c.z + Math.cos(c.ry) * 0.7); tho.rotation.y = c.ry;
      world.collision.addCircle(c.x - Math.sin(c.ry) * 0.5, c.z - Math.cos(c.ry) * 0.5, 1.1, y + 2.4);
      this.group.add(do_, tho); this.tiem.push({ ...c, tho, do: do_ });
    }
    w.xe.onRot = (x) => this.toe(x);
  }

  /** Đang đua, đóng phim, chở người theo truyện: xe không được chết máy hay chìm mất, nếu không thì kẹt luôn. */
  private canGiu(x: Xe) { const w = this.w; return w.dua.active || w.vui.phim.busy || w.vui.loa.busy || !!w.vui.lieu.thi || w.truyen.giuXe(x); }

  /** Xe đang lái bị va. */
  tong(x: Xe, luc: number, px: number, pz: number) {
    if (!x.bietHu) return;
    const truoc = x.ben; x.hu(px, pz, luc, this.canGiu(x) ? 50 : 0); this.nhac(x, truoc);
    // Trúng xe khác đang đậu thì xe đó cũng móp và bị đẩy đi.
    const vat = this.w.d.world.collision.vaXe?.vat, kia = vat && this.w.xe.parked.find((q) => q.circle === vat && q !== x);
    if (kia && luc > 5) { const b = x.body, k = kia.body, dx = k.x - b.x, dz = k.z - b.z, l = Math.hypot(dx, dz) || 1, s = Math.sign(b.v || 1), nx = Math.sin(b.heading) * s, nz = Math.cos(b.heading) * s; kia.hu(px, pz, luc); kia.bixo((dx / l + nx) / 2, (dz / l + nz) / 2, luc, ((px - k.x) * nz - (pz - k.z) * nx) > 0 ? 1 : -1); }
  }
  /** Rơi từ trên cao xuống. */
  roi(x: Xe, luc: number) { const mat = satThuongRoi(x.id, luc); if (!mat) return; const truoc = x.ben, b = x.body; x.ben = Math.max(this.canGiu(x) ? 50 : 0, x.ben - mat); x.hu(b.x + Math.sin(b.heading) * x.spec.long, b.z + Math.cos(b.heading) * x.spec.long, 5.5, x.ben); this.nhac(x, truoc); }
  private nhac(x: Xe, truoc: number) {
    const { ui, sound } = this.w.d;
    if (truoc > 0 && x.ben <= 0) { sound.boom(); ui.toast('Xe chết máy rồi! Bấm F xuống xe, bấm E sửa tạm rồi lái tới tiệm.', 5); this.w.viec.quit(); } else if (truoc >= 40 && x.ben < 40) ui.toast('Xe hư nặng, chạy ì và lệch lái. Ghé tiệm có hình cờ lê trên bản đồ để sửa.', 4.5);
  }

  /** Nước bắn tung lúc xe lao xuống. */
  toe(x: Xe) { const b = x.body, xa = Math.hypot(b.x - this.w.d.player.pos.x, b.z - this.w.d.player.pos.z); if (xa > 120) return; this.hat?.toe(b.x, matNuoc(b.x, b.z), b.z, x.spec.long); this.w.d.sound.pour(); }

  /** Xe người chơi lao xuống nước. Trả về false nếu phải kéo lên bờ ngay để khỏi kẹt trò đang chơi. */
  rot(x: Xe): boolean {
    if (this.canGiu(x)) return false;
    const { ui } = this.w.d; x.rotNuoc(); this.toe(x); this.w.d.view.lac(0.5); this.w.viec.quit();
    if (x.spec.seat) ui.toast('Té xuống nước rồi! Xe đang chìm.', 3); else ui.toast('Xe rớt xuống nước! Bấm F để chui ra, xe sắp chìm.', 4);
    this.ghi(x, 100);
    return true;
  }
  /** Ra khỏi xe đang chìm: ngoi lên ngay bên hông xe. */
  thoat() {
    const x = this.w.driving, { player, world, sound, ui } = this.w.d; if (!x) return;
    const b = x.body, e = x.spec.half + 0.9, cho = [1, -1].map((s) => ({ x: b.x + Math.cos(b.heading) * e * s, z: b.z - Math.sin(b.heading) * e * s })).sort((a, c) => world.floor(c.x, c.z) - world.floor(a.x, a.z))[0];
    this.w.leave(cho); const p = player.body, mat = matNuoc(p.x, p.z); p.y = Math.max(world.floor(p.x, p.z), mat - 1.05); p.under = false; player.pos.copy(p); x.solid(true);
    this.hat?.dap(p.x, p.y, p.z, 9); sound.pour();
    ui.toast(this.w.state.rong.cars.includes(x.id) && this.w.gara.cuaMinh(x) ? 'Thoát ra rồi, bơi vào bờ thôi! Bấm G nhờ thợ vớt xe lên sau.' : 'Thoát ra rồi, bơi vào bờ thôi! Giữ X lặn xuống là thấy chiếc xe dưới đáy.', 5);
  }

  /** Nhớ độ hư của xe riêng để lần sau gọi ra vẫn vậy. */
  ghi(x: Xe, hu = 100 - x.ben) { if (!this.w.gara.cuaMinh(x) || Math.abs((this.w.state.rong.hong[x.id] ?? 0) - hu) < 1) return; this.w.send({ type: 'xe-hong', xe: x.id, hu: Math.max(0, Math.min(100, hu)) }); }

  /** Mục sửa xe trong bảng của tiệm và gara. */
  muc(x: Xe, xong: () => void) {
    const hu = Math.round(100 - x.ben), gia = giaSua(x.id, Math.min(99, hu)), w = this.w;
    return { text: `Sửa ${x.spec.name.toLowerCase()}`, note: hu ? `Đang hư ${hu}%. Nắn vỏ, thay đồ, sơn lại chỗ xước, chạy êm như mới` : 'Xe còn ngon, chưa cần sửa', tag: hu ? `${gia} xu` : 'Tốt', off: !hu, act: () => {
      if (!w.send({ type: 'sua-xe', xe: x.id, hu: Math.min(99, hu) })) { w.d.sound.bad(); return w.d.ui.toast('Chưa đủ xu. Xuống xe, bấm E sửa tạm rồi đi kiếm thêm.', 4); }
      x.sua(); w.d.sound.good(); w.d.ui.toast('Sửa xong! Xe láng coóng như mới.'); xong();
    } };
  }
  private mo(t: ChoSua) {
    const w = this.w, { ui } = w.d, x = this.gan(t);
    if (!x) return ui.toast('Thợ sửa xe: "Chạy xe lại đây tui coi cho!"', 3);
    w.picker(`Sửa xe ${t.ten}`, `Bạn có ${w.state.coins} xu.${w.duoi.thay ? ' Công an đang nhìn, sơn bây giờ cũng bị nhận ra.' : ''}`, [this.muc(x, () => this.mo(t)), w.gara.mucSon(x)]);
  }
  /** Chiếc xe đang đứng ở tiệm. */
  private gan(t: ChoSua) { const o = this.w.xe, d = (x: Xe) => Math.hypot(x.body.x - t.x, x.body.z - t.z); if (o.driving) return o.driving.bietHu ? o.driving : null; return o.parked.filter((x) => x.bietHu && !x.guard && !x.driver && x.chim < 0 && d(x) < 13).sort((a, b) => d(a) - d(b))[0] ?? null; }

  things(): Thing[] {
    const p = this.w.d.player.pos, out: Thing[] = [], lai = this.w.driving;
    for (const t of this.tiem) if (Math.hypot(t.x - p.x, t.z - p.z) < 13) out.push({ x: t.x, z: t.z, reach: lai ? 11 : 3.6, weight: 2, label: 'Sửa xe, sơn xe', act: () => this.mo(t) });
    if (lai || this.va || this.w.d.player.body.swim) return out;
    const x = this.w.xe.parked.filter((q) => q.bietHu && q.ben < 35 && q.chim < 0 && !q.guard && !q.driver && Math.hypot(q.body.x - p.x, q.body.z - p.z) < q.spec.long + 1.8).sort((a, b) => a.ben - b.ben)[0];
    if (x) out.push({ x: x.body.x, z: x.body.z, reach: x.spec.long + 1.8, label: `Sửa tạm ${x.spec.name.toLowerCase()}`, act: () => { this.va = { xe: x, con: GIAY_VA, x: p.x, z: p.z }; this.w.d.player.gesture = (q) => q.stoop(this.w.now); this.w.d.ui.toast('Đang vá tạm, đứng yên vài giây...', GIAY_VA); } });
    return out;
  }
  marks(open: boolean): Mark[] { const p = this.w.d.player.pos, x = this.w.driving; return this.tiem.filter((t) => open || Math.hypot(t.x - p.x, t.z - p.z) < 130 || (x && x.bietHu && x.ben < 40 && t === this.ganNhat)).map((t) => ({ x: t.x, z: t.z, kind: 'sua' as const, name: `Sửa xe ${t.ten}` })); }
  private get ganNhat() { const p = this.w.d.player.pos, d = (t: ChoSua) => Math.hypot(t.x - p.x, t.z - p.z); return this.tiem.reduce((a, b) => (d(a) < d(b) ? a : b)); }

  update(dt: number, time: number) {
    const w = this.w, { player, sound, ui, world, view } = w.d, p = player.pos, lai = w.driving, eye = view.camera.position;
    for (const t of this.tiem) { const d = Math.hypot(t.x - p.x, t.z - p.z); t.do.visible = d < 260; t.tho.visible = d < 90; if (d < 90) { t.tho.pose(0, 0); if (d < 26 && d > 4) t.tho.wave(time); } }
    if (this.va) {
      const v = this.va; v.con -= dt; if (Math.floor(v.con * 2.5) !== Math.floor((v.con + dt) * 2.5)) sound.wood();
      if (lai || Math.hypot(p.x - v.x, p.z - v.z) > 0.8 || player.teNga) { this.va = null; player.gesture = null; } else if (v.con <= 0) { v.xe.sua(TAM_BO); this.ghi(v.xe); this.va = null; player.gesture = null; sound.good(); ui.toast('Vá tạm xong, chạy được rồi! Ghé tiệm sửa cho đẹp.', 3.5); }
    }
    // Khói theo mức hư, bọt nước theo xe đang chìm.
    if ((this.khoi -= dt) <= 0) {
      this.khoi = 0.09;
      for (const x of [...w.xe.parked, ...w.xe.traffic.map((d) => d.xe)]) {
        const b = x.body; if ((x.ben >= 45 && x.chim < 0) || Math.abs(b.x - eye.x) + Math.abs(b.z - eye.z) > 150) continue;
        if (x.chim >= 0) { if (x.chim < 22 && Math.random() < (x.nuoc === 'noi' ? 0.35 : 0.8)) this.hat?.bot(b.x + (Math.random() - 0.5) * x.spec.half * 2, matNuoc(b.x, b.z) + 0.04, b.z + (Math.random() - 0.5) * x.spec.half * 2); continue; }
        if (x.ben <= 0) { const t = (this.bao.get(x) ?? time); this.bao.set(x, t); if (time - t > 45) continue; } else { this.bao.delete(x); if (Math.random() > (45 - x.ben) / 45 + 0.2) continue; }
        const m = x.spec.wheels && x.spec.half >= 0.7 ? x.spec.long * 0.68 : 0; this.hat?.khoi(b.x + Math.sin(b.heading) * m, b.y + (m ? 1 : 0.7), b.z + Math.cos(b.heading) * m, x.ben <= 0 ? 1 : (45 - x.ben) / 60, Math.sin(b.heading) * b.v * 0.3, Math.cos(b.heading) * b.v * 0.3);
      }
    }
    if (lai && lai.chim >= 0) { const b = lai.body, mat = matNuoc(b.x, b.z); if (lai.chim > (lai.spec.seat ? 0.7 : 1) && (b.y < mat - 1.45 || lai.spec.seat || lai.nuoc === 'day')) this.thoat(); }
    if ((this.donCho -= dt) <= 0) { this.donCho = 5; w.xe.don(p, (x) => w.truyen.giuXe(x)); if (lai && lai.chim < 0) this.ghi(lai); }
    const e = $('ben'); e.hidden = !lai || !lai.bietHu || lai.chim >= 0;
    if (lai && !e.hidden) { e.style.setProperty('--n', String(lai.ben / 100)); e.style.setProperty('--c', lai.ben > 60 ? '#8fe07a' : lai.ben > 30 ? '#ffc23d' : '#ff6f61'); }
    void world;
  }
}

/** Đồ nghề của thợ: ống bơm, thùng đồ, chồng lốp, dù che và tấm bảng viết tay. */
function quay() {
  const g = new T.Group(), b = new Builder(), lop = new T.TorusGeometry(0.3, 0.11, 8, 16).rotateX(Math.PI / 2);
  b.box('#c8442e', -0.7, 0.22, -0.2, 0.7, 0.44, 0.42).box('#8f2f20', -0.7, 0.47, -0.2, 0.74, 0.06, 0.46).box('#d9dde2', -0.7, 0.54, -0.2, 0.5, 0.05, 0.08);
  for (let i = 0; i < 4; i++) b.add(lop, i % 2 ? '#26272c' : '#33343a', { x: 0.85 + (i % 2) * 0.04, y: 0.11 + i * 0.2, z: -0.45 });
  b.tube('#e8b52e', 0.2, 0.4, -0.55, 0.06, 0.06, 0.8).box('#33343a', 0.2, 0.82, -0.55, 0.42, 0.05, 0.05).box('#33343a', 0.2, 0.03, -0.55, 0.4, 0.05, 0.16);
  b.tube('#e9e3d2', -0.05, 1.25, -0.9, 0.035, 0.035, 2.5).add(new T.ConeGeometry(1.7, 0.55, 8), '#2f7fd6', { x: -0.05, y: 2.55, z: -0.9 }).add(new T.ConeGeometry(0.75, 0.26, 8), '#f4efe2', { x: -0.05, y: 2.74, z: -0.9 });
  b.box('#7b5030', 1.25, 0.6, 0.35, 0.07, 1.2, 0.07);
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 256; c.height = 160;
  x.fillStyle = '#fff6dc'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#c8261c'; x.lineWidth = 10; x.strokeRect(6, 6, 244, 148); x.fillStyle = '#c8261c'; x.textAlign = 'center'; x.font = '800 62px "Be Vietnam Pro", "Segoe UI", sans-serif'; x.fillText('SỬA XE', 128, 78, 226); x.fillStyle = '#23407a'; x.font = '700 34px "Be Vietnam Pro", "Segoe UI", sans-serif'; x.fillText('BƠM VÁ · SƠN', 128, 126, 226);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const bang = new T.Mesh(new T.PlaneGeometry(1.25, 0.78), new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 })); bang.position.set(1.25, 1.4, 0.39);
  g.add(b.build(), bang); return g;
}
