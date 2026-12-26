import * as T from 'three';
import { soLop, vanChung } from './ChatLieu';
import type { MapData } from '../data/map-thu-nghiem';
import { groundHeight } from '../shared/terrain';

/** Hoạ tiết mặt đất vẽ bằng canvas lúc mở game, theo đúng đường, ao, ruộng trong dữ liệu map. */
const canvas = (w: number, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const texture = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Cỏ, cát, bùn, đường đất trên toàn đảo. */
export function groundTexture(map: MapData, size: number): T.Texture {
  const N = 512, F = 2048, x0 = map.center.x - size / 2, z0 = map.center.z - size / 2;
  const [low, lg] = canvas(N), img = lg.createImageData(N, N);
  const lush = rgb('#566f35'), light = rgb('#7a9048'), dry = rgb('#9c945a'), sand = rgb('#f0dca6'), wet = rgb('#c9ae78'), mud = rgb('#857447');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + ((i + 0.5) / N) * size, z = z0 + ((j + 0.5) / N) * size, y = groundHeight(map, x, z);
    const a = noise(x * 0.11, z * 0.11), b = noise(x * 0.45 + 9, z * 0.45), d = noise(x * 1.7, z * 1.7);
    const pond = Math.hypot(x - map.pond.x, z - map.pond.z) < map.pond.r + 3, k = Math.min(1, a * 0.9 + d * 0.35), dryness = Math.max(0, b - 0.62) * 1.6;
    const shore = Math.min(1, Math.max(0, (0.5 + (b - 0.5) * 0.24 - y) / 0.2)), deep = Math.min(1, Math.max(0, (-0.35 - y) / 0.5));
    for (let c = 0; c < 3; c++) {
      let v = lush[c] + (light[c] - lush[c]) * k;
      v += (dry[c] - v) * dryness;
      const edge = pond ? mud[c] : sand[c] + (wet[c] - sand[c]) * deep;
      img.data[(j * N + i) * 4 + c] = v + (edge - v) * shore;
    }
    img.data[(j * N + i) * 4 + 3] = 255;
  }
  lg.putImageData(img, 0, 0);
  const [full, g] = canvas(F), px = F / size;
  g.imageSmoothingQuality = 'high';
  g.drawImage(low, 0, 0, F, F);
  g.setTransform(px, 0, 0, px, -x0 * px, -z0 * px);
  g.lineCap = g.lineJoin = 'round';
  // Đường đất: mép mòn loang vào cỏ, giữa nhạt màu, hai vệt bánh xe.
  const path = (points: [number, number][]) => { g.beginPath(); points.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
  const dirt = map.roads.filter((r) => !r.paved);
  g.filter = `blur(${px * 0.13}px)`;
  for (const [extra, color] of [[1.1, 'rgba(176,160,92,.28)'], [0.6, 'rgba(190,158,102,.45)'], [0.1, '#cdaa74'], [-0.7, '#dcc08c']] as const) for (const r of dirt) { g.lineWidth = r.width + extra; g.strokeStyle = color; path(r.points); }
  g.filter = 'none';
  for (const r of dirt) for (let i = 1; i < r.points.length; i++) {
    const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let d = 0; d < l; d += 0.16) {
      const s = (hash(d, ax + i) - 0.5) * (r.width + 0.9), x = ax + ((bx - ax) * d) / l + nx * s, z = az + ((bz - az) * d) / l + nz * s, e = Math.abs(s) > r.width / 2 - 0.15;
      g.fillStyle = e ? (hash(z, d) > 0.5 ? '#8fb84d' : '#c2a56f') : hash(z, d) > 0.6 ? '#b8935c' : '#ead3a4';
      g.beginPath();
      g.ellipse(x, z, 0.05 + hash(x, z) * 0.11, 0.04 + hash(z, x) * 0.07, d, 0, 7);
      g.fill();
    }
  }
  // Nền đất quanh nhà, sân đất trước cửa.
  for (const h of [...map.houses, ...map.places, { ...map.dinh, wall: '' }]) { const w = h.x === map.dinh.x && h.z === map.dinh.z ? 9.6 : 5.4, q = g.createRadialGradient(h.x, h.z, w * 0.55, h.x, h.z, w * 1.12); q.addColorStop(0, 'rgba(199,170,118,.95)'); q.addColorStop(1, 'rgba(199,170,118,0)'); g.fillStyle = q; g.fillRect(h.x - w * 1.2, h.z - w * 1.2, w * 2.4, w * 2.4); }
  // Sân bóng cắt cỏ sọc, ruộng nước.
  const p = map.pitch;
  for (let k = 0, n = 8, d = (p.z1 - p.z0) / 8; k < n; k++) { g.fillStyle = k % 2 ? '#7f9a4c' : '#718b43'; g.fillRect(p.x0 - 0.5, p.z0 + k * d, p.x1 - p.x0 + 1, d + 0.02); }
  const f = map.field;
  g.fillStyle = '#7d6a40';
  g.fillRect(f.x0, f.z0, f.x1 - f.x0, f.z1 - f.z0);
  // Nét cỏ li ti phủ khắp nơi còn xanh.
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 26000; i++) {
    const x = hash(i, 1) * F, y = hash(i, 2) * F, wx = x0 + x / px, wz = z0 + y / px;
    if (groundHeight(map, wx, wz) < 0.52) continue;
    g.strokeStyle = i % 3 ? 'rgba(214,236,128,.20)' : 'rgba(52,110,40,.20)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (hash(i, 3) - 0.5) * 5, y - 3 - hash(i, 4) * 5);
    g.stroke();
  }
  return texture(full);
}

