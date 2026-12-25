import { PHIM } from '../data/phim.ts';
import { CAO_VU_TRU, caoTrang } from './mat-trang.ts';
import type { MapData } from '../data/map-thu-nghiem.ts';
import { HALF, RUNWAY, RUNWAY2, SEA } from '../data/the-gioi.ts';
import { XE, type XeId, type XeSpec } from '../data/xe.ts';
import type { Collision } from './Collision.ts';
import { bigHeight, deckHeight, inVillage, isWater, roadGap } from './dia-hinh.ts';
import { dang, matNuoc } from './lut.ts';
import { floorHeight, groundHeight } from './terrain.ts';

/** Luật lái xe, thuyền, máy bay. Kiểu trò chơi: dễ lái, không mô phỏng từng bánh. Không dùng Three.js. */
export interface XeBody {
  id: XeId; x: number; y: number; z: number; heading: number;
  /** Tốc độ dọc thân, trôi ngang, tốc độ lên xuống. */
  v: number; slip: number; vy: number;
  pitch: number; roll: number; steer: number; grounded: boolean;
}
export interface XeInput { gas: number; steer: number; /** Phanh tay, hoặc bay lên. */ up: boolean; /** Bay xuống, hoặc tăng tốc. */ down: boolean; boost?: number }
/** Chuyện vừa xảy ra trong bước này, để phát tiếng và báo người chơi. */
export type XeEvent = { kind: 'va'; force: number } | { kind: 'chim' } | { kind: 'roi'; force: number } | null;

export const newXe = (id: XeId, x: number, z: number, heading: number, m: MapData): XeBody =>
  ({ id, x, z, y: XE[id].way === 'nuoc' ? SEA : id === 'xe-trang' ? caoTrang(x, z)! : floorHeight(m, x, z), heading, v: 0, slip: 0, vy: 0, pitch: 0, roll: 0, steer: 0, grounded: true });

const near = (a: number, b: number, k: number) => a + (b - a) * k;
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const CEILING = 330, EDGE = HALF - 30, SINK = -1.25;

/** Đang chạy trên mặt đường cứng. */
export const onPavement = (x: number, z: number) => (inVillage(x, z) ? Math.abs(z - 40) < 4 : roadGap(x, z) < -0.6 || (Math.abs(z - PHIM.z) < 4.6 && Math.abs(x - PHIM.x) < 78) || [RUNWAY, RUNWAY2].some((r) => Math.abs(z - r.z) < r.w / 2 && x > r.x0 && x < r.x1) || (x > 463 && x < 698 && z > -256 && z < -208) || (x > 498 && x < 662 && z > -182 && z < -161.4) || !!deckHeight(x, z));

export function stepXe(b: XeBody, i: XeInput, dt: number, m: MapData, c: Collision): XeEvent {
  const s = XE[b.id];
  b.steer = near(b.steer, i.steer, 1 - Math.exp(-(Math.abs(i.steer) > 0.05 ? 7 : 11) * dt));
  return s.way === 'bo' ? drive(b, s, i, dt, m, c) : s.way === 'nuoc' ? sail(b, s, i, dt, m, c) : s.way === 'len-thang' ? hover(b, s, i, dt, m, c) : fly(b, s, i, dt, m, c);
}

