/** Bảng vẽ hai chiều nổi trên màn hình cho các trò chơi trên bàn: tự co theo cửa sổ, gom chuột về toạ độ của bảng. */
export class Khung {
  readonly el = document.createElement('canvas');
  readonly g = this.el.getContext('2d')!;
  /** Chuột đang ở đâu trên bảng; ngoài bảng thì là số âm. */
  mx = -1;
  my = -1;
  private taps: [number, number][] = [];
  constructor(readonly W: number, readonly H: number, label: string) {
    const c = this.el; c.className = 'khung'; c.hidden = true; c.setAttribute('aria-label', label); c.style.aspectRatio = `${W} / ${H}`; c.style.setProperty('--w', `${W}px`); c.style.setProperty('--r', String(W / H));
    const at = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    c.addEventListener('pointermove', (e) => { [this.mx, this.my] = at(e); });
    c.addEventListener('pointerleave', () => { this.mx = this.my = -1; });
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); [this.mx, this.my] = at(e); this.taps.push([this.mx, this.my]); });
    document.body.append(c);
  }
  show(on: boolean) { this.el.hidden = !on; this.taps = []; if (on) { const d = Math.min(2, devicePixelRatio || 1); this.el.width = this.W * d; this.el.height = this.H * d; this.g.setTransform(d, 0, 0, d, 0, 0); } }
  /** Lần bấm tiếp theo chưa xử lý. */
  tap() { return this.taps.shift(); }
  over(x: number, y: number, w: number, h: number) { return this.mx >= x && this.mx < x + w && this.my >= y && this.my < y + h; }
  text(t: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', weight = 700) { const g = this.g; g.font = `${weight} ${size}px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); }
  box(x: number, y: number, w: number, h: number, r: number, fill: string, line?: string, lw = 2) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
}
