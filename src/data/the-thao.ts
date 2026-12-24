/** Đảo Thể Thao: ngoài khơi phía nam, vòng đường bao quanh sân pickleball, sân bóng rổ và máng trượt ván. */
export const DT = {
  x: -345, z: 810, r: 118,
  cong: { x: -345, z: 742.5 }, nha: { x: -345, z: 766 }, duoc: { x: -345, z: 786 },
  /** Sân pickleball: lưới dọc trục x, người chơi đứng nửa +z. Sân thứ hai để người dân đánh. */
  pk: { x: -371, z: 806 }, pk2: { x: -385, z: 806 },
  /** Giữa nửa sân bóng rổ, rổ ở phía bắc. */
  br: { x: -318, z: 806 },
  /** Máng trượt chữ U: người trượt đi dọc trục z. */
  vt: { x: -345, z: 838 },
} as const;
/** Vành rổ tính từ giữa sân. */
export const RO = { x: 0, y: 3.05, z: -4.9 };
export const DO_PK: { ten: string; loi: string; chay: number; lech: number; hut: number; mau: string }[] = [
  { ten: 'Cô Ba Vợt', loi: 'Mới tập một tháng, mua vợt xịn trước', chay: 3.1, lech: 1.0, hut: 0.16, mau: '#e88aa8' },
  { ten: 'Chú Tư Bỏ Nhỏ', loi: 'Chuyên bỏ nhỏ sát lưới rồi cười', chay: 4.0, lech: 0.65, hut: 0.09, mau: '#2f8fd6' },
  { ten: 'Vua Góc Sân', loi: 'Vô địch ba phường, chưa ai thấy đổ mồ hôi', chay: 4.9, lech: 0.35, hut: 0.045, mau: '#d8322c' },
];