/** Dời xe theo vận tốc, bật ra khi chạm vật cản. Trả về lực va. */
function shift(b: XeBody, s: XeSpec, dx: number, dz: number, c: Collision, ok: (x: number, z: number) => boolean): number {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.45)), sin = Math.sin(b.heading), cos = Math.cos(b.heading), arm = Math.max(0, s.long - s.half), y = b.y + 0.4;
  let hit = 0;
  if (Math.abs(b.v) > 4 && s.way === 'bo') for (const e of [arm, -arm]) { const lost = c.smash(b.x + dx + sin * e, b.z + dz + cos * e, s.half + 0.15, y, Math.abs(b.v)); if (lost) b.v *= 1 - lost; }
  for (let k = 0; k < n; k++) {
    let x = b.x + dx / n, z = b.z + dz / n;
    if (!ok(x, z)) {
      // Cạ bờ thì trượt dọc theo bờ, chỉ dừng hẳn khi cả hai phía đều cụt.
      if (ok(b.x + dx / n, b.z)) z = b.z; else if (ok(b.x, b.z + dz / n)) x = b.x; else return hit + Math.abs(b.v);
      b.v *= 0.975; hit = Math.max(hit, Math.abs(b.v) * 0.25);
    }
    for (const e of arm ? [arm, -arm] : [0]) {
      const px = x + sin * e, pz = z + cos * e, [qx, qz] = c.resolve(px, pz, s.half, y), ux = qx - px, uz = qz - pz, l = Math.hypot(ux, uz);
      if (l < 1e-4) continue;
      if (c.cham) c.vaXe = c.cham;
      x += ux; z += uz;
      // Đâm thẳng thì mất đà nhiều, quệt sườn thì mất ít và mũi xe lệch ra.
      const head = Math.abs((ux * sin + uz * cos) / l);
      hit = Math.max(hit, head * Math.abs(b.v));
      b.v *= 1 - 0.55 * head * head - 0.02;
      if (arm) b.heading += (Math.sign(e) * (ux * cos - uz * sin) * 0.22) / arm;
    }
    if (!ok(x, z)) return hit;
    b.x = Math.max(-EDGE, Math.min(EDGE, x)); b.z = Math.max(-EDGE, Math.min(EDGE, z));
  }
  return hit;
}

function drive(b: XeBody, s: XeSpec, i: XeInput, dt: number, m: MapData, c: Collision): XeEvent {
  const hard = onPavement(b.x, b.z), ngap = dang(b.x, b.z) && matNuoc(b.x, b.z) > b.y + 0.35, top = s.top * (hard ? 1 : s.rough) * (i.boost ?? 1) * (ngap ? 0.3 : 1), slow = b.v > top;
  if (b.grounded) {
    if (i.gas > 0) b.v += slow ? -6 * dt : s.pull * (i.boost ?? 1) * i.gas * (1 - 0.75 * Math.max(0, b.v / top)) * (b.v < 0 ? 2.4 : 1) * dt;
    else if (i.gas < 0) b.v = b.v > 0.4 ? Math.max(0, b.v - s.pull * 2.2 * dt) : Math.max(-s.top * 0.3, b.v - s.pull * 0.6 * dt);
    else b.v -= Math.sign(b.v) * Math.min(Math.abs(b.v), (1.4 + Math.abs(b.v) * (hard ? 0.12 : 0.4)) * dt);
    if (slow) b.v -= (b.v - top) * 1.6 * dt;
    if (i.up) b.v -= Math.sign(b.v) * Math.min(Math.abs(b.v), (i.gas > 0 && Math.abs(b.steer) > 0.3 ? 5 : 9) * dt);
    const f = Math.abs(b.v), grip = Math.min(1, f / 5) / (1 + f * 0.022), turn = -b.steer * s.turn * grip * Math.sign(b.v || 1) * (i.up ? 1.45 : 1);
    b.heading += turn * dt;
    // Phanh tay khi cua thì đuôi xe văng ra.
    b.slip = near(b.slip, i.up && f > 7 ? -turn * f * 0.42 : -turn * f * 0.05, 1 - Math.exp(-(i.up ? 3.5 : 6) * dt));
  }
  const sin = Math.sin(b.heading), cos = Math.cos(b.heading), was = b.y;
  const force = shift(b, s, (sin * b.v + cos * b.slip) * dt, (cos * b.v - sin * b.slip) * dt, c, (x, z) => {
    const f = floorHeight(m, x, z, b.y + 0.9);
    if (f - b.y < 0.62) { if (b.grounded && f > b.y) b.y = f; return true; }
    return false;
  });
  if (force && force >= Math.abs(b.v)) b.v *= -0.25;
  const floor = floorHeight(m, b.x, b.z, b.y + 0.9);
  if (floor < SINK && b.y < matNuoc(b.x, b.z) - 0.2) return { kind: 'chim' };
  const drop = b.vy;
  if (b.grounded && b.y - floor < 0.34 + Math.abs(b.v) * 0.012 && !(b.vy > 2.5)) { b.vy = (floor - was) / Math.max(dt, 0.001); b.y = floor; } else { b.vy = Math.min(b.vy, 9) - (b.y > CAO_VU_TRU ? 5.5 : 17) * dt; b.y += b.vy * dt; b.grounded = false; }
  let event: XeEvent = null;
  if (b.y <= floor) { if (!b.grounded && drop < -9) event = { kind: 'roi', force: -drop }; b.y = floor; b.vy = Math.max(0, Math.min(b.vy, 6)); b.grounded = true; }
  // Thân xe nghiêng theo mặt đường.
  if (b.grounded) {
    const h = (f: number, r: number) => floorHeight(m, b.x + sin * f + cos * r, b.z + cos * f - sin * r, b.y + 0.9), L = s.long * 0.75, W = s.half;
    const pitch = Math.atan2(h(-L, 0) - h(L, 0), L * 2), roll = Math.atan2(h(0, W) - h(0, -W), W * 2), lean = s.pose === 'lai' && s.hum ? b.steer * Math.min(0.5, Math.abs(b.v) * 0.028) : -b.steer * Math.min(0.06, Math.abs(b.v) * 0.004), k = 1 - Math.exp(-12 * dt);
    b.pitch = near(b.pitch, Math.max(-0.7, Math.min(0.7, pitch)), k);
    b.roll = near(b.roll, Math.max(-0.5, Math.min(0.5, roll)) + lean, k);
  }
  return event ?? (force > 4 ? { kind: 'va', force } : null);
}

