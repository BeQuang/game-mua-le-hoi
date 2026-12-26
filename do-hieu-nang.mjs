// Đo tốc độ khung hình trên máy đang dùng: node do-hieu-nang.mjs [mức 0-2] [rộng] [cao]
// KIEU=lai: lái ô tô theo đường nhựa; KIEU=bay: bay trực thăng qua các vùng; KIEU=chung: 15 người bạn giả vào phòng, chạy và lái xe quanh mình; NOI=het: chạy bộ ở mọi vùng thay vì tám vùng chính.
// Mở Chrome ẩn với hồ sơ tạm, đứng ở từng vùng, vừa chạy vừa xoay góc nhìn một vòng trong 6 giây, in số hình/giây và bộ nhớ. Không đụng tới Chrome đang mở.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const [muc = 2, rong = 1920, cao = 1080] = process.argv.slice(2).map(Number);
const NOI = { 'Làng': [0, 20], 'Sài Gòn': [305, -50], 'Tân Sơn Nhất': [500, -262], 'Hội An': [246, 285], 'Huế': [812, -630], 'Mỹ Sơn': [-228, -236], 'Lý Sơn': [440, -975], 'Nha Trang': [-835, 60] };
const NOI_THEM = { 'Sa Pa': [-30, -330], 'Mộc Châu': [215, -300], 'Cần Thơ': [-250, 30], 'Vũng Tàu': [-300, 250], 'Mẫu Sơn': [60, -745], 'Buôn Ma Thuột': [-620, -300], 'Mũi Né': [-595, 420], 'Cảng Hải Phòng': [640, -5], 'Phú Quốc': [625, 500], 'Tuyên Quang': [172, 700], 'Hoà Lạc': [650, 780], 'Cổ Loa': [-480, -700], 'Cúc Phương': [-790, -690], 'Cát Bà': [-345, 810], 'Thủ Thiêm': [930, -20] };
// Lái và bay: đi từ điểm này sang điểm kia với tốc độ đều, để các lần đo giống nhau.
const LAI = { 'Làng → Sài Gòn': [[60, 40], [355, -50]], 'Sài Gòn → Tân Sơn Nhất': [[355, -50], [520, -200]], 'Hội An → Sài Gòn': [[240, 250], [305, -50]], 'Quanh Mỹ Sơn': [[-330, -130], [-150, -300]] };
const BAY = { 'Làng → Huế': [[0, 60], [812, -700]], 'Huế → Mẫu Sơn': [[812, -700], [60, -740]], 'Mẫu Sơn → Mỹ Sơn': [[60, -740], [-245, -265]], 'Mỹ Sơn → Hội An': [[-245, -265], [270, 290]] };
const kieu = process.env.KIEU ?? 'chay', chang = kieu === 'lai' ? LAI : kieu === 'bay' ? BAY : kieu === 'chung' ? { 'Cả phòng vào Làng': NOI['Làng'], 'Làng, 16 người': NOI['Làng'], 'Sài Gòn, 16 người': NOI['Sài Gòn'], 'Hội An, 16 người': NOI['Hội An'] } : process.env.NOI === 'het' ? NOI_THEM : NOI;
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((f) => f && existsSync(f));
if (!chrome) throw new Error('Không thấy Chrome hay Edge. Đặt biến CHROME là đường dẫn tới chrome.exe.');

