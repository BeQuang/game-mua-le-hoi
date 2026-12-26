import * as T from 'three';

/** three.js tính vị trí cho mọi vật ở mỗi khung hình, kể cả vật đang ẩn. Map có hơn 15.000 vật mà mỗi lúc chỉ hiện một hai nghìn,
 *  nên ở đây nhánh nào ẩn thì bỏ qua, và đánh dấu để lúc hiện lại cả nhánh được tính lại từ đầu. */
export function boQuaAn() {
  T.Object3D.prototype.updateMatrixWorld = function (this: T.Object3D, force?: boolean) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.matrixWorldAutoUpdate) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); }
      this.matrixWorldNeedsUpdate = false; force = true;
    }
    for (const c of this.children) if (c.visible) c.updateMatrixWorld(force); else c.matrixWorldNeedsUpdate = true;
  };
}
