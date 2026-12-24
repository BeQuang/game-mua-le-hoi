/** TRỐN TÌM BIẾN HÌNH ở Bãi Rơm: biến thành đồ vật mà trốn, người tìm dùng súng nước. */
export const BAI_ROM = { x: -280, z: -152, r: 20 };
/** Đồ vật biến thành được: mô hình và chiều cao tính bằng mét. */
export const DO_VAT: { m: string; name: string; cao: number; to: number }[] = [
  { m: 'dong-rom', name: 'Đống rơm', cao: 1.9, to: 0.75 }, { m: 'chum-nuoc', name: 'Chum nước', cao: 1.05, to: 0.5 }, { m: 'thung-hang', name: 'Thùng gỗ', cao: 1, to: 0.55 },
  { m: 'bu-nhin', name: 'Bù nhìn', cao: 1.85, to: 0.4 }, { m: 'thung-rac', name: 'Thùng rác', cao: 1.15, to: 0.45 }, { m: 'tuong-go', name: 'Tượng gỗ', cao: 1.5, to: 0.4 },
  { m: 'xe-banh-mi', name: 'Xe bánh mì', cao: 2.1, to: 0.85 }, { m: 'dong-cui', name: 'Đống củi', cao: 0.95, to: 0.75 }, { m: 'ruong-bau', name: 'Rương báu', cao: 0.95, to: 0.55 }, { m: 'xe-dap', name: 'Xe đạp', cao: 1.15, to: 0.6 },
];
/** Chơi một mình: tìm mấy người trong bao lâu. Chơi với bạn: bao lâu để trốn, bao lâu để tìm. */
export const TIM = { nguoi: 7, giay: 110, tron: 25, san: 140, trung: 6 };
export interface VatGia { i: number; x: number; z: number; ry: number }
/** Bày đồ thật trong bãi: máy nào tính cũng ra giống nhau. */
export function bayDo(n = 34): VatGia[] {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out: VatGia[] = [];
  for (let k = 0; k < 900 && out.length < n; k++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (BAI_ROM.r - 1.5), x = BAI_ROM.x + Math.sin(a) * r, z = BAI_ROM.z + Math.cos(a) * r, ry = rnd() * 6.283;
    if (r < 2.6 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.5)) continue;
    out.push({ i: out.length % DO_VAT.length, x, z, ry });
  }
  return out;
}
export const LOI_TIM = {
  lo: ['Trời, sao biết hay vậy!', 'Ướt hết rồi! Chịu thua!', 'Tui tưởng mình giống y chang chứ!', 'Hắt xì! Lộ rồi...', 'Lần sau tui làm đống củi!'],
  that: ['Đó là đồ thật mà!', 'Tưới cây hả bạn?', 'Cái này không biết nói đâu.'],
};
