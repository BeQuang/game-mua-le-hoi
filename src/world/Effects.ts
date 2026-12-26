import * as T from 'three';
import { CAO_VU_TRU } from '../shared/mat-trang';
import type { Spot } from '../data/map-thu-nghiem';

const COLORS = ['#ff4d4d', '#ffd23f', '#59e3a7', '#6cb6ff', '#ff8ad4', '#ffffff'].map((c) => new T.Color(c));
const SPARKS = 90, BURSTS = 9, PETALS = 110, FLAMES = 34, STEAM = 14;

/** Chấm tròn mờ viền, dùng chung cho mọi hạt. */
const dot = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!, r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.45, '#fffc');
  r.addColorStop(1, '#fff0');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return new T.CanvasTexture(c);
})();

export function points(count: number, size: number, blending: T.Blending = T.AdditiveBlending) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3).fill(-999), 3));
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  const p = new T.Points(g, new T.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending, fog: false }));
  p.frustumCulled = false;
  return p;
}

interface Burst { life: number; origin: T.Vector3; speed: Float32Array; color: T.Color; rising: number }

/** Pháo hoa, cánh hoa rơi, lửa và hơi nước của nồi bánh. */
export class Effects {
  readonly group = new T.Group();
  onBoom = () => {};
  private sparks = points(SPARKS * BURSTS, 1.7);
  private petals = points(PETALS, 0.17, T.NormalBlending);
  private flames = points(FLAMES, 0.6);
  private steam = points(STEAM, 1.3, T.NormalBlending);
  private light = new T.PointLight('#ff8a3c', 0, 16, 1.6);
  private bursts: Burst[];
  private next = 0;
  /** Số giây pháo hoa còn bắn dồn dập. */
  private show = 0;
  private wait = 0;

  constructor(private pot: Spot, private potY: number) {
    this.bursts = Array.from({ length: BURSTS }, () => ({ life: 9, origin: new T.Vector3(), speed: new Float32Array(SPARKS * 3), color: COLORS[0], rising: 0 }));
    const c = this.petals.geometry.getAttribute('color');
    for (let i = 0; i < PETALS; i++) c.setXYZ(i, 1, i % 3 ? 0.55 : 0.75, i % 3 ? 0.7 : 0.25);
    this.steam.material.opacity = 0.3;
    this.light.position.set(pot.x, potY + 0.7, pot.z + 0.2);
    this.group.add(this.sparks, this.petals, this.flames, this.steam, this.light);
  }

  fireworks(seconds: number) { this.show = seconds; this.wait = 0; }
  stop() { this.show = 0; }

  /** fire: 0 đến 1; trickle: thỉnh thoảng vẫn bắn một quả sau giao thừa. */
  update(dt: number, time: number, center: T.Vector3, fire: number, boiling: boolean, trickle: boolean, night: number) {
    this.show = Math.max(0, this.show - dt);
    this.wait -= dt;
    if ((this.show > 0 || trickle) && this.wait <= 0) {
      this.launch(center);
      this.wait = this.show > 0 ? 0.28 + Math.random() * 0.5 : 3 + Math.random() * 4;
    }
    this.updateSparks(dt);

    this.petals.visible = center.y < CAO_VU_TRU; // trên Mặt Trăng không có hoa bay
    const p = this.petals.geometry.getAttribute('position');
    for (let i = 0; i < PETALS; i++) {
      const fall = (time * (0.5 + (i % 5) * 0.08) + i * 0.37) % 7;
      const wrap = (v: number, c: number) => c + ((((v - c) % 34) + 51) % 34) - 17;
      p.setXYZ(i, wrap(i * 7.31 + Math.sin(time * 0.8 + i) * 0.8 + time * 0.5, center.x), center.y + 6.2 - fall, wrap(i * 3.77 + Math.cos(time * 0.6 + i) * 0.8, center.z));
    }
    p.needsUpdate = true;
    this.petals.material.opacity = 1 - night * 0.45;

    const f = this.flames.geometry.getAttribute('position'), fc = this.flames.geometry.getAttribute('color');
    for (let i = 0; i < FLAMES; i++) {
      const t = (time * (1.4 + (i % 4) * 0.25) + i * 0.171) % 1, r = (1 - t) * 0.6 * (0.4 + fire * 0.6), a = i * 2.4;
      f.setXYZ(i, this.pot.x + Math.cos(a) * r, fire > 0.02 ? this.potY + 0.12 + t * (0.35 + fire * 0.75) : -999, this.pot.z + Math.sin(a) * r);
      fc.setXYZ(i, 1 - t * 0.3, (0.65 - t * 0.45) * (0.5 + fire / 2), 0.12 * (1 - t));
    }
    f.needsUpdate = fc.needsUpdate = true;
    this.light.intensity = fire * (15 + Math.sin(time * 13) * 2 + Math.sin(time * 7.7) * 2);

    const s = this.steam.geometry.getAttribute('position');
    for (let i = 0; i < STEAM; i++) {
      const t = (time * 0.35 + i / STEAM) % 1;
      s.setXYZ(i, this.pot.x + Math.sin(i * 2 + time) * 0.3 * (0.6 + t), boiling ? this.potY + 1.45 + t * 1.9 : -999, this.pot.z + Math.cos(i * 3 + time) * 0.3 * (0.6 + t));
    }
    s.needsUpdate = true;
  }

