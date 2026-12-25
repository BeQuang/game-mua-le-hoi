import { BAC, bacCua, canDiem, KY_NANG } from '../data/ky-nang';
import { STATIONS } from '../core/Sound';
import { CA, LAO_NGU, NUOC } from '../data/ca';
import { NGAY_DU, NGAY_XU, VIEC_NGAY, viecNgay } from '../data/viec-ngay';
import { CHUYEN_PHU } from '../data/chuyen-phu';
import { PHAN, phanOf, TRUYEN } from '../data/cot-truyen';
import { regionAt } from '../data/the-gioi';
import { ANH, BIRDS, DOC, RACES } from '../data/rong';
import { THOI_TIET } from '../data/thoi-tiet';
import { medalOf, phanTram, tienDo } from '../shared/rong';
import { ANH_CHO, MOC } from '../data/mang';
import { baiBaCon, dem, loiBai } from '../shared/mang';
import { CAO_HANG } from '../shared/hang';
import { CAO_VU_TRU } from '../shared/mat-trang';
import { clockText } from './chung';
import type { Place } from './KhuVui';
import type { Item, TheGioi } from './TheGioi';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
/** Hình vẽ của từng ô, nét trắng trên nền màu. */
const ICON: Record<string, string> = {
  phim: 'M4 8h16v12H4zM4 8l3-4h4L8 8M12 8l3-4h4l-3 4', tu: 'M12 7a2 2 0 1 1 1.500 2L12 10.500M12 10.500L3 17c-1 1 0 2 1 2h16c1 0 2-1 1-2z',
  sao: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', xe: 'M3 14l2-6h14l2 6v4h-3M3 14v4h3M3 14h18M6 18h12M7 18a1.5 1.5 0 1 0 .1 0M17 18a1.5 1.5 0 1 0 .1 0',
  nguoi: 'M12 12a4 4 0 1 0-.1 0M4 21c0-4 4-6 8-6s8 2 8 6', dua: 'M5 21V4M5 4h14l-3 4 3 4H5', choi: 'M7 8h10a5 5 0 0 1 0 10c-2 0-3-2-5-2s-3 2-5 2A5 5 0 0 1 7 8M8 11v4M6 13h4M16 12h.1M18 14h.1',
  dai: 'M4 9h16v11H4zM4 9l12-5M8 14.5a2 2 0 1 0 .1 0M14 13h4M14 16h4', anh: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0-.1 0', album: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.1', mua: 'M7 14a4 4 0 0 1 0-8 5 5 0 0 1 9.600 0A4 4 0 0 1 17 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3',
  goi: 'M6 3h4l2 5-2.500 1.500a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2C11 20 4 13 4 5a2 2 0 0 1 2-2z',
  mang: 'M12 20c-9-6-9-14-4-14 2 0 3 1 4 3 1-2 2-3 4-3 5 0 5 8-4 14z', thu: 'M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5zM5 9.500a1.500 2 0 1 0 .1 0M9.500 5a1.500 2 0 1 0 .1 0M14.500 5a1.500 2 0 1 0 .1 0M19 9.500a1.500 2 0 1 0 .1 0',
  vit: 'M4 14c0-3 3-4 6-4 0-4 2-6 4.500-6S19 6 19 8l3 1-3 1c0 7-3 10-8 10-4 0-7-2-7-6z', nong: 'M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-5 3-7 7-7 0 5-3 7-7 7zM5 21h14', nang: 'M4 20V14M9 20V10M14 20V6M19 20V3M2 21h20',
  ngay: 'M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M8.5 14l2.5 2.5 4.500-4.500',
  dich: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v3M8 20h8M9 17h6',
  ca: 'M2 12c4-6 11-6 15 0-4 6-11 6-15 0zM17 12l5-4v8zM7 11v.2',
  chuyen: 'M4 5h16v11H9l-5 4zM9.5 8.5a2.5 2.5 0 1 1 2.6 2.5v1M12 13.8v.2',
  ban: 'M8 11a3 3 0 1 0-.1 0M16 11a3 3 0 1 0-.1 0M2 20c0-3 3-5 6-5s6 2 6 5M15 15c4 0 7 2 7 5',
  nha: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  cai: 'M12 15a3 3 0 1 0-.1 0M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M5.600 18.400l2-2M16.400 7.600l2-2', giup: 'M9 9a3 3 0 1 1 4 3c-1 .6-1 1.200-1 2M12 18h.1M12 21a9 9 0 1 0-.1 0',
};

