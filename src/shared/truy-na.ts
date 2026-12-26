/** Luật truy nã: công an thấy gì, tìm ở đâu, bao lâu thì thôi. Không dùng Three.js. */

/** Đặc điểm nhận dạng. `xe` là loại và màu xe, bỏ trống khi đi bộ; `ao` là bộ đồ. */
export interface NhanDang { xe: string; ao: string }
export interface TruyNa {
  /** Công an đang nhìn thấy. */
  thay: boolean;
  /** Đã khuất mắt bao lâu. */
  mat: number;
  /** Vòng tìm kiếm quanh chỗ bị thấy lần cuối. */
  x: number; z: number; r: number;
  /** Đã trốn được mấy phần, tính bằng giây quy đổi. */
  an: number;
  /** Đặc điểm công an đang tìm. */
  ho: NhanDang;
}

export const TAM = {
  /** Nhìn thẳng tới trước bao xa, và nửa góc nhìn. */ truoc: 65, goc: 1,
  /** Sát bên thì quay đầu lại cũng thấy. */ quanh: 18,
  /** Đã đổi xe, thay áo: phải lại gần chừng này mới nhận ra. */ gia: 9,
  /** Chớp mắt sau cột điện thì chưa tính là mất dấu. */ cho: 1.2,
};
/** Vòng tìm kiếm rộng bao nhiêu mét, và phải trốn bao nhiêu giây, theo số sao. */
export const vungCua = (sao: number) => 60 + 20 * sao;
export const canTron = (sao: number) => 10 + 5 * sao;
/** Ra khỏi vòng hoặc đã cải trang thì trốn nhanh hơn mấy lần. */
export const NHANH = { ngoai: 2.5, gia: 4 };

export const moiTruyNa = (x: number, z: number, nay: NhanDang, sao: number): TruyNa => ({ thay: true, mat: 0, x, z, r: vungCua(sao), an: 0, ho: { ...nay } });

/** Vẫn đúng đặc điểm công an đang tìm: ngồi xe thì nhìn xe, đi bộ thì nhìn áo. */
export const dungNguoi = (ho: NhanDang, nay: NhanDang) => (nay.xe ? ho.xe === nay.xe : ho.ao === nay.ao);

/** Người ở cách (dx, dz) có nằm trong tầm mắt của người đang quay mặt hướng `ry` không; chưa xét nhà cửa che khuất. */
export function trongTam(dx: number, dz: number, ry: number, k = 1): boolean {
  const d = Math.hypot(dx, dz);
  if (d <= TAM.quanh * k) return true;
  if (d > TAM.truoc * k) return false;
  return (dx * Math.sin(ry) + dz * Math.cos(ry)) / d > Math.cos(TAM.goc);
}

/** Một bước thời gian. `thay` là có người đang nhìn thấy và nhận ra. Trả về true khi đã hết bị truy nã. */
export function buocTruyNa(t: TruyNa, thay: boolean, x: number, z: number, nay: NhanDang, sao: number, dt: number, tai = 1): boolean {
  t.r = vungCua(sao);
  if (thay) {
    Object.assign(t, { thay: true, mat: 0, an: 0, x, z });
    if (nay.xe) t.ho.xe = nay.xe;
    t.ho.ao = nay.ao;
    return false;
  }
  t.mat += dt;
  if (t.mat < TAM.cho) return false;
  t.thay = false;
  t.an += dt * tai * (Math.hypot(x - t.x, z - t.z) > t.r ? NHANH.ngoai : 1) * (dungNguoi(t.ho, nay) ? 1 : NHANH.gia);
  return t.an >= canTron(sao);
}
