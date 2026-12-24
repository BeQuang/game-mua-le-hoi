/** Thung Lũng Khủng Long: đường safari chạy vòng quanh, chuồng bạo chúa phía bắc, đồng cỏ phía nam, hố khai quật phía đông bắc. */
export const KL = {
  x: -790, z: -690, r: 128,
  cong: { x: -690, z: -698.5, ry: 2.01 },
  nha: { x: -747, z: -690 }, xuong: { x: -727, z: -690 },
  chuong: { x: -793, z: -726, r: 21 },
  ho: { x: -752, z: -724, o: 7 }, leu: { x: -744.5, z: -724 },
  /** Vòng đi của cổ dài và đàn ba sừng. */
  coDai: { x: -836, z: -684, r: 15 }, dan: { x: -793, z: -664, r: 15 }, o: { x: -813, z: -640 },
  /** Chỗ lên xe jeep safari. */
  safari: { x: -716, z: -667 },
} as const;
