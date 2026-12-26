/** ĐƯỜNG SẮT TRÊN CAO: một vòng khép kín quanh làng, chạy trên cầu cạn. Sửa mốc ở đây thì đường ray, trụ, ga và tàu tự dựng lại theo. */
export const RAY: [number, number][] = [
  [212, -100], [210, -55], [201, -10], [198, 40], [202, 90], [203, 135], [197, 168], [177, 191], [145, 193], [105, 172], [55, 130], [0, 108], [-60, 120], [-120, 155], [-168, 180], [-212, 175],
  [-240, 142], [-248, 100], [-243, 52], [-248, 0], [-263, -50], [-265, -105], [-240, -172], [-185, -212], [-120, -232], [-30, -242], [50, -244], [130, -238], [176, -222], [202, -186], [210, -145],
];
/** Ga: toạ độ gần đúng, tự bắt vào điểm gần nhất trên đường ray. */
export const GA: { id: string; name: string; x: number; z: number; /** Sân ga nằm bên phải (1) hay bên trái (-1) đường ray. */ ben: 1 | -1; /** Độ cao nền cửa ga khi dưới chân là nước. */ nen?: number; noi: string }[] = [
  { id: 'pho-thi', name: 'Ga Sài Gòn', x: 210, z: -58, ben: 1, noi: 'Tháp Bitexco, Chợ Bến Thành, gara chú Ba' },
  { id: 'pho-co', name: 'Ga Hội An', x: 202, z: 100, ben: 1, noi: 'đèn lồng, Chùa Cầu, sân bóng' },
  { id: 'ben-lang', name: 'Ga Bến Làng', x: 0, z: 108, ben: -1, nen: 0.72, noi: 'làng cổ Đường Lâm, bến tàu ra Vịnh Hạ Long' },
  { id: 'bien', name: 'Ga Vũng Tàu', x: -246, z: 116, ben: 1, noi: 'Vũng Tàu, khu vui chơi Sóng Xanh' },
  { id: 'mien-tay', name: 'Ga Cần Thơ', x: -265, z: -90, ben: -1, noi: 'chợ nổi, rừng tràm' },
  { id: 'rung-thap', name: 'Ga Mỹ Sơn', x: -140, z: -227, ben: -1, noi: 'tháp cổ, đường lên Chùa Kim Sơn Bảo Thắng' },
  { id: 'ban-may', name: 'Ga Sa Pa', x: -20, z: -242, ben: 1, noi: 'ruộng bậc thang, cáp treo lên đỉnh Fansipan' },
  { id: 'doi-che', name: 'Ga Mộc Châu', x: 122, z: -239, ben: 1, noi: 'đồi chè, sân bay Tân Sơn Nhất' },
];
/** Tàu: số toa, dài mỗi toa (m), tốc độ chạy và tốc độ tối đa khi tự lái (m/s), dừng ở ga bao lâu (giây). */
export const TAU = { toa: 4, dai: 11.6, v: 19, max: 27, dung: 9, doan: 2 };
/** Bến gỗ nối bến câu của làng với chân ga giữa biển: [x, z đầu, z cuối, bề ngang]. */
export const CAU_GA: [number, number, number, number] = [0, 80, 98, 3.2];
