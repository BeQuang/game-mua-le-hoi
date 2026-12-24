import type { Builder } from '../core/Builder';
import type { HouseKind, MapData } from '../data/map-thu-nghiem';

/** Nhà ngoài phố, lấy từ mô hình Blender. Mặt tiền hướng về +z, gốc toạ độ ở mặt đất. */
export function house(b: Builder, h: MapData['houses'][number]) {
  const kind: HouseKind = h.kind ?? 'ba-gian', tints = { tuong: h.wall };
  if (kind === 'ba-gian') return b.model('nha-ba-gian', {}, tints);
  if (kind === 'san') return b.model('nha-san', {}, tints);
  const floors = h.floors ?? 2;
  b.model('nha-ong-tret', {}, tints);
  for (let f = 1; f < floors; f++) {
    b.model('nha-ong-lau', { y: f * 3 }, tints);
    if (f % 2) b.model('nha-ong-phoi', { y: f * 3 });
  }
  return b.model('nha-ong-mai', { y: floors * 3 }, tints);
}
