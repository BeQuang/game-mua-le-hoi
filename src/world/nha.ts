import * as T from 'three';
import { Builder, roofGeometry } from '../core/Builder';
import type { MapData, Place, PlaceId } from '../data/map-thu-nghiem';
import { FURNITURE, ROOM } from '../shared/layout';

/** Nhà cửa của phố làng. Mặt tiền hướng về +z, gốc toạ độ ở mặt đất. */

/** Nhà sàn: sàn gỗ trên cột, mái dốc lợp lá, cầu thang trước cửa. */
export function nhaSan(b: Builder, wood: string) {
  for (const x of [-3.7, -1.25, 1.25, 3.7]) for (const z of [-2.7, 0, 2.7]) b.tube('#6b4426', x, 0.8, z, 0.13, 0.15, 1.6);
  b.box('#8b5e38', 0, 1.65, 0, 8.6, 0.18, 6.8).box(wood, 0, 2.9, -0.8, 7.6, 2.4, 4.6);
  for (let k = 0; k < 9; k++) b.box('#7b5030', -3.6 + k * 0.9, 2.9, 1.53, 0.07, 2.4, 0.06);
  b.box('#5a3620', 0, 2.75, 1.55, 1.2, 2, 0.1);
  for (const x of [-3.7, 3.7]) b.tube('#6b4426', x, 2.9, 3, 0.1, 0.1, 2.5);
  for (const s of [-1, 1]) { b.box('#8b5e38', 2.55 * s, 2.4, 3.2, 3.3, 0.08, 0.08).box('#8b5e38', 2.55 * s, 2.05, 3.2, 3.3, 0.06, 0.06); }
  for (let k = 0; k < 5; k++) b.box('#8b5e38', 0, 0.25 + k * 0.32, 4.5 - k * 0.26, 1.3, 0.08, 0.32);
  b.add(roofGeometry(10, 8.4, 3.4, 6), '#a58a52', { y: 4.05 }).box('#806a3a', 0, 7.45, 0, 6.4, 0.22, 0.4);
  for (const s of [-1, 1]) b.box('#806a3a', 3 * s, 7.75, 0, 0.1, 1, 0.1, { rz: 0.5 }).box('#806a3a', 3 * s, 7.75, 0, 0.1, 1, 0.1, { rz: -0.5 });
  // Chum nước và bó củi dưới sàn.
  b.tube('#9c5a35', -2.4, 0.4, 0.8, 0.35, 0.28, 0.8, 10).box('#7b5030', 2.2, 0.3, -0.6, 1.6, 0.6, 0.9);
}

/** Nhà ống nhiều tầng, có ban công, chậu cây, bồn nước trên mái. */
export function nhaOng(b: Builder, wall: string, floors: number) {
  const h = floors * 3, trim = '#f7f2e6';
  b.box(wall, 0, h / 2, -0.2, 5, h, 6.4).box('#a39a8b', 0, 0.08, 0.1, 5.2, 0.16, 7);
  // Cửa cuốn và cửa đi tầng trệt.
  b.box('#8f9aa3', -0.8, 1.25, 3.02, 2.6, 2.3, 0.08);
  for (let k = 0; k < 6; k++) b.box('#737e87', -0.8, 0.4 + k * 0.36, 3.07, 2.6, 0.05, 0.03);
  b.box('#6d3416', 1.55, 1.2, 3.02, 1.1, 2.2, 0.1).box('#3f8f88', 0, 2.72, 3.55, 5, 0.08, 1.2, { rx: 0.18 });
  for (let f = 1; f < floors; f++) {
    const y = f * 3;
    b.box(trim, 0, y, 3.4, 5.1, 0.16, 1.3).box('#7a3f1d', -1.2, y + 1.15, 3.02, 1.2, 2.1, 0.08);
    b.box(trim, 1.1, y + 1.4, 3.02, 1.7, 1.4, 0.06);
    b.box('#5b6770', 0, y + 0.95, 4, 5, 0.06, 0.06);
    for (let k = 0; k < 11; k++) b.box('#5b6770', -2.45 + k * 0.49, y + 0.52, 4, 0.04, 0.85, 0.04);
    for (const s of [-1, 1]) b.tube('#b5482a', 2.1 * s, y + 0.24, 3.75, 0.17, 0.12, 0.3, 8).ball('#4f9a3c', 2.1 * s, y + 0.6, 3.75, 0.27, 0.32, 0.27);
    if (f % 2) for (const [k, c] of ['#e8442e', '#f4f1ea', '#2f9ad6'].entries()) b.box(c, -0.6 + k * 0.55, y + 0.72, 4.05, 0.42, 0.55, 0.03);
  }
  // Cửa sổ hông và sau nhà.
  for (let f = 0; f < floors; f++) {
    const y = f * 3 + 1.7;
    for (const s of [-1, 1]) b.box(trim, 2.5 * s, y, -1.4, 0.1, 1.3, 1.2).box('#4b6f80', 2.54 * s, y, -1.4, 0.08, 1.05, 0.95);
    for (const x of [-1.2, 1.2]) b.box(trim, x, y, -3.4, 1.2, 1.3, 0.1).box('#4b6f80', x, y, -3.44, 0.95, 1.05, 0.08);
    b.box(trim, 0, f * 3 + 3, -0.2, 5.12, 0.14, 6.52);
  }
  b.box(trim, 0, h + 0.1, 0, 5.2, 0.2, 7).box(trim, 0, h + 0.45, 3.35, 5.2, 0.6, 0.14);
  b.add(new T.CylinderGeometry(0.5, 0.5, 1.5, 12), '#c9d2d8', { x: 1.2, y: h + 1, z: -1.6, rz: Math.PI / 2 });
  for (const s of [-1, 1]) b.box('#5b6770', 1.2 + 0.5 * s, h + 0.4, -1.6, 0.1, 0.6, 0.9);
  b.box('#5b6770', -1.7, h + 1, -1, 0.05, 1.8, 0.05).box('#5b6770', -1.7, h + 1.8, -1, 0.9, 0.04, 0.04).box('#5b6770', -1.7, h + 1.6, -1, 0.6, 0.04, 0.04);
}

