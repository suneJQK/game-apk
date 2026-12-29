// ===== Tiện ích, nạp ảnh, âm thanh, điều khiển =====
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const $ = s => document.querySelector(s);

const IMG = {}, WHITE = {};
function loadImages(onProgress) {
  let done = 0;
  return Promise.all(MANIFEST.map(k => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; onProgress(++done / MANIFEST.length); ok(); };
    im.onerror = () => no(new Error('Không tải được ảnh ' + k));
    im.src = 'assets/' + k + '.png';
  })));
}
// Bóng trắng của sprite, dùng khi trúng đòn
function whiteOf(key) {
  if (WHITE[key]) return WHITE[key];
  const im = IMG[key], c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return WHITE[key] = c;
}

// ----- Âm thanh hiệu ứng: tổng hợp trực tiếp bằng WebAudio (không phụ thuộc file rời) -----
// Mỗi hiệu ứng là một "công thức" lớp trầm/giọng/nhiễu/chuông riêng trong bảng SFX bên dưới,
// lại thêm chút ngẫu nhiên cao độ mỗi lần phát nên không bị lặp tiếng máy móc. Nhạc nền vẫn phát bằng file m_*.mp3 như cũ.
const Sound = {
  ctx: null, music: null, track: '', want: '', vol: { music: .5, sfx: .7 }, last: {}, _noise: null, _rev: null, _bus: null, _p: 1, _ds: 1, _driveCache: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const c = this.ctx = new AC();
      this._bus = c.createGain(); this._bus.gain.value = .9; this._bus.connect(c.destination);
      const len = Math.floor(c.sampleRate * 1.7), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      const cv = this._rev = c.createConvolver(); cv.buffer = ir;
      const wet = c.createGain(); wet.gain.value = .55; cv.connect(wet).connect(this._bus);
      const nl = c.sampleRate * 2, nb = c.createBuffer(1, nl, c.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
      this._noise = nb;
    } catch (e) { this.ctx = null; }
    if (this.want) this.play(this.want);
  },
  _drive(amount) {
    const k = Math.round(amount * 10);
    if (this._driveCache[k]) return this._driveCache[k];
    const n = 256, curve = new Float32Array(n), drive = 1 + amount * 24;
    for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; curve[i] = Math.tanh(drive * x) * .8; }
    const ws = this.ctx.createWaveShaper(); ws.curve = curve; ws.oversample = '2x';
    return this._driveCache[k] = ws;
  },
  _env(g, t0, o, peak) {
    const a = Math.max(o.a != null ? o.a : .005, .002), D = o.d;
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, .0002), t0 + a);
    if (o.hold != null) {
      const t1 = t0 + a + o.hold;
      g.gain.setValueAtTime(Math.max(peak, .0002), t1);
      g.gain.exponentialRampToValueAtTime(.0001, t1 + (o.rel || .15));
      return a + o.hold + (o.rel || .15);
    }
    g.gain.exponentialRampToValueAtTime(.0001, t0 + Math.max(D, a + .01));
    return D;
  },
  _send(g, rev) {
    if (rev && this._rev) { const s = this.ctx.createGain(); s.gain.value = rev; g.connect(s); s.connect(this._rev); }
  },
  _tone(o) {
    if (!this.ctx || !this._bus) return;
    const c = this.ctx, t0 = c.currentTime + (o.when || 0), D = (o.d || .2) * (o.raw ? 1 : this._ds), P = o.raw ? 1 : this._p;
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, (o.f || 440) * P), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2 * P), t0 + D * .92);
    let node = osc;
    if (o.drive) { const ws = this._drive(o.drive); node.connect(ws); node = ws; }
    if (o.lp) {
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.lpq || .7;
      const fa = Array.isArray(o.lp) ? o.lp : [o.lp, o.lp];
      fl.frequency.setValueAtTime(fa[0], t0);
      if (fa[1] !== fa[0]) fl.frequency.exponentialRampToValueAtTime(Math.max(20, fa[1]), t0 + D * .9);
      node.connect(fl); node = fl;
    }
    const g = c.createGain(), peak = Math.max(.0002, o.v || .3);
    node.connect(g); g.connect(this._bus); this._send(g, o.rev);
    const total = this._env(g, t0, Object.assign({}, o, { d: D }), peak);
    osc.start(t0); osc.stop(t0 + total + .15);
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1] * P; l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + total + .1); }
    if (o.am) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.am[0]; lg.gain.value = o.am[1] * peak; l.connect(lg); lg.connect(g.gain); l.start(t0); l.stop(t0 + total + .1); }
  },
  _noiseS(o) {
    if (!this.ctx || !this._bus || !this._noise) return;
    const c = this.ctx, t0 = c.currentTime + (o.when || 0), D = (o.d || .3) * (o.raw ? 1 : this._ds), P = o.raw ? 1 : this._p;
    const src = c.createBufferSource(); src.buffer = this._noise; src.loop = true;
    const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.Q.value = o.q != null ? o.q : 1;
    fl.frequency.setValueAtTime(Math.max(20, (o.f || 1000) * P), t0);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * P), t0 + D * .92);
    src.connect(fl); let node = fl;
    if (o.drive) { const ws = this._drive(o.drive); fl.connect(ws); node = ws; }
    const g = c.createGain(), peak = Math.max(.0002, o.v || .3);
    node.connect(g); g.connect(this._bus); this._send(g, o.rev);
    const total = this._env(g, t0, Object.assign({}, o, { d: D }), peak);
    src.start(t0, Math.random() * 1.4); src.stop(t0 + total + .1);
    if (o.am) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.am[0]; lg.gain.value = o.am[1] * peak; l.connect(lg); lg.connect(g.gain); l.start(t0); l.stop(t0 + total + .1); }
  },
  sfx(n, v = 1, rate = 1) {
    if (!this.ctx || this.vol.sfx <= 0) return;
    const now = performance.now(); if (now - (this.last[n] || 0) < 45) return; this.last[n] = now;
    const fn = SFX[n] || SFX.magic; if (!fn) return;
    this._p = rate * rand(.985, 1.015); this._ds = clamp(1 / Math.sqrt(Math.max(.2, rate)), .7, 1.55);
    try { fn(this, v * this.vol.sfx, rate); } catch (e) { }
  },
  play(n) {
    if (!n) { if (this.music) this.music.pause(); this.track = ''; return; }
    this.want = n; if (!this.ctx || this.track === n) return; this.track = n;
    const old = this.music; if (old) { const t = setInterval(() => { old.volume = Math.max(0, old.volume - .05); if (old.volume <= 0) { old.pause(); clearInterval(t); } }, 40); }
    const a = this.music = new Audio('assets/audio/m_' + n + '.mp3'); a.loop = true; a.volume = this.vol.music * .7; a.play().catch(() => { this.track = ''; });
  },
  apply() { if (this.music) { this.music.volume = this.vol.music * .7; } },
  hush(h) { if (this.music) h ? this.music.pause() : this.music.play().catch(() => { }); if (this.ctx) h ? this.ctx.suspend() : this.ctx.resume(); },
};

