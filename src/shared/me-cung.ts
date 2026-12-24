/** Mê cung cây xén ở Đảo Trăng Rằm: 10 x 8 ô, mỗi ô 5,6 m, cửa vào phía bắc, cửa ra phía nam trước Dinh Nguyệt. */
export const MC = { x0: 172, z0: 700, cell: 5.6, nx: 10, nz: 8, vao: 4, ra: 5 };
/** Tâm ô (i, j). */
export const oMe = (i: number, j: number): [number, number] => [MC.x0 + (i + 0.5) * MC.cell, MC.z0 + (j + 0.5) * MC.cell];
export const trongMe = (x: number, z: number, pad = 0) => x > MC.x0 - pad && x < MC.x0 + MC.nx * MC.cell + pad && z > MC.z0 - pad && z < MC.z0 + MC.nz * MC.cell + pad;

const { nx, nz } = MC;
/** Cửa mở giữa hai ô kề nhau: `e` sang đông, `s` sang nam. */
const open = { e: new Set<number>(), s: new Set<number>() }, id = (i: number, j: number) => j * nx + i;
let seed = 20261224;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gate = (i: number, j: number, a: number, b: number) => (a !== i ? open.e.add(id(Math.min(i, a), j)) : open.s.add(id(i, Math.min(j, b))));
{
  const seen = new Set([0]), path: [number, number][] = [[0, 0]];
  while (path.length) {
    const [i, j] = path.at(-1)!, next = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([a, b]) => [i + a, j + b] as const).filter(([a, b]) => a >= 0 && b >= 0 && a < nx && b < nz && !seen.has(id(a, b)));
    if (!next.length) { path.pop(); continue; }
    const [a, b] = next[Math.floor(rnd() * next.length)];
    gate(i, j, a, b); seen.add(id(a, b)); path.push([a, b]);
  }
  // Phá thêm vài vách để có đường vòng, né nhau được.
  for (let k = 0; k < 24; k++) { const i = Math.floor(rnd() * (nx - 1)), j = Math.floor(rnd() * (nz - 1)); if (rnd() < 0.5) open.e.add(id(i, j)); else open.s.add(id(i, j)); }
}
/** Hai ô kề nhau có thông nhau không. */
export const thong = (i: number, j: number, a: number, b: number) => (a !== i ? open.e.has(id(Math.min(i, a), j)) : open.s.has(id(i, Math.min(j, b))));
/** Các đoạn rào: tâm và hướng (0 là nằm ngang theo trục x). */
export const RAO: { x: number; z: number; ry: number }[] = [];
for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
  const x = MC.x0 + i * MC.cell, z = MC.z0 + j * MC.cell, h = MC.cell / 2;
  if (i < nx && !(j > 0 && j < nz ? open.s.has(id(i, j - 1)) : (j === 0 && i === MC.vao) || (j === nz && i === MC.ra))) RAO.push({ x: x + h, z, ry: 0 });
  if (j < nz && !(i > 0 && i < nx && open.e.has(id(i - 1, j)))) RAO.push({ x, z: z + h, ry: Math.PI / 2 });
}
/** Đường ngắn nhất trong mê cung, trả về tâm các ô. */
export function duongMe(a: [number, number], b: [number, number]): [number, number][] {
  const from = new Map<number, number>([[id(...a), -1]]), line = [a];
  for (const [i, j] of line) {
    if (i === b[0] && j === b[1]) break;
    for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (p >= 0 && q >= 0 && p < nx && q < nz && !from.has(id(p, q)) && thong(i, j, p, q)) { from.set(id(p, q), id(i, j)); line.push([p, q]); }
  }
  const out: [number, number][] = [];
  for (let k = id(...b); k >= 0; k = from.get(k) ?? -1) out.unshift(oMe(k % nx, Math.floor(k / nx)));
  return out;
}
export const oCua = (x: number, z: number): [number, number] => [Math.max(0, Math.min(nx - 1, Math.floor((x - MC.x0) / MC.cell))), Math.max(0, Math.min(nz - 1, Math.floor((z - MC.z0) / MC.cell)))];
