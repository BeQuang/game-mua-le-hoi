import { OUTFIT_SAMPLES } from './data/trang-phuc-mau';
import { BOIL, LAYERS, MEAT_PRICE, NEEDS, PRICES, WRAP_ORDER, type Layer } from './data/tet';
import { has, lixi, spendable, type PlayerState } from './shared/game';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
export interface Choice { text: string; act: () => void }

/** Mọi khung chữ trên màn hình. Chỉ hiển thị và báo lại lựa chọn, không tự đổi trạng thái chơi. */
export class UI {
  readonly canvas = $<HTMLCanvasElement>('c');
  onTalkLine = () => {};
  private talk: { lines: string[]; i: number; end: () => void; choices?: Choice[] } | null = null;
  private pick: ((l: Layer) => void) | null = null;
  private toastLeft = 0;

  constructor(on: { interact: () => void; mute: () => void }) {
    $('hint').onclick = on.interact;
    $('mute').onclick = () => { on.mute(); this.canvas.focus(); };
    $('closeshop').onclick = () => this.close('shop');
    $('closeresult').onclick = () => this.close('result');
    LAYERS.forEach((l, i) => {
      const b = this.button(`${i + 1}. ${l.name}`, () => this.pick?.(l.id));
      b.style.setProperty('--c', l.color);
      $('layers').append(b);
    });
  }

  /** Đang mở khung nào đó thì nhân vật đứng yên. */
  get busy() { return ['talk', 'wrap', 'shop', 'result'].some((id) => !$(id).hidden); }
  get talking() { return this.talk !== null; }

  private button(text: string, act: () => void) {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = act;
    return b;
  }

  /** Phím Esc: đóng bảng đang mở (hội thoại phải nghe hết). */
  escape() { if (this.pick) this.closeWrap(); for (const id of ['shop', 'result']) if (!$(id).hidden) this.close(id); }

  private close(id: string) { $(id).hidden = true; this.canvas.focus(); }

  say(who: string, lines: string[], end: () => void = () => {}, choices?: Choice[]) {
    this.talk = { lines, i: 0, end, choices };
    $('who').textContent = who;
    $('talk').hidden = false;
    this.showLine();
  }

  private showLine() {
    const t = this.talk!, last = t.i === t.lines.length - 1;
    $('say').textContent = t.lines[t.i];
    $('choices').replaceChildren(...(last && t.choices
      ? t.choices.map((c, i) => this.button(`${i + 1}. ${c.text}`, () => this.choose(i)))
      : [this.button('Tiếp (E)', () => this.next())]));
    this.onTalkLine();
  }

  /** Bấm E: sang câu tiếp theo; nếu đang chờ chọn đáp án thì không làm gì. */
  next() {
    const t = this.talk;
    if (!t || (t.choices && t.i === t.lines.length - 1)) return;
    if (++t.i < t.lines.length) return this.showLine();
    this.endTalk();
    t.end();
  }

  private endTalk() { this.talk = null; this.close('talk'); }

  private choose(i: number) {
    const c = this.talk?.choices?.[i];
    if (!c) return;
    this.endTalk();
    c.act();
  }

  /** Phím số 1 đến 5. */
  digit(n: number) {
    if (this.talk?.choices && this.talk.i === this.talk.lines.length - 1) this.choose(n - 1);
    else if (this.pick && LAYERS[n - 1]) this.pick(LAYERS[n - 1].id);
  }