/** Vỏ nhà vào được: nền, ba vách, hai cột trước. Mái dựng riêng để ẩn khi người chơi ở trong. */
export function shell(b: Builder, p: Place) {
  const { w, d, h } = ROOM, tile = p.id === 'nha-minh' || p.id === 'ca-phe' ? ['#a8713d', '#9c6636'] : ['#ded6c4', '#c3b7a2'];
  b.box('#a39a8b', 0, 0, 0, w + 0.3, 0.16, d + 0.3);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) b.box(tile[(i + j) % 2], i - 4, 0.09, j - 3, 1, 0.03, 1);
  b.box(p.wall, 0, h / 2, -d / 2 + 0.12, w, h, 0.24);
  for (const s of [-1, 1]) b.box(p.wall, (s * (w - 0.24)) / 2, h / 2, 0, 0.24, h, d).tube('#7a3f1d', s * (w / 2 - 0.12), h / 2, d / 2 + 0.05, 0.15, 0.17, h);
  b.box('#6d3416', 0, 0.25, -d / 2 + 0.26, w - 0.4, 0.3, 0.05);
}

export function roof(b: Builder, p: Place) {
  const { w, d, h } = ROOM;
  b.box('#efe3c8', 0, h + 0.05, 0, w, 0.1, d).box('#7a3f1d', 0, h - 0.12, d / 2 + 0.02, w, 0.24, 0.16);
  b.add(roofGeometry(w + 1.2, d + 1.4, 2.1, 6.6, 0.15), p.roof, { y: h + 0.08 }).box('#7d2a1c', 0, h + 2.18, 0, 6.8, 0.2, 0.35);
  // Mái hiên vải sọc phía trước.
  for (let k = 0; k < 10; k++) b.box(k % 2 ? '#f6f1e2' : p.signColor, -4.05 + k * 0.9, h - 0.62, d / 2 + 0.75, 0.9, 0.06, 1.6, { rx: 0.3 });
}

const stool = (b: Builder, x: number, z: number, c = '#d92b3a') => { b.tube(c, x, 0.4, z, 0.19, 0.23, 0.08, 8); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(c, x + 0.13 * s, 0.24, z + 0.13 * t, 0.05, 0.3, 0.05); };
const bowl = (b: Builder, x: number, y: number, z: number) => b.tube('#f7f7f2', x, y + 0.05, z, 0.14, 0.08, 0.1, 9).tube('#d9a05a', x, y + 0.1, z, 0.12, 0.12, 0.02, 9).box('#4f9a3c', x + 0.03, y + 0.115, z, 0.08, 0.01, 0.05);

