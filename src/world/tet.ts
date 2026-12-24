import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Collision } from '../shared/Collision';
import type { MapData, Spot } from '../data/map-thu-nghiem';

/** Trang trí và đồ dùng mùa Tết: cây nêu, đào mai, đèn lồng, bếp, bàn gói bánh, sạp vải. */
export class TetDecor {
  readonly group = new T.Group();
  /** Vật liệu đèn lồng, sáng lên khi trời tối. */
  private glow = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ff5a1f', emissiveIntensity: 0.05, side: T.DoubleSide });
  private lanterns: T.Mesh;
  private leaves = new Map<string, T.Mesh>();
  private cakes: T.Mesh;

  constructor(map: MapData, height: (x: number, z: number) => number, collision: Collision) {
    const b = new Builder(), lights = new Builder(), t = map.tet, y = map.groundY + 0.1;
    const put = (s: Spot, ry: number, draw: () => void, r?: number) => {
      b.at(s.x, height(s.x, s.z) + (Math.hypot(s.x, s.z) < map.plazaRadius ? 0.1 : 0), s.z, ry, draw);
      if (r) collision.addCircle(s.x, s.z, r);
    };
    put(t.pot, 0, () => stove(b), 1.15);
    put(t.table, 0.6, () => table(b), 1.3);
    put(t.wood, 0.4, () => woodpile(b), 1);
    put(t.jar, 0, () => jar(b), 0.75);
    put(t.stall, t.stall.ry, () => stall(b), 1.2);
    put(t.pole, 0, () => { neu(b); lantern(lights, 1.15, 5.9, 0, 0.8); }, 0.3);
    for (const s of t.blossoms) put(s, s.x, () => blossom(b, s.kind, s.s), 0.4 * s.s);

    // Cột tre và dây đèn lồng quanh sân đình.
    const R = map.plazaRadius + 0.4, posts = 10;
    const post = (k: number) => { const a = ((k + 0.5) / posts) * Math.PI * 2; return new T.Vector3(Math.sin(a) * R, y + 3.5, Math.cos(a) * R); };
    for (let k = 0; k < posts; k++) {
      const p = post(k), q = post(k + 1);
      b.tube('#9aa552', p.x, y + 1.7, p.z, 0.06, 0.08, 3.6, 6);
      collision.addCircle(p.x, p.z, 0.12);
      // Chừa lối vào phía nam và phía bắc.
      if (k === posts - 1 || k === posts / 2 - 1) continue;
      let last = p;
      for (let i = 1; i <= 6; i++) {
        const f = i / 6, c = p.clone().lerp(q, f);
        c.y -= Math.sin(f * Math.PI) * 0.55;
        rope(b, last, c);
        if (i === 2 || i === 4) lantern(lights, c.x, c.y - 0.05, c.z, 0.75);
        last = c;
      }
    }
    // Đèn lồng và câu đối trước đình.
    b.at(map.dinh.x, map.groundY, map.dinh.z, map.dinh.ry, () => {
      for (const x of [-1.6, 1.6]) {
        b.box('#d3222a', x, 2.5, 3.76, 0.5, 2.5, 0.05);
        for (let k = 0; k < 6; k++) b.box('#ffd23f', x, 3.45 - k * 0.38, 3.8, 0.24, 0.2, 0.02);
      }
    });
    lights.at(map.dinh.x, map.groundY, map.dinh.z, map.dinh.ry, () => { for (const x of [-5.1, -2.8, 2.8, 5.1]) lantern(lights, x, 3.6, 3.7, 1.1); });

    this.lanterns = lights.build();
    this.lanterns.material = this.glow;
    this.lanterns.castShadow = false;

    t.leaves.forEach(([x, z], i) => {
      const lb = new Builder();
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9;
        lb.gem(k % 2 ? '#2f8a3c' : '#46a84e', { x: Math.sin(a) * 0.35, y: 0.55 + (k % 3) * 0.12, z: Math.cos(a) * 0.35, sx: 0.19, sy: 0.62, sz: 0.04, ry: a, rx: 0.55 });
      }
      const m = lb.build();
      m.position.set(x, height(x, z), z);
      this.leaves.set(`la-${i}`, m);
      this.group.add(m);
    });

