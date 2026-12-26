import * as T from 'three';

/**
 * Bản gọn của một khối: gom các đỉnh gần nhau và cùng hướng mặt về một đỉnh, bỏ tam giác bị xẹp.
 * Dùng chung đỉnh với bản gốc, chỉ thêm một đoạn chỉ số nối vào cuối, nên đổi qua lại chỉ là đổi đoạn cần vẽ.
 */
/** Đoạn chỉ số của bản gốc, bản gọn và bản thô (chỉ dùng khi ở rất xa). */
export interface Gon { het: number; gon: [number, number]; tho: [number, number] }
export function banGon(g: T.BufferGeometry, o: number): Gon | null {
  const old = g.userData.gon as Gon | null | undefined; if (old !== undefined) return old;
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index, N = ix ? ix.count : p?.count ?? 0; g.userData.gon = null;
  if (!p || !n || N < 900 || g.groups.length > 1 || g.drawRange.count !== Infinity || g.morphAttributes.position) return null;
  const ve = (i: number) => (ix ? ix.getX(i) : i), gom = (o: number) => {
    const dau = new Uint32Array(p.count), o_ = new Map<number, number>(), k = 1 / o, ra: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const a = Math.round(p.getX(i) * k) + 2048, b = Math.round(p.getY(i) * k) + 2048, c = Math.round(p.getZ(i) * k) + 2048, h = (n.getX(i) > 0.01 ? 4 : 0) + (n.getY(i) > 0.01 ? 2 : 0) + (n.getZ(i) > 0.01 ? 1 : 0), key = (((a * 4096 + b) * 4096 + c) * 32 + h), q = o_.get(key);
      if (q === undefined) { o_.set(key, i); dau[i] = i; } else dau[i] = q;
    }
    for (let i = 0; i < N; i += 3) { const a = dau[ve(i)], b = dau[ve(i + 1)], c = dau[ve(i + 2)]; if (a !== b && b !== c && a !== c) ra.push(a, b, c); }
    return ra;
  };
  const vua = gom(o); if (vua.length > N * 0.7) return null;
  const it = gom(o * 2.6), tho = it.length < vua.length * 0.8 && it.length > 30 ? it : null, L = N + vua.length + (tho?.length ?? 0), tat = p.count > 65535 ? new Uint32Array(L) : new Uint16Array(L);
  for (let i = 0; i < N; i++) tat[i] = ve(i);
  tat.set(vua, N); if (tho) tat.set(tho, N + vua.length); g.setIndex(new T.BufferAttribute(tat, 1)); g.setDrawRange(0, N);
  const gon: [number, number] = [N, vua.length], kq: Gon = { het: N, gon, tho: tho ? [N + vua.length, tho.length] : gon }; g.userData.gon = kq; return kq;
}

const V = new T.Vector3(), S = new T.Sphere();
/** Bóng đổ luôn vẽ bản gọn; hình thật thì khối ở xa hơn `xa` mét mới vẽ bản gọn, xa hơn `ratXa` mét thì vẽ bản thô. */
export function gonNhe(root: T.Object3D, o = 0.2, xa = 46, ratXa = 170): void {
  root.traverse((m) => {
    if (!(m instanceof T.Mesh) || m.userData.gon || m instanceof T.SkinnedMesh) return;
    const g = m.geometry as T.BufferGeometry, r = banGon(g, o); if (!r) return; m.userData.gon = true;
    const sau = () => g.setDrawRange(0, r.het);
    m.onBeforeShadow = () => g.setDrawRange(...r.gon); m.onAfterShadow = sau;
    // Khối nhân bản thì đo từ khung bao của cả cụm; cụm rải khắp thế giới có khung bao rất lớn nên vẫn vẽ đủ.
    const cum = m instanceof T.InstancedMesh ? m : null; if (cum) { if (!cum.boundingSphere) cum.computeBoundingSphere(); } else if (!g.boundingSphere) g.computeBoundingSphere();
    // Cụm chưa có bản nào lúc này thì không biết nó ở đâu, nên chỉ làm nhẹ bóng đổ.
    if (cum && cum.boundingSphere!.radius <= 0) return;
    m.onBeforeRender = (_r, _s, c) => { S.copy((cum ?? g).boundingSphere!).applyMatrix4(m.matrixWorld); const d = V.setFromMatrixPosition(c.matrixWorld).distanceTo(S.center) - S.radius; if (d > xa) g.setDrawRange(...(d > ratXa ? r.tho : r.gon)); };
    m.onAfterRender = sau;
  });
}

/**
 * Cắt khối lớn đứng yên thành từng ô vuông: ô ngoài tầm nhìn thì khỏi vẽ, ô ở xa thì vẽ bản gọn.
 * Khối gốc giữ nguyên trong cảnh (vẫn ẩn hiện được như cũ), chỉ thôi tự vẽ và nhường cho các ô con.
 */
export function chiaO(root: T.Object3D, canh = 26, it = 40000): void {
  const lon: T.Mesh[] = [];
  root.traverse((m) => {
    if (!(m instanceof T.Mesh) || m instanceof T.InstancedMesh || m instanceof T.SkinnedMesh || Array.isArray(m.material)) return;
    const g = m.geometry as T.BufferGeometry, n = g.index?.count ?? 0; if (n / 3 < it || g.groups.length || g.morphAttributes.position || g.drawRange.count !== Infinity) return;
    if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere!.radius > canh) lon.push(m);
  });
  for (const m of lon) {
    const g = m.geometry as T.BufferGeometry, p = g.getAttribute('position'), ix = g.index!, o_ = new Map<string, number[]>();
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), k = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / canh)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / canh)}`; let l = o_.get(k); if (!l) o_.set(k, (l = [])); l.push(a, b, c);
    }
    if (o_.size < 2) continue;
    for (const l of o_.values()) {
      const moi = new Map<number, number>(), cu: number[] = [], chi = l.map((v) => { let q = moi.get(v); if (q === undefined) { moi.set(v, (q = cu.length)); cu.push(v); } return q; }), h = new T.BufferGeometry();
      for (const [ten, a] of Object.entries(g.attributes)) {
        const s = a.itemSize, goc = a.array as Float32Array, ra = new (goc.constructor as Float32ArrayConstructor)(cu.length * s); if (!(a instanceof T.BufferAttribute)) { h.dispose(); return; }
        cu.forEach((v, i) => { for (let k = 0; k < s; k++) ra[i * s + k] = goc[v * s + k]; }); h.setAttribute(ten, new T.BufferAttribute(ra, s, a.normalized));
      }
      h.setIndex(cu.length > 65535 ? new T.BufferAttribute(new Uint32Array(chi), 1) : new T.BufferAttribute(new Uint16Array(chi), 1)); h.computeBoundingSphere();
      const q = new T.Mesh(h, m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.renderOrder = m.renderOrder; q.customDepthMaterial = m.customDepthMaterial; m.add(q);
    }
    g.setDrawRange(0, 0);
  }
}
