import * as T from 'three';
import { Builder } from '../core/Builder';
import type { Look } from './Person';

/**
 * Các mảnh trang phục truyền thống. Nhân vật nhìn về +z, nên bên phải của nhân vật là -x.
 * Muốn đổi màu thì sửa `src/data/trang-phuc-mau.ts`, không cần sửa ở đây.
 */
export const SLIM = new Set(['tu-than', 'ao-dai', 'thai']);
const SILVER = '#e6e9ee';

/** Tấm vải hình thang, rộng dần xuống dưới. Gốc ở giữa mép trên. */
function cloth(b: Builder, hex: string, x: number, y: number, z: number, top: number, bottom: number, h: number, thick = 0.035) {
  const g = new T.CylinderGeometry(top / Math.SQRT2, bottom / Math.SQRT2, 1, 4);
  g.rotateY(Math.PI / 4);
  return b.add(g, hex, { x, y: y - h / 2, z, sx: 1, sy: h, sz: thick / bottom });
}

/** Mảnh áo cong ôm quanh người, tâm ở trục thân. `arc` là góc ôm, `turn` là hướng (0 là phía trước). */
function wrap(b: Builder, hex: string, top: number, bottom: number, h: number, arc: number, turn = 0) {
  return b.add(new T.CylinderGeometry(top, bottom, 1, 7, 1, true, turn - arc / 2, arc), hex, { y: -h / 2, sx: 1, sy: h, sz: 1 });
}

/** Phần thân áo từ vai tới hông. */
export function bodice(b: Builder, look: Look) {
  const accent = look.accent ?? '#ffffff';
  if (SLIM.has(look.outfit!)) b.tube(look.top, 0, 1.2, 0, 0.2, 0.17, 0.32, 9);
  else b.tube(look.top, 0, 1.05, 0, 0.2, 0.27, 0.62, 9);
  if (look.outfit === 'ao-dai') b.tube(look.top, 0, 0.91, 0, 0.17, 0.235, 0.28, 9);

  if (look.outfit === 'tu-than') {
    // Áo mở phía trước để lộ yếm, thắt lưng lụa buộc ngang eo với hai dải buông.
    cloth(b, accent, 0, 1.36, 0.17, 0.12, 0.25, 0.34, 0.06);
    for (const s of [-1, 1]) b.box(look.top, 0.12 * s, 1.2, 0.17, 0.07, 0.36, 0.06, { rz: 0.16 * s });
  }
  if (look.outfit === 'ngu-than') {
    // Cổ đứng, lót trắng, năm khuy chạy từ cổ sang sườn phải.
    b.tube('#ffffff', 0, 1.43, 0, 0.115, 0.115, 0.07, 10).tube(look.top, 0, 1.4, 0, 0.13, 0.14, 0.09, 10);
    for (const [x, y, z] of [[0, 1.4, 0.14], [-0.11, 1.31, 0.18], [-0.19, 1.2, 0.13], [-0.215, 1.07, 0.12], [-0.23, 0.94, 0.12]]) b.ball(accent, x, y, z, 0.024);
  }
  if (look.outfit === 'ao-dai') {
    b.tube(look.top, 0, 1.4, 0, 0.1, 0.13, 0.1, 10);
    for (const [x, y] of [[-0.06, 1.28], [0.05, 1.2], [-0.03, 1.12]]) flower(b, accent, x, y, 0.185);
  }
  if (look.outfit === 'ba-ba') {
    // Cổ tròn không bâu, hàng khuy giữa, hai túi vạt trước, thân dài qua hông.
    b.tube(look.top, 0, 0.7, 0, 0.27, 0.3, 0.12, 9).box(accent, 0, 1.0, 0.255, 0.018, 0.6, 0.02, { rx: -0.11 });
    for (let k = 0; k < 5; k++) b.ball(accent, 0, 1.27 - k * 0.13, 0.215 + k * 0.014, 0.02);
    for (const x of [-0.12, 0.12]) b.box(accent, x, 0.88, 0.25, 0.13, 0.018, 0.03).box(look.top, x, 0.81, 0.255, 0.13, 0.13, 0.03);
  }
  if (look.outfit === 'thai') {
    // Áo cóm bó sát, cổ đứng, hai hàng cúc bạc hình bướm.
    b.tube(look.top, 0, 1.4, 0, 0.11, 0.14, 0.09, 10);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) b.gem(SILVER, { x: 0.035 * s, y: 1.32 - k * 0.062, z: 0.195 - k * 0.005, sx: 0.034, sy: 0.022, sz: 0.018, rz: 0.5 * s });
  }
  if (look.sash) {
    b.tube(look.sash, 0, 1.03, 0, 0.2, 0.205, 0.1, 10);
    if (look.outfit === 'tu-than') for (const s of [-1, 1]) b.box(look.sash, 0.05 * s, 0.75, 0.27, 0.06, 0.5, 0.025, { rx: -0.17, rz: 0.08 * s });
  }
}

