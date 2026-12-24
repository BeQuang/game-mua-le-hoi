/** THẾ GIỚI DƯỚI NƯỚC: lòng vịnh sâu, xác tàu, Long Cung, ngọc trai. Toạ độ mét, cùng hệ trục với bản đồ lớn. */
export const VUC = { x: -150, z: 590, r: 92, day: -20 };
/** Nền phẳng dựng Long Cung và chỗ xác tàu nằm. */
export const LONG_CUNG = { x: -150, z: 578, ry: 0, r: 25 }, XAC_TAU = { x: -190, z: 628, ry: 0.9 };
/** Mười hai con trai ngậm ngọc, và rương báu trong bụng xác tàu là món thứ mười ba. */
export const NGOC: [number, number][] = [[-118, 560], [-176, 548], [-150, 612], [-128, 634], [-186, 600], [-204, 616], [-172, 652], [-110, 608], [-90, 588], [-206, 574], [-144, 536], [-140, 664], [-190, 628]];
export const RUONG = NGOC.length - 1;
export const NGOC_XU = 5, RUONG_XU = 40, NGOC_DU = 50;
/** Hơi thở tính bằng giây. */
export const HOI = 45;
/** Cột bọt khí để lấy hơi giữa chừng. */
export const BOT: [number, number][] = [[-150, 600], [-184, 612], [-120, 580], [-168, 556], [-134, 648]];
/** Các vòng của trò lướt cùng rùa: [x, z, cách mặt nước]. */
export const VONG: [number, number, number][] = Array.from({ length: 14 }, (_, i) => { const a = 0.5 + i * 0.45, r = 44 + Math.sin(i * 1.9) * 7; return [Math.round(VUC.x + Math.sin(a) * r), Math.round(VUC.z + Math.cos(a) * r), 5 + 4 * Math.sin(i * 1.1)]; });
/** Chỗ thuyền lặn đón khách ở Bãi Biển Nắng. */
export const BEN_LAN = { x: -222, z: 303 };
