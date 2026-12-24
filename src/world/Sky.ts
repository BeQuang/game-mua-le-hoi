import * as T from 'three';

const DAY = { sky: '#a9d9ec', sun: '#fff0cf', power: 2.7, top: '#e4f5ff', ground: '#8a8f55', fill: 1.5 };
const DUSK = { sky: '#f0a878', sun: '#ffb070', power: 1.9, top: '#ffd9c0', ground: '#7d6a55', fill: 1.15 };
const NIGHT = { sky: '#141c3f', sun: '#93a9ff', power: 0.65, top: '#5c6fc0', ground: '#2a2c48', fill: 1.05 };

/** Bầu trời đổi dần từ ngày (0) qua chiều (0,5) sang đêm (1), theo tiến độ mùa hội. */
export class Sky {
  readonly group = new T.Group();
  readonly sun = new T.DirectionalLight();
  night = 0;
  target = 0;
  private hemi = new T.HemisphereLight();
  private stars: T.Points;
  private lamp = new T.PointLight('#ffb35c', 0, 26, 1.4);
  private offset = new T.Vector3(35, 60, 30);
  private background = new T.Color();
  private a = new T.Color();

  constructor(scene: T.Scene, plazaY: number) {
    scene.background = this.background;
    scene.fog = new T.Fog(this.background, 60, 190);
    const s = this.sun.shadow;
    this.sun.castShadow = true;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 150 });
    s.bias = -0.0007;
    s.normalBias = 0.06;
    const p: number[] = [];
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996, h = 0.08 + 0.9 * Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1), r = Math.sqrt(1 - h * h);
      p.push(Math.cos(a) * r * 240, h * 240, Math.sin(a) * r * 240);
    }
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3));
    this.stars = new T.Points(g, new T.PointsMaterial({ color: '#fff6d8', size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    // Không vẽ trăng: giao thừa là đêm cuối tháng âm, trời tối như đêm ba mươi.
    this.lamp.position.set(0, plazaY + 5, 0);
    this.group.add(this.sun, this.sun.target, this.hemi, this.stars, this.lamp);
  }

  update(dt: number, center: T.Vector3) {
    this.night += (this.target - this.night) * (1 - Math.exp(-0.9 * dt));
    if (Math.abs(this.target - this.night) < 0.002) this.night = this.target;
    const n = this.night, [from, to, k] = n < 0.5 ? [DAY, DUSK, n * 2] : [DUSK, NIGHT, n * 2 - 1];
    const mix = (c: T.Color, x: string, y: string) => c.set(x).lerp(this.a.set(y), k);
    mix(this.background, from.sky, to.sky);
    mix(this.sun.color, from.sun, to.sun);
    mix(this.hemi.color, from.top, to.top);
    mix(this.hemi.groundColor, from.ground, to.ground);
    this.sun.intensity = T.MathUtils.lerp(from.power, to.power, k);
    this.hemi.intensity = T.MathUtils.lerp(from.fill, to.fill, k);
    this.lamp.intensity = n * 34;
    const dark = T.MathUtils.smoothstep(n, 0.6, 1);
    (this.stars.material as T.PointsMaterial).opacity = dark;
    this.stars.visible = dark > 0;
    this.stars.position.set(center.x, 0, center.z);
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).add(this.offset);
  }

  /** Scene copy màu sương mù từ nền, nên gọi sau `update`. */
  syncFog(scene: T.Scene) { (scene.fog as T.Fog).color.copy(this.background); }
}
