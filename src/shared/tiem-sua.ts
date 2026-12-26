import type { Collision } from './Collision.ts';
import { onPavement } from './xe.ts';
import { bigHeight, field, inVillage } from './dia-hinh.ts';

/** Thợ sửa xe vỉa hè: mỗi vùng có đường lớn một người. Toạ độ chỉ là gần đâu, chỗ ngồi thật do `choNgoi` tìm bên lề đường. */
export const TIEM_SUA: { ten: string; x: number; z: number }[] = [
  { ten: 'Cây xăng Sài Gòn', x: 268, z: -66 }, { ten: 'Bến Thành', x: 330, z: 6 }, { ten: 'Hội An', x: 296, z: 246 }, { ten: 'Tân Sơn Nhất', x: 400, z: -224 },
  { ten: 'Sa Pa', x: -20, z: -274 }, { ten: 'Cần Thơ', x: -290, z: 60 }, { ten: 'Vũng Tàu', x: -290, z: 222 }, { ten: 'Buôn Ma Thuột', x: -574, z: -192 },
  { ten: 'Mũi Né', x: -470, z: 322 }, { ten: 'Hải Phòng', x: 576, z: 30 }, { ten: 'Phú Quốc', x: 566, z: 425 }, { ten: 'Huế', x: 824, z: -620 }, { ten: 'Nha Trang', x: -852, z: 50 }, { ten: 'Mẫu Sơn', x: 110, z: -610 },
];
export interface ChoSua { ten: string; x: number; z: number; /** Quay mặt ra đường. */ ry: number; /** Chỗ đậu xe bên lề. */ dx: number; dz: number }
/** Tìm chỗ bằng phẳng, không vướng gì, sát lề con đường gần nhất. */
export function choNgoi(t: (typeof TIEM_SUA)[number], c: Collision): ChoSua | null {
  const gan = field().roads.filter((r) => r.kind !== 'gach' && !r.a.startsWith('lang')).flatMap((r) => r.line.filter((s) => !s.bridge && !inVillage(s.x, s.z)).map((s) => ({ s, w: r.w, d: Math.hypot(s.x - t.x, s.z - t.z) }))).sort((a, b) => a.d - b.d).slice(0, 90);
  for (const { s, w } of gan) for (const e of [1, -1]) for (const xa of [2.6, 3.8, 5, 6.5, 8]) {
    const k = e * (w / 2 + xa), x = s.x - s.tz * k, z = s.z + s.tx * k, y = bigHeight(x, z), [qx, qz] = c.resolve(x, z, 1.8, y + 0.3);
    if ([[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([a, b]) => onPavement(x + a, z + b))) continue;
    if (y < 0.7 || Math.abs(y - s.y) > 0.9 || Math.hypot(qx - x, qz - z) > 0.02 || Math.abs(bigHeight(x + 1.5, z) - bigHeight(x - 1.5, z)) > 0.6 || Math.abs(bigHeight(x, z + 1.5) - bigHeight(x, z - 1.5)) > 0.6) continue;
    const m = e * (w / 2 - 1.4);
    return { ten: t.ten, x, z, ry: Math.atan2(s.tz * e, -s.tx * e), dx: s.x - s.tz * m, dz: s.z + s.tx * m };
  }
  return null;
}
