import { CARP, PASS, SONGS, TIMING, type Lane, type Song } from '../data/hoi.ts';

/** Luật hội làng: thả cá chép, múa lân. Không dùng Three.js. */
export interface HoiState {
  /** Đang bắt cá hay đang mang cá đi thả; null là chưa nhận. */
  carp: { caught: number; time: number } | null;
  released: number;
  /** Tỉ lệ cao nhất từng bài trống, từ 0 đến 1. */
  best: Record<string, number>;
  /** Ngày trong làng lần gần nhất được thưởng đủ. */
  paid: Record<string, number>;
}
export type HoiCommand =
  | { type: 'nhan-ca' } | { type: 'bat-ca' } | { type: 'bo-ca' }
  | { type: 'tha-ca'; clean: boolean }
  | { type: 'mua-lan'; song: string; perfect: number; good: number };

export const newHoi = (): HoiState => ({ carp: null, released: 0, best: {}, paid: {} });
export const songOf = (id: string): Song | undefined => SONGS.find((s) => s.id === id);
export const unlocked = (h: HoiState, s: Song) => !s.need || (h.best[s.need] ?? 0) >= PASS;

/** Trả về số xu thưởng, hoặc null nếu lệnh không hợp lệ. */
export function applyHoi(h: HoiState, c: HoiCommand, day: number): number | null {
  switch (c.type) {
    case 'nhan-ca':
      if (h.carp) return null;
      h.carp = { caught: 0, time: 0 };
      return 0;
    case 'bat-ca':
      if (!h.carp || h.carp.caught >= CARP.need) return null;
      h.carp.caught++;
      return 0;
    case 'bo-ca':
      if (!h.carp) return null;
      h.carp = null;
      return 0;
    case 'tha-ca': {
      if (!h.carp || h.carp.caught < CARP.need) return null;
      const full = CARP.pay + (h.carp.time <= CARP.fast ? CARP.payFast : 0) + (c.clean ? CARP.payClean : 0), first = h.paid.ca !== day;
      h.paid.ca = day;
      h.carp = null;
      h.released++;
      return first ? full : CARP.payAgain;
    }
    case 'mua-lan': {
      const song = songOf(c.song), total = song ? notesOf(song).length : 0;
      if (!song || !unlocked(h, song) || ![c.perfect, c.good].every((n) => Number.isInteger(n) && n >= 0) || c.perfect + c.good > total) return null;
      const score = scoreOf(c.perfect, c.good, total);
      h.best[song.id] = Math.max(h.best[song.id] ?? 0, score);
      if (score < PASS) return 0;
      // Mỗi bài mỗi ngày thưởng đủ một lần, đánh lại thì được tiền trà nước.
      const first = h.paid[song.id] !== day;
      h.paid[song.id] = day;
      return first ? Math.round(song.pay * score) : 1;
    }
  }
}

export function tickHoi(h: HoiState, dt: number) { if (h.carp && h.carp.caught < CARP.need) h.carp.time += dt; }

/** Cá có giật mình không. `nth` là số con đã bắt được. */
export function startled(distance: number, speed: number, nth: number) {
  const base = speed > 3.6 ? CARP.alertRun : speed > 0.1 ? CARP.alertWalk : CARP.alertStill;
  return distance < base * (1 + nth * CARP.shy);
}

// ----- Bài trống -----
export interface Note { at: number; lane: Lane }
/** Số giây nghỉ trước nốt đầu để người chơi chuẩn bị. */
export const LEAD = 2.6;
export function notesOf(s: Song): Note[] {
  const step = 60 / s.bpm / 4, out: Note[] = [];
  [...s.form].forEach((bar, b) => [...s.bars[bar]].forEach((c, i) => { const lane = 'TCX'.indexOf(c); if (lane >= 0) out.push({ at: LEAD + (b * 16 + i) * step, lane: lane as Lane }); }));
  return out;
}
export const lengthOf = (s: Song) => LEAD + (s.form.length * 16 * 60) / s.bpm / 4 + 1;
export const scoreOf = (perfect: number, good: number, total: number) => (perfect + good * 0.6) / total;

export type Grade = 'perfect' | 'good' | 'miss';
/** Chấm điểm một lượt đánh trống. */
export class Drumming {
  readonly notes: (Note & { grade?: Grade })[];
  perfect = 0;
  good = 0;
  combo = 0;
  bestCombo = 0;
  time = 0;
  readonly song: Song;
  private first = 0;

  constructor(song: Song) { this.song = song; this.notes = notesOf(song); }

  get score() { return scoreOf(this.perfect, this.good, this.notes.length); }
  get over() { return this.time >= lengthOf(this.song); }

  /** Gõ một cái. Trả về null nếu không có nốt nào ở gần. */
  hit(lane: Lane): Grade | null {
    let best: (Note & { grade?: Grade }) | undefined, gap: number = TIMING.good;
    for (let i = this.first; i < this.notes.length && this.notes[i].at <= this.time + TIMING.good; i++) {
      const n = this.notes[i], d = Math.abs(n.at - this.time);
      if (!n.grade && n.lane === lane && d <= gap) { best = n; gap = d; }
    }
    if (!best) { this.combo = 0; return null; }
    best.grade = gap <= TIMING.perfect ? 'perfect' : 'good';
    this[best.grade]++;
    this.bestCombo = Math.max(this.bestCombo, ++this.combo);
    return best.grade;
  }

  /** Trả về số nốt vừa bị lỡ. */
  tick(dt: number): number {
    this.time += dt;
    let missed = 0;
    while (this.first < this.notes.length && (this.notes[this.first].grade || this.notes[this.first].at < this.time - TIMING.good)) {
      if (!this.notes[this.first].grade) { this.notes[this.first].grade = 'miss'; this.combo = 0; missed++; }
      this.first++;
    }
    return missed;
  }
}

export function restoreHoi(raw: unknown): HoiState {
  const h = newHoi(), r = (raw && typeof raw === 'object' ? raw : {}) as Partial<HoiState>;
  const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  if (num(r.released)) h.released = r.released;
  for (const s of SONGS) { const b = r.best?.[s.id]; if (num(b)) h.best[s.id] = Math.min(1, b); }
  for (const k of ['ca', ...SONGS.map((s) => s.id)]) { const d = r.paid?.[k]; if (num(d)) h.paid[k] = d; }
  // Đang bắt dở thì giữ số cá đã bắt.
  if (r.carp && num(r.carp.caught) && num(r.carp.time)) h.carp = { caught: Math.min(CARP.need, Math.floor(r.carp.caught)), time: r.carp.time };
  return h;
}
