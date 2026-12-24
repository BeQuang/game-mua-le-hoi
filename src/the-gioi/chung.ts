import * as T from 'three';

/** Cột sáng đánh dấu nơi cần tới dưới đất. */
export function column(color: string, r = 4.5, h = 7) {
  const g = new T.Group(), c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = 4; c.height = 64;
  const q = x.createLinearGradient(0, 64, 0, 0);
  q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = q; x.fillRect(0, 0, 4, 64);
  const wall = new T.Mesh(new T.CylinderGeometry(r, r, h, 36, 1, true).translate(0, h / 2, 0), new T.MeshBasicMaterial({ color, map: new T.CanvasTexture(c), transparent: true, side: T.DoubleSide, depthWrite: false, fog: false }));
  const ring = new T.Mesh(new T.RingGeometry(r - 0.35, r, 40).rotateX(-Math.PI / 2).translate(0, 0.14, 0), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
  g.add(wall, ring);
  g.visible = false;
  return g;
}
/** Vòng tròn lớn để bay hoặc lướt xuyên qua. */
export function hoop() { const m = new T.Mesh(new T.TorusGeometry(4.2, 0.2, 10, 44), new T.MeshBasicMaterial({ color: '#ffb52e', fog: false })); m.visible = false; return m; }
export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const pick = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