// ----- Công thức âm thanh cho từng hiệu ứng -----
const SFX = {
  // đánh thường 3 nhịp combo + kiếm khí
  slash: (S, V) => { S._noiseS({ d: .16, v: .5 * V, f: 3400, f2: 650, q: 1.4, rev: .12 }); S._tone({ f: 5100, d: .05, v: .08 * V }); },
  slash2: (S, V) => { S._noiseS({ d: .2, v: .55 * V, f: 2100, f2: 420, q: 1.8, rev: .12 }); S._tone({ type: 'triangle', f: 240, f2: 140, d: .09, v: .18 * V }); },
  slash3: (S, V) => { S._noiseS({ d: .26, v: .7 * V, f: 3000, f2: 380, q: 2.2, rev: .15 }); S._tone({ f: 130, f2: 65, d: .16, v: .45 * V }); S._tone({ f: 4200, d: .04, v: .1 * V }); },
  dash: (S, V) => { S._noiseS({ d: .2, v: .4 * V, type: 'highpass', f: 700, f2: 3200 }); S._noiseS({ d: .16, v: .25 * V, f: 1600, f2: 3400, q: 1.2, when: .02 }); },
  launch: (S, V) => { S._noiseS({ d: .28, v: .45 * V, f: 500, f2: 2300, q: 1.1 }); S._tone({ f: 280, f2: 640, d: .2, v: .12 * V }); },
  shing: (S, V) => { S._noiseS({ d: .06, v: .4 * V, type: 'highpass', f: 5000 }); S._tone({ f: 4300, d: .22, v: .16 * V, rev: .2 }); S._tone({ f: 6450, d: .14, v: .07 * V, when: .015, rev: .2 }); },
  swordring: (S, V) => { S._noiseS({ d: .05, v: .3 * V, type: 'highpass', f: 5200 }); for (let i = 0; i < 9; i++) S._tone({ f: rand(2400, 4200), d: .3, v: .13 * V, when: i * .035 + rand(0, .015), rev: .3 }); },
  swordwave: (S, V) => { S._noiseS({ d: .22, v: .5 * V, f: 2600, f2: 700, q: 1.6, rev: .15 }); S._tone({ f: 3300, d: .3, v: .15 * V, rev: .25 }); S._tone({ f: 4950, d: .18, v: .06 * V, when: .01, rev: .25 }); },
  // va chạm
  hit: (S, V) => { S._tone({ f: 210, f2: 85, d: .1, v: .7 * V }); S._noiseS({ d: .06, v: .35 * V, type: 'highpass', f: 1800 }); },
  hit2: (S, V) => { S._tone({ type: 'square', f: 340, f2: 150, d: .08, v: .32 * V, lp: 2200 }); S._noiseS({ d: .07, v: .4 * V, f: 2600, f2: 900 }); S._tone({ f: 2900, d: .07, v: .15 * V }); },
  hurt: (S, V) => { S._tone({ type: 'sawtooth', f: 230, f2: 105, d: .2, v: .5 * V, drive: .6, lp: [1600, 700] }); S._noiseS({ d: .15, v: .3 * V, type: 'lowpass', f: 1200, f2: 300 }); },
  impact: (S, V) => { S._tone({ f: 125, f2: 42, d: .28, v: .9 * V }); S._noiseS({ d: .18, v: .5 * V, type: 'lowpass', f: 900, f2: 180 }); },
  boom: (S, V) => { S._noiseS({ d: .75, v: .95 * V, type: 'lowpass', f: 3200, f2: 110, rev: .25, drive: .5, a: .01 }); S._tone({ f: 95, f2: 32, d: .7, v: .9 * V }); for (let i = 0; i < 3; i++) S._noiseS({ d: .05, v: .16 * V, type: 'highpass', f: 3000, when: rand(.06, .42) }); },
  boom2: (S, V) => { S._noiseS({ d: .1, v: .85 * V, type: 'highpass', f: 2500, rev: .2, a: .002 }); S._noiseS({ d: 1.05, v: .5 * V, type: 'lowpass', f: 900, f2: 90, when: .03, rev: .3, a: .01, hold: .22, rel: .8 }); S._tone({ f: 72, f2: 30, d: 1, v: .45 * V, when: .02, hold: .25, rel: .7, a: .01 }); },
  fire: (S, V) => { S._noiseS({ d: .38, v: .55 * V, f: 1100, f2: 320, q: .8, a: .03, rev: .1 }); S._noiseS({ d: .3, v: .3 * V, type: 'lowpass', f: 2200, f2: 600, when: .02 }); },
  grass: (S, V) => { for (let i = 0; i < 3; i++) S._noiseS({ d: .07, v: .3 * V, type: 'highpass', f: 3500, when: i * .05 + rand(0, .02) }); },
  water: (S, V) => { S._tone({ f: 1250, f2: 480, d: .13, v: .4 * V }); S._noiseS({ d: .12, v: .22 * V, f: 1700, f2: 900, when: .02 }); },
  // tiền bạc & vật phẩm
  coin: (S, V) => { S._tone({ f: 1318, d: .07, v: .32 * V }); S._tone({ f: 1760, d: .22, v: .3 * V, when: .055 }); S._tone({ f: 2637, d: .1, v: .1 * V, when: .055 }); },
  gold: (S, V) => { for (let i = 0; i < 5; i++) S._tone({ f: 1500 + i * 220 + rand(-40, 40), d: .16, v: .25 * V, when: i * .038 }); },
  item: (S, V) => { S._tone({ type: 'triangle', f: 880, d: .1, v: .4 * V }); S._tone({ type: 'triangle', f: 1318, d: .22, v: .38 * V, when: .07 }); },
  // tu luyện & hồi phục
  power: (S, V) => { S._tone({ type: 'sawtooth', f: 180, f2: 920, d: .38, v: .3 * V, drive: .25, lp: [500, 3400] }); S._tone({ f: 90, f2: 180, d: .3, v: .3 * V }); S._tone({ f: 1568, d: .2, v: .12 * V, when: .34, rev: .3 }); },
  heal: (S, V) => { [659, 880, 1319].forEach((f, i) => S._tone({ type: 'triangle', f, d: .5, v: .28 * V, when: i * .08, rev: .35 })); S._noiseS({ d: .3, v: .05 * V, type: 'highpass', f: 5000 }); },
  magic: (S, V) => { S._tone({ f: 820, f2: 1680, d: .22, v: .28 * V, rev: .3 }); S._tone({ f: 2460, d: .18, v: .12 * V, when: .03, rev: .4 }); S._noiseS({ d: .15, v: .07 * V, type: 'highpass', f: 4500 }); },
  magic2: (S, V) => { S._tone({ type: 'triangle', f: 320, f2: 610, d: .4, v: .35 * V, rev: .35 }); S._tone({ f: 1250, d: .4, v: .14 * V, when: .02, rev: .5 }); S._tone({ f: 1870, d: .3, v: .08 * V, when: .05, rev: .5 }); S._noiseS({ d: .35, v: .12 * V, type: 'lowpass', f: 1400, f2: 400 }); },
  spirit: (S, V) => { S._tone({ f: 520, f2: 880, d: .55, v: .3 * V, vib: [5, 14], rev: .5, a: .06 }); S._tone({ f: 780, f2: 1320, d: .5, v: .16 * V, vib: [4.4, 10], when: .05, rev: .5, a: .06 }); },
  // giao diện
  ok: (S, V) => { S._tone({ f: 880, d: .07, v: .3 * V }); S._tone({ f: 1318, d: .12, v: .24 * V, when: .05 }); },
  ok2: (S, V) => { S._tone({ f: 990, d: .06, v: .22 * V }); },
  cancel: (S, V) => { S._tone({ type: 'square', f: 380, f2: 190, d: .14, v: .2 * V, lp: 1400 }); },
  move: (S, V) => { S._noiseS({ d: .04, v: .16 * V, type: 'highpass', f: 3000 }); S._tone({ f: 1500, d: .035, v: .07 * V }); },
  voice: (S, V) => { S._tone({ type: 'square', f: rand(480, 640), f2: rand(300, 420), d: .08, v: .18 * V, lp: 1300, raw: true }); },
  voice2: (S, V) => { S._tone({ type: 'square', f: rand(300, 420), f2: rand(200, 300), d: .09, v: .18 * V, lp: 1000, raw: true }); },
  alert: (S, V) => { S._tone({ type: 'square', f: 880, d: .09, v: .28 * V, lp: 2600 }); S._tone({ type: 'square', f: 880, d: .12, v: .28 * V, when: .13, lp: 2600 }); S._tone({ type: 'sawtooth', f: 220, d: .2, v: .16 * V, lp: 1200 }); },
  // mốc quan trọng
  levelup: (S, V) => { [523, 659, 784, 1047].forEach((f, i) => S._tone({ type: 'triangle', f, d: .5, v: .42 * V, when: i * .09, rev: .3 })); S._tone({ f: 1047, d: .8, v: .38 * V, when: .36, rev: .45 }); S._tone({ f: 1568, d: .5, v: .14 * V, when: .36, rev: .45 }); S._tone({ f: 131, f2: 262, d: .5, v: .28 * V }); },
  over: (S, V) => { [392, 330, 262, 196].forEach((f, i) => S._tone({ type: 'triangle', f, d: .45, v: .3 * V, when: i * .19, rev: .4 })); S._tone({ f: 98, f2: 65, d: 1, v: .28 * V, when: .1 }); },
  secret: (S, V) => { S._tone({ f: 1568, d: .9, v: .22 * V, rev: .6 }); S._tone({ f: 2093, d: .7, v: .12 * V, when: .16, rev: .6 }); S._tone({ f: 760, f2: 1520, d: .5, v: .09 * V, rev: .4, a: .12 }); },
  success: (S, V) => { [659, 784, 1047].forEach((f, i) => S._tone({ type: 'triangle', f, d: .35, v: .28 * V, when: i * .07, rev: .25 })); },
  // ===== Âm sắc riêng cho tuyệt kỹ & chiêu thức =====
  droar: (S, V) => {
    S._tone({ type: 'sawtooth', f: 165, f2: 52, d: 1.15, v: .38 * V, drive: .75, lp: [2800, 480], am: [24, .38], vib: [6.5, 7], rev: .55, a: .05, hold: .75, rel: .4 });
    S._tone({ type: 'sawtooth', f: 168, f2: 54, d: 1.1, v: .3 * V, drive: .7, lp: [2400, 420], am: [23, .35], rev: .5, a: .05, hold: .72, rel: .38 });
    S._tone({ f: 84, f2: 36, d: 1, v: .38 * V, rev: .25, a: .04, hold: .6, rel: .35 });
    S._noiseS({ d: 1, v: .22 * V, f: 750, f2: 230, q: 1.6, rev: .4, a: .06, hold: .65, rel: .35 });
    S._noiseS({ d: .08, v: .16 * V, type: 'highpass', f: 2800 });
    S._tone({ type: 'sawtooth', f: 230, f2: 95, d: .5, v: .22 * V, when: .62, drive: .6, lp: [2400, 700], am: [28, .35], rev: .5, a: .03 });
  },
  dchant: (S, V) => { S._tone({ type: 'sawtooth', f: 392, f2: 523, d: .28, v: .3 * V, lp: 1800, vib: [5.5, 6], rev: .5, a: .04 }); S._tone({ type: 'sawtooth', f: 523, f2: 784, d: .3, v: .3 * V, when: .24, lp: 1800, vib: [5.5, 7], rev: .55, a: .03 }); S._tone({ f: 1046, d: .5, v: .17 * V, when: .45, rev: .6, vib: [6, 4] }); S._noiseS({ d: .4, v: .08 * V, type: 'highpass', f: 5000, rev: .4 }); },
  dsweep: (S, V) => { S._tone({ type: 'sawtooth', f: 150, f2: 58, d: .5, v: .4 * V, drive: .6, lp: [2200, 500], am: [26, .35], rev: .4, a: .02 }); S._noiseS({ d: .5, v: .55 * V, f: 2900, f2: 340, q: 1.5, rev: .25, a: .02 }); },
  bell: (S, V) => { [[196, 3.2, .5], [233, 2.3, .28], [294, 1.7, .3], [392, 1.1, .2], [537, .7, .1], [737, .45, .06]].forEach(([f, d, v]) => S._tone({ f, d, v: v * V, rev: .7, a: .002 })); S._noiseS({ d: .03, v: .2 * V, type: 'highpass', f: 3000 }); S._tone({ f: 65, d: 1.8, v: .3 * V, rev: .4 }); },
  palmpunch: (S, V) => { S._tone({ f: 115, f2: 34, d: .55, v: .7 * V }); S._noiseS({ d: .4, v: .45 * V, type: 'lowpass', f: 1800, f2: 140, drive: .4, rev: .2 }); S._noiseS({ d: .05, v: .22 * V, type: 'highpass', f: 3200 }); S._tone({ f: 1568, d: .25, v: .08 * V, rev: .3 }); },
  earthshake: (S, V) => { S._noiseS({ d: .7, v: .8 * V, type: 'lowpass', f: 260, f2: 70, rev: .2, a: .08, am: [9, .3] }); S._tone({ f: 58, f2: 32, d: .65, v: .7 * V, am: [11, .25] }); },
  lotus: (S, V) => { [659, 784, 988, 1175, 1319].forEach((f, i) => S._tone({ f, d: .7, v: .3 * V, when: i * .08, rev: .5 })); S._noiseS({ d: .4, v: .16 * V, f: 1400, f2: 500, when: .05 }); S._tone({ f: 2093, d: .5, v: .06 * V, when: .4, rev: .6 }); },
  foxchime: (S, V) => { [1568, 1319, 1175, 880].forEach((f, i) => S._tone({ f, d: .5, v: .18 * V, when: i * .09, rev: .5 })); S._tone({ f: 900, f2: 1400, d: .25, v: .1 * V }); },
  foxfire: (S, V) => { S._noiseS({ d: .32, v: .45 * V, f: 1500, f2: 420, q: 1, a: .02 }); S._tone({ f: 1760, f2: 1245, d: .22, v: .16 * V, rev: .3 }); S._tone({ f: 2637, d: .15, v: .06 * V, when: .03, rev: .3 }); },
  foxcry: (S, V) => { S._tone({ f: 950, f2: 1450, d: .14, v: .28 * V, vib: [18, 30] }); S._tone({ f: 1450, f2: 720, d: .2, v: .24 * V, when: .12, vib: [16, 40] }); S._noiseS({ d: .2, v: .13 * V, f: 1800, f2: 900, when: .05 }); },
  icecrystal: (S, V) => { S._tone({ f: 1900, f2: 2700, d: .25, v: .18 * V, rev: .35 }); for (let i = 0; i < 3; i++) S._tone({ f: rand(2400, 3400), d: .3, v: .11 * V, when: .04 * i, rev: .4 }); S._noiseS({ d: .12, v: .1 * V, type: 'highpass', f: 6000 }); },
  iceshatter: (S, V) => { S._noiseS({ d: .18, v: .5 * V, type: 'highpass', f: 4200, rev: .25 }); for (let i = 0; i < 6; i++) S._tone({ f: rand(2000, 4200), d: .35, v: .15 * V, when: i * .025, rev: .4 }); S._tone({ f: 1200, f2: 500, d: .2, v: .18 * V }); },
  shieldrise: (S, V) => { S._tone({ f: 196, d: .45, v: .3 * V, rev: .3, a: .05 }); S._tone({ f: 294, d: .4, v: .22 * V, when: .03, rev: .35 }); S._tone({ f: 1568, d: .3, v: .1 * V, when: .02, rev: .4 }); S._noiseS({ d: .3, v: .12 * V, f: 900, f2: 1800, a: .04 }); },
  bloodrise: (S, V) => { S._tone({ type: 'sawtooth', f: 115, f2: 52, d: .5, v: .42 * V, drive: .5, lp: [900, 300], rev: .3 }); S._tone({ f: 55, d: .16, v: .65 * V }); S._tone({ f: 55, d: .16, v: .55 * V, when: .22 }); S._tone({ f: 880, f2: 440, d: .3, v: .09 * V, when: .05 }); },
  waterheal: (S, V) => { [880, 1175, 1568].forEach((f, i) => S._tone({ f, d: .35, v: .2 * V, when: i * .07, rev: .4 })); S._noiseS({ d: .4, v: .18 * V, f: 900, f2: 1900, a: .05 }); S._tone({ f: 440, f2: 660, d: .4, v: .14 * V }); },
  woodgrow: (S, V) => { S._tone({ type: 'sawtooth', f: 170, f2: 85, d: .3, v: .22 * V, lp: [700, 300], vib: [9, 6] }); S._noiseS({ d: .25, v: .22 * V, f: 1200, f2: 600, q: 2 }); S._tone({ f: 95, f2: 60, d: .2, v: .32 * V, when: .03 }); },
  woodpop: (S, V) => { S._tone({ f: 320, f2: 150, d: .09, v: .32 * V }); S._noiseS({ d: .06, v: .18 * V, type: 'highpass', f: 2500 }); },
  meteorfall: (S, V) => { S._tone({ f: 1650, f2: 290, d: .55, v: .28 * V, vib: [7, 18], rev: .25 }); S._noiseS({ d: .55, v: .28 * V, f: 2200, f2: 500, q: 1.3, rev: .2 }); },
};

