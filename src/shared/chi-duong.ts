import { CROSS } from '../data/the-gioi.ts';
import { field, type Road } from './dia-hinh.ts';

/** Chỉ đường: tìm lối ngắn nhất trên mạng đường, từ chỗ đứng tới điểm đã ghim. */
interface Edge { to: string; len: number; road?: Road }
let graph: Map<string, Edge[]> | undefined;
function net() {
  if (graph) return graph;
  graph = new Map();
  const add = (a: string, b: string, len: number, road?: Road) => { graph!.set(a, [...(graph!.get(a) ?? []), { to: b, len, road }]); graph!.set(b, [...(graph!.get(b) ?? []), { to: a, len, road }]); };
  for (const r of field().roads) add(r.a, r.b, r.length, r);
  // Phố làng nối hai cây cầu.
  add('langT', 'langD', Math.hypot(CROSS.langD[0] - CROSS.langT[0], CROSS.langD[1] - CROSS.langT[1]));
  return graph;
}
/** Con đường gần nhất: đường nào, mẫu thứ mấy, cách bao xa. */
export function nearestRoad(x: number, z: number, ok: (r: Road) => boolean = () => true): { road: Road; i: number; d: number } {
  let best = { road: field().roads[0], i: 0, d: Infinity };
  for (const road of field().roads) if (ok(road)) for (let i = 0; i < road.line.length; i++) { const d = Math.hypot(road.line[i].x - x, road.line[i].z - z); if (d < best.d) best = { road, i, d }; }
  return best;
}
export type Line = [number, number][];
export function wayTo(x0: number, z0: number, x1: number, z1: number): { line: Line; length: number } {
  const a = nearestRoad(x0, z0), b = nearestRoad(x1, z1), direct = Math.hypot(x1 - x0, z1 - z0);
  if (direct < 30 || (a.d > direct && b.d > direct)) return { line: [[x0, z0], [x1, z1]], length: direct };
  const pts = (r: Road, i: number, j: number): Line => { const o: Line = []; for (let k = i; i <= j ? k <= j : k >= j; k += i <= j ? 1 : -1) o.push([r.line[k].x, r.line[k].z]); return o; };
  const wrap = (mid: Line) => { const line: Line = [[x0, z0], ...mid, [x1, z1]]; let length = 0; for (let k = 1; k < line.length; k++) length += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); return { line, length }; };
  if (a.road === b.road) return wrap(pts(a.road, a.i, b.i));
  const g = net(), gap = (r: Road) => r.length / (r.line.length - 1), dist = new Map<string, number>(), back = new Map<string, { from: string; road?: Road }>(), open = new Set<string>();
  dist.set(a.road.a, a.i * gap(a.road)); dist.set(a.road.b, a.road.length - a.i * gap(a.road));
  open.add(a.road.a); open.add(a.road.b);
  const tail: Record<string, number> = { [b.road.a]: b.i * gap(b.road), [b.road.b]: b.road.length - b.i * gap(b.road) };
  let goal = '', best = Infinity;
  while (open.size) {
    let at = '';
    for (const n of open) if (!at || dist.get(n)! < dist.get(at)!) at = n;
    const d = dist.get(at)!;
    open.delete(at);
    if (d >= best) break;
    if (at in tail && d + tail[at] < best) { best = d + tail[at]; goal = at; }
    for (const e of g.get(at) ?? []) if (d + e.len < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, d + e.len); back.set(e.to, { from: at, road: e.road }); open.add(e.to); }
  }
  if (!goal) return { line: [[x0, z0], [x1, z1]], length: direct };
  let mid: Line = pts(b.road, goal === b.road.a ? 0 : b.road.line.length - 1, b.i), at = goal;
  for (let step = back.get(at); step; step = back.get(at)) { const r = step.road; mid = [...(r ? pts(r, r.a === step.from ? 0 : r.line.length - 1, r.a === step.from ? r.line.length - 1 : 0) : [CROSS[step.from], CROSS[at]]), ...mid]; at = step.from; }
  return wrap([...pts(a.road, a.i, at === a.road.a ? 0 : a.road.line.length - 1), ...mid]);
}
