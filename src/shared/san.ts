/** Các sàn cao đứng được ngoài làng: sàn nhà, cầu khỉ, mặt Chùa Cầu, bãi đáp trực thăng. */
export interface Platform { x: number; z: number; w: number; d: number; ry: number; y: number; round?: boolean; /** Dốc: cao thêm bao nhiêu từ đầu -z tới đầu +z, cong dần lên. */ rise?: number }
const CELL = 24, cells = new Map<number, Platform[]>();
const key = (x: number, z: number) => (Math.floor(x / CELL) + 900) * 2000 + Math.floor(z / CELL) + 900;

/** `lan`: sàn di động thì trượt ra xa chỗ ban đầu tối đa bao nhiêu mét. */
export function addPlatform(p: Platform, lan = 0) {
  const r = Math.hypot(p.w, p.d) / 2 + lan, seen = new Set<number>();
  for (let x = p.x - r; x < p.x + r + CELL; x += CELL) for (let z = p.z - r; z < p.z + r + CELL; z += CELL) seen.add(key(Math.min(x, p.x + r), Math.min(z, p.z + r)));
  for (const k of seen) cells.set(k, [...(cells.get(k) ?? []), p]);
}
export function removePlatform(p: Platform) { for (const [k, c] of cells) if (c.includes(p)) cells.set(k, c.filter((q) => q !== p)); }
export function platformAt(x: number, z: number, from = Infinity): number | null {
  let best: number | null = null;
  for (const p of cells.get(key(x, z)) ?? []) {
    if (p.y > from || (best !== null && p.y + (p.rise ?? 0) <= best)) continue;
    const dx = x - p.x, dz = z - p.z, c = Math.cos(p.ry), s = Math.sin(p.ry), lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
    if (p.round ? Math.hypot(dx, dz) < p.w / 2 : lx < p.w / 2 && lz < p.d / 2) { const y = p.rise ? p.y + p.rise * ((dx * s + dz * c) / p.d + 0.5) ** 1.35 : p.y; if (y <= from && (best === null || y > best)) best = y; }
  }
  return best;
}
