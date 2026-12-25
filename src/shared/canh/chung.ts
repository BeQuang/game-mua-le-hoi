import type { RegionId } from '../../data/the-gioi.ts';
import type { Item } from '../xay-dung.ts';

/** Đồ nghề để một vùng tự đặt địa danh của mình; `xay-dung.ts` gọi trước khi rải nhà dân và cây cối. */
export interface Canh {
  /** Đặt một mô hình, mặc định nằm trên mặt đất. */
  put: (m: string, x: number, z: number, ry?: number, o?: Partial<Item>) => Item;
  /** Công trình có vật cản hình hộp rộng `w`, sâu `d`, cao `h` và chiếm chỗ hình tròn quanh nó. */
  big: (m: string, x: number, z: number, ry: number, w: number, d: number, h: number, o?: Partial<Item>) => Item;
  /** Chiếm chỗ hình chữ nhật cho công trình dài. */
  giu: (x: number, z: number, ry: number, w: number, d: number) => void;
  /** Vật cản vô hình, `y` tính từ mặt đất. */
  chan: (x: number, z: number, ry: number, w: number, d: number, h: number) => void;
  taken: { add: (x: number, z: number, r: number) => void; free: (x: number, z: number, r: number) => boolean };
  spots: { x: number; z: number; region: RegionId }[];
  /** Xúc xắc riêng của vùng, để thêm bớt không làm vùng khác xáo trộn. */
  rnd: () => number;
}
export type DatCanh = (c: Canh) => void;
