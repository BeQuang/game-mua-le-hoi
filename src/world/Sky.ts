import * as T from 'three';
import { Builder } from '../core/Builder';

const DAY = { sky: '#c8e8f2', zenith: '#4aa3dc', cloud: '#ffffff', water: '#ffffff', sun: '#ffefd0', power: 3.1, top: '#cfe8ff', ground: '#a79f78', fill: 1.4 };
const DUSK = { sky: '#ffb98a', zenith: '#6f7fc4', cloud: '#ffc4a4', water: '#f2b9a0', sun: '#ffb070', power: 1.9, top: '#ffd9c0', ground: '#7d6a55', fill: 1.15 };
const NIGHT = { sky: '#1b2550', zenith: '#080d26', cloud: '#2c3a6e', water: '#2d3f78', sun: '#93a9ff', power: 0.8, top: '#7488d8', ground: '#3a3c5c', fill: 2.1 };

/** Bầu trời đổi dần từ ngày (0) qua chiều (0,5) sang đêm (1), theo tiến độ mùa hội. */
export class Sky {
  readonly group = new T.Group();
  readonly sun = new T.DirectionalLight();
  night = 0;
  target = 0;
  /** Thời tiết: mây che (0 tới 1), sương mù và chớp sáng. */
  gloom = 0;
  haze = 0;
  flash = 0;
  /** Máy quay đang ở dưới mặt nước bao nhiêu mét; 0 là trên bờ. */
  deep = 0;
  /** Đang ở ngoài không gian: trời đen, sao sáng, không mây. */
  space = false;
  /** Đang ở trong Hang Sơn Đoòng. */
  hang = false;
  /** Trong Nhà Ma: gần như tối hẳn, chỉ thấy nhờ đèn pin và nến. */
  toi = false;
  private hemi = new T.HemisphereLight();
  /** Màu sáng chung cho mặt nước và màu chân trời để nước phản chiếu. */
  readonly light = new T.Color();
  get horizon() { return this.background; }
  private zenith = new T.Color();
  private glow = new T.Color();
  private clouds: T.Mesh[] = [];
  private vapor = new T.MeshLambertMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.94 });
  private dome: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
  private stars: T.Points;
  private san = new T.Vector3();
  private lamp = new T.PointLight('#ffb35c', 0, 26, 1.4);
  private offset = new T.Vector3(35, 60, 30);
  private background = new T.Color();
  private a = new T.Color();
  private b = new T.Color();

  constructor(scene: T.Scene, plazaY: number) {
    scene.background = this.background;
    scene.fog = new T.Fog(this.background, 110, 560);
    const s = this.sun.shadow;
    this.sun.castShadow = true;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 150 });
    s.bias = -0.0007;
    s.normalBias = 0.06;
    const p: number[] = [];
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996, h = 0.08 + 0.9 * Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1), r = Math.sqrt(1 - h * h);
      p.push(Math.cos(a) * r * 900, h * 900, Math.sin(a) * r * 900);
    }
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3));
    this.stars = new T.Points(g, new T.PointsMaterial({ color: '#fff6d8', size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    // Không vẽ trăng: giao thừa là đêm cuối tháng âm, trời tối như đêm ba mươi.
    this.san.set(0, plazaY + 5, 0); this.lamp.position.copy(this.san);
    this.dome = new T.Mesh(new T.SphereGeometry(330, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { low: { value: this.background }, high: { value: this.zenith }, glow: { value: this.glow }, sun: { value: this.offset.clone().normalize() } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 low, high, glow, sun; varying vec3 vDir;
        void main() { vec3 d = normalize(vDir); float s = max(dot(d, sun), 0.0);
          vec3 c = mix(low, high, pow(clamp(d.y * 1.25, 0.0, 1.0), 0.62)) + glow * (pow(s, 7.0) * 0.16 + pow(s, 700.0) * 2.5);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = -2;
    this.dome.frustumCulled = false;
    for (let i = 0; i < 22; i++) {
      const c = new Builder().model(`may-${(i % 2) + 1}`).build(), a = i * 2.39996, r = 130 + (i % 4) * 110;
      c.material = this.vapor;
      c.castShadow = c.receiveShadow = false;
      c.position.set(Math.cos(a) * r, 150 + (i % 5) * 22, Math.sin(a) * r);
      c.scale.setScalar(9 + (i % 3) * 5);
      c.rotation.y = a;
      this.clouds.push(c);
    }
    this.group.add(this.dome, ...this.clouds, this.sun, this.sun.target, this.hemi, this.stars, this.lamp);
  }

  update(dt: number, center: T.Vector3) {
    this.night += (this.target - this.night) * (1 - Math.exp(-0.9 * dt));
    if (Math.abs(this.target - this.night) < 0.002) this.night = this.target;
    const n = this.night, [from, to, k] = n < 0.5 ? [DAY, DUSK, n * 2] : [DUSK, NIGHT, n * 2 - 1];
    const mix = (c: T.Color, x: string, y: string) => c.set(x).lerp(this.a.set(y), k);
    mix(this.background, from.sky, to.sky);
    mix(this.zenith, from.zenith, to.zenith);
    mix(this.vapor.color, from.cloud, to.cloud);
    mix(this.light, from.water, to.water);
    if (this.gloom > 0.01 || this.flash > 0.01) {
      const g = this.gloom, f = this.flash * 0.55;
      this.background.lerp(this.a.set('#a4b2b9').lerp(this.b.set('#161d33'), n), g * 0.85).lerp(this.a.set('#dfe8ff'), f);
      this.zenith.lerp(this.a.set('#73838f').lerp(this.b.set('#0c1122'), n), g * 0.9).lerp(this.a.set('#c8d6ff'), f);
      this.vapor.color.lerp(this.a.set('#8b979f').lerp(this.b.set('#20283f'), n), g * 0.9);
      this.light.lerp(this.a.set('#9fb0b4').lerp(this.b.set('#26335c'), n), g * 0.8);
    }
    this.glow.copy(this.sun.color).multiplyScalar((1 - n * n) * (1 - this.gloom));
    this.vapor.emissive.copy(this.vapor.color).multiplyScalar(0.38);
    // Mây trôi theo gió, ra xa thì vòng lại từ phía đầu gió.
    for (const c of this.clouds) { c.position.x += dt * (0.9 + c.scale.x * 0.12); for (const k of ['x', 'z'] as const) { if (c.position[k] > center[k] + 480) c.position[k] -= 960; if (c.position[k] < center[k] - 480) c.position[k] += 960; } }
    this.dome.position.copy(center);
    mix(this.sun.color, from.sun, to.sun);
    mix(this.hemi.color, from.top, to.top);
    mix(this.hemi.groundColor, from.ground, to.ground);
    this.sun.intensity = T.MathUtils.lerp(from.power, to.power, k) * (1 - this.gloom * 0.72);
    this.hemi.intensity = T.MathUtils.lerp(from.fill, to.fill, k) * (1 + this.gloom * 0.12) + this.flash * 3;
    this.lamp.intensity = n * 34;
    const dark = T.MathUtils.smoothstep(n, 0.6, 1) * (1 - this.gloom);
    (this.stars.material as T.PointsMaterial).opacity = dark;
    this.stars.visible = dark > 0;
    this.stars.position.set(center.x, 0, center.z);
    const wet = this.deep > 0;
    for (const o of [this.dome, ...this.clouds]) o.visible = !wet;
    if (wet) {
      // Dưới nước: càng sâu càng xanh thẫm, ánh nắng yếu dần.
      const k = Math.min(1, this.deep / 22);
      this.background.set('#2aa3bd').lerp(this.a.set('#0b4a78'), k).multiplyScalar(1 - n * 0.62);
      this.stars.visible = false;
      this.sun.intensity *= 0.7 - k * 0.35; this.hemi.intensity *= 1.15; this.hemi.color.lerp(this.a.set('#7fe0ff'), 0.6); this.hemi.groundColor.lerp(this.a.set('#2f7f9f'), 0.5);
    }
    if (this.space) {
      for (const o of [this.dome, ...this.clouds]) o.visible = false;
      this.background.set('#04050d'); this.sun.color.set('#fff8ea'); this.sun.intensity = 2.9; this.hemi.color.set('#8fa8e8'); this.hemi.groundColor.set('#6a6e80'); this.hemi.intensity = 0.55; this.lamp.intensity = 0;
      (this.stars.material as T.PointsMaterial).opacity = 1; this.stars.visible = true; this.stars.position.y = center.y - 60;
    }
    if (this.hang) {
      // Trong hang không có trời: ánh đèn đi theo người, xa thì tối dần.
      for (const o of [this.dome, ...this.clouds]) o.visible = false;
      this.stars.visible = false; this.background.set('#0d0f16'); this.sun.color.set('#cfe0ff'); this.sun.intensity = 1.15; this.hemi.color.set('#8fa0c8'); this.hemi.groundColor.set('#5a4a44'); this.hemi.intensity = 1.25;
      this.lamp.position.set(center.x, center.y + 3.4, center.z); this.lamp.intensity = 46;
      if (this.toi) { this.background.set('#05050a'); this.sun.intensity = 0; this.hemi.color.set('#7f8fd0'); this.hemi.groundColor.set('#3a2a3c'); this.hemi.intensity = 0.5; this.lamp.intensity = 7; }
    } else if (this.lamp.position.y > 100) this.lamp.position.copy(this.san);
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).add(this.offset);
  }

  /** Scene copy màu sương mù từ nền, nên gọi sau `update`. */
  syncFog(scene: T.Scene) { const f = scene.fog as T.Fog; f.color.copy(this.background); f.near = T.MathUtils.lerp(110, 6, this.haze); f.far = T.MathUtils.lerp(560, 130, this.haze ** 0.7); if (this.space) { f.near = 700; f.far = 4000; } if (this.hang) { f.near = this.toi ? 5 : 14; f.far = this.toi ? 30 : 118; } if (this.deep > 0) { f.near = 3; f.far = 62; } }
}
