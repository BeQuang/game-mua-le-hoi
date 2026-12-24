/**
 * MAP THỬ NGHIỆM: đảo nhỏ bán kính khoảng 46 m.
 * Muốn đổi bố cục thì sửa số trong file này, không cần đụng tới mã khác.
 * Trục: x tăng về phía đông, z tăng về phía nam. Đơn vị: mét.
 * ry là hướng mặt tiền: 0 = nam, Math.PI = bắc, Math.PI/2 = đông, -Math.PI/2 = tây.
 */
export type TreeKind = 'cay' | 'dua' | 'tre';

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
  npc: { name: string; x: number; z: number; lines: string[]; done: string[] };
  coins: [number, number][];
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
  npc: {
    name: 'Trưởng làng',
    x: 3.5,
    z: 3,
    lines: ['Chào cháu! Đây là map thử nghiệm của làng.', 'Cháu nhặt giúp ông 5 đồng xu: một đồng trên đồi, một đồng dưới ao, còn lại quanh làng.'],
    done: ['Đủ 5 đồng rồi! Vậy là đi lại, leo dốc, lội nước và nhặt đồ đều chạy tốt.'],
  },
  coins: [[-25, -21], [20, 20], [-11, 17], [28, -15], [0, -11]],
};