const NHOM = [
  { ten: 'Chơi được với bạn bè', co: /Nhảy dù|Trượt Mây|Lái Liều|pickleball|ba điểm|Bowling|cà kheo|Safari|Bóng Đá Xe|Đường Lên Mây|Bida|Tranh Quà|Trốn Tìm|Đất Trống|Tiến lên|Cướp Cờ|Tàu lượn|ghe ngo|Nhà Ma|súng nước|Cứu Hộ/i },
  { ten: 'Đua và so tài', co: /Trượt ván|Khai quật|Game thùng|Bắn ná|rước khách|Sân Gôn|Sút|Cưỡi ngựa|Cẩu hàng|Lái tàu|Hứng sao|Lướt cùng|Lươn Máy|Vịt Vàng|hiện vật|Thi|Phi Vụ/i },
  { ten: 'Hội làng và âm nhạc', co: /Hội Xuân|Nhạc|chiêng|còn|niêu|Kéo co|Rước|né lân|cờ tướng|Hội Chợ|Mai Hoa|cổ chai|Karaoke/i },
  { ten: 'Câu cá, nông trại, thú cưng', co: /Câu cá|Nông trại|Nhận nuôi|phở/i },
  { ten: 'Ngắm cảnh và đi chơi', co: /./ },
];