/** Đồ đạc bên trong. `g` là phần tự phát sáng (màn hình, đèn). Vị trí khớp với FURNITURE. */
export function interior(b: Builder, g: Builder, id: PlaceId) {
  const f = FURNITURE[id];
  const table = ([x, z, w, d]: number[], top: string, h: number, legs = '#8b5a2e') => {
    b.box(top, x, h, z, w, 0.07, d);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(legs, x + s * (w / 2 - 0.08), h / 2 + 0.03, z + t * (d / 2 - 0.08), 0.07, h, 0.07);
  };
  const counter = ([x, z, w, d]: number[], front: string, top: string) => b.box(front, x, 0.55, z, w, 0.95, d).box(top, x, 1.05, z, w + 0.1, 0.07, d + 0.1);
  if (id === 'pho' || id === 'ca-phe') {
    const pho = id === 'pho';
    counter(f[0], pho ? '#b8c2c7' : '#7a4a21', pho ? '#dfe6e8' : '#c98f4e');
    for (const [x, z, w, d] of f.slice(1)) {
      table([x, z, w, d], pho ? '#3f8fb0' : '#a8713d', 0.68);
      for (const s of [-1, 1]) stool(b, x + 0.8 * s, z, pho ? '#d92b3a' : '#2f7f79');
      if (pho) { bowl(b, x - 0.2, 0.71, z); bowl(b, x + 0.22, 0.71, z + 0.1); b.tube('#c92a2a', x, 0.8, z - 0.3, 0.05, 0.05, 0.16, 7); }
      else for (const s of [-1, 1]) b.tube('#5a3018', x + 0.2 * s, 0.79, z, 0.06, 0.05, 0.14, 8).tube('#f1e3c8', x + 0.2 * s, 0.88, z, 0.062, 0.062, 0.04, 8);
    }
    if (pho) {
      b.tube('#aeb7bc', -3.4, 1.4, -1.7, 0.42, 0.4, 0.62, 14).tube('#d9a05a', -3.4, 1.72, -1.7, 0.38, 0.38, 0.03, 14);
      for (let k = 0; k < 3; k++) bowl(b, -2.5 + k * 0.35, 1.08, -1.6);
      for (let k = 0; k < 4; k++) b.box('#c46b4a', 0.5 + k * 0.3, 2.3, -3.2, 0.2, 0.6, 0.14);
      b.box('#8b5a2e', 1, 2.65, -3.2, 1.8, 0.06, 0.1).box('#f7f2e6', 3.1, 2.1, -3.23, 1.4, 1, 0.04);
      for (let k = 0; k < 4; k++) b.box('#c92a2a', 3.1, 2.4 - k * 0.2, -3.2, 1.1 - (k % 2) * 0.3, 0.06, 0.02);
    } else {
      b.box('#aeb7bc', -3.4, 1.35, -1.7, 0.7, 0.55, 0.5).box('#2b2230', -3.4, 1.25, -1.43, 0.5, 0.2, 0.05);
      for (let k = 0; k < 5; k++) b.tube(['#c92a2a', '#e5b02e', '#2f7f79'][k % 3], -2.6 + k * 0.28, 1.25, -1.75, 0.08, 0.08, 0.32, 8);
      for (const y of [1.6, 2.2]) { b.box('#8b5a2e', -1.6, y, -3.15, 4.6, 0.06, 0.35); for (let k = 0; k < 8; k++) b.tube(['#f7f7f2', '#d98324', '#3f8fb0'][k % 3], -3.5 + k * 0.55, y + 0.13, -3.15, 0.09, 0.07, 0.2, 8); }
      for (const x of [-4, 4]) b.tube('#b5482a', x, 0.35, 3, 0.28, 0.2, 0.5, 9).ball('#3f8433', x, 0.95, 3, 0.4, 0.55, 0.4);
    }
  }
  if (id === 'tap-hoa') {
    const colors = ['#e8442e', '#ffb02e', '#2f9ad6', '#59b36a', '#c75b7a', '#f4f1ea', '#7b5bd6'];
    for (let r = 0; r < 4; r++) {
      b.box('#a8713d', 0, 0.3 + r * 0.62, -3, 8.4, 0.06, 0.6);
      for (let k = 0; k < 22; k++) { const h = 0.24 + ((k * 5 + r) % 4) * 0.06; b.box(colors[(k * 3 + r * 2) % 7], -3.95 + k * 0.376, 0.33 + r * 0.62 + h / 2, -2.98, 0.26, h, 0.3); }
    }
    counter(f[1], '#2f7f79', '#dfe6e8');
    b.box('#f4f1ea', 3.3, 1.25, 0.2, 0.4, 0.35, 0.35);
    for (let k = 0; k < 3; k++) b.tube('#cfe6ee', 1.9 + k * 0.32, 1.25, 0.2, 0.12, 0.12, 0.34, 9).tube(colors[k], 1.9 + k * 0.32, 1.2, 0.2, 0.1, 0.1, 0.22, 9);
    b.box('#8b5a2e', -2.6, 0.45, 0, 1, 0.7, 2.6);
    for (let k = 0; k < 12; k++) b.ball(['#e8442e', '#ffb02e', '#7fb54a'][Math.floor(k / 4)], -2.85 + (k % 2) * 0.45, 0.9, -1 + Math.floor(k / 2) * 0.4, 0.17);
    for (const x of [3.4, 3.9]) b.box('#c9a465', x, 0.45, 2.4, 0.45, 0.7, 0.5);
  }
  if (id === 'net') {
    const pc = (x: number, z: number, ry: number, hue: string) => {
      b.at(x, 0, z, ry, () => b.box('#17171f', 0, 1.12, 0.12, 0.78, 0.5, 0.05).box('#17171f', 0, 0.83, 0.12, 0.08, 0.16, 0.08).box('#2b2b38', 0, 0.78, -0.18, 0.5, 0.03, 0.17).box('#17171f', 0.5, 0.98, 0.1, 0.2, 0.44, 0.42));
      g.at(x, 0, z, ry, () => g.box(hue, 0, 1.12, 0.09, 0.7, 0.42, 0.02).box('#ffffff', -0.12, 1.18, 0.075, 0.22, 0.08, 0.01).box('#111133', 0.1, 1.03, 0.075, 0.3, 0.06, 0.01).box(hue, 0.5, 0.98, -0.12, 0.03, 0.36, 0.02));
    };
    const chair = (x: number, z: number, ry: number) => b.at(x, 0, z, ry, () => b.box('#c92a2a', 0, 0.42, 0, 0.5, 0.1, 0.5).box('#1c1c28', 0, 0.9, -0.24, 0.48, 0.85, 0.1).tube('#1c1c28', 0, 0.22, 0, 0.04, 0.04, 0.3).box('#1c1c28', 0, 0.12, 0, 0.5, 0.05, 0.08).box('#1c1c28', 0, 0.12, 0, 0.08, 0.05, 0.5));
    table(f[0], '#2b2b45', 0.74, '#1c1c28');
    table(f[1], '#2b2b45', 0.74, '#1c1c28');
    ['#3ad6ff', '#7bff8a', '#ff7ad9', '#ffd23f'].forEach((c, k) => { pc(-3.2 + k * 1.55, -2.85, Math.PI, c); chair(-3.2 + k * 1.55, -1.9, Math.PI); });
    ['#ff8a3c', '#9b7bff'].forEach((c, k) => { pc(-3.95, k * 1.5, -Math.PI / 2, c); chair(-3, k * 1.5, -Math.PI / 2); });
    counter(f[2], '#5b2ec9', '#1c1c28');
    b.box('#d92b3a', 3.8, 0.85, -2.6, 0.8, 1.6, 0.7);
    g.box('#cfeeff', 3.8, 0.95, -2.23, 0.62, 1.2, 0.02);
    for (let k = 0; k < 12; k++) b.tube(['#e8442e', '#2f9e44', '#ffb02e'][k % 3], 3.6 + (k % 3) * 0.2, 0.6 + Math.floor(k / 3) * 0.28, -2.2, 0.06, 0.06, 0.2, 7);
    g.box('#ff4fd8', 0, 2.95, -3.2, 8, 0.06, 0.05).box('#3ad6ff', -4.22, 2.95, 0, 0.05, 0.06, 6.4).box('#3ad6ff', 4.22, 2.95, 0, 0.05, 0.06, 6.4);
  }
  if (id === 'xe-dap') {
    table(f[0], '#8b5a2e', 0.85);
    b.box('#d92b3a', -3.5, 1.03, -2.8, 0.7, 0.28, 0.4).box('#8f9aa3', -2.4, 0.93, -2.7, 0.5, 0.05, 0.08);
    b.box('#5a3620', -1.6, 1.95, -3.2, 5, 1.2, 0.05);
    for (let k = 0; k < 9; k++) b.box('#c9d2d8', -3.7 + k * 0.52, 1.95, -3.15, 0.07, 0.35 + (k % 3) * 0.2, 0.04, { rz: 0.2 * ((k % 3) - 1) });
    ['#2f9ad6', '#e8442e', '#59b36a'].forEach((c, k) => b.at(1 + k * 1.3, 0.1, -1.6, 0, () => bike(b, c)));
    for (let k = 0; k < 5; k++) b.add(new T.TorusGeometry(0.33, 0.05, 6, 16), '#22252b', { x: 3.9, y: 0.16 + k * 0.1, z: 1.6, rx: Math.PI / 2 });
    b.tube('#2f9ad6', -3.8, 0.45, 1.8, 0.09, 0.12, 0.7).box('#22252b', -3.8, 0.85, 1.8, 0.4, 0.05, 0.05);
  }
  if (id === 'nha-minh') {
    b.box('#8b5a2e', -3.2, 0.35, -1.9, 2, 0.4, 2.6).box('#f4f1ea', -3.2, 0.6, -1.9, 1.85, 0.14, 2.45).box('#d92b3a', -3.2, 0.68, -1.4, 1.88, 0.08, 1.5).box('#ffe066', -3.2, 0.74, -2.8, 1.2, 0.16, 0.45);
    b.box('#6d3416', -3.2, 0.8, -3.2, 2, 1, 0.1);
    // Bàn thờ: bát hương, mâm quả, hai cây nến.
    b.box('#7a3f1d', 1.2, 0.95, -3, 2.6, 0.1, 0.6).box('#6d3416', 1.2, 0.5, -3, 2.3, 0.85, 0.45).box('#a8412a', 1.2, 2, -3.2, 1.6, 1.1, 0.04);
    for (let k = 0; k < 3; k++) b.box('#ffd23f', 0.75 + k * 0.45, 2, -3.17, 0.28, 0.4, 0.02);
    b.tube('#3f8fb0', 1.2, 1.1, -3, 0.14, 0.1, 0.2, 9).tube('#c9a465', 0.5, 1.05, -3, 0.22, 0.1, 0.1, 9).ball('#ffb02e', 0.42, 1.18, -3, 0.1).ball('#7fb54a', 0.6, 1.18, -3, 0.1).ball('#e8442e', 0.5, 1.3, -3, 0.1);
    for (const x of [0.15, 2.25]) { b.tube('#d92b3a', x, 1.15, -3, 0.04, 0.05, 0.3); g.ball('#ffd23f', x, 1.36, -3, 0.04, 0.08, 0.04); }
    for (let k = 0; k < 3; k++) b.box('#5a3620', 1.15 + k * 0.05, 1.3, -3, 0.012, 0.3, 0.012);
    table(f[2], '#a8713d', 0.6);
    b.ball('#f4f1ea', 2.4, 0.74, 0.6, 0.13, 0.11, 0.13).tube('#f4f1ea', 2.1, 0.67, 0.75, 0.05, 0.04, 0.07).tube('#f4f1ea', 2.7, 0.67, 0.5, 0.05, 0.04, 0.07);
    stool(b, 1.5, 0.6, '#a8713d'); stool(b, 3.3, 0.6, '#a8713d');
    b.box('#c2553a', -0.2, 0.11, 0.8, 2.6, 0.02, 1.8).box('#ffd98a', -0.2, 0.115, 0.8, 2.2, 0.02, 1.4);
    b.tube('#3f8fb0', -3.8, 0.45, 2.6, 0.24, 0.16, 0.7, 9);
    for (let k = 0; k < 5; k++) b.box('#6a4632', -3.8 + Math.sin(k * 2.4) * 0.15, 1.2, 2.6 + Math.cos(k * 2.4) * 0.15, 0.03, 1, 0.03, { rz: Math.sin(k * 2.4) * -0.3 }).ball(k % 2 ? '#f58fb0' : '#f9b4ca', -3.8 + Math.sin(k * 2.4) * 0.32, 1.6 + k * 0.08, 2.6 + Math.cos(k * 2.4) * 0.3, 0.16);
  }
}

