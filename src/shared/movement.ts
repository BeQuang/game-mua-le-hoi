import type { MapData } from '../data/map-thu-nghiem.ts';
import type { Collision } from './Collision.ts';
import { deckAt, floorHeight, groundHeight } from './terrain.ts';

/** Chỉnh cảm giác điều khiển ở đây. */
export const TUNING = { walk: 4.6, run: 7.6, wade: 0.7, jump: 6.6, gravity: 18, radius: 0.4, maxSlope: 1.25, deepest: -1.4 };

export interface Body { x: number; y: number; z: number; vy: number; heading: number; speed: number; grounded: boolean }
/** Hướng đi theo trục thế giới, không phụ thuộc máy quay. */
export interface MoveInput { dx: number; dz: number; run: boolean; jump: boolean; /** Hệ số tốc độ và lực nhảy (ăn phở, uống cà phê, đi xe). */ speed?: number; spring?: number }

export function spawnBody(m: MapData): Body {
  const s = m.spawn;
  return { x: s.x, y: floorHeight(m, s.x, s.z), z: s.z, vy: 0, heading: s.ry, speed: 0, grounded: true };
}

/** Luật di chuyển, dùng chung cho máy người chơi và máy chủ sau này. */
export function stepBody(b: Body, input: MoveInput, dt: number, m: MapData, collision: Collision) {
  const len = Math.hypot(input.dx, input.dz);
  b.speed = 0;
  if (len > 0) {
    b.speed = (input.run ? TUNING.run : TUNING.walk) * (b.y < 0 ? TUNING.wade : 1) * (input.speed ?? 1);
    // Đi nhanh thì chia bước nhỏ để không xuyên qua vách mỏng.
    const parts = Math.max(1, Math.ceil((b.speed * dt) / 0.2)), k = (b.speed * dt) / len / parts, dx = input.dx * k, dz = input.dz * k;
    for (let i = 0; i < parts; i++) {
      // Bị chặn thì thử trượt dọc từng trục.
      if (!tryMove(b, dx, dz, m, collision) && !tryMove(b, dx, 0, m, collision) && !tryMove(b, 0, dz, m, collision)) break;
    }
    const diff = Math.atan2(dx, dz) - b.heading;
    b.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-12 * dt));
  }
  const floor = floorHeight(m, b.x, b.z);
  b.grounded = b.y <= floor + 0.05;
  if (b.grounded && input.jump) { b.vy = TUNING.jump * (input.spring ?? 1); b.grounded = false; }
  b.vy -= TUNING.gravity * dt;
  b.y += b.vy * dt;
  // Bám đất khi xuống dốc thoải để không bị nảy.
  if (b.y <= floor || (b.vy <= 0 && b.y - floor < 0.3)) { b.y = floor; b.vy = 0; b.grounded = true; }
}

function tryMove(b: Body, dx: number, dz: number, m: MapData, collision: Collision): boolean {
  const [x, z] = collision.resolve(b.x + dx, b.z + dz, TUNING.radius);
  const dist = Math.hypot(x - b.x, z - b.z);
  if (dist < 1e-5) return false;
  const next = groundHeight(m, x, z), deck = deckAt(m, x, z);
  // Trên sàn gỗ thì đi thẳng; từ dưới nước không trèo ngang lên sàn được.
  if (deck ? b.y < deck.y - 0.6 : next < TUNING.deepest || (next - groundHeight(m, b.x, b.z)) / dist > TUNING.maxSlope) return false;
  b.x = x;
  b.z = z;
  return true;
}
