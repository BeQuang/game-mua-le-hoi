/**
 * MAP THỬ NGHIỆM: đảo nhỏ bán kính khoảng 46 m.
 * Muốn đổi bố cục thì sửa số trong file này, không cần đụng tới mã khác.
 * Trục: x tăng về phía đông, z tăng về phía nam. Đơn vị: mét.
 * ry là hướng mặt tiền: 0 = nam, Math.PI = bắc, Math.PI/2 = đông, -Math.PI/2 = tây.
 */
export type TreeKind = 'cay' | 'dua' | 'tre';

export interface Spot { x: number; z: number }

export interface MapData {
  name: string;
  radius: number;
  groundY: number;
  seaY: number;
  plazaRadius: number;
  spawn: { x: number; z: number; ry: number };
  pond: { x: number; z: number; r: number };
  hills: { x: number; z: number; h: number; w: number }[];
  dinh: { x: number; z: number; ry: number };
  houses: { x: number; z: number; ry: number; wall: string }[];
  trees: { kind: TreeKind; x: number; z: number; s: number }[];
  coins: [number, number][];
  /** Đồ dùng và trang trí mùa Tết. */
  tet: {
    pot: Spot; table: Spot; wood: Spot; jar: Spot; stall: Spot & { ry: number }; pole: Spot; chicken: Spot;
    leaves: [number, number][];
    blossoms: { kind: 'dao' | 'mai'; x: number; z: number; s: number }[];
  };
}

export const MAP_THU_NGHIEM: MapData = {
  name: 'Map thử nghiệm',
  radius: 46,
  groundY: 0.6,
  seaY: -0.6,
  plazaRadius: 9,
  spawn: { x: 0, z: 13, ry: Math.PI },
  pond: { x: 20, z: 20, r: 8 },
  hills: [{ x: -25, z: -21, h: 6, w: 9 }],
  dinh: { x: 0, z: -21, ry: 0 },
  houses: [
    { x: -20, z: 5, ry: Math.PI / 2, wall: '#f3dca0' },
    { x: 20, z: 2, ry: -Math.PI / 2, wall: '#cfe3d4' },
    { x: -11, z: 25, ry: Math.PI, wall: '#f0c9a4' },
  ],
  trees: [
    { kind: 'cay', x: 10, z: 13, s: 1.3 }, { kind: 'cay', x: -13, z: -9, s: 1.1 },
    { kind: 'cay', x: 14, z: -12, s: 1.2 }, { kind: 'cay', x: 28, z: -8, s: 1 },
    { kind: 'cay', x: -28, z: 14, s: 1.2 }, { kind: 'cay', x: 3, z: 31, s: 1.1 },
    { kind: 'dua', x: 33, z: 12, s: 1.1 }, { kind: 'dua', x: -35, z: 3, s: 1.2 },
    { kind: 'dua', x: 10, z: 35, s: 1 }, { kind: 'dua', x: -22, z: 29, s: 1.1 },
    { kind: 'dua', x: 34, z: -4, s: 1 }, { kind: 'dua', x: -14, z: 34, s: 1.2 },
    { kind: 'tre', x: 21, z: -24, s: 1 }, { kind: 'tre', x: 26, z: -20, s: 1.1 },
    { kind: 'tre', x: 17, z: -29, s: 0.9 },
  ],
  coins: [[-25, -21], [20, 20], [-11, 17], [28, -15], [0, -11], [-30, -8], [30, 6], [4, 26], [-18, 21], [-20, -12], [11, -24], [-3, 36]],
  tet: {
    pot: { x: 0, z: -3 },
    table: { x: -4.5, z: -4.5 },
    wood: { x: -14, z: -3 },
    jar: { x: 12.5, z: 6.5 },
    stall: { x: -6.2, z: 4.6, ry: 2.2 },
    pole: { x: 5.6, z: -5.6 },
    chicken: { x: -18, z: 14 },
    leaves: [[18, -17], [23, -16], [20.5, -20.5], [27, -23], [13, -19], [22, -27]],
    blossoms: [
      { kind: 'dao', x: -9.5, z: -7.5, s: 1 }, { kind: 'dao', x: 8.8, z: 9, s: 1.1 }, { kind: 'dao', x: -10, z: -15.5, s: 1.2 },
      { kind: 'mai', x: 9.8, z: -7.5, s: 1 }, { kind: 'mai', x: -9.2, z: 10.5, s: 1.1 }, { kind: 'mai', x: 10, z: -15, s: 1.2 },
    ],
  },
};
