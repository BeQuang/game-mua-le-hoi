import type { MapData, Spot } from './data/map-thu-nghiem';
import { CELL, FLATS, HALF, POIS, REGIONS, RUNWAY, RUNWAY2, regionAt, type PlaceIcon } from './data/the-gioi';
import { duongSat } from './shared/duong-sat';
import { field, inVillage, N, noise } from './shared/dia-hinh';
import { HOUSE_SIZE, ROOM } from './shared/layout';
import { layout, paddy } from './shared/xay-dung';
import type { Line } from './shared/chi-duong';
import { TAM } from './shared/truy-na';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
export interface Mark { x: number; z: number; kind: 'viec' | 'dich' | 'xe' | 'dua' | 'sao' | 'chim' | 'cong-an' | 'doc' | 'nha' | 'ban' | 'ban-be' | 'chuyen' | 'vit' | 'sua'; color?: string; name?: string; /** Hướng nhìn, để vẽ tầm mắt công an. */ ry?: number }
export interface MapView { x: number; z: number; heading: number; yaw: number; speed: number; route: Line | null; pin: Spot | null; marks: Mark[]; time: number; /** Vòng công an đang tìm. */ vung?: { x: number; z: number; r: number; thay: boolean } | null }

const ICON: Record<PlaceIcon, [string, string]> = {
  dinh: ['#b5352a', 'M-5 5H5V0L0 -6L-5 0Z'], buyt: ['#2f7fd6', 'M-5 -5H5V4H-5Z'], gara: ['#7a5bd0', 'M-6 5V-2L0 -6L6 -2V5H3V0H-3V5Z'], sung: ['#555', ''], 'benh-vien': ['#e8485a', 'M-2 -6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z'], 'cong-an': ['#2f8f4a', 'M0 -6L2 -2L6 -2L3 1L4 6L0 3L-4 6L-3 1L-6 -2L-2 -2Z'],
  xang: ['#d9483b', 'M-4 6V-6H2V6ZM3 -3L6 0V4H4V0H3Z'], 'may-bay': ['#2f9fb8', 'M0 -6L1.5 -1L7 2V3.5L1.5 2L1 5L3 6.5H-3L-1 5L-1.5 2L-7 3.5V2L-1.5 -1Z'], thuyen: ['#2f7f9f', 'M-6 2H6L3.500 6H-3.500ZM-.5 1V-6L5 1Z'], chua: ['#c9702a', 'M-6 -1L0 -6L6 -1H4V6H-4V-1Z'],
  tau: ['#d9402f', 'M-4 -6H4L5 3H-5ZM-3 -4V-1H3V-4ZM-4 4L-6 7H-4L-3 5H3L4 7H6L4 4Z'], thap: ['#a5492f', 'M-3 6L-2 -4L0 -7L2 -4L3 6Z'], bien: ['#e0a52e', 'M-6 0A6 6 0 0 1 6 0H.7V6H-.7V0Z'], nui: ['#4f8f4a', 'M-7 5L-2 -5L1 0L3 -2L7 5Z'], cho: ['#d97a2e', 'M-6 -4H6V-1H-6ZM-5 0H5V5H-5Z'], nha: ['#5b6fb8', 'M-3 6V-6H3V6Z'],
};

/** Bản đồ nhỏ xoay theo hướng nhìn, và bản đồ lớn kéo, phóng, ghim điểm đến. */
export class BanDo {
  private mini = $<HTMLCanvasElement>('minimap');
  private full = $<HTMLCanvasElement>('worldcanvas');
  private base = document.createElement('canvas');
  private home = document.createElement('canvas');
  private readonly S = 1.6;
  open = false;
  private cx = 0;
  private cz = 0;
  private zoom = 0.6;
  private last: MapView | null = null;
  private next = 0;
  onPin = (_: Spot | null) => {};