function sail(b: XeBody, s: XeSpec, i: XeInput, dt: number, _m: MapData, c: Collision): XeEvent {
  const top = s.top * (i.boost ?? 1);
  if (i.gas > 0) b.v += s.pull * i.gas * (1 - 0.8 * Math.max(0, b.v / top)) * dt; else if (i.gas < 0) b.v = Math.max(-top * 0.3, b.v - s.pull * 0.9 * dt);
  b.v -= b.v * (i.up ? 1.4 : 0.22) * dt;
  const f = Math.abs(b.v), turn = -b.steer * s.turn * Math.max(Math.min(1, f / 6), i.gas ? 0.45 : 0) * Math.sign(f > 3 ? b.v : i.gas || 1);
  b.heading += turn * dt;
  b.slip = near(b.slip, -turn * f * 0.3, 1 - Math.exp(-2.5 * dt));
  const sin = Math.sin(b.heading), cos = Math.cos(b.heading);
  const force = shift(b, s, (sin * b.v + cos * b.slip) * dt, (cos * b.v - sin * b.slip) * dt, c, (x, z) => (inVillage(x, z) ? groundHeight(_m, x, z) < SEA - 0.4 : isWater(x, z) || (dang(x, z) > 0 && bigHeight(x, z) < matNuoc(x, z) - 0.35)) && Math.abs(x) < EDGE && Math.abs(z) < EDGE);
  if (force && force >= Math.abs(b.v)) b.v *= -0.3;
  b.y = matNuoc(b.x, b.z);
  b.pitch = near(b.pitch, -Math.min(0.16, Math.max(0, b.v) * 0.006), 1 - Math.exp(-4 * dt));
  b.roll = near(b.roll, b.steer * Math.min(0.3, f * 0.013), 1 - Math.exp(-5 * dt));
  return force > 4 ? { kind: 'va', force } : null;
}

const level = (b: XeBody, m: MapData) => Math.max(floorHeight(m, b.x, b.z, b.y + 1.2), matNuoc(b.x, b.z));

/** Trực thăng: Space lên, Shift xuống, W S tiến lùi, A D xoay. */
function hover(b: XeBody, s: XeSpec, i: XeInput, dt: number, m: MapData, c: Collision): XeEvent {
  const air = !b.grounded, k = 1 - Math.exp(-1.7 * dt);
  b.vy = near(b.vy, i.up ? s.pull * 0.9 : i.down ? s.pull * -0.8 : 0, 1 - Math.exp(-2.6 * dt));
  if (air) { b.v = near(b.v, i.gas > 0 ? s.top * (i.boost ?? 1) : i.gas < 0 ? -s.top * 0.4 : 0, i.gas ? k * 0.7 : k * 0.8); b.heading -= b.steer * s.turn * dt; } else b.v = 0;
  b.slip = near(b.slip, 0, k);
  const force = shift(b, s, Math.sin(b.heading) * b.v * dt, Math.cos(b.heading) * b.v * dt, c, (x, z) => floorHeight(m, x, z, b.y + 1.2) < b.y + 1);
  if (force > 0) b.v *= -0.3;
  b.y = Math.min(CEILING, b.y + b.vy * dt);
  const floor = level(b, m), fall = b.vy;
  b.grounded = false;
  if (b.y <= floor + 0.02) { b.y = floor; b.vy = Math.max(0, b.vy); b.grounded = !i.up; }
  b.pitch = near(b.pitch, air ? (b.v / s.top) * 0.0094 * s.top : 0, 1 - Math.exp(-3 * dt));
  b.roll = near(b.roll, air ? b.steer * 0.026 * s.pull * Math.min(1, 0.4 + Math.abs(b.v) / 20) : 0, 1 - Math.exp(-3 * dt));
  return force > 4 ? { kind: 'va', force } : b.grounded && fall < -7.5 ? { kind: 'roi', force: -fall } : null;
}

