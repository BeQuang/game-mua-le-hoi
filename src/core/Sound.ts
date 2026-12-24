/** Âm thanh tự tổng hợp bằng Web Audio, không cần tệp nhạc. */
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81]; // Rê ngũ cung
const MELODY = [5, 4, 3, 4, 5, 7, 6, -1, 5, 6, 7, 8, 7, 5, -1, -1, 4, 5, 3, 2, 3, 4, 2, -1, 0, 2, 3, 4, 3, 2, 3, -1];

export class Sound {
  muted: boolean;
  private ac?: AudioContext;
  private out?: GainNode;
  private noise?: AudioBuffer;
  private beat = 0;
  private nextBeat = 0;
  private fire?: GainNode;

  constructor() {
    try { this.muted = localStorage.getItem('lang-mua-hoi.tat-tieng') === '1'; } catch { this.muted = false; }
  }

  /** Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím hoặc chuột. */
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended') void this.ac.resume(); return; }
    try {
      const ac = (this.ac = new AudioContext());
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
      src.start();
    } catch { this.ac = undefined; }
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
  whistle() { this.seq([93, 95, 93], 0.12, 0.09); }
  siren(k: number) { if (this.ac) { this.pluck(79, this.ac.currentTime, 0.05 * k, 0.6); this.pluck(74, this.ac.currentTime + 0.55, 0.05 * k, 0.6); } }
  door() { if (this.ac) { this.drum(this.ac.currentTime, 0.18, 170); this.hiss(0.08, 1800, 0.08); } }

  coin() { this.seq([81, 88], 0.07, 0.1); }
  talk() { this.seq([69], 0, 0.05); }
  good() { this.seq([74, 78, 81], 0.09, 0.12); }
  bad() { this.seq([57, 54], 0.12, 0.12); }
  win() { this.seq([74, 78, 81, 86, 81, 86], 0.13, 0.15); }
  pour() { this.hiss(0.5, 1400, 0.14); }
  wood() { if (this.ac) { this.drum(this.ac.currentTime, 0.25, 190); this.hiss(0.35, 700, 0.12); } }
  cluck() { this.seq([86, 83, 90], 0.06, 0.06); }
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
