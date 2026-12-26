import type { MapData } from '../data/map-thu-nghiem.ts';
import type { Circle, Collision } from './Collision.ts';
import { HALF, SEA } from '../data/the-gioi.ts';
import { dang } from './lut.ts';
import { CAO_HANG } from './hang.ts';
import { CAO_VU_TRU } from './mat-trang.ts';
import { deckAt, floorHeight } from './terrain.ts';

/** Chỉnh cảm giác điều khiển ở đây. */
export const TUNING = { walk: 4.6, run: 7.6, wade: 0.7, jump: 6.6, gravity: 18, radius: 0.4, maxSlope: 1.25, deepest: -1.4, swim: 0.62, float: -1.05, /** Bắt đà, dừng lại, lái giữa không trung, dưới nước: số lớn là ăn ngay. */ bat: 13, ham: 14, bay: 14, boi: 5 };

export interface Body { x: number; y: number; z: number; vy: number; heading: number; speed: number; grounded: boolean; /** Đang bơi. */ swim?: boolean; /** Đang lặn dưới mặt nước. */ under?: boolean;
  /** Vận tốc thật trên mặt đất, có đà. */ vx?: number; vz?: number;
  /** Cú va trong bước này: hướng bật ra, lực (m/s lao thẳng vào), chỗ chạm, vật chạm (null là tường). */ va?: { nx: number; nz: number; luc: number; x: number; z: number; vat: Circle | null } | null;
  /** Vừa chạm đất với tốc độ rơi này; 0 là không. */ roi?: number }
/** Hướng đi theo trục thế giới, không phụ thuộc máy quay. */
export interface MoveInput { dx: number; dz: number; run: boolean; jump: boolean; /** Hệ số tốc độ và lực nhảy (ăn phở, uống cà phê, đi xe). */ speed?: number; spring?: number; /** Lúc bơi: -1 lặn xuống, 1 ngoi lên. */ dive?: number }

export function spawnBody(m: MapData): Body {
  const s = m.spawn;
  return { x: s.x, y: floorHeight(m, s.x, s.z), z: s.z, vy: 0, heading: s.ry, speed: 0, grounded: true };
}

/** Luật di chuyển, dùng chung cho máy người chơi và máy chủ sau này. */
export function stepBody(b: Body, input: MoveInput, dt: number, m: MapData, collision: Collision) {
  const len = Math.hypot(input.dx, input.dz), lut = dang(b.x, b.z), bien = SEA + lut;
  let vx = b.vx ?? 0, vz = b.vz ?? 0, mx = 0, mz = 0;
  b.va = null; b.roi = 0;
  if (len > 0) {
    const top = (input.run ? TUNING.run : TUNING.walk) * (b.swim ? TUNING.swim * (b.under ? 1.3 : 1) : b.y < lut && b.y > bien - 1.5 && (!lut || b.y < bien) ? TUNING.wade : 1) * (input.speed ?? 1);
    mx = (input.dx / len) * top; mz = (input.dz / len) * top;
  }
  // Có đà: nhấc chân lên là tăng tốc nhanh dần, thả phím thì lướt thêm một chút rồi dừng.
  const k = 1 - Math.exp(-(b.swim ? TUNING.boi : !b.grounded ? TUNING.bay : len > 0 ? TUNING.bat : TUNING.ham) * dt);
  vx += (mx - vx) * k; vz += (mz - vz) * k;
  if (!len && Math.hypot(vx, vz) < 0.3) vx = vz = 0;
  const v = Math.hypot(vx, vz), x0 = b.x, z0 = b.z;
  // Đi nhanh thì chia bước nhỏ để không xuyên qua vách mỏng. Đứng yên vẫn xét một lần, lỡ xe hay người tông vào.
  const parts = Math.max(1, Math.ceil((v * dt) / 0.2)), dx = (vx * dt) / parts, dz = (vz * dt) / parts;
  for (let i = 0; i < parts; i++) {
    // Bị chặn thì thử trượt dọc từng trục.
    const ok = tryMove(b, dx, dz, m, collision, vx, vz);
    if (!ok && (!v || (!tryMove(b, dx, 0, m, collision, vx, vz) && !tryMove(b, 0, dz, m, collision, vx, vz)))) break;
  }
  if (v) {
    // Tốc độ thật là quãng đã đi được: ủi vào tường thì đứng lại, sượt qua thì chậm đi.
    const ax = (b.x - x0) / dt, az = (b.z - z0) / dt, a = Math.hypot(ax, az), q = a > v ? v / a : 1;
    vx = ax * q; vz = az * q;
  }
  b.vx = vx; b.vz = vz; b.speed = Math.hypot(vx, vz);
  if (b.speed < 0.12) b.speed = 0;
  if (len > 0) {
    const diff = Math.atan2(input.dx, input.dz) - b.heading;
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
  const was = b.grounded;
  b.grounded = b.y <= floor + 0.05;
  if (b.grounded && input.jump) { b.vy = TUNING.jump * (input.spring ?? 1); b.grounded = false; }
  b.vy -= TUNING.gravity * (b.y > CAO_VU_TRU && b.y < CAO_HANG ? 0.3 : 1) * dt;
  b.y += b.vy * dt;
  if (deep) { if (b.y < bien + TUNING.float) { b.y = bien + TUNING.float; b.vy = 0; } return; }
  // Bám đất khi xuống dốc thoải để không bị nảy.
  if (b.y <= floor || (b.vy <= 0 && b.y - floor < 0.3)) { if (!was) b.roi = -b.vy; b.y = floor; b.vy = 0; b.grounded = true; }
}

/** Bậc cao nhất bước lên được mà không cần nhảy. */
const STEP = 0.7;

function tryMove(b: Body, dx: number, dz: number, m: MapData, collision: Collision, vx: number, vz: number): boolean {
  let [x, z] = collision.resolve(b.x + dx, b.z + dz, TUNING.radius, b.y, true);
  const c = collision.cham;
  if (c) {
    // Lực tính theo tốc độ tương đối, nên đứng yên mà bị xe tông vẫn thấy đau.
    const luc = -((vx - (c.vat?.vx ?? 0)) * c.nx + (vz - (c.vat?.vz ?? 0)) * c.nz);
    if (!b.va || luc > b.va.luc) b.va = { nx: c.nx, nz: c.nz, luc, x: c.x, z: c.z, vat: c.vat };
    // Lỡ lọt sâu vào vật cản (nhảy lên nóc xe, xe lùi trúng) thì được đẩy ra dần, không nhảy phắt sang chỗ khác.
    const px = x - b.x, pz = z - b.z, l = Math.hypot(px, pz);
    if (c.sau > 0.32 && l > 0.15) { x = b.x + (px / l) * 0.15; z = b.z + (pz / l) * 0.15; }
  }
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