/** Hạt đất và nét cỏ nhỏ phủ lên nền ở gần, để đứng sát mặt đất không bị nhoè. Kênh đỏ cho cỏ, kênh lục cho đất. */
export function detailTexture() {
  const [c, g] = canvas(512);
  g.fillStyle = 'rgb(128,128,128)';
  g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'source-over';
  const wrap = (x: number, y: number, draw: (x: number, y: number) => void) => { for (const dx of [0, x > 440 ? -512 : 512]) for (const dy of [0, y > 440 ? -512 : 512]) draw(x + dx, y + dy); };
  for (let i = 0; i < 2600; i++) wrap(hash(i, 11) * 512, hash(i, 12) * 512, (x, y) => {
    const v = 92 + hash(i, 13) * 88, l = 14 + hash(i, 14) * 22;
    g.strokeStyle = `rgba(${v},128,128,.75)`;
    g.lineWidth = 2 + hash(i, 15) * 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (hash(i, 16) - 0.5) * 8, y - l * 0.6, x + (hash(i, 17) - 0.5) * 24, y - l);
    g.stroke();
  });
  const img = g.getImageData(0, 0, 512, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) img.data[(j * 512 + i) * 4 + 1] = 118 + (hash(i >> 1, j >> 1) - 0.5) * 34 + (hash(i >> 4, j >> 4) > 0.86 ? 26 * hash(i >> 4, 3) : 0);
  g.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function groundMaterial(map: MapData, size: number) {
  const m = new T.MeshLambertMaterial({ map: groundTexture(map, size) }), detail = { value: detailTexture() };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vanChung, { uDetail: detail });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; uniform mediump sampler2DArray uVan;').replace('#include <map_fragment>', `#include <map_fragment>
      vec2 grain = texture2D(uDetail, vMapUv * ${(size / 2.6).toFixed(1)}).rg;
      vec2 dat = vMapUv * ${size.toFixed(1)};
      vec3 vanCo = mix(texture(uVan, vec3(dat / 3.7, ${soLop('co') - 1}.0)).rgb, texture(uVan, vec3(vec2(dat.x * 0.8 - dat.y * 0.6, dat.x * 0.6 + dat.y * 0.8) / 11.3, ${soLop('co') - 1}.0)).rgb, 0.4), vanDat = texture(uVan, vec3(dat / 3.0, ${soLop('dat') - 1}.0)).rgb;
      float green = smoothstep(-0.02, 0.05, diffuseColor.g - diffuseColor.r), near = 1.0 - smoothstep(14.0, 46.0, length(vViewPosition));
      diffuseColor.rgb *= 1.0 + (mix(grain.g, grain.r, green) - 0.47) * mix(0.5, 0.7, green) * near;
      diffuseColor.rgb *= mix(vec3(1.0), mix(vanDat, vanCo, green) * 2.0, 0.85);`);
  };
  return m;
}

/** Đá lát phố làng, lặp được. Một ô ảnh ứng với 3 m. */
export function pavingTexture(): T.Texture {
  const [c, g] = canvas(512);
  g.fillStyle = '#8f8674';
  g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
    const w = 128, h = 64, x = k * w + (r % 2) * 64, y = r * h, n = hash(((k + (r % 2 ? 0.5 : 0)) % 4 + 4) % 4 * 3.3, r), v = 176 + n * 34;
    for (const dx of x < 0 ? [x, x + 512] : [x]) {
      g.fillStyle = `rgb(${v},${v - 9 - n * 6},${v - 26})`;
      g.beginPath();
      g.roundRect(dx + 3, y + 3, w - 6, h - 6, 9);
      g.fill();
      g.strokeStyle = 'rgba(255,250,232,.4)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(dx + 12, y + 6);
      g.lineTo(dx + w - 12, y + 6);
      g.stroke();
    }
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(70,60,45,.10)' : 'rgba(255,255,240,.12)'; g.fillRect(hash(i, 5) * 512, hash(i, 6) * 512, 3, 3); }
  const t = texture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

/** Sân đình lát gạch theo mặt trống đồng: mặt trời 14 cánh, các vành hoa văn, đàn chim Lạc bay ngược chiều kim đồng hồ. */
export function plazaTexture(): T.Texture {
  const S = 1536, [c, g] = canvas(S), R = S / 2;
  g.translate(R, R);
  const disc = (r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * R, 0, 7); g.fill(); };
  const line = (r: number, w: number, color: string) => { g.strokeStyle = color; g.lineWidth = w * R; g.beginPath(); g.arc(0, 0, r * R, 0, 7); g.stroke(); };
  const TAU = Math.PI * 2, dark = '#a5663f', pale = '#ecd3a4', brick = '#cb8a5c';
  disc(1, '#b9774c');
  // Gạch vòng quanh.
  for (let ring = 0; ring < 15; ring++) {
    const r0 = 0.3 + ring * 0.047, n = Math.round(r0 * 74);
    for (let k = 0; k < n; k++) {
      const a = ((k + (ring % 2) / 2) / n) * TAU, b = a + TAU / n, v = hash(ring * 7, k);
      g.fillStyle = `rgb(${200 + v * 26},${142 + v * 24},${100 + v * 20})`;
      g.beginPath();
      g.arc(0, 0, (r0 + 0.043) * R, a + 0.004 / r0, b - 0.004 / r0);
      g.arc(0, 0, (r0 + 0.003) * R, b - 0.004 / r0, a + 0.004 / r0, true);
      g.fill();
    }
  }
  const band = (r0: number, r1: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(0, 0, r1 * R, 0, TAU); g.arc(0, 0, r0 * R, TAU, 0, true); g.fill(); line(r0, 0.006, dark); line(r1, 0.006, dark); };
  disc(0.3, pale);
  line(0.3, 0.012, dark);
  g.fillStyle = '#b5532f';
  g.beginPath();
  for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU, r = (k % 2 ? 0.085 : 0.27) * R; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
  g.fill();
  disc(0.075, '#e0a040');
  for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * TAU; g.strokeStyle = dark; g.lineWidth = 0.006 * R; for (const d of [0.15, 0.19, 0.23]) { g.beginPath(); g.moveTo(Math.sin(a - 0.09) * d * R, -Math.cos(a - 0.09) * d * R); g.lineTo(Math.sin(a) * (d + 0.03) * R, -Math.cos(a) * (d + 0.03) * R); g.lineTo(Math.sin(a + 0.09) * d * R, -Math.cos(a + 0.09) * d * R); g.stroke(); } }
  band(0.36, 0.41, pale);
  for (let k = 0; k < 44; k++) { const a = (k / 44) * TAU; g.fillStyle = dark; g.beginPath(); g.arc(Math.sin(a) * 0.385 * R, -Math.cos(a) * 0.385 * R, 0.012 * R, 0, 7); g.fill(); }
  // Chim Lạc.
  band(0.55, 0.72, pale);
  for (let k = 0; k < 12; k++) {
    g.save();
    g.rotate((k / 12) * TAU);
    g.translate(0, -0.635 * R);
    g.scale(-R * 0.115, R * 0.115);
    g.fillStyle = '#a8502f';
    g.beginPath();
    // Mỏ dài, mào vểnh, một cánh xoè lên, đuôi rẽ quạt, chân duỗi sau, như chim trên trống Ngọc Lũ.
    g.moveTo(1.35, -0.06); g.quadraticCurveTo(0.95, -0.24, 0.78, -0.26); g.lineTo(0.28, -0.5); g.quadraticCurveTo(0.5, -0.24, 0.52, -0.12);
    g.quadraticCurveTo(0.35, -0.02, 0.2, -0.06); g.quadraticCurveTo(-0.02, -0.5, -0.5, -0.62); g.quadraticCurveTo(-0.32, -0.28, -0.25, 0);
    g.lineTo(-1.1, -0.1); g.lineTo(-0.95, 0.04); g.lineTo(-1.15, 0.1); g.lineTo(-0.95, 0.18); g.lineTo(-1.1, 0.3); g.lineTo(-0.3, 0.24);
    g.quadraticCurveTo(0.1, 0.36, 0.42, 0.14); g.quadraticCurveTo(0.62, 0, 0.82, -0.08); g.closePath();
    g.fill();
    g.strokeStyle = '#a8502f';
    g.lineWidth = 0.05;
    g.beginPath(); g.moveTo(-0.1, 0.26); g.lineTo(-0.5, 0.44); g.lineTo(-0.95, 0.44); g.stroke();
    g.strokeStyle = pale;
    g.lineWidth = 0.028;
    g.beginPath();
    for (let i = 0; i < 4; i++) { g.moveTo(-0.38 + i * 0.12, -0.46 + i * 0.09); g.lineTo(-0.2 + i * 0.1, -0.06); }
    g.moveTo(-0.95, 0.1); g.lineTo(-0.3, 0.12); g.moveTo(-0.1, 0.12); g.quadraticCurveTo(0.12, 0.2, 0.32, 0.06);
    g.stroke();
    g.fillStyle = pale;
    g.beginPath(); g.arc(0.72, -0.17, 0.045, 0, 7); g.fill();
    g.restore();
  }
  band(0.88, 0.94, pale);
  g.fillStyle = dark;
  for (let k = 0; k < 90; k++) { const a = (k / 90) * TAU, w = TAU / 200; g.beginPath(); g.moveTo(Math.sin(a - w) * 0.885 * R, -Math.cos(a - w) * 0.885 * R); g.lineTo(Math.sin(a) * 0.935 * R, -Math.cos(a) * 0.935 * R); g.lineTo(Math.sin(a + w) * 0.885 * R, -Math.cos(a + w) * 0.885 * R); g.fill(); }
  line(0.985, 0.03, brick);
  return texture(c);
}

/** Nước: nông thì xanh ngọc, sâu thì xanh thẫm, sóng lăn tăn và bọt trắng dạt vào bờ. */
export function waterMaterial(shallow: string, deep: string, foam: number) {
  return new T.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uLight: { value: new T.Color('#ffffff') }, uSky: { value: new T.Color('#cfeaf5') }, uShallow: { value: new T.Color(shallow) }, uDeep: { value: new T.Color(deep) }, uFoam: { value: foam } }]),
    vertexShader: `attribute float depth; varying float vDepth; varying vec3 vAt; uniform float uTime;
      #include <fog_pars_vertex>
      void main() { vDepth = depth; vec4 w = modelMatrix * vec4(position, 1.0);
        w.y += (sin(w.x * 0.16 + uTime) + cos(w.z * 0.19 + uTime * 0.8)) * 0.05 * smoothstep(0.2, 2.0, depth);
        vAt = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uFoam; uniform vec3 uLight, uSky, uShallow, uDeep; varying float vDepth; varying vec3 vAt;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = vAt.xz; float t = uTime;
        float a = n(p * 0.9 + vec2(t * 0.35, t * 0.2)) + 0.5 * n(p * 2.1 - vec2(t * 0.45, t * 0.3)), b = n(p * 0.9 + vec2(t * 0.35 + 0.35, t * 0.2)) + 0.5 * n(p * 2.1 - vec2(t * 0.45 - 0.35, t * 0.3));
        vec3 view = normalize(cameraPosition - vAt), nor = normalize(vec3((a - b) * 0.55, 1.0, (a - 0.75) * 0.32));
        float k = smoothstep(0.0, 2.6, vDepth), fres = pow(1.0 - max(dot(view, nor), 0.0), 4.0);
        vec3 c = mix(uShallow, uDeep, k) * (0.86 + 0.24 * a);
        c = mix(c, uSky, fres * 0.6);
        c += pow(max(dot(reflect(-view, nor), normalize(vec3(0.45, 0.7, 0.4))), 0.0), 90.0) * 0.9;
        float lap = vDepth + 0.16 * n(p * 1.6 + t * 0.2), ring = smoothstep(0.10, 0.0, abs(lap - 0.30 - 0.14 * sin(t * 0.9))) * 0.6 + smoothstep(0.22, 0.10, lap);
        float crest = smoothstep(1.28, 1.36, a) * 0.35 * smoothstep(0.8, 2.5, vDepth);
        float f = clamp(ring * smoothstep(0.35, 0.6, n(p * 3.2 - t * 0.3) + 0.25) * uFoam + crest * uFoam, 0.0, 1.0);
        c = mix(c, vec3(1.0), f);
        gl_FragColor = vec4(c * uLight, clamp(mix(0.55, 0.93, k) + f, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
