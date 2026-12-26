/** Kỹ năng: làm nhiều thì giỏi lên. Mỗi kỹ năng 10 bậc, cộng thêm vào tài riêng của nhân vật đang chọn. */
export type NangId = 'chay' | 'lai' | 'cuoi' | 'nuoc' | 'bay' | 'kheo';
export const BAC = 10;
export const KY_NANG: { id: NangId; name: string; cach: string; duoc: (b: number) => string; /** Điểm cần cho bậc một; bậc sau cần nhiều hơn bậc trước. */ goc: number }[] = [
  { id: 'chay', name: 'Sức bền', cach: 'Chạy bộ, nhảy', duoc: (b) => `chạy nhanh hơn ${b * 2}%, nhảy cao hơn ${b * 2}%`, goc: 150 },
  { id: 'lai', name: 'Tay lái', cach: 'Lái xe nhanh mà không tông', duoc: (b) => `xe nhanh hơn ${b}%, phạm lỗi bớt bị chú ý ${b * 3}%`, goc: 500 },
  { id: 'cuoi', name: 'Cưỡi ngựa', cach: 'Phi ngựa, cưỡi voi', duoc: (b) => `ngựa và voi nhanh hơn ${b * 2}%`, goc: 250 },
  { id: 'nuoc', name: 'Sông nước', cach: 'Bơi, lặn, chèo lái thuyền', duoc: (b) => `bơi nhanh hơn ${b * 4}%, thuyền nhanh hơn ${b}%`, goc: 250 },
  { id: 'bay', name: 'Bay lượn', cach: 'Lái máy bay, trực thăng, diều lượn', duoc: (b) => `bay nhanh hơn ${b}%`, goc: 900 },
  { id: 'kheo', name: 'Mát tay', cach: 'Làm việc, giúp người, chơi trò chơi', duoc: (b) => `được trả công nhiều hơn ${b * 2}%`, goc: 3 },
];
/** Tổng điểm cần có để đạt bậc `b`. */
export const canDiem = (id: NangId, b: number) => (KY_NANG.find((k) => k.id === id)!.goc * b * (b + 1)) / 2;
export const bacCua = (nang: Partial<Record<NangId, number>>, id: NangId) => { let b = 0; while (b < BAC && (nang[id] ?? 0) >= canDiem(id, b + 1)) b++; return b; };
export const HE_SO = { chay: 0.02, lai: 0.01, cuoi: 0.02, boi: 0.04, thuyen: 0.01, bay: 0.01, kheo: 0.02 };
