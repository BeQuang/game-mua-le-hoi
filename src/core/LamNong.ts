import * as T from 'three';

/** Vẽ thử mọi vật một lần, kể cả vật đang ẩn, để hình và chương trình vẽ nằm sẵn trên card. Không làm thì lần đầu quay sang chỗ mới bị khựng.
 *  Chỉ vẽ vào một điểm ảnh ở góc, khung hình thật vẽ đè lên ngay sau đó. */
export function lamNong(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  const tra: (() => void)[] = [], den: T.Light[] = [];
  const duyet = (o: T.Object3D, hien: boolean) => {
    const thay = hien && o.visible;
    // Đèn đang tắt thì giữ tắt: đổi số đèn là mọi chương trình vẽ phải dịch lại.
    if ((o as T.Light).isLight) { if (!thay) den.push(o as T.Light); } else if (!o.visible) { o.visible = true; tra.push(() => { o.visible = false; }); }
    if ((o as T.Mesh).isMesh) {
      const m = o as T.InstancedMesh, cat = m.frustumCulled;
      if (!m.castShadow && !(m.material as T.Material).transparent) { m.castShadow = true; tra.push(() => { m.castShadow = false; }); }
      m.frustumCulled = false; tra.push(() => { m.frustumCulled = cat; });
      if (m.isInstancedMesh && !m.count && m.instanceMatrix.count) { m.count = 1; tra.push(() => { m.count = 0; }); }
    }
    for (const c of o.children) duyet(c, thay);
  };
  duyet(scene, true);
  for (const d of den) if (d.visible) { d.visible = false; tra.push(() => { d.visible = true; }); }
  try {
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  } finally {
    renderer.setScissorTest(false); for (const f of tra) f(); renderer.shadowMap.needsUpdate = true;
  }
}

/** Dịch trước vật liệu của `goc` và chờ xong hẳn. `compileAsync` chỉ chờ chương trình cuối của mỗi vật liệu; vật trong suốt hai mặt có hai chương trình,
 *  cái kia chưa xong mà đem vẽ là đứng hình vài trăm mili giây. */
export async function dichXong(renderer: T.WebGLRenderer, goc: T.Object3D, camera: T.Camera, canh: T.Scene) {
  await renderer.compileAsync(goc, camera, canh);
  const han = performance.now() + 15000, chua = () => renderer.info.programs?.some((p) => !(p as unknown as { isReady(): boolean }).isReady());
  while (chua() && performance.now() < han) await new Promise((r) => setTimeout(r, 25));
}