// ----- Điều khiển: bàn phím, chuột, cảm ứng, tay cầm -----
const Input = {
  keys: {}, jx: 0, jy: 0, hold: {}, queue: [], touch: matchMedia('(pointer: coarse)').matches,
  map: { KeyJ: 'atk', KeyK: 'dash', ShiftLeft: 'dash', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Digit5: 's4', Digit6: 's5', Digit7: 's6', Digit8: 's7', KeyU: 's0', KeyI: 's1', KeyO: 's2', KeyP: 's3', KeyZ: 's4', KeyX: 's5', KeyC: 's6', KeyV: 's7', KeyF: 'ult', KeyE: 'use', KeyQ: 'hp', KeyR: 'mp', KeyG: 'auto' },
  init() {
    addEventListener('keydown', e => {
      Sound.init(); if (e.target.tagName === 'INPUT') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return; this.keys[e.code] = 1;
      if (UI.key(e.code)) return;
      const a = this.map[e.code]; if (a) this.press(a);
      if (e.code === 'Space' || e.code === 'Enter') this.press(G.near ? 'use' : 'atk');
    });
    addEventListener('keyup', e => { this.keys[e.code] = 0; const a = this.map[e.code]; if (a) this.hold[a] = 0; if (e.code === 'Space') this.hold.atk = 0; });
    addEventListener('blur', () => this.reset());
    addEventListener('pointerdown', e => { Sound.init(); if (e.pointerType === 'touch' && !this.touch) { this.touch = true; UI.touchMode(); } }, true);
    const cv = $('#game'); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && G.playing()) { G.aimAt(e.clientX, e.clientY); this.press('atk'); } });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') this.hold.atk = 0; });
    this.stick();
    for (const b of document.querySelectorAll('[data-act]')) {
      const a = b.dataset.act;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); this.press(a); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('on'); this.hold[a] = 0; });
    }
  },
  press(a) { this.hold[a] = 1; this.queue.push(a); },
  reset() { this.keys = {}; this.hold = {}; this.jx = this.jy = 0; this.queue.length = 0; },
  stick() {
    const z = $('#stickzone'), base = $('#stick'), nub = $('#nub'); let id = null, ox = 0, oy = 0;
    z.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { z.setPointerCapture(id); } catch (_) { } ox = e.clientX; oy = e.clientY; const r = z.getBoundingClientRect(); base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; base.classList.add('on'); });
    z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const k = l < 9 ? 0 : 1; this.jx = k * dx / m; this.jy = k * dy / m; });
    const end = e => { if (e.pointerId !== id) return; id = null; this.jx = this.jy = 0; nub.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  },
  pads: {},
  poll() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p); this.gx = this.gy = 0; if (!gp) return;
    const [x, y] = gp.axes; if (Math.hypot(x, y) > .25) { this.gx = x; this.gy = y; }
    if (gp.buttons[14]?.pressed) this.gx = -1; if (gp.buttons[15]?.pressed) this.gx = 1; if (gp.buttons[12]?.pressed) this.gy = -1; if (gp.buttons[13]?.pressed) this.gy = 1;
    const m = { 0: 'atk', 1: 'dash', 2: 's0', 3: 'use', 4: 's1', 5: 's2', 6: 'hp', 7: 's3', 8: 'mp', 11: 'ult', 9: 'menu', 10: 'auto' };
    if (UI.open || G.mode === 'title') { const v = this.gy > .5 || this.gx > .5 ? 1 : this.gy < -.5 || this.gx < -.5 ? -1 : 0; if (v && v !== this.pv) UI.move(v); this.pv = v; }
    for (const i in m) { const d = gp.buttons[i]?.pressed; if (d && !this.pads[i]) { Sound.init(); if (!UI.pad(m[i])) this.press(m[i]); } if (!d && this.pads[i]) this.hold[m[i]] = 0; this.pads[i] = d; }
  },
  dir() {
    const k = this.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.jx + (this.gx || 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.jy + (this.gy || 0);
    if (!x && !y && typeof G !== 'undefined' && G.autoOn && G.autoVec && (G.autoVec[0] || G.autoVec[1])) return G.autoVec;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y];
  },
};
