import { LUT, phanLut } from '../shared/lut.ts';
import { layout } from '../shared/xay-dung.ts';

/** CỨU HỘ MÙA NƯỚC NỔI: chỗ neo bè, thời gian, sức chở, lời bà con. */
export const BE_CUU_HO = { x: -288, z: 12 };
export const CUU_GIAY = 210, CUU_TAU = 6;
/** Bao nhiêu nhà cần đón người, cần ném mì, có con vật kẹt lại. */
const SO = { len: 10, mi: 4, thu: 2 };
export interface NguoiKet { x: number; z: number; y: number; s: number; nha: string; loai: 'len' | 'mi' | 'thu' }
const NHA = ['nha-la', 'ct-nha-la', 'sg-nha-d', 'nha-trinh-tuong'];

/** Chọn ngẫu nhiên các nhà có người kẹt, cách nhau và cách bè một đoạn. */
export function chonNguoiKet(rnd: () => number): NguoiKet[] {
  const all = layout().items.filter((i) => NHA.includes(i.m) && phanLut(i.x, i.z) > 0.99 && Math.hypot(i.x - BE_CUU_HO.x, i.z - BE_CUU_HO.z) > 26), out: NguoiKet[] = [], loai = (Object.keys(SO) as (keyof typeof SO)[]).flatMap((k) => Array<keyof typeof SO>(SO[k]).fill(k));
  for (let tries = 0; tries < 900 && out.length < loai.length; tries++) {
    const i = all[Math.floor(rnd() * all.length)], gap = tries < 500 ? 22 : 12;
    if (Math.hypot(i.x - LUT.x, i.z - LUT.z) > LUT.trong - 4 || out.some((o) => Math.hypot(o.x - i.x, o.z - i.z) < gap)) continue;
    out.push({ x: i.x, z: i.z, y: i.y, s: i.s, nha: i.m, loai: loai[out.length] });
  }
  return out;
}
export const LOI_LUT = {
  goi: ['Bớ xuồng ơi! Đằng này!', 'Có ai không, cứu với!', 'Nước lên tới cửa sổ rồi con ơi!', 'Trên này nè! Trên nóc nè!', 'May quá, có xuồng tới!'],
  len: ['Cảm ơn con, bà run quá trời!', 'Từ từ, coi chừng té. Rồi, xong!', 'Tui ôm được cái nồi cơm nè!', 'Xuồng xịn dữ ta!', 'Còn nhà bên kia nữa đó con.'],
  xin: ['Nhà còn đủ người, xin ít mì thôi!', 'Tụi tui ở lại giữ nhà, có gì ăn không?', 'Cho xin thùng mì với!'],
  mi: ['Chụp được rồi! Cảm ơn nha!', 'Mì tôm! Cứu tinh đây rồi!', 'Ngon, tối nay cả nhà ăn mì ngắm nước!'],
  keu: ['Meo... gâu... quạc...', 'Có con vật kẹt trên mái kìa!'],
  thu: ['Nó nhảy tót lên xuồng, vẫy đuôi lia lịa.', 'Ngoan lắm, ngồi yên nha!'],
};
