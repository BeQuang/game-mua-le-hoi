import * as T from 'three';
import { Builder } from '../core/Builder';
import type { MapData, Place, PlaceId } from '../data/map-thu-nghiem';
import { FURNITURE } from '../shared/layout';

/** Nhà cửa của phố làng. Mặt tiền hướng về +z, gốc toạ độ ở mặt đất. */

/** Vỏ nhà vào được: nền, ba vách, hai cột trước. Mái dựng riêng để ẩn khi người chơi ở trong. */
export function shell(b: Builder, p: Place) { b.model(p.id === 'nha-minh' || p.id === 'ca-phe' ? 'tiem-vo-go' : 'tiem-vo-gach', {}, { tuong: p.wall }); }
export function roof(b: Builder, p: Place) { b.model('tiem-mai', {}, { mai: p.roof, mau: p.signColor }); }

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
export function bike(b: Builder, color: string) { b.model('xe-dap', {}, { mau: color }); }

/** Đồ ngoài trời: cổng làng, chợ, xe bánh mì, bến câu, ruộng, sân bóng, cột đèn, bảng tin. */
export function outdoors(b: Builder, g: Builder, map: MapData) {
  const y = map.groundY;
  b.model('cong-mong-phu', { x: map.gate.x, y, z: map.gate.z });
  for (const s of map.market) b.at(s.x, y, s.z, s.ry, () => b.model('sap-cho', {}, { mau: s.color }).model(`hang-${s.goods}`));
  b.model('xe-banh-mi', { x: map.cart.x, y, z: map.cart.z, ry: map.cart.ry });
  for (const d of map.decks) {
    const w = d.x1 - d.x0, l = d.z1 - d.z0, n = Math.round(l / 0.45);
    for (let k = 0; k < n; k++) b.box(['#a07a4c', '#94703f', '#ab8656'][k % 3], (d.x0 + d.x1) / 2, d.y - 0.06, d.z0 + (k + 0.5) * (l / n), w, 0.12, l / n - 0.05);
    for (const x of [d.x0 + 0.15, d.x1 - 0.15]) for (let z = d.z0 + 0.4; z < d.z1; z += 3.2) b.tube('#6b4426', x, -1.2, z, 0.12, 0.14, 4.6, 6);
  }
  // Ruộng lúa: bờ đất; cây lúa trồng ở ThienNhien.ts.
  const f = map.field, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2;
  for (const x of [f.x0, cx, f.x1]) for (let z = f.z0; z < f.z1; z += 1) b.ball('#94784a', x, y, z + 0.5, 0.34, 0.17, 0.72);
  for (const z of [f.z0, cz, f.z1]) for (let x = f.x0; x < f.x1; x += 1) b.ball('#94784a', x + 0.5, y, z, 0.72, 0.17, 0.34);
  b.model('bu-nhin', { x: 33.4, y, z: 0.2, ry: -1 });
  // Sân bóng: vạch vôi và hai khung thành.
  const p = map.pitch, px = (p.x0 + p.x1) / 2, pz = (p.z0 + p.z1) / 2, L = '#f6f1e2';
  for (const x of [p.x0, p.x1]) b.box(L, x, y + 0.02, pz, 0.12, 0.03, p.z1 - p.z0);
  for (const z of [p.z0, pz, p.z1]) b.box(L, px, y + 0.02, z, p.x1 - p.x0, 0.03, 0.12);
  for (let k = 0; k < 20; k++) b.box(L, px + Math.sin(k * 0.314) * 1.8, y + 0.02, pz + Math.cos(k * 0.314) * 1.8, 0.58, 0.03, 0.12, { ry: k * 0.314 });
  b.model('khung-thanh', { x: px, y, z: p.z0, ry: Math.PI }).model('khung-thanh', { x: px, y, z: p.z1 });
  for (const [x, z] of map.lamps) { b.model('den-duong', { x, y, z }); g.model('den-bong', { x, y, z }); }
  // Ghế đá, chậu quất dọc phố, dây cờ ngang phố.
  for (const [x, z, ry] of [[4.6, 36.9, 0], [-4.8, 43.6, Math.PI], [-3.4, 14, 1.2], [18, 9.4, 0]]) b.model('ghe-da', { x, y, z, ry });
  for (const x of [-30, -20, -17.9, -8.1, 7.1, 16.9, 20.1, 29.9]) b.model('chau-quat', { x, y, z: 36.9, ry: x });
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
