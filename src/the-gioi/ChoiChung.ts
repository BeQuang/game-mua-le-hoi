import * as T from 'three';
import { HALF } from '../data/the-gioi';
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
import { DO_VAT, TIM } from '../data/tron-tim';
import type { TinPk } from '../shared/the-thao';
import { THOI_TIET, type ThoiTietId } from '../data/thoi-tiet';
import { TEN_DOI } from './BongXe';
import { dungDo } from './TronTim';
import type { TinBida } from './QuanBida';
import type { BanCo } from './CuopCo';
import type { BanGhe } from './GheNgo';
import type { BanMa } from './NhaMaOngKe';
import { SAN_CO } from '../shared/cuop-co';
import type { MangBai, TinBai } from './TienLen';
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
  pet: ConThu | null; raw: string; ride: string; act: string; shot: number; gun: T.Object3D | null; chat: number; said: string; saidAt: number; emote: number; emoteId: number; emoteAt: number; dare: number; done: number; born: number;
  /** Trốn tìm: lượt đã tham gia, vai, món đồ đang giả. */
  /** Bowling hoặc cà kheo chung: trò, số cuộc, làn, và các số riêng của trò; lượt rủ cuối. */ hoi: { k: string; n: number; lan: number; a: number; b: number; c: number; nem: number[] }; ruHoi: number; /** Tin bóng pickleball cuối đã nhận. */ bongSo: number; tron: { n: number; vai: number; do: number }; ru: number; moi: boolean; /** Bóng đá xe: trận đang đá, đội, và gói trạng thái nếu là máy giữ trận. */ san: { n: number; doi: 0 | 1 }; ruSan: number; /** Lượt tranh quà đã rủ. */ ruQua: number; ruBida: number; /** Khu đất tự xây của bạn, dạng chuỗi. */ dat: string; /** Bàn Tiến lên đang ngồi, và lượt rủ cuối đã báo. */ bai: TinBai | null; ruBai: number; /** Trận Cướp Cờ: số trận, đội, số lần ướt, giọt trúng từng máy; và lượt rủ cuối đã báo. */ coTran: { n: number; doi: 0 | 1; ra: number; trung: number[] }; ruCo: number; /** Đua ghe ngo: cuộc nào, giây, quãng đường, giờ về đích, làn; và lượt rủ cuối đã báo. */ gheDua: { n: number; s: number; xong: number; lan: number }; ruGhe: number; /** Trong Nhà Ma: căn số mấy, hướng đèn, đang trốn, đang chạy, các lồng đèn đã lấy. */ nhaMa: { n: number; h: number; den: boolean; nap: boolean; chay: boolean; lay: number }; ruMa: number; bida?: TinBida | null; lop: T.Object3D | null; lopKey: number; troi: string;
}
const now0 = () => performance.now() / 1000;
interface Hunt { n: number; it: string }

