import * as T from 'three';
import { ANH } from '../data/rong';
import { SEA } from '../data/the-gioi';
import type { TheGioi } from './TheGioi';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E, V = new T.Vector3();

/** Máy ảnh: phím C để mở, bấm chuột hoặc Enter để chụp. Ngắm trúng nơi nổi tiếng thì được ghi vào album. */
export class ChupAnh {
  on = false;
  /** Ảnh đã chụp trong lần chơi này. */
  readonly shots: { url: string; name: string }[] = [];
  private flash = 0;
  /** Vẽ một khung hình rồi trả về ảnh, do `main.ts` gắn vào. */
  shoot: () => string = () => '';
  /** Ảnh nhỏ cho bài đăng Buôn Làng. */
  nho: () => Promise<string> = async () => '';
  constructor(private w: TheGioi) { $('shutter').onclick = () => this.take(); $('camclose').onclick = () => this.toggle(false); }

  toggle(on = !this.on) {
    this.on = on;
    const v = this.w.d.view;
    v.first = on ? 50 : 0; this.w.d.input.free = false; v.pitch = on ? 0 : 0.36;
    this.w.d.player.root.visible = !on;
    document.body.classList.toggle('photo', on);
    $('camera').hidden = !on;
    if (on) this.w.d.sound.door(); else $('c').focus();
  }
  /** Nơi nổi tiếng đang nằm gọn trong khung ngắm. */
  private subject() {
    const cam = this.w.d.view.camera, eye = cam.position;
    return ANH.map((a) => { V.set(a.x, Math.max(SEA, this.w.d.world.height(a.x, a.z)) + a.y, a.z); const d = V.distanceTo(eye); V.project(cam); return { a, d, ok: d < a.far && V.z < 1 && Math.abs(V.x) < 0.62 && Math.abs(V.y) < 0.8 }; }).filter((q) => q.ok).sort((p, q) => p.d / p.a.far - q.d / q.a.far)[0]?.a;
  }
  take() {
    if (!this.on || this.flash > 0) return;
    const s = this.subject(), { sound, ui } = this.w.d, url = this.shoot();
    this.flash = 0.7;
    sound.shutter();
    this.shots.unshift({ url, name: s?.name ?? 'Ảnh tự do' });
    this.shots.length = Math.min(this.shots.length, 12);
    $<HTMLImageElement>('snap').src = url; $('snapname').textContent = s?.name ?? 'Ảnh tự do';
    const e = $('polaroid'); e.hidden = true; void e.offsetWidth; e.hidden = false;
    if (!s) return;
    if (this.w.send({ type: 'chup-anh', id: s.id })) { sound.win(); ui.toast(`Thêm vào album: ${s.name}! (${this.w.state.rong.photos.length}/${ANH.length})`, 4); }
    this.w.truyen.onPhoto(s.id);
  }
  update(dt: number) {
    if (this.flash > 0) this.flash -= dt;
    $('flash').style.opacity = String(Math.max(0, (this.flash - 0.35) * 2.6));
    if (!this.on) return;
    const s = this.subject(), text = s ? `${s.name}${this.w.state.rong.photos.includes(s.id) ? ' · đã có trong album' : ' · nơi nổi tiếng, chụp đi!'}` : 'Kéo chuột để ngắm, lăn chuột để phóng';
    if ($('aimname').textContent !== text) { $('aimname').textContent = text; $('camera').classList.toggle('lock', !!s); }
  }
}