  openWrap(s: PlayerState, pick: (l: Layer) => void) { this.pick = pick; $('wrap').hidden = false; this.wrap(s); }
  wrap(s: PlayerState, wrong?: Layer) {
    const name = (id: Layer) => LAYERS.find((l) => l.id === id)!.name.toLowerCase();
    $('stack').replaceChildren(...s.layers.map((id) => { const i = document.createElement('i'); i.style.background = LAYERS.find((l) => l.id === id)!.color; return i; }));
    $('wrapnote').textContent = wrong
      ? `Chưa phải ${name(wrong)}. Nhân nằm giữa, hai bên giống nhau: lá, gạo, đậu, thịt, rồi ngược lại.`
      : `Xếp lần lượt từ dưới lên. Đã xong ${s.layers.length}/${WRAP_ORDER.length} lớp.`;
    if (wrong) { const w = $('wrap'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }
  }
  closeWrap() { this.pick = null; this.close('wrap'); }

  openShop(s: PlayerState, act: (id: string, owned: boolean) => void) {
    $('shop').hidden = false;
    const need = !has(s, 'thit');
    $('shopnote').textContent = `Em có ${s.coins} xu.${need ? ` Nhớ chừa ${MEAT_PRICE} xu mua thịt gói bánh.` : ' Nấu bánh càng khéo, lì xì càng nhiều.'}`;
    $('goods').replaceChildren(...OUTFIT_SAMPLES.map((o) => {
      const li = document.createElement('li'), text = document.createElement('div'), small = document.createElement('small'), owned = s.owned.includes(o.id);
      text.textContent = o.name;
      small.textContent = o.note;
      text.append(small);
      const b = this.button(s.outfit === o.id && !s.rong.tu.mac ? 'Đang mặc' : owned ? 'Mặc' : `${PRICES[o.id]} xu`, () => act(o.id, owned));
      b.disabled = (s.outfit === o.id && !s.rong.tu.mac) || (!owned && spendable(s) < PRICES[o.id]);
      li.append(text, b);
      return li;
    }));
  }

  result(s: PlayerState) {
    $('result').hidden = false;
    $('stars').textContent = '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars);
    const rows: [boolean, string][] = [
      [true, 'Bánh chín kịp giao thừa'],
      [s.mistakes === 0, s.mistakes ? `Gói nhầm ${s.mistakes} lần` : 'Gói đúng ngay lần đầu'],
      [s.boil.good / s.boil.time > 0.85, `Giữ lửa đều ${Math.round((s.boil.good / Math.max(1, s.boil.time)) * 100)}% thời gian (cần trên 85%)`],
    ];
    $('score').replaceChildren(...rows.map(([ok, text]) => { const li = document.createElement('li'); li.textContent = `${ok ? '★' : '☆'} ${text}`; return li; }));
    $('lixi').textContent = `Trưởng làng lì xì cháu ${lixi(s.stars)} xu. Ghé sạp chị Ban để sắm áo mới nhé!`;
  }

  big(text: string) { $('big').textContent = text; $('big').hidden = !text; }
  toast(text: string, seconds = 2.6) { $('toast').textContent = text; $('toast').hidden = false; this.toastLeft = seconds; }
  season(text: string) { $('season').textContent = text; }
  muted(m: boolean) { $('mute').textContent = m ? 'Bật tiếng' : 'Tắt tiếng'; }
  hint(text: string | null) { const h = $('hint'); h.hidden = !text; if (text && h.textContent !== text) h.textContent = text; }
  debug(text: string | null) { $('debug').hidden = text === null; if (text !== null) $('debug').textContent = text; }

  /** Vẽ lại phần tiến độ sau mỗi lần trạng thái đổi. */
  progress(s: PlayerState, task: string) {
    $('task').textContent = task;
    $('coins').textContent = `${s.coins} xu`;
    $('needs').hidden = s.step !== 'nguyen-lieu';
    $('needs').replaceChildren(...NEEDS.map((n) => {
      const li = document.createElement('li'), got = Math.min(n.count, s.bag[n.item] ?? 0);
      li.textContent = `${got === n.count ? '✓' : '○'} ${n.name}${n.count > 1 ? ` ${got}/${n.count}` : ''}`;
      li.className = got === n.count ? 'done' : '';
      return li;
    }));
  }

  frame(dt: number, s: PlayerState) {
    if (this.toastLeft > 0 && (this.toastLeft -= dt) <= 0) $('toast').hidden = true;
    const on = s.step === 'canh-lua';
    $('boil').hidden = !on;
    if (!on) return;
    const b = s.boil, set = (id: string, v: number, low = false) => { const e = $(id); (e.firstElementChild as HTMLElement).style.width = `${v}%`; e.classList.toggle('low', low); };
    set('fire', b.fire, b.fire < BOIL.fireLow || b.fire > BOIL.fireHigh);
    set('water', b.water, b.water < BOIL.waterLow);
    set('cooked', Math.min(100, (b.cooked / BOIL.cook) * 100));
    const note = b.fire < BOIL.fireLow ? 'Lửa yếu quá, thêm củi mau!' : b.water < BOIL.waterLow ? 'Nồi sắp cạn, châm nước mau!' : b.fire > BOIL.fireHigh ? 'Lửa to quá, nước cạn nhanh!'
      : b.carry ? (b.carry.kind === 'cui' ? `Đang ôm ${b.carry.count} thanh củi` : 'Đang xách một gáo nước') : 'Lửa đều, bánh đang sôi';
    if ($('boilnote').textContent !== note) $('boilnote').textContent = note;
  }
}
