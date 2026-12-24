import * as T from 'three';
import { chonThoiTiet, thoiTietOf, type ThoiTietId } from '../data/thoi-tiet';
import { regionAt } from '../data/the-gioi';

const DROPS = 3200, BOX = new T.Vector3(46, 24, 46);

/** Thời tiết đổi vài phút một lần: mây kéo tới, mưa rơi quanh máy quay, sấm chớp, sương mù. */
export class ThoiTiet {
  readonly group = new T.Group();
  now: ThoiTietId = 'nang';
  /** Mức hiện tại, đổi từ từ. */
  readonly level = { may: 0, mua: 0, suong: 0 };
  /** Chớp sáng, tắt dần. */
  flash = 0;
  /** Cốt truyện hoặc người chơi giữ nguyên một kiểu thời tiết. */
  hold: ThoiTietId | null = null;
  private left = 150;
  private bolt = 6;
  private rain: T.LineSegments<T.BufferGeometry, T.ShaderMaterial>;
  /** Tuyết rơi quanh Đỉnh Tuyết. */
  private snow: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private flakes = 0;
  onThunder = (_far: number) => {};

  constructor() {
    const p = new Float32Array(DROPS * 6), end = new Float32Array(DROPS * 2);
    for (let i = 0; i < DROPS; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)).setAttribute('end', new T.BufferAttribute(end, 1));
    this.rain = new T.LineSegments(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, eye: { value: new T.Vector3() }, box: { value: BOX }, k: { value: 0 }, color: { value: new T.Color('#dbe9f5') } },
      vertexShader: `attribute float end; uniform float time, k; uniform vec3 eye, box; varying float a;
        void main() { vec3 fall = vec3(3.5, -27.0, 1.5); vec3 p = position * box + fall * time; p = mod(p - eye + box * 0.5, box) - box * 0.5 + eye; p -= fall * 0.04 * end;
          a = (1.0 - end * 0.8) * step(fract(position.x * 91.7 + position.z * 37.1), k); vec4 v = viewMatrix * vec4(p, 1.0); a *= smoothstep(1.0, 4.0, -v.z); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'uniform vec3 color; varying float a; void main() { if (a < 0.01) discard; gl_FragColor = vec4(color, a * 0.6); }',
    }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    const f = new Float32Array(1500 * 3).map(() => Math.random());
    this.snow = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(f, 3)), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, eye: { value: new T.Vector3() }, box: { value: BOX }, k: { value: 0 } },
      vertexShader: `uniform float time, k; uniform vec3 eye, box; varying float a; void main() { vec3 p = position * box + vec3(sin(time * 0.7 + position.y * 40.0) * 1.2, -2.4 * time, cos(time * 0.5 + position.x * 40.0) * 1.2 + time * 0.6); p = mod(p - eye + box * 0.5, box) - box * 0.5 + eye; vec4 v = viewMatrix * vec4(p, 1.0); a = k * smoothstep(1.0, 4.0, -v.z) * smoothstep(24.0, 14.0, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = (38.0 + position.x * 40.0) / -v.z; }`,
      fragmentShader: 'varying float a; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.0, 1.0, 1.0, a * smoothstep(1.0, 0.4, r)); }',
    }));
    this.snow.frustumCulled = false; this.snow.visible = false;
    this.group.add(this.rain, this.snow);
  }
  get name() { return thoiTietOf(this.hold ?? this.now).name; }
  set(id: ThoiTietId, minutes = 3) { this.now = id; this.left = minutes * 60; }

  update(dt: number, eye: T.Vector3, at: T.Vector3, indoor: boolean, night: number) {
    if ((this.left -= dt) <= 0) { this.now = chonThoiTiet(regionAt(at.x, at.z)?.id, Math.random(), this.now); this.left = 110 + Math.random() * 130; }
    const t = thoiTietOf(this.hold ?? this.now), k = 1 - Math.exp(-0.22 * dt), l = this.level;
    for (const q of ['may', 'mua', 'suong'] as const) l[q] += (t[q] - l[q]) * k;
    this.flash = Math.max(0, this.flash - dt * 4.5);
    if (t.set && l.mua > 0.5 && (this.bolt -= dt) <= 0) { this.bolt = 5 + Math.random() * 11; this.flash = 0.7 + Math.random() * 0.5; const far = 0.3 + Math.random() * 2; setTimeout(() => this.onThunder(far), far * 900); }
    const u = this.rain.material.uniforms;
    u.time.value = (u.time.value + dt) % 1000;
    u.eye.value.copy(eye);
    u.k.value = l.mua;
    u.color.value.set('#dbe9f5').multiplyScalar(1 - night * 0.45 + this.flash * 0.5);
    const cold = regionAt(at.x, at.z)?.id === 'dinh-tuyet' && !indoor, s = this.snow.material.uniforms;
    this.flakes += ((cold ? 0.35 + l.may * 0.65 : 0) - this.flakes) * (1 - Math.exp(-0.8 * dt));
    this.snow.visible = this.flakes > 0.02; s.k.value = this.flakes; s.time.value = u.time.value; s.eye.value.copy(eye);
    this.rain.visible = l.mua > 0.03 && !indoor && !cold;
  }
}
