import { HALF } from '../data/the-gioi.ts';
import { Collision } from './Collision.ts';
import { isWater } from './dia-hinh.ts';
import { addWorldCollision } from './xay-dung.ts';
import type { Line } from './chi-duong.ts';

/** Chỉ đường trên nước: lưới ô 8 m, tránh bờ và núi đá, rồi kéo thẳng những khúc không vướng gì. */
const S = 8, N = Math.floor((HALF * 2) / S);
let open: Uint8Array | undefined, solid: Collision | undefined;
const mid = (i: number) => -HALF + (i + 0.5) * S;
/** Thuyền có lọt chỗ này không (chừa mỗi bên vài mét). */
export function clearWater(x: number, z: number, r = 3.2): boolean {
  if (!solid) addWorldCollision(solid = new Collision());
  if (!isWater(x, z) || !isWater(x + r, z) || !isWater(x - r, z) || !isWater(x, z + r) || !isWater(x, z - r)) return false;
  const [a, b] = solid.resolve(x, z, r, -0.7);
  return Math.hypot(a - x, b - z) < 0.05;
}
function grid() { if (!open) { open = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) open[j * N + i] = +clearWater(mid(i), mid(j)); } return open; }
const straight = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= l; t += 4) if (!clearWater(a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l, 2.6)) return false; return true; };

const sees = (a: [number, number], b: [number, number]) => { const g = grid(), l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= l; t += 3) if (!g[Math.floor((a[1] + ((b[1] - a[1]) * t) / l + HALF) / S) * N + Math.floor((a[0] + ((b[0] - a[0]) * t) / l + HALF) / S)]) return false; return true; };

export function waterWay(x0: number, z0: number, x1: number, z1: number): { line: Line; length: number } {
  const g = grid(), ends: Line = [[x0, z0], [x1, z1]], plain = { line: ends, length: Math.hypot(x1 - x0, z1 - z0) };
  if (plain.length < 12 || straight(ends[0], ends[1])) return plain;
  const near = (x: number, z: number) => { const ci = Math.floor((x + HALF) / S), cj = Math.floor((z + HALF) / S); let best = -1, k = 1e9; for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) if (i >= 0 && j >= 0 && i < N && j < N && g[j * N + i]) { const d = Math.hypot(mid(i) - x, mid(j) - z); if (d < k) { k = d; best = j * N + i; } } return best; };
  const a = near(x0, z0), b = near(x1, z1);
  if (a < 0 || b < 0) return plain;
  const cost = new Float64Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), bi = b % N, bj = (b - bi) / N, heap: [number, number][] = [];
  const push = (e: [number, number]) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  cost[a] = 0; push([0, a]);
  while (heap.length) {
    const at = pop()[1];
    if (at === b) break;
    const i = at % N, j = (at - i) / N;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const q = i + u, w = j + v, to = w * N + q;
      if ((!u && !v) || q < 0 || w < 0 || q >= N || w >= N || !g[to] || (u && v && (!g[j * N + q] || !g[w * N + i]))) continue;
      const c = cost[at] + (u && v ? 1.414 : 1);
      if (c < cost[to] - 1e-4) { cost[to] = c; from[to] = at; push([c + Math.hypot(q - bi, w - bj), to]); }
    }
  }
  if (from[b] < 0) return plain;
  const raw: Line = [ends[1]];
  for (let at = b; at >= 0; at = from[at]) raw.push([mid(at % N), mid(Math.floor(at / N))]);
  raw.push(ends[0]); raw.reverse();
  const line: Line = [raw[0]];
  for (let i = 0; i < raw.length - 1;) { let j = Math.min(raw.length - 1, i + 40); while (j > i + 1 && !sees(raw[i], raw[j])) j--; line.push(raw[j]); i = j; }
  let length = 0;
  for (let k = 1; k < line.length; k++) length += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
  return { line, length };
}
