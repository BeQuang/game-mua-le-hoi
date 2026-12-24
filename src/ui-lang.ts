import { BUFFS, DELIVERIES, FISH, GOODS, NET, SHOP_NAMES, STAMP_PRIZE, STAMPS, KEEPERS, RESIDENTS, type BuffId, type ShopId } from './data/lang';
import type { MapData, Spot } from './data/map-thu-nghiem';
import { spendable, type PlayerState } from './shared/game';
import { VIEC } from './data/viec';
import { friend, reputation, viecOf } from './shared/viec';
import { fishValue, netPrize, priceOf } from './shared/lang';
import { HOUSE_SIZE, ROOM } from './shared/layout';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const button = (text: string, act: () => void) => { const b = document.createElement('button'); b.textContent = text; b.onclick = act; return b; };
const COLS = 20, ROWS = 13, CELL = 24;

/** Khung chữ của phố làng: bảng bán hàng, sổ tay, máy game, bản đồ nhỏ, bóng nói. */
export class VillageUI {
  private map = $<HTMLCanvasElement>('minimap');
  private base = document.createElement('canvas');
  private big = false;
  private passTimer = 0;
  private snake: Snake | null = null;
  private onLeave: (score: number) => void = () => {};

  constructor(private data: MapData, on: { book: () => void }) {
    $('book').onclick = () => { on.book(); $('c').focus(); };
    $('closemenu').onclick = () => this.close('menu');
    $('leavearcade').onclick = () => this.leaveArcade();
    $('closebook').onclick = () => this.close('stampbook');
    this.map.onclick = () => { this.zoomMap(); $('c').focus(); };
    this.drawBase();
    // Khi đang ngồi máy thì phím đi lại thuộc về con rắn.
    addEventListener('keydown', (e) => {
      if (!this.snake) return;
      const d = ({ KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[e.code];
      if (d) { this.snake.turn(d); e.preventDefault(); }
    });
  }

  get busy() { return ['menu', 'stampbook', 'arcade', 'fade'].some((id) => !$(id).hidden); }
  private close(id: string) { $(id).hidden = true; $('c').focus(); }
  /** Phím Esc. */
  escape() {
    if (!$('arcade').hidden) return this.leaveArcade();
    for (const id of ['menu', 'stampbook']) if (!$(id).hidden) this.close(id);
  }

  openMenu(shop: ShopId, s: PlayerState, buy: (id: string) => void) {
    $('menu').hidden = false;
    $('menutitle').textContent = SHOP_NAMES[shop];
    const kept = s.coins - spendable(s);
    $('menunote').textContent = `Bạn có ${s.coins} xu.${kept ? ` Chừa ${kept} xu để mua thịt gói bánh.` : ''}`;
    $('menulist').replaceChildren(...GOODS.filter((g) => g.shop === shop).map((g) => {
      const li = document.createElement('li'), text = document.createElement('div'), small = document.createElement('small'), owned = !!g.keep && s.village.items.includes(g.id);
      text.textContent = g.name;
      small.textContent = g.note;
      text.append(small);
      const price = priceOf(s.village, g), b = button(owned ? 'Đã có' : `${price} xu`, () => buy(g.id));
      b.disabled = owned || spendable(s) < price;
      li.append(text, b);
      return li;
    }));
  }

  /** Bảng báo xong việc, hiện vài giây. */
  pass(title: string, coins: number, liked: boolean) {
    const e = $('pass');
    e.hidden = false;
    e.querySelector('span')!.textContent = title;
    e.querySelector('i')!.textContent = coins > 0 ? `+${coins} xu` : liked ? 'Được dân làng quý mến' : 'Lần này chưa có thưởng';
    clearTimeout(this.passTimer);
    this.passTimer = window.setTimeout(() => { e.hidden = true; }, 3200);
  }

  toggleBook(s: PlayerState, on: { track: (id: string) => void; drop: (id: string) => void }) {
    if (!$('stampbook').hidden) return this.close('stampbook');
    const v = s.village, n = v.stamps.length;
    $('stampbook').hidden = false;
    $('booknote').textContent = n === STAMPS.length ? 'Đủ dấu rồi, bạn là người làng thật sự!' : `Đã có ${n}/${STAMPS.length} dấu. Đủ dấu được thưởng ${STAMP_PRIZE} xu.`;
    $('stamps').replaceChildren(...STAMPS.map((t) => {
      const li = document.createElement('li'), small = document.createElement('small'), done = v.stamps.includes(t.id);
      li.textContent = `${done ? '✓' : '○'} ${t.name}`;
      li.className = done ? 'done' : '';
      const more = t.id === 'giao-pho' ? ` (${Math.min(3, v.delivered)}/3)` : t.id === 'cau-ca' ? ` (${Math.min(5, v.caught)}/5)` : t.id === 'net' ? ` (cao nhất ${v.netBest})` : '';
      small.textContent = t.hint + (done ? '' : more);
      li.append(small);
      return li;
    }));
    const redraw = () => { $('stampbook').hidden = true; this.toggleBook(s, on); };
    const jobs = Object.keys(v.quests).map((id) => {
      const q = viecOf(id)!, li = document.createElement('li'), text = document.createElement('div'), small = document.createElement('small');
      text.textContent = q.title;
      small.textContent = q.steps[v.quests[id].step].hint;
      text.append(small);
      const follow = button(v.track === id ? 'Đang theo' : 'Theo dõi', () => { on.track(id); redraw(); });
      follow.disabled = v.track === id;
      li.append(text, follow);
      if (!q.bound) li.append(button('Bỏ', () => { on.drop(id); redraw(); }));
      return li;
    });
    $('joblist').replaceChildren(...jobs);
    if (!jobs.length) $('joblist').textContent = 'Chưa nhận việc nào. Tìm người có dấu ! trên đầu hoặc trên bản đồ.';
    const rep = reputation(v), big = VIEC.find((q) => q.rep)!;
    $('rep').textContent = `Uy tín trong làng: ${rep}.${rep < big.rep! ? ` Đạt ${big.rep} sẽ có người nhờ việc lớn.` : ''} Thân với chủ quán (3 tim) thì được giảm giá.`;
    $('friends').replaceChildren(...[...RESIDENTS, ...KEEPERS].filter((p) => friend(v, p.id)).sort((a, b) => friend(v, b.id) - friend(v, a.id)).map((p) => {
      const li = document.createElement('li'), b = document.createElement('b'), f = friend(v, p.id);
      li.textContent = p.name;
      b.textContent = f > 0 ? `♥ ${f}` : `giận ${-f}`;
      li.append(b);
      return li;
    }));
    const fish = FISH.filter((f) => v.fish[f.id]).map((f) => `${v.fish[f.id]} ${f.name.toLowerCase()}`).join(', ');
    $('bookfish').textContent = fish ? `Giỏ cá: ${fish}, bán được ${fishValue(v)} xu.` : 'Giỏ cá đang trống.';
  }

  // ----- Máy game ở tiệm net -----
  openArcade(leave: (score: number) => void) { this.onLeave = leave; this.snake = new Snake(); $('arcade').hidden = false; $('arcadeend').hidden = true; }
  leaveArcade() {
    if (!this.snake) return this.close('arcade');
    const score = this.snake.score;
    this.snake = null;
    this.onLeave(score);
    this.close('arcade');
  }
  private updateArcade(dt: number, best: number) {
    const s = this.snake;
    if (!s) return;
    const over = s.update(dt);
    s.draw($<HTMLCanvasElement>('screen'));
    $('arcadescore').textContent = `Điểm: ${s.score} · Kỷ lục: ${Math.max(best, s.score)} · Thưởng: ${netPrize(s.score)} xu`;
    if (over && $('arcadeend').hidden) { $('arcadeend').hidden = false; $('arcadeend').textContent = `Hết lượt! Bạn được ${s.score} điểm, thưởng ${netPrize(s.score)} xu (cứ ${NET.pointsPerCoin} điểm một xu).`; }
  }

  // ----- Bản đồ nhỏ -----
  zoomMap() { this.big = !this.big; this.map.classList.toggle('big', this.big); }
  private readonly px = 1000;
  private at(x: number, z: number): [number, number] { const m = this.data, s = this.px / (m.radius * 2 + 12); return [this.px / 2 + (x - m.center.x) * s, this.px / 2 + (z - m.center.z) * s]; }
  private drawBase() {
    const m = this.data, g = this.base.getContext('2d')!, k = this.px / (m.radius * 2 + 12);
    this.base.width = this.base.height = this.map.width = this.map.height = this.px;
    const disc = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(...this.at(x, z), r * k, 0, 7); g.fill(); };
    const rect = (x0: number, z0: number, w: number, d: number, c: string) => { g.fillStyle = c; g.fillRect(...this.at(x0, z0), w * k, d * k); };
    g.fillStyle = '#2a8ba5';
    g.fillRect(0, 0, this.px, this.px);
    disc(m.center.x, m.center.z, m.radius - 5, '#ecd9a0');
    disc(m.center.x, m.center.z, m.radius - 9, '#79b04a');
    for (const h of m.hills) disc(h.x, h.z, h.w, '#5f963c');
    disc(m.pond.x, m.pond.z, m.pond.r, '#3f9c9a');
    rect(m.field.x0, m.field.z0, m.field.x1 - m.field.x0, m.field.z1 - m.field.z0, '#c9c04a');
    rect(m.pitch.x0, m.pitch.z0, m.pitch.x1 - m.pitch.x0, m.pitch.z1 - m.pitch.z0, '#a8d468');
    for (const d of m.decks) rect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0, '#94703f');
    g.lineCap = g.lineJoin = 'round';
    for (const r of m.roads) { g.strokeStyle = r.paved ? '#d6cbb6' : '#d9bd8a'; g.lineWidth = r.width * k; g.beginPath(); r.points.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...this.at(x, z))); g.stroke(); }
    disc(0, 0, m.plazaRadius, '#d9c5a0');
    const block = (x: number, z: number, w: number, d: number, ry: number, c: string) => { if (Math.abs(Math.sin(ry)) > 0.5) [w, d] = [d, w]; rect(x - w / 2, z - d / 2, w, d, c); };
    for (const h of m.houses) block(h.x, h.z, ...HOUSE_SIZE[h.kind ?? 'ba-gian'], h.ry, '#8a5a44');
    block(m.dinh.x, m.dinh.z, 16, 9.4, 0, '#9a2f22');
    for (const p of m.places) block(p.x, p.z, ROOM.w, ROOM.d, p.ry, p.signColor);
    for (const s of m.market) block(s.x, s.z, 2.8, 2, 0, s.color);
  }
  /** Tên các nơi, chỉ hiện khi phóng to. */
  private drawLabels(g: CanvasRenderingContext2D) {
    g.lineJoin = 'round';
    g.textAlign = 'center';
    g.font = '700 28px "Be Vietnam Pro", "Segoe UI", sans-serif';
    g.lineWidth = 7;
    g.strokeStyle = '#2b1a10';
    g.fillStyle = '#fff';
    const label = (t: string, x: number, z: number) => { const [a, b] = this.at(x, z); g.strokeText(t, a, b); g.fillText(t, a, b); };
    label('Đình', 0, -21); label('Sân đình', 0, -4); label('Ao', 20, 21); label('Ruộng', 36, -5); label('Sân bóng', 38, 22); label('Bến câu', 0, 74); label('Chợ', -40, 41); label('Nhà mình', -36, 11);
    label('Phở', -25, 33); label('Tạp hoá', -13, 33); label('Net', 12, 33); label('Cà phê', 25, 33); label('Xe', -9.2, 48.5); label('Bánh mì', 5, 50.5);
  }
  private drawMap(p: Spot & { heading: number }, goals: Spot[], calls: Spot[], time: number) {
    const g = this.map.getContext('2d')!;
    g.drawImage(this.base, 0, 0);
    if (this.big) this.drawLabels(g);
    const r = this.big ? 11 : 24;
    for (const q of goals) { const [x, y] = this.at(q.x, q.z); g.fillStyle = '#ff4d3d'; g.strokeStyle = '#fff'; g.lineWidth = r / 4; g.beginPath(); g.arc(x, y, r * (0.8 + Math.sin(time * 5) * 0.15), 0, 7); g.fill(); g.stroke(); }
    const c = this.big ? 17 : 32;
    for (const q of calls) {
      const at = this.at(q.x, q.z), x = at[0], y = at[1] - (this.big ? 34 : 0);
      g.fillStyle = '#ffd23f';
      g.strokeStyle = '#4a0c0e';
      g.lineWidth = c / 5;
      g.beginPath(); g.arc(x, y, c, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#4a0c0e';
      g.fillRect(x - c * 0.16, y - c * 0.6, c * 0.32, c * 0.7);
      g.fillRect(x - c * 0.16, y + c * 0.28, c * 0.32, c * 0.3);
    }
    const [x, y] = this.at(p.x, p.z);
    g.save();
    g.translate(x, y);
    g.rotate(Math.PI - p.heading);
    g.fillStyle = '#e8302a';
    g.strokeStyle = '#fff';
    g.lineWidth = r / 3;
    g.beginPath(); g.moveTo(0, -r * 1.4); g.lineTo(r, r); g.lineTo(0, r * 0.5); g.lineTo(-r, r); g.closePath(); g.stroke(); g.fill();
    g.restore();
  }

  // ----- Bóng nói, trạng thái -----
  bubble(i: number, text: string | null, x = 0, y = 0) {
    const e = $(`bubble${i}`);
    e.hidden = !text;
    if (!text) return;
    if (e.textContent !== text) e.textContent = text;
    e.style.transform = `translate(-50%, -100%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  /** Màn hình tối lại rồi sáng lên khi ngủ. */
  fade(text: string, half: () => void) {
    const e = $('fade');
    e.textContent = text;
    e.hidden = false;
    e.classList.remove('off');
    setTimeout(half, 700);
    setTimeout(() => e.classList.add('off'), 1500);
    setTimeout(() => { e.hidden = true; }, 2200);
  }

  frame(dt: number, time: number, s: PlayerState, p: Spot & { heading: number }, goals: Spot[], calls: Spot[], job: string | null) {
    const v = s.village, h = Math.floor(v.clock), clock = `Ngày ${v.days} · ${String(h).padStart(2, '0')}:${String(Math.floor((v.clock - h) * 6) * 10).padStart(2, '0')}`;
    if ($('clock').textContent !== clock) $('clock').textContent = clock;
    const chips = Object.keys(v.buffs).map((id) => `${BUFFS[id as BuffId].name} ${Math.ceil(v.buffs[id as BuffId]!)}s`);
    if (v.job) chips.unshift(`Giao phở tới ${DELIVERIES.find((d) => d.id === v.job!.to)!.name}: ${Math.ceil(v.job.left)}s`);
    $('job').hidden = !job;
    if (job && $('job').textContent !== job) $('job').textContent = job;
    const text = chips.join(' · ');
    $('status').hidden = !text;
    if ($('status').textContent !== text) $('status').textContent = text;
    this.updateArcade(dt, v.netBest);
    this.drawMap(p, goals, calls, time);
  }
}

/** Trò rắn săn mồi trên máy của tiệm net. */
class Snake {
  score = 0;
  private body: [number, number][] = [[6, 6], [5, 6], [4, 6]];
  private dir: [number, number] = [1, 0];
  private queue: [number, number][] = [];
  private food: [number, number] = [13, 6];
  private wait = 0.6;
  private dead = false;

  turn(d: [number, number]) {
    const last = this.queue.at(-1) ?? this.dir;
    if (this.queue.length < 3 && d[0] !== -last[0] && d[1] !== -last[1]) this.queue.push(d);
  }
  update(dt: number) {
    this.wait -= dt;
    if (this.dead || this.wait > 0) return this.dead;
    this.wait = Math.max(0.075, 0.16 - this.score * 0.004);
    this.dir = this.queue.shift() ?? this.dir;
    const x = this.body[0][0] + this.dir[0], y = this.body[0][1] + this.dir[1], eat = x === this.food[0] && y === this.food[1];
    if (!eat) this.body.pop();
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS || this.body.some(([a, b]) => a === x && b === y)) return (this.dead = true);
    this.body.unshift([x, y]);
    if (eat) { this.score++; do this.food = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)]; while (this.body.some(([a, b]) => a === this.food[0] && b === this.food[1])); }
    return false;
  }
  draw(c: HTMLCanvasElement) {
    if (c.width !== COLS * CELL * 2) { c.width = COLS * CELL * 2; c.height = ROWS * CELL * 2; }
    const g = c.getContext('2d')!;
    g.setTransform(2, 0, 0, 2, 0, 0);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.fillStyle = (x + y) % 2 ? '#13233a' : '#172a45'; g.fillRect(x * CELL, y * CELL, CELL, CELL); }
    const [fx, fy] = this.food;
    g.fillStyle = '#ff5a5a';
    g.beginPath(); g.arc((fx + 0.5) * CELL, (fy + 0.55) * CELL, CELL * 0.36, 0, 7); g.fill();
    g.fillStyle = '#7bff8a';
    g.fillRect((fx + 0.5) * CELL, fy * CELL + 2, 6, 5);
    this.body.forEach(([x, y], i) => { g.fillStyle = this.dead ? '#8f9aa3' : i ? (i % 2 ? '#ffb02e' : '#ffd23f') : '#ff8a3c'; g.beginPath(); g.roundRect(x * CELL + 1.5, y * CELL + 1.5, CELL - 3, CELL - 3, 7); g.fill(); });
    const [hx, hy] = this.body[0];
    g.fillStyle = '#1a1212';
    for (const s of [-1, 1]) { g.beginPath(); g.arc((hx + 0.5) * CELL + this.dir[0] * 5 + this.dir[1] * 5 * s, (hy + 0.5) * CELL + this.dir[1] * 5 + this.dir[0] * 5 * s, 2.6, 0, 7); g.fill(); }
  }
}
