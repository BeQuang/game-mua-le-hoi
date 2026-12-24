/**
 * MAP LÀNG: đảo bán kính khoảng 62 m. Phía bắc là đình và nhà cũ, phía nam là phố làng, chợ và bến câu.
 * Cửa hàng, dân cư và lời thoại của phố làng nằm ở `lang.ts`.
 * Muốn đổi bố cục thì sửa số trong file này, không cần đụng tới mã khác.
 * Trục: x tăng về phía đông, z tăng về phía nam. Đơn vị: mét.
 * ry là hướng mặt tiền: 0 = nam, Math.PI = bắc, Math.PI/2 = đông, -Math.PI/2 = tây.
 */
export type TreeKind = 'cay' | 'dua' | 'tre' | 'chuoi' | 'rom';

export interface Spot { x: number; z: number }

/** Nhà vào trong được: mặt tiền mở, rộng 9 m, sâu 7 m. */
export type PlaceId = 'pho' | 'tap-hoa' | 'net' | 'ca-phe' | 'xe-dap' | 'nha-minh';
export interface Place { id: PlaceId; name: string; x: number; z: number; ry: number; wall: string; roof: string; sign: string; signColor: string }
/** Nhà chỉ nhìn bên ngoài: ba gian, nhà sàn, nhà ống. */
export type HouseKind = 'ba-gian' | 'san' | 'ong';
export interface Rect { x0: number; x1: number; z0: number; z1: number }

export interface MapData {
  name: string;
  radius: number;
  /** Tâm đảo; sân đình luôn ở gốc toạ độ. */
  center: Spot;
  groundY: number;
  seaY: number;
  plazaRadius: number;
  spawn: { x: number; z: number; ry: number };
  pond: { x: number; z: number; r: number };
  hills: { x: number; z: number; h: number; w: number }[];
  dinh: { x: number; z: number; ry: number };
  houses: { x: number; z: number; ry: number; wall: string; kind?: HouseKind; floors?: number }[];
  places: Place[];
  /** Đường đi, mỗi đường là một chuỗi điểm. */
  roads: { width: number; paved?: boolean; points: [number, number][] }[];
  /** Sàn gỗ đi được phía trên mặt nước. */
  decks: (Rect & { y: number })[];
  field: Rect;
  pitch: Rect;
  market: { x: number; z: number; ry: number; color: string; goods: 'ca' | 'rau' | 'qua' | 'hoa' }[];
  cart: Spot & { ry: number };
  gate: Spot;
  lamps: [number, number][];
  trees: { kind: TreeKind; x: number; z: number; s: number }[];
  /** Đồ dùng và trang trí mùa Tết. */
  tet: {
    pot: Spot; table: Spot; wood: Spot; jar: Spot; stall: Spot & { ry: number }; pole: Spot; chicken: Spot;
    leaves: [number, number][];
    blossoms: { kind: 'dao' | 'mai'; x: number; z: number; s: number }[];
  };
}

