import * as T from 'three';
import { wayTo } from '../shared/chi-duong';
import { waterWay } from '../shared/duong-nuoc';
import { matNuoc } from '../shared/lut';
import { angle } from '../shared/xe';
import type { Xe } from '../world/XeCo';
import type { TheGioi } from './TheGioi';

/** Cột sáng đánh dấu nơi cần tới dưới đất. */
export function column(color: string, r = 4.5, h = 7) {
  const g = new T.Group(), c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = 4; c.height = 64;
  const q = x.createLinearGradient(0, 64, 0, 0);
  q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = q; x.fillRect(0, 0, 4, 64);
  const wall = new T.Mesh(new T.CylinderGeometry(r, r, h, 36, 1, true).translate(0, h / 2, 0), new T.MeshBasicMaterial({ color, map: new T.CanvasTexture(c), transparent: true, side: T.DoubleSide, depthWrite: false, fog: false }));
  const ring = new T.Mesh(new T.RingGeometry(r - 0.35, r, 40).rotateX(-Math.PI / 2).translate(0, 0.14, 0), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
  g.add(wall, ring);
  g.visible = false;
  return g;
}
/** Vòng tròn lớn để bay hoặc lướt xuyên qua. */
export function hoop() { const m = new T.Mesh(new T.TorusGeometry(4.2, 0.2, 10, 44), new T.MeshBasicMaterial({ color: '#ffb52e', fog: false })); m.visible = false; return m; }
export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const pick = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];

/** Đường chạy sẵn cho xe máy tự lái: các điểm và quãng đường cộng dồn. */
export interface Trail { path: T.Vector3[]; far: number[] }
/** Nối các điểm bằng đường thật: trên bờ theo đường sá, dưới nước thì tránh đá. */
export function trail(points: [number, number][], way: string): Trail {
  const path: T.Vector3[] = [], far = [0];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], line = way === 'bo' ? wayTo(...a, ...b).line : way === 'nuoc' ? waterWay(...a, ...b).line : [a, b];
    for (const [x, z] of line) { const last = path.at(-1); if (!last || Math.hypot(x - last.x, z - last.z) > 2) path.push(new T.Vector3(x, 0, z)); }
  }
  for (let i = 1; i < path.length; i++) far.push(far[i - 1] + path[i].distanceTo(path[i - 1]));
  return { path, far };
}
const V = new T.Vector3();
/** Đặt xe vào chỗ cách đầu đường `d` mét, lệch ngang `side` mét, xoay và bám mặt đường mượt mà. */
export function follow(w: TheGioi, xe: Xe, r: Trail, at: number, v: number, side: number, dt: number, time: number) {
  const b = xe.body, d = Math.max(0, Math.min(r.far.at(-1)! - 0.1, at));
  let i = 1;
  while (i < r.far.length - 1 && r.far[i] < d) i++;
  const a = r.path[i - 1], c = r.path[i], t = (d - r.far[i - 1]) / (r.far[i] - r.far[i - 1]), face = Math.atan2(c.x - a.x, c.z - a.z), back = Math.min(0, at);
  V.set(a.x + (c.x - a.x) * t - Math.cos(face) * side + Math.sin(face) * back, 0, a.z + (c.z - a.z) * t + Math.sin(face) * side + Math.cos(face) * back);
  const k = dt ? 1 - Math.exp(-5 * dt) : 1, turn = angle(face - b.heading), y0 = b.y;
  b.x += (V.x - b.x) * k; b.z += (V.z - b.z) * k;
  b.y = xe.spec.way === 'nuoc' ? matNuoc(b.x, b.z) : w.d.world.floor(b.x, b.z, b.y + 2);
  if (dt) b.pitch += (-Math.atan2(b.y - y0, Math.max(0.1, v * dt)) - b.pitch) * Math.min(1, 6 * dt);
  b.heading += turn * (dt ? 1 - Math.exp(-6 * dt) : 1); b.v = v; b.steer = Math.max(-1, Math.min(1, -turn * 3));
  xe.solid(xe.spec.way !== 'nuoc'); xe.draw(dt, time);
  if (xe.driver) xe.driver.ride(0);
}
