/** NHÀ ĐẤT: nhà riêng để ngủ, về nghỉ; tiệm để hùn vốn, lâu lâu ghé lấy lời. Thêm mục ở đây là game có liền. */
export interface NhaDat {
  id: string; name: string; note: string; x: number; z: number; price: number;
  /** Tiền lời mỗi 10 phút chơi; không có nghĩa là nhà ở. */
  loi?: number;
}
export const NHA_DAT: NhaDat[] = [
  { id: 'can-ho', name: 'Căn hộ Phố Thị', note: 'Tầng cao, nhìn thẳng ra Tháp Búp Sen', x: 365.3, z: -18.7, price: 90 },
  { id: 'nha-san', name: 'Nhà sàn miền Tây', note: 'Mở cửa ra là sông nước', x: -300, z: 72, price: 55 },
  { id: 'nha-dai', name: 'Gian nhà dài', note: 'Ngủ giữa tiếng chiêng của buôn làng', x: -625, z: -145, price: 70 },
  { id: 'nha-go', name: 'Nhà gỗ Làng Noel', note: 'Lò sưởi ấm, ngoài trời tuyết rơi', x: 97, z: -646.5, price: 110 },
  { id: 'biet-thu', name: 'Biệt thự Đảo Ngọc', note: 'Có hồ bơi, đi bộ là tới biển', x: 620, z: 454, price: 240 },
  { id: 'ca-phe', name: 'Cà phê Đèn Lồng', note: 'Quán nhỏ giữa Phố Cổ, tối nào cũng đông', x: 301.3, z: 248.5, price: 60, loi: 9 },
  { id: 'kem', name: 'Tiệm kem Sóng Xanh', note: 'Kem dừa mát lạnh ở Bãi Biển Nắng', x: -282, z: 291.4, price: 75, loi: 11 },
  { id: 'trai-cay', name: 'Vựa trái cây Chợ Nổi', note: 'Xoài, bưởi, sầu riêng chở tới từng ghe', x: -301.9, z: 43, price: 50, loi: 8 },
  { id: 'bep-nuong', name: 'Bếp nướng Làng Noel', note: 'Khoai nướng, sữa nóng cho người leo núi', x: 118, z: -628, price: 95, loi: 14 },
  { id: 'com-cang', name: 'Cơm tấm Cảng Rồng', note: 'Thợ bốc xếp ăn mỗi trưa ba trăm dĩa', x: 581.2, z: 22.7, price: 120, loi: 17 },
  { id: 'thue-xe', name: 'Trại xe Đồi Cát', note: 'Cho thuê xe địa hình ngắm bình minh', x: -466, z: 312, price: 130, loi: 19 },
  { id: 'che', name: 'Trà Đồi Chè', note: 'Trà hái buổi sớm, bán khắp thế giới', x: 262.5, z: -252.5, price: 85, loi: 12 },
  { id: 'lan-bien', name: 'Tiệm lặn Đảo Ngọc', note: 'Dẫn khách ngắm san hô', x: 593.4, z: 427.2, price: 160, loi: 23 },
];
export const nhaOf = (id: string) => NHA_DAT.find((n) => n.id === id);
/** Két của tiệm đầy sau bấy nhiêu giây chơi, sau đó không cộng thêm nữa. */
export const KET_DAY = 1800;