/** Đồ mua thêm cho nhà mình, đặt sát tường để không vướng lối đi. */
export function homeItem(b: Builder, g: Builder, id: string) {
  if (id === 'nt-tranh') { b.box('#8b5a2e', -4.22, 1.95, 0.9, 0.06, 1.2, 1.7).box('#f3dca0', -4.18, 1.95, 0.9, 0.05, 1.02, 1.5).ball('#d9788a', -4.15, 1.85, 0.9, 0.02, 0.26, 0.42).ball('#d9788a', -4.15, 1.95, 1.32, 0.02, 0.17, 0.18).ball('#2f7f79', -4.14, 1.85, 0.8, 0.02, 0.1, 0.1).box('#c92a2a', -4.15, 2.35, 0.5, 0.02, 0.14, 0.5); }
  if (id === 'nt-sach') {
    b.box('#8b5a2e', 4.1, 1, -1.5, 0.4, 2, 1.5);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) b.box(['#e8442e', '#ffb02e', '#2f9ad6', '#59b36a', '#f4f1ea'][(k * 2 + r) % 5], 3.92, 0.3 + r * 0.46, -2.1 + k * 0.15, 0.1, 0.28 + ((k + r) % 3) * 0.05, 0.11);
  }
  if (id === 'nt-mai') {
    b.tube('#3f8fb0', -1, 0.35, -2.9, 0.32, 0.22, 0.6, 10).tube('#6a4632', -1, 1, -2.9, 0.05, 0.09, 1);
    for (let k = 0; k < 11; k++) b.ball(['#ffd42e', '#ffe066', '#f7bf12'][k % 3], -1 + Math.sin(k * 2.4) * 0.42, 1.25 + k * 0.09, -2.9 + Math.cos(k * 2.4) * 0.25, 0.19);
  }
  if (id === 'nt-ca') {
    b.box('#6d3416', -4, 0.4, 0.9, 0.55, 0.75, 1.5);
    g.box('#5fc3e8', -4, 1.1, 0.9, 0.42, 0.6, 1.35);
    for (let k = 0; k < 4; k++) g.ball(['#ff7a2f', '#ffd23f', '#ff4d6d', '#ffffff'][k], -3.77, 0.95 + (k % 2) * 0.25, 0.4 + k * 0.33, 0.03, 0.06, 0.1);
    b.box('#22252b', -4, 1.43, 0.9, 0.46, 0.06, 1.4);
  }
  if (id === 'nt-tivi') {
    b.box('#8b5a2e', 4, 0.35, 2.1, 0.55, 0.6, 1.7).box('#22252b', 4, 1.1, 2.1, 0.4, 0.85, 1.2).box('#5b6770', 4, 1.75, 1.95, 0.03, 0.6, 0.03, { rx: 0.4 }).box('#5b6770', 4, 1.75, 2.25, 0.03, 0.6, 0.03, { rx: -0.4 });
    g.box('#7fd0ff', 3.78, 1.12, 2.02, 0.02, 0.65, 0.85).box('#ffd23f', 3.765, 1.02, 1.9, 0.02, 0.25, 0.2).box('#e8442e', 3.765, 1.05, 2.2, 0.02, 0.3, 0.18);
  }
  if (id === 'nt-den') ['#e8302a', '#ffd23f', '#2f9ad6', '#59b36a', '#ff8ad4', '#ff8a3c'].forEach((c, k) => { const x = -3.4 + k * 1.36; g.ball(c, x, 2.55 + (k % 2) * 0.2, -3.05, 0.2, 0.25, 0.2); b.tube('#8b5a2e', x, 2.84 + (k % 2) * 0.2, -3.05, 0.07, 0.07, 0.06).box('#ffd23f', x, 2.22 + (k % 2) * 0.2, -3.05, 0.04, 0.22, 0.04); });
}

