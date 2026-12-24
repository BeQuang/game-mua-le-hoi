import type { HouseKind, MapData, Place, PlaceId, Spot, TreeKind } from '../data/map-thu-nghiem.ts';
import { Collision } from './Collision.ts';

/** Kích thước và vật cản của mọi công trình. Không dùng Three.js để bài kiểm tra và máy chủ dùng chung. */
export const ROOM = { w: 9, d: 7, h: 3.2 };
export const HOUSE_SIZE: Record<HouseKind, [number, number]> = { 'ba-gian': [8.6, 6.8], san: [8.6, 6.8], ong: [5.2, 7] };
export const TREE_RADIUS: Record<TreeKind, number> = { cay: 0.45, dua: 0.35, tre: 1.1, chuoi: 0.8, rom: 1.4 };

/** Bàn, quầy, giường: [x, z, rộng, sâu] trong hệ toạ độ của căn nhà, mặt tiền là +z. */
export const FURNITURE: Record<PlaceId, [number, number, number, number][]> = {
  pho: [[-2.7, -1.7, 2.8, 0.8], [1.9, -1.5, 0.9, 0.9], [-1.2, 1.5, 0.9, 0.9], [2.7, 1.3, 0.9, 0.9]],
  'tap-hoa': [[0, -3, 8.4, 0.6], [2.6, 0.2, 2.2, 0.8], [-2.6, 0, 1, 2.6]],
  net: [[-1.2, -2.8, 6, 0.8], [-3.9, 0.7, 0.8, 3], [3, 0.8, 1.8, 0.8]],
  'ca-phe': [[-2.7, -1.7, 2.8, 0.8], [1.9, -1.5, 0.9, 0.9], [-1.2, 1.5, 0.9, 0.9], [2.7, 1.3, 0.9, 0.9]],
  'xe-dap': [[-2.9, -2.8, 2.6, 0.8], [1, -1.6, 0.6, 1.8], [2.3, -1.6, 0.6, 1.8], [3.6, -1.6, 0.6, 1.8]],
  'nha-minh': [[-3.2, -1.9, 2, 2.6], [1.2, -3, 2.6, 0.6], [2.4, 0.6, 1.2, 0.9]],
};

/** Đổi toạ độ trong nhà sang toạ độ thế giới. */
export function toWorld(p: Spot & { ry: number }, lx: number, lz: number): Spot {
  const c = Math.cos(p.ry), s = Math.sin(p.ry);
  return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c };
}

/** Căn nhà đang chứa điểm này. */
export function placeAt(m: MapData, x: number, z: number): Place | undefined {
  return m.places.find((p) => {
    const side = Math.abs(Math.sin(p.ry)) > 0.5, w = side ? ROOM.d : ROOM.w, d = side ? ROOM.w : ROOM.d;
    return Math.abs(x - p.x) < w / 2 && Math.abs(z - p.z) < d / 2;
  });
}

export function buildCollision(m: MapData): Collision {
  const c = new Collision(), y = m.groundY;
  for (const h of m.houses) {
    const [w, d] = HOUSE_SIZE[h.kind ?? 'ba-gian'];
    c.addBox(h.x, h.z, w, d, h.ry, y + (h.kind === 'ong' ? (h.floors ?? 2) * 3 : 5.5));
  }
  c.addBox(m.dinh.x, m.dinh.z, 16, 9.4, m.dinh.ry, y + 8);
  for (const p of m.places) {
    const wall = (lx: number, lz: number, w: number, d: number) => { const o = toWorld(p, lx, lz); c.addBox(o.x, o.z, w, d, p.ry, y + ROOM.h, true); };
    wall(0, -ROOM.d / 2 + 0.12, ROOM.w, 0.24);
    for (const s of [-1, 1]) wall((s * (ROOM.w - 0.24)) / 2, 0, 0.24, ROOM.d);
    for (const f of FURNITURE[p.id]) wall(...f);
  }
  for (const s of m.market) c.addBox(s.x, s.z, 2.8, 1.4, s.ry, y + 1, true);
  c.addBox(m.cart.x, m.cart.z, 1.9, 1, m.cart.ry, y + 1, true);
  for (const s of [-1, 1]) c.addBox(m.gate.x + s * 3.1, m.gate.z, 1, 1, 0, y + 4, true);
  for (const [x, z] of m.lamps) c.addCircle(x, z, 0.15);
  for (const t of m.trees) c.addCircle(t.x, t.z, TREE_RADIUS[t.kind] * t.s);
  return c;
}