  private launch(center: T.Vector3) {
    const b = this.bursts[this.next];
    this.next = (this.next + 1) % BURSTS;
    b.life = 0;
    b.rising = 0.75;
    b.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    // Bắn phía sau đình, trong tầm nhìn từ sân.
    b.origin.set((Math.random() - 0.5) * 60 + center.x * 0.3, 19 + Math.random() * 12, -50 - Math.random() * 18);
    const ring = Math.random() < 0.3;
    for (let i = 0; i < SPARKS; i++) {
      const u = ring ? 0 : 1 - (2 * (i + 0.5)) / SPARKS, r = Math.sqrt(1 - u * u), a = i * 2.39996, v = 11 + (i % 3) * 1.6;
      b.speed.set([Math.cos(a) * r * v, (ring ? Math.sin(a) * 0.35 : u) * v, Math.sin(a) * r * v], i * 3);
    }
  }

  private updateSparks(dt: number) {
    const p = this.sparks.geometry.getAttribute('position'), c = this.sparks.geometry.getAttribute('color');
    this.bursts.forEach((b, n) => {
      const at = n * SPARKS;
      if (b.rising > 0) {
        b.rising -= dt;
        const k = Math.max(0, b.rising / 0.75);
        for (let i = 0; i < SPARKS; i++) { p.setXYZ(at + i, b.origin.x, i < 6 ? b.origin.y * (1 - k * k) - i * 0.5 : -999, b.origin.z); c.setXYZ(at + i, 1, 0.8, 0.5); }
        if (b.rising <= 0) this.onBoom();
        return;
      }
      if (b.life > 2.2) { if (b.life < 9) { b.life = 9; for (let i = 0; i < SPARKS; i++) p.setXYZ(at + i, 0, -999, 0); } return; }
      b.life += dt;
      const t = b.life, drag = (1 - Math.exp(-1.6 * t)) / 1.6, fade = Math.max(0, 1 - t / 2.1) ** 1.3;
      for (let i = 0; i < SPARKS; i++) {
        const v = b.speed, twinkle = t > 1 ? 0.5 + 0.5 * Math.sin(t * 40 + i * 9) : 1;
        p.setXYZ(at + i, b.origin.x + v[i * 3] * drag, b.origin.y + v[i * 3 + 1] * drag - 2.2 * t * t, b.origin.z + v[i * 3 + 2] * drag);
        c.setXYZ(at + i, b.color.r * fade * twinkle, b.color.g * fade * twinkle, b.color.b * fade * twinkle);
      }
    });
    p.needsUpdate = c.needsUpdate = true;
  }
}