/** SOI=Làng node do-hieu-nang.mjs: với mỗi khung trên 33 ms, in những việc dài nhất của trình duyệt và tiến trình card đồ hoạ trong khung đó. */
function soi(ten, suKien, t) {
  const moc = suKien.find((e) => e.name === 'moc-do'); if (!moc) return console.log('Không thấy mốc', suKien.length, [...new Set(suKien.filter((e) => /user/.test(e.cat)).map((e) => e.name + e.cat))].slice(0, 5));
  const lech = moc.ts - (moc.args?.data?.startTime ?? moc.args?.startTime) * 1000, tenTT = new Map(suKien.filter((e) => e.name === 'process_name').map((e) => [e.pid, e.args.name])), tenLuong = new Map(suKien.filter((e) => e.name === 'thread_name').map((e) => [`${e.pid}/${e.tid}`, e.args.name]));
  // Mẫu hàm JavaScript lấy trong lúc chạy: từng nút là một hàm, có nút cha.
  const nut = new Map(), mau = []; let luc = 0, luong = '';
  for (const e of suKien) { const d = e.args?.data; if (e.name === 'Profile' && tenLuong.get(`${e.pid}/${e.tid}`) === 'CrRendererMain') { luc = d.startTime; luong = `${e.pid}/${e.id}`; }
    if (e.name === 'ProfileChunk' && `${e.pid}/${e.id}` === luong) { for (const n of d.cpuProfile?.nodes ?? []) nut.set(n.id, n); (d.cpuProfile?.samples ?? []).forEach((id, k) => { luc += d.timeDeltas[k]; mau.push([luc, id, d.timeDeltas[k]]); }); } }
  const ham = (n) => `${n.callFrame.functionName || '(vô danh)'} ${(n.callFrame.url ?? '').split('/').at(-1).split('?')[0]}:${(n.callFrame.lineNumber ?? 0) + 1}`;
  const nhat = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([h, v]) => `${v.toFixed(v < 10 ? 1 : 0)} ${h}`).join(' | ');
  /** Mili giây của từng hàm giữa hai mốc: `gop` tính cả hàm con, `rieng` chỉ phần của chính nó. */
  const tinh = (tu, den, chia = 1) => { const gop = new Map(), rieng = new Map();
    for (const [l, id, d] of mau) if (l > tu && l < den) { const da = new Set(), ms = d / 1000 / chia; for (let n = nut.get(id), dau = true; n; n = nut.get(n.parent), dau = false) { const h = ham(n); if (dau) rieng.set(h, (rieng.get(h) ?? 0) + ms); if (!da.has(h)) { da.add(h); gop.set(h, (gop.get(h) ?? 0) + ms); } } }
    return `   gộp cả hàm con: ${nhat(gop, 22)}\n   riêng từng hàm: ${nhat(rieng, 14)}`; };
  console.log(`${ten}: trung bình mỗi khung, tính bằng mili giây\n${tinh(t[0] * 1000 + lech, t.at(-1) * 1000 + lech, t.length - 1)}`);
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 33) {
    const tu = t[i - 1] * 1000 + lech - 8000, den = t[i] * 1000 + lech + 8000;
    console.log(`${ten}: khung ${i}, giây ${((t[i] - t[0]) / 1000).toFixed(2)}, dài ${(t[i] - t[i - 1]).toFixed(0)} ms`);
    console.log(tinh(tu + 8000, den));
    for (const e of suKien.filter((e) => e.ph === 'X' && e.dur > 3000 && e.ts < den && e.ts + e.dur > tu).sort((a, b) => b.dur - a.dur).slice(0, 12))
      console.log(`   ${((e.ts - lech) / 1000 - t[i - 1]).toFixed(0).padStart(5)} +${(e.dur / 1000).toFixed(1).padStart(6)} ms  ${tenTT.get(e.pid)}/${tenLuong.get(`${e.pid}/${e.tid}`)}  ${e.name}  ${JSON.stringify(e.args ?? {}).slice(0, 110)}`);
  }
}

