import type { RegionId } from './the-gioi.ts';

/**
 * QUY HOẠCH: những lô đất phẳng để trống cho mô hình sẽ thiết kế sau (siêu thị, khách sạn, trường học...).
 *
 * Muốn đặt một mô hình vào lô:
 *   1. Chép file .glb (có ảnh bề mặt cũng được) vào thư mục  public/mo-hinh/
 *   2. Ghi tên file vào ô `mau` của lô, ví dụ  mau: 'sieu-thi.glb'
 * Mô hình đứng giữa lô, mặt tiền quay ra đường (hướng `ry`), tự co cho vừa lô nếu quá to. Game chỉ tải khi người chơi tới gần
 * và bỏ khỏi bộ nhớ khi đi xa. Nên giữ mỗi mô hình dưới 30.000 tam giác, 15 vật liệu và ảnh cỡ 1024 trở xuống.
 */
export interface Lo { id: string; ten: string; region: RegionId; x: number; z: number; /** Rộng theo mặt tiền. */ w: number; d: number; ry: number; /** Cao độ nền nếu phải san phẳng. */ y?: number; mau?: string; /** Cao bao nhiêu mét để làm vật cản, mặc định 8. */ cao?: number }

const P = Math.PI, H = P / 2;
export const QUY_HOACH: Lo[] = [
  // Khu đô thị mới Thủ Thiêm: bốn ô phố, mỗi ô ba lô.
  { id: 'tt1', ten: 'Trường học', region: 'do-thi-moi', x: 867, z: -110, w: 92, d: 42, ry: P },
  { id: 'tt2', ten: 'Siêu thị', region: 'do-thi-moi', x: 843, z: -58, w: 44, d: 42, ry: 0 },
  { id: 'tt3', ten: 'Khách sạn', region: 'do-thi-moi', x: 892, z: -58, w: 44, d: 42, ry: 0 },
  { id: 'tt4', ten: 'Trung tâm thương mại', region: 'do-thi-moi', x: 993, z: -58, w: 92, d: 42, ry: 0 },
  { id: 'tt5', ten: 'Bệnh viện', region: 'do-thi-moi', x: 969, z: -110, w: 44, d: 42, ry: P },
  { id: 'tt6', ten: 'Rạp chiếu phim', region: 'do-thi-moi', x: 1018, z: -110, w: 44, d: 42, ry: P },
  { id: 'tt7', ten: 'Nhà hát', region: 'do-thi-moi', x: 843, z: 18, w: 44, d: 42, ry: P },
  { id: 'tt8', ten: 'Văn phòng', region: 'do-thi-moi', x: 892, z: 18, w: 44, d: 42, ry: P },
  { id: 'tt9', ten: 'Sân vận động', region: 'do-thi-moi', x: 867, z: 70, w: 92, d: 42, ry: 0 },
  { id: 'tt10', ten: 'Chung cư', region: 'do-thi-moi', x: 969, z: 18, w: 44, d: 42, ry: P },
  { id: 'tt11', ten: 'Ngân hàng', region: 'do-thi-moi', x: 1018, z: 18, w: 44, d: 42, ry: P },
  { id: 'tt12', ten: 'Công viên', region: 'do-thi-moi', x: 993, z: 70, w: 92, d: 42, ry: 0 },
  // Mỗi vùng thêm một hai lô 32 x 24 m sát đường; nền được san phẳng sẵn.
  { id: 'sg1', ten: 'Cửa hàng tiện lợi', region: 'pho-thi', x: 219, z: -12, w: 32, d: 24, ry: 0, y: 1.9 },
  { id: 'sg2', ten: 'Trường mầm non', region: 'pho-thi', x: 327, z: -180, w: 32, d: 24, ry: H, y: 2.2 },
  { id: 'sg3', ten: 'Khách sạn sân bay', region: 'pho-thi', x: 483, z: -144, w: 32, d: 24, ry: P, y: 2 },
  { id: 'sp1', ten: 'Khu nghỉ dưỡng', region: 'ban-may', x: 93, z: -305, w: 32, d: 24, ry: 0, y: 7 },
  { id: 'mc1', ten: 'Quán trà', region: 'doi-che', x: 285, z: -230, w: 32, d: 24, ry: P, y: 5 },
  { id: 'ms1', ten: 'Nhà trưng bày', region: 'rung-thap', x: -285, z: -161, w: 32, d: 24, ry: -H, y: 2.4 },
  { id: 'ct1', ten: 'Siêu thị', region: 'mien-tay', x: -328, z: 114, w: 32, d: 24, ry: H, y: 1.9 },
  { id: 'ct2', ten: 'Trường học', region: 'mien-tay', x: -418, z: 66, w: 32, d: 24, ry: 0, y: 2 },
  { id: 'nt1', ten: 'Khách sạn biển', region: 'bien', x: -401, z: 311, w: 32, d: 24, ry: P, y: 5.5 },
  { id: 'ms2', ten: 'Khách sạn núi', region: 'dinh-tuyet', x: -40, z: -653, w: 32, d: 24, ry: P, y: 13.5 },
  { id: 'bm1', ten: 'Trường học', region: 'cao-nguyen', x: -533, z: -159, w: 32, d: 24, ry: P, y: 2 },
  { id: 'bm2', ten: 'Siêu thị', region: 'cao-nguyen', x: -689, z: -213, w: 32, d: 24, ry: P, y: 4.4 },
  { id: 'mn1', ten: 'Khu nghỉ dưỡng', region: 'doi-cat', x: -731, z: 320, w: 32, d: 24, ry: 0, y: 2.2 },
  { id: 'mn2', ten: 'Quán hải sản', region: 'doi-cat', x: -479, z: 464, w: 32, d: 24, ry: -H, y: 3.4 },
  { id: 'pq1', ten: 'Khách sạn', region: 'dao-ngoc', x: 520, z: 587, w: 32, d: 24, ry: P, y: 2.4 },
  { id: 'pq2', ten: 'Chợ đêm', region: 'dao-ngoc', x: 748, z: 575, w: 32, d: 24, ry: -H, y: 2 },
  { id: 'tq1', ten: 'Trường học', region: 'dao-trang', x: 128, z: 650, w: 32, d: 24, ry: P, y: 2.7 },
  { id: 'hu1', ten: 'Khách sạn', region: 'kinh-thanh', x: 783, z: -533, w: 32, d: 24, ry: H, y: 3.6 },
];
/** Nửa bề rộng theo trục x và z của lô. */
export const nuaLo = (l: Lo): [number, number] => (Math.abs(Math.sin(l.ry)) > 0.5 ? [l.d / 2, l.w / 2] : [l.w / 2, l.d / 2]);
