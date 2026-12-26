/** Âm thanh tự tổng hợp bằng Web Audio, không cần tệp nhạc. */
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81]; // Rê ngũ cung
/** Đài phát thanh trên xe: mỗi đài một kiểu nhạc tự soạn. */
export const STATIONS = ['Tắt đài', 'Dân Ca 88.8', 'Bolero Đêm 91', 'Vina Remix 99.9', 'Lofi Trà Đá 102'];
const CHORDS: Record<number, number[]> = { 2: [57, 62, 64, 57], 3: [57, 53, 60, 55], 4: [62, 59, 55, 57] };
const MELODY = [5, 4, 3, 4, 5, 7, 6, -1, 5, 6, 7, 8, 7, 5, -1, -1, 4, 5, 3, 2, 3, 4, 2, -1, 0, 2, 3, 4, 3, 2, 3, -1];

export class Sound {
  muted: boolean;
  /** Có sau lần bấm phím đầu; trước đó mọi tiếng đều bỏ qua. */
  private ac?: AudioContext;
  private san?: AudioContext;
  private out?: GainNode;
  private noise?: AudioBuffer;
  private beat = 0;
  private nextBeat = 0;
  private fire?: GainNode;
  private rain?: GainNode;
  /** Đài đang mở: 0 là tắt, chỉ nghe nhạc nền. */
  station = 0;
  private bar = 0;

  constructor() {
    try { this.muted = localStorage.getItem('lang-mua-hoi.tat-tieng') === '1'; } catch { this.muted = false; }
  }

  /** Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím hoặc chuột. */
  unlock() {
    this.chuanBi(); this.ac = this.san;
    if (this.ac?.state === 'suspended') void this.ac.resume();
  }

  /** Dựng sẵn bộ phát tiếng lúc tải game (mất khoảng 40 ms), để lần bấm phím đầu không bị khựng. */
  chuanBi() {
    if (this.san) return;
    try {
      const ac = (this.san = new AudioContext());
      this.out = ac.createGain();
      this.out.gain.value = this.muted ? 0 : 0.8;
      this.out.connect(ac.createDynamicsCompressor()).connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(), low = ac.createBiquadFilter();
      src.buffer = this.noise;
      src.loop = true;
      low.type = 'bandpass';
      low.frequency.value = 520;
      this.fire = ac.createGain();
      this.fire.gain.value = 0;
      src.connect(low).connect(this.fire).connect(this.out);
      const high = ac.createBiquadFilter(), soft = ac.createBiquadFilter();
      high.type = 'highpass'; high.frequency.value = 900; soft.type = 'lowpass'; soft.frequency.value = 6500;
      this.rain = ac.createGain(); this.rain.gain.value = 0;
      src.connect(high).connect(soft).connect(this.rain).connect(this.out);
      src.start();
    } catch { this.san = undefined; }
  }

  toggle() {
    this.muted = !this.muted;
    if (this.ac && this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ac.currentTime, 0.05);
    try { localStorage.setItem('lang-mua-hoi.tat-tieng', this.muted ? '1' : '0'); } catch { /* không lưu được thì thôi */ }
  }

  /** Nhạc nền kiểu đàn tranh; festive thì nhanh hơn và có trống. */
  update(fire: number, festive: boolean, quiet = false) {
    if (!this.ac || this.ac.state !== 'running') return;
    this.fire?.gain.setTargetAtTime(fire * 0.05, this.ac.currentTime, 0.2);
    if (this.station) { this.radio(); return; }
    if (quiet) { this.nextBeat = this.ac.currentTime + 0.3; return; }
    const t = this.ac.currentTime, step = festive ? 0.21 : 0.42;
    if (this.nextBeat < t - 1) this.nextBeat = t;
    while (this.nextBeat < t + 0.1) {
      const n = MELODY[this.beat % MELODY.length], at = this.nextBeat;
      if (n >= 0) this.pluck(SCALE[n], at, 0.07);
      if (this.beat % 8 === 0) this.pluck(SCALE[0] - 12, at, 0.06, 2.4);
      if (festive && [0, 3, 4, 6].includes(this.beat % 8)) this.drum(at, this.beat % 4 ? 0.16 : 0.3);
      this.beat++;
      this.nextBeat += step;
    }
  }

