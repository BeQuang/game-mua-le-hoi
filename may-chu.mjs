// Máy chủ chơi chung trong mạng nhà: node may-chu.mjs [cổng]. Không cần cài thêm gì.
// Phục vụ thư mục dist/ và chuyển trạng thái của từng người cho người khác trong cùng phòng.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { Readable } from 'node:stream';
import { extname, join, normalize, sep } from 'node:path';

const PORT = Number(process.argv[2]) || 8080, ROOT = join(import.meta.dirname, 'dist'), MAX = 16, LIMIT = 8192;
const KHO_NGUOI = 'https://pub-d199a8e463fb4e8d94cffe11ce76c03b.r2.dev/game-nguoi-that/v1/';
const TYPE = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.bin': 'application/octet-stream', '.png': 'image/png', '.woff2': 'font/woff2' };
if (!existsSync(join(ROOT, 'index.html'))) { console.log('Chưa có bản dựng. Chạy "npm run build" trước đã.'); process.exit(1); }

const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = join(ROOT, path === sep ? 'index.html' : path);
  // Nhân vật thật nằm trên R2, kho chỉ mở cho vài địa chỉ: máy chủ lấy hộ để máy khác trong nhà cũng xem được.
  const nguoi = /^\/nguoi-that\/(n\d\d\.glb)$/.exec(path.replaceAll(sep, '/'));
  if (nguoi) { fetch(KHO_NGUOI + nguoi[1]).then((r) => { if (!r.ok || !r.body) throw new Error(String(r.status)); res.writeHead(200, { 'content-type': 'model/gltf-binary', 'cache-control': 'public, max-age=31536000, immutable' }); Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res); }).catch(() => { if (!res.headersSent) res.writeHead(502); res.end('Chưa lấy được nhân vật'); }); return; }
  if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('Không có'); return; }
  res.setHeader('content-type', TYPE[extname(file)] ?? 'application/octet-stream');
  if (file.endsWith('index.html')) res.end(readFileSync(file, 'utf8').replace('<head>', '<head><script>window.CHOI_CHUNG=true</script>')); else createReadStream(file).pipe(res);
});

/** phòng → (mã người → { socket, data }) */
const rooms = new Map();
function pack(text) {
  const b = Buffer.from(text), n = b.length, head = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null;
  return head && Buffer.concat([head, b]);
}
server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://x'), key = req.headers['sec-websocket-key'], name = (url.searchParams.get('phong') ?? 'lang').slice(0, 24);
  // Chỉ nhận trang do chính máy chủ này phát ra.
  if (url.pathname !== '/choi' || !key || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) { socket.destroy(); return; }
  const room = rooms.get(name) ?? new Map();
  if (room.size >= MAX) { socket.destroy(); return; }
  rooms.set(name, room);
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  socket.setNoDelay(true);
  const id = Math.random().toString(36).slice(2, 10), me = { socket, data: {} }, send = (s, m) => { const p = pack(JSON.stringify(m)); if (p && s.writableLength < 1 << 20) s.write(p); };
  const others = (m) => { for (const [k, q] of room) if (k !== id) send(q.socket, m); };
  send(socket, { me: id });
  for (const [k, q] of room) send(socket, { id: k, data: q.data });
  room.set(id, me);
  console.log(`+ một người vào phòng "${name}" (${room.size})`);
  let buf = Buffer.alloc(0), done = false;
  const bye = () => { if (done) return; done = true; room.delete(id); others({ bye: id }); if (!room.size) rooms.delete(name); socket.destroy(); console.log(`- một người rời phòng "${name}" (${room.size})`); };
  socket.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 2) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2;
      if (!(buf[1] & 128) || n === 127) return bye();
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; }
      if (n > LIMIT) return bye();
      if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
      buf = buf.subarray(at + 4 + n);
      if (op === 8) return bye();
      if (op !== 1) continue;
      let p; try { p = JSON.parse(body.toString()); } catch { return bye(); }
      if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
      const next = { ...me.data, ...p };
      if (JSON.stringify(next).length > LIMIT) continue;
      me.data = next; others({ id, data: p });
    }
  });
  socket.on('error', bye); socket.on('close', bye); socket.on('end', bye);
});
server.listen(PORT, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log(`\nRong Ruổi đã mở cửa. Máy này vào: http://localhost:${PORT}`);
  for (const ip of ips) console.log(`Bạn bè cùng mạng nhà vào: http://${ip}:${PORT}`);
  console.log('\nVào game, bấm T mở điện thoại, chọn "Chơi chung" rồi đặt cùng một tên phòng. Tắt cửa sổ này là đóng phòng.\n');
});