/** Điện thoại (phím T): nơi mở nhanh mọi thứ của thế giới mở. */
export class DienThoai {
  /** Các mức cài đặt do `main.ts` cung cấp. */
  settings: () => Item[] = () => [];
  constructor(private w: TheGioi) {
    const g = $('apps'), app = (icon: string, name: string, color: string, act: () => void) => {
      const b = document.createElement('button');
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[icon]}"/></svg>`;
      b.style.setProperty('--c', color);
      b.append(name);
      b.onclick = () => { w.d.sound.coin(); act(); };
      g.append(b);
    };
    app('sao', 'Cốt truyện', '#d9483b', () => this.story());
    app('map', 'Bản đồ', '#3f9a5a', () => { this.close(); w.ban.toggle(true); });
    app('xe', 'Gọi xe', '#2f7fd6', () => { this.close(); w.gara.call(); });
    app('nguoi', 'Nhân vật', '#8a5fd0', () => { this.close(); w.gara.heroes(); });
    app('tu', 'Tủ đồ', '#e0457b', () => { this.close(); w.vui.ao.open(false); });
    app('dua', 'Đường đua', '#e8782a', () => this.races());
    app('choi', 'Trò chơi', '#d64f8c', () => this.games());
    app('anh', 'Máy ảnh', '#3a3f55', () => { this.close(); w.anh.toggle(true); });
    app('goi', 'Danh bạ', '#2f9f6a', () => { this.close(); w.vui.than.xem(); });
    app('mang', 'Buôn Làng', '#e6478f', () => this.social());
    app('thu', 'Thú cưng', '#b8732a', () => { this.close(); w.vui.thu.list(); });
    app('album', 'Album', '#c9922a', () => this.album());
    app('chuyen', 'Chuyện lạ', '#5a3fd0', () => this.tales());
    app('ngay', 'Việc hôm nay', '#e0902f', () => this.daily());
    app('dich', 'Thành tích', '#c9a227', () => this.progress());
    app('nang', 'Kỹ năng', '#2f8f4f', () => this.skills());
    app('ca', 'Sổ cá', '#1f8fa8', () => this.fish());
    app('ban', 'Chơi chung', '#e2574c', () => { this.close(); w.vui.chung.open(); });
    app('nong', 'Nông trại', '#6f9a2f', () => { this.close(); w.vui.nong.xem(); });
    app('vit', 'Vịt Vàng', '#e0a800', () => { this.close(); w.vui.vit.xem(); });
    app('nha', 'Nhà đất', '#1f7f5a', () => { this.close(); w.vui.nha.list(); });
    app('dai', 'Đài', '#2a9d95', () => this.radio());
    app('mua', 'Thời tiết', '#4b86c2', () => this.weather());
    app('cai', 'Cài đặt', '#6b7280', () => { this.close(); this.w.picker('Cài đặt', 'Máy chạy giật thì giảm bớt ở đây.', this.settings()); });
    app('giup', 'Phím tắt', '#5a6b3a', () => this.keys());
    $('closephone').onclick = () => this.close();
  }
  get open() { return !$('phone').hidden; }
  close() { if (this.open) { $('phone').hidden = true; $('c').focus(); } }
  toggle() {
    if (this.open) return this.close();
    const s = this.w.state, h = s.village.clock, m = Math.floor((h % 1) * 60);
    $('phonetime').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    $('phonenote').textContent = `${this.w.troi.name} · ${s.coins} xu`;
    $('phonetask').textContent = this.w.truyen.done ? 'Đã đi hết cốt truyện. Thế giới vẫn còn nhiều trò lắm!' : `${this.w.truyen.title}. ${this.w.truyen.task}.`;
    $('phone').hidden = false;
    ($('apps').firstElementChild as HTMLElement).focus();
  }
  private pin(x: number, z: number, name: string) { this.w.closePicker(); this.w.pinTo({ x, z }); this.w.d.ui.toast(`Đã ghim ${name}. Đi theo vạch tím trên bản đồ nhỏ.`, 3); }

  private story() {
    this.close();
    const w = this.w, [ch] = w.state.rong.story;
    w.picker(phanOf(ch).ten, w.truyen.done ? 'Bạn đã mang tiếng trống về làng, đưa bốn linh vật về núi, rủ được Bà Nguyệt đi hội, thắp lại ngọn đèn trên Mặt Trăng giữ vững mái điện Kinh thành Huế, mở lại công viên Vịt Vàng, đưa Tí Sao liên lạc được với mẹ và trả lại tiếng rao cho Hội Chợ Đêm. Cảm ơn bạn đã chơi hết câu chuyện!' : w.truyen.task + '.', [
      ...(w.truyen.done ? [] : [{ text: w.truyen.title, note: w.truyen.follow ? 'Đang theo: ngôi sao đỏ trên bản đồ là nơi cần tới' : 'Đang tạm gác lại', tag: w.truyen.follow ? 'Tạm gác' : 'Theo tiếp', act: () => { w.truyen.follow = !w.truyen.follow; if (w.truyen.follow) w.pinTo(null); w.closePicker(); } }]),
      ...(PHAN.some((q) => q.tu > ch) ? [{ text: 'Nhảy tới phần sau', note: 'Dành cho ai muốn chơi thử chuyện mới trước', tag: 'Chọn', act: () => this.nhayPhan() }] : []),
      ...TRUYEN.map((c, i) => ({ text: `Chương ${i + 1}: ${i <= ch ? c.ten : '???'}`, note: i <= ch ? c.mo : 'Chơi hết chương trước để mở', tag: i < ch ? 'Xong' : i === ch ? 'Đang chơi' : 'Khoá', off: true, act: () => {} })),
    ]);
  }
  /** Nhảy cóc cốt truyện: chỉ đi tới, không nhận xu của các chương bỏ qua. */
  private nhayPhan() {
    const w = this.w, [ch] = w.state.rong.story;
    w.picker('Nhảy tới phần nào?', 'Các chương bỏ qua xem như đã xong nhưng không có xu và xe thưởng. Nhảy rồi không quay lại được.', [
      ...PHAN.filter((q) => q.tu > ch).map((q) => ({ text: q.ten, note: `Bắt đầu từ chương ${q.tu + 1}: ${TRUYEN[q.tu].ten}`, tag: 'Nhảy tới', act: () => { w.closePicker(); if (w.busyNow || w.truyen.aside) return w.d.ui.toast('Đang dở việc, xong rồi hãy nhảy.'); w.truyen.follow = true; w.send({ type: 'nhay-chuong', ch: q.tu }); w.d.sound.good(); } })),
      { text: 'Thôi, chơi tiếp chỗ cũ', tag: 'Lui', act: () => this.story() },
    ]);
  }
  private tales() {
    this.close();
    const w = this.w, heard = w.state.rong.phu, now = w.truyen.aside;
    w.picker('Người lạ và chuyện lạ', now ? `${now.who ? `Đang giúp ${now.who}` : now.ten}: ${w.truyen.task}.` : `Đã nghe ${heard.length}/${CHUYEN_PHU.length} câu chuyện. Người có chuyện muốn kể đứng ở dấu ? màu tím trên bản đồ.`, [
      ...(now ? [{ text: now.ten, note: 'Bỏ dở thì lần sau kể lại từ đầu', tag: 'Gác lại', act: () => { w.closePicker(); w.truyen.dropSide(); } }] : []),
      ...CHUYEN_PHU.filter((q) => q !== now).map((q) => ({ text: heard.includes(q.id) ? q.ten : q.who, note: heard.includes(q.id) ? `Chuyện của ${q.who}` : regionAt(...q.at)?.name ?? 'Ở đâu đó', tag: heard.includes(q.id) ? 'Xong' : 'Dẫn đường', off: heard.includes(q.id), act: () => this.pin(q.at[0], q.at[1], q.who) })),
    ]);
  }
  private fish() {
    this.close();
    const book = this.w.state.rong.ca, n = Object.keys(book).length;
    this.w.picker('Sổ cá', `Đã câu ${n}/${CA.length} loài. Đứng ở bờ nước bất kỳ hoặc dừng thuyền rồi bấm E để câu. Đủ ${LAO_NGU} loài mở nhân vật Lão Ngư.`, CA.map((c) => ({ text: c.id in book ? c.name : '???', note: `${NUOC[c.o[0]]}${c.luc === 'dem' ? ', ban đêm' : c.luc === 'ngay' ? ', ban ngày' : ''}${c.mua ? ', trời mưa' : ''}${c.id in book ? `. ${c.note}` : ''}`, tag: c.id in book ? `${book[c.id].toLocaleString('vi-VN')} ký` : ['', 'Dễ gặp', 'Hơi hiếm', 'Hiếm', 'Rất hiếm'][c.hiem], off: true, act: () => {} })));
  }
  private daily() {
    this.close();
    const q = this.w.state.rong.ngay, all = viecNgay(q.d);
    this.w.picker('Việc hôm nay', `Mỗi việc thưởng ${NGAY_XU} xu, xong cả ba thưởng thêm ${NGAY_DU} xu. Sang ngày mới trong game là có việc mới.`, all.map((v) => ({ text: VIEC_NGAY[v.k].name(v.n), note: VIEC_NGAY[v.k].note, tag: q.xong.includes(v.k) ? 'Xong' : `${Math.min(v.n, q.n[v.k] ?? 0)}/${v.n}`, off: true, act: () => {} })));
  }
  private progress() {
    this.close();
    const r = this.w.state.rong, p = phanTram(r);
    this.w.picker(`Đã khám phá ${p}%`, p >= 100 ? 'Trọn vẹn cả thế giới! Bạn là huyền thoại của Làng Mùa Hội.' : 'Mỗi mục góp một phần bằng nhau. Tới Nhà Truyền Thống ở Sài Gòn để lãnh thưởng theo mốc.', tienDo(r).map((q) => ({ text: q.name, note: `${'▰'.repeat(Math.round((q.have / q.all) * 12))}${'▱'.repeat(12 - Math.round((q.have / q.all) * 12))}`, tag: `${q.have}/${q.all}`, off: true, act: () => {} })));
  }
  private skills() {
    this.close();
    const n = this.w.state.rong.nang;
    this.w.picker('Kỹ năng', 'Dùng nhiều thì giỏi lên, không cần mua. Bậc kỹ năng cộng thêm vào tài riêng của nhân vật đang chọn.', KY_NANG.map((k) => {
      const b = bacCua(n, k.id), tu = canDiem(k.id, b), toi = canDiem(k.id, b + 1), p = b >= BAC ? 1 : ((n[k.id] ?? 0) - tu) / (toi - tu);
      return { text: `${k.name} · bậc ${b}/${BAC}`, note: `${'▰'.repeat(Math.round(p * 12))}${'▱'.repeat(12 - Math.round(p * 12))} ${k.cach}. ${b ? `Đang được: ${k.duoc(b)}` : `Lên bậc một: ${k.duoc(1)}`}`, tag: b >= BAC ? 'Tột bậc' : `${Math.floor(p * 100)}%`, off: true, act: () => {} };
    }));
  }
  /** Ảnh đã tự đăng trong lần chơi này, theo giây đăng. */
  private posted = new Map<number, string>();
  /** Bài mới tự đăng thì chụp luôn cảnh đang diễn ra làm ảnh bài. */
  private baiCuoi = -1;
  chupBai() {
    const b = this.w.state.rong.mang.bai[0], t = b?.t ?? 0; if (this.baiCuoi < 0) { this.baiCuoi = t; return; } if (!b || t === this.baiCuoi) return;
    this.baiCuoi = t; if (b.k === 'anh' || this.posted.has(t)) return; this.posted.set(t, this.w.anh.nho()); if (this.posted.size > 16) this.posted.delete(this.posted.keys().next().value!);
  }
  /** Mạng xã hội Buôn Làng: bài của mình xen với bài của bà con. */
  private social() {
    this.close();
    const w = this.w, r = w.state.rong, m = r.mang, next = MOC[m.moc], shot = w.anh.shots[0], wait = Math.ceil(ANH_CHO - (r.time - m.anh));
    w.picker('Buôn Làng', `${dem(m.fan)} người theo dõi. ${next ? `Đủ ${dem(next[0])} thì ${next[2]} tài trợ ${next[1]} xu.` : 'Cả thế giới biết tên bạn rồi!'} Làm chuyện hay là tự có bài đăng.`, [
      { text: shot ? 'Đăng ảnh vừa chụp' : 'Đăng ảnh', note: !shot ? 'Bấm C chụp một tấm trước đã' : wait > 0 ? `Đăng dồn dập là mất khách. Chờ ${wait} giây nữa` : 'Ảnh đẹp thì thêm người theo dõi', tag: 'Đăng', off: !shot || wait > 0, act: () => { const p = w.d.player.pos; if (w.send({ type: 'dang-anh', id: p.y > CAO_HANG ? 'hang' : p.y > CAO_VU_TRU ? 'mat-trang' : regionAt(p.x, p.z)?.id ?? '' })) { this.posted.set(m.bai[0].t, shot.url); w.d.sound.good(); this.social(); } } },
    ]);
    const e = $('picker'), ul = e.querySelector('ul')!; e.classList.add('mang');
    const card = (name: string, color: string, text: string, foot: string, note?: string, img?: string) => {
      const li = document.createElement('li'), face = document.createElement('i'), box = document.createElement('div'), b = document.createElement('b'), t = document.createElement('p'), f = document.createElement('small');
      face.textContent = name[0]; face.style.background = color; b.textContent = name; t.textContent = text; f.textContent = foot; box.append(b, t);
      if (img) { const q = document.createElement('img'); q.src = img; q.alt = 'Ảnh bạn vừa đăng'; box.append(q); }
      box.append(f); if (note) { const c = document.createElement('small'); c.textContent = note; c.className = 'binh'; box.append(c); }
      li.append(face, box); ul.append(li);
    };
    const ago = (t: number) => { const s = Math.max(0, r.time - t); return s < 60 ? 'vừa xong' : s < 3600 ? `${Math.floor(s / 60)} phút trước` : `${Math.floor(s / 3600)} giờ trước`; }, others = baiBaCon(w.state.village.days, 12), hue = (s: string) => `hsl(${[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)} 55% 45%)`;
    for (let i = 0, k = 0; i < Math.max(m.bai.length, 12); i++) {
      const b = m.bai[i]; if (b) { const q = loiBai(b); card('Bạn', '#e6478f', q.loi, `♥ ${dem(b.like)} · ${ago(b.t)}`, q.binh, this.posted.get(b.t)); }
      if ((!b || i % 2) && k < others.length) { const [who, text, like] = others[k++]; card(who, hue(who), text, `♥ ${dem(like)} · hôm nay`); }
    }
  }
  private races() {
    this.close();
    const r = this.w.state.rong;
    this.w.picker('Đường đua', 'Thắng 4 cuộc sẽ mở nhân vật Bảy Lì.', RACES.map((q) => { const best = r.best[q.id], m = medalOf(q.id, best); return { text: q.name, note: `${q.note}. ${best ? `Kỷ lục ${clockText(best)}${m ? `, huy chương ${['', 'đồng', 'bạc', 'vàng'][m]}` : ''}` : 'Chưa đua'}`, tag: 'Dẫn đường', act: () => this.pin(q.at[0], q.at[1], q.name) }; }));
  }
  /** Đưa người chơi tới thẳng chỗ chơi. */
  private toi(p: Place) {
    const w = this.w; w.closePicker(); if (w.busyNow) return w.d.ui.toast('Đang dở việc, xong rồi hãy đi.');
    w.fade(`Tới ${p.name}`, () => { if (w.driving) w.leave(); // Đứng thử vài chỗ quanh đó, chọn chỗ đầu tiên bấm E được.
      for (const [dx, dz] of [[1.2, 1.6], [0, 0.9], [0, 0], [0, -1.6], [2.4, 0], [-2.4, 0], [0, 3.2], [0, -3.2], [1.2, 1.6]]) {
        const [x, z] = w.d.world.collision.resolve(p.x + dx, p.z + dz, 0.6); w.warp(x, z, Math.atan2(p.x - x, p.z - z));
        if (w.things().some((t) => !t.chat && Math.hypot(t.x - w.d.player.pos.x, t.z - w.d.player.pos.z) < t.reach)) break;
      }
    });
  }
  /** Mọi trò chơi, chia theo nhóm cho dễ tìm. */
  games() {
    this.close();
    const g = this.w.state.rong.games;
    const list = this.w.vui.places, nhom = (p: Place) => NHOM.find((n) => n.co.test(p.name)) ?? NHOM[NHOM.length - 1];
    // Gợi ý: trò chưa có điểm được ưu tiên, mỗi lần mở là ba trò khác nhau.
    const chua = list.filter((p) => p.game && !g[p.game]), goiY = [...(chua.length ? chua : list.filter((p) => p.game))].sort(() => Math.random() - 0.5).slice(0, 3);
    this.w.picker('Trò chơi', `${chua.length ? `Còn ${chua.length} trò bạn chưa thử. ` : 'Bạn đã thử hết các trò! '}Trò nào cũng tới được ngay, tới nơi bấm E để chơi.`, [...goiY.map((p) => ({ text: `Thử coi: ${p.name}`, note: p.note, tag: 'Tới luôn', act: () => this.toi(p) })), ...NHOM.map((n) => {
      const co = list.filter((p) => nhom(p) === n);
      return { text: n.ten, note: co.map((p) => p.name).slice(0, 4).join(', ') + (co.length > 4 ? '...' : ''), tag: `${co.length} chỗ`, act: () => this.w.picker(n.ten, 'Tới nơi bấm E để chơi.', [...co.map((p) => ({ text: p.name, note: `${p.note}${p.game && g[p.game] ? `. Kỷ lục: ${g[p.game]}` : ''}`, tag: 'Tới luôn', act: () => this.toi(p) })), { text: 'Quay lại các nhóm', tag: 'Lui', act: () => this.games() }]) };
    })]);
  }
  /** Trang Claude không cho tải bằng thẻ <a>, phải nhờ trang lưu giúp. */
  private async save(url: string, filename: string) {
    const page = (await window.claude?.use('downloads').catch(() => null)) as { save(f: { filename: string; data: Blob }): Promise<unknown> } | null | undefined;
    if (page) { try { await page.save({ filename, data: new Blob([Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }) }); } catch { this.w.d.ui.toast('Chưa lưu được ảnh.'); } return; }
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  }
  private album() {
    this.close();
    const got = this.w.state.rong.photos, w = this.w;
    w.picker('Album ảnh', `Đã chụp ${got.length}/${ANH.length} nơi nổi tiếng. Đủ album được thưởng lớn. Bấm C để mở máy ảnh.`, [
      ...w.anh.shots.slice(0, 6).map((s, i) => ({ text: `Ảnh vừa chụp: ${s.name}`, note: 'Lưu về máy của bạn', tag: 'Lưu', act: () => { void this.save(s.url, `lang-mua-hoi-${i + 1}.jpg`); } })),
      ...ANH.map((a) => ({ text: a.name, note: got.includes(a.id) ? 'Đã có trong album' : 'Chưa chụp', tag: got.includes(a.id) ? 'Có rồi' : 'Dẫn đường', off: got.includes(a.id), act: () => this.pin(a.x, a.z, a.name) })),
    ]);
  }
  private radio() {
    this.close();
    const s = this.w.d.sound;
    this.w.picker('Đài phát thanh', 'Khi lái xe bấm Q để đổi đài. Nhạc do game tự đánh.', STATIONS.map((name, i) => ({ text: name, tag: s.station === i ? 'Đang nghe' : 'Nghe', off: s.station === i, act: () => { s.tune(i - s.station); this.radio(); } })));
  }
  private weather() {
    this.close();
    const t = this.w.troi;
    this.w.picker('Thời tiết', 'Để tự nhiên thì trời đổi vài phút một lần, tuỳ vùng.', [
      { text: 'Để tự nhiên', tag: t.hold ? 'Chọn' : 'Đang bật', off: !t.hold, act: () => { t.hold = null; this.weather(); } },
      ...THOI_TIET.map((q) => ({ text: q.name, tag: t.hold === q.id ? 'Đang giữ' : 'Giữ', off: t.hold === q.id, act: () => { t.hold = q.id; this.weather(); } })),
      { text: 'Mùa nước nổi ở Miền Tây', note: 'Nước dâng tới nửa vách nhà, chèo thuyền được cả trên ruộng', tag: this.w.vui.lut.noi ? 'Rút nước' : 'Dâng nước', act: () => { this.w.vui.lut.bat(!this.w.vui.lut.noi); this.weather(); } },
    ]);
  }
  private keys() {
    this.close();
    const rows: [string, string][] = [['WASD', 'Đi, lái xe'], ['Shift · Space', 'Chạy · Nhảy, phanh tay'], ['E', 'Nói chuyện, tương tác'], ['F', 'Lên xuống xe; đang bay thì nhảy dù'], ['J', 'Nhận việc theo xe, bỏ việc, bỏ cuộc đua'], ['G', 'Gọi xe riêng'], ['P', 'Đổi nhân vật'], ['T', 'Điện thoại'], ['N', 'Bản đồ lớn'], ['B', 'Sổ tay làng'], ['C', 'Máy ảnh'], ['Q', 'Đổi đài khi lái xe'], ['H', 'Bấm còi'], ['V', 'Vuốt ve thú cưng'], ['M', 'Tắt, bật tiếng'], ['X', 'Rút, cất súng nước; đang bơi thì lặn xuống'], ['Y', 'Đổi nhân vật khi cốt truyện báo'], ['1 2 3 4', 'Vẫy tay, nhảy, múa'], ['Enter', 'Nhắn tin khi chơi chung']];
    this.w.picker('Phím tắt', `Chim Lạc vàng: ${this.w.state.rong.birds.length}/${BIRDS.length}. Dốc bay xe: ${this.w.state.rong.jumps.length}/${DOC.length}.`, rows.map(([tag, text]) => ({ text, tag, off: true, act: () => {} })));
  }
}