  /** Tiếng mưa rơi đều, và sấm gần hay xa. */
  rainfall(k: number) { if (this.ac && this.rain) this.rain.gain.setTargetAtTime(k * 0.085, this.ac.currentTime, 0.5); }
  thunder(far: number) { if (this.ac) { const v = 0.5 / (0.6 + far); this.drum(this.ac.currentTime, v, 60); this.hiss(2.2, 420, v * 0.9); } }
  tune(step = 1) { this.station = (this.station + step + STATIONS.length) % STATIONS.length; this.bar = 0; this.nextBeat = 0; this.hiss(0.25, 3000, 0.06); return STATIONS[this.station]; }
  private radio() {
    const t = this.ac!.currentTime, s = this.station, step = [0, 0.27, 0.36, 0.117, 0.19][s];
    if (this.nextBeat < t - 1) this.nextBeat = t;
    while (this.nextBeat < t + 0.12) {
      const at = this.nextBeat + (s === 4 && this.bar % 2 ? 0.045 : 0), b = this.bar++, r = Math.abs(Math.sin((b % 64) * 12.9898 + s * 78.2) * 43758.5453) % 1, beat = b % 16, root = (CHORDS[s] ?? [62])[Math.floor(b / 16) % 4];
      this.nextBeat += step;
      if (s === 1) {
        const n = MELODY[b % MELODY.length];
        if (n >= 0) { this.pluck(SCALE[n], at, 0.075); if (r > 0.6) this.pluck(SCALE[Math.max(0, n - 2)], at + step / 2, 0.04, 0.6); }
        if (beat % 8 === 0) this.pluck(50, at, 0.07, 2); if (beat % 4 === 2) this.drum(at, 0.05, 480);
        continue;
      }
      const chord = [root, root + (root % 12 === 5 || root % 12 === 0 || root % 12 === 7 ? 4 : 3), root + 7];
      if (s === 2) {
        // Điệu bolero: bùm, chát chát bùm.
        if ([0, 6, 8, 14].includes(beat)) this.drum(at, 0.16, 110);
        if ([3, 4, 11, 12].includes(beat)) this.hiss(0.06, 5200, 0.035);
        if (beat % 2 === 0) this.pluck(chord[(beat / 2) % 3], at, 0.05, 1.4);
        if (beat % 4 === 0) this.pluck(root - 12, at, 0.07, 1.5);
        if (r > 0.5 && beat % 2 === 0) this.pluck(chord[Math.floor(r * 30) % 3] + 12 + (r > 0.85 ? 2 : 0), at, 0.06, 1.8);
      } else if (s === 3) {
        if (beat % 4 === 0) this.drum(at, 0.4, 150); if (beat % 4 === 2) this.hiss(0.06, 9000, 0.06); if (beat % 8 === 4) this.hiss(0.14, 4200, 0.1);
        if (beat % 4 !== 0) this.synth(root - 24, at, step * 0.9, 0.075, 420);
        if ([0, 3, 6, 10, 12].includes(beat)) this.synth(chord[Math.floor(r * 30) % 3] + 12, at, step * 1.6, 0.032, 2600);
      } else {
        if ([0, 7, 10].includes(beat)) this.drum(at, 0.22, 95); if (beat === 4 || beat === 12) this.hiss(0.16, 2600, 0.07); if (beat % 2 === 0) this.hiss(0.03, 7000, 0.014);
        if (beat === 0 || beat === 10) for (const c of chord) this.synth(c, at, step * 6, 0.02, 700);
        if (r > 0.62) this.pluck(SCALE[Math.floor(r * 97) % 8], at, 0.045, 1.6);
      }
    }
  }
  private synth(note: number, at: number, length: number, volume: number, cut: number) {
    const ac = this.ac!, o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((note - 69) / 12);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, at); f.frequency.exponentialRampToValueAtTime(cut * 0.4, at + length);
    a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(volume, at + 0.015); a.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(f).connect(a).connect(this.out!); o.start(at); o.stop(at + length + 0.05);
  }

  private motor?: { o: OscillatorNode; o2: OscillatorNode; g: GainNode; f: BiquadFilterNode };
  /** Tiếng máy xe: hum là cao độ, 0 thì tắt; k là tốc độ từ 0 tới 1. */
  engine(hum: number, k: number) {
    const ac = this.ac;
    if (!ac || ac.state !== 'running') return;
    if (!this.motor) {
      if (!hum) return;
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(this.out!); o.start(); o2.start();
      this.motor = { o, o2, g, f };
    }
    const m = this.motor, t = ac.currentTime, gear = hum ? hum * (0.55 + ((k * 3.2) % 1) * 0.35 + k * 0.75) : 40;
    m.o.frequency.setTargetAtTime(gear, t, 0.06); m.o2.frequency.setTargetAtTime(gear * 0.5, t, 0.06);
    m.f.frequency.setTargetAtTime(260 + k * 900, t, 0.1);
    m.g.gain.setTargetAtTime(hum ? 0.028 + k * 0.03 : 0, t, 0.12);
  }
  crash(force: number) { if (this.ac) { const v = Math.min(0.5, 0.08 + force * 0.018); this.drum(this.ac.currentTime, v, 120); this.hiss(0.3, 3200, v * 0.6); } }
  /** Bánh tàu lăn qua mối ray: hai tiếng cụp nhẹ. */
  rail(k: number) { if (this.ac) for (const d of [0, 0.11]) this.drum(this.ac.currentTime + d, 0.09 * k, 105); }
  /** Một nốt dẫn giọng trong quán karaoke. */
  sing(note: number, seconds: number, k: number) { if (this.ac) { this.synth(note, this.ac.currentTime, Math.max(0.12, seconds * 0.95), 0.07 * k, 2600); this.pluck(note, this.ac.currentTime, 0.05 * k, seconds + 0.2); } }
  shutter() { this.hiss(0.05, 6000, 0.18); if (this.ac) this.drum(this.ac.currentTime + 0.07, 0.12, 700); }
  /** Nhạc hộp của đu quay. */
  box(i: number) { if (this.ac) this.pluck([74, 78, 81, 78, 76, 79, 83, 79, 74, 81, 86, 81][((i % 12) + 12) % 12], this.ac.currentTime, 0.05, 0.9); }
  whistle() { this.seq([93, 95, 93], 0.12, 0.09); }
  siren(k: number) { if (this.ac) { this.pluck(79, this.ac.currentTime, 0.05 * k, 0.6); this.pluck(74, this.ac.currentTime + 0.55, 0.05 * k, 0.6); } }
  door() { if (this.ac) { this.drum(this.ac.currentTime, 0.18, 170); this.hiss(0.08, 1800, 0.08); } }

  coin() { this.seq([81, 88], 0.07, 0.1); }
  talk() { this.seq([69], 0, 0.05); }
  good() { this.seq([74, 78, 81], 0.09, 0.12); }
  bad() { this.seq([57, 54], 0.12, 0.12); }
  win() { this.seq([74, 78, 81, 86, 81, 86], 0.13, 0.15); }
  squirt() { this.hiss(0.09, 3200, 0.05); }
  pour() { this.hiss(0.5, 1400, 0.14); }
  wood() { if (this.ac) { this.drum(this.ac.currentTime, 0.25, 190); this.hiss(0.35, 700, 0.12); } }
  /** Tiếng thú cưng: chó, mèo, vịt, nghé. */
  pet(id: string) { if (id === 'long') { this.seq([43, 47, 41], 0.12, 0.12); this.hiss(0.3, 700, 0.06); } else if (id === 'cho') { this.bark(0); this.bark(0.17); } else this.seq(id === 'meo' ? [81, 85, 83, 78] : id === 'vit' ? [64, 63, 62] : [48, 52, 47], id === 'meo' ? 0.09 : 0.13, 0.08); }
  /** Bạo chúa gầm: tiếng trầm rung kéo dài. */
  gam() { if (!this.ac) return; const t = this.ac.currentTime; for (let i = 0; i < 9; i++) this.drum(t + i * 0.085, 0.42 * (1 - i / 11), 130 - i * 7); this.hiss(1.3, 520, 0.24); }
  neigh() { this.seq([88, 86, 89, 84, 87, 82, 80, 77], 0.06, 0.07); this.hiss(0.35, 2600, 0.05); }
  private bark(at: number) { if (this.ac) { this.drum(this.ac.currentTime + at, 0.3, 420); this.drum(this.ac.currentTime + at + 0.02, 0.2, 260); } }
  cluck() { this.seq([86, 83, 90], 0.06, 0.06); }
  /** Năm chiếc chiêng từ trầm tới bổng, ngân dài. */
  gong(i: number) { if (this.ac) { const t = this.ac.currentTime, n = [50, 55, 57, 62, 67][i]; this.drum(t, 0.25, 90 + i * 25); this.pluck(n, t, 0.22, 2.6); this.pluck(n + 12.2, t, 0.07, 1.8); this.pluck(n + 19.1, t, 0.04, 1.2); } }
  /** Bước chân theo mặt đất; `chay` là đang chạy. */
  step(mat: string, chay: boolean) {
    if (!this.ac) return;
    const k = chay ? 1.35 : 0.8, r = 0.85 + Math.random() * 0.3;
    if (mat === 'nuoc') this.hiss(0.16, 2400 * r, 0.05 * k); else if (mat === 'cung') { this.hiss(0.035, 3600 * r, 0.03 * k); this.drum(this.ac.currentTime, 0.022 * k, 230 * r); } else if (mat === 'go') this.drum(this.ac.currentTime, 0.05 * k, 330 * r); else this.hiss(mat === 'co' ? 0.07 : 0.11, (mat === 'co' ? 1500 : mat === 'tuyet' ? 3000 : 2100) * r, 0.034 * k);
  }
  land(luc: number) { if (this.ac) { const k = Math.min(1, luc / 14); this.drum(this.ac.currentTime, 0.07 + k * 0.17, 130); this.hiss(0.12, 1100, 0.04 + k * 0.05); } }
  /** Người va vào tường, vào nhau, hoặc té. */
  bump(luc: number) { if (this.ac) { const k = Math.min(1, luc / 9); this.drum(this.ac.currentTime, 0.12 + k * 0.2, 175); this.hiss(0.09, 1500, 0.05 + k * 0.05); } }
  kick() { if (this.ac) this.drum(this.ac.currentTime, 0.35, 210); }
  horn() { this.seq([76, 76], 0.16, 0.08); }
  cricket() { this.seq([98, 98, 98], 0.07, 0.012); }
  boom() { if (this.ac) { this.drum(this.ac.currentTime, 0.4, 95); this.hiss(0.9, 900, 0.16); } }
  /** Mặt trống, vành trống, chũm choẹ; gõ lệch thì tiếng nhỏ hơn. */
  hitDrum(lane: 0 | 1 | 2, clean: boolean) {
    if (!this.ac) return;
    const t = this.ac.currentTime, v = clean ? 1 : 0.4;
    if (lane === 0) { this.drum(t, 0.55 * v, 150); this.hiss(0.08, 1200, 0.1 * v); } else if (lane === 1) this.drum(t, 0.3 * v, 620); else { this.hiss(0.45, 9000, 0.14 * v); this.hiss(0.12, 5000, 0.08 * v); }
  }
  /** Nhạc đệm cho bài trống, gọi mỗi nửa phách. */
  backing(half: number) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    if (half % 2 === 0) this.drum(t, half % 8 === 0 ? 0.13 : 0.06, half % 8 === 0 ? 90 : 420);
    const n = MELODY[((half % MELODY.length) + MELODY.length) % MELODY.length];
    if (n >= 0) this.pluck(SCALE[n], t, 0.045, 0.7);
  }
  /** Tiếng trầm điện tử cho sân khấu nhảy. */
  bass(bar: number) { if (this.ac) { const t = this.ac.currentTime, r = [45, 41, 48, 43][bar % 4]; for (let i = 0; i < 4; i++) this.synth(r, t + i * 0.2586 + 0.129, 0.12, 0.09, 520); for (const n of [0, 7, 12]) this.synth(r + 12 + n, t, 0.9, 0.02, 1500); } }
  tickTock() { if (this.ac) this.drum(this.ac.currentTime, 0.45, 130); }

  private seq(notes: number[], gap: number, volume: number) {
    if (this.ac) notes.forEach((n, i) => this.pluck(n, this.ac!.currentTime + i * gap, volume));
  }

  private pluck(note: number, at: number, volume: number, length = 1.3) {
    const ac = this.ac!, f = 440 * 2 ** ((note - 69) / 12);
    for (const [k, g] of [[1, 1], [2, 0.35], [3, 0.12]]) {
      const o = ac.createOscillator(), a = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * k * 1.012, at);
      o.frequency.exponentialRampToValueAtTime(f * k, at + 0.07);
      a.gain.setValueAtTime(0.0001, at);
      a.gain.exponentialRampToValueAtTime(volume * g, at + 0.008);
      a.gain.exponentialRampToValueAtTime(0.0001, at + length / k);
      o.connect(a).connect(this.out!);
      o.start(at);
      o.stop(at + length);
    }
  }

  private drum(at: number, volume: number, pitch = 140) {
    const ac = this.ac!, o = ac.createOscillator(), a = ac.createGain();
    o.frequency.setValueAtTime(pitch, at);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.4, at + 0.18);
    a.gain.setValueAtTime(volume, at);
    a.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
    o.connect(a).connect(this.out!);
    o.start(at);
    o.stop(at + 0.4);
  }

  private hiss(length: number, cut: number, volume: number) {
    if (!this.ac) return;
    const ac = this.ac, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = this.noise!;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(cut * 0.2, t + length);
    a.gain.setValueAtTime(volume, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f).connect(a).connect(this.out!);
    s.start(t);
    s.stop(t + length);
  }
}
