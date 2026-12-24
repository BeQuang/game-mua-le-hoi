/** ĐƯỜNG LÊN MÂY: các bậc bay xoắn lên giữa vịnh. Sửa bảng `TANG` là đổi đường leo; bài kiểm thử sẽ báo nếu có bước nhảy không tới. Không dùng Three.js. */
import { addPlatform, type Platform } from './san.ts';

export type KieuBac = 'sen' | 'non' | 'may' | 'trong' | 'tre' | 'banh' | 'mam' | 'tram' | 'dinh';
/** Kích thước đứng được của từng kiểu: bề ngang (theo hướng tâm), bề dài (theo hướng leo), tròn hay vuông. */
export const BAC: Record<KieuBac, { w: number; d: number; tron?: boolean; model: string }> = {
  sen: { w: 3.4, d: 3.4, tron: true, model: 'bac-sen' }, non: { w: 2.24, d: 2.24, tron: true, model: 'bac-non' }, may: { w: 3, d: 3, tron: true, model: 'bac-may' }, trong: { w: 2.6, d: 2.6, tron: true, model: 'bac-trong' }, tre: { w: 1.1, d: 6, model: 'bac-tre' },
  banh: { w: 2.8, d: 2.8, model: 'bac-banh' }, mam: { w: 7.2, d: 7.2, tron: true, model: 'bac-mam' }, tram: { w: 4.8, d: 4.8, tron: true, model: 'tram-may' }, dinh: { w: 16.4, d: 16.4, tron: true, model: 'dinh-may' },
};
/** Bậc di động: trượt ngang theo hướng tâm hoặc nhấp nhô lên xuống, biên độ `bien` mét, một vòng `ky` giây. */
export interface Dong { kieu: 'ngang' | 'doc'; bien: number; ky: number; pha: number }
export interface Bac { i: number; kieu: KieuBac; x: number; y: number; z: number; ry: number; dong?: Dong; /** Trạm nghỉ số mấy; ngã thì quay về trạm gần nhất. */ tram?: number }
/** `lui`: khoảng hở mép tới mép. `len`: cao hơn bậc trước bao nhiêu. */
type Buoc = [kieu: KieuBac, ho: number, len: number, dong?: ['ngang' | 'doc', number, number]];

export const DM = { x: 166, z: 331, r: 22, /** Bậc đầu nằm phía đông, sát bờ Phố Cổ. */ dau: Math.PI / 2, y: 1, /** Chỗ người chỉ đường đứng. */ bao: { x: 193.6, z: 331 }, tan: 1.25, moc: 2.6, nhun: 12.2, quay: 1.05, thanh: 3.55 };
const TANG: { name: string; meo: string; buoc: Buoc[] }[] = [
  { name: 'Ao sen', meo: 'Lá sen rộng, cứ chạy lấy đà rồi nhảy.', buoc: [['sen', 1.6, 0.7], ['sen', 1.8, 0.7], ['sen', 1.8, 0.8], ['sen', 2, 0.8], ['sen', 2, 0.8], ['sen', 2.2, 0.8], ['sen', 2.2, 0.9], ['sen', 2.4, 0.9]] },
  { name: 'Phố nón lá', meo: 'Trống đỏ có lò xo: đứng lên là bật cao.', buoc: [['non', 1.8, 0.8], ['non', 2, 0.8], ['trong', 1.8, 0.4], ['non', 1.4, 3.4], ['non', 2.2, 0.8], ['trong', 1.8, 0.3], ['non', 1.6, 3.4], ['non', 2.4, 0.8], ['trong', 1.8, 0.3], ['sen', 1.6, 3.5]] },
  { name: 'Mây tan', meo: 'Mây chỉ đỡ được hơn một giây, đừng đứng lại ngắm cảnh.', buoc: [['may', 2, 0.6], ['may', 2.2, 0.6], ['may', 2.2, 0.8], ['may', 2.6, 0.6], ['may', 2.6, 0.8], ['non', 2.4, 0.6], ['may', 2.8, 0.6], ['may', 2.8, 0.7], ['may', 2.8, 0.8]] },
  { name: 'Cầu tre và mâm quay', meo: 'Canh thanh quét tới gần thì nhảy qua, hoặc chạy theo chiều quay.', buoc: [['tre', 1.6, 0.6], ['tre', 2, 0.6, ['ngang', 2.4, 5]], ['mam', 1.8, 0.4], ['tre', 1.8, 0.7], ['tre', 2, 0.7, ['ngang', 3, 5.5]], ['mam', 1.8, 0.4], ['trong', 1.6, 0.4], ['non', 1.5, 3.4]] },
  { name: 'Bánh chưng bay', meo: 'Bánh lên xuống liên tục, đợi nó xuống thấp rồi hãy nhảy.', buoc: [['banh', 1.8, 0.5, ['doc', 0.9, 4.5]], ['banh', 2, 0.9, ['doc', 1.1, 5]], ['may', 2.2, 0.5], ['banh', 2, 0.6, ['ngang', 2.6, 5]], ['non', 2, 0.7], ['mam', 2, 0.5], ['may', 2.4, 0.7], ['banh', 2.2, 0.7, ['ngang', 3, 4.6]], ['may', 2.6, 0.7], ['trong', 1.8, 0.3], ['banh', 1.6, 3.3]] },
];
export const TEN_TANG = TANG.map((t) => ({ name: t.name, meo: t.meo }));

