import type { MapData } from '../data/map-thu-nghiem.ts';
import type { Collision } from './Collision.ts';
import { HALF, SEA } from '../data/the-gioi.ts';
import { dang } from './lut.ts';
import { CAO_HANG } from './hang.ts';
import { CAO_VU_TRU } from './mat-trang.ts';
import { deckAt, floorHeight } from './terrain.ts';

/** Chỉnh cảm giác điều khiển ở đây. */
export const TUNING = { walk: 4.6, run: 7.6, wade: 0.7, jump: 6.6, gravity: 18, radius: 0.4, maxSlope: 1.25, deepest: -1.4, swim: 0.62, float: -1.05 };

export interface Body { x: number; y: number; z: number; vy: number; heading: number; speed: number; grounded: boolean; /** Đang bơi. */ swim?: boolean; /** Đang lặn dưới mặt nước. */ under?: boolean }
/** Hướng đi theo trục thế giới, không phụ thuộc máy quay. */
export interface MoveInput { dx: number; dz: number; run: boolean; jump: boolean; /** Hệ số tốc độ và lực nhảy (ăn phở, uống cà phê, đi xe). */ speed?: number; spring?: number; /** Lúc bơi: -1 lặn xuống, 1 ngoi lên. */ dive?: number }

export function spawnBody(m: MapData): Body {
  const s = m.spawn;
  return { x: s.x, y: floorHeight(m, s.x, s.z), z: s.z, vy: 0, heading: s.ry, speed: 0, grounded: true };
}

/** Luật di chuyển, dùng chung cho máy người chơi và máy chủ sau này. */
export function stepBody(b: Body, input: MoveInput, dt: number, m: MapData, collision: Collision) {
  const len = Math.hypot(input.dx, input.dz), lut = dang(b.x, b.z), bien = SEA + lut;
  b.speed = 0;
  if (len > 0) {
    b.speed = (input.run ? TUNING.run : TUNING.walk) * (b.swim ? TUNING.swim * (b.under ? 1.3 : 1) : b.y < lut && b.y > bien - 1.5 && (!lut || b.y < bien) ? TUNING.wade : 1) * (input.speed ?? 1);
    // Đi nhanh thì chia bước nhỏ để không xuyên qua vách mỏng.
    const parts = Math.max(1, Math.ceil((b.speed * dt) / 0.2)), k = (b.speed * dt) / len / parts, dx = input.dx * k, dz = input.dz * k;
    for (let i = 0; i < parts; i++) {
      // Bị chặn thì thử trượt dọc từng trục.
      if (!tryMove(b, dx, dz, m, collision) && !tryMove(b, dx, 0, m, collision) && !tryMove(b, 0, dz, m, collision)) break;
    }
    const diff = Math.atan2(dx, dz) - b.heading;
    b.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-12 * dt));
  }
  const floor = floorHeight(m, b.x, b.z, b.y + STEP), deep = floor - lut < TUNING.deepest;
  b.swim = deep && b.y <= bien + TUNING.float + 0.08;
  if (b.swim && (b.under || (input.dive ?? 0) < 0)) {
    const top = bien + TUNING.float;
    b.vy += ((input.dive ?? 0) * 3.6 - b.vy) * (1 - Math.exp(-4 * dt));
    b.y = Math.min(top, Math.max(floor + 0.35, b.y + b.vy * dt));
    b.under = b.y < top - 0.2; b.grounded = true;
    return;
  }
  b.under = false;
  if (b.swim) { b.vy = 0; b.grounded = true; b.y += (bien + TUNING.float - b.y) * (1 - Math.exp(-6 * dt)); return; }
  b.grounded = b.y <= floor + 0.05;
  if (b.grounded && input.jump) { b.vy = TUNING.jump * (input.spring ?? 1); b.grounded = false; }
  b.vy -= TUNING.gravity * (b.y > CAO_VU_TRU && b.y < CAO_HANG ? 0.3 : 1) * dt;
  b.y += b.vy * dt;
  if (deep) { if (b.y < bien + TUNING.float) { b.y = bien + TUNING.float; b.vy = 0; } return; }
  // Bám đất khi xuống dốc thoải để không bị nảy.
  if (b.y <= floor || (b.vy <= 0 && b.y - floor < 0.3)) { b.y = floor; b.vy = 0; b.grounded = true; }
}

/** Bậc cao nhất bước lên được mà không cần nhảy. */
const STEP = 0.7;

function tryMove(b: Body, dx: number, dz: number, m: MapData, collision: Collision): boolean {
  const [x, z] = collision.resolve(b.x + dx, b.z + dz, TUNING.radius, b.y);
  const dist = Math.hypot(x - b.x, z - b.z);
  if (dist < 1e-5 || Math.abs(x) > HALF - 24 || Math.abs(z) > HALF - 24) return false;
  const deck = deckAt(m, x, z);
  // Từ dưới nước không trèo ngang lên sàn gỗ được.
  if (deck && b.y < deck.y - 0.6) return false;
  const now = floorHeight(m, b.x, b.z, b.y + STEP), next = floorHeight(m, x, z, b.y + STEP);
  // Dốc quá thì trượt lại; bậc thềm thấp hoặc đang nhảy cao hơn thì qua được.
  if (next - now > STEP * 0.6 && next > b.y + 0.25 && (next - now) / dist > TUNING.maxSlope) return false;
  if (!b.swim && next > b.y + 0.02 && (next - now) / dist > TUNING.maxSlope && next - now > 0.02 && next - b.y > 0.32) return false;
  b.x = x;
  b.z = z;
  return true;
}