export const MAP_THU_NGHIEM: MapData = {
  name: 'Làng Mùa Hội',
  radius: 62,
  center: { x: 0, z: 14 },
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
    { x: -38, z: -4, ry: Math.PI / 2, wall: '#9c6b3f', kind: 'san' },
    { x: -37, z: 25, ry: Math.PI / 2, wall: '#d9e4c4' },
    { x: -26, z: 47.5, ry: Math.PI, wall: '#8fc1c9', kind: 'ong', floors: 3 },
    { x: -19.5, z: 47.5, ry: Math.PI, wall: '#f2c879', kind: 'ong', floors: 2 },
    { x: 13, z: 47.5, ry: Math.PI, wall: '#e8a598', kind: 'ong', floors: 2 },
    { x: 19.2, z: 47.5, ry: Math.PI, wall: '#a9c78f', kind: 'ong', floors: 3 },
    { x: 25.4, z: 47.5, ry: Math.PI, wall: '#b7a9d6', kind: 'ong', floors: 2 },
  ],
  places: [
    { id: 'pho', name: 'Quán phở bác Tư', x: -25, z: 33, ry: 0, wall: '#f3dca0', roof: '#b5482a', sign: 'PHỞ BÁC TƯ', signColor: '#c92a2a' },
    { id: 'tap-hoa', name: 'Tạp hoá cô Sáu', x: -13, z: 33, ry: 0, wall: '#cfe3d4', roof: '#2f7f79', sign: 'TẠP HOÁ CÔ SÁU', signColor: '#1f7a4d' },
    { id: 'net', name: 'Tiệm net Rồng Lửa', x: 12, z: 33, ry: 0, wall: '#6a6fa8', roof: '#39406e', sign: 'NET RỒNG LỬA', signColor: '#5b2ec9' },
    { id: 'ca-phe', name: 'Cà phê Bờ Ao', x: 25, z: 33, ry: 0, wall: '#d9b48a', roof: '#6b4426', sign: 'CÀ PHÊ BỜ AO', signColor: '#7a4a21' },
    { id: 'xe-dap', name: 'Tiệm xe chú Ba', x: -9.2, z: 47.5, ry: Math.PI, wall: '#b9cbd9', roof: '#3f6d94', sign: 'XE ĐẠP CHÚ BA', signColor: '#1f5fa8' },
    { id: 'nha-minh', name: 'Nhà của bạn', x: -36, z: 11, ry: Math.PI / 2, wall: '#ffe3b8', roof: '#c2553a', sign: 'NHÀ MÌNH', signColor: '#a8412a' },
  ],
  roads: [
    { width: 6, paved: true, points: [[-32, 40], [32, 40]] },
    { width: 11, paved: true, points: [[-41, 40], [-32, 40]] },
    { width: 2.6, points: [[0, 9], [0, 37]] },
    { width: 3, points: [[0, 43], [0, 58]] },
    { width: 2.4, points: [[-31, 37], [-31, -4], [-33.5, -4]] },
    { width: 2, points: [[-31, 17], [-13, 16], [0, 16]] },
    { width: 2.2, points: [[30.5, 37], [30.5, 22], [29.5, 9], [26.5, 5], [26.5, -9], [16, -7], [9, -3]] },
    { width: 2, points: [[26.5, 6], [22, 9.2], [14.6, 9.6], [9.4, 11], [6.2, 8.2]] },
    { width: 2.4, points: [[0, 0], [-15.5, 5]] }, { width: 2.4, points: [[0, 0], [15.5, 2]] },
    { width: 2.4, points: [[0, 0], [0, -15]] }, { width: 2, points: [[-11, 20.5], [-11, 16]] },
  ],
  decks: [{ x0: -1.7, x1: 1.7, z0: 57, z1: 76.05, y: 0.72 }, { x0: -4, x1: 4, z0: 76, z1: 81, y: 0.72 }],
  field: { x0: 30, x1: 42, z0: -13, z1: 3 },
  pitch: { x0: 32.5, x1: 44.5, z0: 13, z1: 30 },
  market: [
    { x: -38, z: 35.2, ry: 0, color: '#2f7f79', goods: 'ca' }, { x: -34, z: 35.2, ry: 0, color: '#c92a2a', goods: 'rau' },
    { x: -38, z: 45, ry: Math.PI, color: '#e5b02e', goods: 'qua' }, { x: -34, z: 45, ry: Math.PI, color: '#c75b7a', goods: 'hoa' },
  ],
  cart: { x: 6.6, z: 44.8, ry: Math.PI },
  gate: { x: 0, z: 46 },
  lamps: [[-31, 43.6], [-15.6, 43.6], [4.2, 36.4], [18.6, 36.6], [31.8, 43.4], [-4.2, 28], [-33, 19], [-33, 2], [28.4, 12], [2.6, 56], [28, -3]],
  trees: [
    { kind: 'cay', x: 10, z: 13, s: 1.3 }, { kind: 'cay', x: -13, z: -9, s: 1.1 },
    { kind: 'cay', x: 14, z: -12, s: 1.2 }, { kind: 'cay', x: 23, z: -12, s: 1 },
    { kind: 'cay', x: -23, z: 12.5, s: 1.2 }, { kind: 'cay', x: 6.5, z: 28, s: 1.1 },
    { kind: 'dua', x: 47, z: 9, s: 1.1 }, { kind: 'dua', x: -47, z: 3, s: 1.2 },
    { kind: 'dua', x: 9, z: 55, s: 1 }, { kind: 'dua', x: -45, z: 30, s: 1.1 },
    { kind: 'dua', x: 46, z: -4, s: 1 }, { kind: 'dua', x: -11, z: 55.5, s: 1.2 },
    { kind: 'tre', x: 21, z: -24, s: 1 }, { kind: 'tre', x: 26, z: -20, s: 1.1 },
    { kind: 'tre', x: 17, z: -29, s: 0.9 },
    { kind: 'dua', x: 5, z: 58, s: 1.1 }, { kind: 'dua', x: 20, z: 54.5, s: 1 }, { kind: 'dua', x: -31, z: 50, s: 1.1 },
    { kind: 'dua', x: 37, z: 43, s: 1.2 }, { kind: 'dua', x: -47, z: 17, s: 1 }, { kind: 'cay', x: -43, z: 40, s: 1 },
    { kind: 'cay', x: 30, z: 47, s: 1.1 }, { kind: 'cay', x: -5.5, z: 24, s: 0.9 }, { kind: 'cay', x: -44, z: -9, s: 1.2 },
    { kind: 'tre', x: -43.5, z: 6.5, s: 0.9 }, { kind: 'cay', x: 46.5, z: 24, s: 1.1 }, { kind: 'cay', x: 25, z: 9.5, s: 0.8 },
    { kind: 'chuoi', x: -26.5, z: 1.5, s: 1.1 }, { kind: 'chuoi', x: 25, z: -6.6, s: 1 }, { kind: 'chuoi', x: -42.5, z: 20.5, s: 1.1 }, { kind: 'chuoi', x: -16.5, z: 29, s: 1 }, { kind: 'chuoi', x: 37.5, z: 36, s: 1.1 },
    { kind: 'rom', x: 28.7, z: -15.5, s: 0.9 }, { kind: 'rom', x: -43, z: -1.5, s: 0.8 },
  ],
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