export const DUONG: Bac[] = [];
{
  let a = DM.dau, y = DM.y, sau = BAC.tram.d / 2;
  const them = (kieu: KieuBac, ho: number, len: number, dong?: Buoc[3], tram?: number) => {
    const i = DUONG.length, dai = BAC[kieu].d / 2;
    if (i) { a += (sau + ho + dai) / DM.r; y += len; }
    sau = dai;
    DUONG.push({ i, kieu, x: DM.x + Math.sin(a) * DM.r, y, z: DM.z + Math.cos(a) * DM.r, ry: a + Math.PI / 2, tram, dong: dong && { kieu: dong[0], bien: dong[1], ky: dong[2], pha: i * 1.3 } });
  };
  TANG.forEach((t, k) => { them('tram', k ? 2 : 0, k ? 0.7 : 0, undefined, k); for (const b of t.buoc) them(...b); });
  // Đảo mây trên đỉnh nằm ngay giữa vòng xoắn, hai đám mây cuối dẫn vào trong.
  for (const r of [17, 12]) { y += 0.7; DUONG.push({ i: DUONG.length, kieu: 'may', x: DM.x + Math.sin(a) * r, y, z: DM.z + Math.cos(a) * r, ry: a }); }
  DUONG.push({ i: DUONG.length, kieu: 'dinh', x: DM.x, y: y + 0.7, z: DM.z, ry: 0, tram: TANG.length });
}
export const DINH = DUONG[DUONG.length - 1];
export const SO_TRAM = TANG.length;

/** Vị trí một bậc ở giây `t`. */
export function choBac(b: Bac, t: number): { x: number; y: number; z: number } {
  const q = b.dong; if (!q) return b;
  const s = Math.sin((t / q.ky) * Math.PI * 2 + q.pha) * q.bien;
  // Hướng tâm: từ trục vòng xoắn ra ngoài.
  return q.kieu === 'doc' ? { x: b.x, y: b.y + s, z: b.z } : { x: b.x + ((b.x - DM.x) / DM.r) * s, y: b.y, z: b.z + ((b.z - DM.z) / DM.r) * s };
}
/** Góc của thanh quét trên mâm ở giây `t` (hai thanh đối nhau). */
export const gocQuet = (b: Bac, t: number) => t * DM.quay * (b.i % 2 ? 1 : -1) + b.i;
/** Người ở (x, z), chân cao `cao` so với mặt mâm, có bị thanh quét trúng không. */
export function trungQuet(b: Bac, t: number, x: number, z: number, cao: number): boolean {
  const dx = x - b.x, dz = z - b.z, r = Math.hypot(dx, dz); if (b.kieu !== 'mam' || cao < -0.4 || cao > 0.42 || r > DM.thanh + 0.3 || r < 0.55) return false;
  const g = gocQuet(b, t), c = Math.sin(g), d = Math.cos(g); return Math.abs(dx * d - dz * c) < 0.42;
}
const san = (b: Bac): Platform => ({ x: b.x, z: b.z, w: BAC[b.kieu].w, d: BAC[b.kieu].d, ry: b.ry, y: b.y, round: BAC[b.kieu].tron });
/** Sàn đứng được của từng bậc, đã đăng ký với luật di chuyển. Trò chơi dời `x, y, z` của chúng theo giờ. */
export const SAN: Platform[] = DUONG.map((b) => { const p = san(b); addPlatform(p, b.dong?.kieu === 'ngang' ? b.dong.bien : 0); return p; });
/** Điểm một lượt: lên tới đỉnh được 100 cộng phần thưởng nhanh, bỏ dở thì tính theo trạm. */
export const diemLeo = (tram: number, giay: number) => (tram >= SO_TRAM ? 100 + Math.max(0, Math.round(400 - giay)) : tram * 15);
