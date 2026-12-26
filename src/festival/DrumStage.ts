import { GREAT, LANES, PASS, type Lane, type Song } from '../data/hoi';
import { Drumming, LEAD, type Grade } from '../shared/hoi';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const W = 264, H = 330, LINE = H - 46, SPEED = 190;

/** Bảng đánh trống: nốt rơi xuống vạch thì gõ. Chỉ vẽ và nhận phím; luật nằm ở `Drumming`. */
export class DrumStage {
  play: Drumming | null = null;
  private g: CanvasRenderingContext2D;
  private flash = [0, 0, 0];
  private word: { text: string; color: string; left: number } = { text: '', color: '', left: 0 };
  private taps: Lane[] = [];
  onHit = (_lane: Lane, _grade: Grade | null) => {};
  onEnd = (_d: Drumming, _quit: boolean) => {};

  constructor() {
    const c = $<HTMLCanvasElement>('drumlane');
    c.width = W * 2;
    c.height = H * 2;
    this.g = c.getContext('2d')!;
    this.g.scale(2, 2);
    LANES.forEach((l, i) => {
      const b = document.createElement('button');
      b.textContent = `${l.key} ${l.name}`;
      b.style.background = l.color;
      b.tabIndex = -1;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.taps.push(i as Lane); });
      $('drumpads').append(b);
    });
    $('quitdrum').onclick = () => this.stop(true);
  }

  start(song: Song) {
    this.play = new Drumming(song);
    this.word.left = 0;
    this.taps = [];
    $('drumname').textContent = song.name;
    $('drum').hidden = false;
    $<HTMLCanvasElement>('c').focus();
  }
  stop(quit: boolean) {
    const d = this.play;
    if (!d) return;
    this.play = null;
    $('drum').hidden = true;
    $<HTMLCanvasElement>('c').focus();
    this.onEnd(d, quit);
  }

  update(dt: number, pressed: (code: string) => boolean) {
    const d = this.play;
    if (!d) return;
    if (d.tick(dt)) this.say('Lỡ', '#ff9d9d');
    LANES.forEach((l, i) => { if (pressed(l.code)) this.taps.push(i as Lane); });
    for (const lane of this.taps.splice(0)) {
      const grade = d.hit(lane);
      this.flash[lane] = 1;
      this.say(grade === 'perfect' ? 'Chuẩn!' : grade === 'good' ? 'Được' : 'Lệch', grade === 'perfect' ? '#ffd23f' : grade === 'good' ? '#b9f29b' : '#ff9d9d');
      this.onHit(lane, grade);
    }
    this.word.left -= dt;
    this.draw(d, dt);
    if (d.over) this.stop(false);
  }
  private say(text: string, color: string) { this.word = { text, color, left: 0.5 }; }

  private draw(d: Drumming, dt: number) {
    const g = this.g, lane = W / 3;
    g.fillStyle = '#1c1430';
    g.fillRect(0, 0, W, H);
    // Vạch phách để mắt bắt nhịp.
    const beat = 60 / d.song.bpm;
    g.fillStyle = '#ffffff22';
    for (let k = Math.ceil((d.time - LEAD - 0.3) / beat); ; k++) { const y = LINE - (LEAD + k * beat - d.time) * SPEED; if (y < 0) break; g.fillRect(0, y, W, k % 4 ? 1 : 3); }
    LANES.forEach((l, i) => {
      this.flash[i] = Math.max(0, this.flash[i] - dt * 5);
      g.fillStyle = l.color;
      g.globalAlpha = 0.08 + this.flash[i] * 0.35;
      g.fillRect(i * lane + 2, 0, lane - 4, H);
      g.globalAlpha = 1;
      g.strokeStyle = l.color;
      g.lineWidth = 3 + this.flash[i] * 5;
      g.beginPath(); g.arc((i + 0.5) * lane, LINE, 24, 0, 7); g.stroke();
      g.fillStyle = '#ffffff';
      g.font = '700 18px "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(l.key, (i + 0.5) * lane, LINE + 1);
    });
    for (const n of d.notes) {
      const y = LINE - (n.at - d.time) * SPEED;
      if (y < -20) break;
      if (y > H + 20 || n.grade === 'perfect' || n.grade === 'good') continue;
      const x = (n.lane + 0.5) * lane;
      g.globalAlpha = n.grade === 'miss' ? 0.3 : 1;
      g.fillStyle = LANES[n.lane].color;
      g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill();
      g.fillStyle = '#ffffffb0';
      g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
    const wait = LEAD - d.time;
    g.font = '800 30px "Segoe UI", sans-serif';
    if (wait > 0) { g.fillStyle = '#ffd23f'; g.fillText(wait > 0.7 ? String(Math.ceil((wait - 0.7) / 0.65)) : 'Đánh!', W / 2, 120); }
    else if (this.word.left > 0) { g.fillStyle = this.word.color; g.fillText(this.word.text, W / 2, 120); }
    $('drumscore').textContent = `${Math.round(d.score * 100)}%`;
    $('drumcombo').textContent = d.combo > 2 ? `Liền ${d.combo} nhịp` : `Qua bài: ${Math.round(PASS * 100)}% · Hái lộc: ${Math.round(GREAT * 100)}%`;
  }
}
