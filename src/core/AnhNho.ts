import * as T from 'three';

const W = 480, H = 270;

/**
 * Chụp khung hình vừa vẽ thành tấm ảnh nhỏ mà không bắt trò chơi đứng chờ.
 * Đọc thẳng từ canvas thì card phải làm xong hết việc mới trả ảnh, đang chạy xe là khựng thấy rõ.
 * Ở đây chép khung hình sang một ảnh trên card, thu nhỏ cũng trên card, rồi đọc về ở luồng phụ.
 */
export class AnhNho {
  private cho: ((s: string) => void)[] = [];
  private chep?: T.FramebufferTexture;
  private nho = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
  private vat = new T.ShaderMaterial({
    uniforms: { t: { value: null }, k: { value: new T.Vector2(1, 1) } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    // Lấy trung bình bốn điểm cho ảnh thu nhỏ đỡ gai; lật dọc vì card đọc từ dưới lên.
    fragmentShader: `uniform sampler2D t;uniform vec2 k;varying vec2 v;void main(){vec2 p=(vec2(v.x,1.-v.y)-.5)*k+.5,d=k*vec2(${(0.25 / W).toFixed(6)},${(0.25 / H).toFixed(6)});gl_FragColor=vec4((texture2D(t,p+d).rgb+texture2D(t,p-d).rgb+texture2D(t,p+vec2(d.x,-d.y)).rgb+texture2D(t,p+vec2(-d.x,d.y)).rgb)*.25,1.);}`,
  });
  private canh = new T.Scene().add(new T.Mesh(new T.PlaneGeometry(2, 2), this.vat));
  private may = new T.OrthographicCamera();

  /** Xin một tấm: ảnh lấy từ khung hình kế tiếp. */
  xin() { return new Promise<string>((r) => this.cho.push(r)); }

  /** Gọi ngay sau khi vẽ xong khung hình. */
  sauKhung(renderer: T.WebGLRenderer) {
    if (!this.cho.length) return;
    const xong = this.cho; this.cho = [];
    const c = renderer.domElement, w = c.width, h = c.height, l = Math.min(w / 16, h / 9);
    if (this.chep?.image.width !== w || this.chep.image.height !== h) { this.chep?.dispose(); this.chep = new T.FramebufferTexture(w, h); this.chep.minFilter = this.chep.magFilter = T.LinearFilter; }
    renderer.copyFramebufferToTexture(this.chep);
    this.vat.uniforms.t.value = this.chep; this.vat.uniforms.k.value.set((l * 16) / w, (l * 9) / h);
    const bong = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.nho); renderer.render(this.canh, this.may);
    // Card chép ảnh vào vùng đệm lúc nào xong thì xong; hỏi thăm liên tục cũng làm trò chơi đứng chờ, nên hẹn một lúc sau mới lấy.
    const gl = renderer.getContext() as WebGL2RenderingContext, dem = gl.createBuffer(), d = new Uint8ClampedArray(W * H * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, dem); gl.bufferData(gl.PIXEL_PACK_BUFFER, d.byteLength, gl.STREAM_READ);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = bong;
    setTimeout(() => {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, dem); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(dem);
      const v = document.createElement('canvas'); v.width = W; v.height = H; v.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(d, W, H), 0, 0);
      v.toBlob((b) => { const s = b ? URL.createObjectURL(b) : ''; for (const f of xong) f(s); }, 'image/jpeg', 0.8);
    }, 500);
  }
}