/** Máy bay và diều lượn: giữ Space để ngóc mũi, Shift để chúi, A D để nghiêng cánh. */
function fly(b: XeBody, s: XeSpec, i: XeInput, dt: number, m: MapData, c: Collision): XeEvent {
  const glide = s.way === 'luon', lift = glide ? 6 : 17, want = i.up ? -0.5 : i.down ? 0.5 : 0;
  if (glide) {
    // Diều không có máy: chúi thì nhanh, ngóc thì chậm dần.
    if (b.grounded) { b.v = i.gas > 0 ? Math.min(9, b.v + 7 * dt) : Math.max(0, b.v - 10 * dt); } else b.v = near(b.v, 13 + Math.max(-0.35, b.pitch) * 24, 1 - Math.exp(-0.8 * dt));
  } else if (i.gas > 0) b.v = Math.min(s.top * (i.boost ?? 1), b.v + s.pull * (1 - 0.6 * (b.v / s.top)) * dt);
  else if (i.gas < 0) b.v = Math.max(b.grounded ? -3 : 14, b.v - s.pull * 1.1 * dt);
  else b.v -= (b.grounded ? 3 : 0.8) * Math.sign(b.v) * dt * (b.grounded || b.v > 26 ? 1 : 0);
  if (b.grounded) {
    b.heading -= b.steer * 1.1 * Math.min(1, Math.abs(b.v) / 6) * dt;
    b.pitch = near(b.pitch, i.up && b.v > lift * 0.85 ? -0.24 : 0, 1 - Math.exp(-4 * dt));
    b.roll = near(b.roll, 0, 1 - Math.exp(-6 * dt));
    if (b.v > lift && (i.up || glide)) { b.grounded = false; b.vy = glide ? 2.5 : 1.5; }
  } else {
    b.pitch = near(b.pitch, want + (b.v < lift ? 0.35 : 0) + (glide && !want ? 0.05 : 0), 1 - Math.exp(-1.9 * dt));
    b.roll = near(b.roll, b.steer * (glide ? 0.75 : 0.95), 1 - Math.exp(-2.6 * dt));
    b.heading -= Math.sin(b.roll) * (glide ? 1.05 : 1.15) * dt;
    b.vy = near(b.vy, -Math.sin(b.pitch) * b.v - (glide ? 0.9 + Math.max(0, -b.pitch) * 7 : 0), 1 - Math.exp(-3.5 * dt));
  }
  const force = shift(b, s, Math.sin(b.heading) * Math.cos(b.pitch) * b.v * dt, Math.cos(b.heading) * Math.cos(b.pitch) * b.v * dt, c, (x, z) => floorHeight(m, x, z, b.y + 1.2) < b.y + (b.grounded ? 0.7 : 2.2));
  if (force > 0) { b.v *= 0.4; if (!b.grounded) b.vy = -2; if (force > 9) return { kind: 'roi', force: 20 }; }
  if (b.grounded) {
    const f = level(b, m);
    if (b.y - f > 0.7) { b.grounded = false; b.vy = 0; } else b.y = f;
  } else {
    b.y = Math.min(CEILING, b.y + b.vy * dt);
    const f = level(b, m);
    if (b.y <= f) { const hard = -b.vy, wet = f <= matNuoc(b.x, b.z) + 0.05; b.y = f; b.grounded = true; b.vy = 0; if (wet) return { kind: 'chim' }; if (hard > 8.5 || Math.abs(b.roll) > 0.7) { b.v *= 0.3; return { kind: 'roi', force: hard + 4 }; } }
  }
  // Tới rìa thế giới thì gió đẩy quay đầu.
  if (Math.abs(b.x) > EDGE - 30 || Math.abs(b.z) > EDGE - 30) b.heading += angle(Math.atan2(-b.x, -b.z) - b.heading) * 1.2 * dt;
  return null;
}