/** Vật của nhiệm vụ: khóm lúa chín, chiếc ví, cổng đua. */
export function questProp(b: Builder, kind: 'lua' | 'vi' | 'cong', next = true) {
  if (kind === 'lua') for (let k = 0; k < 9; k++) b.gem(k % 2 ? '#ffd23f' : '#f2b632', { x: Math.sin(k * 2.4) * 0.22, y: 0.55, z: Math.cos(k * 2.4) * 0.22, sx: 0.08, sy: 0.6, sz: 0.08, rz: Math.sin(k * 2.4) * -0.3, rx: Math.cos(k * 2.4) * 0.3 });
  if (kind === 'vi') b.box('#7a4426', 0, 0.12, 0, 0.42, 0.08, 0.3).box('#5a3018', 0, 0.17, 0, 0.42, 0.03, 0.31).box('#ffd23f', 0.12, 0.19, 0, 0.07, 0.03, 0.07).box('#59b36a', -0.1, 0.13, 0.17, 0.2, 0.02, 0.1);
  if (kind === 'cong') { const c = next ? '#ffd23f' : '#f6f1e2'; for (const s of [-1, 1]) b.tube(c, 2 * s, 1.5, 0, 0.09, 0.11, 3); for (let k = 0; k < 8; k++) b.box(k % 2 ? '#22252b' : c, -1.75 + k * 0.5, 2.9, 0, 0.5, 0.5, 0.07); }
}

