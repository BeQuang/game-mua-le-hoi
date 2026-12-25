// Đo tốc độ khung hình trên máy đang dùng: node do-hieu-nang.mjs [mức 0-2] [rộng] [cao]
// Mở Chrome ẩn với hồ sơ tạm, đứng ở từng vùng, vừa chạy vừa xoay góc nhìn một vòng trong 6 giây, in số hình/giây và bộ nhớ. Không đụng tới Chrome đang mở.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const [muc = 2, rong = 1920, cao = 1080] = process.argv.slice(2).map(Number);
const NOI = { 'Làng': [0, 20], 'Sài Gòn': [305, -50], 'Tân Sơn Nhất': [500, -262], 'Hội An': [-250, 30], 'Huế': [812, -630], 'Mỹ Sơn': [-228, -236], 'Lý Sơn': [440, -975], 'Nha Trang': [-835, 60] };
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((f) => f && existsSync(f));
if (!chrome) throw new Error('Không thấy Chrome hay Edge. Đặt biến CHROME là đường dẫn tới chrome.exe.');

/** SOI=Làng node do-hieu-nang.mjs: với mỗi khung trên 33 ms, in các hàm chiếm nhiều thời gian nhất trong khung đó. */
function soi(ten, { nodes, samples, timeDeltas, startTime }, moc, t) {
  const nut = new Map(nodes.map((n) => [n.id, n])), cha = new Map(nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])));
  const goiTen = (n) => `${n.callFrame.functionName || '(vô danh)'} ${n.callFrame.url.split('/').at(-1).split('?')[0]}:${n.callFrame.lineNumber + 1}`;
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 33) {
    const tong = new Map(); let luc = startTime;
    samples.forEach((id, k) => {
      luc += timeDeltas[k]; const ms = (luc - startTime) / 1000 + moc; if (ms < t[i - 1] - 6 || ms > t[i] + 6) return;
      const duong = []; for (let n = id; n && duong.length < 5; n = cha.get(n)) duong.push(goiTen(nut.get(n))); const ten = duong.join(' < '); tong.set(ten, (tong.get(ten) ?? 0) + timeDeltas[k] / 1000);
    });
    console.log(`${ten}: khung ${i}, giây ${((t[i] - t[0]) / 1000).toFixed(2)}, dài ${(t[i] - t[i - 1]).toFixed(0)} ms`);
    for (const [q, v] of [...tong].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`   ${v.toFixed(1)} ms  ${q}`);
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
  await goi('Emulation.setDeviceMetricsOverride', { width: rong, height: cao, deviceScaleFactor: 1, mobile: false });
  await goi('Page.navigate', { url: 'http://localhost:5199/?tho' });
  const dau = Date.now();
  while (!(await chay('!!window.game').catch(() => false))) { if (Date.now() - dau > 240000) throw new Error('Game không mở được sau 4 phút'); await nghi(500); }
  console.log('Mở game:', ((Date.now() - dau) / 1000).toFixed(1), 'giây');
  console.log('Card đồ hoạ:', await chay("(() => { const g = game.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()"));
  await chay(`game.muc(${muc})`); await nghi(6000); // chờ game nạp xong phần chạy nền
  const bang = [];
  for (const [ten, [x, z]] of Object.entries(NOI)) {
    if (process.env.SOI && !process.env.SOI.split(',').includes(ten)) continue;
    let moc = 0; if (process.env.SOI) { await goi('Profiler.enable'); await goi('Profiler.setSamplingInterval', { interval: 500 }); await goi('Profiler.start'); moc = await chay('performance.now()'); }
    bang.push({ noi: ten, ...await chay(`(async () => {
      game.wide.warp(${x}, ${z}); const cho = (ms) => new Promise((r) => setTimeout(r, ms)); await cho(4000);
      const t = [], goc = game.view.yaw; let chay = true; const nhip = (n) => { t.push(n); game.view.yaw = goc + (n - t[0]) / 6000 * Math.PI * 2; if (chay) requestAnimationFrame(nhip); }; const phim = (k) => ['KeyW', 'ShiftLeft'].forEach((code) => window.dispatchEvent(new KeyboardEvent(k, { code, bubbles: true }))); phim('keydown'); requestAnimationFrame(nhip); await cho(6000); chay = false; phim('keyup');
      window.khung = t; const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b), tb = d.reduce((a, b) => a + b, 0) / d.length;
      return { 'hình/giây': Math.round(1000 / tb), 'chậm nhất 1% (ms)': +d[Math.floor(d.length * 0.99)].toFixed(1), 'khung lâu nhất (ms)': +d.at(-1).toFixed(1), 'khung trên 33 ms': d.filter((v) => v > 33).length, 'lần vẽ': game.info.render.calls, 'tam giác': game.info.render.triangles, 'JS (MB)': Math.round(performance.memory.usedJSHeapSize / 1e6) }; })()`) });
    if (process.env.SOI) soi(ten, (await goi('Profiler.stop')).result.profile, moc, await chay('khung'));
    if (process.env.ANH) writeFileSync(join(process.env.ANH, `${bang.length}.png`), Buffer.from((await goi('Page.captureScreenshot')).result.data, 'base64'));
  }
  console.table(bang);
  await goi('Browser.close').catch(() => {});
} finally {
  may.kill(); await web.close(); await nghi(1500);
  try { rmSync(hoSo, { recursive: true, force: true }); } catch { /* Chrome chưa nhả file, hệ điều hành sẽ dọn */ }
}
process.exit(0);
