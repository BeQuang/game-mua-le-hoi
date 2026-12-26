/** Gom phím và chuột về một chỗ; phần còn lại của game chỉ đọc trạng thái ở đây. */
export class Input {
  private held = new Set<string>();
  private pressed = new Set<string>();
  dragX = 0;
  dragY = 0;
  wheel = 0;
  /** Vừa bấm chuột trong khung hình này. */
  clicked = false;
  /** Đang giữ nút chuột. */
  mouse = false;
  /** Đang ngắm: rê chuột là xoay, không cần giữ nút. */
  free = false;

  constructor(canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      // Đang gõ chữ thì để yên cho ô nhập.
      if (e.target instanceof HTMLInputElement) return;
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      if (['Space', 'F3', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('pointerdown', (e) => { this.clicked = this.mouse = true; canvas.setPointerCapture(e.pointerId); canvas.focus(); });
    addEventListener('pointerup', () => { this.mouse = false; });
    canvas.addEventListener('pointermove', (e) => { if (e.buttons || this.free) { this.dragX += e.movementX; this.dragY += e.movementY; } });
    canvas.addEventListener('wheel', (e) => { this.wheel += e.deltaY; }, { passive: true });
  }

  down(...codes: string[]) { return codes.some((c) => this.held.has(c)); }
  /** Đúng một lần cho mỗi lần nhấn. */
  hit(code: string) { return this.pressed.has(code); }
  /** Phím này đã có việc rồi, chỗ khác trong cùng khung hình đừng dùng nữa. */
  nuot(code: string) { this.pressed.delete(code); }
  get moveX() { return +this.down('KeyD', 'ArrowRight') - +this.down('KeyA', 'ArrowLeft'); }
  get moveZ() { return +this.down('KeyS', 'ArrowDown') - +this.down('KeyW', 'ArrowUp'); }
  /** Gọi ở cuối mỗi khung hình. */
  endFrame() { this.pressed.clear(); this.clicked = false; this.dragX = this.dragY = this.wheel = 0; }
}
