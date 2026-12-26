/** Phố Bạn Bè: hòn đảo mây riêng của các nhân vật thật. Lơ lửng ở độ cao giữa mặt đất và Mặt Trăng nên dùng chung luật đi lại; chỉ tới được từ điện thoại hoặc cài đặt. Không dùng Three.js. */
export const BAN_BE = { x: 1010, z: 960, y: 300, r: 28 }, CAO_BAN_BE = 285;
/** Đang đứng trên đảo hay không. */
export const oBanBe = (y: number) => y > CAO_BAN_BE && y < 400;
/** Mặt đảo; ra ngoài mép thì null. Quảng trường giữa phẳng, vỉa hè trước dãy phố cao thêm một bậc. */
export const caoBanBe = (x: number, z: number): number | null => (Math.hypot(x - BAN_BE.x, z - BAN_BE.z) < BAN_BE.r + 14 ? BAN_BE.y : null);
/** Cửa hàng quanh quảng trường: góc trên vòng tròn và tên trong danh sách thương hiệu. */
export const PHO_BAN_BE: [number, string][] = ['ca-phe/suong-som', 'thoi-trang/quat-giay', 'tra-sua/may-tim', 'pho-bun/xuong-con', 'an-nhanh/met-tre', 'sieu-thi/ba-nam', 'ca-phe/radio-cu', 'thoi-trang/yem-dao', 'pho-bun/bun-bo-cau-ngoi', 'tra-sua/be-sen', 'sieu-thi/den-khuya', 'an-nhanh/ong-tao', 'thoi-trang/vai-may', 'ca-phe/meo-ngu-trua', 'tra-sua/tran-chau-nhay', 'ca-phe/gac-mai', 'pho-bun/pho-muoi-dong', 'thoi-trang/khuy-ngoc'].map((m, i) => [0.36 + (i / 17) * (Math.PI * 2 - 0.72), `hang:${m}`]);
/** 29 người trên R2: n01.glb tới n29.glb. */
export const SO_NGUOI = 29;
export const tepNguoi = (i: number) => `n${String(i + 1).padStart(2, '0')}.glb`;
/** Mỗi người đứng hay dạo ở đâu: tâm, bán kính vòng dạo (0 là đứng yên), hướng, tốc độ. */
export function choNguoi(i: number) {
  const di = i % 3 === 2, vong = [7, 9.6, 12.4, 15.6][i % 4], a = i * 2.39996, le = (k: number) => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s); };
  if (di) return { x: BAN_BE.x, z: BAN_BE.z, vong: vong + le(3.1) * 1.2, goc: a, toc: (1 + le(7.7) * 0.4) * (i % 2 ? 1 : -1), huong: 0 };
  // Người đứng thì tụm hai ba quanh chỗ trò chuyện, quay mặt vào nhau.
  const nhom = Math.floor(i / 3), g = (nhom / 10) * Math.PI * 2 + 0.3, r = 8.4 + (nhom % 3) * 2.8, phia = i % 3 ? 1 : -1, tx = BAN_BE.x + Math.sin(g) * r, tz = BAN_BE.z + Math.cos(g) * r;
  return { x: tx + Math.cos(g) * 0.75 * phia, z: tz - Math.sin(g) * 0.75 * phia, vong: 0, goc: g, toc: 0, huong: Math.atan2(-Math.cos(g) * phia, Math.sin(g) * phia) };
}
