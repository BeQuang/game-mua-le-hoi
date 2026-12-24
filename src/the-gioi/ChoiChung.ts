import * as T from 'three';
import { moKenh, type Kenh } from '../core/Kenh';
import { RACES, heroOf, raceOf } from '../data/rong';
import { boThanhLook, docBo } from '../data/tu-do';
import { lookOf, OUTFIT_SAMPLES } from '../data/trang-phuc-mau';
import { XE, type XeId } from '../data/xe';
import { Person } from '../entities/Person';
import type { Thing } from '../village/Village';
import { soloMesh } from '../world/DaiLuc';
import type { Xe } from '../world/XeCo';
import { clockText, pick } from './chung';
import type { Place, TroNho } from './KhuVui';
import { thuOf } from '../data/thu-cung';
import { ConThu } from './ThuCung';
import type { TheGioi } from './TheGioi';

const COLOR = ['#ff8a3d', '#4fc3ff', '#ffd23f', '#7de06a', '#ff7fc0', '#b79bff', '#5fe0cf', '#ff6b6b'], EMOTE = ['Vẫy tay', 'Nhảy vui', 'Nhảy hội', 'Múa quạt'], KEY = 'lang-mua-hoi.choi-chung';
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E, V = new T.Vector3();
// Dữ liệu của người khác không đáng tin: số thì kiểm khoảng, chữ thì cắt ngắn, mã thì phải có trong bảng.
const num = (v: unknown, lo: number, hi: number, or = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or);
const text = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '').trim().slice(0, n) : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

interface Friend {
  id: string; name: string; color: string; person: Person; root: T.Group; look: string; xe: Xe | null; xeKey: string; tag: HTMLElement; tagText: string;
  x: number; y: number; z: number; ry: number; v: number; way: string; phase: number;
  to: { x: number; y: number; z: number; ry: number; vx: number; vz: number; at: number; pitch: number; roll: number; steer: number };
  pet: ConThu | null; raw: string; ride: string; act: string; shot: number; gun: T.Object3D | null; chat: number; said: string; saidAt: number; emote: number; emoteId: number; emoteAt: number; dare: number; done: number;
}
const now0 = () => performance.now() / 1000;
interface Hunt { n: number; it: string }