/** Xe đạp, đầu xe hướng về +z. */
export function bike(b: Builder, color: string) {
  for (const z of [-0.55, 0.55]) {
    b.add(new T.TorusGeometry(0.33, 0.035, 6, 18), '#22252b', { y: 0.36, z, ry: Math.PI / 2 });
    for (let k = 0; k < 3; k++) b.box('#c9d2d8', 0, 0.36, z, 0.01, 0.62, 0.015, { rx: (k * Math.PI) / 3 });
  }
  const bar = (y0: number, z0: number, y1: number, z1: number, t = 0.045) => b.box(color, 0, (y0 + y1) / 2, (z0 + z1) / 2, t, t, Math.hypot(y1 - y0, z1 - z0), { rx: -Math.atan2(y1 - y0, z1 - z0) });
  bar(0.36, -0.55, 0.36, -0.05); bar(0.36, -0.05, 0.82, -0.22); bar(0.36, -0.55, 0.76, -0.2); bar(0.74, -0.2, 0.8, 0.38); bar(0.36, -0.05, 0.76, 0.4); bar(0.36, 0.55, 0.98, 0.36);
  b.box('#22252b', 0, 0.86, -0.24, 0.17, 0.06, 0.28).box('#c9d2d8', 0, 1, 0.34, 0.5, 0.035, 0.035);
  for (const s of [-1, 1]) b.box('#22252b', 0.24 * s, 1, 0.28, 0.04, 0.045, 0.14);
  b.box('#a8713d', 0, 0.8, 0.62, 0.32, 0.2, 0.24).box('#22252b', 0, 0.36, -0.05, 0.24, 0.03, 0.03);
}

