// 소리: 파일 없이 전부 합성한다
import { clamp, lerp, rand } from './core.js';
export class Snd {
  constructor() { this.on = false; this.vol = 1; this.mood = 0; this.step = 0; this.next = 0; }
  /** 브라우저는 첫 손동작 뒤에야 소리를 허락한다 */
  unlock() {
    if (this.x) { this.x.resume?.(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; const x = this.x = new X();
    this.out = x.createGain(); this.out.gain.value = this.vol; const cp = x.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; this.out.connect(cp).connect(x.destination); this.mus = x.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out);
    const n = x.sampleRate * 2, b = this.nz = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = x.createBuffer(2, x.sampleRate * 1.9, x.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3.2); } this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .32; this.rev.connect(rg).connect(this.out);
    this.crowd = [this.loop('bandpass', 620, .6), this.loop('bandpass', 1500, .9), this.loop('bandpass', 2600, 1.4)]; this.wind = this.loop('bandpass', 500, .7); this.carve = this.loop('bandpass', 4200, 1.1); this.on = true;
  }
  loop(type, f, q) { const x = this.x, s = x.createBufferSource(); s.buffer = this.nz; s.loop = true; s.playbackRate.value = rand(.9, 1.1); const fl = x.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = x.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random()); return { fl, g }; }
  pan(p) { const x = this.x, o = x.createStereoPanner ? x.createStereoPanner() : x.createGain(); if (o.pan) o.pan.value = clamp(p, -1, 1); return o; }
  /** 잡음 한 방: 주파수 f0→f1, 길이 len, 크기 g */
  hiss(f0, f1, len, g, { p = 0, q = 1, t = 0, type = 'bandpass', at = .003, wet = 0, to } = {}) { if (!this.on) return; const x = this.x, T = x.currentTime + t, s = x.createBufferSource(); s.buffer = this.nz; const fl = x.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, T); fl.frequency.exponentialRampToValueAtTime(f1, T + len); const a = x.createGain(); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g, T + at); a.gain.exponentialRampToValueAtTime(.0004, T + len); const pn = this.pan(p); s.connect(fl).connect(a).connect(pn).connect(to || this.out); if (wet) { const w = x.createGain(); w.gain.value = wet; pn.connect(w).connect(this.rev); } s.start(T, Math.random() * 1.5, len + .05); }
  /** 음 하나 */
  tone(f0, f1, len, g, { p = 0, t = 0, type = 'sine', at = .004, wet = 0, to } = {}) { if (!this.on) return; const x = this.x, T = x.currentTime + t, o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), T + len); const a = x.createGain(); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g, T + at); a.gain.exponentialRampToValueAtTime(.0004, T + len); const pn = this.pan(p); o.connect(a).connect(pn).connect(to || this.out); if (wet) { const w = x.createGain(); w.gain.value = wet; pn.connect(w).connect(this.rev); } o.start(T); o.stop(T + len + .05); }
  // ---- 경기 소리
  blade(g = 1, p = 0, hard = 0) { this.hiss(rand(2300, 2900), rand(5200, 6800), rand(.13, .19), .20 * g, { p, q: 1.6 }); this.hiss(700, 380, .07, .16 * g * (1 + hard), { p, q: 1 }); }
  gun() { this.hiss(2600, 160, .42, 1.3, { type: 'lowpass', q: .4, at: .001, wet: 1 }); this.tone(190, 42, .22, .9, { at: .001 }); }
  bell() { for (let k = 0; k < 7; k++) for (const [m, g] of [[1, .22], [2.01, .16], [2.74, .12], [4.1, .08], [5.43, .05]]) this.tone(784 * m, 784 * m * .998, .9, g * (1 - k * .07), { t: k * .24, wet: .5, at: .001 }); }
  boost() { this.hiss(320, 3600, .55, .5, { q: .8, at: .12, wet: .2 }); this.tone(58, 128, .45, .55, { at: .02 }); }
  tell(p) { this.hiss(900, 3000, .32, .28, { p, q: 2, at: .15 }); }
  guard() { this.tone(120, 48, .3, .9, { at: .001 }); this.hiss(3800, 700, .3, .5, { q: .7, wet: .6 }); for (const f of [1244, 1864, 2793]) this.tone(f, f * .99, .5, .10, { type: 'triangle', wet: .8 }); }
  hit(f = 1, p = 0) { this.tone(140, 46, .18, clamp(.35 * f, .1, .9), { p, at: .001 }); this.hiss(1300, 320, .13, clamp(.28 * f, .1, .6), { p, q: .7 }); }
  fall(p = 0) { this.hit(2, p); this.hiss(3200, 700, 1.1, .42, { p, q: .6, at: .02 }); }
  pad() { this.tone(82, 34, .4, 1, { at: .002, wet: .4 }); this.hiss(420, 120, .3, .6, { q: .5 }); }
  pass() { this.tone(523, 523, .16, .17, { type: 'triangle', wet: .5 }); this.tone(784, 784, .16, .17, { t: .08, type: 'triangle', wet: .5 }); this.tone(1047, 1047, .42, .18, { t: .16, type: 'triangle', wet: .7 }); }
  lost() { this.tone(311, 233, .3, .16, { type: 'triangle', wet: .3 }); }
  warn() { this.tone(880, 880, .09, .16, { type: 'square', at: .002 }); this.tone(880, 880, .09, .16, { t: .13, type: 'square', at: .002 }); }
  whistle() { for (const t of [0, .28]) { this.tone(2350, 2420, .2, .12, { t, type: 'square', wet: .4 }); this.hiss(2400, 2400, .2, .2, { t, q: 8 }); } }
  tick(hi) { this.tone(hi ? 1320 : 880, hi ? 1320 : 880, .07, .16, { type: 'triangle' }); }
  ui() { this.hiss(2600, 5200, .09, .16, { q: 2 }); this.tone(660, 760, .07, .08, { type: 'triangle' }); }
  empty() { this.tone(160, 120, .12, .2, { type: 'triangle' }); }
  horn() { for (const f of [196, 247, 294, 392]) this.tone(f, f, 1.5, .09, { type: 'sawtooth', at: .05, wet: .8 }); }
  cheer(k = 1) { this.sw = Math.max(this.sw || 0, k); }
  heart() { this.tone(62, 40, .13, .55); this.tone(56, 36, .15, .42, { t: .19 }); }
  breath(o) { this.hiss(o ? 900 : 1500, o ? 520 : 2300, o ? .34 : .26, o ? .085 : .05, { q: 1.4, at: .09 }); }
  /** 이어지는 소리: 관중, 바람, 날 긁는 소리. mood 0~3 북 장단 세기 */
  update(dt, { exc = .2, v = 0, lean = 0, st = 100, race = false, mute = false }) {
    if (!this.on) return; const T = this.x.currentTime, S = (p, val) => p.setTargetAtTime(val, T, .08); this.sw = Math.max(0, (this.sw || 0) - dt * .45); const c = clamp(exc * .7 + this.sw * .7), m = mute ? 0 : 1;
    S(this.crowd[0].g.gain, m * (.06 + c * .22)); S(this.crowd[1].g.gain, m * (.02 + c * .20)); S(this.crowd[2].g.gain, m * c * c * .12); const k = clamp((v - 4) / 10); S(this.wind.g.gain, m * k * k * .34); S(this.wind.fl.frequency, 300 + k * 900); S(this.carve.g.gain, m * lean * k * .10);
    if (race && !mute) { this.hb = (this.hb || 0) - dt; if (st < 26 && this.hb <= 0) { this.heart(); this.hb = lerp(.42, .75, st / 26); } this.br = (this.br || 0) - dt; if (this.br <= 0) { this.bo = !this.bo; this.breath(this.bo); this.br = lerp(.38, .75, st / 100); } }
    S(this.mus.gain, mute ? .12 : .5); this.drums();
  }
  drums() { // 16박 장단. mood 0 은 쉼, 1 긴장, 2 경기, 3 마지막 바퀴
    const x = this.x, m = this.mood, bpm = [100, 96, 132, 146][m], s = 60 / bpm / 4; if (this.next < x.currentTime) this.next = x.currentTime + .05; if (!m) return;
    while (this.next < x.currentTime + .14) {
      const i = this.step++ % 32, t = this.next - x.currentTime, to = this.mus, b = i % 16, kick = m === 1 ? b === 0 || b === 3 : [0, 6, 10].includes(b) || (m === 3 && b === 14), tom = m > 1 && ([3, 11, 13].includes(b) || (i > 27)), hat = m > 1 && (m === 3 || b % 2 === 0);
      if (kick) { this.tone(m === 1 ? 72 : 118, 40, .24, m === 1 ? .55 : .8, { t, to, at: .002 }); } if (tom) this.tone(rand(150, 170) * (i > 27 ? 1 + (i - 27) * .12 : 1), 84, .16, .34, { t, to, at: .002 }); if (hat) this.hiss(8200, 9500, b % 4 === 2 ? .10 : .035, b % 4 === 2 ? .13 : .08, { t, to, type: 'highpass' }); if (m > 1 && (b === 4 || b === 12)) this.hiss(1900, 900, .15, .34, { t, to, q: .6 });
      if (b % (m === 1 ? 8 : 2) === 0) { const f = [41.2, 41.2, 49, 36.7][(this.step >> 5) % 4] * (b === 14 ? 1.5 : 1); this.tone(f * 2, f * 2, s * 1.7, m === 1 ? .2 : .26, { t, to, type: 'triangle' }); if (m > 1) this.tone(f * 4, f * 4, s * 1.2, .05, { t, to, type: 'sawtooth' }); }
      if (m === 3 && i % 8 === 0) this.tone([659, 784, 740, 988][(i / 8) | 0], [659, 784, 740, 988][(i / 8) | 0], .5, .06, { t, to, type: 'sawtooth', wet: .5 }); this.next += s;
    }
  }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.x.currentTime, .05); }
}