/** Chơi chung: thấy bạn bè chạy nhảy, lái xe trong cùng thế giới; nhắn tin, đi nhờ xe, rủ đua, đuổi bắt. */
type KieuHoi = 'bw' | 'ck' | 'sf' | 'pk' | 'br' | 'nd' | 'tt' | 'll';
const RU_HOI: Record<KieuHoi, { ten: string; loi: (lan: number) => string; vao: string; cho: string }> = {
  bw: { ten: 'ném bowling', loi: (l) => `Bạn ném làn ${l}, mỗi người năm lượt, bảng điểm hiện chung.`, vao: 'Vào làn', cho: 'Nha Trang' },
  ck: { ten: 'đua cà kheo', loi: (l) => `Bạn đi làn ${l}. A bước trái, D bước phải, nghiêng bên nào bước bên đó.`, vao: 'Lên cà kheo', cho: 'Bãi Hội Xuân' },
  sf: { ten: 'chạy trốn Bạo Chúa', loi: (l) => `Xe số ${l} trong đoàn safari. Bạo Chúa chỉ rượt chiếc chạy cuối!`, vao: 'Nhảy lên xe', cho: 'Cúc Phương' },
  pk: { ten: 'đấu pickleball', loi: () => 'Một chọi một, ai tới bảy điểm trước thì thắng. Người rủ giao bóng trước.', vao: 'Vào sân', cho: 'Đảo Cát Bà' },
  nd: { ten: 'nhảy dù', loi: (l) => `Bạn nhảy thứ ${l}. Cả nhóm rơi cùng lúc, ai đáp gần tâm bia hơn thì thắng.`, vao: 'Lên máy bay', cho: 'cửa máy bay' },
  ll: { ten: 'thi lái liều', loi: (l) => `Xe số ${l}, 75 giây. Trôi bánh, lách xe, bay xa khắp nơi, ai nhiều điểm hơn thì thắng.`, vao: 'Lên xe', cho: 'Sân bay Tân Sơn Nhất' },
  tt: { ten: 'trượt tuyết', loi: (l) => `Bạn xuất phát ở vệt số ${l}. Qua cổng, nhào lộn, về đích, ai cao điểm hơn thì thắng.`, vao: 'Lên ván', cho: 'Đường Trượt Mây' },
  br: { ten: 'thi ném ba điểm', loi: (l) => `Bạn là tay ném số ${l}, hai mươi quả trong sáu mươi giây.`, vao: 'Vào sân', cho: 'Đảo Cát Bà' },
};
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
  private troi = '';
  private troiAt = 0;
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
    const tron = this.w.vui.tron.ban, can = tron ? TIM.trung : 9;
    for (const f of this.friends.values()) if (!this.w.vui.co.cungDoi(f.id) && (!tron || (f.tron.n === tron.n && f.tron.vai === 1)) && Math.hypot(p.x - f.x, p.z - f.z) < (f.xe ? 1.5 : 0.5) && p.y > f.y - 0.1 && p.y < f.y + 2) {
      const n = (this.soak.get(f.id) ?? 0) + 1;
      this.soak.set(f.id, n % can);
      if (n >= can) { this.hits++; if (tron) tron.thay++; this.push({ s: [++this.shots, f.id] }); this.w.d.sound.good(); }
      return true;
    }
    return false;
  }
  get count() { return this.friends.size; }
  /** Bạn bè đang đứng đâu. */
  cho() { return [...this.friends.values()].map((f) => ({ x: f.x, y: f.y, z: f.z })); }
  hud(): string | null {
    if (this.seat) return `Đang đi nhờ xe ${this.friends.get(this.seat)?.name ?? ''} · bấm E để xuống`;
    if (!this.hunt.it) return null;
    const f = this.friends.get(this.hunt.it);
    return this.hunt.it === this.me ? 'Đuổi bắt · BẠN là người đuổi! Chạm vào ai đó đi' : `Đuổi bắt · ${f?.name ?? 'Ai đó'} đang đuổi · bạn trốn được ${clockText(this.lasted)}`;
  }
  /** Đang giả làm đồ vật thì không hiện tên, không hiện trên bản đồ. */
  private an(f: Friend) { const b = this.w.vui.tron.ban; return !!b && f.tron.n === b.n && f.tron.vai === 1; }
  marks() { return [...this.friends.values()].filter((f) => !this.an(f)).map((f) => ({ x: f.x, z: f.z, kind: 'ban-be' as const, name: f.name, color: this.hunt.it === f.id ? '#ff3b30' : f.color })); }

  // ----- Vào phòng, ra phòng, bảng điều khiển -----
  open() {
    if (!this.line) { const f = $('join'); f.hidden = false; $<HTMLInputElement>('joinname').value = this.name; $<HTMLInputElement>('joinroom').value = this.room; $('joinnote').textContent = 'Ai đặt cùng tên phòng thì vào cùng một thế giới. Bạn bè sẽ thấy tên, nhân vật và chỗ bạn đang đứng.'; $('joinname').focus(); return; }
    const w = this.w, list = [...this.friends.values()], p = w.d.player.pos;
    w.picker(`Phòng "${this.room}"`, list.length ? `Có ${list.length + 1} người. Enter để nhắn tin, phím 1 tới 4 để làm động tác.` : 'Chưa có ai khác. Mở game trên máy khác rồi vào cùng tên phòng.', [
      ...list.map((f) => ({ text: f.name, note: `${f.xe ? f.xe.spec.name : 'Đi bộ'} · cách ${Math.round(Math.hypot(f.x - p.x, f.z - p.z))} m`, tag: 'Tới chỗ bạn', act: () => { w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc, xong rồi hãy đi.'); w.fade(`Tới chỗ ${f.name}`, () => w.warp(f.x + 2, f.z + 2, 0, f.y + 1)); } })),
      { text: 'Rủ cả phòng đua', note: 'Chọn đường đua, mọi người cùng xuất phát', tag: 'Chọn', off: !list.length, act: () => w.picker('Rủ đua ở đâu?', 'Ai nhận lời sẽ được đưa tới vạch xuất phát.', RACES.map((r) => ({ text: r.name, note: r.note, tag: 'Rủ', act: () => { w.closePicker(); this.dare = { n: this.dare.n + 1, race: r.id }; this.push({ d: [this.dare.n, r.id] }); this.go(r.id); } }))) },
      this.hunt.it ? { text: 'Dừng chơi đuổi bắt', tag: 'Dừng', act: () => { this.setHunt({ n: this.hunt.n + 1, it: '' }); w.closePicker(); } } : { text: 'Chơi đuổi bắt', note: 'Một người đuổi, chạm trúng ai thì tới lượt người đó', tag: 'Bắt đầu', off: !list.length, act: () => { this.setHunt({ n: this.hunt.n + 1, it: pick([this.me, ...list.map((f) => f.id)]) }); w.closePicker(); } },
      this.w.vui.tron.ban ? { text: 'Nghỉ trốn tìm', tag: 'Nghỉ', act: () => { this.w.vui.tron.thoat(); this.tronTell(); w.closePicker(); } } : { text: 'Trốn tìm biến hình', note: 'Ở Bãi Rơm: người trốn biến thành đồ vật, người tìm cầm súng nước', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.tronRu(); } },
      { text: 'Nhà Ma Ông Kẹ', note: 'Chung một căn nhà tối, tìm sáu lồng đèn', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.maRu(); } },
      { text: 'Nhảy dù', note: 'Ba người rơi cùng lúc từ 400 mét, đua đáp trúng bia', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('nd'); } },
      { text: 'Trượt tuyết Đường Trượt Mây', note: 'Ba ván cùng lao từ Mẫu Sơn xuống Làng Noel', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('tt'); } },
      { text: 'Thi lái liều', note: 'Ba xe, 75 giây trôi bánh khắp thành phố', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('ll'); } },
      { text: 'Đấu pickleball', note: 'Một chọi một ở Đảo Cát Bà, tới bảy điểm', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); if (list.length < 2) this.hoiRu('pk'); else w.picker('Rủ ai ra sân?', 'Sân chỉ đủ hai người, mấy bạn kia đứng coi.', [...this.friends.values()].map((f) => ({ text: f.name, tag: 'Rủ', act: () => { w.closePicker(); this.hoiRu('pk', f.id); } }))); } }, { text: 'Thi ném bóng rổ ba điểm', note: 'Ba tay ném một sân, sáu mươi giây, bảng điểm chung', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('br'); } },
      { text: 'Ném bowling', note: 'Ba làn ở Nha Trang, ném cùng lúc, bảng điểm chung', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('bw'); } }, { text: 'Safari chạy trốn Bạo Chúa', note: 'Đoàn ba xe jeep, Bạo Chúa rượt chiếc chạy cuối', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('sf'); } }, { text: 'Đua cà kheo', note: 'Ba làn ở Bãi Hội Xuân, xuất phát cùng tiếng cồng', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.hoiRu('ck'); } },
      { text: 'Đua ghe ngo', note: 'Bốn làn, gõ trống giữ nhịp chèo', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.gheRu(); } },
      { text: 'Cướp Cờ súng nước', note: 'Bốn đấu bốn, chung đội đấu với máy', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.coRu(false); } }, { text: 'Cướp Cờ, chia hai đội', note: 'Bạn bè đấu nhau, thiếu người thì máy thế', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.coRu(true); } },
      { text: 'Đánh Tiến lên', note: 'Bốn ghế, thiếu người thì máy ngồi thế', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.getOff(); w.vui.bai.ru(); } },
      { text: 'Bóng đá xe', note: 'Chia hai đội, thiếu người thì máy đá thay', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.bongRu(); } },
      { text: 'Tranh Quà Noel', note: 'Hứng quà từ xe tuần lộc, ai nhiều hơn thì thắng', tag: 'Rủ', off: !list.length, act: () => { w.closePicker(); this.quaRu(); } },
      ...list.map((f) => ({ text: `Đánh bida với ${f.name}`, note: 'Lỗ tám bóng ở Quán Bida Cô Ba', tag: 'Rủ', act: () => { w.closePicker(); this.bidaRu(f); } })),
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
    this.line?.leave(); this.line = null; this.datKey = ''; this.getOff();
    for (const f of [...this.friends.values()]) this.drop(f);
    this.w.vui.tron.thoat(); if (this.w.vui.qua.luot?.chung) this.w.vui.qua.thoat(); if (this.w.vui.bong.ban) this.w.vui.bong.ra(); this.w.vui.lut.chung = null;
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
  // ----- Trốn tìm biến hình: người rủ chọn ngẫu nhiên ai đi tìm, ai nhận lời thì vào -----
  private tronRu() {
    const ids = [this.me, ...this.friends.keys()], it = pick(ids), n = Math.max(this.w.vui.tron.daChoi, ...[...this.friends.values()].map((f) => f.tron.n)) + 1;
    this.push({ m: [n, it] }); this.w.vui.tron.vao(n, it, it === this.me); this.tronTell();
  }
  private tronTell() { const b = this.w.vui.tron.ban; this.push({ k: b ? [b.n, b.vai, b.do] : [this.w.vui.tron.daChoi, 0, 0] }); }
  private tronKey = '';
  private tron() {
    const t = this.w.vui.tron, b = t.ban, key = b ? `${b.n}.${b.vai}.${b.do}` : '';
    if (key !== this.tronKey) { this.tronKey = key; this.tronTell(); }
    if (!b || b.t < TIM.tron + 2) return;
    const all = [...this.friends.values()].filter((f) => f.tron.n === b.n && f.tron.vai), tron = all.filter((f) => f.tron.vai === 1).length + +(b.vai === 1), tim = all.some((f) => f.tron.vai > 1) || b.vai > 1;
    if (!tron) t.het('Tìm ra hết rồi! Người tìm thắng'); else if (!tim) { if (all.every((f) => f.id > this.me)) t.thanhTim(); } else if (b.t > TIM.tron + TIM.san) t.het(`Hết giờ! Còn ${tron} người chưa bị tìm ra`);
  }
  // ----- Bóng đá xe: người rủ là máy giữ trận, tính bóng và bàn thắng; mỗi máy tự lái xe mình -----
  private goiCu = '';
  private sanKey = '';
  private goiSo = 0;
  bongRu() {
    const sb = this.w.vui.bong, ids = [this.me, ...this.friends.keys()], n = Math.max(sb.daChoi, ...[...this.friends.values()].map((f) => f.san.n)) + 1;
    if (!this.me || sb.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.');
    this.getOff(); if (this.w.driving) this.w.leave(); sb.vaoChung(n, this.me, 0, this.me); this.push({ z: [n, ids], u: [n, 0] });
  }
  private san() {
    const sb = this.w.vui.bong, b = sb.ban, key = b ? `${b.n}.${b.doi}` : '';
    if (key !== this.sanKey) { this.sanKey = key; this.push(b ? { u: [b.n, b.doi] } : { u: [0, 0], q: null }); }
    if (!b) return;
    if (b.chu !== this.me && this.friends.get(b.chu)?.san.n !== b.n) { if ((this.vang += 1 / 60) > 4) { this.vang = 0; sb.ra(); this.w.d.ui.toast('Người giữ trận rời sân rồi. Hẹn trận sau!', 4); return; } } else this.vang = 0;
    sb.banBe([...this.friends.values()].filter((f) => f.san.n === b.n).map((f) => ({ id: f.id, doi: f.san.doi, x: f.x, y: f.y, z: f.z, h: f.ry, v: f.xe ? f.v : 0, vx: f.to.vx, vz: f.to.vz })));
  }
  private vang = 0;
  // ----- Tranh Quà Noel: quà rơi tính từ số lượt, mỗi máy chỉ gửi giây, điểm và quà đã nhặt -----
  private quaTre = 0;
  private quaSo = 0;
  private quaRu() {
    const q = this.w.vui.qua; if (q.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.');
    this.getOff(); q.vao(Math.max(q.daChoi, ...[...this.friends.values()].map((f) => f.ruQua)) + 1 + Math.floor(Math.random() * 9), true, -8);
  }
  private tranhQua(dt: number) {
    if ((this.quaTre -= dt) > 0) return; this.quaTre = 0.25;
    const g = this.w.vui.qua.goi; if (g) this.push({ hl: [...g, ++this.quaSo] }); else if (this.quaSo) { this.quaSo = 0; this.push({ hl: null }); }
  }
  // ----- Bida: mỗi máy tự tính bi lăn, chỉ gửi góc và sức của cú đánh; bàn lệch thì theo người rủ -----
  private bidaKey = '';
  private bidaRu(f: Friend) {
    const q = this.w.vui.bida; if (q.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.');
    this.getOff(); q.vaoChung(Math.max(q.daChoi, ...[...this.friends.values()].map((o) => o.ruBida)) + 1 + Math.floor(Math.random() * 9), 0, f.name); this.bidaMoi = f.id;
  }
  private bidaMoi = '';
  private datKey = '';
  dats() { return [...this.friends.values()].map((f) => ({ id: f.id, ten: f.name, dat: f.dat })); }
  /** Khu đất vừa đổi thì gửi lại cả bản vẽ, tối đa chưa tới một nghìn ký tự. */
  private datTell() { const k = this.w.state.rong.dat; if (k !== this.datKey) { this.datKey = k; this.push({ dt: k }); } }
  // ----- Nhà Ma: cùng số nhà thì cùng vách; máy của người rủ giữ lũ ma, mỗi người gửi hướng đèn và lồng đèn mình lấy -----
  private maTre = 0; private maKey = ''; private maSo = 0; private maCu = '';
  maRu() { const q = this.w.vui.ma, ids = [this.me, ...this.friends.keys()].slice(0, 8), n = Math.max(q.daChoi, ...[...this.friends.values()].map((f) => f.ruMa)) + 1 + Math.floor(Math.random() * 9); if (!this.me || q.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.'); this.getOff(); q.vao(n, ''); if (q.busy) this.push({ mr: [n, ids] }); }
  maBan(): BanMa[] { const v = this.w.vui.ma.van; return v ? [...this.friends.values()].filter((f) => f.nhaMa.n === v.n).map((f) => ({ id: f.id, ten: f.name, x: f.x, z: f.z, h: f.nhaMa.h, den: f.nhaMa.den, nap: f.nhaMa.nap, chay: f.nhaMa.chay, lay: f.nhaMa.lay })) : []; }
  private maTell(dt: number) {
    if ((this.maTre -= dt) > 0) return; this.maTre = 0.12; const q = this.w.vui.ma, tin = q.tin, key = JSON.stringify(tin); if (key !== this.maKey) { this.maKey = key; this.push({ ma: tin, ...(tin ? {} : { mg: null }) }); }
    const g = q.goi; if (g && this.maBan().length) this.push({ mg: [q.van!.n, ++this.maSo, g] });
  }
  private maHear(f: Friend, d: Record<string, unknown>, name: string) {
    const c = arr(d.ma), q = this.w.vui.ma; f.nhaMa = { n: num(c[0], 0, 1e9), h: num(c[1], -999, 999), den: c[2] === 1, nap: c[3] === 1, chay: c[4] === 1, lay: Math.round(num(c[5], 0, 63)) };
    const g = arr(d.mg); if (q.van?.chu === f.id && g[0] === q.van.n) { const k = `${g[0]}.${g[1]}`; if (k !== this.maCu) { this.maCu = k; q.nghe(g[2]); } }
    const [rn, ids] = arr(d.mr), n = num(rn, 0, 1e9); if (n <= f.ruMa) return; f.ruMa = n; if (n <= q.daChoi || !arr(ids).includes(this.me) || !f.moi || q.busy) return;
    this.w.d.sound.horn(); this.w.picker(`${name} rủ vào Nhà Ma Ông Kẹ!`, 'Cả nhóm chung một căn nhà, tìm đủ sáu lồng đèn rồi chạy ra.', [{ text: 'Vào nhà ma', note: 'Bạn được đưa tới tận cửa', tag: 'Vào', act: () => { this.w.closePicker(); if (f.nhaMa.n !== n) return this.w.d.ui.toast('Lượt đó xong rồi, đợi lượt sau nhé.'); if (this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào.'); this.getOff(); q.vao(n, f.id); } }, { text: 'Thôi, sợ lắm', tag: 'Thôi', act: () => this.w.closePicker() }]);
  }
  // ----- Bowling và đua cà kheo: ba làn, mỗi máy tự chơi làn của mình rồi gửi điểm hoặc quãng đường -----
  private hoiTre = 0; private hoiKey = '';
  private hoiO(k: string) { const v = this.w.vui; return k === 'bw' ? v.den : k === 'sf' ? v.long : k === 'pk' || k === 'br' ? v.the : k === 'nd' ? v.dud : k === 'tt' ? v.tuyet : k === 'll' ? v.lieu : v.xuan; }
  private hoiVao(k: KieuHoi, n: number, lan: number, qua: number) { const v = this.w.vui; if (k === 'pk') v.the.vaoChungPk(n, lan); else if (k === 'br') v.the.vaoChungRo(n, lan, qua); else (k === 'bw' ? v.den : k === 'sf' ? v.long : k === 'nd' ? v.dud : k === 'tt' ? v.tuyet : k === 'll' ? v.lieu : v.xuan).vaoChung(n, lan, qua); }
  /** Gửi cú đánh pickleball: số cuộc, thứ tự tin, tỉ số, rồi bóng lúc rời vợt hoặc ai ăn điểm. */
  private bongSo = 0;
  guiBong(n: number, t: TinPk) { const r = (x: number) => Math.round(x * 1000) / 1000, b = t.bong; this.push({ pv: [n, ++this.bongSo, t.diem[0], t.diem[1], t.thang, b ? [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r) : 0] }); }
  private bongHear(f: Friend, a: unknown[]) { const so = num(a[1], 0, 1e9); if (so <= f.bongSo) return; f.bongSo = so; const b = arr(a[5]), x = (i: number, m: number) => num(b[i], -m, m); this.w.vui.the.nhanBong(num(a[0], 0, 1e9), { diem: [Math.round(num(a[2], 0, 7)), Math.round(num(a[3], 0, 7))], thang: a[4] === 1 ? 1 : 0, bong: b.length === 6 ? { x: x(0, 12), y: num(b[1], 0, 6), z: x(2, 14), vx: x(3, 30), vy: x(4, 30), vz: x(5, 30) } : null }); }
  hoiRu(k: KieuHoi, ai?: string) {
    const v = this.w.vui, q = this.hoiO(k), ids = [this.me, ...(ai ? [ai] : this.friends.keys())].slice(0, k === 'pk' ? 2 : 3), n = Math.max(v.lieu.daChoi, v.tuyet.daChoi, v.dud.daChoi, v.the.daChoi, v.den.daChoi, v.xuan.daChoi, v.long.daChoi, ...[...this.friends.values()].map((f) => f.ruHoi)) + 1 + Math.floor(Math.random() * 9); if (!this.me || q.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.');
    this.getOff(); this.hoiVao(k, n, 0, 0); if (q.chung) this.push({ hr: [n, ids, k] });
  }
  /** Bạn bè đang chơi cùng cuộc số `n` của trò `k`. */
  hoiBan(k: KieuHoi, n: number) { return [...this.friends.values()].filter((f) => f.hoi.k === k && f.hoi.n === n).map((f) => ({ ten: f.name, person: f.person, ...f.hoi })); }
  private hoiTell(dt: number) { if ((this.hoiTre -= dt) > 0) return; this.hoiTre = 0.16; const v = this.w.vui, tin = v.den.goi() ?? v.xuan.goi() ?? v.long.goi() ?? v.the.goi() ?? v.dud.goi() ?? v.tuyet.goi() ?? v.lieu.goi(), key = JSON.stringify(tin); if (key !== this.hoiKey) { this.hoiKey = key; this.push({ hn: tin }); } }
  private hoiHear(f: Friend, d: Record<string, unknown>, name: string) {
    const t = arr(d.hn); f.hoi = { k: text(t[0], 2), n: num(t[1], 0, 1e9), lan: Math.round(num(t[2], 0, 2)), a: num(t[3], -20, 99999), b: num(t[4], 0, 9999), c: num(t[5], 0, 9999), nem: arr(t[6]).slice(0, 12).map((x) => Math.round(num(x, 0, 10))) }; const v = this.w.vui; if (f.hoi.k === 'ck') v.xuan.khop(f.hoi.n, f.hoi.a);
    const [rn, ids, k0] = arr(d.hr), k = (typeof k0 === 'string' && Object.hasOwn(RU_HOI, k0) ? k0 : 'ck') as KieuHoi, m = num(rn, 0, 1e9); if (m <= f.ruHoi) return; f.ruHoi = m; const q = this.hoiO(k), lan = arr(ids).slice(0, 3).indexOf(this.me); if (m <= q.daChoi || lan < 1 || !f.moi || q.busy) return; const at = now0(); this.w.d.sound.horn(); const r = RU_HOI[k];
    this.w.picker(`${name} rủ ${r.ten}!`, r.loi(lan + 1), [{ text: r.vao, note: `Bạn được đưa tới ${r.cho}`, tag: 'Vào', act: () => { this.w.closePicker(); const qua = now0() - at; if (f.hoi.n !== m || (k !== 'bw' && k !== 'pk' && qua > (k === 'br' || k === 'nd' || k === 'tt' || k === 'll' ? 8.5 : 14))) return this.w.d.ui.toast('Cuộc đó bắt đầu rồi, đợi cuộc sau nhé.'); if (this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào.'); this.getOff(); this.hoiVao(k, m, lan, qua); } }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]);
  }
  // ----- Đua ghe ngo: mỗi máy chèo ghe của mình, chỉ gửi giây, quãng đường và giờ về đích -----
  private gheTre = 0; private gheKey = '';
  gheRu() { const q = this.w.vui.ngo, ids = [this.me, ...this.friends.keys()].slice(0, 4), n = Math.max(q.daChoi, ...[...this.friends.values()].map((f) => f.ruGhe)) + 1 + Math.floor(Math.random() * 9); if (!this.me || q.busy || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.'); this.getOff(); q.vao(n, 0, true, -9); if (q.busy) this.push({ gr: [n, ids] }); }
  gheBan(): BanGhe[] { const v = this.w.vui.ngo.van; return v?.chung ? [...this.friends.values()].filter((f) => f.gheDua.n === v.n).map((f) => ({ id: f.id, ten: f.name, lan: f.gheDua.lan, s: f.gheDua.s, xong: f.gheDua.xong })) : []; }
  private gheTell(dt: number) { if ((this.gheTre -= dt) > 0) return; this.gheTre = 0.16; const v = this.w.vui.ngo.van, r = (x: number) => Math.round(x * 100) / 100, tin = v?.chung ? [v.n, r(v.t), r(v.s), r(v.xong), v.lan] : null, key = JSON.stringify(tin); if (key !== this.gheKey) { this.gheKey = key; this.push({ gn: tin }); } }
  private gheHear(f: Friend, d: Record<string, unknown>, name: string) {
    const c = arr(d.gn), n = num(c[0], 0, 1e9), t = num(c[1], -20, 200), q = this.w.vui.ngo, v = q.van; f.gheDua = { n, s: num(c[2], 0, 260), xong: num(c[3], 0, 200), lan: Math.round(num(c[4], 0, 3)) }; if (v?.chung && v.n === n && t < 2 && t > v.t + 0.25) v.t = t;
    const [rn, ids] = arr(d.gr), m = num(rn, 0, 1e9); if (m <= f.ruGhe) return; f.ruGhe = m; const lan = arr(ids).slice(0, 4).indexOf(this.me); if (m <= q.daChoi || lan < 1 || !f.moi || q.busy) return; const at = now0();
    this.w.d.sound.horn(); this.w.picker(`${name} rủ đua ghe ngo!`, `Bạn chèo làn ${lan + 1}. Gõ A trái, D phải đúng nhịp trống.`, [{ text: 'Xuống ghe', note: 'Bạn được đưa tới bến sau đình làng', tag: 'Vào', act: () => { this.w.closePicker(); const t = -9 + now0() - at; if (t > 12 || f.gheDua.n !== m) return this.w.d.ui.toast('Ghe rời bến rồi, đợi cuộc sau nhé.'); if (this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy đua.'); this.getOff(); q.vao(m, lan, true, t); } }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]);
  }
  // ----- Cướp Cờ: máy của người rủ giữ trận, mỗi người gửi đội, số lần bị ướt và số giọt bắn trúng từng máy -----
  private coKey = ''; private coTre = 0; private coSo = 0; private coCu = '';
  /** Rủ cả phòng vào trận; `chia` là chia hai đội, không thì chung đội Ớt. */
  coRu(chia: boolean) {
    const q = this.w.vui.co, ids = [this.me, ...this.friends.keys()], n = Math.max(q.daChoi, ...[...this.friends.values()].map((f) => f.ruCo)) + 1 + Math.floor(Math.random() * 9);
    if (!this.me || q.on || this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy rủ.'); this.getOff(); q.vao(n, '', 0, this.me); if (q.on) this.push({ cr: [n, ids, chia ? 1 : 0] });
  }
  coBan(): BanCo[] { const b = this.w.vui.co.ban; return b ? [...this.friends.values()].filter((f) => f.coTran.n === b.n && f.coTran.n).map((f) => ({ id: f.id, ten: f.name, doi: f.coTran.doi, x: f.x - SAN_CO.x, z: f.z - SAN_CO.z, h: f.ry, ra: f.coTran.ra, trung: f.coTran.trung })) : []; }
  private coTell(dt: number) {
    if ((this.coTre -= dt) > 0) return; this.coTre = 0.11; const b = this.w.vui.co.ban, tin = b ? [b.n, b.doi, b.ra, b.trung] : null, key = JSON.stringify(tin); if (key !== this.coKey) { this.coKey = key; this.push({ ct: tin, ...(b ? {} : { cq: null }) }); }
    const g = this.w.vui.co.goi; if (g && this.friends.size) this.push({ cq: [b!.n, ++this.coSo, g] });
  }
  private coHear(f: Friend, d: Record<string, unknown>, name: string) {
    const c = arr(d.ct), q = this.w.vui.co; f.coTran = { n: num(c[0], 0, 1e9), doi: c[1] === 1 ? 1 : 0, ra: num(c[2], 0, 9999), trung: Array.from({ length: 8 }, (_, i) => num(arr(c[3])[i], 0, 1e7)) };
    const g = arr(d.cq); if (q.ban?.chu === f.id && g[0] === q.ban.n) { const k = `${g[0]}.${g[1]}`; if (k !== this.coCu) { this.coCu = k; q.nghe(arr(g[2])); } }
    const [rn, ids, chia] = arr(d.cr), n = num(rn, 0, 1e9); if (n <= f.ruCo) return; f.ruCo = n; const i = arr(ids).slice(0, 24).indexOf(this.me); if (n <= q.daChoi || i < 0 || !f.moi || q.on) return; const doi = chia === 1 ? ((i % 2) as 0 | 1) : 0;
    this.w.d.sound.horn(); this.w.picker(`${name} rủ Cướp Cờ súng nước!`, chia === 1 ? `Chia hai đội, bạn ở đội ${doi ? 'Biển' : 'Ớt'}.` : 'Cả nhóm chung đội Ớt, đấu với máy.', [{ text: 'Vào sân', note: 'Bạn được đưa tới Công viên Té Nước', tag: 'Vào', act: () => { this.w.closePicker(); if (f.coTran.n !== n) return this.w.d.ui.toast('Trận đó xong rồi, đợi trận sau nhé.'); if (this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào sân.'); this.getOff(); q.vao(n, f.id, doi, this.me); } }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]);
  }
  // ----- Tiến lên: mỗi máy tự chia bài theo cùng hạt giống, chỉ gửi nước đánh -----
  bai(): MangBai | null { return this.line ? { me: this.me, ten: this.name, ban: [...this.friends.values()].map((f) => ({ id: f.id, ten: f.name, tin: f.bai })), gui: (t) => this.push({ tl: t }) } : null; }
  private baiHear(f: Friend, v: unknown, name: string) {
    const t = v && typeof v === 'object' ? (v as Record<string, unknown>) : null, n = t ? Math.round(num(t.n, 0, 1e9)) : 0, q = this.w.vui.bai;
    f.bai = t && n ? { n, v: Math.round(num(t.v, 0, 9999)), hat: Math.round(num(t.hat, 0, 2.1e9)), dau: Math.round(num(t.dau, -1, 3)), ghe: arr(t.ghe).slice(0, 4).map((x) => text(x, 40)), nuoc: arr(t.nuoc).slice(0, 80).map((x) => (typeof x === 'string' && /^[0-9.]{0,40}$/.test(x) ? x : '')), dong: false } : null;
    if (n <= f.ruBai) return; f.ruBai = n; if (!f.bai || f.bai.v || !f.bai.ghe.length || n <= q.daChoi || !f.moi || q.busy) return;
    this.w.d.sound.horn(); this.w.picker(`${name} rủ đánh Tiến lên!`, 'Chiếu bài ở Hội Chợ Đêm, chơi lấy điểm cho vui.', [{ text: 'Vào bàn', note: 'Bạn được đưa tới hội chợ', tag: 'Vào', act: () => { this.w.closePicker(); if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.getOff(); q.nhanLoi(n, f.id, name); } }, { text: 'Để sau', tag: 'Thôi', act: () => this.w.closePicker() }]);
  }
  private bidaTell() {
    const q = this.w.vui.bida, g = q.goi(), tin = g ? [...g, this.bidaMoi] : null, key = JSON.stringify(tin); if (key !== this.bidaKey) { this.bidaKey = key; this.push({ bd: tin }); }
    if (q.ban && ![...this.friends.values()].some((f) => f.bida?.n === q.ban!.n)) q.nghe(null);
  }
  private bidaHear(f: Friend, a: unknown[], name: string) {
    const q = this.w.vui.bida, n = num(a[0], 0, 1e9), vai = a[1] === 1 ? 1 : 0, cu = arr(a[6]), bi = arr(a[5]);
    f.bida = n ? { n, vai, so: Math.round(num(a[2], -1, 999)), luot: a[3] === 1 ? 1 : 0, nhom: Math.round(num(a[4], 0, 2)), bi: bi.length === 32 ? bi.map((v) => num(v, -2, 9)) : [], cu: cu.length === 3 ? [Math.round(num(cu[0], 0, 999)), num(cu[1], -99, 99), num(cu[2], 0, 1)] : null } : null;
    if (f.bida && q.ban?.n === n && vai !== q.ban.vai) q.nghe(f.bida);
    if (n > f.ruBida) { f.ruBida = n; if (n > q.daChoi && f.moi && vai === 0 && text(a[7], 40) === this.me && !q.busy) { this.w.d.sound.horn(); this.w.picker(`${name} rủ đánh bida!`, 'Lỗ tám bóng ở Quán Bida Cô Ba. Người rủ phá bàn trước.', [{ text: 'Vào bàn', note: 'Bạn được đưa tới quán', tag: 'Vào', act: () => { this.w.closePicker(); if (this.w.busyNow) return this.w.d.ui.toast('Làm xong việc đang dở đã nhé.'); this.getOff(); this.bidaMoi = ''; q.vaoChung(n, 1, name); } }, { text: 'Để sau', tag: 'Thôi', act: () => this.w.closePicker() }]); } }
  }
  // ----- Cùng giờ, cùng trời: người vào phòng sớm nhất giữ nhịp -----
  private nhip(dt: number) {
    const all = [...this.friends.values()], lead = all.filter((f) => f.born < this.born || (f.born === this.born && f.id < this.me)).sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1))[0], { state, troi, vui } = this.w;
    if (!lead) {
      vui.lut.chung = null;
      if ((this.troiAt -= dt) > 0 || !all.length) return;
      this.troiAt = 3; this.push({ w: [Math.round(state.village.clock * 100) / 100, troi.hold ?? troi.now, +(vui.lut.on || vui.lut.noi)] }); return;
    }
    if (!lead.troi || lead.troi === this.troi) return;
    this.troi = lead.troi; const [c, q, lut] = lead.troi.split(','), clock = num(+c, 0, 23.99), off = Math.abs(clock - state.village.clock);
    if (Math.min(off, 24 - off) > 0.2 && !state.village.gaming) state.village.clock = clock;
    if (THOI_TIET.some((x) => x.id === q) && !this.w.truyen.weather && !vui.lut.on) { if (troi.now !== q) troi.set(q as ThoiTietId, 6); }
    vui.lut.chung = lut === '1';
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
  private drop(f: Friend) { this.w.vui.qua.roi(f.id); f.pet?.root.removeFromParent(); f.person.dispose(); f.root.removeFromParent(); f.tag.remove(); if (f.xe) this.w.xe.remove(f.xe); if (this.seat === f.id) this.getOff(); this.friends.delete(f.id); }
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
        const x = num(p[0], -HALF, HALF), y = num(p[1], -30, 2400), z = num(p[2], -HALF, HALF), ry = num(p[3], -99, 99);
        let h = 0; for (const c of q.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const root = new T.Group(), person = new Person(lookOf('ba-ba')); root.add(person); this.group.add(root);
        f = { id: q.id, name, color: COLOR[h % COLOR.length], person, root, look: '', xe: null, xeKey: '', tag, tagText: '', x, y, z, ry, v: 0, way: 'bo', phase: 0, to: { x, y, z, ry, vx: 0, vz: 0, at: 0, pitch: 0, roll: 0, steer: 0 }, pet: null, raw: '', ride: '', act: '', gun: null, shot: num(arr(d.s)[0], 0, 1e9), chat: num(arr(d.c)[0], 0, 1e9), said: '', saidAt: -99, emote: num(arr(d.e)[0], 0, 1e9), emoteId: 0, emoteAt: -99, dare: num(arr(d.d)[0], 0, 1e9), done: num(arr(d.f)[0], 0, 1e9), born: 0, hoi: { k: '', n: 0, lan: 0, a: 0, b: 0, c: 0, nem: [] }, ruHoi: num(arr(d.hr)[0], 0, 1e9), bongSo: num(arr(d.pv)[1], 0, 1e9), tron: { n: 0, vai: 0, do: 0 }, ru: 0, moi: false, san: { n: 0, doi: 0 }, ruSan: 0, ruQua: 0, ruBida: num(arr(d.bd)[0], 0, 1e9), dat: '', bai: null, coTran: { n: 0, doi: 0, ra: 0, trung: [] }, ruCo: num(arr(d.cr)[0], 0, 1e9), gheDua: { n: 0, s: 0, xong: 0, lan: 0 }, ruGhe: num(arr(d.gr)[0], 0, 1e9), nhaMa: { n: 0, h: 0, den: false, nap: false, chay: false, lay: 0 }, ruMa: num(arr(d.mr)[0], 0, 1e9), ruBai: num((d.tl as TinBai | undefined)?.n, 0, 1e9), lop: null, lopKey: -1, troi: '' };
        tag.style.color = f.color; this.friends.set(q.id, f);
        sound.good(); ui.toast(`${name} vào chơi cùng!`, 3);
      }
      this.read(f, d, p, name);
    }
    for (const f of [...this.friends.values()]) if (!here.has(f.id)) { ui.toast(`${f.name} rời phòng rồi.`, 3); this.drop(f); }
  }
  private read(f: Friend, d: Record<string, unknown>, p: unknown[], name: string) {
    const { sound } = this.w.d;
    f.name = name; f.born = num(d.j, 0, 1e14, 1e14); f.troi = arr(d.w).slice(0, 3).join(',');
    const [tn, tv, td] = arr(d.k); f.tron = { n: num(tn, 0, 1e9), vai: Math.round(num(tv, 0, 3)), do: Math.round(num(td, 0, DO_VAT.length - 1)) };
    const [mn, mi] = arr(d.m), tim = text(mi, 40), ru = num(mn, 0, 1e9);
    if (ru > f.ru) {
      f.ru = ru;
      if (ru > this.w.vui.tron.daChoi && f.moi && !this.w.vui.tron.ban) { sound.horn(); const at = now0(); this.w.picker(`${f.name} rủ chơi trốn tìm biến hình!`, tim === this.me ? 'Bạn là người tìm. Tới Bãi Rơm ngay!' : 'Bạn được biến thành đồ vật để trốn. Có 25 giây tìm chỗ.', [{ text: 'Chơi luôn', note: 'Bạn được đưa tới Bãi Rơm', tag: 'Vào', act: () => { this.w.closePicker(); if (now0() - at > TIM.tron) return this.w.d.ui.toast('Trễ rồi, đợi lượt sau nhé.'); this.getOff(); this.w.vui.tron.vao(ru, tim, tim === this.me); this.w.vui.tron.ban!.t = now0() - at; } }]); }
    }
    const [un, ud] = arr(d.u); f.san = { n: num(un, 0, 1e9), doi: ud === 1 ? 1 : 0 };
    const [zn, zs] = arr(d.z), rs = num(zn, 0, 1e9), sb = this.w.vui.bong;
    if (rs > f.ruSan) {
      f.ruSan = rs; const i = arr(zs).slice(0, 24).indexOf(this.me);
      if (rs > sb.daChoi && f.moi && i >= 0 && !sb.busy) { sound.horn(); const at = now0(), doi = (i % 2) as 0 | 1; this.w.picker(`${f.name} rủ đá bóng xe!`, `Bạn ở đội ${TEN_DOI[doi]}. Vào trễ một chút cũng được.`, [{ text: 'Vào sân', note: 'Bạn được đưa tới Sân Bóng Xe Tia Chớp', tag: 'Đá luôn', act: () => { this.w.closePicker(); if (now0() - at > 120 || f.san.n !== rs) return this.w.d.ui.toast('Trận đó xong rồi, đợi trận sau nhé.'); if (this.w.busyNow) return this.w.d.ui.toast('Đang dở việc khác, xong rồi hãy vào sân.'); this.getOff(); if (this.w.driving) this.w.leave(); sb.vaoChung(rs, f.id, doi, this.me); } }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]); }
    }
    if (sb.ban?.chu === f.id && f.san.n === sb.ban.n) { const g = arr(d.q), k = String(g[0]) + g.slice(2, 9).join(); if (k !== this.goiCu) { this.goiCu = k; if (g[0] === sb.ban.n) sb.nghe(g[1]); } }
    const h = arr(d.hl), hn = num(h[0], 0, 1e9), ht = num(h[1], -10, 200, 200), qua = this.w.vui.qua;
    if (hn && qua.luot?.n === hn) qua.nghe(f.id, name, ht, Math.round(num(h[2], -99, 999)), text(h[3], 40)); else if (!hn) qua.roi(f.id);
    if (hn > f.ruQua) {
      f.ruQua = hn;
      if (hn > qua.daChoi && ht < 50 && !qua.busy) { sound.horn(); const at = now0(); this.w.picker(`${f.name} rủ chơi Tranh Quà Noel!`, 'Hứng quà từ xe tuần lộc. Vào trễ một chút cũng được.', [{ text: 'Chơi luôn', note: 'Bạn được đưa tới sân ở Làng Noel', tag: 'Vào', act: () => { this.w.closePicker(); const t = ht + now0() - at; if (t > 65) return this.w.d.ui.toast('Lượt đó sắp hết rồi, đợi lượt sau nhé.'); this.getOff(); qua.vao(hn, true, t); } }, { text: 'Để lần sau', tag: 'Thôi', act: () => this.w.closePicker() }]); }
    }
    this.bidaHear(f, arr(d.bd), name); this.baiHear(f, d.tl, name); this.coHear(f, d, name); this.gheHear(f, d, name); this.hoiHear(f, d, name); this.bongHear(f, arr(d.pv)); this.maHear(f, d, name); f.dat = typeof d.dt === 'string' ? d.dt.slice(0, 960) : '';
    f.moi = true;
    const raw = p.join();
    if (raw !== f.raw) {
      f.raw = raw;
      const x = num(p[0], -HALF, HALF), y = num(p[1], -30, 2400), z = num(p[2], -HALF, HALF), now = performance.now() / 1000, gap = Math.max(0.05, now - f.to.at), jump = Math.hypot(x - f.to.x, z - f.to.z) > 60;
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
    const [sn, si] = arr(d.s); if (num(sn, 0, 1e9) > f.shot) { f.shot = num(sn, 0, 1e9); if (si === this.me) { this.w.vui.tron.biThay(); this.w.vui.co.biBan(f.id); } if (si === this.me && now0() - this.wetAt > 0.5) { this.wetAt = now0(); this.wet++; sound.pour(); this.log(f.name, f.color, 'bắn bạn ướt nhẹp!'); const e = $('flash'); e.style.background = '#6fd0ff'; e.animate([{ opacity: 0.35 }, { opacity: 0 }], 500); } }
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
    const { player } = this.w.d, b = player.body, x = this.w.driving ?? this.w.vui.bong.xe, q = x?.body, r2 = (v: number) => Math.round(v * 100) / 100, s = this.w.state;
    const p = q ? [r2(q.x), r2(q.y), r2(q.z), r2(q.heading), r2(q.pitch), r2(q.roll), r2(q.steer)] : [r2(b.x), r2(b.y), r2(b.z), r2(b.heading), ...(this.w.vui.sung.on ? [r2(this.w.d.view.pitch)] : [])];
    const g = this.w.vui.bong.goi(); if (g) this.push({ q: [this.w.vui.bong.ban!.n, g, ++this.goiSo] });
    const say = { p, a: x ? 'xe' : player.chute ? 'du' : b.swim ? 'boi' : player.riding ? 'dap' : this.w.vui.sung.on ? (this.w.vui.sung.firing ? 'ban' : 'sung') : !b.grounded ? 'nhay' : '', r: this.seat || null, x: x ? [x.id, x.tint] : null, h: s.rong.hero, o: s.outfit, b: s.rong.tu.mac, t: s.rong.theo || null }, key = JSON.stringify(say);
    if (key !== this.sent || (this.slow += this.wait) > 2) { this.sent = key; this.slow = 0; this.push(say); }
  }
  update(dt: number, time: number) {
    const { input, player, view } = this.w.d;
    if (!this.typing && !this.w.busy && !this.w.vui.playing && this.w.vui.tron.ban?.vai !== 1) for (let i = 0; i < 4; i++) if (input.hit(`Digit${i + 1}`)) this.gesture(i);
    if (!this.line) return;
    if (input.hit('Enter') && !this.typing && !this.w.busy) this.openChat();
    this.tell(dt); this.hear(); this.chase(dt); this.tron(); this.san(); this.tranhQua(dt); this.bidaTell(); this.datTell(); this.coTell(dt); this.gheTell(dt); this.hoiTell(dt); this.maTell(dt); this.nhip(dt);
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
        const e = now - f.emoteAt; f.phase += f.v * dt * (f.act === '' || f.act === 'sung' || f.act === 'ban' ? look.nhip(f.v) : f.v > 6 ? 1.65 : 2.1);
        if (host) { this.place(host, f.root); look.visible = !!host.spec.seat; look.sit(0, 0.4); } else if (f.xe) { const s = f.xe.spec; look.visible = !!s.seat; if (s.seat) { look.position.set(...s.seat); look.rotation.x = s.pose === 'nam' ? 1.25 : 0; if (s.pose === 'lai') look.ride(s.hum ? 0 : f.phase * 0.4); else if (s.pose === 'cuoi') look.gallop(f.phase * 0.36, Math.min(1, f.v / 9)); else if (s.pose === 'ngoi') look.sit(0, 1); else if (s.pose === 'nam') look.pose(0, 0); else look.row(f.phase * 0.4, Math.min(1, f.v / 4)); } } else {
          look.visible = true;
          if (f.hoi.k === 'nd' && f.hoi.c === 0) { look.rotation.x = 1.42; look.position.set(0, -0.2, 0.5); look.roiDu(time, false); } else if (f.hoi.k === 'nd' && f.hoi.c === 1) look.treoDu(time, 0, 0, false); else if (f.hoi.k === 'tt' && !f.hoi.c) { look.rotation.y = Math.PI / 2; look.truot(0.5); } else if (f.act === 'boi') { look.rotation.x = f.v > 0.5 ? 1.15 : 0; look.position.set(0, look.rotation.x * 0.95, -look.rotation.x * 0.7); look.swim(f.phase, f.v > 0.5); } else if (f.act === 'dap') look.ride(f.phase * 0.7); else if (e < 4 && f.v < 0.6) act(look, f.emoteId, e); else if (f.act === 'nhay' || f.act === 'du') look.bay(0, f.phase); else look.di(f.phase, f.v > 0.4 ? f.v : 0);
          const armed = f.act === 'sung' || f.act === 'ban';
          if (armed && !f.gun) { f.gun = soloMesh('sung-nuoc', f.color); f.gun.position.set(-0.1, 1.06, 0.42); f.root.add(f.gun); }
          if (f.gun) { f.gun.visible = armed; f.gun.rotation.x = f.to.pitch; }
          if (armed) { look.aim(f.to.pitch); if (f.act === 'ban' && f.root.visible) for (let k = Math.random() < dt * 40 ? 2 : 1; k > 0; k--) { const a = f.ry, c = Math.cos(f.to.pitch); this.w.vui.sung.shoot(V.set(f.x + Math.sin(a) * 0.9, f.y + 1.15, f.z + Math.cos(a) * 0.9), new T.Vector3(Math.sin(a) * c, 0.13 - Math.sin(f.to.pitch), Math.cos(a) * c), 21, 'ban'); } }
        }
        if (f.gun && (host || f.xe)) f.gun.visible = false;
      }
      // Bạn đang giả làm đồ vật.
      const gia = this.an(f) ? f.tron.do : -1;
      if (gia !== f.lopKey) { f.lopKey = gia; f.lop?.removeFromParent(); f.lop = gia < 0 ? null : dungDo(gia); if (f.lop) f.root.add(f.lop); }
      if (f.lop) look.visible = false;
      if (f.pet) { f.pet.root.visible = f.root.visible && !f.xe && !host && d < 90 && f.act !== 'du' && f.y > -2; if (f.pet.root.visible) f.pet.follow(dt, time, { x: f.x, y: f.y, z: f.z, heading: f.ry }, this.w.d.world); }
      // Tên nổi trên đầu, kèm lời vừa nói.
      const say = now - f.saidAt < 7 ? f.said : '', label = `${this.hunt.it === f.id ? 'ĐANG ĐUỔI · ' : ''}${f.name}${say ? `: ${say}` : d > 60 ? ` · ${Math.round(d)} m` : ''}`;
      V.copy(f.root.position).setY(f.root.position.y + (f.xe && !host ? 3.2 : 2.35)).project(view.camera);
      const on = V.z < 1 && Math.abs(V.x) < 0.98 && Math.abs(V.y) < 0.95 && d < 420;
      f.tag.hidden = !on || !!f.lop;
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
