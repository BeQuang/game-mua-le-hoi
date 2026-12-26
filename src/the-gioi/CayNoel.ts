import * as T from 'three';
import { soloMesh } from '../world/DaiLuc';

const CHAU = ['#c2242c', '#d9a441', '#c9ced4', '#2f7fd6', '#8a1c3a'], DEN = ['#ffd98a', '#ffd98a', '#ff6b5e', '#7fd0ff', '#8dffa0'];

/** Cây thông Noel giữa làng: tán lấy từ kho, quả châu và dây đèn treo sát mặt tán (bản nhẹ trong kho để chúng lơ lửng bên ngoài). */
export function cayNoel() {
  const cay = soloMesh('cay-noel'), g = cay.geometry = cay.geometry.clone(), p = g.getAttribute('position'), diem = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const cu = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i), giu: number[] = [];
  // Bỏ quả châu cũ: các tam giác bé nằm cao hơn hộp quà dưới gốc.
  for (let i = 0; i < cu.length; i += 3) {
    diem.forEach((d, k) => d.fromBufferAttribute(p, cu[i + k]!));
    const canh = Math.max(diem[0]!.distanceTo(diem[1]!), diem[1]!.distanceTo(diem[2]!), diem[2]!.distanceTo(diem[0]!));
    if (canh > 0.45 || diem[0]!.y < 1.4) giu.push(cu[i]!, cu[i + 1]!, cu[i + 2]!);
  }
  g.setIndex(giu);
  // Tán lá trong kho tối, đứng giữa sân nắng thành mảng đen: nâng phần xanh lên.
  const mauDinh = g.getAttribute('color').clone(); g.setAttribute('color', mauDinh);
  for (let i = 0; i < p.count; i++) { const [r, l, b] = [mauDinh.getX(i), mauDinh.getY(i), mauDinh.getZ(i)]; if (l > r && l > b) mauDinh.setXYZ(i, Math.min(1, r * 2.4), Math.min(1, l * 2.4), Math.min(1, b * 2.2)); }
  const tan = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })), tia = new T.Raycaster(), dau = new T.Object3D(), mau = new T.Color();
  const treo = (n: number, vong: number, y0: number, y1: number, khuon: T.BufferGeometry, chat: T.Material, bang: string[], co: number, ra: number) => {
    const m = new T.InstancedMesh(khuon, chat, n);
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), a = s * Math.PI * 2 * vong, y = y0 + (y1 - y0) * s ** 0.85, huong = new T.Vector3(-Math.cos(a), 0, -Math.sin(a));
      tia.set(new T.Vector3(Math.cos(a) * 8, y, Math.sin(a) * 8), huong);
      const cham = tia.intersectObject(tan, false)[0];
      dau.position.set(0, y, 0); if (cham) dau.position.copy(cham.point).addScaledVector(huong, -ra);
      dau.scale.setScalar(cham ? co * (1 - s * 0.35) : 0); dau.updateMatrix();
      m.setMatrixAt(i, dau.matrix); m.setColorAt(i, mau.set(bang[i % bang.length]!));
    }
    m.computeBoundingSphere(); cay.add(m);
  };
  treo(64, 9.4, 1.7, 12.4, new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.15 }), CHAU, 0.19, 0.08);
  treo(190, 7, 1.6, 12.8, new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false }), DEN, 0.062, 0.04);
  tan.material.dispose();
  return cay;
}
