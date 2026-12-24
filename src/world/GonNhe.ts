import * as T from 'three';

/**
 * Bản gọn của một khối: gom các đỉnh gần nhau và cùng hướng mặt về một đỉnh, bỏ tam giác bị xẹp.
 * Dùng chung đỉnh với bản gốc, chỉ thêm một đoạn chỉ số nối vào cuối, nên đổi qua lại chỉ là đổi đoạn cần vẽ.
 */
export function banGon(g: T.BufferGeometry, o: number): [number, number] | null {
  const old = g.userData.gon as [number, number] | null | undefined; if (old !== undefined) return old;
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index, N = ix ? ix.count : p?.count ?? 0; g.userData.gon = null;
  if (!p || !n || N < 900 || g.groups.length > 1 || g.drawRange.count !== Infinity || g.morphAttributes.position) return null;
  const dau = new Uint32Array(p.count), o_ = new Map<number, number>(), k = 1 / o;
  for (let i = 0; i < p.count; i++) {
    const a = Math.round(p.getX(i) * k) + 2048, b = Math.round(p.getY(i) * k) + 2048, c = Math.round(p.getZ(i) * k) + 2048, h = (n.getX(i) > 0.01 ? 4 : 0) + (n.getY(i) > 0.01 ? 2 : 0) + (n.getZ(i) > 0.01 ? 1 : 0), key = (((a * 4096 + b) * 4096 + c) * 32 + h), q = o_.get(key);
    if (q === undefined) { o_.set(key, i); dau[i] = i; } else dau[i] = q;
  }
  const ra: number[] = [];
  for (let i = 0; i < N; i += 3) { const a = dau[ix ? ix.getX(i) : i], b = dau[ix ? ix.getX(i + 1) : i + 1], c = dau[ix ? ix.getX(i + 2) : i + 2]; if (a !== b && b !== c && a !== c) ra.push(a, b, c); }
  if (ra.length > N * 0.7) return null;
  const tat = p.count > 65535 ? new Uint32Array(N + ra.length) : new Uint16Array(N + ra.length);
  if (ix) tat.set(ix.array as Uint16Array); else for (let i = 0; i < N; i++) tat[i] = i;
  tat.set(ra, N); g.setIndex(new T.BufferAttribute(tat, 1)); g.setDrawRange(0, N);
  const kq: [number, number] = [N, ra.length]; g.userData.gon = kq; return kq;
}

const V = new T.Vector3(), S = new T.Sphere();
/** Bóng đổ luôn vẽ bản gọn; hình thật thì chỉ khối ở xa hơn `xa` mét mới vẽ bản gọn. */
export function gonNhe(root: T.Object3D, o = 0.2, xa = 46): void {
  root.traverse((m) => {
    if (!(m instanceof T.Mesh) || m.userData.gon || m instanceof T.SkinnedMesh) return;
    const g = m.geometry as T.BufferGeometry, r = banGon(g, o); if (!r) return; m.userData.gon = true;
    const truoc = () => g.setDrawRange(r[0], r[1]), sau = () => g.setDrawRange(0, r[0]);
    m.onBeforeShadow = truoc; m.onAfterShadow = sau;
    if (m instanceof T.InstancedMesh) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    m.onBeforeRender = (_r, _s, c) => { S.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); if (V.setFromMatrixPosition(c.matrixWorld).distanceTo(S.center) - S.radius > xa) truoc(); };
    m.onAfterRender = sau;
  });
}