/** Đồ ngoài trời: cổng làng, chợ, xe bánh mì, bến câu, ruộng, sân bóng, cột đèn, bảng tin. */
export function outdoors(b: Builder, g: Builder, map: MapData) {
  const y = map.groundY;
  b.at(map.gate.x, y, map.gate.z, 0, () => {
    for (const s of [-1, 1]) {
      b.box('#d9b48a', 3.1 * s, 2.1, 0, 0.9, 4.2, 0.9).box('#a8412a', 3.1 * s, 0.3, 0, 1.1, 0.6, 1.1).box('#a8412a', 3.1 * s, 4.25, 0, 1.15, 0.2, 1.15);
      for (const f of [-1, 1]) { b.box('#c92a2a', 3.1 * s, 2.2, 0.47 * f, 0.5, 2.6, 0.04); for (let k = 0; k < 5; k++) b.box('#ffd23f', 3.1 * s, 3.1 - k * 0.45, 0.5 * f, 0.24, 0.24, 0.02); }
    }
    b.box('#d9b48a', 0, 4.7, 0, 7.4, 0.9, 0.6).add(roofGeometry(9, 2.4, 1.1, 6.4, 0.5), '#a8412a', { y: 5.15 }).box('#7d2a1c', 0, 6.28, 0, 6.5, 0.18, 0.25);
  });
  for (const s of map.market) b.at(s.x, y, s.z, s.ry, () => {
    for (const x of [-1.35, 1.35]) for (const z of [-0.65, 0.65]) b.tube('#8b5e38', x, 1.15, z, 0.045, 0.055, 2.3, 6);
    for (let k = 0; k < 6; k++) b.box(k % 2 ? '#f6f1e2' : s.color, -1.35 + k * 0.54, 2.35, 0.1, 0.54, 0.05, 2, { rx: 0.14 });
    b.box('#a8713d', 0, 0.75, 0, 2.8, 0.1, 1.4).box('#8b5a2e', 0, 0.4, 0, 2.6, 0.6, 1.2);
    for (let k = 0; k < 10; k++) {
      const x = -1.1 + (k % 5) * 0.55, z = k < 5 ? -0.3 : 0.32;
      if (s.goods === 'ca') b.ball(['#8fb0c2', '#c98f8a', '#7d94a8'][k % 3], x, 0.86, z, 0.22, 0.06, 0.09).gem('#7d94a8', { x: x + 0.25, y: 0.86, z, sx: 0.08, sy: 0.03, sz: 0.1 });
      if (s.goods === 'rau') b.ball(['#4f9a3c', '#7fb54a', '#e8442e', '#d98324'][k % 4], x, 0.92, z, 0.17, 0.13, 0.17).ball(['#4f9a3c', '#8cc152', '#e8442e', '#d98324'][k % 4], x + 0.16, 0.9, z + 0.1, 0.12);
      if (s.goods === 'qua') { const c = ['#ffb02e', '#e8442e', '#7fb54a', '#ffd23f', '#8a4f9e'][k % 5]; for (let j = 0; j < 4; j++) b.ball(c, x + (j % 2) * 0.16 - 0.08, 0.9 + (j === 3 ? 0.12 : 0), z + (j > 1 ? 0.1 : -0.06), 0.1); }
      if (s.goods === 'hoa') { b.tube('#8b5e38', x, 0.95, z, 0.11, 0.08, 0.3, 7); for (let j = 0; j < 5; j++) b.ball(['#ff8ad4', '#ffd23f', '#e8302a', '#ffffff'][k % 4], x + Math.sin(j * 2.4) * 0.12, 1.22 + (j % 2) * 0.08, z + Math.cos(j * 2.4) * 0.12, 0.075); }
    }
    if (s.goods === 'ca') for (const x of [-1.9, 1.9]) b.tube('#3f8fb0', x, 0.25, 0.3, 0.42, 0.34, 0.5, 12).tube('#9fd3e6', x, 0.47, 0.3, 0.37, 0.37, 0.03, 12);
  });
  b.at(map.cart.x, y, map.cart.z, map.cart.ry, () => {
    b.box('#e5b02e', 0, 0.75, 0, 1.8, 0.7, 0.9).box('#cfe6ee', 0, 1.35, 0.1, 1.7, 0.5, 0.6);
    for (const s of [-1, 1]) b.add(new T.TorusGeometry(0.28, 0.05, 6, 14), '#22252b', { x: 0.6 * s, y: 0.33, z: 0.42 }).tube('#5b6770', 0.82 * s, 1.5, -0.3, 0.03, 0.03, 1.6);
    for (let k = 0; k < 6; k++) { b.ball('#d99a4a', -0.6 + k * 0.24, 1.25, 0.1, 0.09, 0.09, 0.24); b.box(k % 2 ? '#f6f1e2' : '#d92b3a', -0.95 + k * 0.38, 2.3, 0, 0.38, 0.05, 1.5, { rx: 0.15 }); }
  });
  for (const d of map.decks) {
    const w = d.x1 - d.x0, l = d.z1 - d.z0, n = Math.round(l / 0.45);
    for (let k = 0; k < n; k++) b.box(['#a07a4c', '#94703f', '#ab8656'][k % 3], (d.x0 + d.x1) / 2, d.y - 0.06, d.z0 + (k + 0.5) * (l / n), w, 0.12, l / n - 0.05);
    for (const x of [d.x0 + 0.15, d.x1 - 0.15]) for (let z = d.z0 + 0.4; z < d.z1; z += 3.2) b.tube('#6b4426', x, -1.2, z, 0.12, 0.14, 4.6, 6);
  }
  // Ruộng lúa: bờ đất và khóm lúa.
  const f = map.field, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2;
  b.box('#6f7a45', cx, y - 0.02, cz, f.x1 - f.x0, 0.08, f.z1 - f.z0);
  for (const x of [f.x0, cx, f.x1]) b.box('#8a6f45', x, y + 0.06, cz, 0.5, 0.18, f.z1 - f.z0 + 0.5);
  for (const z of [f.z0, cz, f.z1]) b.box('#8a6f45', cx, y + 0.06, z, f.x1 - f.x0 + 0.5, 0.18, 0.5);
  let n = 0;
  for (let x = f.x0 + 0.8; x < f.x1; x += 0.72) for (let z = f.z0 + 0.8; z < f.z1; z += 0.72) {
    if (Math.abs(x - cx) < 0.6 || Math.abs(z - cz) < 0.6) continue;
    const ripe = x > cx === z > cz, a = n++ * 1.7;
    b.gem(ripe ? ['#d9c04a', '#c9b23f'][n % 2] : ['#6fb53d', '#82c450'][n % 2], { x: x + Math.sin(a) * 0.1, y: y + 0.36, z: z + Math.cos(a) * 0.1, sx: 0.2, sy: 0.36, sz: 0.1, ry: a });
  }
  // Bù nhìn.
  b.at(33.4, y, 0.2, -1, () => b.box('#8b5e38', 0, 0.9, 0, 0.08, 1.8, 0.08).box('#8b5e38', 0, 1.35, 0, 1.5, 0.07, 0.07).box('#3f6d94', 0, 1.2, 0, 0.55, 0.6, 0.2).ball('#e8cf8a', 0, 1.75, 0, 0.2).add(new T.ConeGeometry(0.45, 0.3, 10), '#f1dc9f', { y: 1.98 }));
  // Sân bóng: vạch vôi và hai khung thành.
  const p = map.pitch, px = (p.x0 + p.x1) / 2, pz = (p.z0 + p.z1) / 2, L = '#f6f1e2';
  b.box('#9bc75c', px, y - 0.02, pz, p.x1 - p.x0 + 1, 0.06, p.z1 - p.z0 + 1);
  for (const x of [p.x0, p.x1]) b.box(L, x, y + 0.02, pz, 0.12, 0.03, p.z1 - p.z0);
  for (const z of [p.z0, pz, p.z1]) b.box(L, px, y + 0.02, z, p.x1 - p.x0, 0.03, 0.12);
  for (let k = 0; k < 20; k++) b.box(L, px + Math.sin(k * 0.314) * 1.8, y + 0.02, pz + Math.cos(k * 0.314) * 1.8, 0.58, 0.03, 0.12, { ry: k * 0.314 });
  for (const [z, s] of [[p.z0, -1], [p.z1, 1]]) {
    for (const x of [-1.6, 1.6]) b.tube('#ffffff', px + x, y + 0.9, z, 0.07, 0.07, 1.8, 7).box('#ffffff', px + x, y + 0.9, z + s * 0.55, 0.04, 0.04, 2, { rx: s * 1.02 });
    b.box('#ffffff', px, y + 1.8, z, 3.3, 0.12, 0.12);
    for (let k = 0; k < 9; k++) b.box('#dfe6e8', px - 1.6 + k * 0.4, y + 0.9, z + s * 0.55, 0.02, 2.05, 0.02, { rx: -s * 0.55 });
    for (let k = 1; k < 5; k++) b.box('#dfe6e8', px, y + k * 0.38, z + s * (1.1 - k * 0.24), 3.2, 0.02, 0.02);
  }
  for (const [x, z] of map.lamps) g.at(x, y, z, 0, () => b.at(x, y, z, 0, () => {
    b.tube('#3b4048', 0, 1.7, 0, 0.055, 0.09, 3.4, 7).box('#3b4048', 0, 3.45, 0, 0.5, 0.07, 0.07);
    for (const s of [-1, 1]) { b.add(new T.ConeGeometry(0.2, 0.16, 8), '#3b4048', { x: 0.27 * s, y: 3.42 }); g.ball('#fff1c4', 0.27 * s, 3.27, 0, 0.12); }
  }));
  // Ghế đá, chậu quất dọc phố, dây cờ ngang phố.
  for (const [x, z, ry] of [[4.6, 36.9, 0], [-4.8, 43.6, Math.PI], [-3.4, 14, 1.2], [18, 9.4, 0]]) b.at(x, y, z, ry, () => b.box('#b8b0a2', 0, 0.45, 0, 1.7, 0.12, 0.5).box('#b8b0a2', 0, 0.8, -0.24, 1.7, 0.5, 0.1).box('#968d7e', -0.6, 0.2, 0, 0.18, 0.4, 0.4).box('#968d7e', 0.6, 0.2, 0, 0.18, 0.4, 0.4));
  for (const x of [-30, -20, -17.9, -8.1, 7.1, 16.9, 20.1, 29.9]) b.at(x, y, 36.9, 0, () => { b.tube('#3f8fb0', 0, 0.25, 0, 0.28, 0.2, 0.5, 9).ball('#3f8433', 0, 0.85, 0, 0.36, 0.45, 0.36); for (let k = 0; k < 9; k++) b.ball('#ff9a1f', Math.sin(k * 2.4) * 0.33, 0.65 + k * 0.06, Math.cos(k * 2.4) * 0.33, 0.06); });
  const flags = ['#e8302a', '#ffd23f', '#2f9e44', '#2f9ad6', '#ff8ad4'];
  for (const x of [-23, -16.5, 3.5, 16, 22.3]) for (let k = 0; k <= 12; k++) {
    const t = k / 12, z = 36.6 + t * 7.2, h = y + 4.7 - Math.sin(t * Math.PI) * 0.8;
    b.box('#6b5a3a', x, h, z, 0.02, 0.02, 0.62, { rx: Math.cos(t * Math.PI) * 0.33 });
    if (k && k < 12) b.gem(flags[(k + Math.round(x)) % 5 < 0 ? 0 : Math.abs(k + Math.round(x)) % 5], { x, y: h - 0.2, z, sx: 0.02, sy: 0.22, sz: 0.16 });
  }
}

/** Cửa sổ sáng đèn ban đêm. */
export function windows(g: Builder, map: MapData) {
  const y = map.groundY;
  for (const h of map.houses) g.at(h.x, y, h.z, h.ry, () => {
    if (h.kind === 'ong') for (let f = 1; f < (h.floors ?? 2); f++) for (const s of [-1, 1]) g.box('#8fb6c9', 1.1 + 0.4 * s, f * 3 + 1.4, 3.06, 0.7, 1.2, 0.03);
    else if (h.kind === 'san') for (const x of [-2.4, 2.4]) g.box('#8fb6c9', x, 3.1, 1.56, 1, 0.9, 0.04);
    else for (const x of [-2.6, 2.6]) for (const s of [-1, 1]) g.box('#8fb6c9', x + 0.31 * s, 1.9, 2.0, 0.5, 1.05, 0.02);
  });
}