/** Chơi chung: thấy bạn bè chạy nhảy, lái xe trong cùng thế giới; nhắn tin, đi nhờ xe, rủ đua, đuổi bắt. */
export class ChoiChung implements TroNho {
  readonly group = new T.Group();
  readonly places: Place[] = [];
  private line: Kenh | null = null;
  private joining = false;
  private friends = new Map<string, Friend>();
  private me = '';
  private name = '';
  get on() { return !!this.line; }
  private room = 'lang';
  private wait = 0;
  private slow = 0;
  private sent = '';
  private chat = 0;
  private emote = 0;
  private hunt: Hunt = { n: 0, it: '' };
  private safe = 0;
  private lasted = 0;
  /** Đang ngồi nhờ xe của ai. */
  private seat = '';
  private dare = { n: 0, race: '' };
  private racing = 0;
  private born = Date.now();
  /** Bắn trúng bạn mấy lần, bị bạn bắn ướt mấy lần. */
  hits = 0;
  wet = 0;
  private soak = new Map<string, number>();
  private shots = 0;
  private wetAt = -9;
  constructor(private w: TheGioi) {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { name?: string; room?: string }; this.name = text(s.name, 16); this.room = text(s.room, 24) || 'lang'; } catch { /* chưa lưu lần nào */ }
    const box = $<HTMLInputElement>('chatbox');
    box.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter') { const t = text(box.value, 90); if (t) this.say(t); this.closeChat(); e.stopPropagation(); } if (e.key === 'Escape') { this.closeChat(); e.stopPropagation(); } });
    box.addEventListener('blur', () => this.closeChat());
    $('joinform').addEventListener('submit', (e) => { e.preventDefault(); void this.join(); });
    $('joinclose').onclick = () => { $('join').hidden = true; $('c').focus(); };
    addEventListener('pagehide', () => this.line?.leave());
  }
  get busy() { return !!this.seat; }
  get typing() { return !$('join').hidden || !$('chatbox').hidden; }
  /** Giọt nước của mình có trúng bạn nào không; trúng đủ nhiều thì báo cho bạn ấy biết là ướt. */
  splash(p: T.Vector3): boolean {
    for (const f of this.friends.values()) if (Math.hypot(p.x - f.x, p.z - f.z) < (f.xe ? 1.5 : 0.5) && p.y > f.y - 0.1 && p.y < f.y + 2) {
      const n = (this.soak.get(f.id) ?? 0) + 1;
      this.soak.set(f.id, n % 9);
      if (n >= 9) { this.hits++; this.push({ s: [++this.shots, f.id] }); this.w.d.sound.good(); }
      return true;
    }
    return false;
  }
  get count() { return this.friends.size; }
  hud(): string | null {
    if (this.seat) return `Đang đi nhờ xe ${this.friends.get(this.seat)?.name ?? ''} · bấm E để xuống`;
    if (!this.hunt.it) return null;
    const f = this.friends.get(this.hunt.it);
    return this.hunt.it === this.me ? 'Đuổi bắt · BẠN là người đuổi! Chạm vào ai đó đi' : `Đuổi bắt · ${f?.name ?? 'Ai đó'} đang đuổi · bạn trốn được ${clockText(this.lasted)}`;
  }
  marks() { return [...this.friends.values()].map((f) => ({ x: f.x, z: f.z, kind: 'ban-be' as const, name: f.name, color: this.hunt.it === f.id ? '#ff3b30' : f.color })); }

  // ----- Vào phòng, ra phòng, bảng điều khiển -----
  open() {
    if (!this.line) { const f = $('join'); f.hidden = false; $<HTMLInputElement>('joinname').value = this.name; $<HTMLInputElement>('joinroom').value = this.room; $('joinnote').textContent = 'Ai đặt cùng tên phòng thì vào cùng một thế giới. Bạn bè sẽ thấy tên, nhân vật và chỗ bạn đang đứng.'; $('joinname').focus(); return; }
    const w = this.w, list = [...this.friends.values()], p = w.d.player.pos;
    w.picker(`Phòng "${this.room}"`, list.length ? `Có ${list.length + 1} người. Enter để nhắn tin, phím 1 tới 4 để làm động tác.` : 'Chưa có ai khác. Mở game trên máy khác rồi vào cùng tên phòng.', [
      ...list.map((f) => ({ text: f.name, note: `${f.xe ? f.xe.spec.name : 'Đi bộ'} · cách ${Math.round(Math.hypot(f.x - p.x, f.z - p.z))} m`, tag: 'Tới chỗ bạn', act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc, xong rồi hãy đi.'); w.fade(`Tới chỗ ${f.name}`, () => w.warp(f.x + 2, f.z + 2, 0, f.y + 1)); } })),
      { text: 'Rủ cả phòng đua', note: 'Chọn đường đua, mọi người cùng xuất phát', tag: 'Chọn', off: !list.length, act: () => w.picker('Rủ đua ở đâu?', 'Ai nhận lời sẽ được đưa tới vạch xuất phát.', RACES.map((r) => ({ text: r.name, note: r.note, tag: 'Rủ', act: () => { w.closePicker(); this.dare = { n: this.dare.n + 1, race: r.id }; this.push({ d: [this.dare.n, r.id] }); this.go(r.id); } }))) },
      this.hunt.it ? { text: 'Dừng chơi đuổi bắt', tag: 'Dừng', act: () => { this.setHunt({ n: this.hunt.n + 1, it: '' }); w.closePicker(); } } : { text: 'Chơi đuổi bắt', note: 'Một người đuổi, chạm trúng ai thì tới lượt người đó', tag: 'Bắt đầu', off: !list.length, act: () => { this.setHunt({ n: this.hunt.n + 1, it: pick([this.me, ...list.map((f) => f.id)]) }); w.closePicker(); } },
      { text: 'Rời phòng', tag: 'Rời', act: () => { this.leave(); w.closePicker(); w.d.ui.toast('Đã rời phòng, bạn đang chơi một mình.'); } },
    ]);
  }
  private async join() {
    if (this.joining) return;
    const name = text($<HTMLInputElement>('joinname').value, 16), room = text($<HTMLInputElement>('joinroom').value, 24) || 'lang', note = $('joinnote');
    if (!name) { note.textContent = 'Đặt một cái tên để bạn bè nhận ra nhé.'; return; }
    this.joining = true; note.textContent = 'Đang nối vào phòng...';
    const line = await moKenh(room);
    this.joining = false;
    if (!line) { note.textContent = 'Chưa nối được. Mở game bằng file 3-choi-chung.bat để chơi cùng mạng nhà, hoặc mở trang trên Claude khi đã đăng nhập và được mời vào trang.'; return; }
    this.name = name; this.room = room; this.line = line; this.born = Date.now(); this.sent = '';
    try { localStorage.setItem(KEY, JSON.stringify({ name, room })); } catch { /* máy không cho lưu thì thôi */ }
    line.onLost = () => { if (this.line !== line) return; this.leave(); this.w.d.ui.toast('Mất kết nối phòng chung rồi. Mở điện thoại để vào lại.', 5); };
    $('join').hidden = true; $('c').focus();
    this.push({ n: name, j: this.born });
    this.w.d.sound.win(); this.w.d.ui.toast(`Đã vào phòng "${room}". Bấm Enter để nhắn tin.`, 5);
  }
  leave() {
    this.line?.leave(); this.line = null; this.getOff();
    for (const f of [...this.friends.values()]) this.drop(f);
    this.hunt = { n: 0, it: '' }; this.dare = { n: 0, race: '' }; $('chatlog').replaceChildren();
  }
  private push(p: Record<string, unknown>) { this.line?.send(p); }

  // ----- Nhắn tin và động tác -----
  openChat() { const b = $<HTMLInputElement>('chatbox'); b.hidden = false; b.value = ''; b.focus(); }
  private closeChat() { const b = $('chatbox'); if (!b.hidden) { b.hidden = true; $('c').focus(); } }
  private log(who: string, color: string, t: string) {
    const li = document.createElement('li'), b = document.createElement('b'); b.textContent = who; b.style.color = color; li.append(b, ` ${t}`);
    const ul = $('chatlog'); ul.append(li); while (ul.children.length > 6) ul.firstElementChild!.remove(); setTimeout(() => li.remove(), 14000);
  }
  private say(t: string) { this.push({ c: [++this.chat, t] }); this.log(this.name, '#fff', t); this.w.shout(t); }
  /** Phím 1 tới 4: động tác, chơi một mình cũng dùng được. */
  gesture(i: number) {
    const { player } = this.w.d;
    if (player.busy || player.mount || player.gesture) return;
    let t = 0; const mine = (p: Person) => { t += 1 / 60; act(p, i, t); if (t > 4 || player.body.speed > 0) player.gesture = null; };
    player.gesture = mine; this.push({ e: [++this.emote, i] });
    if (!this.line) this.w.d.ui.toast(EMOTE[i], 1.2);
  }

  // ----- Đi nhờ xe -----
  things(): Thing[] {
    if (!this.line || this.w.driving || this.seat) return [];
    const p = this.w.d.player.pos;
    return [...this.friends.values()].filter((f) => f.xe && !f.ride && Math.abs(f.v) < 7 && Math.hypot(f.x - p.x, f.z - p.z) < 4.5).map((f) => ({ x: f.x, z: f.z, reach: 4.5, weight: 5, label: `Đi nhờ xe ${f.name}`, act: () => { this.seat = f.id; this.w.d.player.busy = true; this.w.d.sound.door(); } }));
  }
  hook() { if (!this.seat) return false; this.getOff(); return true; }
  private getOff() {
    if (!this.seat) return;
    const { player, world } = this.w.d, b = player.body, f = this.friends.get(this.seat), a = f?.ry ?? 0;
    this.seat = ''; player.busy = false; player.root.visible = true;
    const y = b.y; const [x, z] = world.collision.resolve(b.x + Math.cos(a) * 2, b.z - Math.sin(a) * 2, 0.5, y);
    b.x = x; b.z = z; if (y - world.floor(x, z, y + 1) > 9) { player.chute = true; b.vy = -2; b.grounded = false; }
  }
  private go(id: string) {
    const r = raceOf(id)!, w = this.w;
    this.getOff(); w.closePicker();
    if (w.dua.active) return;
    w.dua.start(r); w.dua.alone(9); this.racing = this.dare.n;
  }
  /** Về đích ở cuộc đua chung thì báo cho cả phòng. */
  finished(id: string, seconds: number) { if (this.racing && id === this.dare.race) { this.push({ f: [this.racing, Math.round(seconds * 10) / 10] }); this.racing = 0; } }

  // ----- Đuổi bắt: ai có số lượt lớn nhất thì đúng, nên không cần máy chủ phân xử -----
  private setHunt(h: Hunt) {
    const was = this.hunt;
    this.hunt = h; this.safe = 3;
    if (h.it && !was.it) { this.lasted = 0; this.w.d.sound.whistle(); }
    this.push({ g: [h.n, h.it] });
    this.w.d.ui.toast(!h.it ? 'Hết giờ đuổi bắt!' : h.it === this.me ? 'Tới lượt bạn đuổi! Chờ 3 giây rồi chạy.' : `${this.friends.get(h.it)?.name ?? 'Bạn của bạn'} đang đuổi, chạy mau!`, 3);
  }
  private chase(dt: number) {
    if (!this.hunt.it) return;
    this.safe -= dt;
    if (this.hunt.it !== this.me) { this.lasted += dt; if (!this.friends.has(this.hunt.it) && [this.me, ...this.friends.keys()].sort()[0] === this.me && this.safe < -2) this.setHunt({ n: this.hunt.n + 1, it: this.me }); return; }
    if (this.safe > 0) return;
    const p = this.w.d.player.pos, far = this.w.driving ? 4.2 : 2.1, f = [...this.friends.values()].find((q) => Math.hypot(q.x - p.x, q.z - p.z) < far + (q.xe ? 1.6 : 0) && Math.abs(q.y - p.y) < 3);
    if (f) { this.w.d.sound.win(); this.setHunt({ n: this.hunt.n + 1, it: f.id }); }
  }

  // ----- Người khác trong phòng -----
  private drop(f: Friend) { f.pet?.root.removeFromParent(); f.person.dispose(); f.root.removeFromParent(); f.tag.remove(); if (f.xe) this.w.xe.remove(f.xe); if (this.seat === f.id) this.getOff(); this.friends.delete(f.id); }
  private hear() {
    const here = new Set<string>(), { ui, sound } = this.w.d;
    for (const q of this.line!.list()) {
      if (q.me) { this.me = q.id; continue; }
      const d = q.data, name = text(d.n, 16), p = arr(d.p);
      if (!name || p.length < 4 || this.friends.size >= 24 && !this.friends.has(q.id)) continue;
      here.add(q.id);
      let f = this.friends.get(q.id);
      if (!f) {
        const tag = document.createElement('p'); tag.className = 'nametag'; document.body.append(tag);
        const x = num(p[0], -960, 960), y = num(p[1], -30, 900), z = num(p[2], -960, 960), ry = num(p[3], -99, 99);
        let h = 0; for (const c of q.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const root = new T.Group(), person = new Person(lookOf('ba-ba')); root.add(person); this.group.add(root);
        f = { id: q.id, name, color: COLOR[h % COLOR.length], person, root, look: '', xe: null, xeKey: '', tag, tagText: '', x, y, z, ry, v: 0, way: 'bo', phase: 0, to: { x, y, z, ry, vx: 0, vz: 0, at: 0, pitch: 0, roll: 0, steer: 0 }, pet: null, raw: '', ride: '', act: '', gun: null, shot: num(arr(d.s)[0], 0, 1e9), chat: num(arr(d.c)[0], 0, 1e9), said: '', saidAt: -99, emote: num(arr(d.e)[0], 0, 1e9), emoteId: 0, emoteAt: -99, dare: num(arr(d.d)[0], 0, 1e9), done: num(arr(d.f)[0], 0, 1e9) };
        tag.style.color = f.color; this.friends.set(q.id, f);
        sound.good(); ui.toast(`${name} vào chơi cùng!`, 3);
      }
      this.read(f, d, p, name);
    }
    for (const f of [...this.friends.values()]) if (!here.has(f.id)) { ui.toast(`${f.name} rời phòng rồi.`, 3); this.drop(f); }
  }
  private read(f: Friend, d: Record<string, unknown>, p: unknown[], name: string) {
    const { sound } = this.w.d;
    f.name = name;
    const raw = p.join();
    if (raw !== f.raw) {
      f.raw = raw;
      const x = num(p[0], -960, 960), y = num(p[1], -30, 900), z = num(p[2], -960, 960), now = performance.now() / 1000, gap = Math.max(0.05, now - f.to.at), jump = Math.hypot(x - f.to.x, z - f.to.z) > 60;
      f.to = { x, y, z, ry: num(p[3], -99, 99), vx: jump || gap > 0.6 ? 0 : (x - f.to.x) / gap, vz: jump || gap > 0.6 ? 0 : (z - f.to.z) / gap, at: now, pitch: num(p[4], -3, 3), roll: num(p[5], -7, 7), steer: num(p[6], -1, 1) };
      if (jump) Object.assign(f, { x, y, z });
    }
    f.act = text(d.a, 6); f.ride = text(d.r, 40);
    const look = `${text(d.h, 16)}|${text(d.o, 16)}|${JSON.stringify(d.b ?? 0).slice(0, 300)}`, bo = docBo(d.b);
    if (look !== f.look) { f.look = look; const h = heroOf(text(d.h, 16)), o = OUTFIT_SAMPLES.some((s) => s.id === d.o) ? String(d.o) : 'ba-ba'; f.person.removeFromParent(); f.person.dispose(); f.person = new Person(h.look ?? (bo ? boThanhLook(bo) : lookOf(o))); f.root.add(f.person); }
    const pet = thuOf(text(d.t, 8))?.id;
    if (pet !== f.pet?.spec.id) { f.pet?.root.removeFromParent(); f.pet = pet ? new ConThu(pet) : null; if (f.pet) { f.pet.place(f.x, f.y, f.z); this.group.add(f.pet.root); } }
    const x = arr(d.x), id = text(x[0], 20), tint = /^#[0-9a-f]{6}$/i.test(String(x[1])) ? String(x[1]) : undefined, key = Object.hasOwn(XE, id) ? `${id}${tint ?? ''}` : '';
    if (key !== f.xeKey) { f.xeKey = key; if (f.xe) this.w.xe.remove(f.xe); f.xe = null; if (key) { f.xe = this.w.xe.add(id as XeId, f.x, f.z, f.ry, tint); f.xe.guard = true; f.xe.solid(false); } }
    const [cn, ct] = arr(d.c); if (num(cn, 0, 1e9) > f.chat) { f.chat = num(cn, 0, 1e9); f.said = text(ct, 90); f.saidAt = performance.now() / 1000; if (f.said) { this.log(f.name, f.color, f.said); sound.talk(); } }
    const [sn, si] = arr(d.s); if (num(sn, 0, 1e9) > f.shot) { f.shot = num(sn, 0, 1e9); if (si === this.me && now0() - this.wetAt > 0.5) { this.wetAt = now0(); this.wet++; sound.pour(); this.log(f.name, f.color, 'bắn bạn ướt nhẹp!'); const e = $('flash'); e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.35 }, { opacity: 0 }], 500); } }
    const [en, ei] = arr(d.e); if (num(en, 0, 1e9) > f.emote) { f.emote = num(en, 0, 1e9); f.emoteId = Math.round(num(ei, 0, 3)); f.emoteAt = performance.now() / 1000; }
    const [gn, gi] = arr(d.g), n = num(gn, 0, 1e9), it = text(gi, 40);
    if (n > this.hunt.n || (n === this.hunt.n && n > 0 && it > this.hunt.it)) this.setHunt({ n, it });
    const [dn, di] = arr(d.d), r = raceOf(text(di, 16));
    if (num(dn, 0, 1e9) > f.dare) {
      f.dare = num(dn, 0, 1e9);
      if (r && !this.w.dua.active && !this.w.busy) { this.dare = { n: Math.max(this.dare.n, f.dare), race: r.id }; sound.horn(); this.w.picker(`${f.name} rủ đua!`, `${r.name}. ${r.note}.`, [{ text: 'Vào đua cùng', note: 'Bạn được đưa tới vạch xuất phát', tag: 'Đua luôn', act: () => this.go(r.id) }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]); }
    }
    const [fn, ft] = arr(d.f); if (num(fn, 0, 1e9) > f.done) { f.done = num(fn, 0, 1e9); this.log(f.name, f.color, `về đích sau ${clockText(num(ft, 0, 3600))}!`); sound.good(); }
  }

  /** Gửi trạng thái của mình, tối đa 12 lần mỗi giây và chỉ khi có thay đổi. */
  private tell(dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 1 / 12;
    const { player } = this.w.d, b = player.body, x = this.w.driving, q = x?.body, r2 = (v: number) => Math.round(v * 100) / 100, s = this.w.state;
    const p = q ? [r2(q.x), r2(q.y), r2(q.z), r2(q.heading), r2(q.pitch), r2(q.roll), r2(q.steer)] : [r2(b.x), r2(b.y), r2(b.z), r2(b.heading), ...(this.w.vui.sung.on ? [r2(this.w.d.view.pitch)] : [])];
    const say = { p, a: x ? 'xe' : player.chute ? 'du' : b.swim ? 'boi' : player.riding ? 'dap' : this.w.vui.sung.on ? (this.w.vui.sung.firing ? 'ban' : 'sung') : !b.grounded ? 'nhay' : '', r: this.seat || null, x: x ? [x.id, x.tint] : null, h: s.rong.hero, o: s.outfit, b: s.rong.tu.mac, t: s.rong.theo || null }, key = JSON.stringify(say);
    if (key !== this.sent || (this.slow += this.wait) > 2) { this.sent = key; this.slow = 0; this.push(say); }
  }
  update(dt: number, time: number) {
    const { input, player, view } = this.w.d;
    if (!this.typing && !this.w.busy && !this.w.vui.playing) for (let i = 0; i < 4; i++) if (input.hit(`Digit${i + 1}`)) this.gesture(i);
    if (!this.line) return;
    if (input.hit('Enter') && !this.typing && !this.w.busy) this.openChat();
    this.tell(dt); this.hear(); this.chase(dt);
    const now = performance.now() / 1000, p = player.pos;
    for (const f of this.friends.values()) {
      // Đoán trước một chút theo đà rồi trượt tới, nhờ vậy mạng chậm vẫn mượt.
      const age = Math.min(0.35, now - f.to.at), tx = f.to.x + f.to.vx * age, tz = f.to.z + f.to.vz * age, k = 1 - Math.exp(-11 * dt), ox = f.x, oz = f.z;
      f.x += (tx - f.x) * k; f.z += (tz - f.z) * k; f.y += (f.to.y - f.y) * k; f.ry += Math.atan2(Math.sin(f.to.ry - f.ry), Math.cos(f.to.ry - f.ry)) * k;
      const v = dt ? Math.hypot(f.x - ox, f.z - oz) / dt : 0, d = Math.hypot(f.x - p.x, f.z - p.z), look = f.person;
      f.v += (v - f.v) * Math.min(1, 8 * dt);
      const host = f.ride === this.me ? this.w.driving : this.friends.get(f.ride)?.xe ?? null;
      if (f.xe) {
        const b = f.xe.body; Object.assign(b, { x: f.x, y: f.y, z: f.z, heading: f.ry, v: f.v, pitch: b.pitch + (f.to.pitch - b.pitch) * k, roll: b.roll + Math.atan2(Math.sin(f.to.roll - b.roll), Math.cos(f.to.roll - b.roll)) * k, steer: f.to.steer });
        f.xe.solid(false); f.xe.draw(dt, time, 1);
        f.root.position.copy(f.xe.root.position); f.root.rotation.copy(f.xe.root.rotation);
      } else { f.root.position.set(f.x, f.y, f.z); f.root.rotation.set(0, f.ry, 0); }
      f.root.visible = d < 160; look.position.set(0, 0, 0); look.rotation.set(0, 0, 0);
      if (f.root.visible) {
        const e = now - f.emoteAt; f.phase += f.v * dt * (f.v > 6 ? 1.65 : 2.1);
        if (host) { this.place(host, f.root); look.visible = !!host.spec.seat; look.sit(0, 0.4); } else if (f.xe) { const s = f.xe.spec; look.visible = !!s.seat; if (s.seat) { look.position.set(...s.seat); look.rotation.x = s.pose === 'nam' ? 1.25 : 0; if (s.pose === 'lai') look.ride(s.hum ? 0 : f.phase * 0.4); else if (s.pose === 'ngoi') look.sit(0, 1); else if (s.pose === 'nam') look.pose(0, 0); else look.row(f.phase * 0.4, Math.min(1, f.v / 4)); } } else {
          look.visible = true;
          if (f.act === 'boi') { look.rotation.x = f.v > 0.5 ? 1.15 : 0; look.position.set(0, look.rotation.x * 0.95, -look.rotation.x * 0.7); look.swim(f.phase, f.v > 0.5); } else if (f.act === 'dap') look.ride(f.phase * 0.7); else if (e < 4 && f.v < 0.6) act(look, f.emoteId, e); else look.pose(f.phase, f.v > 0.4 ? (f.v > 6 ? 1 : 0.68) : 0, f.act === 'nhay' || f.act === 'du');
          const armed = f.act === 'sung' || f.act === 'ban';
          if (armed && !f.gun) { f.gun = soloMesh('sung-nuoc', f.color); f.gun.position.set(-0.1, 1.06, 0.42); f.root.add(f.gun); }
          if (f.gun) { f.gun.visible = armed; f.gun.rotation.x = f.to.pitch; }
          if (armed) { look.aim(f.to.pitch); if (f.act === 'ban' && f.root.visible) for (let k = Math.random() < dt * 40 ? 2 : 1; k > 0; k--) { const a = f.ry, c = Math.cos(f.to.pitch); this.w.vui.sung.shoot(V.set(f.x + Math.sin(a) * 0.9, f.y + 1.15, f.z + Math.cos(a) * 0.9), new T.Vector3(Math.sin(a) * c, 0.13 - Math.sin(f.to.pitch), Math.cos(a) * c), 21, 'ban'); } }
        }
        if (f.gun && (host || f.xe)) f.gun.visible = false;
      }
      if (f.pet) { f.pet.root.visible = f.root.visible && !f.xe && !host && d < 90 && f.act !== 'du' && f.y > -2; if (f.pet.root.visible) f.pet.follow(dt, time, { x: f.x, y: f.y, z: f.z, heading: f.ry }, this.w.d.world); }
      // Tên nổi trên đầu, kèm lời vừa nói.
      const say = now - f.saidAt < 7 ? f.said : '', label = `${this.hunt.it === f.id ? 'ĐANG ĐUỔI · ' : ''}${f.name}${say ? `: ${say}` : d > 60 ? ` · ${Math.round(d)} m` : ''}`;
      V.copy(f.root.position).setY(f.root.position.y + (f.xe && !host ? 3.2 : 2.35)).project(view.camera);
      const on = V.z < 1 && Math.abs(V.x) < 0.98 && Math.abs(V.y) < 0.95 && d < 420;
      f.tag.hidden = !on;
      if (on) { if (label !== f.tagText) { f.tagText = label; f.tag.textContent = label; } f.tag.style.transform = `translate(-50%, -100%) translate(${(((V.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - V.y) / 2) * innerHeight).toFixed(1)}px)`; f.tag.style.opacity = String(d < 90 || say ? 1 : 0.7); }
    }
    if (this.seat) {
      const f = this.friends.get(this.seat);
      if (!f?.xe) { this.getOff(); return; }
      const s = f.xe.spec, a = f.ry, back = s.seat ? -0.75 : 0;
      player.hold(f.x + Math.sin(a) * back, f.y + (s.seat ? s.seat[1] : 0.3), f.z + Math.cos(a) * back, a, true); player.root.visible = !!s.seat;
    }
  }
  private place(x: Xe, root: T.Group) { const s = x.spec.seat; root.position.copy(V.set(0, s ? s[1] : 0.3, s ? s[2] - 0.75 : 0).applyMatrix4(x.root.matrixWorld)); root.rotation.copy(x.root.rotation); }
}
function act(p: Person, i: number, t: number) { if (i === 0) { p.pose(0, 0); p.wave(t); } else p.dance(t * 2, i); }