function flower(b: Builder, hex: string, x: number, y: number, z: number) {
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5;
    b.ball(hex, x + Math.cos(a) * 0.024, y + Math.sin(a) * 0.024, z, 0.017, 0.017, 0.01);
  }
  b.ball('#fff3b0', x, y, z + 0.006, 0.012);
}

/** Tà áo, gắn bản lề ở eo để bật theo bước chân. side: 1 là tà trước, -1 là tà sau. */
export function flap(look: Look, side: 1 | -1): T.Mesh {
  const b = new Builder(), front = side === 1, turn = front ? 0 : Math.PI;
  if (look.outfit === 'tu-than') {
    // Phía sau một tà liền; phía trước hai vạt rời, để lộ váy và thắt lưng ở giữa.
    if (front) for (const s of [-1, 1]) wrap(b, look.top, 0.215, 0.37, 0.7, 0.75, 0.85 * s);
    else wrap(b, look.top, 0.215, 0.38, 0.74, 2.9, turn);
  } else if (look.outfit === 'ngu-than') {
    wrap(b, look.top, 0.25, 0.37, 0.6, 2.9, turn);
  } else {
    wrap(b, look.top, 0.215, 0.29, 0.8, 2.3, turn);
    if (front) for (const [x, y] of [[-0.09, -0.38], [0.08, -0.5], [-0.03, -0.6], [0.12, -0.7], [-0.13, -0.71]]) {
      const r = 0.215 - y * 0.094;
      flower(b, look.accent ?? '#ffffff', x, y, Math.sqrt(r * r - x * x) + 0.004);
    }
  }
  const m = b.build();
  m.position.y = 0.96;
  return m;
}

export function skirt(look: Look): T.Mesh {
  const b = new Builder(), thai = look.outfit === 'thai';
  const waist = 0.185, hem = thai ? 0.27 : 0.33;
  b.tube(look.bottom, 0, 0.55, 0, waist, hem, 0.88, 12);
  if (thai) b.tube(look.accent ?? '#c92a2a', 0, 0.135, 0, hem + 0.003, hem + 0.008, 0.05, 12);
  return b.build();
}