  constructor(private data: MapData) {
    this.mini.width = this.mini.height = 400;
    this.mini.onclick = () => { this.toggle(); };
    $('closemap').onclick = () => this.toggle(false);
    $('unpin').onclick = () => { this.onPin(null); this.draw(); };
    this.drawWorld();
    this.drawVillage();
    const c = this.full;
    let down: { x: number; y: number; moved: boolean } | null = null;
    c.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) < 5) return; down.moved = true; this.cx -= dx / this.zoom; this.cz -= dy / this.zoom; down.x = e.clientX; down.y = e.clientY; this.draw(); };
    c.onpointerup = (e) => {
      if (!down?.moved) {
        const r = c.getBoundingClientRect(), x = this.cx + (e.clientX - r.left - r.width / 2) / this.zoom, z = this.cz + (e.clientY - r.top - r.height / 2) / this.zoom, near = POIS.filter((p) => Math.hypot(p.x - x, p.z - z) < 16 / this.zoom).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], old = this.last?.pin;
        this.onPin(old && Math.hypot(old.x - x, old.z - z) < 12 / this.zoom ? null : near ? { x: near.x, z: near.z } : { x, z });
        this.draw();
      }
      down = null;
    };
    c.onwheel = (e) => {
      e.preventDefault();
      const r = c.getBoundingClientRect(), mx = (e.clientX - r.left - r.width / 2), my = (e.clientY - r.top - r.height / 2), k = Math.exp(-e.deltaY * 0.0015), z = Math.min(7, Math.max(0.3, this.zoom * k));
      this.cx += mx / this.zoom - mx / z; this.cz += my / this.zoom - my / z; this.zoom = z;
      this.draw();
    };
  }

  toggle(on = !this.open) {
    this.open = on;
    $('worldmap').hidden = !on;
    if (!on) return $('c').focus();
    const r = this.full.getBoundingClientRect();
    this.full.width = r.width * Math.min(2, devicePixelRatio); this.full.height = r.height * Math.min(2, devicePixelRatio);
    this.zoom = Math.min(r.width, r.height) / 1800;
    this.cx = -30; this.cz = -40;
    this.draw();
  }

  /** Nền: đất, nước, ruộng, đường, nhà, vẽ một lần lúc mở game. */
  private drawWorld() {
    const S = this.S, size = HALF * 2 * S, small = document.createElement('canvas'), sg = small.getContext('2d')!, img = sg.createImageData(N, N), { y, onRoad } = field();
    small.width = small.height = N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = j * N + i, h = y[q], x = i * CELL - HALF, z = j * CELL - HALF, lit = i < N - 1 && j < N - 1 ? Math.max(-26, Math.min(26, (h - y[q + 1] + h - y[q + N]) * 7)) : 0;
      let c: number[];
      if (h < -0.55) { const k = Math.min(1, (-0.55 - h) / 4); c = [96 - 62 * k, 190 - 60 * k, 200 - 34 * k]; } else if (h < 0.55) c = [236, 217, 160];
      else {
        const crop = onRoad[q] ? -1 : paddy(x, z), k = Math.min(1, h / 80);
        c = crop >= 0 ? [[128, 152, 84], [142, 192, 84], [190, 196, 92], [224, 188, 84]][crop] : [121 + 60 * k, 176 - 8 * k, 74 + 60 * k];
        const reg = crop < 0 ? regionAt(x, z)?.id : undefined;
        if (reg === 'dinh-tuyet' && h > 11) c = [236, 242, 248]; else if (reg === 'doi-cat') c = [236, 207, 142]; else if (reg === 'cao-nguyen') c = [176, 134, 92]; else if (reg === 'dao-lua' && h > 8) c = [118 + h, 146, 78]; else if (reg === 'cang') c = [196, 192, 182]; else if (reg === 'the-thao') c = [150, 196, 120]; else if (reg === 'khung-long') c = [126, 158, 84]; else if (reg === 'pho-bien') c = x < -873 ? [240, 220, 166] : [172, 196, 128];
        const n = noise(x * 0.04, z * 0.04) * 12 - 6;
        c = c.map((v) => v + lit + n);
      }
      img.data.set([c[0], c[1], c[2], 255], q * 4);
    }
    sg.putImageData(img, 0, 0);
    this.base.width = this.base.height = size;
    const g = this.base.getContext('2d')!, at = (x: number, z: number): [number, number] => [(x + HALF) * S, (z + HALF) * S];
    g.imageSmoothingQuality = 'high';
    g.drawImage(small, -CELL * S / 2, -CELL * S / 2, N * CELL * S, N * CELL * S);
    for (const [f, c] of [[FLATS[0], '#cfc8b6'], [FLATS[2], '#dcc48c']] as const) { g.fillStyle = c; g.beginPath(); g.roundRect(...at(f.x0 + 14, f.z0 + 12), (f.x1 - f.x0 - 26) * S, (f.z1 - f.z0 - 26) * S, 12); g.fill(); }
    g.fillStyle = '#7fb858'; g.fillRect(...at(312, -93), 36 * S, 36 * S);
    g.fillStyle = '#5fb8c8'; g.beginPath(); g.arc(...at(330, -75), 12.5 * S, 0, 7); g.fill();
    g.lineCap = g.lineJoin = 'round';
    for (const pass of [0, 1]) for (const r of field().roads) {
      g.strokeStyle = pass ? (r.kind === 'dat' ? '#e2c08c' : r.kind === 'gach' ? '#f3e3bb' : '#fdfaf0') : '#8a8272';
      g.lineWidth = (r.w * (pass ? 0.92 : 1.32)) * S;
      g.beginPath(); r.line.forEach((s, i) => g[i ? 'lineTo' : 'moveTo'](...at(s.x, s.z))); g.stroke();
    }
    // Đường sắt trên cao: nét đen trắng xen kẽ.
    for (const [color, w, dash] of [['#3a404a', 4.4, []], ['#f6f0e2', 2.4, [7, 7]]] as const) { g.strokeStyle = color; g.lineWidth = w * S; g.setLineDash(dash.map((v) => v * S)); g.lineCap = 'butt'; g.beginPath(); duongSat().line.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p.x, p.z))); g.closePath(); g.stroke(); }
    g.setLineDash([]); g.lineCap = 'round';
    g.fillStyle = '#c3c1b8'; g.fillRect(...at(463, -256), 235 * S, 48 * S);
    g.fillStyle = '#6a6d76'; for (const r of [RUNWAY, RUNWAY2]) g.fillRect(...at(r.x0, r.z - r.w / 2), (r.x1 - r.x0) * S, r.w * S);
    g.fillRect(...at(655, RUNWAY2.z), 10 * S, (RUNWAY.z - RUNWAY2.z) * S);
    for (const i of layout().items) if (i.box) { g.save(); g.translate(...at(i.x, i.z)); g.rotate(-i.ry); g.fillStyle = i.m.startsWith('co-') ? '#c98a3a' : i.box[2] > 25 ? '#6f86a8' : '#a8735a'; g.fillRect((-i.box[0] / 2) * S, (-i.box[1] / 2) * S, i.box[0] * S, i.box[1] * S); g.restore(); } else if (i.m.startsWith('nui')) { g.fillStyle = '#5a7f58'; g.beginPath(); g.arc(...at(i.x, i.z), i.round! * S, 0, 7); g.fill(); }
  }

  /** Đảo làng vẽ kỹ hơn, chồng lên trên. */
  private drawVillage() {
    const m = this.data, px = 1000, R = m.radius + 6, k = px / (R * 2), g = this.home.getContext('2d')!, at = (x: number, z: number): [number, number] => [px / 2 + (x - m.center.x) * k, px / 2 + (z - m.center.z) * k];
    this.home.width = this.home.height = px;
    const disc = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(...at(x, z), r * k, 0, 7); g.fill(); };
    const rect = (x0: number, z0: number, w: number, d: number, c: string) => { g.fillStyle = c; g.fillRect(...at(x0, z0), w * k, d * k); };
    disc(m.center.x, m.center.z, m.radius - 5, '#ecd9a0');
    disc(m.center.x, m.center.z, m.radius - 9, '#79b04a');
    for (const h of m.hills) disc(h.x, h.z, h.w, '#5f963c');
    disc(m.pond.x, m.pond.z, m.pond.r, '#3f9c9a');
    rect(m.field.x0, m.field.z0, m.field.x1 - m.field.x0, m.field.z1 - m.field.z0, '#c9c04a');
    rect(m.pitch.x0, m.pitch.z0, m.pitch.x1 - m.pitch.x0, m.pitch.z1 - m.pitch.z0, '#a8d468');
    for (const d of m.decks) rect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0, '#94703f');
    g.lineCap = g.lineJoin = 'round';
    for (const r of m.roads) { g.strokeStyle = r.paved ? '#f3ead4' : '#d9bd8a'; g.lineWidth = r.width * k; g.beginPath(); r.points.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...at(x, z))); g.stroke(); }
    disc(0, 0, m.plazaRadius, '#d9c5a0');
    const block = (x: number, z: number, w: number, d: number, ry: number, c: string) => { if (Math.abs(Math.sin(ry)) > 0.5) [w, d] = [d, w]; rect(x - w / 2, z - d / 2, w, d, c); };
    for (const h of m.houses) block(h.x, h.z, ...HOUSE_SIZE[h.kind ?? 'ba-gian'], h.ry, '#8a5a44');
    block(m.dinh.x, m.dinh.z, 16, 9.4, 0, '#9a2f22');
    for (const p of m.places) block(p.x, p.z, ROOM.w, ROOM.d, p.ry, p.signColor);
    for (const s of m.market) block(s.x, s.z, 2.8, 2, 0, s.color);
  }

  /** Vẽ nền quanh (x, z), chỉ lấy đúng phần nhìn thấy trong bán kính `r` mét cho nhẹ. */
  private paint(g: CanvasRenderingContext2D, x: number, z: number, r: number) {
    const k = this.base.width / (HALF * 2), x0 = Math.max(-HALF, x - r), z0 = Math.max(-HALF, z - r), x1 = Math.min(HALF, x + r), z1 = Math.min(HALF, z + r);
    if (x1 > x0 && z1 > z0) g.drawImage(this.base, (x0 + HALF) * k, (z0 + HALF) * k, (x1 - x0) * k, (z1 - z0) * k, x0, z0, x1 - x0, z1 - z0);
    const R = this.data.radius + 6, c = this.data.center;
    if (Math.hypot(c.x - x, c.z - z) < R + r * 1.42) g.drawImage(this.home, c.x - R, c.z - R, R * 2, R * 2);
  }
  /** Vòng tìm kiếm và tầm mắt công an, vẽ theo toạ độ thế giới. */
  private truyNa(g: CanvasRenderingContext2D, v: MapView, px: number) {
    const c = v.vung;
    if (c && !c.thay) { const k = 0.2 + Math.sin(v.time * 4) * 0.06; g.fillStyle = `rgba(255,50,40,${k})`; g.strokeStyle = '#ff4a3a'; g.lineWidth = 3 / px; g.beginPath(); g.arc(c.x, c.z, c.r, 0, 7); g.fill(); g.stroke(); }
    if (c) for (const m of v.marks) if (m.kind === 'cong-an' && m.ry !== undefined) { const a = Math.PI / 2 - m.ry; g.fillStyle = 'rgba(90,170,255,.42)'; g.beginPath(); g.moveTo(m.x, m.z); g.arc(m.x, m.z, TAM.truoc, a - TAM.goc, a + TAM.goc); g.fill(); }
  }
  private line(g: CanvasRenderingContext2D, l: Line, w: number) {
    for (const [c, k] of [['#3b1560', 1.7], ['#d75cff', 1]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); l.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x, z)); g.stroke(); }
  }
  private static icons = new Map<string, Path2D>();
  private icon(g: CanvasRenderingContext2D, k: PlaceIcon, x: number, y: number, s: number) {
    const [c, d] = ICON[k];
    let p = BanDo.icons.get(k);
    if (!p) BanDo.icons.set(k, (p = new Path2D(d)));
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.fill(p); g.restore();
  }
  private mark(g: CanvasRenderingContext2D, m: Mark, x: number, y: number, s: number, time: number) {
    const color = { viec: '#ffd23f', dich: '#ff4d3d', xe: '#54c7f2', dua: '#ff9f2e', sao: '#ff5a5a', chim: '#ffe28a', doc: '#e0763a', sua: '#e8662e', nha: '#1f9f6a', ban: '#7c8fa6', chuyen: '#5a3fd0', 'ban-be': m.color ?? '#ff8a3d', vit: m.color ?? '#ffb800', 'cong-an': Math.sin(time * 9) > 0 ? '#ff3b30' : '#2f6fff' }[m.kind];
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.strokeStyle = m.kind === 'viec' ? '#4a0c0e' : '#fff'; g.lineWidth = 2;
    g.beginPath();
    if (m.kind === 'xe' || m.kind === 'chim' || m.kind === 'doc' || m.kind === 'cong-an') g.arc(0, 0, m.kind === 'cong-an' ? 6 : 4.5, 0, 7); else g.arc(0, 0, m.kind === 'dich' ? 8 + Math.sin(time * 5) * 1.5 : 9, 0, 7);
    g.fill(); g.stroke();
    if (m.kind === 'chuyen') { g.fillStyle = '#fff'; g.font = '800 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0.8); }
    if (m.kind === 'viec') { g.fillStyle = '#4a0c0e'; g.fillRect(-1.5, -5.500, 3, 6.500); g.fillRect(-1.5, 2.8, 3, 2.8); }
    if (m.kind === 'vit') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-1, 2, 5, 3.4, 0, 0, 7); g.fill(); g.beginPath(); g.arc(2.6, -2.4, 2.9, 0, 7); g.fill(); g.fillRect(4.5, -3, 3.4, 1.7); }
    if (m.kind === 'ban-be') { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -2, 2.6, 0, 7); g.arc(0, 5, 4.4, Math.PI, 0); g.fill(); }
    if (m.kind === 'nha' || m.kind === 'ban') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-5.5, 0); g.lineTo(0, -5.5); g.lineTo(5.5, 0); g.lineTo(3.8, 0); g.lineTo(3.8, 4.5); g.lineTo(-3.8, 4.5); g.lineTo(-3.8, 0); g.fill(); }
    if (m.kind === 'sua') { g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3.8, 4.2); g.lineTo(1.4, -1.2); g.stroke(); g.lineWidth = 2.2; g.beginPath(); g.arc(3, -3, 2.9, -0.2, 4.9); g.stroke(); }
    if (m.kind === 'dua') { g.fillStyle = '#3a1800'; g.fillRect(-4, -4, 4, 4); g.fillRect(0, 0, 4, 4); }
    g.restore();
  }
  private arrow(g: CanvasRenderingContext2D, x: number, y: number, a: number, s: number) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = '#e8302a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  update(v: MapView) {
    this.last = v;
    // Bản đồ nhỏ vẽ 30 lần mỗi giây, bản đồ lớn 10 lần là đủ mượt.
    if (v.time < this.next) return;
    this.next = v.time + 0.03;
    if (this.open) { this.next = v.time + 0.1; this.draw(); }
    const c = this.mini, g = c.getContext('2d')!, W = c.width, s = (inVillage(v.x, v.z) ? 3.5 : 2.4) / (1 + Math.min(1.1, v.speed * 0.028)), a = v.yaw, cos = Math.cos(a), sin = Math.sin(a), mid = W * 0.5, low = W * 0.6;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2284a4'; g.fillRect(0, 0, W, W);
    // Hướng máy quay nhìn luôn là phía trên.
    const put = () => { g.setTransform(1, 0, 0, 1, mid, low); g.scale(s, s); g.rotate(a); g.translate(-v.x, -v.z); };
    put();
    this.paint(g, v.x, v.z, (W * 0.8) / s);
    this.truyNa(g, v, s);
    if (v.route) this.line(g, v.route, 5 / s * 1.6);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const to = (x: number, z: number, stick: boolean): [number, number] | null => {
      const dx = (x - v.x) * s, dz = (z - v.z) * s, px = dx * cos - dz * sin, py = dx * sin + dz * cos;
      const X = mid + px - W / 2, Y = low + py - W / 2, l = Math.hypot(X, Y), R = W / 2 - 22;
      return l < R ? [X + W / 2, Y + W / 2] : stick ? [W / 2 + (X / l) * R, W / 2 + (Y / l) * R] : null;
    };
    for (const p of POIS) { const q = to(p.x, p.z, false); if (q) this.icon(g, p.icon, q[0], q[1], 1.5); }
    for (const p of duongSat().ga) { const q = to(p.x, p.z, false); if (q) this.icon(g, 'tau', q[0], q[1], 1.5); }
    for (const m of v.marks) { const q = to(m.x, m.z, m.kind === 'dich' || m.kind === 'dua' || m.kind === 'ban-be' || (m.kind === 'sua' && Math.hypot(m.x - v.x, m.z - v.z) > 130) || (m.kind === 'viec' && inVillage(v.x, v.z))); if (q) this.mark(g, m, q[0], q[1], 1.7, v.time); }
    if (v.pin) { const q = to(v.pin.x, v.pin.z, true)!; this.mark(g, { ...v.pin, kind: 'dich' }, q[0], q[1], 1.8, v.time); }
    this.arrow(g, mid, low, a + Math.PI - v.heading, 1.9);
    const n = to(v.x, v.z - 1e4, true)!;
    g.fillStyle = '#5c0f12'; g.beginPath(); g.arc(n[0], n[1], 17, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.font = '800 22px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', n[0], n[1] + 1);
  }

  private draw() {
    const v = this.last, c = this.full, g = c.getContext('2d')!, d = Math.min(2, devicePixelRatio), W = c.width, H = c.height, s = this.zoom * d;
    if (!v) return;
    const to = (x: number, z: number): [number, number] => [(x - this.cx) * s + W / 2, (z - this.cz) * s + H / 2];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2284a4'; g.fillRect(0, 0, W, H);
    g.setTransform(s, 0, 0, s, W / 2 - this.cx * s, H / 2 - this.cz * s);
    this.paint(g, this.cx, this.cz, Math.max(W, H) / 2 / s);
    this.truyNa(g, v, s);
    if (v.route) this.line(g, v.route, 4 / this.zoom);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const u = d * Math.min(1.5, 0.75 + this.zoom * 0.35);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // Tên nào đè lên tên đã ghi thì bỏ, phóng to sẽ thấy.
    const used: number[][] = [], label = (t: string, x: number, y: number, size: number, color = '#fff') => { g.font = `700 ${size * d}px "Be Vietnam Pro", "Segoe UI", sans-serif`; const w = g.measureText(t).width / 2, h = size * 0.6 * d; if (used.some((q) => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] + h)) return; used.push([x, y, w, h]); g.lineWidth = size * 0.28 * d; g.strokeStyle = '#1f1530cc'; g.fillStyle = color; g.strokeText(t, x, y); g.fillText(t, x, y); };
    if (this.zoom < 2.2) for (const r of REGIONS) if (r.r > 1) { const [x, y] = to(r.x, r.z); label(r.name, x, y + (r.id === 'lang' ? 30 * d : r.r * 0.42 * s), 15, '#ffe9b0'); }
    for (const p of POIS) { const [x, y] = to(p.x, p.z); this.icon(g, p.icon, x, y, u); if (this.zoom > 1.1) label(p.name, x, y + 19 * u, 12); }
    for (const p of duongSat().ga) { const [x, y] = to(p.x, p.z); this.icon(g, 'tau', x, y, u * 0.85); if (this.zoom > 1.1) label(p.name, x, y + 17 * u, 12); }
    if (this.zoom > 3) for (const [t, x, z] of [['Ao', 20, 21], ['Ruộng', 36, -5], ['Sân bóng', 38, 22], ['Bến câu', 0, 74], ['Chợ', -40, 41], ['Nhà mình', -36, 11], ['Phở', -25, 33], ['Tạp hoá', -13, 33], ['Net', 12, 33], ['Cà phê', 25, 33], ['Xe', -9.2, 48.5], ['Bánh mì', 5, 50.5]] as const) label(t, ...to(x, z), 12);
    for (const m of v.marks) { const [x, y] = to(m.x, m.z); this.mark(g, m, x, y, u * (this.zoom < 1.5 && m.kind !== 'dich' ? 0.5 : 0.85), v.time); if (m.name && this.zoom > 0.9) label(m.name, x, y - 16 * u, 12, '#ffd23f'); }
    if (v.pin) { const [x, y] = to(v.pin.x, v.pin.z); this.mark(g, { ...v.pin, kind: 'dich' }, x, y, u, v.time); }
    this.arrow(g, ...to(v.x, v.z), Math.PI - v.heading, u * 1.1);
    $('unpin').hidden = !v.pin;
  }
}
