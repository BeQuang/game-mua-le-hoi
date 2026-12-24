/** Phim Trường Sao Khuya: bãi quay nằm giữa đảo, đường điện ảnh chạy theo trục đông tây. */
export const PHIM = { x: -480, z: -745, r: 138 }, DAO_DIEN = { x: -480, z: -704 };
/** Dốc bay, vòng lửa, dãy xe hơi nằm giữa hai đầu cú bay. */
export const BAY = { x: -507, z: PHIM.z, start: -553, ring: -492.5, cars: [-499.4, -496.9, -488.2, -485.7], land: -484 };
export const DEM = { x: -428, z: -704, r: 7, y: 1.6 };
/** Bãi nổ: chạy từ tây sang đông. */
export const NO = { x0: -540, x1: -424, z: -777, w: 12 };
/** Đường chạy trên mái: tâm, rộng, sâu, cao. Cái cuối là đích. */
export const MAI: [x: number, z: number, w: number, d: number, h: number][] = [
  [-530, -800, 5, 5, 1], [-523, -801, 5, 5, 1.8], [-516, -803, 5, 5, 2.6], [-508.4, -803, 6, 5, 3.4], [-500, -801, 5, 5, 3.4], [-492, -803.5, 5, 5, 4.2], [-484, -806, 5, 5, 5], [-475.6, -805, 5, 5, 5], [-467.4, -803, 5, 5, 4.2], [-460.4, -801.5, 4, 4, 5], [-453.4, -800.5, 5, 4, 5.8], [-444.6, -801, 7, 7, 5.8],
];
export type CanhId = 'bay' | 'nhay-du' | 'mai' | 'no' | 'duoi';
export interface Canh { id: CanhId; name: string; note: string; sao: [string, string, string] }
export const CANH: Canh[] = [
  { id: 'no', name: 'Chạy qua bãi nổ', note: 'Vòng đỏ hiện ở đâu thì chỗ đó sắp nổ', sao: ['Tới đích', 'Dính tối đa 2 quả', 'Không dính quả nào'] },
  { id: 'mai', name: 'Rượt trên mái nhà', note: 'Nhảy qua mười hai mái, chạm cờ ở mái cuối', sao: ['Tới cờ', 'Dưới 32 giây', 'Dưới 22 giây, không rớt lần nào'] },
  { id: 'bay', name: 'Bay qua dãy xe', note: 'Lấy đà, lao lên dốc, xuyên vòng lửa', sao: ['Bay qua hết dãy xe', 'Xuyên giữa vòng lửa', 'Bay từ 32 mét'] },
  { id: 'nhay-du', name: 'Rơi từ trực thăng', note: 'Bung dù, đáp xuống đệm hơi', sao: ['Trúng đệm hơi', 'Cách tâm dưới 4 mét', 'Cách tâm dưới 1,5 mét'] },
  { id: 'duoi', name: 'Xe quay phim', note: 'Bám xe diễn viên từ 7 tới 20 mét trong 45 giây', sao: ['Giữ khung hình 50%', 'Giữ 70%', 'Giữ 88%'] },
];
export const CANH_XU = 12;
export const canhOf = (id: unknown) => CANH.find((c) => c.id === id);