export function headwear(b: Builder, look: Look) {
  const hex = look.hatColor;
  if (look.hat === 'non') {
    b.add(new T.ConeGeometry(0.52, 0.4, 12), hex ?? '#f1dc9f', { y: 1.86 });
    if (look.outfit) for (const s of [-1, 1]) b.box(look.accent ?? '#ffffff', 0.215 * s, 1.55, 0.06, 0.02, 0.36, 0.035, { rz: -0.32 * s });
  }
  if (look.hat === 'khan') b.add(new T.TorusGeometry(0.25, 0.06, 5, 12), hex ?? '#1b1b2f', { y: look.outfit ? 1.79 : 1.74, rx: Math.PI / 2, sz: look.outfit ? 1.6 : 2 });
  if (look.hat === 'man') for (let k = 0; k < 3; k++) b.add(new T.TorusGeometry(0.25 + k * 0.045, 0.045, 6, 18), hex ?? '#d9a520', { y: 1.74 + k * 0.035, z: -0.03 - k * 0.012, rx: Math.PI / 2 - 0.25 });
  if (look.hat === 'mo-qua') {
    // Khăn mỏ quạ: ôm kín tóc, gấp nhọn trước trán, đuôi khăn buộc sau gáy.
    const c = hex ?? '#17131a';
    b.ball(c, 0, 1.66, -0.06, 0.28, 0.265, 0.255);
    for (const s of [-1, 1]) b.ball(c, 0.2 * s, 1.56, 0.03, 0.07, 0.22, 0.15).gem(c, { x: 0.09 * s, y: 1.79, z: 0.15, sx: 0.15, sy: 0.06, sz: 0.08, rz: -0.6 * s });
    b.gem(c, { y: 1.86, z: 0.16, sx: 0.07, sy: 0.09, sz: 0.09 });
    b.gem(c, { y: 1.42, z: -0.27, sx: 0.12, sy: 0.16, sz: 0.05, rx: 0.2 });
  }
  if (look.hat === 'pieu') {
    // Khăn piêu: vải chàm gấp trên đầu, hai đầu khăn thêu buông xuống.
    const c = hex ?? '#1f2540', trims = ['#d6336c', '#f2b632', '#2f9e44', '#e8442e'];
    b.ball(c, 0, 1.72, -0.05, 0.275, 0.23, 0.265);
    trims.forEach((t, k) => b.box(t, -0.135 + k * 0.09, 1.86, 0.185, 0.09, 0.08, 0.04, { rx: -0.45 }));
    for (const s of [-1, 1]) {
      b.box(c, 0.262 * s, 1.63, -0.06, 0.04, 0.36, 0.26, { rz: 0.06 * s });
      trims.forEach((t, k) => b.box(t, (0.264 + k * 0.003) * s, 1.6 - k * 0.04, -0.06, 0.05, 0.03, 0.265, { rz: 0.06 * s }));
      for (let k = 0; k < 3; k++) b.ball(trims[k], 0.275 * s, 1.44, -0.15 + k * 0.09, 0.025);
    }
  }
}

/** Khăn rằn sọc ca-rô đen trắng quàng cổ, hai đầu buông trước ngực. */
export function scarf(b: Builder) {
  const dark = '#22252b', light = '#f4f1ea';
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    b.box(k % 2 ? dark : light, Math.sin(a) * 0.15, 1.385 - Math.cos(a) * 0.02, Math.cos(a) * 0.15, 0.065, 0.09, 0.05, { ry: a });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++)
    b.box((i + j) % 2 ? dark : light, s * 0.1 + (j - 0.5) * 0.055, 1.33 - i * 0.055, 0.205 + i * 0.007, 0.055, 0.055, 0.03);
}

/** Nón quai thao: vành phẳng rộng, quai tua vàng; cầm ở tay nên gốc toạ độ là vai. */
export function quaiThao(): T.Mesh {
  const b = new Builder(), rim = new T.CylinderGeometry(0.4, 0.4, 0.06, 20);
  b.add(rim, '#e3c98a', { x: 0.1, y: -0.66, rz: Math.PI / 2 });
  b.add(new T.CylinderGeometry(0.33, 0.33, 0.065, 20), '#f1dfae', { x: 0.1, y: -0.66, rz: Math.PI / 2 });
  b.add(new T.CylinderGeometry(0.12, 0.12, 0.09, 12), '#b98a45', { x: 0.1, y: -0.66, rz: Math.PI / 2 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box('#f2b632', 0.15, -0.86 - (k % 2) * 0.03, s * 0.24 + (k - 1) * 0.03, 0.02, 0.3, 0.02);
  return b.build();
}
