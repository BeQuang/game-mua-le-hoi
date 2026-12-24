import type { Spot } from '../data/map-thu-nghiem.ts';

export type Nodes = Record<string, [number, number]>;

/** Đường ngắn nhất giữa hai điểm trên mạng đường làng (Dijkstra). Trả về các điểm phải đi qua, gồm cả điểm đầu. */
export function route(nodes: Nodes, links: [string, string][], from: string, to: string): (Spot & { id: string })[] {
  const dist = new Map<string, number>([[from, 0]]), back = new Map<string, string>(), open = new Set([from]);
  while (open.size) {
    const at = [...open].reduce((a, b) => (dist.get(a)! <= dist.get(b)! ? a : b));
    if (at === to) break;
    open.delete(at);
    for (const [a, b] of links) {
      const next = a === at ? b : b === at ? a : null;
      if (!next) continue;
      const d = dist.get(at)! + Math.hypot(nodes[next][0] - nodes[at][0], nodes[next][1] - nodes[at][1]);
      if (d < (dist.get(next) ?? Infinity)) { dist.set(next, d); back.set(next, at); open.add(next); }
    }
  }
  if (!dist.has(to)) return [];
  const path: string[] = [to];
  while (path[0] !== from) path.unshift(back.get(path[0])!);
  return path.map((id) => ({ id, x: nodes[id][0], z: nodes[id][1] }));
}
