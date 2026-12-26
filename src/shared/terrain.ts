import type { MapData } from '../data/map-thu-nghiem.ts';
import { bigHeight, deckHeight, inVillage, roadGap, ROAD_LIFT } from './dia-hinh.ts';
import { caoBanBe, oBanBe } from './ban-be.ts';
import { CAO_HANG, nenHang } from './hang.ts';
import { CAO_MA, NM } from './nha-ma.ts';
import { CAO_VU_TRU, caoTrang } from './mat-trang.ts';
import { placeAt } from './layout.ts';
import { platformAt } from './san.ts';

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (x: number, min: number, max: number) => { const t = clamp01((x - min) / (max - min)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Độ cao mặt đất tự nhiên: trong vòng đảo làng theo dữ liệu map, ngoài đó theo lưới thế giới. */
export function groundHeight(m: MapData, x: number, z: number): number {
  const d = Math.hypot(x - m.center.x, z - m.center.z);
  return d < m.radius + 9 ? villageHeight(m, x, z) : d < m.radius + 16 ? Math.max(villageHeight(m, x, z), bigHeight(x, z)) : bigHeight(x, z);
}

function villageHeight(m: MapData, x: number, z: number): number {
  let y = m.groundY;
  for (const h of m.hills) y += h.h * Math.exp(-(((x - h.x) ** 2 + (z - h.z) ** 2) / h.w ** 2));
  const edge = m.radius + Math.sin(Math.atan2(z - m.center.z, x - m.center.x) * 5) * 2;
  y = lerp(y, -4, smooth(Math.hypot(x - m.center.x, z - m.center.z), edge - 9, edge + 5));
  return lerp(-0.9, y, smooth(Math.hypot(x - m.pond.x, z - m.pond.z), m.pond.r * 0.55, m.pond.r + 1));
}

/** Sàn gỗ (bến câu) ở điểm này, nếu có. */
export const deckAt = (m: MapData, x: number, z: number) => m.decks.find((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1);

/** Mặt đứng được: thêm nền sân đình, nền cửa hàng, bến câu, mặt cầu và các sàn cao. `from` là tầm với tới: sàn cao hơn mức này thì coi như ở trên đầu. */
export function floorHeight(m: MapData, x: number, z: number, from = Infinity): number {
  if (from > CAO_MA && from < 1e6) return NM.y;
  if (from > CAO_HANG && from < 1e6) { const nen = nenHang(x, z); if (nen !== null) return nen; }
  if (from > CAO_VU_TRU && from < 1e6) { const moon = caoTrang(x, z); if (moon !== null) return moon; }
  if (oBanBe(from)) { const dao = caoBanBe(x, z); if (dao !== null) return dao; }
  let y = groundHeight(m, x, z);
  const deck = deckAt(m, x, z), bridge = deckHeight(x, z), stage = platformAt(x, z, from);
  if (!inVillage(x, z) && roadGap(x, z) < -1.2) y += ROAD_LIFT;
  if (deck && deck.y <= from) y = Math.max(y, deck.y);
  if (bridge && bridge.y <= from) y = Math.max(y, bridge.y + ROAD_LIFT);
  if (stage !== null) y = Math.max(y, stage);
  return Math.hypot(x, z) < m.plazaRadius || placeAt(m, x, z) ? Math.max(y, m.groundY + 0.1) : y;
}
