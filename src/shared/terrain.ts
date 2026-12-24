import type { MapData } from '../data/map-thu-nghiem.ts';
import { placeAt } from './layout.ts';

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (x: number, min: number, max: number) => { const t = clamp01((x - min) / (max - min)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Độ cao mặt đất tự nhiên. */
export function groundHeight(m: MapData, x: number, z: number): number {
  let y = m.groundY;
  for (const h of m.hills) y += h.h * Math.exp(-(((x - h.x) ** 2 + (z - h.z) ** 2) / h.w ** 2));
  const edge = m.radius + Math.sin(Math.atan2(z - m.center.z, x - m.center.x) * 5) * 2;
  y = lerp(y, -4, smooth(Math.hypot(x - m.center.x, z - m.center.z), edge - 9, edge + 5));
  return lerp(-0.9, y, smooth(Math.hypot(x - m.pond.x, z - m.pond.z), m.pond.r * 0.55, m.pond.r + 1));
}

/** Sàn gỗ (bến câu) ở điểm này, nếu có. */
export const deckAt = (m: MapData, x: number, z: number) => m.decks.find((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1);

/** Mặt đứng được: thêm nền sân đình, nền cửa hàng và sàn bến câu. */
export function floorHeight(m: MapData, x: number, z: number): number {
  const y = groundHeight(m, x, z), deck = deckAt(m, x, z);
  if (deck) return Math.max(y, deck.y);
  return Math.hypot(x, z) < m.plazaRadius || placeAt(m, x, z) ? Math.max(y, m.groundY + 0.1) : y;
}
