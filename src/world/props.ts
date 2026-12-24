import * as T from 'three';
import { Builder, roofGeometry } from '../core/Builder';
import type { TreeKind } from '../data/map-thu-nghiem';

/** Các mẫu vật dựng bằng khối. Mặt tiền hướng về +z, gốc toạ độ ở mặt đất. */
export function house(b: Builder, wall: string) {
  b.box('#a39a8b', 0, 0.2, 0.4, 9, 0.4, 7).box(wall, 0, 1.8, -0.4, 8, 2.9, 4.6);
  for (const x of [-3.6, -1.3, 1.3, 3.6]) b.tube('#7a3f1d', x, 1.8, 2.9, 0.14, 0.16, 2.9);
  b.box('#6d3416', 0, 1.5, 1.93, 1.7, 2.3, 0.1);
  for (const x of [-0.42, 0.42]) b.box('#8f4a22', x, 1.5, 2, 0.7, 2.1, 0.08);
  for (const x of [-2.6, 2.6]) b.box('#2f6f73', x, 1.9, 1.93, 1.3, 1.2, 0.1).box('#e9dcb8', x, 1.9, 2, 0.08, 1.2, 0.08);
  b.add(roofGeometry(10, 8.2, 2.7, 6.4), '#b5482a', { y: 3.1 }).box('#8c3420', 0, 5.82, 0, 6.6, 0.25, 0.4);
}

export function dinhLang(b: Builder) {
  b.box('#b1a898', 0, 0.35, 0, 17, 0.7, 10).box('#c2b9a8', 0, 0.15, 5.6, 6, 0.3, 1.4).box('#9a2f22', 0, 2.4, -1.2, 12, 3.6, 5.4);
  for (const x of [-6.4, -3.9, -1.6, 1.6, 3.9, 6.4]) b.tube('#8b2318', x, 2.4, 3.5, 0.22, 0.25, 3.6, 9);
  for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) b.box('#5e1c14', x, 2.1, 1.55, 1.7, 2.9, 0.1);
  b.add(roofGeometry(19, 12, 2.7, 12.5, 0.9), '#a8412a', { y: 4 }).add(roofGeometry(13, 7.4, 2.7, 8.6, 0.7), '#b84a2e', { y: 5.9 });
  b.box('#7d2a1c', 0, 8.6, 0, 9, 0.35, 0.5).ball('#e8b93c', 0, 9.1, 0, 0.45).box('#d9a520', 0, 3.75, 3.85, 4, 0.7, 0.12);
}

export function tree(b: Builder, kind: TreeKind, i: number) {
  if (kind === 'cay') {
    const c = ['#4f9a3c', '#5fae49', '#3f8433'][i % 3];
    b.tube('#7b5a3c', 0, 1.1, 0, 0.2, 0.32, 2.2, 6).ball(c, 0, 3, 0, 1.6, 1.4, 1.6).ball(c, 0.7, 2.4, 0.5, 1).ball(c, -0.7, 2.6, -0.4, 1.1);
  } else if (kind === 'dua') {
    const h = 5.5;
    for (let k = 0; k < 4; k++) b.tube('#a5845a', Math.sin(k * 0.35) * 0.5, (h * (k + 0.5)) / 4, 0, 0.16, 0.2, h / 4 + 0.1, 6);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      b.gem(k % 2 ? '#4f9a3c' : '#3f8433', { x: 0.43 + Math.cos(a) * 1.5, y: h + 0.05 - (k % 2) * 0.2, z: Math.sin(a) * 1.5, sx: 1.7, sy: 0.1, sz: 0.38, ry: -a, rz: -0.3 });
    }
    for (let k = 0; k < 3; k++) b.ball('#7f9a3a', 0.43 + Math.cos(k * 2) * 0.3, h - 0.3, Math.sin(k * 2) * 0.3, 0.22);
  } else {
    for (let k = 0; k < 7; k++) {
      const x = Math.cos(k * 2.4) * 0.35 * Math.sqrt(k), z = Math.sin(k * 2.4) * 0.35 * Math.sqrt(k), h = 6 + ((k * 7) % 4) * 0.7;
      b.tube(k % 2 ? '#8fae3f' : '#7a9c37', x, h / 2, z, 0.07, 0.1, h, 5);
      for (let j = 0; j < 3; j++) b.gem('#6fa53d', { x: x + Math.cos(k + j * 2) * 0.5, y: h * (0.6 + j * 0.18), z: z + Math.sin(k + j * 2) * 0.5, sx: 0.9, sy: 0.18, sz: 0.5, ry: k + j });
    }
  }
}

export const TREE_RADIUS: Record<TreeKind, number> = { cay: 0.45, dua: 0.35, tre: 1.1 };

export function coin(): T.Mesh {
  const b = new Builder();
  b.add(new T.CylinderGeometry(0.42, 0.42, 0.1, 16), '#ffc933', { rx: Math.PI / 2 }).box('#8a5a10', 0, 0, 0, 0.2, 0.2, 0.12);
  return b.build();
}
