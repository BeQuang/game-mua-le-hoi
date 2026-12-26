/** Nhảy dù: chòi đăng ký ở Sân bay Tân Sơn Nhất và ba bãi đáp, gió mỗi nơi một mạnh. `h` là hướng máy bay thả người. */
export const CHOI_DU = { x: 352, z: -243, ry: Math.PI / 2 };
export const BAI_DAP: { id: string; ten: string; note: string; x: number; z: number; h: number; gio: [number, number] }[] = [
  { id: 'co', ten: 'Bãi cỏ Đảo Cát Bà', note: 'Trời lặng gió, cỏ êm, hợp để tập', x: -383, z: 785, h: 2.4, gio: [0, 0] },
  { id: 'cat', ten: 'Bãi cát Phố Biển', note: 'Gió biển thổi ngang, nhớ bù hướng', x: -880, z: 55, h: -1.2, gio: [1.6, 1.4] },
  { id: 'ngoc', ten: 'Vườn cỏ Phú Quốc', note: 'Gió giật mạnh, lệch một chút là tắm biển', x: 558, z: 548, h: 0.6, gio: [-2.4, 2.3] },
];
