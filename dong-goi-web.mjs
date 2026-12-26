// Gom bản dựng trong dist/ thành một file HTML duy nhất: node dong-goi-web.mjs đường-dẫn.html
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const out = process.argv[2] ?? 'dist/lang-mua-hoi.html', files = readdirSync('dist/assets'), read = (end) => readFileSync(`dist/assets/${files.find((f) => f.endsWith(end))}`, 'utf8');
const about = 'Game 3D thế giới mở về Việt Nam: ngôi làng lễ hội giữa vùng đất có phố thị, phố cổ đèn lồng, bản mây, ruộng bậc thang, miền Tây sông nước, bãi biển và vịnh đảo đá. Lái ô tô, xe máy, thuyền, máy bay, trực thăng, diều lượn; làm nhiệm vụ, đua xe, tìm chim Lạc, gói bánh chưng đón giao thừa. Điều khiển bằng bàn phím và chuột trên máy tính.';
let html = readFileSync('dist/index.html', 'utf8').replace(/\s*<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${read('.css')}</style>`);
// Các gói dữ liệu để riêng trong dist/assets cũng nhúng luôn vào mã.
let ma = read('.js');
for (const f of files.filter((f) => !/\.(js|css)$/.test(f))) ma = ma.replaceAll(new RegExp(`(["'\`])[^"'\`]*assets/${f.replaceAll('.', '\\.')}\\1`, 'g'), () => `"data:application/octet-stream;base64,${readFileSync(`dist/assets/${f}`).toString('base64')}"`);
html = html.replace('</title>', () => `</title>\n    <meta name="claude:search" content="${about}">`).replace('</body>', () => `<script type="module">${ma.replaceAll('</script', '<\\/script')}</script>\n  </body>`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(out, (html.length / 1048576).toFixed(1), 'MB');