    const cb = new Builder();
    for (let k = 0; k < 3; k++) cake(cb, (k - 1) * 0.55, 1.02, 0);
    this.cakes = cb.build();
    this.cakes.position.set(t.table.x, y, t.table.z);
    this.cakes.rotation.y = 0.6;
    this.group.add(b.build(), this.lanterns, this.cakes);
  }

  /** Ẩn hiện đồ vật theo tiến độ. */
  sync(picked: string[], cakes: boolean) {
    for (const [id, m] of this.leaves) m.visible = !picked.includes(id);
    this.cakes.visible = cakes;
  }

  /** night: 0 là ban ngày, 1 là đêm. */
  update(time: number, night: number) {
    this.glow.emissiveIntensity = 0.05 + night * (0.62 + Math.sin(time * 2.3) * 0.05);
  }
}

function rope(b: Builder, p: T.Vector3, q: T.Vector3) {
  const d = q.clone().sub(p), flat = Math.hypot(d.x, d.z);
  b.box('#6b5a3a', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, 0.03, 0.03, d.length(), { ry: Math.atan2(d.x, d.z), rx: -Math.atan2(d.y, flat) });
}

function lantern(b: Builder, x: number, y: number, z: number, s: number) {
  b.at(x, y, z, 0, () => {
    b.tube('#e0a526', 0, -0.06, 0, 0.12, 0.12, 0.06, 8).tube('#e8302a', 0, -0.17, 0, 0.13, 0.27, 0.17, 8).tube('#e8302a', 0, -0.36, 0, 0.27, 0.13, 0.21, 8);
    b.tube('#e0a526', 0, -0.49, 0, 0.12, 0.12, 0.05, 8).box('#ffd23f', 0, -0.66, 0, 0.05, 0.3, 0.05);
  }, s);
}

function neu(b: Builder) {
  for (let k = 0; k < 9; k++) b.tube(k % 2 ? '#8fae3f' : '#7f9f37', k > 6 ? (k - 6) * 0.16 : 0, 0.45 + k * 0.95, 0, 0.055, 0.08, 1, 6);
  for (let k = 0; k < 6; k++) b.gem('#5f9a35', { x: 0.45 + Math.cos(k) * 0.4, y: 8.6 + Math.sin(k * 2) * 0.35, z: Math.sin(k) * 0.4, sx: 0.5, sy: 0.08, sz: 0.16, ry: -k, rz: -0.4 });
  // Vòng tre treo khánh và dải lụa.
  b.add(new T.TorusGeometry(0.5, 0.04, 5, 16), '#c9a465', { y: 7, rx: Math.PI / 2 }).box('#9aa552', 0.6, 6.05, 0, 1.2, 0.05, 0.05);
  ['#e8302a', '#ffd23f', '#2f9e44', '#e8302a', '#ffd23f'].forEach((c, k) => { const a = (k * Math.PI * 2) / 5; b.box(c, Math.sin(a) * 0.5, 6.55, Math.cos(a) * 0.5, 0.1, 0.85, 0.03, { ry: a }); });
  b.tube('#a5977f', 0, 0.12, 0, 0.35, 0.45, 0.25, 8);
}

function blossom(b: Builder, kind: 'dao' | 'mai', s: number) {
  const petals = kind === 'dao' ? ['#f58fb0', '#f9b4ca', '#ee7299'] : ['#ffd42e', '#ffe066', '#f7bf12'];
  b.tube('#6a4632', 0, 0.8 * s, 0, 0.11 * s, 0.2 * s, 1.6 * s, 6);
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4, r = 0.75 * s, y = (1.5 + k * 0.24) * s, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    b.box('#6a4632', cx / 2, y - 0.1 * s, cz / 2, 0.08 * s, 0.08 * s, r * 1.1, { ry: Math.atan2(cx, cz), rx: -0.45 });
    b.ball(petals[k % 3], cx * 1.15, y + 0.25 * s, cz * 1.15, 0.48 * s, 0.36 * s, 0.48 * s);
  }
  b.ball(petals[1], 0, 3.1 * s, 0, 0.6 * s, 0.45 * s, 0.6 * s);
  for (let k = 0; k < 9; k++) b.box(petals[k % 3], Math.cos(k * 1.7) * (0.6 + (k % 3) * 0.35) * s, 0.03, Math.sin(k * 1.7) * (0.6 + (k % 3) * 0.35) * s, 0.11, 0.02, 0.11, { ry: k });
}