const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
const web = await createServer({ server: { port: 5199, strictPort: true, open: false }, logLevel: 'error' }); await web.listen();
const hoSo = mkdtempSync(join(tmpdir(), 'do-game-'));
const may = spawn(chrome, ['--headless=new', `--user-data-dir=${hoSo}`, '--remote-debugging-port=0', `--window-size=${rong},${cao}`, '--no-first-run', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--force_high_performance_gpu', '--mute-audio', ...(process.env.THEM?.split(' ') ?? []), 'about:blank'], { stdio: 'ignore' });
try {
  const f = join(hoSo, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(f); i++) await nghi(200);
  await nghi(300);
  const cong = readFileSync(f, 'utf8').split('\n')[0], trang = (await (await fetch(`http://127.0.0.1:${cong}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(trang.webSocketDebuggerUrl), cho = new Map(); let so = 0;
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); cho.get(m.id)?.(m); cho.delete(m.id); };
  const goi = (method, params = {}) => new Promise((r) => { cho.set(++so, r); ws.send(JSON.stringify({ id: so, method, params })); });
  const chay = async (expression) => { const { result } = await goi('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description); return result.result.value; };
  // Ghi vết của mọi tiến trình phải xin ở cấp trình duyệt, không phải cấp trang.
  const ghi = { ws: null, sk: [], xong: () => {},
    async bat() { const [c, duong] = readFileSync(f, 'utf8').split('\n'); this.sk = []; this.ws = new WebSocket(`ws://127.0.0.1:${c}${duong}`); await new Promise((r) => { this.ws.onopen = r; });
      this.ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Tracing.dataCollected') for (const x of m.params.value) if (x.dur > 3000 || x.ph !== 'X') this.sk.push(x); if (m.method === 'Tracing.tracingComplete') this.xong(); };
      this.ws.send(JSON.stringify({ id: 1, method: 'Tracing.start', params: { transferMode: 'ReportEvents', bufferUsageReportingInterval: 0, traceConfig: { recordMode: 'recordAsMuchAsPossible', traceBufferSizeInKb: 1500000, includedCategories: ['blink.user_timing', 'v8', 'devtools.timeline', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.cpu_profiler', 'gpu', 'gpu.angle', 'toplevel'] } } })); await nghi(500); },
    async tat() { const p = new Promise((r) => { this.xong = r; }); this.ws.send(JSON.stringify({ id: 2, method: 'Tracing.end' })); await p; this.ws.close(); return this.sk; } };
  await goi('Emulation.setDeviceMetricsOverride', { width: rong, height: cao, deviceScaleFactor: 1, mobile: false });
  await goi('Page.navigate', { url: `http://localhost:5199/?tho${kieu === 'chung' ? '&chung' : ''}` });
  const dau = Date.now();
  while (!(await chay('!!window.game').catch(() => false))) { if (Date.now() - dau > 240000) throw new Error('Game không mở được sau 4 phút'); await nghi(500); }
  console.log('Mở game:', ((Date.now() - dau) / 1000).toFixed(1), 'giây');
  console.log('Card đồ hoạ:', await chay("(() => { const g = game.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()"));
  await chay(`game.muc(${muc})`); await nghi(6000); // chờ game nạp xong phần chạy nền
  const bang = [];
  for (const [ten, diem] of Object.entries(chang)) {
    if (process.env.SOI && !process.env.SOI.split(',').includes(ten)) continue;
    const [x, z] = kieu === 'lai' || kieu === 'bay' ? diem[0] : diem;
    if (process.env.SOI) { await ghi.bat(); await chay("performance.mark('moc-do') && 0"); }
    bang.push({ noi: ten, ...await chay(`(async () => {
      game.wide.warp(${x}, ${z}); const cho = (ms) => new Promise((r) => setTimeout(r, ms)); await cho(4000);
      const t = [], goc = game.view.yaw, kieu = '${kieu}', W = game.wide; let chay = true, xe, duong, dai;
      if (kieu === 'lai' || kieu === 'bay') {
        const [, den] = ${JSON.stringify(diem)}; duong = [[${x}, ${z}], den];
        if (kieu === 'lai') { W.pinTo({ x: den[0], z: den[1] }); await cho(1500); if (W.route) duong = W.route.line.map((p) => Array.isArray(p) ? p : [p.x, p.z]); }
        xe = W.xe.add(kieu === 'lai' ? 'xe-con' : 'truc-thang', ...duong[0], 0); W.enter(xe);
        dai = duong.slice(1).map((p, i) => Math.hypot(p[0] - duong[i][0], p[1] - duong[i][1]));
      }
      const di = (m) => { let i = 0; while (i < dai.length - 1 && m > dai[i]) m -= dai[i++]; const [a, b] = [duong[i], duong[i + 1]], k = Math.min(1, m / (dai[i] || 1)), px = a[0] + (b[0] - a[0]) * k, pz = a[1] + (b[1] - a[1]) * k, B = xe.body;
        Object.assign(B, { x: px, z: pz, heading: dai[i] ? Math.atan2(b[0] - a[0], b[1] - a[1]) : B.heading, v: 26, y: kieu === 'bay' ? 45 + Math.max(0, game.world.height(px, pz)) : game.world.floor(px, pz, B.y + 3) }); };
      if (kieu === 'chung' && !window.banGia) {
        document.getElementById('joinname').value = 'Đo máy'; document.getElementById('joinroom').value = 'do-may'; document.getElementById('joinform').requestSubmit(); await cho(1000);
        const c = new BroadcastChannel('lang-mua-hoi-do-may'); window.banGia = setInterval(() => { const g = performance.now() / 1000, q = game.player.pos;
          for (let i = 0; i < 15; i++) { const a = i * 0.42 + g * (i % 3 ? 0.35 : 0.8), r = i % 3 ? 5 + i * 0.7 : 14 + i * 0.5, px = q.x + Math.sin(a) * r, pz = q.z + Math.cos(a) * r;
            c.postMessage({ id: 'gia' + i, data: { n: 'Bạn ' + (i + 1), j: i, p: [px, game.world.floor(px, pz, q.y + 1), pz, a + Math.PI / 2, 0, 0, 0], a: i % 3 ? '' : 'xe', x: i % 3 ? null : [['xe-con', 'xe-tay-ga', 'xe-jeep'][i % 9 / 3], '#c2242c'], o: ['ba-ba', 'ao-dai', 'thuong'][i % 3], h: '' } }); } }, 90);
      }
      const nhip = (n) => { t.push(n); if (!xe) game.view.yaw = goc + (n - t[0]) / 6000 * Math.PI * 2; else di((n - t[0]) / 1000 * (kieu === 'lai' ? 26 : 40)); if (chay) requestAnimationFrame(nhip); };
      const phim = (k) => ['KeyW', 'ShiftLeft'].forEach((code) => window.dispatchEvent(new KeyboardEvent(k, { code, bubbles: true }))); if (!xe) phim('keydown'); requestAnimationFrame(nhip); await cho(xe ? Math.min(20000, dai.reduce((a, b) => a + b, 0) / (kieu === 'lai' ? 26 : 40) * 1000) : 6000); chay = false; phim('keyup');
      if (xe) { W.leave(); W.xe.remove(xe); W.pin = W.route = null; }
      window.khung = t; const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b), tb = d.reduce((a, b) => a + b, 0) / d.length;
      return { 'hình/giây': Math.round(1000 / tb), 'chậm nhất 1% (ms)': +d[Math.floor(d.length * 0.99)].toFixed(1), 'khung lâu nhất (ms)': +d.at(-1).toFixed(1), 'khung trên 33 ms': d.filter((v) => v > 33).length, 'lần vẽ': game.info.render.calls, 'tam giác': game.info.render.triangles, 'JS (MB)': Math.round(performance.memory.usedJSHeapSize / 1e6) }; })()`) });
    if (process.env.SOI) { soi(ten, await ghi.tat(), await chay('khung')); }
    if (process.env.ANH) writeFileSync(join(process.env.ANH, `${bang.length}.png`), Buffer.from((await goi('Page.captureScreenshot')).result.data, 'base64'));
  }
  console.table(bang);
  await goi('Browser.close').catch(() => {});
} finally {
  may.kill(); await web.close(); await nghi(1500);
  try { rmSync(hoSo, { recursive: true, force: true }); } catch { /* Chrome chưa nhả file, hệ điều hành sẽ dọn */ }
}
process.exit(0);
