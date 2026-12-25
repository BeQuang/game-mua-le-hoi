import * as T from 'three';
import { Builder } from '../core/Builder';
import type { MapData, Place } from '../data/map-thu-nghiem';
import { ROOM } from '../shared/layout';
import { interior, outdoors, roof, shell, windows } from './nha';

function sign(text: string, color: string, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#ffd98a';
  g.lineWidth = 8;
  g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = '#fff6dc';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = c.height * 0.62;
  do g.font = `800 ${size}px "Be Vietnam Pro", "Segoe UI", sans-serif`; while (g.measureText(text).width > c.width - 50 && (size -= 2) > 10);
  g.fillText(text, c.width / 2, c.height / 2 + 3);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.15 }));
}

/** Phố làng: nhà vào được (mái ẩn khi ở trong), chợ, bến câu, ruộng, sân bóng, biển hiệu và đèn đêm. */
export class PhoLang {
  readonly group = new T.Group();
  private roofs = new Map<string, T.Group>();
  private signs: T.MeshLambertMaterial[] = [];
  private lamp = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffd08a', emissiveIntensity: 0 });
  private screen = new T.MeshBasicMaterial({ vertexColors: true });
  /** Hai bóng đèn thật, luôn dời tới cột đèn gần người chơi nhất. */
  private bulbs = [0, 1].map(() => new T.PointLight('#ffc070', 0, 17, 1.3));
  private spots: T.Vector3[];

  constructor(map: MapData) {
    const y = map.groundY, b = new Builder(), lamps = new Builder(), screens = new Builder();
    outdoors(b, lamps, map);
    windows(lamps, map);
    for (const p of map.places) {
      // Mỗi tiệm một mesh, tiệm nào khuất thì khỏi vẽ.
      const own = new Builder();
      screens.at(p.x, y, p.z, p.ry, () => own.at(p.x, y, p.z, p.ry, () => { shell(own, p); interior(own, screens, p.id); }));
      this.group.add(own.build(), this.top(p, y));
    }
    const lit = lamps.build(), on = screens.build();
    lit.material = this.lamp;
    on.material = this.screen;
    lit.castShadow = on.castShadow = on.receiveShadow = false;
    // Biển cổng làng, hai mặt.
    for (const s of [0, Math.PI]) {
      const m = this.addSign('LÀNG MÙA HỘI', '#8b2318', 3.9, 0.56);
      m.position.set(map.gate.x + Math.sin(s) * 1.15, y + 4.2, map.gate.z + Math.cos(s) * 1.15);
      m.rotation.y = s;
      this.group.add(m);
    }
    const cart = this.addSign('BÁNH MÌ', '#d92b3a', 1.7, 0.42);
    cart.position.set(map.cart.x, y + 0.78, map.cart.z - 0.47);
    cart.rotation.y = map.cart.ry;
    this.spots = [...map.lamps.map(([x, z]) => new T.Vector3(x, y + 3.1, z)), ...map.places.map((p) => new T.Vector3(p.x, y + 2.7, p.z))];
    this.group.add(b.build(), lit, on, cart, ...this.bulbs);
  }

  private addSign(text: string, color: string, w: number, h: number) {
    const m = sign(text, color, w, h);
    this.signs.push(m.material as T.MeshLambertMaterial);
    return m;
  }

  private top(p: Place, y: number) {
    const g = new T.Group(), b = new Builder(), s = this.addSign(p.sign, p.signColor, 5.4, 0.85);
    roof(b, p);
    s.position.set(0, ROOM.h + 0.55, ROOM.d / 2 + 0.85);
    s.rotation.x = -0.12;
    b.box('#5a3620', 0, ROOM.h + 0.55, ROOM.d / 2 + 0.79, 5.6, 1, 0.08, { rx: -0.12 });
    g.add(b.build(), s);
    g.position.set(p.x, y, p.z);
    g.rotation.y = p.ry;
    this.roofs.set(p.id, g);
    return g;
  }

  update(time: number, night: number, at: T.Vector3, room: string | undefined) {
    for (const [id, r] of this.roofs) r.visible = id !== room;
    this.lamp.emissiveIntensity = night * 1.1;
    this.signs.forEach((m, i) => { m.emissiveIntensity = 0.15 + night * (0.6 + (i === 2 ? Math.sin(time * 5) * 0.2 : 0)); });
    this.screen.color.setScalar(0.88 + Math.sin(time * 9) * 0.06);
    const close = [...this.spots].sort((a, b) => a.distanceToSquared(at) - b.distanceToSquared(at));
    this.bulbs.forEach((l, i) => { l.position.copy(close[i]); l.intensity = night * 17; });
  }
}