function stove(b: Builder) {
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3 + 0.5; b.box('#8d8172', Math.sin(a) * 0.62, 0.25, Math.cos(a) * 0.62, 0.42, 0.5, 0.36, { ry: a }); }
  b.tube('#3c3a3d', 0, 0.95, 0, 0.78, 0.68, 0.95, 14).add(new T.TorusGeometry(0.79, 0.06, 6, 16), '#55525a', { y: 1.42, rx: Math.PI / 2 });
  b.tube('#5d7f8a', 0, 1.38, 0, 0.74, 0.74, 0.04, 14);
  for (const s of [-1, 1]) b.box('#55525a', 0.85 * s, 1.15, 0, 0.14, 0.08, 0.3);
  for (let k = 0; k < 5; k++) b.tube('#6b4426', 0, 0.12, 0, 0.06, 0.06, 1.5, 6).add(new T.CylinderGeometry(0.07, 0.07, 1.5, 6), '#7b5030', { y: 0.12, rz: Math.PI / 2, ry: k * 0.7 });
}

function table(b: Builder) {
  b.box('#a8713d', 0, 0.86, 0, 2.3, 0.1, 1.2).box('#8b5a2e', 0, 0.42, 0, 1.8, 0.08, 0.08);
  for (const x of [-1, 1]) for (const z of [-0.45, 0.45]) b.box('#8b5a2e', x, 0.42, z, 0.12, 0.84, 0.12);
  b.tube('#d8c08a', -0.85, 0.97, 0.3, 0.24, 0.17, 0.14, 10).tube('#f6f1e2', -0.85, 1.04, 0.3, 0.21, 0.21, 0.02, 10);
  b.tube('#d8c08a', 0.85, 0.97, 0.3, 0.24, 0.17, 0.14, 10).tube('#e6c65a', 0.85, 1.04, 0.3, 0.21, 0.21, 0.02, 10);
  for (let k = 0; k < 4; k++) b.box('#3b8d46', 0.75, 0.93 + k * 0.015, -0.32, 0.75, 0.012, 0.28, { ry: k * 0.12 });
}

/** Bánh chưng vuông buộc lạt. */
function cake(b: Builder, x: number, y: number, z: number) {
  b.box('#3b7d3a', x, y, z, 0.42, 0.2, 0.42);
  for (const d of [-0.09, 0.09]) b.box('#d9bd7c', x + d, y, z, 0.025, 0.215, 0.435).box('#d9bd7c', x, y, z + d, 0.435, 0.215, 0.025);
}

function woodpile(b: Builder) {
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++)
    b.add(new T.CylinderGeometry(0.15, 0.15, 1.5, 7), ['#7b5030', '#8b5e38', '#6b4426'][(r + k) % 3], { x: (k - (4 - r) / 2) * 0.31, y: 0.15 + r * 0.27, rx: Math.PI / 2 });
}

function jar(b: Builder) {
  b.tube('#9c5a35', 0, 0.3, 0, 0.62, 0.42, 0.6, 12).tube('#a8643c', 0, 0.8, 0, 0.45, 0.62, 0.42, 12).tube('#7d4527', 0, 1.04, 0, 0.5, 0.47, 0.08, 12);
  b.tube('#57a5b5', 0, 1.07, 0, 0.42, 0.42, 0.04, 12);
  b.tube('#b08a52', 0.35, 1.2, 0, 0.13, 0.1, 0.18, 8).box('#8b5a2e', 0.65, 1.28, 0, 0.6, 0.04, 0.04, { rz: 0.2 });
}

function stall(b: Builder) {
  for (const x of [-1.2, 1.2]) for (const z of [-0.6, 0.6]) b.tube('#9aa552', x, 1.2, z, 0.05, 0.06, 2.4, 6);
  for (let k = 0; k < 6; k++) b.box(k % 2 ? '#f6f1e2' : '#2f6f73', -1.25 + k * 0.5, 2.45, 0, 0.5, 0.06, 1.8, { rx: 0.12 });
  b.box('#a8713d', 0, 0.8, 0, 2.3, 0.08, 0.9);
  ['#d92b3a', '#1f4e8c', '#6b4a8c', '#e5b02e', '#2fa36b', '#c75b7a'].forEach((c, k) => b.add(new T.CylinderGeometry(0.12, 0.12, 0.75, 8), c, { x: -0.9 + k * 0.36, y: 0.96, rx: Math.PI / 2 }));
}
